import { Currency, Prisma } from '@prisma/client';

export interface TipRow {
  tipAmount: Prisma.Decimal | null;
  serviceDate: Date | null;
  booking: { startDate: Date; currency: Currency };
}

/** The day a tip belongs to: the line's own, else the booking's first. */
const tipDate = (row: TipRow) => row.serviceDate ?? row.booking.startDate;

/**
 * Tips of one year by month and currency. Currencies are never added up: a
 * tip is cash in the driver's hand, not money we convert.
 */
export function tipsOfYear(rows: TipRow[], year: number) {
  const sums = new Map<
    string,
    { month: number; currency: Currency; amount: Prisma.Decimal }
  >();
  for (const row of rows) {
    const date = tipDate(row);
    if (!row.tipAmount || date.getUTCFullYear() !== year) continue;
    const month = date.getUTCMonth() + 1;
    const { currency } = row.booking;
    const key = `${month}-${currency}`;
    const sum = sums.get(key) ?? {
      month,
      currency,
      amount: new Prisma.Decimal(0),
    };
    sum.amount = sum.amount.add(row.tipAmount);
    sums.set(key, sum);
  }
  return [...sums.values()]
    .map((sum) => ({ ...sum, amount: Number(sum.amount.toFixed(2)) }))
    .sort((a, b) => a.month - b.month || a.currency.localeCompare(b.currency));
}

export const tipYears = (rows: TipRow[]) => [
  ...new Set(rows.map((row) => tipDate(row).getUTCFullYear())),
];
