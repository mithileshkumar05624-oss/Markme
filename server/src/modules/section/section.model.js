// section.model.js
import mongoose from "mongoose";

const sectionSchema = new mongoose.Schema(
  {
    course: {
      type: String,
      trim: true,
      required: true,
    },
    branch: {
      // CSE, ECE, ME, CE, EE
      type: String,
      trim: true,
      required: true,
    },
    year: {
      // 1,2,3,4
      type: Number,
      min: 1,
      max: 4,
      required: true,
    },
    name: {
      // cs1,cs2,..sec a , sec b
      type: String,
      trim: true,
      maxlength: 10,
      required: true,
    },
  },
  { timestamps: true },
);

// prevent duplicate sections with same course, branch, year, name
sectionSchema.index(
  { course: 1, branch: 1, year: 1, name: 1 },
  { unique: true },
);

export default mongoose.model("Section", sectionSchema);

// Admin creates sections → students register with sectionId
//  → professors start sessions for sectionId → attendance links to sessionId
// → everything joins through sectionId.
