// auth.validation.js
import Joi from "joi";
const signUpSchema = Joi.object({
  name: Joi.string().trim().min(3).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
  role: Joi.string().valid("student", "professor").required(),
  rollNumber: Joi.when("role", {
    is: "student",
    then: Joi.string().required(),
    otherwise: Joi.forbidden(),
  }),
  section: Joi.when("role", {
    is: "student",
    then: Joi.string()
      .trim()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required(),
    otherwise: Joi.forbidden(),
  }),
});

const signInSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
});

export { signUpSchema, signInSchema };
