function normalizeId(value) {
  const id = String(value ?? "").toLowerCase();

  if (!/^[a-f0-9]{24}$/.test(id)) {
    throw new Error("Invalid user ID");
  }

  return id;
}

function validateMoney(value, allowZero = false) {
  if (
    !Number.isSafeInteger(value) ||
    value < (allowZero ? 0 : 1)
  ) {
    throw new Error("Invalid monetary amount");
  }
}

function safeAdd(a, b) {
  const result = a + b;

  if (!Number.isSafeInteger(result)) {
    throw new Error("Balance exceeds safe integer limit");
  }

  return result;
}

// ========================================
// CALCULATE MEMBER BALANCES
// ========================================

export function calculateBalances({
  memberIds,
  expenses,
}) {
  if (
    !Array.isArray(memberIds) ||
    !Array.isArray(expenses)
  ) {
    throw new Error("Invalid balance data");
  }

  const balances = new Map();

  for (const memberId of memberIds) {
    const userId = normalizeId(memberId);

    if (balances.has(userId)) {
      throw new Error("Duplicate group member");
    }

    balances.set(userId, {
      userId,
      totalPaidPaise: 0,
      totalSharePaise: 0,
      netBalancePaise: 0,
    });
  }

  let totalExpensesPaise = 0;

  for (const expense of expenses) {
    validateMoney(expense.amountPaise);

    const payerId = normalizeId(expense.paidBy);
    const payer = balances.get(payerId);

    if (!payer) {
      throw new Error("Expense payer is not a group member");
    }

    if (
      !Array.isArray(expense.splits) ||
      expense.splits.length === 0
    ) {
      throw new Error("Expense has no participants");
    }

    const seen = new Set();
    let splitTotal = 0;

    for (const split of expense.splits) {
      const userId = normalizeId(split.userId);

      validateMoney(split.amountPaise, true);

      if (seen.has(userId)) {
        throw new Error("Duplicate expense participant");
      }

      seen.add(userId);

      const participant = balances.get(userId);

      if (!participant) {
        throw new Error(
          "Expense participant is not a group member"
        );
      }

      participant.totalSharePaise = safeAdd(
        participant.totalSharePaise,
        split.amountPaise
      );

      splitTotal = safeAdd(
        splitTotal,
        split.amountPaise
      );
    }

    if (splitTotal !== expense.amountPaise) {
      throw new Error("Expense shares do not match total");
    }

    payer.totalPaidPaise = safeAdd(
      payer.totalPaidPaise,
      expense.amountPaise
    );

    totalExpensesPaise = safeAdd(
      totalExpensesPaise,
      expense.amountPaise
    );
  }

  const result = Array.from(balances.values()).map(
    (member) => ({
      ...member,

      netBalancePaise: safeAdd(
        member.totalPaidPaise,
        -member.totalSharePaise
      ),
    })
  );

  const netTotal = result.reduce(
    (sum, member) =>
      safeAdd(sum, member.netBalancePaise),
    0
  );

  if (netTotal !== 0) {
    throw new Error("Group balances are inconsistent");
  }

  return {
    totalExpensesPaise,
    expenseCount: expenses.length,
    balances: result,
  };
}

// ========================================
// SIMPLIFY GROUP DEBTS
// ========================================

export function simplifyDebts(balances) {
  if (!Array.isArray(balances)) {
    throw new Error("Invalid balances");
  }

  const seen = new Set();
  const debtors = [];
  const creditors = [];

  let netTotal = 0;

  for (const balance of balances) {
    const userId = normalizeId(balance.userId);
    const amount = balance.netBalancePaise;

    if (seen.has(userId)) {
      throw new Error("Duplicate balance member");
    }

    seen.add(userId);

    if (!Number.isSafeInteger(amount)) {
      throw new Error("Invalid member balance");
    }

    netTotal = safeAdd(netTotal, amount);

    if (amount < 0) {
      debtors.push({
        userId,
        amountPaise: -amount,
      });
    }

    if (amount > 0) {
      creditors.push({
        userId,
        amountPaise: amount,
      });
    }
  }

  if (netTotal !== 0) {
    throw new Error("Balances must sum to zero");
  }

  const sortByAmount = (a, b) =>
    b.amountPaise - a.amountPaise ||
    a.userId.localeCompare(b.userId);

  debtors.sort(sortByAmount);
  creditors.sort(sortByAmount);

  const settlements = [];

  let debtorIndex = 0;
  let creditorIndex = 0;

  while (
    debtorIndex < debtors.length &&
    creditorIndex < creditors.length
  ) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];

    const amountPaise = Math.min(
      debtor.amountPaise,
      creditor.amountPaise
    );

    settlements.push({
      fromUserId: debtor.userId,
      toUserId: creditor.userId,
      amountPaise,
    });

    debtor.amountPaise -= amountPaise;
    creditor.amountPaise -= amountPaise;

    if (debtor.amountPaise === 0) {
      debtorIndex++;
    }

    if (creditor.amountPaise === 0) {
      creditorIndex++;
    }
  }

  return settlements;
}

// ========================================
// COMPLETE GROUP SUMMARY
// ========================================

export function calculateGroupSummary({
  memberIds,
  expenses,
}) {
  const summary = calculateBalances({
    memberIds,
    expenses,
  });

  return {
    ...summary,
    settlements: simplifyDebts(summary.balances),
  };
}