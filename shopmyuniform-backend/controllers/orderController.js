import { invalidateCatalog } from "../services/cache.js";
import { after, cursorFor } from "../utils/cursor.js";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import { methods, notifyOrder } from "../services/payments.js";
import { quote } from "../services/pricing.js";
import User from "../models/User.js";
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
    const { shippingAddress, method = methods()[0] } = req.body;

    const { order, replay } = await mongoose.connection.transaction(async (session) => {
      const existing = await Order.findOne({ user: req.user.id, checkoutKey }).session(session);
      if (existing) {
        if (
          existing.method !== method ||
          ["line1", "city", "state", "pincode", "phone"].some(
            (k) => existing.shippingAddress[k] !== shippingAddress[k],
          )
        ) {
          throw conflict("Checkout key already used with another address");
        }
        return { order: existing, replay: true };
      }
      const cart = await Cart.findOne({ user: req.user.id }).session(session);
      if (!cart?.items.length) throw conflict("Your cart is empty");

      if (!methods().includes(method)) throw conflict("Payment method unavailable");
      if (req.body.version !== undefined && req.body.version !== cart.__v)
        throw conflict("Cart changed. Review it again.");
      const single = cart.items.length === 1;
      const rows = single
        ? []
        : await Product.find({ _id: { $in: cart.items.map((i) => i.product) }, isActive: true })
            .select("name colour price")
            .session(session)
            .lean();
      const catalog = new Map(rows.map((row) => [String(row._id), row]));
      const items = [];
      const updates = [];
      let total = 0;
      for (const { product: id, size, quantity, priceAtAdd } of cart.items) {
        if (!Number.isSafeInteger(quantity) || quantity < 1) throw conflict("Invalid cart quantity");
        const filter = {
          _id: id,
          isActive: true,
          price: priceAtAdd,
          sizes: { $elemMatch: { label: size, stock: { $gte: quantity } } },
        };
        const update = { $inc: { "sizes.$.stock": -quantity } };
        const product = single
          ? await Product.findOneAndUpdate(filter, update, {
              session,
              projection: { name: 1, colour: 1, price: 1 },
            }).lean()
          : catalog.get(String(id));
        if (!product || product.price !== priceAtAdd)
          throw conflict("Availability or price changed. Review your cart.");
        if (!single) updates.push({ updateOne: { filter, update } });
        items.push({
          product: id,
          name: product.name,
          colour: product.colour,
          size,
          quantity,
          price: product.price,
        });
        total += Math.round(product.price * 100) * quantity;
      }
      if (!single) {
        const result = await Product.bulkWrite(updates, { session });
        if (result.matchedCount !== updates.length)
          throw conflict("An item is unavailable. Check your cart quantities.");
      }
      const pricing = await quote(total, cart.coupon, session);
      if (req.body.quotedTotal !== undefined && pricing.total !== req.body.quotedTotal)
        throw conflict("Total changed. Review your cart.");
      const placed = new Order({
        ...pricing,
        method,
        payment: method === "Online" ? "Pending" : "Unpaid",
        checkoutKey,
        orderNumber: `SMU${randomBytes(8).toString("hex").toUpperCase()}`,
        user: req.user.id,
        items,

        shippingAddress,
        statusHistory: [{ status: "Placed" }],
      });
      await placed.save({ session });
      if (req.body.saveAddress)
        await User.updateOne(
          { _id: req.user.id, guest: { $ne: true } },
          { $push: { addresses: { $each: [shippingAddress], $slice: -8 } } },
          { session },
        );
      cart.items = [];
      cart.coupon = undefined;
      await cart.save({ session });
      return { order: placed };
    });
    order.checkoutKey = undefined;
    if (!replay) {
      await invalidateCatalog();
      void notifyOrder(order);
    }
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
    if (req.method !== "GET") void notifyOrder(order);
    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/status  (admin only - advances order status)
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await Order.findOne({
      _id: req.params.id,
      ...(req.customerCancel ? { user: req.user.id } : {}),
    });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const transitions = {
      Placed: ["Confirmed", "Processing", "Cancelled"],
      Confirmed: ["Packed", "Cancelled"],
      Packed: ["Shipped", "Cancelled"],
      Processing: ["Shipped", "Cancelled"],
      Shipped: ["Delivered"],
      "Return Requested": ["Returned"],
    };
    if (!transitions[order.status]?.includes(status)) throw conflict("Invalid order transition");
    if (status !== "Cancelled" && order.method === "Online" && order.payment !== "Paid")
      throw conflict("Awaiting verified payment");
    if (status === "Cancelled" && order.payment === "Paid") order.payment = "Refund required";
    if (req.body.tracking) {
      if (
        typeof req.body.tracking !== "string" ||
        !URL.canParse(req.body.tracking) ||
        new URL(req.body.tracking).protocol !== "https:"
      )
        throw conflict("Invalid tracking link");
      order.tracking = req.body.tracking;
    }
    order.status = status;
    order.statusHistory.push({ status, at: new Date() });
    if (status === "Delivered") order.deliveredAt = new Date();
    await mongoose.connection.transaction(async (session) => {
      await order.save({ session });
      if (status === "Cancelled") {
        const changes = order.items.map((item) => ({
          updateOne: {
            filter: { _id: item.product, "sizes.label": item.size },
            update: { $inc: { "sizes.$.stock": item.quantity } },
          },
        }));
        const result = await Product.bulkWrite(changes, { session });
        if (result.matchedCount !== changes.length) throw conflict("Cannot restore stock");
      }
    });

    if (status === "Cancelled") await invalidateCatalog();
    void notifyOrder(order);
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
    const { line = 0, quantity = 1, size = "" } = req.body;
    const item = order.items[line];
    if (
      !Number.isInteger(line) ||
      !item ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > item.quantity ||
      typeof size !== "string" ||
      size.length > 100
    )
      throw conflict("Invalid return details");
    if (
      size &&
      (size === item.size ||
        !(await Product.exists({
          _id: item.product,
          isActive: true,
          sizes: { $elemMatch: { label: size, stock: { $gte: quantity } } },
        })))
    )
      throw conflict("Replacement size unavailable");
    order.request = { line, quantity, size, reason };
    order.status = "Return Requested";
    order.statusHistory.push({ status: `Return Requested: ${reason || "no reason given"}`, at: new Date() });
    await order.save();

    if (req.method !== "GET") void notifyOrder(order);
    res.json({ order });
  } catch (err) {
    next(err);
  }
};
