import jwt from "jsonwebtoken";
import Session from "../models/Session.js";

export async function protect(req, res, next) {
  let claims;
  try {
    const bearer = req.headers.authorization?.match(/^Bearer (\S+)$/);
    claims = jwt.verify(bearer?.[1], process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return res.status(401).json({ message: "Invalid or expired session" });
  }
  const session =
    claims.sid &&
    (await Session.exists({
      _id: claims.sid,
      user: claims.id,
      expiresAt: { $gt: new Date() },
    }));
  if (!session) return res.status(401).json({ message: "Session expired" });
  req.user = { id: claims.id };
  next();
}

// Account IDs are provisioned by operators, independently of editable profile roles.
export function requireAdmin(req, res, next) {
  const admins = (process.env.ADMIN_USER_IDS || "").split(",").map((id) => id.trim());
  if (!admins.includes(req.user.id))
    return res.status(403).json({ message: "Administrator access required" });
  next();
}
