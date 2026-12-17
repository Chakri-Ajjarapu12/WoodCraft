import express from "express";
import {
  deleteCart,
  deleteCartItem,
  deleteWishlistItem,
  getCart,
  getWishlist,
  patchCartItem,
  postCartItem,
  postMoveWishlistItem,
  postWishlistItem,
} from "../controllers/shoppingController.js";
import { authenticateRequest, requireRoles } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(["/cart", "/wishlist"], authenticateRequest, requireRoles("CUSTOMER"));

router.get("/cart", getCart);
router.post("/cart/items", postCartItem);
router.patch("/cart/items/:itemId", patchCartItem);
router.delete("/cart/items/:itemId", deleteCartItem);
router.delete("/cart", deleteCart);

router.get("/wishlist", getWishlist);
router.post("/wishlist/items", postWishlistItem);
router.delete("/wishlist/items/:productId", deleteWishlistItem);
router.post("/wishlist/items/:productId/move-to-cart", postMoveWishlistItem);

export default router;
