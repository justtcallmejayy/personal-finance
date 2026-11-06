export function formatCurrency(
  amount: number,
  currency: string = "USD",
  locale: string = "en-US"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Calculates net spendable balance from accounts and pending exclusions.
 * Internal transfers and excluded transactions are filtered out.
 */
export function calculateNetSpendable(
  liquidBalances: number,
  committedBills: number,
  pendingExclusions: number
): number {
  return liquidBalances - committedBills - pendingExclusions;
}
