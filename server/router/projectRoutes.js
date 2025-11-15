import express from "express";
import {
  createProject,
  getAllProjects,
  getProject,
  getMyProjects,
  testRoute,
  updateProject,
  updateProjectStatus,
  assignSupervisor,
  addMilestone,
  updateMilestone,
  deleteProject,
  getProjectAnalytics
} from "../controllers/projectController.js";
import { protectRoute, authorizeRoles } from "../middlewares/auth.js";

const router = express.Router();

// Public routes (none for projects)

// Protected routes
router.use(protectRoute);

// Student routes
router.post("/", authorizeRoles("Student"), createProject);
router.get("/my-projects", getMyProjects);
router.get("/test", testRoute);

// Teacher/Admin routes
router.get("/", authorizeRoles("Teacher", "Admin"), getAllProjects);
router.get("/analytics", authorizeRoles("Admin"), getProjectAnalytics);

// Common routes (with permission checks in controller)
router.get("/:id", getProject);
router.put("/:id", updateProject);

// Admin/Teacher specific routes
router.put("/:id/status", authorizeRoles("Teacher", "Admin"), updateProjectStatus);
router.put("/:id/assign-supervisor", authorizeRoles("Admin"), assignSupervisor);
router.post("/:id/milestones", authorizeRoles("Teacher", "Admin"), addMilestone);
router.put("/:id/milestones/:milestoneId", authorizeRoles("Student", "Teacher", "Admin"), updateMilestone);

// Admin only routes (and students can delete their own projects)
router.delete("/:id", authorizeRoles("Student", "Admin"), deleteProject);

export default router;