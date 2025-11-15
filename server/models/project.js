import mongoose from "mongoose";

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Project title is required"],
    trim: true,
    maxLength: [200, "Title cannot exceed 200 characters"]
  },
  
  description: {
    type: String,
    required: [true, "Project description is required"],
    maxLength: [2000, "Description cannot exceed 2000 characters"]
  },
  
  techStack: {
    type: [String],
    required: [true, "Tech stack is required"]
  },
  
  problemStatement: {
    type: String,
    required: [true, "Problem statement is required"],
    maxLength: [1000, "Problem statement cannot exceed 1000 characters"]
  },
  
  expectedOutcome: {
    type: String,
    required: [true, "Expected outcome is required"],
    maxLength: [1000, "Expected outcome cannot exceed 1000 characters"]
  },
  
  githubRepo: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        if (!v) return true; // Optional field
        return /^https?:\/\/(www\.)?github\.com\/[\w-]+\/[\w.-]+\/?$/.test(v);
      },
      message: 'Please provide a valid GitHub repository URL'
    }
  },
  
  liveDemo: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        if (!v) return true; // Optional field
        return /^https?:\/\/.+/.test(v);
      },
      message: 'Please provide a valid URL'
    }
  },
  
  documentation: {
    type: String,
    trim: true
  },
  
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  
  supervisorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  
  status: {
    type: String,
    enum: ["pending", "approved", "rejected", "in_progress", "completed"],
    default: "pending"
  },
  
  aiReview: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "AIReview",
    default: null
  },
  
  proposalFile: {
    filename: String,
    path: String,
    uploadDate: Date
  },
  
  milestones: [{
    title: String,
    description: String,
    dueDate: Date,
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed"],
      default: "pending"
    },
    completedDate: Date
  }],
  
  progressReports: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "File"
  }],
  
  finalSubmission: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "File",
    default: null
  },
  
  grade: {
    type: Number,
    min: 0,
    max: 100,
    default: null
  },
  
  feedback: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    content: String,
    date: {
      type: Date,
      default: Date.now
    },
    type: {
      type: String,
      enum: ["teacher", "ai"],
      default: "teacher"
    }
  }]
}, {
  timestamps: true
});

const Project = mongoose.model("Project", projectSchema);
export default Project;