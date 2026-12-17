import bcrypt from "bcryptjs";
import { prisma } from "../config/database.js";

export class ProfileError extends Error {
  constructor(status, message, code = "PROFILE_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phonePattern = /^[+\d][\d\s()+-]{7,29}$/;

function requiredText(value, label, maximum) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw new ProfileError(400, `${label} is required and must be no more than ${maximum} characters.`);
  }
  return value.trim();
}

function optionalText(value, label, maximum) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > maximum) {
    throw new ProfileError(400, `${label} must be no more than ${maximum} characters.`);
  }
  return value.trim();
}

function validatePassword(password) {
  return typeof password === "string" && password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password);
}

export async function getCustomerProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }] },
    },
  });
  if (!user) throw new ProfileError(404, "Profile not found.");
  return {
    id: user.id,
    name: user.name,
    displayName: user.displayName,
    email: user.email,
    phone: user.phone,
    aboutMe: user.aboutMe,
    profilePicture: user.profilePicture,
    dashboardPreferences: user.dashboardPreferences || {},
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    addresses: user.addresses,
  };
}

export async function updateCustomerProfile(userId, input) {
  const data = {};
  if (Object.prototype.hasOwnProperty.call(input, "name")) data.name = requiredText(input.name, "Full name", 120);
  if (Object.prototype.hasOwnProperty.call(input, "phone")) {
    const phone = requiredText(input.phone, "Phone", 30);
    if (!phonePattern.test(phone)) throw new ProfileError(400, "Enter a valid phone number.");
    data.phone = phone;
  }
  if (Object.prototype.hasOwnProperty.call(input, "displayName")) {
    data.displayName = optionalText(input.displayName, "Preferred display name", 120);
  }
  if (Object.prototype.hasOwnProperty.call(input, "aboutMe")) {
    if (typeof input.aboutMe !== "string" || input.aboutMe.trim().length > 1000) {
      throw new ProfileError(400, "About Me must be no more than 1000 characters.");
    }
    data.aboutMe = input.aboutMe.trim() || null;
  }
  if (Object.prototype.hasOwnProperty.call(input, "profilePicture")) {
    if (input.profilePicture === null || input.profilePicture === "") {
      data.profilePicture = null;
    } else if (typeof input.profilePicture !== "string"
      || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(input.profilePicture)
      || input.profilePicture.length > 3_000_000) {
      throw new ProfileError(400, "Profile picture must be a JPEG, PNG or WebP image under 2 MB.");
    } else {
      data.profilePicture = input.profilePicture;
    }
  }
  if (Object.prototype.hasOwnProperty.call(input, "dashboardPreferences")) {
    if (!input.dashboardPreferences || typeof input.dashboardPreferences !== "object" || Array.isArray(input.dashboardPreferences)) {
      throw new ProfileError(400, "Dashboard preferences must be an object.");
    }
    const supported = ["showRecentOrders", "showWishlist", "showCart", "compactStats"];
    const preferences = {};
    for (const key of supported) {
      if (Object.prototype.hasOwnProperty.call(input.dashboardPreferences, key)) {
        if (typeof input.dashboardPreferences[key] !== "boolean") {
          throw new ProfileError(400, `${key} must be true or false.`);
        }
        preferences[key] = input.dashboardPreferences[key];
      }
    }
    data.dashboardPreferences = preferences;
  }

  if (Object.prototype.hasOwnProperty.call(input, "email")) {
    const email = String(input.email || "").trim().toLowerCase();
    if (!emailPattern.test(email) || email.length > 254) {
      throw new ProfileError(400, "Enter a valid email address.");
    }
    if (!input.currentPassword || typeof input.currentPassword !== "string") {
      throw new ProfileError(400, "Your current password is required to change email.", "PASSWORD_REQUIRED");
    }
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, passwordHash: true } });
    if (!user?.passwordHash || !(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
      throw new ProfileError(403, "The current password is incorrect.", "INVALID_PASSWORD");
    }
    const existing = await prisma.user.findFirst({ where: { email, NOT: { id: userId } } });
    if (existing) throw new ProfileError(409, "An account already uses this email.", "EMAIL_EXISTS");
    data.email = email;
  }

  if (!Object.keys(data).length) throw new ProfileError(400, "No supported profile changes were provided.");
  delete data.role;
  delete data.isActive;
  delete data.passwordHash;

  try {
    await prisma.user.update({ where: { id: userId }, data });
  } catch (error) {
    if (error.code === "P2002") throw new ProfileError(409, "The email or phone number is already in use.");
    throw error;
  }
  return getCustomerProfile(userId);
}

export async function changeCustomerPassword(userId, input) {
  if (!validatePassword(input.newPassword)) {
    throw new ProfileError(400, "Use 8 characters with uppercase, lowercase and a number.", "WEAK_PASSWORD");
  }
  if (input.newPassword !== input.confirmPassword) {
    throw new ProfileError(400, "New passwords do not match.", "PASSWORD_MISMATCH");
  }
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user?.passwordHash || !(await bcrypt.compare(String(input.currentPassword || ""), user.passwordHash))) {
    throw new ProfileError(403, "The current password is incorrect.", "INVALID_PASSWORD");
  }
  if (await bcrypt.compare(input.newPassword, user.passwordHash)) {
    throw new ProfileError(400, "Choose a password different from your current password.", "PASSWORD_REUSED");
  }
  const passwordHash = await bcrypt.hash(input.newPassword, 12);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  return { changed: true };
}

function addressInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ProfileError(400, "Address details are required.");
  }
  const phone = requiredText(input.phone, "Phone", 30);
  if (!phonePattern.test(phone)) throw new ProfileError(400, "Enter a valid delivery phone number.");
  return {
    fullName: requiredText(input.fullName, "Full name", 120),
    phone,
    addressLine1: requiredText(input.addressLine1, "Address", 250),
    addressLine2: optionalText(input.addressLine2, "Address line 2", 250),
    city: requiredText(input.city, "City", 100),
    state: requiredText(input.state, "State", 100),
    postalCode: requiredText(input.postalCode, "Postal code", 20),
    country: optionalText(input.country, "Country", 100) || "India",
  };
}

export async function listCustomerAddresses(userId) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });
}

export async function createCustomerAddress(userId, input) {
  const data = addressInput(input);
  return prisma.$transaction(async (transaction) => {
    if (input.isDefault === true) {
      await transaction.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
    }
    const existingCount = await transaction.address.count({ where: { userId } });
    return transaction.address.create({
      data: { ...data, userId, isDefault: input.isDefault === true || existingCount === 0 },
    });
  });
}

export async function updateCustomerAddress(userId, addressId, input) {
  if (!uuidPattern.test(addressId)) throw new ProfileError(400, "Address ID must be a valid ID.");
  const data = addressInput(input);
  return prisma.$transaction(async (transaction) => {
    const address = await transaction.address.findFirst({ where: { id: addressId, userId } });
    if (!address) throw new ProfileError(404, "Address not found.");
    if (input.isDefault === true) {
      await transaction.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
    }
    return transaction.address.update({
      where: { id: addressId },
      data: { ...data, isDefault: input.isDefault === true ? true : address.isDefault },
    });
  });
}

export async function setDefaultCustomerAddress(userId, addressId) {
  if (!uuidPattern.test(addressId)) throw new ProfileError(400, "Address ID must be a valid ID.");
  return prisma.$transaction(async (transaction) => {
    const address = await transaction.address.findFirst({ where: { id: addressId, userId } });
    if (!address) throw new ProfileError(404, "Address not found.");
    await transaction.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
    return transaction.address.update({ where: { id: addressId }, data: { isDefault: true } });
  });
}

export async function deleteCustomerAddress(userId, addressId) {
  if (!uuidPattern.test(addressId)) throw new ProfileError(400, "Address ID must be a valid ID.");
  return prisma.$transaction(async (transaction) => {
    const address = await transaction.address.findFirst({ where: { id: addressId, userId } });
    if (!address) throw new ProfileError(404, "Address not found.");
    await transaction.address.delete({ where: { id: addressId } });
    if (address.isDefault) {
      const replacement = await transaction.address.findFirst({ where: { userId }, orderBy: { updatedAt: "desc" } });
      if (replacement) await transaction.address.update({ where: { id: replacement.id }, data: { isDefault: true } });
    }
  });
}

export async function getCustomerDashboard(userId) {
  const [profile, orders, cart, wishlist] = await Promise.all([
    getCustomerProfile(userId),
    prisma.order.findMany({
      where: { userId },
      include: { items: { select: { productName: true, quantity: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.cart.findUnique({ where: { userId }, include: { items: true } }),
    prisma.wishlist.findUnique({ where: { userId }, include: { items: true } }),
  ]);
  const pendingStatuses = ["PENDING", "CONFIRMED", "CUSTOMIZATION_APPROVED", "PROCESSING", "IN_PRODUCTION", "QUALITY_CHECK", "READY_FOR_DELIVERY", "SHIPPED"];
  const pendingCount = orders.filter((order) => pendingStatuses.includes(order.status)).length;
  const deliveredCount = orders.filter((order) => order.status === "DELIVERED").length;
  const completionFields = [
    profile.name,
    profile.email,
    profile.phone,
    profile.profilePicture,
    profile.aboutMe,
    profile.addresses.length > 0,
  ];
  const completion = Math.round((completionFields.filter(Boolean).length / completionFields.length) * 100);
  return {
    profile,
    stats: {
      totalOrders: orders.length,
      pendingOrders: pendingCount,
      deliveredOrders: deliveredCount,
      cartItems: cart?.items.length || 0,
      wishlistItems: wishlist?.items.length || 0,
      profileCompletion: completion,
    },
    recentOrders: orders.slice(0, 5),
  };
}
