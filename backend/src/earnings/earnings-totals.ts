import { Prisma } from '@prisma/client';
import { DecimalLike, money } from '@/bookings/booking-totals';

export interface EarningsBooking {
  /** GEL per 1 unit of the booking's currency, saved with it. */
  fxRate: DecimalLike;
  /** Only the commissions of the person whose earnings these are. */
  commissions: { amount: DecimalLike; paid: boolean }[];
}

/** What one booking earns, in the booking's own currency. */
export function bookingEarnings(booking: EarningsBooking) {
  let earned = new Prisma.Decimal(0);
  let paid = new Prisma.Decimal(0);
  for (const commission of booking.commissions) {
    earned = earned.add(commission.amount);
    if (commission.paid) paid = paid.add(commission.amount);
  }
  return { earned, paid, unpaid: earned.sub(paid) };
}

/**
 * Added up like the partner commissions of the finance report (in GEL with
 * the rate each booking was saved with, converted once at the end), so both
 * screens show the same figures.
 */
export function earningsTotals(
  bookings: EarningsBooking[],
  displayRate: DecimalLike,
) {
  let earned = new Prisma.Decimal(0);
  let paid = new Prisma.Decimal(0);
  for (const booking of bookings) {
    const own = bookingEarnings(booking);
    earned = earned.add(own.earned.mul(booking.fxRate));
    paid = paid.add(own.paid.mul(booking.fxRate));
  }
  const toDisplay = (gel: Prisma.Decimal) =>
    Number(money(gel.div(displayRate)));
  return {
    earned: toDisplay(earned),
    paid: toDisplay(paid),
    unpaid: toDisplay(earned.sub(paid)),
  };
}
