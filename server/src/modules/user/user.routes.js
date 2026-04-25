// user.routes.js
import { Router } from "express";
import { getStudentsBySection, getMe } from "./user.controller.js";
import protectedRoute from "../../middleware/auth.middleware.js";

const router = Router();

router.use(protectedRoute);

// Get students by section
router.get("/section/:sectionId", getStudentsBySection);

// Get current user info
router.get("/me", getMe);

export default router;
