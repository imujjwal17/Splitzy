import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateSettledGroupSummary,
} from "../src/utils/settlementCalculator.js";

const A = "000000000000000000000001";
const B = "000000000000000000000002";
const C = "000000000000000000000003";

const expenses = [
  {
    amountPaise: 220000,
    paidBy: B,
    splits: [
      { userId: A, amountPaise: 110000 },
      { userId: B, amountPaise: 110000 },
    ],
  },
];

function payment(amountPaise, overrides = {}) {
  return {
    fromUserId: A,
    toUserId: B,
    amountPaise,
    status: "recorded",
    ...overrides,
  };
}

function calculate(recordedSettlements = []) {
  return calculateSettledGroupSummary({
    memberIds: [A, B],
    expenses,
    recordedSettlements,
  });
}

test("No settlements preserves original balances", () => {
  const result = calculate();

  assert.equal(result.balances[0].netBalancePaise, -110000);
  assert.equal(result.balances[1].netBalancePaise, 110000);
  assert.equal(result.totalSettledPaise, 0);
});

test("Partial settlement reduces outstanding debt", () => {
  const result = calculate([payment(50000)]);

  assert.equal(result.balances[0].netBalancePaise, -60000);
  assert.equal(result.balances[1].netBalancePaise, 60000);
});

test("Full settlement clears both balances", () => {
  const result = calculate([payment(110000)]);

  assert.equal(result.balances[0].netBalancePaise, 0);
  assert.equal(result.balances[1].netBalancePaise, 0);
  assert.equal(result.settlements.length, 0);
});

test("Multiple partial settlements accumulate", () => {
  const result = calculate([
    payment(20000),
    payment(30000),
  ]);

  assert.equal(result.totalSettledPaise, 50000);
  assert.equal(result.settlementCount, 2);
  assert.equal(result.balances[0].netBalancePaise, -60000);
});

test("Reversed settlements do not affect balances", () => {
  const result = calculate([
    payment(50000, { status: "reversed" }),
  ]);

  assert.equal(result.balances[0].netBalancePaise, -110000);
  assert.equal(result.totalSettledPaise, 0);
  assert.equal(result.settlementCount, 0);
});

test("Recorded and reversed payments can coexist", () => {
  const result = calculate([
    payment(20000),
    payment(30000, { status: "reversed" }),
  ]);

  assert.equal(result.totalSettledPaise, 20000);
  assert.equal(result.balances[0].netBalancePaise, -90000);
});

test("Settlements do not increase expense totals", () => {
  const result = calculate([payment(50000)]);

  assert.equal(result.totalExpensesPaise, 220000);
  assert.equal(result.expenseCount, 1);
});

test("Expense paid and share totals remain unchanged", () => {
  const result = calculate([payment(50000)]);

  assert.equal(result.balances[0].totalPaidPaise, 0);
  assert.equal(result.balances[0].totalSharePaise, 110000);
  assert.equal(result.balances[1].totalPaidPaise, 220000);
});

test("Sent and received amounts are tracked", () => {
  const result = calculate([payment(50000)]);

  assert.equal(result.balances[0].settlementSentPaise, 50000);
  assert.equal(result.balances[1].settlementReceivedPaise, 50000);
});

test("Suggested settlements use adjusted balances", () => {
  const result = calculate([payment(50000)]);

  assert.deepEqual(result.settlements, [
    {
      fromUserId: A,
      toUserId: B,
      amountPaise: 60000,
    },
  ]);
});

test("Reject zero settlement amount", () => {
  assert.throws(() => calculate([payment(0)]));
});

test("Reject negative settlement amount", () => {
  assert.throws(() => calculate([payment(-100)]));
});

test("Reject fractional paise", () => {
  assert.throws(() => calculate([payment(100.5)]));
});

test("Reject unsafe monetary amounts", () => {
  assert.throws(() =>
    calculate([payment(Number.MAX_SAFE_INTEGER + 1)])
  );
});

test("Reject self settlement", () => {
  assert.throws(() =>
    calculate([payment(100, { toUserId: A })])
  );
});

test("Reject non-member receiver", () => {
  assert.throws(() =>
    calculate([payment(100, { toUserId: C })])
  );
});

test("Reject non-member sender", () => {
  assert.throws(() =>
    calculate([payment(100, { fromUserId: C })])
  );
});

test("Reject invalid settlement status", () => {
  assert.throws(() =>
    calculate([payment(100, { status: "unknown" })])
  );
});

test("One paise settlement is exact", () => {
  const result = calculate([payment(1)]);

  assert.equal(result.balances[0].netBalancePaise, -109999);
  assert.equal(result.balances[1].netBalancePaise, 109999);
});

test("Historical expense edits preserve recorded payments", () => {
  const result = calculateSettledGroupSummary({
    memberIds: [A, B],
    expenses: [],
    recordedSettlements: [payment(50000)],
  });

  assert.equal(result.balances[0].netBalancePaise, 50000);
  assert.equal(result.balances[1].netBalancePaise, -50000);
  assert.equal(result.totalExpensesPaise, 0);
});
