import mongoose from "mongoose";

const requestSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },
  
  message: {
    type: String,
    maxLength: [500, "Message cannot exceed 500 characters"]
  },
  
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected"],
    default: "pending"
  },
  
  responseMessage: {
    type: String,
    maxLength: [500, "Response message cannot exceed 500 characters"]
  },
  
  responseDate: {
    type: Date
  }
}, {
  timestamps: true
});

// Ensure a student can only send one request per teacher per project
requestSchema.index({ studentId: 1, teacherId: 1, projectId: 1 }, { unique: true });

const Request = mongoose.model("Request", requestSchema);
export default Request;