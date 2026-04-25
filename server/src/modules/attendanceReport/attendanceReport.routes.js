import { Router } from "express";
import {
  generateReport,
  getReportBySession,
  getReportsBySection
} from "./attendanceReport.controller.js";
import protectedRoute from "../../middleware/auth.middleware.js";
import authorizeRoles from "../../middleware/authorize.middleware.js";

const router = Router();

router.use(protectedRoute);

router.post("/:sessionId/generate", authorizeRoles("professor", "admin"), generateReport);
router.get("/:sessionId", authorizeRoles("professor", "admin"), getReportBySession);
router.get("/section/:sectionId", authorizeRoles("professor", "admin"), getReportsBySection);

export default router;
