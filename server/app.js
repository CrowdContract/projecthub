import express from "express";
import cors from "cors";
import { config } from "dotenv";
import cookieParser from "cookie-parser";
import { connectDB } from "./config/db.js";
import { errorMiddleware } from "./middlewares/error.js";

// Import routes
import authRouter from "./router/userroutes.js";
import projectRouter from "./router/projectRoutes.js";
import requestRouter from "./router/requestRoutes.js";
import fileRouter from "./router/fileRoutes.js";
import aiRouter from "./router/aiRoutes.js";
import userManagementRouter from "./router/userManagementRoutes.js";

config();

const app = express();

app.use(cors({
  origin: [
    process.env.FRONTEND_URL, 
    "http://localhost:3000", 
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173"
  ],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
}));

app.use(cookieParser());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging middleware (only in development)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    // Only log non-auth requests to reduce noise
    if (!req.url.includes('/auth/me')) {
      console.log("REQUEST:", req.method, req.url);
    }
    next();
  });
}

// API Routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1/requests", requestRouter);
app.use("/api/v1/files", fileRouter);
app.use("/api/v1/ai", aiRouter);
app.use("/api/v1/users", userManagementRouter);

// Health check route
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// Error handling middleware (must be last)
app.use(errorMiddleware);

export default app;



