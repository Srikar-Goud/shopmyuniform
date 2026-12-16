import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true }, // snapshot at time of order
    colour: String,
    size: { type: String, required: true },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true }, // e.g. SMU1024
    checkoutKey: { type: String, select: false },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [orderItemSchema],
    method: String,
    payment: String,
    paymentId: String,
    gatewayId: { type: String, unique: true, sparse: true },
    tracking: String,
    discount: Number,
    coupon: String,
    request: { line: Number, quantity: Number, size: String, reason: String },
    total: { type: Number, required: true },
    shippingAddress: {
      line1: String,
      city: String,
      state: String,
      pincode: String,
      phone: String,
    },
    status: {
      type: String,
      enum: [
        "Placed",
        "Confirmed",
        "Packed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
        "Return Requested",
        "Returned",
      ],
      default: "Placed",
    },
    statusHistory: [
      {
        status: String,
        at: { type: Date, default: Date.now },
      },
    ],
    expectedDeliveryDate: { type: Date },
    deliveredAt: { type: Date },
  },
  { timestamps: true, optimisticConcurrency: true },
);

orderSchema.index({ user: 1, createdAt: -1, _id: -1 });
orderSchema.index(
  { user: 1, checkoutKey: 1 },
  { unique: true, partialFilterExpression: { checkoutKey: { $type: "string" } } },
);
export default mongoose.model("Order", orderSchema);
