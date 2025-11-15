import { asyncHandler } from "../middlewares/asyncHandler.js";
import ErrorHandler from "../middlewares/error.js";
import Project from "../models/project.js";
import AIReview from "../models/aiReview.js";
import File from "../models/file.js";
import { 
  reviewProposal, 
  checkPlagiarism, 
  recommendSupervisors, 
  generateFeedback, 
  predictProgress 
} from "../utils/aiService.js";
import fs from "fs";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";

// Review project proposal
export const reviewProjectProposal = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;

  const project = await Project.findById(projectId);
  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  // Check permissions
  if (req.user.role === "Student" && project.studentId.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  try {
    // Generate AI review
    const aiReviewData = await reviewProposal({
      title: project.title,
      description: project.description,
      techStack: project.techStack,
      problemStatement: project.problemStatement,
      expectedOutcome: project.expectedOutcome
    });

    // Check plagiarism
    const projectText = `${project.title} ${project.description} ${project.problemStatement} ${project.expectedOutcome}`;
    const plagiarismData = await checkPlagiarism(projectText, project._id);

    // Get supervisor recommendations
    const supervisorRecommendations = await recommendSupervisors(project.techStack);

    // Create or update AI review
    let aiReview = await AIReview.findOne({ projectId });
    
    if (aiReview) {
      // Update existing review
      Object.assign(aiReview, {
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
      await aiReview.save();
    } else {
      // Create new review
      aiReview = await AIReview.create({
        projectId,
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
    }

    await aiReview.populate('recommendedSupervisors.teacherId', 'name email expertise');

    res.status(200).json({
      success: true,
      message: "AI review generated successfully",
      aiReview
    });
  } catch (error) {
    console.error("AI Review Error:", error);
    return next(new ErrorHandler("Failed to generate AI review", 500));
  }
});

// Check plagiarism for a project
export const checkProjectPlagiarism = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;

  const project = await Project.findById(projectId);
  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  try {
    const projectText = `${project.title} ${project.description} ${project.problemStatement} ${project.expectedOutcome}`;
    const plagiarismData = await checkPlagiarism(projectText, project._id);

    // Update AI review if exists
    const aiReview = await AIReview.findOne({ projectId });
    if (aiReview) {
      aiReview.plagiarismScore = plagiarismData.plagiarismScore;
      aiReview.plagiarismDetails = plagiarismData.plagiarismDetails;
      await aiReview.save();
    }

    res.status(200).json({
      success: true,
      plagiarismData
    });
  } catch (error) {
    console.error("Plagiarism Check Error:", error);
    return next(new ErrorHandler("Failed to check plagiarism", 500));
  }
});

// Generate feedback for progress report
export const generateProgressFeedback = asyncHandler(async (req, res, next) => {
  const { fileId } = req.params;

  const file = await File.findById(fileId).populate('projectId', 'title studentId supervisorId');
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
  }

  if (!hasAccess) {
    return next(new ErrorHandler("Access denied", 403));
  }

  try {
    // Extract text from file
    let reportText = "";
    
    if (file.mimetype === "application/pdf") {
      const dataBuffer = fs.readFileSync(file.path);
      const pdfData = await pdfParse(dataBuffer);
      reportText = pdfData.text;
    } else if (file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      const result = await mammoth.extractRawText({ path: file.path });
      reportText = result.value;
    } else if (file.mimetype === "text/plain") {
      reportText = fs.readFileSync(file.path, 'utf8');
    } else {
      return next(new ErrorHandler("Unsupported file type for AI analysis", 400));
    }

    if (!reportText.trim()) {
      return next(new ErrorHandler("Could not extract text from file", 400));
    }

    // Generate AI feedback
    const feedback = await generateFeedback(reportText, project.title);

    // Add feedback to project
    const projectDoc = await Project.findById(project._id);
    projectDoc.feedback.push({
      author: req.user.id,
      content: JSON.stringify(feedback),
      type: "ai"
    });
    await projectDoc.save();

    res.status(200).json({
      success: true,
      message: "AI feedback generated successfully",
      feedback
    });
  } catch (error) {
    console.error("AI Feedback Error:", error);
    return next(new ErrorHandler("Failed to generate AI feedback", 500));
  }
});

// Predict project progress
export const predictProjectProgress = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;

  const project = await Project.findById(projectId)
    .populate('aiReview')
    .populate('progressReports');

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  // Check permissions
  if (req.user.role === "Student" && project.studentId.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  try {
    const progressPrediction = await predictProgress(
      project,
      project.milestones,
      project.progressReports
    );

    // Update AI review with progress prediction
    let aiReview = await AIReview.findOne({ projectId });
    if (aiReview) {
      aiReview.progressPrediction = progressPrediction;
      await aiReview.save();
    } else {
      // Create new AI review with just progress prediction
      aiReview = await AIReview.create({
        projectId,
        reviewText: "Progress prediction only",
        strengths: [],
        weaknesses: [],
        suggestions: [],
        complexityLevel: "medium",
        innovationScore: 5,
        progressPrediction
      });

      project.aiReview = aiReview._id;
      await project.save();
    }

    res.status(200).json({
      success: true,
      message: "Progress prediction generated successfully",
      progressPrediction
    });
  } catch (error) {
    console.error("Progress Prediction Error:", error);
    return next(new ErrorHandler("Failed to predict progress", 500));
  }
});

// Get supervisor recommendations
export const getSupervisorRecommendations = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;

  const project = await Project.findById(projectId);
  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  // Check permissions
  if (req.user.role === "Student" && project.studentId.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  try {
    const recommendations = await recommendSupervisors(project.techStack);

    // Update AI review with recommendations
    const aiReview = await AIReview.findOne({ projectId });
    if (aiReview) {
      aiReview.recommendedSupervisors = recommendations;
      await aiReview.save();
    }

    // Populate teacher details
    const populatedRecommendations = await AIReview.populate(recommendations, {
      path: 'teacherId',
      select: 'name email department expertise assignedStudents maxStudents'
    });

    res.status(200).json({
      success: true,
      recommendations: populatedRecommendations
    });
  } catch (error) {
    console.error("Supervisor Recommendation Error:", error);
    return next(new ErrorHandler("Failed to get supervisor recommendations", 500));
  }
});

// Get AI analytics
export const getAIAnalytics = asyncHandler(async (req, res, next) => {
  // Total AI reviews
  const totalReviews = await AIReview.countDocuments();

  // Reviews by complexity level
  const complexityStats = await AIReview.aggregate([
    { $group: { _id: "$complexityLevel", count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  // Innovation score distribution
  const innovationStats = await AIReview.aggregate([
    {
      $bucket: {
        groupBy: "$innovationScore",
        boundaries: [1, 3, 5, 7, 9, 11],
        default: "Other",
        output: { count: { $sum: 1 } }
      }
    }
  ]);

  // Plagiarism risk distribution
  const plagiarismStats = await AIReview.aggregate([
    {
      $group: {
        _id: "$plagiarismDetails.riskLevel",
        count: { $sum: 1 },
        avgScore: { $avg: "$plagiarismScore" }
      }
    }
  ]);

  // High-risk projects (plagiarism > 70%)
  const highRiskProjects = await AIReview.find({ plagiarismScore: { $gt: 70 } })
    .populate('projectId', 'title studentId')
    .populate('projectId.studentId', 'name email')
    .select('projectId plagiarismScore plagiarismDetails')
    .sort({ plagiarismScore: -1 })
    .limit(10);

  // Progress prediction stats
  const progressStats = await AIReview.aggregate([
    { $match: { "progressPrediction.riskLevel": { $exists: true } } },
    {
      $group: {
        _id: "$progressPrediction.riskLevel",
        count: { $sum: 1 },
        avgCompletionProb: { $avg: "$progressPrediction.completionProbability" }
      }
    }
  ]);

  // Processing time stats
  const processingStats = await AIReview.aggregate([
    {
      $group: {
        _id: null,
        avgProcessingTime: { $avg: "$processingTime" },
        maxProcessingTime: { $max: "$processingTime" },
        minProcessingTime: { $min: "$processingTime" }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    analytics: {
      overview: {
        totalReviews,
        avgProcessingTime: processingStats[0]?.avgProcessingTime || 0
      },
      complexityStats,
      innovationStats,
      plagiarismStats,
      highRiskProjects,
      progressStats
    }
  });
});

// Bulk analyze projects
export const bulkAnalyzeProjects = asyncHandler(async (req, res, next) => {
  const { projectIds } = req.body;

  if (!projectIds || !Array.isArray(projectIds)) {
    return next(new ErrorHandler("Please provide an array of project IDs", 400));
  }

  const results = [];
  const errors = [];

  for (const projectId of projectIds) {
    try {
      const project = await Project.findById(projectId);
      if (!project) {
        errors.push({ projectId, error: "Project not found" });
        continue;
      }

      // Generate AI review
      const aiReviewData = await reviewProposal({
        title: project.title,
        description: project.description,
        techStack: project.techStack,
        problemStatement: project.problemStatement,
        expectedOutcome: project.expectedOutcome
      });

      // Check plagiarism
      const projectText = `${project.title} ${project.description} ${project.problemStatement} ${project.expectedOutcome}`;
      const plagiarismData = await checkPlagiarism(projectText, project._id);

      // Create or update AI review
      let aiReview = await AIReview.findOne({ projectId });
      
      if (aiReview) {
        Object.assign(aiReview, {
          reviewText: aiReviewData.reviewText,
          strengths: aiReviewData.strengths,
          weaknesses: aiReviewData.weaknesses,
          suggestions: aiReviewData.suggestions,
          complexityLevel: aiReviewData.complexityLevel,
          innovationScore: aiReviewData.innovationScore,
          plagiarismScore: plagiarismData.plagiarismScore,
          plagiarismDetails: plagiarismData.plagiarismDetails,
          processingTime: aiReviewData.processingTime
        });
        await aiReview.save();
      } else {
        aiReview = await AIReview.create({
          projectId,
          reviewText: aiReviewData.reviewText,
          strengths: aiReviewData.strengths,
          weaknesses: aiReviewData.weaknesses,
          suggestions: aiReviewData.suggestions,
          complexityLevel: aiReviewData.complexityLevel,
          innovationScore: aiReviewData.innovationScore,
          plagiarismScore: plagiarismData.plagiarismScore,
          plagiarismDetails: plagiarismData.plagiarismDetails,
          processingTime: aiReviewData.processingTime
        });

        project.aiReview = aiReview._id;
        await project.save();
      }

      results.push({
        projectId,
        status: "success",
        aiReviewId: aiReview._id
      });
    } catch (error) {
      console.error(`Error analyzing project ${projectId}:`, error);
      errors.push({
        projectId,
        error: error.message
      });
    }
  }

  res.status(200).json({
    success: true,
    message: `Analyzed ${results.length} projects successfully`,
    results,
    errors
  });
});