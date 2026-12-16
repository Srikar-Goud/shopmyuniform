import mongoose from "mongoose";
export default mongoose.model(
  "Coupon",
  new mongoose.Schema({
    code: { type: String, unique: true },
    percent: { type: Number, min: 1, max: 100 },
    active: Boolean,
  }),
);
