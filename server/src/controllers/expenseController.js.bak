import { Expense } from "../models/expenseModel.js";
import { Group } from "../models/groupModel.js";

import {
  calculateSplits,
  SplitValidationError,
} from "../utils/splitCalculator.js";

const publicFields = "_id fullname username avatar";

const validId = (id) =>
  typeof id === "string" &&
  /^[a-f0-9]{24}$/i.test(id);

function populateExpense(query) {
  return query
    .populate("paidBy", publicFields)
    .populate("createdBy", publicFields)
    .populate("splits.userId", publicFields);
}

function handleError(res, error) {
  if (
    error instanceof SplitValidationError ||
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      message: error.message,
    });
  }

  if (error.name === "VersionError") {
    return res.status(409).json({
      message: "Expense changed. Refresh and try again.",
    });
  }

  console.error("Expense API:", error.name);

  return res.status(500).json({
    message: "Unable to process expense",
  });
}

async function findAccessibleGroup(groupId, userId) {
  return Group.findOne({
    _id: groupId,
    members: userId,
  }).select("_id members");
}

function validateExpense(body, group) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    throw new SplitValidationError(
      "Invalid expense data"
    );
  }

  const {
    title,
    description = "",
    amountPaise,
    paidBy,
    splitType,
    participants,
    expenseDate,
  } = body;

  if (
    typeof title !== "string" ||
    title.trim().length < 2 ||
    title.trim().length > 100
  ) {
    throw new SplitValidationError(
      "Expense title must contain 2 to 100 characters"
    );
  }

  if (
    typeof description !== "string" ||
    description.trim().length > 500
  ) {
    throw new SplitValidationError(
      "Description cannot exceed 500 characters"
    );
  }

  const members = new Set(
    group.members.map((member) =>
      String(member).toLowerCase()
    )
  );

  if (
    !validId(paidBy) ||
    !members.has(paidBy.toLowerCase())
  ) {
    throw new SplitValidationError(
      "Payer must be a group member"
    );
  }

  const splits = calculateSplits({
    amountPaise,
    splitType,
    participants,
  });

  if (
    splits.some(
      (split) => !members.has(split.userId)
    )
  ) {
    throw new SplitValidationError(
      "All participants must be group members"
    );
  }

  let date = new Date();

  if (expenseDate !== undefined) {
    if (
      typeof expenseDate !== "string" ||
      !expenseDate.trim()
    ) {
      throw new SplitValidationError(
        "Invalid expense date"
      );
    }

    date = new Date(expenseDate);

    if (Number.isNaN(date.getTime())) {
      throw new SplitValidationError(
        "Invalid expense date"
      );
    }
  }

  return {
    title: title.trim(),
    description: description.trim(),
    amountPaise,
    paidBy: paidBy.toLowerCase(),
    splitType,
    splits,
    expenseDate: date,
  };
}

// ========================================
// CREATE EXPENSE
// ========================================

export async function createExpense(req, res) {
  try {
    const userId = req.user.id;
    const groupId = req.body?.groupId;

    if (!validId(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID",
      });
    }

    const group = await findAccessibleGroup(
      groupId,
      userId
    );

    if (!group) {
      return res.status(404).json({
        message: "Group not found or access denied",
      });
    }

    const data = validateExpense(req.body, group);

    const expense = await Expense.create({
      ...data,
      groupId: group._id,
      createdBy: userId,
      currency: "INR",
    });

    const populated = await populateExpense(
      Expense.findById(expense._id)
    );

    return res.status(201).json({
      message: "Expense created successfully",
      expense: populated,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ========================================
// GET GROUP EXPENSES
// ========================================

export async function getGroupExpenses(req, res) {
  try {
    const { groupId } = req.params;

    if (!validId(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID",
      });
    }

    const group = await findAccessibleGroup(
      groupId,
      req.user.id
    );

    if (!group) {
      return res.status(404).json({
        message: "Group not found or access denied",
      });
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 10000 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters",
      });
    }

    const filter = { groupId: group._id };

    const [expenses, count] = await Promise.all([
      populateExpense(
        Expense.find(filter)
          .sort({ expenseDate: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
      ).lean(),

      Expense.countDocuments(filter),
    ]);

    return res.status(200).json({
      expenses,
      count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ========================================
// GET SINGLE EXPENSE
// ========================================

export async function getExpenseById(req, res) {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        message: "Invalid expense ID",
      });
    }

    const expense = await Expense.findById(id);

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found",
      });
    }

    const group = await findAccessibleGroup(
      expense.groupId,
      req.user.id
    );

    if (!group) {
      return res.status(404).json({
        message: "Expense not found",
      });
    }

    const populated = await populateExpense(
      Expense.findById(id)
    );

    return res.status(200).json({
      expense: populated,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ========================================
// UPDATE EXPENSE
// ========================================

export async function updateExpense(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!validId(id)) {
      return res.status(400).json({
        message: "Invalid expense ID",
      });
    }

    const expense = await Expense.findOne({
      _id: id,
      createdBy: userId,
    });

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found or access denied",
      });
    }

    const group = await findAccessibleGroup(
      expense.groupId,
      userId
    );

    if (!group) {
      return res.status(404).json({
        message: "Expense not found or access denied",
      });
    }

    const data = validateExpense(
      {
        ...req.body,
        expenseDate:
          req.body?.expenseDate ??
          expense.expenseDate.toISOString(),
      },
      group
    );

    expense.set(data);

    await expense.save();

    const populated = await populateExpense(
      Expense.findById(id)
    );

    return res.status(200).json({
      message: "Expense updated successfully",
      expense: populated,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ========================================
// DELETE EXPENSE
// ========================================

export async function deleteExpense(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!validId(id)) {
      return res.status(400).json({
        message: "Invalid expense ID",
      });
    }

    const expense = await Expense.findOne({
      _id: id,
      createdBy: userId,
    });

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found or access denied",
      });
    }

    const group = await findAccessibleGroup(
      expense.groupId,
      userId
    );

    if (!group) {
      return res.status(404).json({
        message: "Expense not found or access denied",
      });
    }

    const deleted = await Expense.findOneAndDelete({
      _id: id,
      createdBy: userId,
      __v: expense.__v,
    });

    if (!deleted) {
      return res.status(409).json({
        message: "Expense changed. Refresh and try again.",
      });
    }

    return res.status(200).json({
      message: "Expense deleted successfully",
    });
  } catch (error) {
    return handleError(res, error);
  }
}