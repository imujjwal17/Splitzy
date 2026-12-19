import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  createGroup,
  getGroups,
  getGroupById,
  updateGroup,
  addGroupMembers,
} from "../controllers/groupController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getGroups);
router.post("/", createGroup);

router.get("/:id", getGroupById);
router.patch("/:id", updateGroup);

router.post("/:id/members", addGroupMembers);

export default router;