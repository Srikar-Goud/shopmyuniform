import express from "express";
import sharp from "sharp";
import mongoose from "mongoose";
import { protect, requireAdmin } from "../middleware/auth.js";
import { throttle } from "../services/cache.js";
import { record } from "./admin.js";
const Media = mongoose.model("Media", new mongoose.Schema({ webp: Buffer }, { timestamps: true }));
const router = express.Router();
router.post(
  "/",
  protect,
  requireAdmin,
  throttle("upload", 24, 60000, true),
  record,
  express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "4mb" }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body)) return res.status(415).json({ message: "Upload JPEG, PNG or WebP" });
    let webp;
    try {
      const image = sharp(req.body, { limitInputPixels: 16000000 });
      const { format, pages } = await image.metadata();
      if (req.get("content-type") !== "image/" + format || pages > 1) throw new Error();
      webp = await image
        .rotate()
        .resize(1600, 2000, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      return res.status(400).json({ message: "Invalid or oversized image" });
    }
    const media = await Media.create({ webp });
    res.status(201).json({ path: "/media/" + media.id });
  },
);
router.get("/:id", throttle("media", 600), async (req, res) => {
  const image = await Media.findById(req.params.id);
  if (!image) return res.sendStatus(404);
  res
    .set({
      "Cross-Origin-Resource-Policy": "cross-origin",
      "Cache-Control": "public,max-age=31536000,immutable",
    })
    .type("image/webp")
    .send(image.webp);
});
export default router;
