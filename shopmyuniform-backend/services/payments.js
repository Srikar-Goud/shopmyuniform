import { createHmac, timingSafeEqual } from "node:crypto";
import Order from "../models/Order.js";
import User from "../models/User.js";
import { mail, mailEnabled } from "./mail.js";
export function methods() {
  const options = [];
  if (process.env.ENABLE_COD === "true") options.push("Cash on delivery");
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET)
    options.push("Online");
  return options.length ? options : ["Unpaid order"];
}
export async function notifyOrder(order) {
  if (!mailEnabled()) return;
  try {
    const user = await User.findOne({ _id: order.user, verified: true }).select("email").lean();
    if (user)
      await mail(
        user.email,
        "Order " + order.orderNumber + " · " + order.status,
        [
          ...order.items.map((i) => [i.name, i.colour, i.size, "×", i.quantity].filter(Boolean).join(" ")),
          "Total ₹" + order.total,
          order.status,
        ].join("\n"),
      );
  } catch {
    console.error("Order email failed");
  }
}
export async function startPayment(req, res) {
  if (!methods().includes("Online")) return res.sendStatus(503);
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user.id,
    method: "Online",
    status: "Placed",
    payment: "Pending",
  });
  if (!order) return res.status(409).json({ message: "Payment unavailable" });
  const key = process.env.RAZORPAY_KEY_ID,
    amount = Math.round(order.total * 100);
  if (!order.gatewayId) {
    const auth = Buffer.from(key + ":" + process.env.RAZORPAY_KEY_SECRET).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: "Basic " + auth, "Content-Type": "application/json" },
      body: JSON.stringify({ currency: "INR", receipt: order.orderNumber, amount }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return res.status(502).json({ message: "Payment service unavailable" });
    const result = await response.json();
    if (!result.id || result.amount !== amount || result.currency !== "INR") return res.sendStatus(502);
    order.gatewayId = result.id;
    await order.save();
  }
  res.json({ key, amount, currency: "INR", order_id: order.gatewayId });
}
export async function webhook(req, res) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.get("x-razorpay-signature") || "";
  if (
    !secret ||
    !Buffer.isBuffer(req.body) ||
    !/^[a-f0-9]{64}$/.test(signature) ||
    !timingSafeEqual(createHmac("sha256", secret).update(req.body).digest(), Buffer.from(signature, "hex"))
  )
    return res.sendStatus(400);
  const event = JSON.parse(req.body);
  if (event.event !== "payment.captured") return res.sendStatus(204);
  const p = event.payload?.payment?.entity;
  if (
    !p ||
    typeof p.order_id !== "string" ||
    !p.order_id ||
    typeof p.id !== "string" ||
    !p.id ||
    p.currency !== "INR" ||
    p.status !== "captured" ||
    !Number.isSafeInteger(p.amount)
  )
    return res.sendStatus(400);
  const order = await Order.findOne({ gatewayId: p.order_id, method: "Online" });
  if (!order || Math.round(order.total * 100) !== p.amount) return res.sendStatus(409);
  if (order.paymentId) return res.sendStatus(order.paymentId === p.id ? 204 : 409);
  order.payment = order.status === "Cancelled" ? "Refund required" : "Paid";
  order.paymentId = p.id;
  await order.save();
  res.sendStatus(204);
}
