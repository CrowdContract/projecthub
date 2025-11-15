import { asyncHandler } from "../middlewares/asyncHandler.js";
import ErrorHandler from "../middlewares/error.js";
import File from "../models/file.js";
import Project from "../models/project.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip',
    'application/x-zip-compressed',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/gif'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, PPT, PPTX, ZIP, TXT, and image files are allowed.'), false);
  }
};

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter: fileFilter
});

// Upload file
export const uploadFile = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new ErrorHandler("Please select a file to upload", 400));
  }

  const { projectId, type, description } = req.body;

  if (!projectId || !type) {
    return next(new ErrorHandler("Project ID and file type are required", 400));
  }

  // Verify project exists and user has access
  const project = await Project.findById(projectId);
  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  // Check permissions
  if (req.user.role === "Student" && project.studentId.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  if (req.user.role === "Teacher" && project.supervisorId?.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  const file = await File.create({
    filename: req.file.filename,
    originalName: req.file.originalname,
    path: req.file.path,
    size: req.file.size,
    mimetype: req.file.mimetype,
    uploadedBy: req.user.id,
    projectId,
    type,
    description
  });

  // Update project based on file type
  if (type === "proposal") {
    project.proposalFile = {
      filename: file.filename,
      path: file.path,
      uploadDate: new Date()
    };
    await project.save();
  } else if (type === "progress_report") {
    project.progressReports.push(file._id);
    await project.save();
  } else if (type === "final_report") {
    project.finalSubmission = file._id;
    await project.save();
  }

  await file.populate([
    { path: 'uploadedBy', select: 'name email' },
    { path: 'projectId', select: 'title' }
  ]);

  res.status(201).json({
    success: true,
    message: "File uploaded successfully",
    file
  });
});

// Get all files
export const getFiles = asyncHandler(async (req, res, next) => {
  const { projectId, type, page = 1, limit = 10 } = req.query;
  
  let filter = {};
  
  // Apply filters based on user role
  if (req.user.role === "Student") {
    // Students can see files from all their projects
    const userProjects = await Project.find({ studentId: req.user.id }).select('_id');
    if (userProjects.length > 0) {
      filter.projectId = { $in: userProjects.map(p => p._id) };
    } else {
      return res.status(200).json({
        success: true,
        files: [],
        pagination: { current: 1, pages: 0, total: 0 }
      });
    }
  } else if (req.user.role === "Teacher") {
    // Teachers can see files from projects they supervise
    const supervisedProjects = await Project.find({ supervisorId: req.user.id }).select('_id');
    filter.projectId = { $in: supervisedProjects.map(p => p._id) };
  }

  // Apply additional filters
  if (projectId) filter.projectId = projectId;
  if (type) filter.type = type;

  const files = await File.find(filter)
    .populate('uploadedBy', 'name email role')
    .populate('projectId', 'title studentId supervisorId')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await File.countDocuments(filter);

  res.status(200).json({
    success: true,
    files,
    pagination: {
      current: page,
      pages: Math.ceil(total / limit),
      total
    }
  });
});

// Get single file
export const getFile = asyncHandler(async (req, res, next) => {
  const file = await File.findById(req.params.id)
    .populate('uploadedBy', 'name email role')
    .populate('projectId', 'title studentId supervisorId');

  if (!file) {
    return next(new ErrorHandler("File not found", 404));
  }

  // Check permissions
  const project = file.projectId;
  let hasAccess = false;

  if (req.user.role === "Admin") {
    hasAccess = true;
  } else if (req.user.role === "Student" && project.studentId.toString() === req.user.id) {
    hasAccess = true;
  } else if (req.user.role === "Teacher" && project.supervisorId?.toString() === req.user.id) {
    hasAccess = true;
  } else if (file.uploadedBy._id.toString() === req.user.id) {
    hasAccess = true;
  }

  if (!hasAccess) {
    return next(new ErrorHandler("Access denied", 403));
  }

  res.status(200).json({
    success: true,
    file
  });
});

// Download file
export const downloadFile = asyncHandler(async (req, res, next) => {
  const file = await File.findById(req.params.id)
    .populate('projectId', 'studentId supervisorId');

  if (!file) {
    return next(new ErrorHandler("File not found", 404));
  }

  // Check permissions (same as getFile)
  const project = file.projectId;
  let hasAccess = false;

  if (req.user.role === "Admin") {
    hasAccess = true;
  } else if (req.user.role === "Student" && project.studentId.toString() === req.user.id) {
    hasAccess = true;
  } else if (req.user.role === "Teacher" && project.supervisorId?.toString() === req.user.id) {
    hasAccess = true;
  } else if (file.uploadedBy.toString() === req.user.id) {
    hasAccess = true;
  }

  if (!hasAccess) {
    return next(new ErrorHandler("Access denied", 403));
  }

  // Check if file exists
  if (!fs.existsSync(file.path)) {
    return next(new ErrorHandler("File not found on server", 404));
  }

  // Increment download count
  file.downloadCount += 1;
  await file.save();

  // Set headers for file download
  res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
  res.setHeader('Content-Type', file.mimetype);

  // Stream the file
  const fileStream = fs.createReadStream(file.path);
  fileStream.pipe(res);
});

// Delete file
export const deleteFile = asyncHandler(async (req, res, next) => {
  const file = await File.findById(req.params.id)
    .populate('projectId', 'studentId supervisorId');

  if (!file) {
    return next(new ErrorHandler("File not found", 404));
  }

  // Check permissions - only file uploader, project owner, or admin can delete
  let canDelete = false;

  if (req.user.role === "Admin") {
    canDelete = true;
  } else if (file.uploadedBy.toString() === req.user.id) {
    canDelete = true;
  } else if (req.user.role === "Student" && file.projectId.studentId.toString() === req.user.id) {
    canDelete = true;
  } else if (req.user.role === "Teacher" && file.projectId.supervisorId?.toString() === req.user.id) {
    canDelete = true;
  }

  if (!canDelete) {
    return next(new ErrorHandler("Access denied", 403));
  }

  // Remove file from filesystem
  if (fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }

  // Remove file references from project
  const project = await Project.findById(file.projectId._id);
  if (project) {
    if (file.type === "progress_report") {
      project.progressReports.pull(file._id);
    } else if (file.type === "final_report" && project.finalSubmission?.toString() === file._id.toString()) {
      project.finalSubmission = null;
    }
    await project.save();
  }

  await File.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: "File deleted successfully"
  });
});

// Get file statistics
export const getFileStats = asyncHandler(async (req, res, next) => {
  const totalFiles = await File.countDocuments();
  
  // Files by type
  const filesByType = await File.aggregate([
    { $group: { _id: "$type", count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  // Files by project
  const filesByProject = await File.aggregate([
    {
      $group: {
        _id: "$projectId",
        count: { $sum: 1 },
        totalSize: { $sum: "$size" }
      }
    },
    {
      $lookup: {
        from: "projects",
        localField: "_id",
        foreignField: "_id",
        as: "project"
      }
    },
    { $unwind: "$project" },
    {
      $project: {
        projectTitle: "$project.title",
        fileCount: "$count",
        totalSize: "$totalSize"
      }
    },
    { $sort: { fileCount: -1 } },
    { $limit: 10 }
  ]);

  // Storage usage
  const storageStats = await File.aggregate([
    {
      $group: {
        _id: null,
        totalSize: { $sum: "$size" },
        avgSize: { $avg: "$size" },
        maxSize: { $max: "$size" },
        minSize: { $min: "$size" }
      }
    }
  ]);

  // Most downloaded files
  const mostDownloaded = await File.find()
    .populate('projectId', 'title')
    .populate('uploadedBy', 'name')
    .sort({ downloadCount: -1 })
    .limit(10)
    .select('originalName type downloadCount projectId uploadedBy createdAt');

  res.status(200).json({
    success: true,
    stats: {
      overview: {
        totalFiles,
        totalSize: storageStats[0]?.totalSize || 0,
        averageSize: storageStats[0]?.avgSize || 0
      },
      filesByType,
      filesByProject,
      mostDownloaded
    }
  });
});