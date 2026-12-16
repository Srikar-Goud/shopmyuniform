import { record } from "./admin.js";
import { body, shipping } from "../middleware/validation.js";
import { throttle } from "../services/cache.js";
import express from "express";
import {
  checkout,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  requestReturn,
} from "../controllers/orderController.js";
import { protect, requireAdmin } from "../middleware/auth.js";

import { startPayment } from "../services/payments.js";
const router = express.Router();

router.use(protect);
router.post("/checkout", throttle("checkout", 10, 60000, true), body(shipping), checkout);
router.get("/my-orders", getMyOrders);
router.post("/:id/payment", throttle("payment", 5, 60000, true), startPayment);
router.post(
  "/:id/cancel",
  (req, res, next) => {
    req.customerCancel = true;
    req.body = { status: "Cancelled" };
    next();
  },
  updateOrderStatus,
);
router.get("/:id", getOrderById);
router.patch("/:id/status", requireAdmin, record, updateOrderStatus);
router.post("/:id/return", requestReturn);

export default router;
