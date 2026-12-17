import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/database.js";
import { sendPasswordResetOtpEmail } from "./emailService.js";

export class AuthError extends Error {
  constructor(status, message, code = "AUTH_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const safeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  aboutMe: user.aboutMe || null,
  profilePicture: user.profilePicture || null,
  displayName: user.displayName || null,
  dashboardPreferences: user.dashboardPreferences || {},
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

const hashOtp = (otp) => crypto.createHash("sha256").update(String(otp)).digest("hex");

export function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

export function createSessionToken(user, remember = false) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === "replace-with-a-long-random-secret") {
    throw new AuthError(500, "Authentication configuration is incomplete.");
  }
  return jwt.sign(
    { sub: user.id, role: user.role },
    secret,
    { expiresIn: remember ? "7d" : "1d", issuer: "woodcraft", audience: "woodcraft-client" },
  );
}

export async function registerCustomer({ name, email, phone, password }) {
  const [emailExists, phoneExists] = await Promise.all([
    prisma.user.findUnique({ where: { email } }),
    prisma.user.findUnique({ where: { phone } }),
  ]);
  if (emailExists || phoneExists) {
    throw new AuthError(409, "An account already exists with this email or phone number.", "ACCOUNT_EXISTS");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone,
      passwordHash,
      role: "CUSTOMER",
      isActive: true,
    },
  });
  return safeUser(user);
}

export async function verifyChallenge(challengeId, otp, purpose) {
  const challenge = await prisma.authChallenge.findUnique({ where: { id: challengeId } });
  if (!challenge || challenge.purpose !== purpose || challenge.usedAt) {
    throw new AuthError(400, "This verification request is invalid or no longer available.");
  }
  if (challenge.expiresAt <= new Date()) {
    throw new AuthError(400, "The verification code has expired.");
  }
  if (challenge.attempts >= 5) {
    throw new AuthError(429, "Too many verification attempts. Request a new code.");
  }
  if (challenge.otpHash !== hashOtp(otp)) {
    await prisma.authChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AuthError(400, "The verification code is incorrect.");
  }
  return challenge;
}

export async function authenticate(identity, password) {
  const normalized = String(identity || "").trim();
  const isEmail = normalized.includes("@");
  const user = await prisma.user.findFirst({
    where: isEmail
      ? { email: { equals: normalized.toLowerCase(), mode: "insensitive" } }
      : { phone: normalized.replace(/[^\d+]/g, "") },
  });

  if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AuthError(401, "The email/phone or password is incorrect.", "INVALID_CREDENTIALS");
  }
  if (!user.isActive) {
    throw new AuthError(403, "This account is not active.", "ACCOUNT_INACTIVE");
  }
  return safeUser(user);
}

export async function requestPasswordReset(identity) {
  const normalized = String(identity || "").trim();
  const isEmail = normalized.includes("@");
  const user = await prisma.user.findFirst({
    where: isEmail
      ? { email: { equals: normalized.toLowerCase(), mode: "insensitive" } }
      : { phone: normalized.replace(/[^\d+]/g, "") },
  });

  if (!user?.email) return { requested: true };

  const otp = generateOtp();
  const expiryMinutes = Number(process.env.OTP_EXPIRY_MINUTES) || 10;
  const existingResetChallenges = await prisma.authChallenge.findMany({
    where: { purpose: "PASSWORD_RESET", usedAt: null },
  });
  const existingResetIds = existingResetChallenges
    .filter((challenge) => challenge.payload?.userId === user.id)
    .map((challenge) => challenge.id);
  if (existingResetIds.length) {
    await prisma.authChallenge.updateMany({
      where: { id: { in: existingResetIds } },
      data: { usedAt: new Date() },
    });
  }
  const challenge = await prisma.authChallenge.create({
    data: {
      purpose: "PASSWORD_RESET",
      target: user.email,
      otpHash: hashOtp(otp),
      resendAt: new Date(),
      expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
      payload: { userId: user.id, email: user.email },
    },
  });

  const delivery = await sendPasswordResetOtpEmail({ email: user.email, otp });
  if (!delivery.delivered && process.env.NODE_ENV === "production") {
    await prisma.authChallenge.update({
      where: { id: challenge.id },
      data: { usedAt: new Date() },
    });
    return { requested: true };
  }

  return {
    requested: true,
    challengeId: challenge.id,
    target: user.email,
    devOtp: process.env.NODE_ENV !== "production" ? otp : undefined,
  };
}

export async function resetPassword(challengeId, otp, password) {
  const challenge = await verifyChallenge(challengeId, otp, "PASSWORD_RESET");
  const userId = challenge.payload?.userId;
  if (!userId) throw new AuthError(400, "The reset request is invalid.");

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    }),
    prisma.authChallenge.update({
      where: { id: challenge.id },
      data: { usedAt: new Date() },
    }),
  ]);
}
