import { asyncHandler } from "../middlewares/asyncHandler.js";
import ErrorHandler from "../middlewares/error.js";
import Request from "../models/request.js";
import User from "../models/user.js";
import Project from "../models/project.js";

// Send supervision request
export const sendSupervisionRequest = asyncHandler(async (req, res, next) => {
  const { teacherId, projectId, message } = req.body;

  if (!teacherId) {
    return next(new ErrorHandler("Teacher ID is required", 400));
  }

  if (!projectId) {
    return next(new ErrorHandler("Project ID is required", 400));
  }

  // Check if teacher exists and is actually a teacher
  const teacher = await User.findById(teacherId);
  if (!teacher || teacher.role !== "Teacher") {
    return next(new ErrorHandler("Invalid teacher", 400));
  }

  // Check if project exists and belongs to the student
  const project = await Project.findById(projectId);
  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }

  if (project.studentId.toString() !== req.user.id) {
    return next(new ErrorHandler("You can only request supervision for your own projects", 403));
  }

  // Check if teacher has capacity
  if (teacher.assignedStudents.length >= teacher.maxStudents) {
    return next(new ErrorHandler("Teacher has reached maximum capacity", 400));
  }

  // Check if request already exists for this project and teacher
  const existingRequest = await Request.findOne({
    studentId: req.user.id,
    teacherId,
    projectId,
    status: "pending"
  });

  if (existingRequest) {
    return next(new ErrorHandler("Request already sent to this teacher for this project", 400));
  }

  const request = await Request.create({
    studentId: req.user.id,
    teacherId,
    projectId,
    message
  });

  await request.populate([
    { path: 'studentId', select: 'name email department' },
    { path: 'teacherId', select: 'name email department' },
    { path: 'projectId', select: 'title description techStack' }
  ]);

  res.status(201).json({
    success: true,
    message: "Supervision request sent successfully",
    request
  });
});

// Get all requests (for teachers and admins)
export const getRequests = asyncHandler(async (req, res, next) => {
  let filter = {};

  if (req.user.role === "Teacher") {
    filter.teacherId = req.user.id;
  } else if (req.user.role === "Student") {
    filter.studentId = req.user.id;
  }

  const { status, page = 1, limit = 10 } = req.query;
  if (status) filter.status = status;

  const requests = await Request.find(filter)
    .populate('studentId', 'name email department')
    .populate('teacherId', 'name email department expertise')
    .populate('projectId', 'title description techStack status')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Request.countDocuments(filter);

  res.status(200).json({
    success: true,
    requests,
    pagination: {
      current: page,
      pages: Math.ceil(total / limit),
      total
    }
  });
});

// Get single request
export const getRequest = asyncHandler(async (req, res, next) => {
  const request = await Request.findById(req.params.id)
    .populate('studentId', 'name email department')
    .populate('teacherId', 'name email department expertise')
    .populate('projectId', 'title description techStack status');

  if (!request) {
    return next(new ErrorHandler("Request not found", 404));
  }

  // Check permissions
  if (req.user.role !== "Admin" && 
      request.studentId._id.toString() !== req.user.id && 
      request.teacherId._id.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  res.status(200).json({
    success: true,
    request
  });
});

// Respond to supervision request (Accept/Reject)
export const respondToRequest = asyncHandler(async (req, res, next) => {
  const { status, responseMessage } = req.body;

  if (!["accepted", "rejected"].includes(status)) {
    return next(new ErrorHandler("Invalid status. Must be 'accepted' or 'rejected'", 400));
  }

  const request = await Request.findById(req.params.id)
    .populate('studentId')
    .populate('projectId');

  if (!request) {
    return next(new ErrorHandler("Request not found", 404));
  }

  // Check if user is the teacher who received the request
  if (request.teacherId.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  // Check if request is still pending
  if (request.status !== "pending") {
    return next(new ErrorHandler("Request has already been responded to", 400));
  }

  // Update request
  request.status = status;
  request.responseMessage = responseMessage;
  request.responseDate = new Date();
  await request.save();

  if (status === "accepted") {
    // Update project with supervisor AND approve it
    await Project.findByIdAndUpdate(request.projectId._id, {
      supervisorId: req.user.id,
      status: "approved" // Auto-approve project when request is accepted
    });

    // Update teacher's assigned students
    await User.findByIdAndUpdate(req.user.id, {
      $push: { assignedStudents: request.studentId._id }
    });

    // Update student's supervisor
    await User.findByIdAndUpdate(request.studentId._id, {
      supervisor: req.user.id
    });

    // Reject all other pending requests for this project
    await Request.updateMany(
      {
        projectId: request.projectId._id,
        status: "pending",
        _id: { $ne: request._id }
      },
      {
        status: "rejected",
        responseMessage: "Student has been assigned to another supervisor",
        responseDate: new Date()
      }
    );
  }

  await request.populate([
    { path: 'studentId', select: 'name email department' },
    { path: 'teacherId', select: 'name email department' },
    { path: 'projectId', select: 'title description techStack' }
  ]);

  res.status(200).json({
    success: true,
    message: `Request ${status} successfully`,
    request
  });
});

// Cancel request (Student only)
export const cancelRequest = asyncHandler(async (req, res, next) => {
  const request = await Request.findById(req.params.id);

  if (!request) {
    return next(new ErrorHandler("Request not found", 404));
  }

  // Check if user is the student who sent the request
  if (request.studentId.toString() !== req.user.id) {
    return next(new ErrorHandler("Access denied", 403));
  }

  // Can only cancel pending requests
  if (request.status !== "pending") {
    return next(new ErrorHandler("Can only cancel pending requests", 400));
  }

  await Request.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: "Request cancelled successfully"
  });
});

// Get available teachers for supervision
export const getAvailableTeachers = asyncHandler(async (req, res, next) => {
  const { techStack } = req.query;

  let filter = {
    role: "Teacher",
    $expr: { $lt: [{ $size: "$assignedStudents" }, "$maxStudents"] }
  };

  // If tech stack is provided, filter by expertise
  if (techStack) {
    const techArray = techStack.split(',').map(tech => tech.trim());
    filter.expertise = { $in: techArray };
  }

  const teachers = await User.find(filter)
    .select('name email department expertise assignedStudents maxStudents')
    .populate('assignedStudents', 'name');

  // Calculate availability and match score
  const teachersWithStats = teachers.map(teacher => {
    const availability = teacher.maxStudents - teacher.assignedStudents.length;
    let matchScore = 0;

    if (techStack) {
      const techArray = techStack.split(',').map(tech => tech.trim().toLowerCase());
      const expertiseArray = teacher.expertise.map(exp => exp.toLowerCase());
      
      const matches = techArray.filter(tech => 
        expertiseArray.some(exp => exp.includes(tech) || tech.includes(exp))
      );
      
      matchScore = (matches.length / techArray.length) * 100;
    }

    return {
      ...teacher.toObject(),
      availability,
      matchScore: Math.round(matchScore)
    };
  });

  // Sort by match score (if tech stack provided) or availability
  teachersWithStats.sort((a, b) => {
    if (techStack) {
      return b.matchScore - a.matchScore || b.availability - a.availability;
    }
    return b.availability - a.availability;
  });

  res.status(200).json({
    success: true,
    teachers: teachersWithStats
  });
});

// Get request statistics
export const getRequestStats = asyncHandler(async (req, res, next) => {
  const totalRequests = await Request.countDocuments();
  const pendingRequests = await Request.countDocuments({ status: "pending" });
  const acceptedRequests = await Request.countDocuments({ status: "accepted" });
  const rejectedRequests = await Request.countDocuments({ status: "rejected" });

  // Requests by teacher
  const requestsByTeacher = await Request.aggregate([
    {
      $group: {
        _id: "$teacherId",
        count: { $sum: 1 },
        accepted: { $sum: { $cond: [{ $eq: ["$status", "accepted"] }, 1, 0] } },
        rejected: { $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } }
      }
    },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "teacher"
      }
    },
    { $unwind: "$teacher" },
    {
      $project: {
        teacherName: "$teacher.name",
        teacherEmail: "$teacher.email",
        total: "$count",
        accepted: 1,
        rejected: 1,
        pending: 1
      }
    },
    { $sort: { total: -1 } }
  ]);

  res.status(200).json({
    success: true,
    stats: {
      overview: {
        total: totalRequests,
        pending: pendingRequests,
        accepted: acceptedRequests,
        rejected: rejectedRequests
      },
      requestsByTeacher
    }
  });
});