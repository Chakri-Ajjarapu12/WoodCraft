export const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

export const normalizePhone = (value) => String(value || "").replace(/[^\d+]/g, "");

export function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value));
}

export function validatePhone(value) {
  return /^\+?\d{10,15}$/.test(normalizePhone(value));
}

export function validatePassword(value) {
  return typeof value === "string"
    && value.length >= 8
    && /[A-Z]/.test(value)
    && /[a-z]/.test(value)
    && /\d/.test(value);
}

export function validateRegistration(body) {
  const errors = {};
  if (!String(body.name || "").trim()) errors.name = "Full name is required.";
  if (!validateEmail(body.email)) errors.email = "Enter a valid email address.";
  if (!validatePhone(body.phone)) errors.phone = "Enter a valid phone number.";
  if (!validatePassword(body.password)) {
    errors.password = "Password must contain 8 characters with uppercase, lowercase and a number.";
  }
  if (body.password !== body.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}
