import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  createSettlement,
  getGroupSettlements,
  reverseSettlement,
} from "../controllers/settlementController.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/", createSettlement);

router.get(
  "/group/:groupId",
  getGroupSettlements
);

router.patch(
  "/:id/reverse",
  reverseSettlement
);

export default router;
