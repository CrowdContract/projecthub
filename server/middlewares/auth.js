import jwt from "jsonwebtoken";
import { asyncHandler } from "./asyncHandler.js";
import ErrorHandler from "./error.js";
import User from "../models/user.js";

// Protect routes - check if user is authenticated
export const protectRoute = asyncHandler(async (req, res, next) => {
  let token;

  // Check for token in cookies or Authorization header
  if (req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return next(new ErrorHandler("Access denied. Please login to continue", 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    
    if (!req.user) {
      return next(new ErrorHandler("User not found", 404));
    }
    
    next();
  } catch (error) {
    return next(new ErrorHandler("Invalid token", 401));
  }
});

// Authorize roles
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ErrorHandler(`Role ${req.user.role} is not allowed to access this resource`, 403));
    }
    next();
  };
};

// Check if user owns the resource or is admin
export const checkOwnership = (resourceModel) => {
  return asyncHandler(async (req, res, next) => {
    const resource = await resourceModel.findById(req.params.id);
    
    if (!resource) {
      return next(new ErrorHandler("Resource not found", 404));
    }

    // Admin can access everything
    if (req.user.role === "Admin") {
      return next();
    }

    // Check ownership based on resource type
    let isOwner = false;
    
    if (resource.studentId && resource.studentId.toString() === req.user.id) {
      isOwner = true;
    } else if (resource.teacherId && resource.teacherId.toString() === req.user.id) {
      isOwner = true;
    } else if (resource.supervisorId && resource.supervisorId.toString() === req.user.id) {
      isOwner = true;
    } else if (resource.uploadedBy && resource.uploadedBy.toString() === req.user.id) {
      isOwner = true;
    }

    if (!isOwner) {
      return next(new ErrorHandler("Access denied. You don't have permission to access this resource", 403));
    }

    next();
  });
};