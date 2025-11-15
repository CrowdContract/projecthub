import express from "express";
import {
  sendSupervisionRequest,
  getRequests,
  getRequest,
  respondToRequest,
  cancelRequest,
  getAvailableTeachers,
  getRequestStats
} from "../controllers/requestController.js";
import { protectRoute, authorizeRoles } from "../middlewares/auth.js";

const router = express.Router();

// Protected routes
router.use(protectRoute);

// Student routes
router.post("/", authorizeRoles("Student"), sendSupervisionRequest);
router.delete("/:id", authorizeRoles("Student"), cancelRequest);

// Teacher routes
router.put("/:id/respond", authorizeRoles("Teacher"), respondToRequest);

// Common routes
router.get("/", getRequests);
router.get("/available-teachers", getAvailableTeachers);
router.get("/stats", authorizeRoles("Admin"), getRequestStats);
router.get("/:id", getRequest);

export default router;