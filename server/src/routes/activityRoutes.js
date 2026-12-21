import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { getActivity } from "../controllers/activityController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getActivity);

export default router;
