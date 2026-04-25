// section.validation.js
import Joi from "joi";

const createSectionSchema = Joi.object({
  course: Joi.string().trim().min(1).required(),
  branch: Joi.string().trim().min(1).required(),
  year: Joi.number().integer().min(1).max(4).required(),
  name: Joi.string().trim().min(1).max(10).required(),
});

const updateSectionSchema = Joi.object({
  course: Joi.string().trim().min(1),
  branch: Joi.string().trim().min(1),
  year: Joi.number().integer().min(1).max(4),
  name: Joi.string().trim().min(1).max(10),
}).min(1);

const sectionIdParamSchema = Joi.object({
  id: Joi.string().hex().length(24).required(),
});

export { createSectionSchema, updateSectionSchema, sectionIdParamSchema };
