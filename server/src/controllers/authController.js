import { rateLimit } from "express-rate-limit";
import {
  AuthError,
  authenticate,
  createSessionToken,
  registerCustomer,
  requestPasswordReset,
  resetPassword as resetPasswordService,
  safeUser,
} from "../services/authService.js";
import {
  normalizeEmail,
  normalizePhone,
  validatePassword,
  validateRegistration,
  validateEmail,
  validatePhone,
} from "../validators/authValidators.js";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Try again later." },
});

export const resetLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many password reset attempts. Try again later." },
});

const cookieOptions = (remember = false) => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  maxAge: (remember ? 7 : Number(process.env.AUTH_COOKIE_DAYS) || 1) * 24 * 60 * 60 * 1000,
  path: "/",
});

export async function register(request, response, next) {
  try {
    const body = {
      name: String(request.body.name || "").trim(),
      email: normalizeEmail(request.body.email),
      phone: normalizePhone(request.body.phone),
      password: request.body.password,
      confirmPassword: request.body.confirmPassword,
    };
    const errors = validateRegistration(body);
    if (Object.keys(errors).length) {
      return response.status(400).json({ success: false, message: "Please correct the registration fields.", errors });
    }
    const user = await registerCustomer(body);
    const token = createSessionToken(user);
    response.cookie(process.env.COOKIE_NAME || "woodcraft_session", token, cookieOptions(false));
    return response.status(201).json({
      success: true,
      message: "Registration successful.",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export async function login(request, response, next) {
  try {
    const identity = String(request.body.identity || "").trim();
    const password = String(request.body.password || "");
    if (!identity || !password) {
      return response.status(400).json({ success: false, message: "Email/phone and password are required." });
    }
    if (identity.includes("@") && !validateEmail(identity)) {
      return response.status(400).json({ success: false, message: "Enter a valid email address." });
    }
    if (!identity.includes("@") && !validatePhone(identity)) {
      return response.status(400).json({ success: false, message: "Enter a valid phone number." });
    }

    const user = await authenticate(identity, password);
    const token = createSessionToken(user, Boolean(request.body.rememberMe));
    response.cookie(process.env.COOKIE_NAME || "woodcraft_session", token, cookieOptions(Boolean(request.body.rememberMe)));
    return response.status(200).json({ success: true, message: "Login successful.", data: { user } });
  } catch (error) {
    next(error);
  }
}

export function logout(_request, response) {
  response.clearCookie(process.env.COOKIE_NAME || "woodcraft_session", {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: process.env.COOKIE_SAME_SITE || "lax",
    path: "/",
  });
  return response.status(200).json({ success: true, message: "Logout successful." });
}

export function me(request, response) {
  return response.status(200).json({ success: true, data: { user: safeUser(request.user) } });
}

export function maskEmail(email) {
  const value = String(email || "");
  const [local, domain] = value.split("@");
  if (!domain) return value;
  return `${local.slice(0, 2)}${"*".repeat(Math.max(local.length - 2, 2))}@${domain}`;
}

export async function forgotPassword(request, response, next) {
  try {
    const identity = String(request.body.identity || "").trim();
    if (!identity) {
      return response.status(400).json({ success: false, message: "Email or phone number is required." });
    }
    const result = await requestPasswordReset(identity);
    return response.status(200).json({
      success: true,
      message: "If an account is available, password reset instructions have been sent.",
      data: result.challengeId
        ? {
            challengeId: result.challengeId,
            target: maskEmail(result.target),
            ...(process.env.NODE_ENV !== "production" && result.devOtp ? { devOtp: result.devOtp } : {}),
          }
        : undefined,
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(request, response, next) {
  try {
    const { challengeId, otp, password, confirmPassword } = request.body;
    if (!challengeId || !/^\d{6}$/.test(String(otp || ""))) {
      return response.status(400).json({ success: false, message: "A valid verification code is required." });
    }
    if (!validatePassword(password) || password !== confirmPassword) {
      return response.status(400).json({
        success: false,
        message: "Password requirements were not met.",
        errors: {
          password: validatePassword(password) ? undefined : "Use 8 characters with uppercase, lowercase and a number.",
          confirmPassword: password === confirmPassword ? undefined : "Passwords do not match.",
        },
      });
    }
    await resetPasswordService(challengeId, String(otp), password);
    return response.status(200).json({ success: true, message: "Password reset successful." });
  } catch (error) {
    next(error);
  }
}
