import {
  calculateGroupSummary,
  simplifyDebts,
} from "./balanceCalculator.js";

function normalizeId(value) {
  const id = String(value ?? "").toLowerCase();

  if (!/^[a-f0-9]{24}$/.test(id)) {
    throw new Error("Invalid settlement user ID");
  }

  return id;
}

function safeAdd(a, b) {
  const result = a + b;

  if (!Number.isSafeInteger(result)) {
    throw new Error("Settlement balance overflow");
  }

  return result;
}

export function calculateSettledGroupSummary({
  memberIds,
  expenses,
  recordedSettlements = [],
}) {
  if (!Array.isArray(recordedSettlements)) {
    throw new Error("Invalid settlement data");
  }

  const summary = calculateGroupSummary({
    memberIds,
    expenses,
  });

  const balances = new Map(
    summary.balances.map((balance) => [
      balance.userId,
      {
        ...balance,
        settlementSentPaise: 0,
        settlementReceivedPaise: 0,
      },
    ])
  );

  let totalSettledPaise = 0;
  let settlementCount = 0;

  for (const settlement of recordedSettlements) {
    if (settlement.status === "reversed") {
      continue;
    }

    if (settlement.status !== "recorded") {
      throw new Error("Invalid settlement status");
    }

    const amount = settlement.amountPaise;

    if (
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      amount > 100000000
    ) {
      throw new Error("Invalid settlement amount");
    }

    const fromId = normalizeId(settlement.fromUserId);
    const toId = normalizeId(settlement.toUserId);

    if (fromId === toId) {
      throw new Error("Cannot settle with yourself");
    }

    const sender = balances.get(fromId);
    const receiver = balances.get(toId);

    if (!sender || !receiver) {
      throw new Error(
        "Settlement participant is not a group member"
      );
    }

    sender.settlementSentPaise = safeAdd(
      sender.settlementSentPaise,
      amount
    );

    receiver.settlementReceivedPaise = safeAdd(
      receiver.settlementReceivedPaise,
      amount
    );

    sender.netBalancePaise = safeAdd(
      sender.netBalancePaise,
      amount
    );

    receiver.netBalancePaise = safeAdd(
      receiver.netBalancePaise,
      -amount
    );

    totalSettledPaise = safeAdd(
      totalSettledPaise,
      amount
    );

    settlementCount++;
  }

  const result = Array.from(balances.values());

  const netTotal = result.reduce(
    (sum, balance) =>
      safeAdd(sum, balance.netBalancePaise),
    0
  );

  if (netTotal !== 0) {
    throw new Error("Settlement balances are inconsistent");
  }

  return {
    ...summary,
    balances: result,
    totalSettledPaise,
    settlementCount,
    settlements: simplifyDebts(result),
  };
}
