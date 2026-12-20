import { Settlement } from "../models/settlementModel.js";
import { Group } from "../models/groupModel.js";
import { Expense } from "../models/expenseModel.js";
import { User } from "../models/userModel.js";

import {
  calculateSettledGroupSummary,
} from "../utils/settlementCalculator.js";

const publicFields = "_id fullname username avatar";

const validId = (id) =>
  typeof id === "string" &&
  /^[a-f0-9]{24}$/i.test(id);

function safeAdd(a, b) {
  const result = a + b;

  if (!Number.isSafeInteger(result)) {
    throw new Error("Balance exceeds safe integer limit");
  }

  return result;
}

function handleError(res, error) {
  console.error("Balance API:", error.name, error.message);

  return res.status(500).json({
    message: "Unable to calculate balances",
  });
}

// ========================================
// GROUP BALANCES
// ========================================

export async function getGroupBalances(req, res) {
  try {
    const { groupId } = req.params;
    const userId = String(req.user.id);

    if (!validId(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID",
      });
    }

    const group = await Group.findOne({
      _id: groupId,
      members: userId,
    }).lean();

    if (!group) {
      return res.status(404).json({
        message: "Group not found or access denied",
      });
    }

    const memberIds = group.members.map(String);

    const [expenses, users, recordedSettlements] = await Promise.all([
      Expense.find({
        groupId: group._id,
      })
        .select("amountPaise paidBy splits")
        .lean(),

      User.find({
        _id: { $in: memberIds },
      })
        .select(publicFields)
        .lean(),
    
      Settlement.find({
        groupId: group._id,
        status: "recorded",
      })
        .select("fromUserId toUserId amountPaise status")
        .lean(),
    ]);

    const summary = calculateSettledGroupSummary({
      memberIds,
      expenses,
      recordedSettlements,
    });

    const userMap = new Map(
      users.map((user) => [
        String(user._id),
        user,
      ])
    );

    const balances = summary.balances.map(
      (balance) => ({
        ...balance,
        user: userMap.get(balance.userId) ?? null,
      })
    );

    const settlements = summary.settlements.map(
      (settlement) => ({
        ...settlement,

        fromUser:
          userMap.get(settlement.fromUserId) ?? null,

        toUser:
          userMap.get(settlement.toUserId) ?? null,
      })
    );

    const yourBalance = balances.find(
      (balance) => balance.userId === userId
    );

    return res.status(200).json({
      groupId: String(group._id),
      groupName: group.name,
      currency: "INR",

      totalExpensesPaise:
        summary.totalExpensesPaise,

      expenseCount: summary.expenseCount,
      memberCount: memberIds.length,
      totalSettledPaise: summary.totalSettledPaise,
      settlementCount: summary.settlementCount,

      yourBalance,
      balances,
      settlements,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// ========================================
// PERSONAL DASHBOARD
// ========================================

export async function getDashboardBalances(req, res) {
  try {
    const userId = String(req.user.id);

    const groups = await Group.find({
      members: userId,
    })
      .select("_id name category members")
      .lean();

    const groupIds = groups.map(
      (group) => group._id
    );

    const expenses = await Expense.find({
      groupId: { $in: groupIds },
    })
      .select(
        "_id title amountPaise paidBy splits groupId expenseDate"
      )
      .sort({
        expenseDate: -1,
        _id: -1,
      })
      .lean();

    const recordedSettlements = await Settlement.find({
      groupId: { $in: groupIds },
      status: "recorded",
    })
      .select("groupId fromUserId toUserId amountPaise status")
      .lean();

    const settlementsByGroup = new Map();

    for (const group of groups) {
      settlementsByGroup.set(String(group._id), []);
    }

    for (const settlement of recordedSettlements) {
      settlementsByGroup
        .get(String(settlement.groupId))
        .push(settlement);
    }

    const expensesByGroup = new Map();

    for (const group of groups) {
      expensesByGroup.set(
        String(group._id),
        []
      );
    }

    for (const expense of expenses) {
      expensesByGroup
        .get(String(expense.groupId))
        .push(expense);
    }

    let settlementSentPaise = 0;
    let settlementReceivedPaise = 0;

    let totalBalancePaise = 0;
    let youOwePaise = 0;
    let youAreOwedPaise = 0;
    let totalPaidPaise = 0;
    let totalSharePaise = 0;
    let expenseCount = 0;

    const groupBalances = [];
    const counterpartyMap = new Map();

    function addCounterparty(
      otherUserId,
      direction,
      amountPaise
    ) {
      if (!counterpartyMap.has(otherUserId)) {
        counterpartyMap.set(otherUserId, {
          userId: otherUserId,
          youOwePaise: 0,
          youAreOwedPaise: 0,
        });
      }

      const balance =
        counterpartyMap.get(otherUserId);

      balance[direction] = safeAdd(
        balance[direction],
        amountPaise
      );
    }

    for (const group of groups) {
      const groupExpenses =
        expensesByGroup.get(String(group._id));

      const summary = calculateSettledGroupSummary({
        memberIds: group.members.map(String),
        expenses: groupExpenses,
        recordedSettlements:
          settlementsByGroup.get(String(group._id)) ?? [],
      });

      const personal = summary.balances.find(
        (balance) => balance.userId === userId
      );

      if (!personal) {
        throw new Error("Group membership is inconsistent");
      }

      settlementSentPaise = safeAdd(
        settlementSentPaise,
        personal.settlementSentPaise
      );

      settlementReceivedPaise = safeAdd(
        settlementReceivedPaise,
        personal.settlementReceivedPaise
      );

      totalBalancePaise = safeAdd(
        totalBalancePaise,
        personal.netBalancePaise
      );

      totalPaidPaise = safeAdd(
        totalPaidPaise,
        personal.totalPaidPaise
      );

      totalSharePaise = safeAdd(
        totalSharePaise,
        personal.totalSharePaise
      );

      if (personal.netBalancePaise < 0) {
        youOwePaise = safeAdd(
          youOwePaise,
          -personal.netBalancePaise
        );
      }

      if (personal.netBalancePaise > 0) {
        youAreOwedPaise = safeAdd(
          youAreOwedPaise,
          personal.netBalancePaise
        );
      }

      const personalExpenses = groupExpenses.filter(
        (expense) =>
          String(expense.paidBy) === userId ||
          expense.splits.some(
            (split) =>
              String(split.userId) === userId
          )
      );

      expenseCount += personalExpenses.length;

      groupBalances.push({
        groupId: String(group._id),
        groupName: group.name,
        category: group.category,

        totalExpensesPaise:
          summary.totalExpensesPaise,

        expenseCount: summary.expenseCount,

        netBalancePaise:
          personal.netBalancePaise,
      });

      for (const settlement of summary.settlements) {
        if (settlement.fromUserId === userId) {
          addCounterparty(
            settlement.toUserId,
            "youOwePaise",
            settlement.amountPaise
          );
        }

        if (settlement.toUserId === userId) {
          addCounterparty(
            settlement.fromUserId,
            "youAreOwedPaise",
            settlement.amountPaise
          );
        }
      }
    }

    const recent = expenses
      .filter(
        (expense) =>
          String(expense.paidBy) === userId ||
          expense.splits.some(
            (split) =>
              String(split.userId) === userId
          )
      )
      .slice(0, 5);

    const requiredUserIds = [
      ...new Set([
        ...counterpartyMap.keys(),
        ...recent.map(
          (expense) => String(expense.paidBy)
        ),
      ]),
    ];

    const users = await User.find({
      _id: { $in: requiredUserIds },
    })
      .select(publicFields)
      .lean();

    const userMap = new Map(
      users.map((user) => [
        String(user._id),
        user,
      ])
    );

    const groupMap = new Map(
      groups.map((group) => [
        String(group._id),
        group,
      ])
    );

    const counterpartyBalances = [
      ...counterpartyMap.values(),
    ].map((balance) => ({
      ...balance,

      user: userMap.get(balance.userId) ?? null,

      netBalancePaise: safeAdd(
        balance.youAreOwedPaise,
        -balance.youOwePaise
      ),
    }));

    const recentExpenses = recent.map(
      (expense) => ({
        _id: String(expense._id),
        title: expense.title,
        amountPaise: expense.amountPaise,
        expenseDate: expense.expenseDate,

        paidBy:
          userMap.get(String(expense.paidBy)) ??
          null,

        groupId: String(expense.groupId),

        groupName:
          groupMap.get(String(expense.groupId))
            ?.name ?? "",

        yourSharePaise:
          expense.splits.find(
            (split) =>
              String(split.userId) === userId
          )?.amountPaise ?? 0,
      })
    );

    return res.status(200).json({
      currency: "INR",
      totalBalancePaise,
      youOwePaise,
      youAreOwedPaise,
      totalPaidPaise,
      totalSharePaise,
      expenseCount,
      groupCount: groups.length,
      settlementSentPaise,
      settlementReceivedPaise,
      groupBalances,
      counterpartyBalances,
      recentExpenses,
    });
  } catch (error) {
    return handleError(res, error);
  }
}
