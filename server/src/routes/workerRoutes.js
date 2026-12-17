import express from "express";
import * as workerController from "../controllers/workerController.js";
import { authenticateRequest, requireRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateRequest, requireRoles("WORKER"));

router.get("/dashboard", workerController.dashboard);
router.get("/assignments", workerController.listAssignments);
router.get("/assignments/:assignmentId", workerController.getAssignment);
router.patch("/assignments/:assignmentId/status", workerController.updateAssignmentStatus);
router.post("/assignments/:assignmentId/notes", workerController.addProductionNote);
router.patch("/assignments/:assignmentId/quality", workerController.recordQualityInspection);
router.post("/assignments/:assignmentId/ready-for-delivery", workerController.markReadyForDelivery);

export default router;
