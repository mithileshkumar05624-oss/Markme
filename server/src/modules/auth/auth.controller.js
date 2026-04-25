// auth.controller.js
import User from "../user/user.model.js";
import Section from "../section/section.model.js";
import { generateAccessToken, generateRefreshToken } from "./auth.service.js";
import AppError from "../../utills/AppError.js";
import AppResponse from "../../utills/AppResponse.js";
import asyncHandler from "../../utills/asyncHandler.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { REFRESH_TOKEN_SECRET } from "../../config/env.js";

// signup user
const signUp = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, rollNumber, section } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError(409, "Email already in use");
  }

  let userData = {
    name,
    email,
    password,
    role,
  };

  if (role === "student") {
    const existingRollNumber = await User.findOne({ rollNumber });
    if (existingRollNumber) {
      throw new AppError(409, "Roll number already in use");
    }

    const sectionExists = await Section.findById(section);
    if (!sectionExists) {
      throw new AppError(404, "Section not found");
    }
    userData.rollNumber = rollNumber;
    userData.section = section;
  }

  if (role === "professor") {
    // No section, no subject assigned yet
    // Admin will assign later
  }

  const user = await User.create(userData);

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const hashedRefreshToken = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  user.refreshToken = hashedRefreshToken;
  await user.save({ validateBeforeSave: false }); // save refresh token to user document without re-running validation cause it already validated during user creation

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  const response = new AppResponse(
    201,
    { accessToken },
    "User registered successfully",
  );

  res.status(response.statusCode).json(response);
});

// signin user
const signIn = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  const hashedRefreshToken = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  user.refreshToken = hashedRefreshToken;
  await user.save({ validateBeforeSave: false }); // save refresh token to user document without re-running validation cause it already validated during user creation

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  const response = new AppResponse(
    200,
    { accessToken, user: { _id: user._id, role: user.role, name: user.name, email: user.email } },
    "User signed in successfully",
  );

  res.status(response.statusCode).json(response);
});

// refresh token
const refreshAccessToken = asyncHandler(async (req, res, next) => {
  const tokenFromCookie = req.cookies.refreshToken;
  if (!tokenFromCookie) {
    throw new AppError(401, "Refresh token missing");
  }

  let payload;

  try {
    payload = jwt.verify(tokenFromCookie, REFRESH_TOKEN_SECRET);
  } catch (error) {
    throw new AppError(401, "Invalid or expired refresh token");
  }

  const hashedRefreshToken = crypto
    .createHash("sha256")
    .update(tokenFromCookie)
    .digest("hex");

  const user = await User.findOne({
    _id: payload._id,
    refreshToken: hashedRefreshToken,
  }).select("+refreshToken");

  if (!user) {
    throw new AppError(401, "Invalid refresh token");
  }

  // Generate new tokens (Rotation)
  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  const newHashedRefreshToken = crypto
    .createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

  // atomic update prevents race issues
  const result = await User.updateOne(
    { _id: user._id, refreshToken: hashedRefreshToken }, // only update if the refresh token matches to prevent
    { refreshToken: newHashedRefreshToken },
  );

  if (result.modifiedCount === 0) {
    throw new AppError(401, "Refresh token already rotated");
  }

  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  const response = new AppResponse(
    200,
    { accessToken: newAccessToken },
    "Access token refreshed successfully",
  );

  res.status(response.statusCode).json(response);
});

// logout user
const signOut = asyncHandler(async (req, res, next) => {
  const tokenFromCookie = req.cookies.refreshToken;
  if (tokenFromCookie) {
    const hashedRefreshToken = crypto
      .createHash("sha256")
      .update(tokenFromCookie)
      .digest("hex");

    await User.updateOne(
      { refreshToken: hashedRefreshToken },
      { $unset: { refreshToken: 1 } },
    );
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  return res
    .status(200)
    .json(new AppResponse(200, null, "Logged out successfully"));
});

export { signUp, signIn, refreshAccessToken, signOut };
