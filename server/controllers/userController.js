import { asyncHandler } from "../middlewares/asyncHandler.js";
import ErrorHandler from "../middlewares/error.js";
import User from "../models/user.js";
import Project from "../models/project.js";
import bcrypt from "bcrypt";

// Get all users (Admin only)
export const getAllUsers = asyncHandler(async (req, res, next) => {
  try {
    const { role, department, page = 1, limit = 10 } = req.query;
    
    const filter = {};
    if (role) filter.role = role;
    if (department) filter.department = department;

    console.log('Fetching users with filter:', filter);

    const users = await User.find(filter)
      .populate('supervisor', 'name email department')
      .populate('assignedStudents', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    console.log('Found users:', users.length);

    const total = await User.countDocuments(filter);

    console.log('Total users:', total);

    res.status(200).json({
      success: true,
      users,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Error in getAllUsers:', error);
    return next(new ErrorHandler(error.message, 500));
  }
});

// Get single user
export const getUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id)
    .populate('supervisor', 'name email department expertise')
    .populate('assignedStudents', 'name email');

  if (!user) {
    return next(new ErrorHandler("User not found", 404));
  }

  res.status(200).json({
    success: true,
    user
  });
});

// Update user profile
export const updateProfile = asyncHandler(async (req, res, next) => {
  const { name, email, department, expertise, maxStudents } = req.body;

  const user = await User.findById(req.user.id);

  if (!user) {
    return next(new ErrorHandler("User not found", 404));
  }

  // Check if email is being changed and if it's already taken
  if (email && email !== user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ErrorHandler("Email already exists", 400));
    }
    user.email = email;
  }

  if (name) user.name = name;
  if (department) user.department = department;
  
  // Only teachers can update expertise and maxStudents
  if (user.role === "Teacher") {
    if (expertise) user.expertise = expertise;
    if (maxStudents) user.maxStudents = maxStudents;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user
  });
});

// Update user (Admin only)
export const updateUser = asyncHandler(async (req, res, next) => {
  const { name, email, role, department, expertise, maxStudents } = req.body;

  let user = await User.findById(req.params.id);

  if (!user) {
    return next(new ErrorHandler("User not found", 404));
  }

  // Check if email is being changed and if it's already taken
  if (email && email !== user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ErrorHandler("Email already exists", 400));
    }
  }

  const updateData = {};
  if (name) updateData.name = name;
  if (email) updateData.email = email;
  if (role) updateData.role = role;
  if (department) updateData.department = department;
  if (expertise) updateData.expertise = expertise;
  if (maxStudents) updateData.maxStudents = maxStudents;

  user = await User.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true
  }).populate('supervisor project assignedStudents');

  res.status(200).json({
    success: true,
    message: "User updated successfully",
    user
  });
});

// Delete user (Admin only)
export const deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return next(new ErrorHandler("User not found", 404));
  }

  // Don't allow deleting the last admin
  if (user.role === "Admin") {
    const adminCount = await User.countDocuments({ role: "Admin" });
    if (adminCount <= 1) {
      return next(new ErrorHandler("Cannot delete the last admin user", 400));
    }
  }

  // Handle user deletion based on role
  if (user.role === "Student") {
    // Delete student's project if exists
    if (user.project) {
      await Project.findByIdAndDelete(user.project);
    }
    
    // Remove from supervisor's assigned students
    if (user.supervisor) {
      await User.findByIdAndUpdate(user.supervisor, {
        $pull: { assignedStudents: user._id }
      });
    }
  } else if (user.role === "Teacher") {
    // Unassign all students
    await User.updateMany(
      { supervisor: user._id },
      { supervisor: null }
    );
    
    // Update projects to remove supervisor
    await Project.updateMany(
      { supervisorId: user._id },
      { supervisorId: null }
    );
  }

  await User.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: "User deleted successfully"
  });
});

// Change password
export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return next(new ErrorHandler("Please provide all required fields", 400));
  }

  if (newPassword !== confirmPassword) {
    return next(new ErrorHandler("New passwords do not match", 400));
  }

  if (newPassword.length < 8) {
    return next(new ErrorHandler("Password must be at least 8 characters long", 400));
  }

  const user = await User.findById(req.user.id).select("+password");

  const isCurrentPasswordCorrect = await bcrypt.compare(currentPassword, user.password);

  if (!isCurrentPasswordCorrect) {
    return next(new ErrorHandler("Current password is incorrect", 400));
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password changed successfully"
  });
});

// Get user statistics
export const getUserStats = asyncHandler(async (req, res, next) => {
  const totalUsers = await User.countDocuments();
  const students = await User.countDocuments({ role: "Student" });
  const teachers = await User.countDocuments({ role: "Teacher" });
  const admins = await User.countDocuments({ role: "Admin" });

  // Users by department
  const departmentStats = await User.aggregate([
    { $match: { department: { $ne: null } } },
    { $group: { _id: "$department", count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  // Teacher capacity analysis
  const teacherCapacity = await User.aggregate([
    { $match: { role: "Teacher" } },
    {
      $project: {
        name: 1,
        email: 1,
        maxStudents: 1,
        currentStudents: { $size: "$assignedStudents" },
        availability: { $subtract: ["$maxStudents", { $size: "$assignedStudents" }] },
        utilizationRate: {
          $multiply: [
            { $divide: [{ $size: "$assignedStudents" }, "$maxStudents"] },
            100
          ]
        }
      }
    },
    { $sort: { utilizationRate: -1 } }
  ]);

  // Students without supervisors
  const studentsWithoutSupervisors = await User.countDocuments({
    role: "Student",
    supervisor: null
  });

  // Recent registrations (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const recentRegistrations = await User.countDocuments({
    createdAt: { $gte: thirtyDaysAgo }
  });

  // Most active teachers (by assigned students)
  const mostActiveTeachers = await User.find({ role: "Teacher" })
    .populate('assignedStudents', 'name')
    .sort({ assignedStudents: -1 })
    .limit(5)
    .select('name email assignedStudents maxStudents');

  res.status(200).json({
    success: true,
    stats: {
      overview: {
        total: totalUsers,
        students,
        teachers,
        admins,
        studentsWithoutSupervisors,
        recentRegistrations
      },
      departmentStats,
      teacherCapacity,
      mostActiveTeachers
    }
  });
});

// Get teachers with availability
export const getAvailableTeachers = asyncHandler(async (req, res, next) => {
  const { expertise } = req.query;

  let filter = {
    role: "Teacher",
    $expr: { $lt: [{ $size: "$assignedStudents" }, "$maxStudents"] }
  };

  if (expertise) {
    filter.expertise = { $in: expertise.split(',') };
  }

  const teachers = await User.find(filter)
    .populate('assignedStudents', 'name email')
    .select('name email department expertise maxStudents assignedStudents')
    .sort({ assignedStudents: 1 }); // Sort by least assigned first

  const teachersWithAvailability = teachers.map(teacher => ({
    ...teacher.toObject(),
    availability: teacher.maxStudents - teacher.assignedStudents.length,
    utilizationRate: Math.round((teacher.assignedStudents.length / teacher.maxStudents) * 100)
  }));

  res.status(200).json({
    success: true,
    teachers: teachersWithAvailability
  });
});

// Bulk create users (Admin only)
export const bulkCreateUsers = asyncHandler(async (req, res, next) => {
  const { users } = req.body;

  if (!users || !Array.isArray(users)) {
    return next(new ErrorHandler("Please provide an array of users", 400));
  }

  const results = [];
  const errors = [];

  for (const userData of users) {
    try {
      const { name, email, password, role, department, expertise } = userData;

      if (!name || !email || !password || !role) {
        errors.push({
          email: email || "unknown",
          error: "Missing required fields"
        });
        continue;
      }

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        errors.push({
          email,
          error: "User already exists"
        });
        continue;
      }

      const user = await User.create({
        name,
        email,
        password,
        role,
        department,
        expertise: expertise || []
      });

      results.push({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      });
    } catch (error) {
      errors.push({
        email: userData.email || "unknown",
        error: error.message
      });
    }
  }

  res.status(201).json({
    success: true,
    message: `Created ${results.length} users successfully`,
    results,
    errors
  });
});

// Assign supervisor to student (Admin only)
export const assignSupervisor = asyncHandler(async (req, res, next) => {
  const { studentId, supervisorId } = req.body;

  const student = await User.findById(studentId);
  const supervisor = await User.findById(supervisorId);

  if (!student || student.role !== "Student") {
    return next(new ErrorHandler("Invalid student", 400));
  }

  if (!supervisor || supervisor.role !== "Teacher") {
    return next(new ErrorHandler("Invalid supervisor", 400));
  }

  // Check supervisor capacity
  if (supervisor.assignedStudents.length >= supervisor.maxStudents) {
    return next(new ErrorHandler("Supervisor has reached maximum capacity", 400));
  }

  // Remove from previous supervisor if exists
  if (student.supervisor) {
    await User.findByIdAndUpdate(student.supervisor, {
      $pull: { assignedStudents: studentId }
    });
  }

  // Assign new supervisor
  student.supervisor = supervisorId;
  await student.save();

  supervisor.assignedStudents.push(studentId);
  await supervisor.save();

  // Update student's project if exists
  if (student.project) {
    await Project.findByIdAndUpdate(student.project, {
      supervisorId: supervisorId
    });
  }

  res.status(200).json({
    success: true,
    message: "Supervisor assigned successfully"
  });
});