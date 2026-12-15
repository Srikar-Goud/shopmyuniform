import { body, school } from "../middleware/validation.js";
import { protect, requireAdmin } from "../middleware/auth.js";
import express from "express";
import { listSchools, getSchool, createSchool } from "../controllers/schoolController.js";

const router = express.Router();

router.get("/", listSchools);
router.get("/:id", getSchool);
router.post("/", protect, requireAdmin, body(school), createSchool);

export default router;
