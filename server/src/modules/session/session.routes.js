import { Router } from "express";
import { createSession, getActiveSessions, getSessionById, endSession, getProfessorSessions } from "./session.controller.js";
import protectedRoute from "../../middleware/auth.middleware.js";

const router = Router();

// Apply auth middleware to all routes
router.use(protectedRoute);

// Create session (Professor)
router.post("/", createSession);

// Get sessions for the logged-in professor
router.get("/my-sessions", getProfessorSessions);

// Get active sessions (Students)
router.get("/active", getActiveSessions);

// Get session details
router.get("/:id", getSessionById);

// End session
router.put("/:id/end", endSession);

export default router;
