import { recordActivity } from "../utils/recordActivity.js";
import { withActivityTransaction } from "../utils/activityTransaction.js";

import mongoose from "mongoose";
import { User } from "../models/userModel.js";
import { Friendship } from "../models/friendshipModel.js";

const publicFields = "_id username fullname avatar";

const validId = (id) =>
  typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

const getPairKey = (a, b) =>
  [String(a), String(b)].sort().join(":");

const handleError = (res, error) => {
  console.error("Friends API:", error.name);

  if (error.code === 11000) {
    return res.status(409).json({
      message: "A friendship or request already exists",
    });
  }

  return res.status(500).json({
    message: "Something went wrong. Please try again.",
  });
};

// Search users by username
export const searchUsers = async (req, res) => {
  try {
    const query =
      typeof req.query.q === "string"
        ? req.query.q.trim().replace(/^@/, "").toLowerCase()
        : "";

    if (!/^[a-z0-9_]{2,30}$/.test(query)) {
      return res.status(400).json({
        message: "Enter a valid username of at least 2 characters",
      });
    }

    const users = await User.find({
      _id: { $ne: req.user.id },
      username: { $regex: `^${query}` },
    })
      .select(publicFields)
      .sort({ username: 1 })
      .limit(10)
      .lean();

    const pairKeys = users.map((user) =>
      getPairKey(req.user.id, user._id)
    );

    const relationships = await Friendship.find({
      pairKey: { $in: pairKeys },
    }).lean();

    const relationshipMap = new Map(
      relationships.map((item) => [item.pairKey, item])
    );

    const results = users.map((user) => {
      const relationship = relationshipMap.get(
        getPairKey(req.user.id, user._id)
      );

      let status = "none";

      if (relationship?.status === "accepted") {
        status = "friends";
      } else if (relationship?.status === "pending") {
        status =
          String(relationship.requester) === req.user.id
            ? "sent"
            : "received";
      } else if (relationship?.status === "declined") {
        status = "declined";
      }

      return {
        ...user,
        friendshipStatus: status,
      };
    });

    return res.json({ users: results });
  } catch (error) {
    return handleError(res, error);
  }
};

// Send a friend request
export const sendFriendRequest = async (req, res) => {
  try {
    const { recipientId } = req.body;
    const requesterId = req.user.id;

    if (!validId(recipientId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    const normalizedRecipientId =
      new mongoose.Types.ObjectId(recipientId).toString();

    if (requesterId === normalizedRecipientId) {
      return res.status(400).json({
        message: "You cannot add yourself",
      });
    }

    const recipient = await User.exists({
      _id: normalizedRecipientId,
    });

    if (!recipient) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const pairKey = getPairKey(
      requesterId,
      normalizedRecipientId
    );

    const existing = await Friendship.findOne({ pairKey });

    if (existing) {
      return res.status(409).json({
        message:
          existing.status === "accepted"
            ? "You are already friends"
            : existing.status === "declined"
              ? "A previous request was declined"
              : "A friend request already exists",
      });
    }

    const friendship = await withActivityTransaction(async (session) => {
      const [created] = await Friendship.create(
        [
          {
            requester: requesterId,
            recipient: normalizedRecipientId,
            pairKey,
            status: "pending",
          },
        ],
        { session }
      );

      await recordActivity(
        {
          actor: requesterId,
          audience: [requesterId, normalizedRecipientId],
          actionType: "friend_request_sent",
          entityId: created._id,
          targetUsers: [normalizedRecipientId],
        },
        { session }
      );

      return created;
    });

    return res.status(201).json({
      message: "Friend request sent",
      friendship,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Get accepted friends
export const getFriends = async (req, res) => {
  try {
    const userId = req.user.id;

    const relationships = await Friendship.find({
      status: "accepted",
      $or: [
        { requester: userId },
        { recipient: userId },
      ],
    })
      .populate("requester", publicFields)
      .populate("recipient", publicFields)
      .sort({ respondedAt: -1 })
      .lean();

    const friends = relationships
      .filter((item) => item.requester && item.recipient)
      .map((item) => {
        const friend =
          String(item.requester._id) === userId
            ? item.recipient
            : item.requester;

        return {
          ...friend,
          friendshipId: item._id,
          friendsSince: item.respondedAt,
        };
      });

    return res.json({
      friends,
      count: friends.length,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Get received and sent requests
export const getFriendRequests = async (req, res) => {
  try {
    const userId = req.user.id;

    const [received, sent] = await Promise.all([
      Friendship.find({
        recipient: userId,
        status: "pending",
      })
        .populate("requester", publicFields)
        .sort({ createdAt: -1 })
        .lean(),

      Friendship.find({
        requester: userId,
        status: "pending",
      })
        .populate("recipient", publicFields)
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return res.json({
      received: received.filter((item) => item.requester),
      sent: sent.filter((item) => item.recipient),
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Accept or decline an incoming request
const respondToRequest = async (req, res, status) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const friendship = await withActivityTransaction(async (session) => {
      const record = await Friendship.findOneAndUpdate(
        {
          _id: id,
          recipient: req.user.id,
          status: "pending",
        },
        {
          $set: {
            status,
            respondedAt: new Date(),
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
          session,
        }
      );

      if (!record) return null;

      await recordActivity(
        {
          actor: req.user.id,
          audience: [record.requester, record.recipient],
          actionType:
            status === "accepted"
              ? "friend_request_accepted"
              : "friend_request_declined",
          entityId: record._id,
          targetUsers: [record.requester],
        },
        { session }
      );

      return record;
    });

    if (!friendship) {
      return res.status(404).json({
        message: "Pending request not found",
      });
    }

    return res.json({
      message: `Friend request ${status}`,
      friendship,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const acceptFriendRequest = (req, res) =>
  respondToRequest(req, res, "accepted");

export const declineFriendRequest = (req, res) =>
  respondToRequest(req, res, "declined");

// Cancel an outgoing request
export const cancelFriendRequest = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const friendship = await withActivityTransaction(async (session) => {
      const record = await Friendship.findOneAndDelete(
        {
          _id: id,
          requester: req.user.id,
          status: "pending",
        },
        { session }
      );

      if (!record) return null;

      await recordActivity(
        {
          actor: req.user.id,
          audience: [record.requester, record.recipient],
          actionType: "friend_request_cancelled",
          entityId: record._id,
          targetUsers: [record.recipient],
        },
        { session }
      );

      return record;
    });

    if (!friendship) {
      return res.status(404).json({
        message: "Pending request not found",
      });
    }

    return res.json({
      message: "Friend request cancelled",
    });
  } catch (error) {
    return handleError(res, error);
  }
};
