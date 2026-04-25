import { Router } from "express";
import { markAttendance, bulkMarkAttendance, getAttendanceBySession, getStudentAttendance, selfMarkAttendance, getMyAttendanceInSession, getMyAttendanceHistory, getOverallSectionStats } from "./attendance.controller.js";
import protectedRoute from "../../middleware/auth.middleware.js";

const router = Router();

// Apply auth middleware to all routes
router.use(protectedRoute);

// Student self-marks themselves present
router.post("/self-mark", selfMarkAttendance);

// Student fetches their own history
router.get("/my-history", getMyAttendanceHistory);

// Mark single attendance (professor)
router.post("/mark", markAttendance);

// Bulk mark attendance (professor)
router.post("/bulk-mark", bulkMarkAttendance);

// Get all attendance records for a specific session
router.get("/session/:sessionId", getAttendanceBySession);

// Get logged-in student's own attendance for a session
router.get("/session/:sessionId/student/me", getMyAttendanceInSession);

// Get student specific attendance (by studentId)
router.get("/session/:sessionId/student/:studentId", getStudentAttendance);

// Get overall stats for a section and subject
router.get("/stats/section/:sectionId/subject/:subjectId", getOverallSectionStats);

export default router;
