// attendance.model.js
import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema({
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Session",
    required: true,
    index: true,
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ["present", "absent"],
    required: true,
    default: "absent",
  },
  markedAt: { type: Date, default: Date.now },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
});

// for a given session, a student can appear only once
attendanceSchema.index({ session: 1, student: 1 }, { unique: true });

export default mongoose.model("Attendance", attendanceSchema);
