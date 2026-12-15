import mongoose from "mongoose";

// One daily counter per customer, shared by all API instances.
export default mongoose.model(
  "Budget",
  new mongoose.Schema({
    _id: String,
    used: { type: Number, default: 0 },
    expiresAt: { type: Date, expires: 0 },
  }),
);
