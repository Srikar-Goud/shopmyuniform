import { record } from "./admin.js";
import { body, school } from "../middleware/validation.js";
import { protect, requireAdmin } from "../middleware/auth.js";
import express from "express";
import { listSchools, getSchool, createSchool } from "../controllers/schoolController.js";

import { throttle } from "../services/cache.js";
const router = express.Router();
router.use(throttle("school", 240));

router.get("/", listSchools);
router.get("/:id", getSchool);
router.post("/", protect, requireAdmin, record, body(school), createSchool);

export default router;
