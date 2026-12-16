import { record } from "./admin.js";
import { throttle } from "../services/cache.js";
import { body, product } from "../middleware/validation.js";
import { protect, requireAdmin } from "../middleware/auth.js";
import express from "express";
import { listProducts, getProduct, createProduct, updateProduct } from "../controllers/productController.js";

const router = express.Router();
const search = throttle("search", 180);

router.get(
  "/",
  throttle("browse", 600),
  (req, res, next) => (req.query.q ? search(req, res, next) : next()),
  listProducts,
);
router.get("/:id", getProduct);
router.post("/", protect, requireAdmin, record, body(product), createProduct);
router.put("/:id", protect, requireAdmin, record, body(product.partial()), updateProduct);

export default router;
