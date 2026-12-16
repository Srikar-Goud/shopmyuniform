import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    guest: Boolean,
    addresses: [{ _id: false, line1: String, city: String, state: String, pincode: String, phone: String }],
    verified: { type: Boolean, default: false },
    role: { type: String, enum: ["parent", "student"], default: "parent" },

    // Student/parent profile
    school: { type: mongoose.Schema.Types.ObjectId, ref: "School", default: null },
    studentDetails: {
      studentName: { type: String, default: "" },
      grade: { type: String, default: "" },
      section: { type: String, default: "" },
    },
    phone: { type: String, default: "" },
    address: {
      line1: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      pincode: { type: String, default: "" },
    },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  obj.admin = (process.env.ADMIN_USER_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .includes(this.id);
  return obj;
};

export default mongoose.model("User", userSchema);
