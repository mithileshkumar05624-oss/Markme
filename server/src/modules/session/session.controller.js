import Session from "./session.model.js";
import AppResponse from "../../utills/AppResponse.js";
import AppError from "../../utills/AppError.js";
import asyncHandler from "../../utills/asyncHandler.js";
import { generateReportInternal } from "../attendanceReport/attendanceReport.controller.js";

// Create a new session (Professor)
export const createSession = asyncHandler(async (req, res, next) => {
  const { section, subject } = req.body;
  
  if (!section || !subject) {
    return next(new AppError(400, "Section and subject are required"));
  }

  // Generate a random 6-character session code
  const sessionCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  
  const newSession = await Session.create({
    section,
    subject,
    professor: req.user._id,
    sessionCode,
    isActive: true,
  });

  return res.status(201).json(new AppResponse(201, newSession, "Session created successfully"));
});

// Get active sessions (Students)
export const getActiveSessions = asyncHandler(async (req, res, next) => {
  // 5 minutes ago
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

  const filter = { 
    isActive: true,
    createdAt: { $gte: fiveMinutesAgo }
  };

  if (req.query.section) {
    filter.section = req.query.section;
  }

  const sessions = await Session.find(filter)
    .populate("professor", "name email")
    .populate("subject", "name code")
    .populate("section", "name");

  return res.status(200).json(new AppResponse(200, sessions, "Active sessions fetched successfully"));
});

// Get session details
export const getSessionById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const session = await Session.findById(id)
    .populate("professor", "name email")
    .populate("subject", "name code")
    .populate("section", "name");
    
  if (!session) {
    return next(new AppError(404, "Session not found"));
  }
  
  return res.status(200).json(new AppResponse(200, session, "Session fetched successfully"));
});

// End a session
export const endSession = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const session = await Session.findOneAndUpdate(
    { _id: id, professor: req.user._id },
    { isActive: false, endTime: new Date() },
    { returnDocument: 'after' }
  );

  if (!session) {
    return next(new AppError(404, "Session not found or you don't have permission to end it"));
  }

  // Automatically generate and save report
  try {
    await generateReportInternal(id, req.user._id);
  } catch (err) {
    console.error("Failed to auto-generate report:", err);
    // We don't block the response here, but log the error
  }

  return res.status(200).json(new AppResponse(200, session, "Session ended successfully and report generated"));
});

// Get sessions created by the logged-in professor
export const getProfessorSessions = asyncHandler(async (req, res, next) => {
  const sessions = await Session.find({ professor: req.user._id })
    .populate("subject", "name code")
    .populate("section", "name course branch year")
    .sort({ createdAt: -1 });

  return res.status(200).json(new AppResponse(200, sessions, "Professor sessions fetched successfully"));
});
