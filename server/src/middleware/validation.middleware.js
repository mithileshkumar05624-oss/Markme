// validation.middleware.js
import AppError from "../utills/AppError.js";

/**
 * Generic validation middleware using Joi schema
 * @param {Object} schema - Joi validation schema
 * @param {String} property - Request property to validate (body, params, query)
 */
const validate = (schema, property = "body") => {
  // Return Express middleware
  return (req, res, next) => {

    // Validate the specified part of request (default: req.body)
    const { error, value } = schema.validate(req[property], {

      // Collect ALL validation errors instead of stopping at first
      abortEarly: false,

      // Remove fields not defined in Joi schema
      // Prevents unwanted or malicious extra fields
      stripUnknown: true,
    });

    // If validation fails
    if (error) {

      // Extract readable error messages from Joi
      const message = error.details
        .map((detail) => detail.message)
        .join(", ");

      // Pass custom error to global error handler
      return next(new AppError(400,message));
    }

    // Replace raw input with sanitized, validated data
    // This ensures controllers only receive clean data
    req[property] = value;

    next();
  };
};

export default validate;