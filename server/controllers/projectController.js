import { asyncHandler } from "../middlewares/asyncHandler.js";
import ErrorHandler from "../middlewares/error.js";
import Project from "../models/project.js";
import AIReview from "../models/aiReview.js";
import User from "../models/user.js";
import { reviewProposal, checkPlagiarism, recommendSupervisors, predictProgress } from "../utils/aiService.js";

// Create new project proposal
export const createProject = asyncHandler(async (req, res, next) => {
  const { title, description, techStack, problemStatement, expectedOutcome, githubRepo, liveDemo, documentation } = req.body;

  if (!title || !description || !techStack || !problemStatement || !expectedOutcome) {
    return next(new ErrorHandler("Please provide all required fields", 400));
  }

  // Create project
  const project = await Project.create({
    title,
    description,
    techStack,
    problemStatement,
    expectedOutcome,
    githubRepo,
    liveDemo,
    documentation,
    studentId: req.user.id
  });

  // Generate AI review
  try {
    const aiReviewData = await reviewProposal({
      title,
      description,
      techStack,
      problemStatement,
      expectedOutcome
    });

    // Check plagiarism
    const projectText = `${title} ${description} ${problemStatement} ${expectedOutcome}`;
    const plagiarismData = await checkPlagiarism(projectText, project._id);

    // Get supervisor recommendations
    const supervisorRecommendations = await recommendSupervisors(techStack);

    // Create AI review document
    const aiReview = await AIReview.create({
      projectId: project._id,
      reviewText: aiReviewData.reviewText,
      strengths: aiReviewData.strengths,
      weaknesses: aiReviewData.weaknesses,
      suggestions: aiReviewData.suggestions,
      complexityLevel: aiReviewData.complexityLevel,
      innovationScore: aiReviewData.innovationScore,
      plagiarismScore: plagiarismData.plagiarismScore,
      plagiarismDetails: plagiarismData.plagiarismDetails,
      recommendedSupervisors: supervisorRecommendations,
      processingTime: aiReviewData.processingTime
    });

    // Update project with AI review reference
    project.aiReview = aiReview._id;
    await project.save();

    // Update user's project reference
    await User.findByIdAndUpdate(req.user.id, { project: project._id });

    res.status(201).json({
      success: true,
      message: "Project created successfully with AI analysis",
      project,
      aiReview
    });
  } catch (error) {
    // If AI review fails, still create the project
    console.error("AI Review failed:", error);
    res.status(201).json({
      success: true,
      message: "Project created successfully (AI analysis pending)",
      project
    });
  }
});

// Get all projects (Admin only)
export const getAllProjects = asyncHandler(async (req, res, next) => {
  const { status, page = 1, limit = 10 } = req.query;
  
  const filter = {};
  if (status) filter.status = status;

  const projects = await Project.find(filter)
    .populate('studentId', 'name email department')
    .populate('supervisorId', 'name email department')
    .populate('aiReview')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Project.countDocuments(filter);

  res.status(200).json({
    success: true,
    projects,
    pagination: {
      current: page,
      pages: Math.ceil(total / limit),
      total
    }
  });
});

// Get single project
export const getProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findById(req.params.id)
    .populate('studentId', 'name email department')
    .populate('supervisorId', 'name email department expertise')
    .populate('aiReview')
    .populate('progressReports')
    .populate('finalSubmission');

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  res.status(200).json({
    success: true,
    project
  });
});

// Test route
export const testRoute = asyncHandler(async (req, res, next) => {
  console.log('Test route called');
  res.status(200).json({
    success: true,
    message: 'Test route working',
    user: req.user ? { id: req.user.id, role: req.user.role } : null
  });
});

// Get user's projects
export const getMyProjects = asyncHandler(async (req, res, next) => {
  console.log('getMyProjects called for user:', req.user.id, 'role:', req.user.role);
  
  try {
    let filter = {};
    
    if (req.user.role === "Student") {
      filter.studentId = req.user.id;
    } else if (req.user.role === "Teacher") {
      filter.supervisorId = req.user.id;
    }

    console.log('Filter:', filter);

    const projects = await Project.find(filter)
      .populate('studentId', 'name email department')
      .populate('supervisorId', 'name email department')
      .sort({ createdAt: -1 });

    console.log('Found projects:', projects.length);

    res.status(200).json({
      success: true,
      projects: projects || []
    });
  } catch (error) {
    console.error('Error in getMyProjects:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects',
      error: error.message
    });
  }
});

// Update project
export const updateProject = asyncHandler(async (req, res, next) => {
  let project = await Project.findById(req.params.id);

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  // Check permissions
  if (req.user.role === "Student" && project.studentId.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  project = await Project.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  }).populate('studentId supervisorId aiReview');

  res.status(200).json({
    success: true,
    project
  });
});

// Approve/Reject project (Admin/Teacher)
export const updateProjectStatus = asyncHandler(async (req, res, next) => {
  const { status, feedback } = req.body;

  if (!["approved", "rejected"].includes(status)) {
    return next(new ErrorHandler("Invalid status", 400));
  }

  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  project.status = status;

  if (feedback) {
    project.feedback.push({
      author: req.user.id,
      content: feedback,
      type: "teacher"
    });
  }

  await project.save();

  res.status(200).json({
    success: true,
    message: `Project ${status} successfully`,
    project
  });
});

// Assign supervisor
export const assignSupervisor = asyncHandler(async (req, res, next) => {
  const { supervisorId } = req.body;

  const project = await Project.findById(req.params.id);
  const supervisor = await User.findById(supervisorId);

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  if (!supervisor || supervisor.role !== "Teacher") {
    return next(new ErrorHandler("Invalid supervisor", 400));
  }

  // Check supervisor capacity
  if (supervisor.assignedStudents.length >= supervisor.maxStudents) {
    return next(new ErrorHandler("Supervisor has reached maximum capacity", 400));
  }

  // Update project
  project.supervisorId = supervisorId;
  await project.save();

  // Update supervisor's assigned students
  supervisor.assignedStudents.push(project.studentId);
  await supervisor.save();

  // Update student's supervisor
  await User.findByIdAndUpdate(project.studentId, { supervisor: supervisorId });

  res.status(200).json({
    success: true,
    message: "Supervisor assigned successfully",
    project
  });
});

// Add milestone
export const addMilestone = asyncHandler(async (req, res, next) => {
  const { title, description, dueDate } = req.body;

  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  project.milestones.push({
    title,
    description,
    dueDate: new Date(dueDate)
  });

  await project.save();

  res.status(200).json({
    success: true,
    message: "Milestone added successfully",
    project
  });
});

// Update milestone status
export const updateMilestone = asyncHandler(async (req, res, next) => {
  const { milestoneId } = req.params;
  const { status } = req.body;

  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  const milestone = project.milestones.id(milestoneId);

  if (!milestone) {
    return next(new ErrorHandler("Milestone not found", 404));
  }

  milestone.status = status;
  if (status === "completed") {
    milestone.completedDate = new Date();
  }

  await project.save();

  res.status(200).json({
    success: true,
    message: "Milestone updated successfully",
    project
  });
});

// Delete project
export const deleteProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findById(req.params.id);

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  // Check permissions: Admin can delete any project, Student can only delete their own
  if (req.user.role === "Student" && project.studentId.toString() !== req.user.id) {
    return next(new ErrorHandler("You can only delete your own projects", 403));
  }

  // Remove AI review
  if (project.aiReview) {
    await AIReview.findByIdAndDelete(project.aiReview);
  }

  // Update user references
  await User.findByIdAndUpdate(project.studentId, { project: null });
  if (project.supervisorId) {
    await User.findByIdAndUpdate(project.supervisorId, {
      $pull: { assignedStudents: project.studentId }
    });
  }

  await Project.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: "Project deleted successfully"
  });
});

// Get project analytics
export const getProjectAnalytics = asyncHandler(async (req, res, next) => {
  const totalProjects = await Project.countDocuments();
  const pendingProjects = await Project.countDocuments({ status: "pending" });
  const approvedProjects = await Project.countDocuments({ status: "approved" });
  const completedProjects = await Project.countDocuments({ status: "completed" });
  const rejectedProjects = await Project.countDocuments({ status: "rejected" });

  // Projects by tech stack
  const techStackStats = await Project.aggregate([
    { $unwind: "$techStack" },
    { $group: { _id: "$techStack", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 }
  ]);

  // Projects by complexity
  const complexityStats = await Project.aggregate([
    {
      $lookup: {
        from: "aireviews",
        localField: "aiReview",
        foreignField: "_id",
        as: "aiReview"
      }
    },
    { $unwind: { path: "$aiReview", preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: "$aiReview.complexityLevel",
        count: { $sum: 1 }
      }
    }
  ]);

  // High plagiarism risk projects
  const highRiskProjects = await Project.aggregate([
    {
      $lookup: {
        from: "aireviews",
        localField: "aiReview",
        foreignField: "_id",
        as: "aiReview"
      }
    },
    { $unwind: { path: "$aiReview", preserveNullAndEmptyArrays: true } },
    { $match: { "aiReview.plagiarismScore": { $gt: 50 } } },
    { $count: "highRiskCount" }
  ]);

  res.status(200).json({
    success: true,
    analytics: {
      overview: {
        total: totalProjects,
        pending: pendingProjects,
        approved: approvedProjects,
        completed: completedProjects,
        rejected: rejectedProjects
      },
      techStackStats,
      complexityStats,
      highRiskProjects: highRiskProjects[0]?.highRiskCount || 0
    }
  });
});