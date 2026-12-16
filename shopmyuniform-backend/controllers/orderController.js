import { after, cursorFor } from "../utils/cursor.js";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

function conflict(message) {
  return Object.assign(new Error(message), { status: 409, expose: true });
}

export const checkout = async (req, res, next) => {
  try {
    const checkoutKey = req.get("Idempotency-Key");
    if (!/^[a-zA-Z0-9_-]{16,100}$/.test(checkoutKey || "")) {
      return res.status(400).json({ message: "Idempotency-Key required" });
    }
    const { shippingAddress } = req.body;

    const { order, replay } = await mongoose.connection.transaction(async (session) => {
      const existing = await Order.findOne({ user: req.user.id, checkoutKey }).session(session);
      if (existing) {
        if (
          ["line1", "city", "state", "pincode"].some(
            (k) => existing.shippingAddress[k] !== shippingAddress[k],
          )
        ) {
          throw conflict("Checkout key already used with another address");
        }
        return { order: existing, replay: true };
      }
      const cart = await Cart.findOne({ user: req.user.id }).session(session);
      if (!cart?.items.length) throw conflict("Your cart is empty");

      const items = [];
      let total = 0;
      for (const item of cart.items) {
        if (!Number.isSafeInteger(item.quantity) || item.quantity < 1)
          throw conflict("Invalid cart quantity");
        const product = await Product.findOneAndUpdate(
          {
            _id: item.product,
            isActive: true,
            sizes: { $elemMatch: { label: item.size, stock: { $gte: item.quantity } } },
          },
          {
            $inc: { "sizes.$.stock": -item.quantity },
          },
          { session, projection: { colour: 1, name: 1, price: 1 } },
        ).lean();

        if (!product) throw conflict("An item is unavailable. Check your cart quantities.");
        if (product.price !== item.priceAtAdd)
          throw conflict(`Price changed for ${product.name}. Remove and re-add it.`);
        items.push({
          product: product._id,
          name: product.name,
          colour: product.colour,
          size: item.size,
          quantity: item.quantity,
          price: product.price,
        });
        total += Math.round(product.price * 100) * item.quantity;
      }

      const placed = new Order({
        checkoutKey,
        orderNumber: `SMU${randomBytes(8).toString("hex").toUpperCase()}`,
        user: req.user.id,
        items,
        total: total / 100,
        shippingAddress,
        statusHistory: [{ status: "Placed" }],
        expectedDeliveryDate: new Date(Date.now() + 7 * 86400000),
      });
      await placed.save({ session });
      cart.items = [];
      await cart.save({ session });
      return { order: placed };
    });
    order.checkoutKey = undefined;
    res.status(replay ? 200 : 201).json({ order });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/my-orders  -- always scoped to the authenticated user
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id, ...after(req.query.cursor) })
      .select("orderNumber status total createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .limit(21)
      .lean();
    const nextCursor = orders.length > 20 ? cursorFor(orders[19]) : null;
    res.json({ orders: orders.slice(0, 20), nextCursor });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id  -- ownership enforced by query, not just by id
export const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const filter = mongoose.isValidObjectId(id)
      ? { _id: id, user: req.user.id }
      : { orderNumber: id, user: req.user.id };
    const order = await Order.findOne(filter);
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/status  (admin only - advances order status)
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const transitions = {
      Placed: ["Processing", "Cancelled"],
      Processing: ["Shipped", "Cancelled"],
      Shipped: ["Delivered"],
      "Return Requested": ["Returned"],
    };
    if (!transitions[order.status]?.includes(status)) throw conflict("Invalid order transition");
    order.status = status;
    order.statusHistory.push({ status, at: new Date() });
    if (status === "Delivered") order.deliveredAt = new Date();
    await mongoose.connection.transaction(async (session) => {
      await order.save({ session });
      if (status === "Cancelled") {
        for (const item of order.items) {
          const result = await Product.updateOne(
            { _id: item.product, "sizes.label": item.size },
            { $inc: { "sizes.$.stock": item.quantity } },
            { session },
          );
          if (!result.matchedCount) throw conflict("Cannot restore stock");
        }
      }
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// POST /api/orders/:id/return  { reason }
export const requestReturn = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (typeof req.params.id !== "string" || !mongoose.isObjectIdOrHexString(req.params.id))
      return res.status(400).json({ message: "Invalid order" });
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.status !== "Delivered") {
      return res.status(400).json({ message: "Only delivered orders are eligible for return/exchange" });
    }

    if (!order.deliveredAt || Date.now() - order.deliveredAt.getTime() > 15 * 86400000)
      throw conflict("Return window closed");
    if (reason !== undefined && (typeof reason !== "string" || reason.length > 500)) {
      return res.status(400).json({ message: "Invalid return reason" });
    }
    order.status = "Return Requested";
    order.statusHistory.push({ status: `Return Requested: ${reason || "no reason given"}`, at: new Date() });
    await order.save();

    res.json({ order });
  } catch (err) {
    next(err);
  }
};
