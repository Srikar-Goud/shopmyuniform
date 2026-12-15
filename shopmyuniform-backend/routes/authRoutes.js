import { throttle } from "../services/cache.js";
import { body, registration, credentials, profile } from "../middleware/validation.js";
import { rotate, logout } from "../services/sessions.js";
import express from "express";
import { register, login, getMe, updateProfile } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", throttle("register", 10, 900000), body(registration), register);
router.post("/login", throttle("login", 20, 900000), body(credentials), login);
router.post("/refresh", throttle("refresh", 120), rotate);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.put("/me", protect, body(profile), updateProfile);

export default router;
