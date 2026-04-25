// subject.routes.js
import { Router } from "express";
import Subject from "./subject.model.js";
import AppResponse from "../../utills/AppResponse.js";
import asyncHandler from "../../utills/asyncHandler.js";
import protectedRoute from "../../middleware/auth.middleware.js";

const router = Router();

router.use(protectedRoute);

// Get all subjects
router.get("/", asyncHandler(async (req, res) => {
  const subjects = await Subject.find().sort({ name: 1 }).lean();
  return res.status(200).json(new AppResponse(200, subjects, "Subjects fetched successfully"));
}));

export default router;
