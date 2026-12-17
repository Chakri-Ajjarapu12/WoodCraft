import jwt from "jsonwebtoken";
import { prisma } from "../config/database.js";

export async function authenticateRequest(request, response, next) {
  const cookieName = process.env.COOKIE_NAME || "woodcraft_session";
  const token = request.cookies?.[cookieName];
  if (!token) {
    return response.status(401).json({ success: false, message: "Authentication required." });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "woodcraft",
      audience: "woodcraft-client",
    });
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) {
      return response.status(401).json({ success: false, message: "Session is invalid or inactive." });
    }
    request.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      aboutMe: user.aboutMe,
      profilePicture: user.profilePicture,
      displayName: user.displayName,
      dashboardPreferences: user.dashboardPreferences,
      role: user.role,
      isActive: user.isActive,
    };
    next();
  } catch {
    return response.status(401).json({ success: false, message: "Session is invalid or expired." });
  }
}

export function requireRoles(...roles) {
  return (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return response.status(403).json({ success: false, message: "You do not have permission to access this resource." });
    }
    next();
  };
}
