import express from "express";
import {
  registerUser,
  forgotPassword,
  getUser,
  login,
  logout,
  resetPassword
} from "../controllers/authcontroller.js";
import { protectRoute } from "../middlewares/auth.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", login);
router.get("/me", protectRoute, getUser);
router.get("/logout", logout);
router.post("/password/forgot", forgotPassword);
router.put("/password/reset/:token", resetPassword);

export default router;
