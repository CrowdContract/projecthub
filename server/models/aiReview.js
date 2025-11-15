import mongoose from "mongoose";

const aiReviewSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },
  
  reviewText: {
    type: String,
    required: true
  },
  
  strengths: [{
    type: String
  }],
  
  weaknesses: [{
    type: String
  }],
  
  suggestions: [{
    type: String
  }],
  
  complexityLevel: {
    type: String,
    enum: ["low", "medium", "high", "very_high"],
    required: true
  },
  
  innovationScore: {
    type: Number,
    min: 1,
    max: 10,
    required: true
  },
  
  plagiarismScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  
  plagiarismDetails: {
    similarProjects: [{
      projectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Project"
      },
      similarity: Number,
      matchedText: String
    }],
    riskLevel: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "low"
    }
  },
  
  progressPrediction: {
    completionProbability: {
      type: Number,
      min: 0,
      max: 100
    },
    riskLevel: {
      type: String,
      enum: ["low", "medium", "high"]
    },
    estimatedCompletionDate: Date,
    factors: [{
      factor: String,
      impact: String,
      weight: Number
    }]
  },
  
  recommendedSupervisors: [{
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    matchScore: Number,
    reasons: [String]
  }],
  
  aiModel: {
    type: String,
    default: "groq-llama3"
  },
  
  processingTime: {
    type: Number // in milliseconds
  }
}, {
  timestamps: true
});

const AIReview = mongoose.model("AIReview", aiReviewSchema);
export default AIReview;