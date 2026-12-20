import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateBalances,
  simplifyDebts,
  calculateGroupSummary,
} from "../src/utils/balanceCalculator.js";

const A = "000000000000000000000001";
const B = "000000000000000000000002";
const C = "000000000000000000000003";
const D = "000000000000000000000004";

const expenses = [
  {
    amountPaise: 150000,
    paidBy: A,
    splits: [
      { userId: A, amountPaise: 75000 },
      { userId: B, amountPaise: 75000 },
    ],
  },
  {
    amountPaise: 400000,
    paidBy: B,
    splits: [
      { userId: A, amountPaise: 240000 },
      { userId: B, amountPaise: 160000 },
    ],
  },
  {
    amountPaise: 80000,
    paidBy: A,
    splits: [
      { userId: A, amountPaise: 50000 },
      { userId: B, amountPaise: 30000 },
    ],
  },
];

function goaSummary() {
  return calculateGroupSummary({
    memberIds: [A, B],
    expenses,
  });
}

test("Balance 01 - Empty group expenses", () => {
  const result = calculateGroupSummary({
    memberIds: [A, B],
    expenses: [],
  });

  assert.equal(result.totalExpensesPaise, 0);
  assert.equal(result.expenseCount, 0);
  assert.deepEqual(result.settlements, []);

  assert.ok(
    result.balances.every(
      (member) => member.netBalancePaise === 0
    )
  );
});

test("Balance 02 - Goa Trip total expenses", () => {
  const result = goaSummary();

  assert.equal(result.totalExpensesPaise, 630000);
  assert.equal(result.expenseCount, 3);
});

test("Balance 03 - Correct total paid by each member", () => {
  const result = goaSummary();

  assert.equal(result.balances[0].totalPaidPaise, 230000);
  assert.equal(result.balances[1].totalPaidPaise, 400000);
});

test("Balance 04 - Correct individual shares", () => {
  const result = goaSummary();

  assert.equal(result.balances[0].totalSharePaise, 365000);
  assert.equal(result.balances[1].totalSharePaise, 265000);
});

test("Balance 05 - Correct net balances", () => {
  const result = goaSummary();

  assert.equal(result.balances[0].netBalancePaise, -135000);
  assert.equal(result.balances[1].netBalancePaise, 135000);
});

test("Balance 06 - Simplifies Goa Trip to one payment", () => {
  const result = goaSummary();

  assert.deepEqual(result.settlements, [
    {
      fromUserId: A,
      toUserId: B,
      amountPaise: 135000,
    },
  ]);
});

test("Balance 07 - Already balanced members", () => {
  const result = simplifyDebts([
    { userId: A, netBalancePaise: 0 },
    { userId: B, netBalancePaise: 0 },
  ]);

  assert.deepEqual(result, []);
});

test("Balance 08 - Multiple debtors", () => {
  const result = simplifyDebts([
    { userId: A, netBalancePaise: -5000 },
    { userId: B, netBalancePaise: -3000 },
    { userId: C, netBalancePaise: 8000 },
  ]);

  assert.deepEqual(result, [
    {
      fromUserId: A,
      toUserId: C,
      amountPaise: 5000,
    },
    {
      fromUserId: B,
      toUserId: C,
      amountPaise: 3000,
    },
  ]);
});

test("Balance 09 - Multiple creditors", () => {
  const result = simplifyDebts([
    { userId: A, netBalancePaise: -8000 },
    { userId: B, netBalancePaise: 5000 },
    { userId: C, netBalancePaise: 3000 },
  ]);

  assert.deepEqual(result, [
    {
      fromUserId: A,
      toUserId: B,
      amountPaise: 5000,
    },
    {
      fromUserId: A,
      toUserId: C,
      amountPaise: 3000,
    },
  ]);
});

test("Balance 10 - Multiple debtors and creditors", () => {
  const balances = [
    { userId: A, netBalancePaise: -7000 },
    { userId: B, netBalancePaise: -3000 },
    { userId: C, netBalancePaise: 6000 },
    { userId: D, netBalancePaise: 4000 },
  ];

  const settlements = simplifyDebts(balances);

  const remaining = new Map(
    balances.map((member) => [
      member.userId,
      member.netBalancePaise,
    ])
  );

  for (const payment of settlements) {
    remaining.set(
      payment.fromUserId,
      remaining.get(payment.fromUserId) +
        payment.amountPaise
    );

    remaining.set(
      payment.toUserId,
      remaining.get(payment.toUserId) -
        payment.amountPaise
    );
  }

  assert.ok(
    [...remaining.values()].every(
      (amount) => amount === 0
    )
  );
});

test("Balance 11 - Rejects inconsistent balances", () => {
  assert.throws(() =>
    simplifyDebts([
      { userId: A, netBalancePaise: -5000 },
      { userId: B, netBalancePaise: 4000 },
    ])
  );
});

test("Balance 12 - Rejects invalid expense shares", () => {
  assert.throws(() =>
    calculateBalances({
      memberIds: [A, B],
      expenses: [
        {
          amountPaise: 10000,
          paidBy: A,
          splits: [
            { userId: A, amountPaise: 5000 },
            { userId: B, amountPaise: 4000 },
          ],
        },
      ],
    })
  );
});

test("Balance 13 - Rejects payer outside group", () => {
  assert.throws(() =>
    calculateBalances({
      memberIds: [A, B],
      expenses: [
        {
          amountPaise: 10000,
          paidBy: C,
          splits: [
            { userId: A, amountPaise: 10000 },
          ],
        },
      ],
    })
  );
});

test("Balance 14 - Rejects participant outside group", () => {
  assert.throws(() =>
    calculateBalances({
      memberIds: [A, B],
      expenses: [
        {
          amountPaise: 10000,
          paidBy: A,
          splits: [
            { userId: C, amountPaise: 10000 },
          ],
        },
      ],
    })
  );
});

test("Balance 15 - Payer need not be a participant", () => {
  const result = calculateGroupSummary({
    memberIds: [A, B],
    expenses: [
      {
        amountPaise: 10000,
        paidBy: A,
        splits: [
          { userId: B, amountPaise: 10000 },
        ],
      },
    ],
  });

  assert.deepEqual(result.settlements, [
    {
      fromUserId: B,
      toUserId: A,
      amountPaise: 10000,
    },
  ]);
});

test("Balance 16 - Self-paid expense creates no debt", () => {
  const result = calculateGroupSummary({
    memberIds: [A],
    expenses: [
      {
        amountPaise: 10000,
        paidBy: A,
        splits: [
          { userId: A, amountPaise: 10000 },
        ],
      },
    ],
  });

  assert.deepEqual(result.settlements, []);
});

test("Balance 17 - Rejects duplicate participants", () => {
  assert.throws(() =>
    calculateBalances({
      memberIds: [A, B],
      expenses: [
        {
          amountPaise: 10000,
          paidBy: A,
          splits: [
            { userId: B, amountPaise: 5000 },
            { userId: B, amountPaise: 5000 },
          ],
        },
      ],
    })
  );
});

test("Balance 18 - Simplification does not mutate inputs", () => {
  const balances = [
    { userId: A, netBalancePaise: -5000 },
    { userId: B, netBalancePaise: 5000 },
  ];

  const original = structuredClone(balances);

  simplifyDebts(balances);

  assert.deepEqual(balances, original);
});

test("Balance 19 - Calculations are deterministic", () => {
  assert.deepEqual(goaSummary(), goaSummary());
});

test("Balance 20 - Handles single paise debt", () => {
  const result = simplifyDebts([
    { userId: A, netBalancePaise: -1 },
    { userId: B, netBalancePaise: 1 },
  ]);

  assert.equal(result[0].amountPaise, 1);
});