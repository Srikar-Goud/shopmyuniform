import "dotenv/config";
import compression from "compression";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { observe, registry } from "./services/metrics.js";
import express from "express";
import cors from "cors";

import { notFound, errorHandler } from "./middleware/errorHandler.js";

import authRoutes from "./routes/authRoutes.js";
import schoolRoutes from "./routes/schoolRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

export const app = express();
const origins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((url) => url.trim());
if (process.env.TRUST_PROXY_CIDRS)
  app.set(
    "trust proxy",
    process.env.TRUST_PROXY_CIDRS.split(",").map((s) => s.trim()),
  );
app.use(observe);
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: origins, credentials: true }));
app.use(cookieParser());
// Only compress public resources, never responses containing credentials or PII.
app.use(
  compression({
    threshold: 768,
    brotli: { enabled: true },
    filter: (req, res) =>
      req.method === "GET" &&
      /^\/api\/(schools|products)(\/|$)/.test(req.originalUrl.split("?")[0]) &&
      compression.filter(req, res),
  }),
);
import { webhook } from "./services/payments.js";
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "64kb" }), webhook);
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.headers.origin && !origins.includes(req.headers.origin)) return res.sendStatus(403);
  if (req.path === "/api/media") return next();
  if (["POST", "PUT", "PATCH"].includes(req.method)) {
    if (!req.is("application/json") || !req.body || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Expected a JSON object" });
    }
  }
  next();
});
app.get("/metrics", async (req, res) => {
  if (!process.env.METRICS_TOKEN || req.headers.authorization !== "Bearer " + process.env.METRICS_TOKEN) {
    return res.sendStatus(404);
  }
  res.type(registry.contentType).send(await registry.metrics());
});
app.get("/api/ready", async (req, res) => {
  try {
    const { setName, msg } = await mongoose.connection.db.admin().command({ hello: 1 });
    const ready = Boolean(setName || msg === "isdbgrid");
    res.status(ready ? 200 : 503).json({ ready });
  } catch {
    res.status(503).json({ ready: false });
  }
});
app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

import admin, { announcement } from "./routes/admin.js";
import media from "./routes/media.js";
app.use("/api/media", media);
app.use("/api/admin", admin);
app.get("/api/announcement", announcement);
app.use("/api/auth", authRoutes);
app.use("/api/schools", schoolRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/chat", chatRoutes);

app.use(notFound);
app.use(errorHandler);
