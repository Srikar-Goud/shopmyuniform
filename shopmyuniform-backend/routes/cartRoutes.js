import express from "express";
import { getCart, addToCart, updateCartItem, removeCartItem } from "../controllers/cartController.js";
import { protect } from "../middleware/auth.js";

import { throttle } from "../services/cache.js";
const router = express.Router();
router.use(throttle("cart", 240));

router.use(protect);
router.get("/", getCart);
router.post("/items", addToCart);
router.put("/items/:itemId", updateCartItem);
router.delete("/items/:itemId", removeCartItem);

export default router;
