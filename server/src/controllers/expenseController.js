import { recordActivity } from "../utils/recordActivity.js";
import { FinancialError, withFinancialTransaction } from "../utils/financialTransaction.js";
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
  if (error instanceof FinancialError) {
    return res.status(error.status).json({
      message: error.message,
    });
  }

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

    const expense = await withFinancialTransaction({
      groupId,
      userId,

      operation: async ({ session, group }) => {
        const data = validateExpense(req.body, group);

        const [created] = await Expense.create(
          [
            {
              ...data,
              groupId: group._id,
              createdBy: userId,
              currency: "INR",
            },
          ],
          { session }
        );

        await recordActivity(
          {
            actor: userId,
            group: group._id,
            audience: group.members,
            actionType: "expense_added",
            entityId: created._id,
            entityTitle: created.title,
            groupName: group.name,
            amountPaise: created.amountPaise,
            targetUsers: [created.paidBy],
          },
          { session }
        );

        return populateExpense(
          Expense.findById(created._id).session(session)
        );
      },
    });

    return res.status(201).json({
      message: "Expense created successfully",
      expense,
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

    const existing = await Expense.findOne({
      _id: id,
      createdBy: userId,
    }).select("groupId");

    if (!existing) {
      return res.status(404).json({
        message: "Expense not found or access denied",
      });
    }

    const expense = await withFinancialTransaction({
      groupId: existing.groupId,
      userId,

      operation: async ({ session, group }) => {
        const record = await Expense.findOne({
          _id: id,
          groupId: group._id,
          createdBy: userId,
        }).session(session);

        if (!record) {
          throw new FinancialError(
            404,
            "Expense not found or access denied"
          );
        }

        const data = validateExpense(
          {
            ...req.body,
            expenseDate:
              req.body?.expenseDate ??
              record.expenseDate.toISOString(),
          },
          group
        );

        record.set(data);

        await record.save({ session });

        await recordActivity(
          {
            actor: userId,
            group: group._id,
            audience: group.members,
            actionType: "expense_edited",
            entityId: record._id,
            entityTitle: record.title,
            groupName: group.name,
            amountPaise: record.amountPaise,
            targetUsers: [record.paidBy],
          },
          { session }
        );

        return populateExpense(
          Expense.findById(id).session(session)
        );
      },
    });

    return res.status(200).json({
      message: "Expense updated successfully",
      expense,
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

    const existing = await Expense.findOne({
      _id: id,
      createdBy: userId,
    }).select("groupId");

    if (!existing) {
      return res.status(404).json({
        message: "Expense not found or access denied",
      });
    }

    await withFinancialTransaction({
      groupId: existing.groupId,
      userId,

      operation: async ({ session, group }) => {
        const deleted = await Expense.findOneAndDelete(
          {
            _id: id,
            groupId: group._id,
            createdBy: userId,
          },
          { session }
        );

        if (!deleted) {
          throw new FinancialError(
            404,
            "Expense not found or access denied"
          );
        }

        await recordActivity(
          {
            actor: userId,
            group: group._id,
            audience: group.members,
            actionType: "expense_deleted",
            entityId: deleted._id,
            entityTitle: deleted.title,
            groupName: group.name,
            amountPaise: deleted.amountPaise,
            targetUsers: [deleted.paidBy],
          },
          { session }
        );

        return deleted._id;
      },
    });

    return res.status(200).json({
      message: "Expense deleted successfully",
    });

  } catch (error) {
    return handleError(res, error);
  }
}

// ========================================
// GET ALL ACCESSIBLE EXPENSES
// ========================================

export async function getAllExpenses(req, res) {
  try {
    const userId = req.user.id;

    const {
      q = "",
      groupId,
      splitType,
      from,
      to,
    } = req.query;

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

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

    if (typeof q !== "string" || q.length > 100) {
      return res.status(400).json({
        message: "Invalid search query",
      });
    }

    const groups = await Group.find({
      members: userId,
    }).select("_id name category").lean();

    const groupMap = new Map(
      groups.map((group) => [
        String(group._id),
        group,
      ])
    );

    const filter = {
      groupId: {
        $in: groups.map((group) => group._id),
      },
    };

    if (groupId !== undefined) {
      if (!validId(groupId)) {
        return res.status(400).json({
          message: "Invalid group ID",
        });
      }

      const group = groupMap.get(groupId.toLowerCase());

      if (!group) {
        return res.status(404).json({
          message: "Group not found or access denied",
        });
      }

      filter.groupId = group._id;
    }

    if (splitType !== undefined) {
      if (!["equal", "exact", "percentage"].includes(splitType)) {
        return res.status(400).json({
          message: "Invalid split method",
        });
      }

      filter.splitType = splitType;
    }

    if (q.trim()) {
      const escaped = q.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.title = {
        $regex: escaped,
        $options: "i",
      };
    }

    if (from !== undefined || to !== undefined) {
      filter.expenseDate = {};

      for (const [value, operator] of [
        [from, "$gte"],
        [to, "$lte"],
      ]) {
        if (value === undefined) continue;

        if (typeof value !== "string" || !value.trim()) {
          return res.status(400).json({
            message: "Invalid date filter",
          });
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
          return res.status(400).json({
            message: "Invalid date filter",
          });
        }

        filter.expenseDate[operator] = date;
      }

      if (
        filter.expenseDate.$gte &&
        filter.expenseDate.$lte &&
        filter.expenseDate.$gte > filter.expenseDate.$lte
      ) {
        return res.status(400).json({
          message: "Invalid date range",
        });
      }
    }

    const [expenses, totals] = await Promise.all([
      populateExpense(
        Expense.find(filter)
          .sort({
            expenseDate: -1,
            createdAt: -1,
            _id: -1,
          })
          .skip((page - 1) * limit)
          .limit(limit)
      ).lean(),

      Expense.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },

            totalExpensesPaise: {
              $sum: "$amountPaise",
            },

            totalPaidPaise: {
              $sum: {
                $cond: [
                  {
                    $eq: [
                      { $toString: "$paidBy" },
                      String(userId),
                    ],
                  },
                  "$amountPaise",
                  0,
                ],
              },
            },

            totalSharePaise: {
              $sum: {
                $reduce: {
                  input: "$splits",
                  initialValue: 0,
                  in: {
                    $add: [
                      "$$value",
                      {
                        $cond: [
                          {
                            $eq: [
                              { $toString: "$$this.userId" },
                              String(userId),
                            ],
                          },
                          "$$this.amountPaise",
                          0,
                        ],
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      ]),
    ]);

    const summary = totals[0] ?? {
      count: 0,
      totalExpensesPaise: 0,
      totalPaidPaise: 0,
      totalSharePaise: 0,
    };

    const records = expenses.map((expense) => {
      const group = groupMap.get(
        String(expense.groupId)
      );

      const yourSharePaise =
        expense.splits.find(
          (split) =>
            String(split.userId?._id ?? split.userId) ===
            String(userId)
        )?.amountPaise ?? 0;

      return {
        ...expense,
        groupName: group?.name ?? "Unknown group",
        groupCategory: group?.category ?? "other",
        yourSharePaise,
        canEdit:
          String(expense.createdBy?._id ?? "") ===
          String(userId),
      };
    });

    return res.status(200).json({
      currency: "INR",
      expenses: records,
      groups,
      count: summary.count,
      page,
      limit,
      totalPages: Math.ceil(summary.count / limit),

      summary: {
        totalExpensesPaise: summary.totalExpensesPaise,
        totalPaidPaise: summary.totalPaidPaise,
        totalSharePaise: summary.totalSharePaise,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
}


