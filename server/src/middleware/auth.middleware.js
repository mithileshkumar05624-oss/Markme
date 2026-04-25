// auth.middleware.js
import jwt from "jsonwebtoken";
import AppError from "../utills/AppError.js";
import asyncHandler from "../utills/asyncHandler.js";
import { ACCESS_TOKEN_SECRET } from "../config/env.js";
import User from "../modules/user/user.model.js";

const protectedRoute = asyncHandler(async (req, res, next) => {
  let token;
  let payload;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    throw new AppError(401, "Not authorized, token missing");
  }

  try {
    payload = jwt.verify(token, ACCESS_TOKEN_SECRET);
  } catch (err) {
    throw new AppError(401, "Invalid or expired token");
  }
  
  const user = await User.findById(payload._id).select("-password");
  if (!user) {
    throw new AppError(401, "Not authorized, user not found");
  }
  req.user = user;
  next();
});

export default protectedRoute;
