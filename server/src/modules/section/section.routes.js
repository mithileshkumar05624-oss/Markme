// section.routes.js
import { Router } from "express";
import protectedRoute from "../../middleware/auth.middleware.js";
import authorizeRoles from "../../middleware/authorize.middleware.js";
import {
  getSections,
  getSectionById,
  createSection,
  updateSection,
  deleteSection,
} from "./section.controller.js";
import {
  createSectionSchema,
  updateSectionSchema,
  sectionIdParamSchema,
} from "./section.validation.js";
import validateRequest from "../../middleware/validation.middleware.js";

const sectionRoutes = Router();

// public routes -needed for signup dropdown
sectionRoutes.get("/", getSections);
sectionRoutes.get(
  "/:id",
  validateRequest(sectionIdParamSchema, "params"),
  getSectionById,
);

// create section - admin only
sectionRoutes.post(
  "/",
  protectedRoute,
  authorizeRoles("admin"),
  validateRequest(createSectionSchema),
  createSection,
);

// update section - admin only
sectionRoutes.patch(
  "/:id",
  protectedRoute,
  authorizeRoles("admin"),
  validateRequest(sectionIdParamSchema, "params"),
  validateRequest(updateSectionSchema),
  updateSection,
);

// delete section - admin only
sectionRoutes.delete(
  "/:id",
  protectedRoute,
  authorizeRoles("admin"),
  validateRequest(sectionIdParamSchema, "params"),
  deleteSection,
);

export default sectionRoutes;
