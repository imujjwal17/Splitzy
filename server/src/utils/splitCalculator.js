export const MAX_AMOUNT_PAISE = 100_000_000;

export class SplitValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "SplitValidationError";
  }
}

export function rupeesToPaise(amount) {
  const value = String(amount).trim();

  if (!/^\d{1,7}(\.\d{1,2})?$/.test(value)) {
    throw new SplitValidationError(
      "Enter a valid amount with up to two decimal places"
    );
  }

  const [rupees, decimals = ""] = value.split(".");

  const paise =
    Number(rupees) * 100 +
    Number(decimals.padEnd(2, "0"));

  validateAmount(paise);

  return paise;
}

function validateAmount(amountPaise) {
  if (
    !Number.isSafeInteger(amountPaise) ||
    amountPaise < 1 ||
    amountPaise > MAX_AMOUNT_PAISE
  ) {
    throw new SplitValidationError(
      "Expense amount must be between 0.01 and 1000000 rupees"
    );
  }
}

function validateParticipants(participants) {
  if (
    !Array.isArray(participants) ||
    participants.length < 1 ||
    participants.length > 50
  ) {
    throw new SplitValidationError(
      "Select between 1 and 50 participants"
    );
  }

  const ids = participants.map((participant) => {
    if (
      !participant ||
      typeof participant.userId !== "string" ||
      !/^[a-f0-9]{24}$/i.test(participant.userId)
    ) {
      throw new SplitValidationError(
        "Invalid participant ID"
      );
    }

    return participant.userId.toLowerCase();
  });

  if (new Set(ids).size !== ids.length) {
    throw new SplitValidationError(
      "Duplicate participants are not allowed"
    );
  }

  return participants.map((participant, index) => ({
    ...participant,
    userId: ids[index],
  }));
}

function calculateEqualSplit(amountPaise, participants) {
  const baseShare = Math.floor(
    amountPaise / participants.length
  );

  const remainder =
    amountPaise % participants.length;

  return participants.map((participant, index) => ({
    userId: participant.userId,
    amountPaise: baseShare + (index < remainder ? 1 : 0),
  }));
}

function calculateExactSplit(amountPaise, participants) {
  const splits = participants.map((participant) => {
    if (
      !Number.isSafeInteger(participant.amountPaise) ||
      participant.amountPaise < 0 ||
      participant.amountPaise > amountPaise
    ) {
      throw new SplitValidationError(
        "Each exact share must be a valid integer amount"
      );
    }

    return {
      userId: participant.userId,
      amountPaise: participant.amountPaise,
    };
  });

  const total = splits.reduce(
    (sum, split) => sum + split.amountPaise,
    0
  );

  if (total !== amountPaise) {
    throw new SplitValidationError(
      "Exact shares must equal the total expense"
    );
  }

  return splits;
}

function calculatePercentageSplit(
  amountPaise,
  participants
) {
  const totalPercentage = participants.reduce(
    (sum, participant) => {
      if (
        !Number.isSafeInteger(participant.percentageBps) ||
        participant.percentageBps < 0 ||
        participant.percentageBps > 10000
      ) {
        throw new SplitValidationError(
          "Invalid percentage"
        );
      }

      return sum + participant.percentageBps;
    },
    0
  );

  if (totalPercentage !== 10000) {
    throw new SplitValidationError(
      "Percentages must add up to 100%"
    );
  }

  const calculated = participants.map(
    (participant, index) => {
      const weightedAmount =
        amountPaise * participant.percentageBps;

      return {
        userId: participant.userId,
        percentageBps: participant.percentageBps,
        amountPaise: Math.floor(weightedAmount / 10000),
        remainder: weightedAmount % 10000,
        index,
      };
    }
  );

  const allocated = calculated.reduce(
    (sum, split) => sum + split.amountPaise,
    0
  );

  const remaining = amountPaise - allocated;

  const ranked = [...calculated].sort(
    (a, b) =>
      b.remainder - a.remainder ||
      a.index - b.index
  );

  for (let i = 0; i < remaining; i++) {
    ranked[i].amountPaise += 1;
  }

  return calculated.map(
    ({ userId, amountPaise, percentageBps }) => ({
      userId,
      amountPaise,
      percentageBps,
    })
  );
}

export function calculateSplits({
  amountPaise,
  splitType,
  participants,
}) {
  validateAmount(amountPaise);

  const validatedParticipants =
    validateParticipants(participants);

  let splits;

  switch (splitType) {
    case "equal":
      splits = calculateEqualSplit(
        amountPaise,
        validatedParticipants
      );
      break;

    case "exact":
      splits = calculateExactSplit(
        amountPaise,
        validatedParticipants
      );
      break;

    case "percentage":
      splits = calculatePercentageSplit(
        amountPaise,
        validatedParticipants
      );
      break;

    default:
      throw new SplitValidationError(
        "Invalid split method"
      );
  }

  const total = splits.reduce(
    (sum, split) => sum + split.amountPaise,
    0
  );

  if (total !== amountPaise) {
    throw new SplitValidationError(
      "Calculated shares do not match the expense total"
    );
  }

  return splits;
}