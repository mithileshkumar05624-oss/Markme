// section.controller.js
import Section from "./section.model.js";
import AppError from "../../utills/AppError.js";
import AppResponse from "../../utills/AppResponse.js";
import asyncHandler from "../../utills/asyncHandler.js";

// get all sections
const getSections = asyncHandler(async (req, res) => {
  const sections = await Section.find()
    .sort({
      course: 1,
      branch: 1,
      year: 1,
      name: 1,
    })
    .lean();
  const response = new AppResponse(
    200,
    sections,
    "Sections retrieved successfully",
  );
  res.status(response.statusCode).json(response);
});

// get section by id
const getSectionById = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.id).lean();
  if (!section) {
    throw new AppError(404, "Section not found");
  }

  const response = new AppResponse(
    200,
    section,
    "Section retrieved successfully",
  );
  res.status(response.statusCode).json(response);
});

// create section - admin only
const createSection = asyncHandler(async (req, res) => {
  const { course, branch, year, name } = req.body;
  try {
    const section = await Section.create({ course, branch, year, name });
    const response = new AppResponse(
      201,
      section,
      "Section created successfully",
    );
    res.status(response.statusCode).json(response);
  } catch (error) {
    // intercept duplicate key error and return a more user friendly message
    if (error.code === 11000) {
      throw new AppError(400, "Section with the same details already exists");
    }
    throw error; // pass other errors to asyncHandler
  }
});

// update section - admin only
const updateSection = asyncHandler(async (req, res) => {
  const section = await Section.findByIdAndUpdate(req.params.id, req.body, {
    returnDocument: "after", // return the updated document not the old one
    runValidators: true, // by default mongoose doesn't run validators on update, this option enables it
  });
  if (!section) {
    throw new AppError(404, "Section not found");
  }

  const response = new AppResponse(
    200,
    section,
    "Section updated successfully",
  );
  res.status(response.statusCode).json(response);
});

// delete section - admin only
const deleteSection = asyncHandler(async (req, res) => {
  const section = await Section.findByIdAndDelete(req.params.id);
  if (!section) {
    throw new AppError(404, "Section not found");
  }

  const response = new AppResponse(200, null, "Section deleted successfully");
  res.status(response.statusCode).json(response);
});

export {
  getSections,
  getSectionById,
  createSection,
  updateSection,
  deleteSection,
};
