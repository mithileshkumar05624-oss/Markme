// auth.routes.js
import { Router } from "express";
import { signUpSchema, signInSchema } from "./auth.validation.js";
import {
  signUp,
  signIn,
  refreshAccessToken,
  signOut,
} from "./auth.controller.js";
import validateRequest from "../../middleware/validation.middleware.js";

const authRoutes = Router();

authRoutes.post("/signup", validateRequest(signUpSchema), signUp);

authRoutes.post("/signin", validateRequest(signInSchema), signIn);

authRoutes.post("/refresh-token", refreshAccessToken);

authRoutes.post("/signout", signOut);

export default authRoutes;
