import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  searchUsers,
  sendFriendRequest,
  getFriends,
  getFriendRequests,
  acceptFriendRequest,
  declineFriendRequest,
  cancelFriendRequest,
} from "../controllers/friendController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/search", searchUsers);
router.get("/requests", getFriendRequests);
router.get("/", getFriends);

router.post("/request", sendFriendRequest);

router.patch("/:id/accept", acceptFriendRequest);
router.patch("/:id/decline", declineFriendRequest);
router.delete("/:id/cancel", cancelFriendRequest);

export default router;