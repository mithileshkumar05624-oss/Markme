import Attendance from "./attendance.model.js";
import AppResponse from "../../utills/AppResponse.js";
import AppError from "../../utills/AppError.js";
import asyncHandler from "../../utills/asyncHandler.js";
import Session from "../session/session.model.js";
import User from "../user/user.model.js";

// Mark or update attendance (Professor)
export const markAttendance = asyncHandler(async (req, res, next) => {
  const { session: sessionId, student, status } = req.body;

  if (!sessionId || !student || !status) {
    return next(new AppError(400, "Session, student, and status are required"));
  }

  // Ensure session exists
  const sessionDoc = await Session.findById(sessionId);
  if (!sessionDoc) {
    return next(new AppError(404, "Session not found"));
  }

  // Find user marking the attendance
  const markedBy = req.user._id;

  // Upsert attendance record
  const attendance = await Attendance.findOneAndUpdate(
    { session: sessionId, student },
    { status, markedBy, markedAt: new Date() },
    { returnDocument: 'after', upsert: true }
  ).populate("student", "name email");

  return res.status(200).json(new AppResponse(200, attendance, "Attendance marked successfully"));
});

// Bulk mark attendance
export const bulkMarkAttendance = asyncHandler(async (req, res, next) => {
  const { session: sessionId, attendances } = req.body; // attendances: [{student: id, status: 'present'}]

  if (!sessionId || !attendances || !Array.isArray(attendances)) {
    return next(new AppError(400, "Session and attendances array are required"));
  }

  const sessionDoc = await Session.findById(sessionId);
  if (!sessionDoc) {
    return next(new AppError(404, "Session not found"));
  }

  const markedBy = req.user._id;

  const ops = attendances.map(record => ({
    updateOne: {
      filter: { session: sessionId, student: record.student },
      update: { status: record.status, markedBy, markedAt: new Date() },
      upsert: true
    }
  }));

  if (ops.length > 0) {
    await Attendance.bulkWrite(ops);
  }

  // Fetch updated records to return
  const updatedRecords = await Attendance.find({ session: sessionId }).populate("student", "name email");

  return res.status(200).json(new AppResponse(200, updatedRecords, "Bulk attendance marked successfully"));
});

// Get attendance for a session
export const getAttendanceBySession = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.params;

  const attendanceRecords = await Attendance.find({ session: sessionId })
    .populate("student", "name email");

  return res.status(200).json(new AppResponse(200, attendanceRecords, "Attendance records fetched successfully"));
});

// Get attendance for a specific student in a session
export const getStudentAttendance = asyncHandler(async (req, res, next) => {
  const { sessionId, studentId } = req.params;

  const record = await Attendance.findOne({ session: sessionId, student: studentId })
    .populate("student", "name email");

  if (!record) {
    // It's not necessarily an error, just no record found, meaning absent by default usually
    return res.status(200).json(new AppResponse(200, null, "No attendance record found for this student"));
  }

  return res.status(200).json(new AppResponse(200, record, "Attendance record fetched successfully"));
});

// Student self-marks attendance as present
export const selfMarkAttendance = asyncHandler(async (req, res, next) => {
  const { session: sessionId } = req.body;

  if (!sessionId) {
    return next(new AppError(400, "Session ID is required"));
  }

  const sessionDoc = await Session.findById(sessionId);
  if (!sessionDoc) {
    return next(new AppError(404, "Session not found"));
  }
  if (!sessionDoc.isActive) {
    return next(new AppError(400, "Session has already ended"));
  }

  // 5-minute timeout check
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  if (new Date(sessionDoc.createdAt) < fiveMinutesAgo) {
    // Optionally auto-deactivate the session
    sessionDoc.isActive = false;
    await sessionDoc.save();
    return next(new AppError(400, "Session has expired (5-minute limit exceeded)"));
  }

  const studentId = req.user._id;

  const attendance = await Attendance.findOneAndUpdate(
    { session: sessionId, student: studentId },
    { status: "present", markedBy: studentId, markedAt: new Date() },
    { returnDocument: 'after', upsert: true }
  ).populate("student", "name email rollNumber");

  return res.status(200).json(new AppResponse(200, attendance, "Attendance marked successfully"));
});

// Student checks their own attendance status in a session
export const getMyAttendanceInSession = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.params;
  const studentId = req.user._id;

  const record = await Attendance.findOne({ session: sessionId, student: studentId })
    .populate("student", "name email rollNumber");

  return res.status(200).json(new AppResponse(200, record, record ? "Attendance record found" : "No attendance record found"));
});

// Student fetches their own attendance history
export const getMyAttendanceHistory = asyncHandler(async (req, res, next) => {
  const studentId = req.user._id;

  const history = await Attendance.find({ student: studentId })
    .populate({
      path: "session",
      populate: [
        { path: "subject", select: "name code" },
        { path: "professor", select: "name" },
        { path: "section", select: "name" }
      ]
    })
    .sort({ markedAt: -1 });

  return res.status(200).json(new AppResponse(200, history, "Attendance history fetched successfully"));
});

// Get overall attendance stats for a section and subject
export const getOverallSectionStats = asyncHandler(async (req, res, next) => {
  const { sectionId, subjectId } = req.params;

  if (!sectionId || !subjectId) {
    return next(new AppError(400, "Section ID and Subject ID are required"));
  }

  // 1. Get all sessions for this section and subject
  const sessions = await Session.find({ section: sectionId, subject: subjectId });
  const totalSessions = sessions.length;

  if (totalSessions === 0) {
    return res.status(200).json(new AppResponse(200, [], "No sessions found for this subject"));
  }

  const sessionIds = sessions.map(s => s._id);

  // 2. Get all attendance records for these sessions
  const attendanceRecords = await Attendance.find({ 
    session: { $in: sessionIds },
    status: "present"
  });

  // 3. Get all students in this section
  const students = await User.find({ section: sectionId, role: "student" });

  // 4. Calculate percentage for each student
  const stats = students.map(student => {
    const presentCount = attendanceRecords.filter(r => r.student.toString() === student._id.toString()).length;
    const percentage = totalSessions > 0 ? (presentCount / totalSessions) * 100 : 0;
    
    return {
      studentId: student._id,
      name: student.name,
      rollNumber: student.rollNumber,
      presentCount,
      totalSessions,
      percentage
    };
  });

  return res.status(200).json(new AppResponse(200, stats, "Overall stats fetched successfully"));
});
