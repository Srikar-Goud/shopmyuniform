import { publicProduct, featured } from "../services/catalog.js";
import { readCatalog, invalidateCatalog } from "../services/cache.js";
import { after, cursorFor } from "../utils/cursor.js";
import Product from "../models/Product.js";

// Coalesce identical page fills. Checkout and product detail always read MongoDB.
const pending = new Map();
async function fetchPage(filter, page, limit, cursor, sort) {
  const query = Product.find({ ...filter, ...after(cursor) })
    .populate("school", "name address")
    .sort(
      ["low", "high"].includes(sort)
        ? { price: sort === "low" ? 1 : -1, _id: 1 }
        : { createdAt: -1, _id: -1 },
    )
    .lean();
  if (cursor !== undefined) {
    const rows = await query.limit(limit + 1);
    const nextCursor = rows.length > limit ? cursorFor(rows[limit - 1]) : null;
    return JSON.stringify({
      products: rows.slice(0, limit).map(publicProduct),
      nextCursor,
    });
  }
  const offset = (page - 1) * limit;
  // Use whole pages so successive windows never overlap, even with custom limits.
  const windowSize = sort === "featured" ? Math.floor(100 / limit) * limit : limit;
  const start = offset - (offset % windowSize);
  const [rows, total] = await Promise.all([
    query.skip(start).limit(windowSize),
    Product.countDocuments(filter),
  ]);
  const products = (sort === "featured" ? featured(rows) : rows)
    .slice(offset - start, offset - start + limit)
    .map(publicProduct);
  return JSON.stringify({
    products,
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}

// GET /api/products?school=&category=&q=&gender=&page=&limit=
export const listProducts = async (req, res, next) => {
  try {
    const { size, min, max, sort, school, category, q, gender, page = 1, limit = 20 } = req.query;
    if (
      ![size, min, max, sort, school, category, q, gender].every(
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
    if (
      (sort && !["low", "high", "featured", "newest"].includes(sort)) ||
      [min, max].some((v) => v && !/^\d{1,8}$/.test(v)) ||
      (min && max && Number(min) > Number(max)) ||
      (sort && req.query.cursor !== undefined)
    )
      return res.status(400).json({ message: "Invalid price range or sort" });
    const filter = { isActive: true };

    if (size) filter.sizes = { $elemMatch: { label: size, stock: { $gt: 0 } } };
    if (min || max)
      filter.price = {
        ...(min && { $gte: Number(min) }),
        ...(max && { $lte: Number(max) }),
      };
    if (school) filter.school = school;
    if (category) filter.category = category;
    if (gender) filter.gender = gender;
    if (q) filter.$text = { $search: q };

    const { cursor } = req.query;
    if (cursor !== undefined && typeof cursor !== "string") {
      return res.status(400).json({ message: "Invalid cursor" });
    }
    const key = JSON.stringify([
      "catalog-v2",
      min,
      max,
      size,
      sort,
      school,
      category,
      q,
      gender,
      page,
      limit,
      cursor,
    ]);
    if (!pending.has(key)) {
      pending.set(
        key,
        readCatalog(key, () => fetchPage(filter, Number(page), Number(limit), cursor, sort)).finally(() =>
          pending.delete(key),
        ),
      );
    }
    const { json, result } = await pending.get(key);
    res.set("X-Catalog-Cache", result).type("json").send(json);
  } catch (err) {
    next(err);
  }
};

export const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true,
    })
      .populate("school", "name address")
      .lean();
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ product: publicProduct(product) });
  } catch (err) {
    next(err);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    await invalidateCatalog();
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const stamp = req.get("If-Unmodified-Since");
    if (req.body.sizes && !stamp)
      return res.status(409).json({ message: "Reload product before updating stock" });
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, ...(stamp ? { updatedAt: new Date(stamp) } : {}) },
      { $set: req.body },
      { returnDocument: "after", runValidators: true },
    );
    if (!product) return res.status(404).json({ message: "Product not found" });
    await invalidateCatalog();
    res.json({ product });
  } catch (err) {
    next(err);
  }
};
