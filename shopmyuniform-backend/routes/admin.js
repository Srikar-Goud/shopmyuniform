import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { protect, requireAdmin } from "../middleware/auth.js";
import { body } from "../middleware/validation.js";
import { throttle } from "../services/cache.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Coupon from "../models/Coupon.js";

const Audit = mongoose.model(
  "Audit",
  new mongoose.Schema({ actor: String, operation: String, resource: String }, { timestamps: true }),
);
const Banner = mongoose.model(
  "Banner",
  new mongoose.Schema({ key: { type: String, unique: true }, message: String }),
);
export async function announcement(req, res) {
  res.json({ message: (await Banner.findOne({ key: "home" }))?.message || "" });
}
export function record(req, res, next) {
  const operation = req.method + " " + req.baseUrl + req.route?.path,
    resource = req.params?.id || req.body?.code;
  if (req.method !== "GET")
    res.on("finish", () => {
      if (res.statusCode < 300)
        Audit.create({
          actor: req.user.id,
          operation,
          resource,
        }).catch(() => console.error("Audit write failed"));
    });
  next();
}
const router = express.Router();
router.use(protect, requireAdmin, throttle("staff", 100, 60000, true));
router.put(
  "/announcement",
  body(z.strictObject({ message: z.string().trim().max(160) })),
  record,
  async (req, res) => {
    await Banner.updateOne({ key: "home" }, { $set: req.body }, { upsert: true });
    res.sendStatus(204);
  },
);
router.put(
  "/coupons",
  body(
    z.strictObject({
      code: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9_-]{2,30}$/),
      percent: z.int().min(1).max(99),
      active: z.boolean(),
    }),
  ),
  record,
  async (req, res) => {
    await Coupon.updateOne({ code: req.body.code }, { $set: req.body }, { upsert: true });
    res.sendStatus(204);
  },
);
router.get("/overview", async (req, res) => {
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  const [today, pending, low, revenue] = await Promise.all([
    Order.countDocuments({ createdAt: { $gte: now } }),
    Order.countDocuments({
      status: { $in: ["Placed", "Confirmed", "Processing", "Packed", "Return Requested"] },
    }),
    Product.countDocuments({ isActive: true, "sizes.stock": { $lte: 4 } }),
    Order.aggregate([{ $match: { payment: "Paid" } }, { $group: { _id: null, sum: { $sum: "$total" } } }]),
  ]);
  res.json({ today, pending, low, paid: revenue[0]?.sum || 0 });
});
const sources = new Map([
  ["orders", Order],
  ["products", Product],
  ["customers", User],
  ["coupons", Coupon],
  ["audit", Audit],
]);
router.get("/:collection", async (req, res) => {
  const Model = sources.get(req.params.collection);
  const parsed = z
    .strictObject({
      page: z.coerce.number().int().min(1).max(10000),
      q: z.string().trim().max(80),
      status: z.string().max(32),
    })
    .safeParse(req.query);
  if (!Model || !parsed.success) return res.status(400).json({ message: "Invalid list" });
  const { page, q, status } = parsed.data;
  const filter = Model === User ? { guest: { $ne: true } } : {};
  if (Model === Order && status) filter.status = status;
  if (Model === Product && status === "low") filter["sizes.stock"] = { $lte: 4 };
  const fields = new Map([
    [Product, "name"],
    [Order, "orderNumber"],
    [User, "name"],
    [Audit, "operation"],
    [Coupon, "code"],
  ]);
  if (q) filter[fields.get(Model)] = { $regex: q.replace(/[^a-zA-Z0-9 _-]/g, "\\$&"), $options: "i" };
  const rows = await Model.find(filter)
    .select(Model === User ? "name email verified createdAt" : "")
    .sort({ _id: -1 })
    .skip((page - 1) * 20)
    .limit(21)
    .lean();
  res.json({ rows: rows.slice(0, 20), more: rows.length > 20 });
});
export default router;
