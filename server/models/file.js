import mongoose from "mongoose";

const fileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  
  originalName: {
    type: String,
    required: true
  },
  
  path: {
    type: String,
    required: true
  },
  
  size: {
    type: Number,
    required: true
  },
  
  mimetype: {
    type: String,
    required: true
  },
  
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },
  
  type: {
    type: String,
    enum: ["proposal", "progress_report", "final_report", "presentation", "source_code", "other"],
    required: true
  },
  
  description: {
    type: String,
    maxLength: [500, "Description cannot exceed 500 characters"]
  },
  
  isPublic: {
    type: Boolean,
    default: false
  },
  
  downloadCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

const File = mongoose.model("File", fileSchema);
export default File;