import express from "express";
import {
  getAllUsers,
  getUser,
  updateProfile,
  updateUser,
  deleteUser,
  changePassword,
  getUserStats,
  getAvailableTeachers,
  bulkCreateUsers,
  assignSupervisor
} from "../controllers/userController.js";
import { protectRoute, authorizeRoles } from "../middlewares/auth.js";

const router = express.Router();

// Protected routes
router.use(protectRoute);

// User profile routes
router.put("/profile", updateProfile);
router.put("/change-password", changePassword);

// Admin routes
router.get("/", authorizeRoles("Admin"), getAllUsers);
router.get("/stats", authorizeRoles("Admin"), getUserStats);
router.get("/available-teachers", getAvailableTeachers);
router.post("/bulk-create", authorizeRoles("Admin"), bulkCreateUsers);
router.post("/assign-supervisor", authorizeRoles("Admin"), assignSupervisor);

// User management routes
router.get("/:id", getUser);
router.put("/:id", authorizeRoles("Admin"), updateUser);
router.delete("/:id", authorizeRoles("Admin"), deleteUser);

export default router;