const currencyFormatter = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }
);

export function formatMoney(amountPaise: number): string {
  return currencyFormatter.format(amountPaise / 100);
}

export function formatSignedMoney(
  amountPaise: number
): string {
  if (amountPaise > 0) {
    return `+${formatMoney(amountPaise)}`;
  }

  if (amountPaise < 0) {
    return `−${formatMoney(Math.abs(amountPaise))}`;
  }

  return formatMoney(0);
}