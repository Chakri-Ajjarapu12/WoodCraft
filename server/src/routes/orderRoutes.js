import express from "express";
import * as orderController from "../controllers/orderController.js";
import { authenticateRequest, requireRoles } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use("/orders", authenticateRequest, requireRoles("CUSTOMER"));
router.post("/orders", orderController.placeOrder);
router.get("/orders", orderController.listOrders);
router.get("/orders/:orderId", orderController.getOrder);

export default router;
