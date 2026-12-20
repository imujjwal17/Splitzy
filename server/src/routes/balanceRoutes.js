import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  getGroupBalances,
  getDashboardBalances,
} from "../controllers/balanceController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/dashboard", getDashboardBalances);

router.get("/group/:groupId", getGroupBalances);

export default router;