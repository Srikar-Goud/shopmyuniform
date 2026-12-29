import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import Session from "../models/Session.js";

const lifetime = 7 * 86400000;
const secure =
  process.env.NODE_ENV === "production" ||
  process.env.CLIENT_URL?.split(",").some((url) => url.trim().startsWith("https://"));
const options = {
  path: "/api/auth",
  httpOnly: true,
  priority: "high",
  secure: Boolean(secure),
  sameSite: secure ? "none" : "lax",
};
const digest = (token) => createHash("sha256").update(token).digest("hex");
const secret = () => randomBytes(32).toString("hex");

function issue(res, session, refresh, status = 200) {
  const token = jwt.sign({ id: session.user.id, sid: session.id }, process.env.JWT_SECRET, {
    expiresIn: "15m",
  });
  res.cookie("smu_refresh", refresh, { ...options, expires: session.expiresAt });
  res.status(status).json({ token, user: session.user.toSafeObject() });
}

export async function startSession(user, res, status) {
  const refresh = secret();
  const session = await Session.create({
    user: user._id,
    digest: digest(refresh),
    expiresAt: Date.now() + lifetime,
  });
  session.user = user;
  issue(res, session, refresh, status);
}

export async function rotate(req, res) {
  if (!req.cookies.smu_refresh) return res.sendStatus(204);
  const next = secret();
  const session = await Session.findOneAndUpdate(
    {
      digest: digest(req.cookies.smu_refresh || ""),
      expiresAt: { $gt: new Date() },
    },
    { $set: { digest: digest(next) } },
    { returnDocument: "after" },
  ).populate("user");
  if (!session?.user) return res.status(401).json({ message: "Sign in again" });
  issue(res, session, next);
}

export async function logout(req, res) {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  let sid;
  try {
    sid = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }).sid;
  } catch {
    // Expired access tokens may still have a valid refresh cookie.
  }
  const sessions = [{ digest: digest(req.cookies.smu_refresh || "") }];
  if (sid) sessions.push({ _id: sid });
  await Session.deleteMany({ $or: sessions });
  res.clearCookie("smu_refresh", options).sendStatus(204);
}
