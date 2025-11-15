import express from "express";
import {
  uploadFile,
  getFiles,
  getFile,
  downloadFile,
  deleteFile,
  getFileStats,
  upload
} from "../controllers/fileController.js";
import { protectRoute, authorizeRoles } from "../middlewares/auth.js";

const router = express.Router();

// Protected routes
router.use(protectRoute);

// File upload route
router.post("/upload", upload.single('file'), uploadFile);

// File management routes
router.get("/", getFiles);
router.get("/stats", authorizeRoles("Admin"), getFileStats);
router.get("/:id", getFile);
router.get("/:id/download", downloadFile);
router.delete("/:id", deleteFile);

export default router;