import { throttle } from "../services/cache.js";
import { body, registration, credentials, profile } from "../middleware/validation.js";
import { rotate, logout } from "../services/sessions.js";
import express from "express";
import { register, login, getMe, updateProfile } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

import { requestLink, redeem } from "../controllers/recovery.js";
import User from "../models/User.js";
import { randomBytes, randomUUID } from "node:crypto";
import { startSession } from "../services/sessions.js";
const router = express.Router();

router.post("/request-link", throttle("links", 5, 900000), requestLink);
router.post("/redeem", throttle("redeem", 10, 900000), redeem);
router.post("/guest", throttle("guest", 5, 900000), async (req, res) => {
  const user = await User.create({
    name: "Guest",
    guest: true,
    email: randomUUID() + "@guest.invalid",
    password: randomBytes(32).toString("hex"),
  });
  await startSession(user, res, 201);
});
router.post("/register", throttle("register", 10, 900000), body(registration), register);
router.post(
  "/login",
  throttle("login", 20, 900000),
  body(credentials),
  throttle("account", 10, 900000, false, (req) => req.body.email.toLowerCase()),
  login,
);
router.post("/refresh", throttle("refresh", 120), rotate);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.put("/me", protect, body(profile), updateProfile);

export default router;
