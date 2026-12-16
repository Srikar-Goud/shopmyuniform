import { randomBytes, createHash } from "node:crypto";
import mongoose from "mongoose";
import { z } from "zod";
import User from "../models/User.js";
import Session from "../models/Session.js";
import { mail, mailEnabled } from "../services/mail.js";
const digest = (t) => createHash("sha256").update(t).digest("hex");
const Ticket = mongoose.model(
  "Ticket",
  new mongoose.Schema({
    email: String,
    purpose: String,
    digest: { type: String, unique: true },
    expires: { type: Date, expires: 0 },
  }),
);
export async function requestLink(req, res) {
  if (!mailEnabled())
    return res.status(503).json({ message: "Email delivery is unavailable. Contact the store." });
  const input = z
    .strictObject({ email: z.email().max(254), purpose: z.enum(["reset", "verify"]) })
    .safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: "Enter a valid email address." });
  const email = input.data.email.toLowerCase(),
    purpose = input.data.purpose;
  res.status(202).json({ message: "If an account exists, check your email for a link." });
  try {
    if (!(await User.exists({ email }))) return;
    const token = randomBytes(32).toString("hex");
    await Ticket.create({ email, purpose, digest: digest(token), expires: Date.now() + 15 * 60000 });
    await mail(
      email,
      purpose === "reset" ? "Reset your password" : "Confirm your email",
      "Open this link within 15 minutes: " +
        (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0] +
        "/recover?purpose=" +
        purpose +
        "#" +
        token,
    );
  } catch {
    console.error("Account email failed");
  }
}
export async function redeem(req, res) {
  const { token, password, purpose } = req.body;
  if (
    typeof token !== "string" ||
    !/^\w{64}$/.test(token) ||
    !["verify", "reset"].includes(purpose) ||
    (purpose === "reset" &&
      (typeof password !== "string" || password.trim().length < 10 || Buffer.byteLength(password) > 72))
  )
    return res
      .status(400)
      .json({ message: "Invalid link or password. Use 10 or more characters, up to 72 bytes." });
  await mongoose.connection.transaction(async (session) => {
    const ticket = await Ticket.findOneAndDelete(
      { digest: digest(token), purpose, expires: { $gt: new Date() } },
      { session },
    );
    if (!ticket)
      throw Object.assign(new Error("Link expired or already used."), { expose: true, status: 400 });
    const user = await User.findOne({ email: ticket.email }).session(session);
    if (purpose === "reset") {
      user.password = password;
      await Session.deleteMany({ user: user._id }, { session });
    }
    user.verified = true;
    await user.save({ session });
    await Ticket.deleteMany({ email: ticket.email, purpose }, { session });
  });
  res.json({ message: "Account updated. Sign in to continue." });
}
