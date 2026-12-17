import express from "express";
import * as profileController from "../controllers/profileController.js";
import { authenticateRequest, requireRoles } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(
  ["/profile", "/customer/profile", "/addresses", "/customer/addresses", "/dashboard", "/customer/dashboard"],
  authenticateRequest,
  requireRoles("CUSTOMER"),
);

router.get(["/profile", "/customer/profile"], profileController.getProfile);
router.patch(["/profile", "/customer/profile"], profileController.updateProfile);
router.put(["/profile", "/customer/profile"], profileController.updateProfile);
router.post(["/profile/password", "/customer/profile/password"], profileController.changePassword);

router.get(["/addresses", "/customer/addresses"], profileController.getAddresses);
router.post(["/addresses", "/customer/addresses"], profileController.createAddress);
router.patch(["/addresses/:addressId", "/customer/addresses/:addressId"], profileController.updateAddress);
router.put(["/addresses/:addressId", "/customer/addresses/:addressId"], profileController.updateAddress);
router.patch(["/addresses/:addressId/default", "/customer/addresses/:addressId/default"], profileController.setDefaultAddress);
router.delete(["/addresses/:addressId", "/customer/addresses/:addressId"], profileController.deleteAddress);

router.get(["/dashboard", "/customer/dashboard"], profileController.getDashboard);

export default router;
