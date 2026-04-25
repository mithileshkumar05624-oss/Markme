import AttendanceReport from "./attendanceReport.model.js";
import Attendance from "../attendance/attendance.model.js";
import Session from "../session/session.model.js";
import User from "../user/user.model.js";
import AppResponse from "../../utills/AppResponse.js";
import AppError from "../../utills/AppError.js";
import asyncHandler from "../../utills/asyncHandler.js";

// Helper function to generate and save report (used internally and by API)
export const generateReportInternal = async (sessionId, userId) => {
  // Verify session exists
  const sessionDoc = await Session.findById(sessionId).populate("section");
  if (!sessionDoc) {
    throw new AppError(404, "Session not found");
  }

  // Find all students in this section
  const sectionId = sessionDoc.section._id || sessionDoc.section;
  const students = await User.find({ section: sectionId, role: "student" });

  // Get current attendance marks
  const attendances = await Attendance.find({ session: sessionId });

  // Map students to their attendance status
  const records = students.map((student) => {
    const mark = attendances.find((att) => att.student.toString() === student._id.toString());
    return {
      student: student._id,
      rollNumber: student.rollNumber || "",
      name: student.name,
      status: mark ? mark.status.toUpperCase() : "ABSENT",
    };
  });

  // Upsert the report
  const report = await AttendanceReport.findOneAndUpdate(
    { session: sessionId },
    {
      session: sessionId,
      records,
      generatedBy: userId,
    },
    { new: true, upsert: true }
  ).populate({
    path: "session",
    populate: [{ path: "subject" }, { path: "section" }]
  });

  return report;
};

// Generate and save a new attendance report for a session (API Endpoint)
export const generateReport = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.params;
  const report = await generateReportInternal(sessionId, req.user._id);
  return res.status(200).json(new AppResponse(200, report, "Attendance report generated successfully"));
});

// Fetch a specific attendance report
export const getReportBySession = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.params;

  const report = await AttendanceReport.findOne({ session: sessionId })
    .populate({
      path: "session",
      populate: [{ path: "subject" }, { path: "section" }]
    })
    .populate("generatedBy", "name email");

  if (!report) {
    return next(new AppError(404, "Report not found for this session"));
  }

  return res.status(200).json(new AppResponse(200, report, "Report fetched successfully"));
});

// Get all reports for a specific section (useful for Professor dashboard)
export const getReportsBySection = asyncHandler(async (req, res, next) => {
  const { sectionId } = req.params;

  // Find sessions for this section
  const sessions = await Session.find({ section: sectionId });
  const sessionIds = sessions.map(s => s._id);

  const reports = await AttendanceReport.find({ session: { $in: sessionIds } })
    .populate({
      path: "session",
      populate: [{ path: "subject", select: "name code" }]
    })
    .sort({ createdAt: -1 });

  return res.status(200).json(new AppResponse(200, reports, "Reports fetched successfully"));
});
