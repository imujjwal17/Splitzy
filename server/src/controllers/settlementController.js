import { recordActivity } from "../utils/recordActivity.js";
import { Settlement } from "../models/settlementModel.js";
import { Expense } from "../models/expenseModel.js";
import { Group } from "../models/groupModel.js";

import {
  calculateSettledGroupSummary,
} from "../utils/settlementCalculator.js";

import {
  FinancialError,
  withFinancialTransaction,
} from "../utils/financialTransaction.js";

const publicFields = "_id fullname username avatar";

const validId = (id) =>
  typeof id === "string" &&
  /^[a-f0-9]{24}$/i.test(id);

function handleError(res, error) {
  if (error instanceof FinancialError) {
    return res.status(error.status).json({
      message: error.message,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      message: "Duplicate settlement request. Retry with the same key.",
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: error.message,
    });
  }

  console.error(
    "Settlement API:",
    error.name,
    error.message
  );

  return res.status(500).json({
    message: "Unable to process settlement",
  });
}

function validateSettlement(body, userId) {
  const {
    groupId,
    toUserId,
    amountPaise,
    note = "",
    paymentDate,
    idempotencyKey,
  } = body ?? {};

  if (!validId(groupId) || !validId(toUserId)) {
    throw new FinancialError(
      400,
      "Invalid group or recipient ID"
    );
  }

  if (toUserId.toLowerCase() === userId) {
    throw new FinancialError(
      400,
      "Cannot settle with yourself"
    );
  }

  if (
    !Number.isSafeInteger(amountPaise) ||
    amountPaise < 1 ||
    amountPaise > 100000000
  ) {
    throw new FinancialError(
      400,
      "Invalid settlement amount"
    );
  }

  if (
    typeof note !== "string" ||
    note.trim().length > 250
  ) {
    throw new FinancialError(
      400,
      "Note must not exceed 250 characters"
    );
  }

  if (
    typeof idempotencyKey !== "string" ||
    idempotencyKey.trim().length < 16 ||
    idempotencyKey.trim().length > 100
  ) {
    throw new FinancialError(
      400,
      "Invalid idempotency key"
    );
  }

  if (
    paymentDate !== undefined &&
    (
      typeof paymentDate !== "string" ||
      !Number.isFinite(Date.parse(paymentDate))
    )
  ) {
    throw new FinancialError(
      400,
      "Invalid payment date"
    );
  }

  return {
    groupId: groupId.toLowerCase(),
    toUserId: toUserId.toLowerCase(),
    amountPaise,
    note: note.trim(),
    paymentDate: paymentDate
      ? new Date(paymentDate)
      : new Date(),
    dateProvided: paymentDate !== undefined,
    idempotencyKey: idempotencyKey.trim(),
  };
}

// RECORD SETTLEMENT

export async function createSettlement(req, res) {
  try {
    const userId = String(req.user.id).toLowerCase();

    const data = validateSettlement(
      req.body,
      userId
    );

    const result = await withFinancialTransaction({
      groupId: data.groupId,
      userId,

      operation: async ({ session, group }) => {
        const existing = await Settlement.findOne({
          createdBy: userId,
          idempotencyKey: data.idempotencyKey,
        }).session(session);

        if (existing) {
          const sameRequest =
            String(existing.groupId) === data.groupId &&
            String(existing.toUserId) === data.toUserId &&
            existing.amountPaise === data.amountPaise &&
            existing.note === data.note &&
            (
              !data.dateProvided ||
              existing.paymentDate.getTime() ===
                data.paymentDate.getTime()
            );

          if (!sameRequest) {
            throw new FinancialError(
              409,
              "Idempotency key already used for another payment"
            );
          }

          return {
            settlement: existing,
            replayed: true,
          };
        }

        const memberIds = group.members.map(String);

        if (!memberIds.includes(data.toUserId)) {
          throw new FinancialError(
            400,
            "Recipient must be a group member"
          );
        }

        const expenses = await Expense.find({
          groupId: group._id,
        })
          .select("amountPaise paidBy splits")
          .session(session)
          .lean();

        const recordedSettlements =
          await Settlement.find({
            groupId: group._id,
            status: "recorded",
          })
            .session(session)
            .lean();

        const summary = calculateSettledGroupSummary({
          memberIds,
          expenses,
          recordedSettlements,
        });

        const suggested = summary.settlements.find(
          (payment) =>
            payment.fromUserId === userId &&
            payment.toUserId === data.toUserId
        );

        if (!suggested) {
          throw new FinancialError(
            409,
            "No outstanding suggested payment to this member"
          );
        }

        if (data.amountPaise > suggested.amountPaise) {
          throw new FinancialError(
            409,
            "Amount exceeds the outstanding payment"
          );
        }

        const [settlement] = await Settlement.create(
          [
            {
              groupId: group._id,
              fromUserId: userId,
              toUserId: data.toUserId,
              amountPaise: data.amountPaise,
              note: data.note,
              paymentDate: data.paymentDate,
              createdBy: userId,
              idempotencyKey: data.idempotencyKey,
              currency: "INR",
              status: "recorded",
            },
          ],
          { session }
        );

        await recordActivity(
          {
            actor: userId,
            group: group._id,
            audience: group.members,
            actionType: "payment_settled",
            entityId: settlement._id,
            entityTitle: "Settlement",
            groupName: group.name,
            amountPaise: settlement.amountPaise,
            targetUsers: [settlement.toUserId],
          },
          { session }
        );

        return {
          settlement,
          replayed: false,
        };
      },
    });

    const settlement = result.settlement.toObject();

    delete settlement.idempotencyKey;

    return res.status(result.replayed ? 200 : 201).json({
      message: result.replayed
        ? "Settlement already recorded"
        : "Settlement recorded successfully",
      settlement,
      replayed: result.replayed,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// GROUP SETTLEMENT HISTORY

export async function getGroupSettlements(req, res) {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    if (!validId(groupId)) {
      throw new FinancialError(
        400,
        "Invalid group ID"
      );
    }

    const group = await Group.findOne({
      _id: groupId,
      members: userId,
    }).select("_id");

    if (!group) {
      throw new FinancialError(
        404,
        "Group not found or access denied"
      );
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > 10000 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new FinancialError(
        400,
        "Invalid pagination"
      );
    }

    const filter = { groupId: group._id };

    const [settlements, count] = await Promise.all([
      Settlement.find(filter)
        .select("-idempotencyKey")
        .populate("fromUserId", publicFields)
        .populate("toUserId", publicFields)
        .populate("createdBy", publicFields)
        .populate("reversedBy", publicFields)
        .sort({ paymentDate: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Settlement.countDocuments(filter),
    ]);

    return res.status(200).json({
      currency: "INR",
      settlements,
      count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// REVERSE SETTLEMENT

export async function reverseSettlement(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!validId(id)) {
      throw new FinancialError(
        400,
        "Invalid settlement ID"
      );
    }

    const existing = await Settlement.findOne({
      _id: id,
      createdBy: userId,
    }).select("groupId");

    if (!existing) {
      throw new FinancialError(
        404,
        "Settlement not found or access denied"
      );
    }

    const settlement = await withFinancialTransaction({
      groupId: existing.groupId,
      userId,

      operation: async ({ session, group }) => {
        const record = await Settlement.findOne({
          _id: id,
          groupId: group._id,
          createdBy: userId,
        }).session(session);

        if (!record) {
          throw new FinancialError(
            404,
            "Settlement not found or access denied"
          );
        }

        if (record.status === "reversed") {
          return record;
        }

        record.status = "reversed";
        record.reversedAt = new Date();
        record.reversedBy = userId;

        await record.save({ session });

        await recordActivity(
          {
            actor: userId,
            group: group._id,
            audience: group.members,
            actionType: "payment_reversed",
            entityId: record._id,
            entityTitle: "Settlement",
            groupName: group.name,
            amountPaise: record.amountPaise,
            targetUsers: [record.toUserId],
          },
          { session }
        );

        return record;
      },
    });

    const result = settlement.toObject();

    delete result.idempotencyKey;

    return res.status(200).json({
      message: "Settlement reversed successfully",
      settlement: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

