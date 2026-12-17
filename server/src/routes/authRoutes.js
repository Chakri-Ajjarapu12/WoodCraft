import express from "express";
import {
  authLimiter,
  forgotPassword,
  login,
  logout,
  me,
  register,
  resetLimiter,
  resetPassword,
} from "../controllers/authController.js";
import { authenticateRequest } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.get("/me", authenticateRequest, me);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", resetLimiter, resetPassword);

export default router;
