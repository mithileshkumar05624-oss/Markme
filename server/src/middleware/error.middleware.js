// error.middleware.js
import AppError from "../utills/AppError.js";

const errorMiddleware = (err, req, res, next) => {
  if (err instanceof AppError) { // if the error is an instance of AppError, send the custom error response
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
  }

  console.log(err);

  // if false, it's a programming error → return 500 safely
  return res
    .status(500)
    .json({ success: false, message: "Internal Server Error" });
};

export default errorMiddleware;
