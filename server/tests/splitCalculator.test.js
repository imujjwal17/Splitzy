import test from "node:test";
import assert from "node:assert/strict";

import {
  rupeesToPaise,
  calculateSplits,
  SplitValidationError,
  MAX_AMOUNT_PAISE,
} from "../src/utils/splitCalculator.js";

const A = "000000000000000000000001";
const B = "000000000000000000000002";
const C = "000000000000000000000003";

const participants = [
  { userId: A },
  { userId: B },
  { userId: C },
];

function equalSplit(amountPaise, people = participants) {
  return calculateSplits({
    amountPaise,
    splitType: "equal",
    participants: people,
  });
}

function amounts(splits) {
  return splits.map((split) => split.amountPaise);
}

function total(splits) {
  return splits.reduce(
    (sum, split) => sum + split.amountPaise,
    0
  );
}

// ========================================
// CURRENCY CONVERSION
// ========================================

test("01 - Converts whole rupees to paise", () => {
  assert.equal(rupeesToPaise("1500"), 150000);
});

test("02 - Converts decimal rupees correctly", () => {
  assert.equal(rupeesToPaise("499.99"), 49999);
});

test("03 - Handles one decimal place", () => {
  assert.equal(rupeesToPaise("10.5"), 1050);
});

test("04 - Supports minimum expense", () => {
  assert.equal(rupeesToPaise("0.01"), 1);
});

test("05 - Supports maximum expense", () => {
  assert.equal(
    rupeesToPaise("1000000"),
    MAX_AMOUNT_PAISE
  );
});

test("06 - Rejects zero amount", () => {
  assert.throws(
    () => rupeesToPaise("0"),
    SplitValidationError
  );
});

test("07 - Rejects negative amount", () => {
  assert.throws(
    () => rupeesToPaise("-100"),
    SplitValidationError
  );
});

test("08 - Rejects excessive decimal places", () => {
  assert.throws(
    () => rupeesToPaise("10.999"),
    SplitValidationError
  );
});

test("09 - Rejects invalid amount text", () => {
  for (const value of ["abc", "", "NaN", "Infinity", "1e3"]) {
    assert.throws(
      () => rupeesToPaise(value),
      SplitValidationError
    );
  }
});

test("10 - Rejects amount above maximum", () => {
  assert.throws(
    () => rupeesToPaise("1000000.01"),
    SplitValidationError
  );
});

// ========================================
// EQUAL SPLITTING
// ========================================

test("11 - Splits 1500 rupees equally between three", () => {
  const splits = equalSplit(150000);

  assert.deepEqual(
    amounts(splits),
    [50000, 50000, 50000]
  );
});

test("12 - Distributes one remaining paise", () => {
  const splits = equalSplit(10000);

  assert.deepEqual(
    amounts(splits),
    [3334, 3333, 3333]
  );

  assert.equal(total(splits), 10000);
});

test("13 - Distributes two remaining paise", () => {
  const splits = equalSplit(10001);

  assert.deepEqual(
    amounts(splits),
    [3334, 3334, 3333]
  );
});

test("14 - Supports a single participant", () => {
  const splits = equalSplit(50000, [
    { userId: A },
  ]);

  assert.deepEqual(amounts(splits), [50000]);
});

test("15 - Handles one paise shared by three", () => {
  const splits = equalSplit(1);

  assert.deepEqual(amounts(splits), [1, 0, 0]);
  assert.equal(total(splits), 1);
});

test("16 - Supports fifty participants", () => {
  const people = Array.from(
    { length: 50 },
    (_, index) => ({
      userId: (index + 1)
        .toString(16)
        .padStart(24, "0"),
    })
  );

  const splits = equalSplit(100003, people);

  assert.equal(splits.length, 50);
  assert.equal(total(splits), 100003);
});

// ========================================
// EXACT SPLITTING
// ========================================

test("17 - Calculates valid exact shares", () => {
  const splits = calculateSplits({
    amountPaise: 150000,
    splitType: "exact",
    participants: [
      { userId: A, amountPaise: 70000 },
      { userId: B, amountPaise: 50000 },
      { userId: C, amountPaise: 30000 },
    ],
  });

  assert.deepEqual(
    amounts(splits),
    [70000, 50000, 30000]
  );
});

test("18 - Rejects exact shares below total", () => {
  assert.throws(
    () =>
      calculateSplits({
        amountPaise: 10000,
        splitType: "exact",
        participants: [
          { userId: A, amountPaise: 4000 },
          { userId: B, amountPaise: 4000 },
        ],
      }),
    SplitValidationError
  );
});

test("19 - Rejects exact shares above total", () => {
  assert.throws(
    () =>
      calculateSplits({
        amountPaise: 10000,
        splitType: "exact",
        participants: [
          { userId: A, amountPaise: 6000 },
          { userId: B, amountPaise: 6000 },
        ],
      }),
    SplitValidationError
  );
});

test("20 - Rejects negative exact shares", () => {
  assert.throws(
    () =>
      calculateSplits({
        amountPaise: 10000,
        splitType: "exact",
        participants: [
          { userId: A, amountPaise: -100 },
          { userId: B, amountPaise: 10100 },
        ],
      }),
    SplitValidationError
  );
});

test("21 - Rejects fractional paise", () => {
  assert.throws(
    () =>
      calculateSplits({
        amountPaise: 10000,
        splitType: "exact",
        participants: [
          { userId: A, amountPaise: 5000.5 },
          { userId: B, amountPaise: 4999.5 },
        ],
      }),
    SplitValidationError
  );
});

test("22 - Supports a zero-value exact share", () => {
  const splits = calculateSplits({
    amountPaise: 10000,
    splitType: "exact",
    participants: [
      { userId: A, amountPaise: 10000 },
      { userId: B, amountPaise: 0 },
    ],
  });

  assert.deepEqual(amounts(splits), [10000, 0]);
});

// ========================================
// PERCENTAGE SPLITTING
// ========================================

test("23 - Calculates 60/40 percentage split", () => {
  const splits = calculateSplits({
    amountPaise: 150000,
    splitType: "percentage",
    participants: [
      { userId: A, percentageBps: 6000 },
      { userId: B, percentageBps: 4000 },
    ],
  });

  assert.deepEqual(amounts(splits), [90000, 60000]);
});

test("24 - Supports decimal percentages", () => {
  const splits = calculateSplits({
    amountPaise: 10000,
    splitType: "percentage",
    participants: [
      { userId: A, percentageBps: 3333 },
      { userId: B, percentageBps: 3333 },
      { userId: C, percentageBps: 3334 },
    ],
  });

  assert.deepEqual(
    amounts(splits),
    [3333, 3333, 3334]
  );
});

test("25 - Allocates percentage rounding remainder", () => {
  const splits = calculateSplits({
    amountPaise: 10001,
    splitType: "percentage",
    participants: [
      { userId: A, percentageBps: 5000 },
      { userId: B, percentageBps: 5000 },
    ],
  });

  assert.deepEqual(amounts(splits), [5001, 5000]);
  assert.equal(total(splits), 10001);
});

test("26 - Rejects percentages below 100 percent", () => {
  assert.throws(
    () =>
      calculateSplits({
        amountPaise: 10000,
        splitType: "percentage",
        participants: [
          { userId: A, percentageBps: 4000 },
          { userId: B, percentageBps: 4000 },
        ],
      }),
    SplitValidationError
  );
});

test("27 - Rejects percentages above 100 percent", () => {
  assert.throws(
    () =>
      calculateSplits({
        amountPaise: 10000,
        splitType: "percentage",
        participants: [
          { userId: A, percentageBps: 6000 },
          { userId: B, percentageBps: 6000 },
        ],
      }),
    SplitValidationError
  );
});

test("28 - Rejects negative percentages", () => {
  assert.throws(
    () =>
      calculateSplits({
        amountPaise: 10000,
        splitType: "percentage",
        participants: [
          { userId: A, percentageBps: -1000 },
          { userId: B, percentageBps: 11000 },
        ],
      }),
    SplitValidationError
  );
});

test("29 - Supports zero and full percentage shares", () => {
  const splits = calculateSplits({
    amountPaise: 10000,
    splitType: "percentage",
    participants: [
      { userId: A, percentageBps: 10000 },
      { userId: B, percentageBps: 0 },
    ],
  });

  assert.deepEqual(amounts(splits), [10000, 0]);
});

test("30 - Largest remainder receives extra paise", () => {
  const splits = calculateSplits({
    amountPaise: 1,
    splitType: "percentage",
    participants: [
      { userId: A, percentageBps: 1000 },
      { userId: B, percentageBps: 9000 },
    ],
  });

  assert.deepEqual(amounts(splits), [0, 1]);
});

// ========================================
// INPUT VALIDATION
// ========================================

test("31 - Rejects duplicate participants", () => {
  assert.throws(
    () =>
      equalSplit(10000, [
        { userId: A },
        { userId: A },
      ]),
    SplitValidationError
  );
});

test("32 - Rejects empty participants", () => {
  assert.throws(
    () => equalSplit(10000, []),
    SplitValidationError
  );
});

test("33 - Rejects invalid user IDs", () => {
  assert.throws(
    () =>
      equalSplit(10000, [
        { userId: "invalid-id" },
      ]),
    SplitValidationError
  );
});

test("34 - Rejects unsupported split method", () => {
  assert.throws(
    () =>
      calculateSplits({
        amountPaise: 10000,
        splitType: "unknown",
        participants,
      }),
    SplitValidationError
  );
});

test("35 - Rejects invalid integer amounts", () => {
  for (const value of [
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    "10000",
    MAX_AMOUNT_PAISE + 1,
  ]) {
    assert.throws(
      () => equalSplit(value),
      SplitValidationError
    );
  }
});

test("36 - Rejects more than fifty participants", () => {
  const people = Array.from(
    { length: 51 },
    (_, index) => ({
      userId: (index + 1)
        .toString(16)
        .padStart(24, "0"),
    })
  );

  assert.throws(
    () => equalSplit(10000, people),
    SplitValidationError
  );
});

test("37 - Rejects case-insensitive duplicate IDs", () => {
  const id = "abcdefabcdefabcdefabcdef";

  assert.throws(
    () =>
      equalSplit(10000, [
        { userId: id },
        { userId: id.toUpperCase() },
      ]),
    SplitValidationError
  );
});

// ========================================
// FINANCIAL INVARIANTS
// ========================================

test("38 - Equal splits always preserve total amount", () => {
  for (let count = 1; count <= 50; count++) {
    const people = Array.from(
      { length: count },
      (_, index) => ({
        userId: (index + 1)
          .toString(16)
          .padStart(24, "0"),
      })
    );

    for (const amount of [
      1, 7, 99, 100, 101, 999,
      10000, 1234567, MAX_AMOUNT_PAISE,
    ]) {
      const splits = equalSplit(amount, people);

      assert.equal(total(splits), amount);

      assert.ok(
        splits.every(
          (split) =>
            Number.isSafeInteger(split.amountPaise) &&
            split.amountPaise >= 0
        )
      );

      const values = amounts(splits);

      assert.ok(
        Math.max(...values) - Math.min(...values) <= 1
      );
    }
  }
});

test("39 - Percentage splits always preserve total", () => {
  for (let percentage = 0; percentage <= 10000; percentage += 137) {
    for (const amount of [
      1, 99, 101, 10001, MAX_AMOUNT_PAISE,
    ]) {
      const splits = calculateSplits({
        amountPaise: amount,
        splitType: "percentage",
        participants: [
          { userId: A, percentageBps: percentage },
          { userId: B, percentageBps: 10000 - percentage },
        ],
      });

      assert.equal(total(splits), amount);

      assert.ok(
        splits.every(
          (split) =>
            Number.isSafeInteger(split.amountPaise) &&
            split.amountPaise >= 0
        )
      );
    }
  }
});

test("40 - Repeated calculations are deterministic", () => {
  const first = equalSplit(10001);
  const second = equalSplit(10001);

  assert.deepEqual(first, second);
});