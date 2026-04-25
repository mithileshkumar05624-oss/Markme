//server.js
import express, { urlencoded } from "express";
import { PORT } from "./src/config/env.js";
import cors from "./src/config/cors.js";
import connectToMongoDB from "./src/config/db.js";
import errorMiddleware from "./src/middleware/error.middleware.js";
import authRoutes from "./src/modules/auth/auth.routes.js";
import protectedRoute from "./src/middleware/auth.middleware.js";
import AppError from "./src/utills/AppError.js";
import cookieParser from "cookie-parser";
import sectionRoutes from "./src/modules/section/section.routes.js";
import sessionRoutes from "./src/modules/session/session.routes.js";
import attendanceRoutes from "./src/modules/attendance/attendance.routes.js";
import attendanceReportRoutes from "./src/modules/attendanceReport/attendanceReport.routes.js";
import subjectRoutes from "./src/modules/subject/subject.routes.js";
import userRoutes from "./src/modules/user/user.routes.js";
// create server
const server = express();

// enable CORS
server.use(cors);

// parse requests of content-type - application/json
server.use(express.json());

// parse form data
server.use(urlencoded({ extended: true }));

// parse cookies
server.use(cookieParser());

// simple debug route
server.get("/debug", (req, res) => {
  res.json({ message: "backend is running" });
});

// start server only after db is connected
const startServer = async () => {
  await connectToMongoDB(); //connect to mongodb

  // all auth req are redirected to auth router
  server.use("/api/auth", authRoutes);

  // section routes redirected to section router
  server.use("/api/sections", sectionRoutes);

  // session routes
  server.use("/api/sessions", sessionRoutes);

  // attendance routes
  server.use("/api/attendance", attendanceRoutes);

  // attendance reports routes
  server.use("/api/attendanceReports", attendanceReportRoutes);

  // subject routes
  server.use("/api/subjects", subjectRoutes);

  // user routes
  server.use("/api/users", userRoutes);
  // 404 handler - must be before error handling middleware
  server.use((req, res, next) => {
    next(new AppError(404, "Route not found"));
  });

  // error handling middleware - must be last
  server.use(errorMiddleware);

  server.listen(PORT, () => {
    console.log(`server is running on port ${PORT}`);
  });
};
startServer();