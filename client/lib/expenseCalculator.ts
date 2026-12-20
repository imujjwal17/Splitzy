export type SplitType = "equal" | "exact" | "percentage";

export const MAX_AMOUNT_PAISE = 100_000_000;

export function parseMoney(value: string): number | null {
  const text = value.trim();

  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const [whole, fraction = ""] = text.split(".");

  const paise =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, "0"));

  if (
    !Number.isSafeInteger(paise) ||
    paise < 0 ||
    paise > MAX_AMOUNT_PAISE
  ) {
    return null;
  }

  return paise;
}

export function parsePercentage(value: string): number | null {
  const result = parseMoney(value);

  if (result === null || result > 10000) {
    return null;
  }

  return result;
}

export function equalShares(
  total: number,
  count: number
): number[] {
  if (
    !Number.isSafeInteger(total) ||
    total < 0 ||
    total > MAX_AMOUNT_PAISE ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 50
  ) {
    return [];
  }

  const base = Math.floor(total / count);
  const remainder = total % count;

  return Array.from(
    { length: count },
    (_, index) => base + (index < remainder ? 1 : 0)
  );
}

export function percentageShares(
  total: number,
  percentages: number[]
): number[] {
  if (
    !Number.isSafeInteger(total) ||
    total < 0 ||
    total > MAX_AMOUNT_PAISE ||
    percentages.length < 1 ||
    percentages.length > 50 ||
    percentages.some(
      (value) =>
        !Number.isInteger(value) ||
        value < 0 ||
        value > 10000
    ) ||
    percentages.reduce((sum, value) => sum + value, 0) !== 10000
  ) {
    return [];
  }

  const allocations = percentages.map((bps, index) => ({
    index,
    amount: Math.floor((total * bps) / 10000),
    remainder: (total * bps) % 10000,
  }));

  const allocated = allocations.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const remaining = total - allocated;

  const ranked = [...allocations].sort(
    (a, b) =>
      b.remainder - a.remainder ||
      a.index - b.index
  );

  for (let i = 0; i < remaining; i++) {
    ranked[i].amount += 1;
  }

  return allocations.map((item) => item.amount);
}
