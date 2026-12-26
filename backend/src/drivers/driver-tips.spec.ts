import { Currency, Prisma } from '@prisma/client';
import { tipsOfYear, tipYears } from './driver-tips';

const tip = (
  amount: number,
  start: string,
  currency: Currency = Currency.USD,
  serviceDate: string | null = null,
) => ({
  tipAmount: new Prisma.Decimal(amount),
  serviceDate: serviceDate ? new Date(serviceDate) : null,
  booking: { startDate: new Date(start), currency },
});

describe('driver tips', () => {
  const rows = [
    tip(20.1, '2026-12-01'),
    tip(10.2, '2026-12-20'),
    tip(50, '2026-12-20', Currency.GEL),
    // Booked in December, driven in January
    tip(5, '2026-12-30', Currency.USD, '2027-01-02'),
  ];

  it('adds tips up by month and currency, never across currencies', () => {
    expect(tipsOfYear(rows, 2026)).toEqual([
      { month: 12, currency: 'GEL', amount: 50 },
      { month: 12, currency: 'USD', amount: 30.3 },
    ]);
  });

  it("uses the line's own date before the booking's", () => {
    expect(tipsOfYear(rows, 2027)).toEqual([
      { month: 1, currency: 'USD', amount: 5 },
    ]);
    expect(tipYears(rows)).toEqual([2026, 2027]);
  });
});
