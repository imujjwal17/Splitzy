import { recordActivity } from "../utils/recordActivity.js";
import { withActivityTransaction } from "../utils/activityTransaction.js";

import mongoose from "mongoose";
import { Group } from "../models/groupModel.js";
import { Friendship } from "../models/friendshipModel.js";

const publicFields = "_id fullname username avatar";

const categories = [
  "travel",
  "home",
  "friends",
  "food",
  "couple",
  "other",
];

const validId = (id) =>
  typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

const pairKey = (a, b) =>
  [String(a), String(b)].sort().join(":");

const handleError = (res, error) => {
  console.error("Groups API:", error.name);

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: error.message,
    });
  }

  return res.status(500).json({
    message: "Something went wrong. Please try again.",
  });
};

const populateGroup = (query) =>
  query
    .populate("createdBy", publicFields)
    .populate("members", publicFields);

function validateDetails(body, partial = false) {
  const data = {};

  if (!body || typeof body !== "object") {
    return { error: "Invalid request body" };
  }

  if (!partial || body.name !== undefined) {
    if (
      typeof body.name !== "string" ||
      body.name.trim().length < 2 ||
      body.name.trim().length > 60
    ) {
      return {
        error: "Group name must contain 2 to 60 characters",
      };
    }

    data.name = body.name.trim();
  }

  if (body.description !== undefined) {
    if (
      typeof body.description !== "string" ||
      body.description.trim().length > 250
    ) {
      return {
        error: "Description cannot exceed 250 characters",
      };
    }

    data.description = body.description.trim();
  }

  if (body.category !== undefined) {
    if (!categories.includes(body.category)) {
      return { error: "Invalid group category" };
    }

    data.category = body.category;
  }

  return { data };
}

async function validateMembers(userId, memberIds) {
  if (
    !Array.isArray(memberIds) ||
    memberIds.length > 49 ||
    !memberIds.every(validId)
  ) {
    return { error: "Invalid member list" };
  }

  const members = [
    ...new Set(memberIds.map((id) => id.toLowerCase())),
  ].filter((id) => id !== String(userId).toLowerCase());

  const keys = members.map((id) => pairKey(userId, id));

  const friendships = await Friendship.find({
    pairKey: { $in: keys },
    status: "accepted",
  })
    .select("pairKey")
    .lean();

  if (friendships.length !== members.length) {
    return {
      error: "You can only add accepted friends to a group",
    };
  }

  return { members };
}

// Create a group
export const createGroup = async (req, res) => {
  try {
    const userId = req.user.id;
    const details = validateDetails(req.body);

    if (details.error) {
      return res.status(400).json({
        message: details.error,
      });
    }

    const result = await validateMembers(
      userId,
      req.body.memberIds ?? []
    );

    if (result.error) {
      return res.status(400).json({
        message: result.error,
      });
    }

    const group = await withActivityTransaction(async (session) => {
      const [created] = await Group.create(
        [
          {
            ...details.data,
            createdBy: userId,
            members: [userId, ...result.members],
          },
        ],
        { session }
      );

      await recordActivity(
        {
          actor: userId,
          group: created._id,
          audience: created.members,
          actionType: "group_created",
          entityId: created._id,
          entityTitle: created.name,
          groupName: created.name,
          targetUsers: result.members,
        },
        { session }
      );

      return created;
    });

    const populated = await populateGroup(
      Group.findById(group._id)
    );

    return res.status(201).json({
      message: "Group created successfully",
      group: populated,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// List groups belonging to the current user
export const getGroups = async (req, res) => {
  try {
    const groups = await populateGroup(
      Group.find({ members: req.user.id })
        .sort({ updatedAt: -1 })
    ).lean();

    return res.json({
      groups,
      count: groups.length,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// View a single group
export const getGroupById = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid group ID",
      });
    }

    const group = await populateGroup(
      Group.findOne({
        _id: req.params.id,
        members: req.user.id,
      })
    ).lean();

    if (!group) {
      return res.status(404).json({
        message: "Group not found",
      });
    }

    return res.json({ group });
  } catch (error) {
    return handleError(res, error);
  }
};

// Update group details â€” creator only
export const updateGroup = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid group ID",
      });
    }

    const details = validateDetails(req.body, true);

    if (details.error) {
      return res.status(400).json({
        message: details.error,
      });
    }

    if (!Object.keys(details.data).length) {
      return res.status(400).json({
        message: "No valid fields to update",
      });
    }

    const updated = await withActivityTransaction(async (session) => {
      const record = await Group.findOneAndUpdate(
        {
          _id: req.params.id,
          createdBy: req.user.id,
        },
        { $set: details.data },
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
          group: record._id,
          audience: record.members,
          actionType: "group_updated",
          entityId: record._id,
          entityTitle: record.name,
          groupName: record.name,
        },
        { session }
      );

      return record;
    });

    const group = updated
      ? await populateGroup(Group.findById(updated._id))
      : null;

    if (!group) {
      return res.status(404).json({
        message: "Group not found or access denied",
      });
    }

    return res.json({
      message: "Group updated successfully",
      group,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Add members â€” creator only
export const addGroupMembers = async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid group ID",
      });
    }

    const group = await Group.findOne({
      _id: req.params.id,
      createdBy: req.user.id,
    });

    if (!group) {
      return res.status(404).json({
        message: "Group not found or access denied",
      });
    }

    const result = await validateMembers(
      req.user.id,
      req.body?.memberIds
    );

    if (result.error) {
      return res.status(400).json({
        message: result.error,
      });
    }

    const existing = new Set(group.members.map(String));

    const newMembers = result.members.filter(
      (id) => !existing.has(id)
    );

    if (!newMembers.length) {
      return res.status(400).json({
        message: "No new members to add",
      });
    }

    const objectIds = newMembers.map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    const outcome = await withActivityTransaction(async (session) => {
      const current = await Group.findOne({
        _id: group._id,
        createdBy: req.user.id,
      }).session(session);

      if (!current) {
        return { error: "Group not found or access denied", status: 404 };
      }

      const currentMembers = new Set(current.members.map(String));

      const added = newMembers.filter(
        (id) => !currentMembers.has(id)
      );

      if (!added.length) {
        return { error: "No new members to add", status: 400 };
      }

      if (current.members.length + added.length > 50) {
        return { error: "A group cannot exceed 50 members", status: 409 };
      }

      const record = await Group.findOneAndUpdate(
        {
          _id: current._id,
          createdBy: req.user.id,
        },
        {
          $addToSet: {
            members: {
              $each: added.map(
                (id) => new mongoose.Types.ObjectId(id)
              ),
            },
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
          session,
        }
      );

      await recordActivity(
        {
          actor: req.user.id,
          group: record._id,
          audience: record.members,
          actionType: "members_added",
          entityId: record._id,
          entityTitle: record.name,
          groupName: record.name,
          targetUsers: added,
        },
        { session }
      );

      return { record };
    });

    if (outcome.error) {
      return res.status(outcome.status).json({
        message: outcome.error,
      });
    }

    const updated = await populateGroup(
      Group.findById(outcome.record._id)
    );

    if (!updated) {
      return res.status(409).json({
        message: "A group cannot exceed 50 members",
      });
    }

    return res.json({
      message: "Members added successfully",
      group: updated,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
