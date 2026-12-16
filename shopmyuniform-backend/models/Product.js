import mongoose from "mongoose";

const sizeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true }, // e.g. "S", "28", "5-6 yrs"
    waistCm: Number,
    lengthCm: Number,
    shoulderCm: Number,
    inseamCm: Number,
    chestIn: { type: Number },
    heightCm: { type: Number },
    stock: { type: Number, default: 0 },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    school: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    category: {
      type: String,
      enum: [
        "Shirt",
        "Trousers",
        "Skirt",
        "Pinafore",
        "Tie",
        "Sweater",
        "Blazer",
        "Shoes",
        "PE Kit",
        "Accessory",
      ],
      required: true,
    },
    gender: { type: String, enum: ["boy", "girl", "unisex"], default: "unisex" },
    price: { type: Number, required: true },
    images: [{ type: String }],
    sizes: [sizeSchema],
    colour: String,
    fabric: String,
    fit: String,
    care: String,
    durability: String,
    sizeGuideNotes: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

productSchema.index({ name: "text", description: "text", category: "text" });

productSchema.index({ isActive: 1, school: 1, createdAt: -1, _id: -1 });
productSchema.index({ isActive: 1, createdAt: -1, _id: -1 });
export default mongoose.model("Product", productSchema);
