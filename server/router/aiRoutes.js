import express from "express";
import {
  reviewProjectProposal,
  checkProjectPlagiarism,
  generateProgressFeedback,
  predictProjectProgress,
  getSupervisorRecommendations,
  getAIAnalytics,
  bulkAnalyzeProjects
} from "../controllers/aiController.js";
import { protectRoute, authorizeRoles } from "../middlewares/auth.js";

const router = express.Router();

// Protected routes
router.use(protectRoute);

// AI analysis routes
router.post("/review-proposal/:projectId", reviewProjectProposal);
router.post("/plagiarism-check/:projectId", checkProjectPlagiarism);
router.post("/generate-feedback/:fileId", generateProgressFeedback);
router.post("/predict-progress/:projectId", predictProjectProgress);
router.get("/recommend-supervisor/:projectId", getSupervisorRecommendations);

// Admin routes
router.get("/analytics", authorizeRoles("Admin"), getAIAnalytics);
router.post("/bulk-analyze", authorizeRoles("Admin"), bulkAnalyzeProjects);

export default router;