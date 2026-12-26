import { bookingEarnings, earningsTotals } from './earnings-totals';

const usd = {
  fxRate: '2.7',
  commissions: [
    { amount: '100.10', paid: true },
    { amount: '20.20', paid: false },
  ],
};
const gel = { fxRate: 1, commissions: [{ amount: 50, paid: false }] };
/** Entered by the person, but nobody earns on it. */
const none = { fxRate: 2.7, commissions: [] };

describe('earnings', () => {
  it("keeps one booking's earnings in its own currency", () => {
    const own = bookingEarnings(usd);
    expect(own.earned.toString()).toBe('120.3');
    expect(own.paid.toString()).toBe('100.1');
    expect(own.unpaid.toString()).toBe('20.2');
  });

  it('adds up in GEL with the rate each booking was saved with', () => {
    expect(earningsTotals([usd, gel, none], 1)).toEqual({
      earned: 374.81,
      paid: 270.27,
      unpaid: 104.54,
    });
  });

  it('converts once, at the end', () => {
    expect(earningsTotals([usd, gel], '2.8')).toEqual({
      earned: 133.86,
      paid: 96.53,
      unpaid: 37.34,
    });
  });

  it('is zero without any commission', () => {
    expect(earningsTotals([none], 1)).toEqual({
      earned: 0,
      paid: 0,
      unpaid: 0,
    });
    expect(earningsTotals([], 1)).toEqual({ earned: 0, paid: 0, unpaid: 0 });
  });
});
