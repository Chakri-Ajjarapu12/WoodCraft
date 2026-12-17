import express from "express";
import * as adminController from "../controllers/adminController.js";
import { authenticateRequest, requireRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateRequest, requireRoles("ADMIN"));

router.get("/dashboard", adminController.dashboard);

router.get("/products", adminController.listProducts);
router.post("/products", adminController.createProduct);
router.get("/products/:productId", adminController.getProduct);
router.put("/products/:productId", adminController.updateProduct);
router.patch("/products/:productId", adminController.updateProduct);
router.delete("/products/:productId", adminController.deactivateProduct);

router.get("/categories", adminController.listCategories);
router.post("/categories", adminController.createCategory);
router.put("/categories/:categoryId", adminController.updateCategory);
router.patch("/categories/:categoryId", adminController.updateCategory);
router.delete("/categories/:categoryId", adminController.deleteCategory);

router.get("/wood-types", adminController.listWoodTypes);
router.post("/wood-types", adminController.createWoodType);
router.put("/wood-types/:woodTypeId", adminController.updateWoodType);
router.patch("/wood-types/:woodTypeId", adminController.updateWoodType);
router.delete("/wood-types/:woodTypeId", adminController.deleteWoodType);

router.get("/orders", adminController.listOrders);
router.get("/custom-orders", adminController.listCustomOrders);
router.get("/orders/:orderId", adminController.getOrder);
router.patch("/orders/:orderId/status", adminController.updateOrderStatus);
router.patch("/orders/:orderId/delivery-date", adminController.updateEstimatedDeliveryDate);
router.post("/orders/:orderId/assignments", adminController.createAssignment);
router.patch("/assignments/:assignmentId", adminController.updateAssignment);
router.delete("/assignments/:assignmentId", adminController.cancelAssignment);

router.get("/customers", adminController.listCustomers);
router.get("/customers/:customerId", adminController.getCustomer);

router.get("/workers", adminController.listWorkers);
router.post("/workers", adminController.createWorker);
router.patch("/workers/:workerId", adminController.updateWorker);
router.delete("/workers/:workerId", adminController.deactivateWorker);

export default router;
