import { publicProduct } from "../services/catalog.js";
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
import Product from "../models/Product.js";
router.get("/batch", throttle("batch", 120), async (req, res) => {
  const ids = typeof req.query.ids === "string" ? req.query.ids.split(",") : [];
  if (!ids.length || ids.length > 50 || ids.some((id) => !/^[a-f0-9]{24}$/.test(id)))
    return res.status(400).json({ message: "Invalid product list" });
  const products = await Product.find({ _id: { $in: ids }, isActive: true })
    .populate("school", "name address")
    .lean();
  res.json({ products: products.map(publicProduct) });
});
router.get("/:id", getProduct);
router.post("/", protect, requireAdmin, record, body(product), createProduct);
router.put("/:id", protect, requireAdmin, record, body(product.partial()), updateProduct);

export default router;
