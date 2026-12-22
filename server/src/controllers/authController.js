import { User } from "../models/userModel.js";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";

const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  randomBytes(32).toString("hex"),
  10
);
import { createSession } from "../utils/authSession.js";
import {
  wantsCookieSession,
  setSessionCookie,
} from "../utils/sessionCookie.js";

export const register = async (req, res) => {
  try {
    const { username, email, password, fullname } = req.body ?? {};

    if (
      [username, email, password, fullname].some(
        (value) => typeof value !== "string" || !value.trim()
      )
    ) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
      return res.status(400).json({
        message:
          "Username must contain 3-30 letters, numbers or underscores",
      });
    }

    if (
      Array.from(password).length < 15 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Password must be at least 15 characters and at most 72 bytes",
      });
    }

    if (fullname.trim().length > 100) {
      return res.status(400).json({
        message: "Full name is too long",
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { username: normalizedUsername },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email or username already exists",
      });
    }

    const user = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      fullname: fullname.trim(),
      avatar: "https://example.com/default-avatar.jpg",
    });

    return res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        username: user.username,
        fullname: user.fullname,
        email: user.email,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email or username already exists",
      });
    }

    console.error("Registration failed:", error.name);

    return res.status(500).json({
      message: "Unable to register user",
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Valid email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    const validPassword = user
      ? await user.isPasswordCorrect(password)
      : await bcrypt.compare(password, DUMMY_PASSWORD_HASH);

    if (!user || !validPassword) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const token = await createSession(user._id);

    const cookieMode = wantsCookieSession(req);

    if (cookieMode) {
      setSessionCookie(res, token);
    }

    return res.status(200).json({
      message: "Login successful",
      ...(cookieMode ? {} : { token }),
      user: {
        id: user._id,
        username: user.username,
        fullname: user.fullname,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("Login failed:", error.name);

    return res.status(500).json({
      message: "Unable to login",
    });
  }
};



