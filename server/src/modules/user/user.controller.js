// user.controller.js
import User from "./user.model.js";
import AppResponse from "../../utills/AppResponse.js";
import asyncHandler from "../../utills/asyncHandler.js";

export const getStudentsBySection = asyncHandler(async (req, res, next) => {
  const { sectionId } = req.params;
  
  const students = await User.find({ section: sectionId, role: "student" })
    .select("name email rollNumber section")
    .sort({ rollNumber: 1 });

  return res.status(200).json(new AppResponse(200, students, "Students fetched successfully"));
});

export const getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id).populate("section");
  return res.status(200).json(new AppResponse(200, user, "User fetched successfully"));
});
