import { after, cursorFor } from "../utils/cursor.js";
import Product from "../models/Product.js";

// Only identical public reads that overlap in time share work. No stock snapshots persist.
const pending = new Map();
async function fetchPage(filter, page, limit, cursor) {
  const query = Product.find({ ...filter, ...after(cursor) })
    .populate("school", "name")
    .sort({ createdAt: -1, _id: -1 })
    .lean();
  if (cursor !== undefined) {
    const rows = await query.limit(limit + 1);
    const nextCursor = rows.length > limit ? cursorFor(rows[limit - 1]) : null;
    return JSON.stringify({ products: rows.slice(0, limit), nextCursor });
  }
  const [products, total] = await Promise.all([
    query.skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  return JSON.stringify({ products, total, page, pages: Math.ceil(total / limit) });
}

// GET /api/products?school=&category=&q=&gender=&page=&limit=
export const listProducts = async (req, res, next) => {
  try {
    const { school, category, q, gender, page = 1, limit = 20 } = req.query;
    if (
      ![school, category, q, gender].every(
        (v) => v === undefined || (typeof v === "string" && v.length <= 120),
      ) ||
      (school && !/^[a-f0-9]{24}$/i.test(school)) ||
      !/^\d+$/.test(String(page)) ||
      !/^\d+$/.test(String(limit)) ||
      Array.isArray(page) ||
      Array.isArray(limit) ||
      page < 1 ||
      page > 10000 ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({ message: "Invalid catalog filters or pagination" });
    }
    const filter = { isActive: true };

    if (school) filter.school = school;
    if (category) filter.category = category;
    if (gender) filter.gender = gender;
    if (q) filter.$text = { $search: q };

    const { cursor } = req.query;
    if (cursor !== undefined && typeof cursor !== "string") {
      return res.status(400).json({ message: "Invalid cursor" });
    }
    const key = JSON.stringify([school, category, q, gender, page, limit, cursor]);
    if (!pending.has(key)) {
      pending.set(
        key,
        fetchPage(filter, Number(page), Number(limit), cursor).finally(() => pending.delete(key)),
      );
    }
    res.type("json").send(await pending.get(key));
  } catch (err) {
    next(err);
  }
};

export const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, isActive: true })
      .populate("school", "name")
      .lean();
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ product });
  } catch (err) {
    next(err);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { returnDocument: "after", runValidators: true },
    );
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ product });
  } catch (err) {
    next(err);
  }
};
