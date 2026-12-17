import express from "express";
import { getCategories, getProductById, getProducts, getWoodTypes } from "../controllers/catalogController.js";

const router = express.Router();

router.get("/products", getProducts);
router.get("/products/:id", getProductById);
router.get("/categories", getCategories);
router.get("/wood-types", getWoodTypes);

export default router;
