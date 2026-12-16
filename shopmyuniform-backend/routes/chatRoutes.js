import { throttle } from "../services/cache.js";
import express from "express";
import { getHistory, sendMessage, clearHistory } from "../controllers/chatController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

import User from "../models/User.js";
router.use(protect, async (req, res, next) => {
  if (await User.exists({ _id: req.user.id, guest: true }))
    return res.status(403).json({ message: "Sign in for support" });
  next();
});
router.get("/history", getHistory);
router.post("/", throttle("chat", 10, 60000, true), sendMessage);
router.delete("/history", clearHistory);

export default router;
