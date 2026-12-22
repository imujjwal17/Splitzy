import express from "express";
import { revokeSession } from "../utils/authSession.js";
import { clearSessionCookie } from "../utils/sessionCookie.js";
import { loginLimiter, registrationLimiter } from "../middleware/authRateLimit.js";
import { register, login } from "../controllers/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { User } from "../models/userModel.js";

const router = express.Router();

router.post("/register", registrationLimiter, register);
router.post("/login", loginLimiter, login);

router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("_id username fullname email avatar createdAt");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({ user });
  } catch {
    res.status(500).json({
      message: "Unable to fetch user",
    });
  }
});

router.post("/logout", authMiddleware, async (req, res) => {
  try {
    await revokeSession(
      req.authSessionId,
      req.user.id
    );

    clearSessionCookie(res);

    return res.status(204).end();

  } catch {
    return res.status(503).json({
      message: "Unable to sign out. Please try again.",
    });
  }
});

export default router;


