import AppError from "../utills/AppError.js";

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new AppError(401, "Authentication required");
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          403,
          `Forbidden: Role '${req.user.role}' don't have permission to access this resource`,
        ),
      );
    }
    next();
  };
};
export default authorizeRoles;