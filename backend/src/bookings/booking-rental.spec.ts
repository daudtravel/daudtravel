import { BookingItemType, BookingType } from '@prisma/client';
import {
  assertRental,
  busyPeriod,
  overlaps,
  rentalData,
  rentalItem,
} from './booking-rental';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const { VEHICLE, INSURANCE } = BookingItemType;

describe('car rentals', () => {
  it('needs exactly one car and an end date', () => {
    const end = day('2027-01-05');
    expect(() => assertRental([VEHICLE, INSURANCE], end)).not.toThrow();
    expect(() => assertRental([INSURANCE], end)).toThrow(
      'RENTAL_NEEDS_ONE_VEHICLE',
    );
    expect(() => assertRental([VEHICLE, VEHICLE], end)).toThrow(
      'RENTAL_NEEDS_ONE_VEHICLE',
    );
    expect(() => assertRental([VEHICLE], null)).toThrow(
      'RENTAL_END_DATE_REQUIRED',
    );
  });

  it('has no driver, and the car is out for the whole booking', () => {
    const car = rentalItem(
      {
        type: VEHICLE,
        title: 'Prado',
        driverId: 'd',
        tipAmount: 5,
        serviceDate: '2020-01-01',
      },
      day('2027-01-01'),
      day('2027-01-05'),
    );
    expect(car).toMatchObject({
      driverId: null,
      tipAmount: null,
      serviceDate: '2027-01-01',
      endDate: '2027-01-05',
    });
    const extra = rentalItem(
      { type: INSURANCE, title: 'x', serviceDate: '2027-01-02' },
      day('2027-01-01'),
      day('2027-01-05'),
    );
    expect(extra.serviceDate).toBe('2027-01-02');
  });

  it('keeps when the deposit was given back', () => {
    const before = day('2027-01-06');
    const kept = rentalData(
      { depositAmount: 200.005, depositReturned: true },
      before,
    );
    expect(kept.depositAmount?.toString()).toBe('200.01');
    expect(kept.depositReturnedAt).toBe(before);
    expect(
      rentalData({ depositAmount: 200, depositReturned: false }, before)
        .depositReturnedAt,
    ).toBeNull();
    // There was nothing to give back
    expect(rentalData({ depositReturned: true }).depositReturned).toBe(false);
  });

  it('refuses a return before the handover', () => {
    expect(() =>
      rentalData({ handoverDate: '2027-01-05', returnDate: '2027-01-04' }),
    ).toThrow('INVALID_DATE_RANGE');
    expect(() =>
      rentalData({ handoverMileage: 1000, returnMileage: 999 }),
    ).toThrow('RETURN_MILEAGE_TOO_LOW');
    expect(rentalData({ handoverMileage: 0, returnMileage: 0 })).toMatchObject({
      handoverMileage: 0,
      returnMileage: 0,
    });
  });
});

describe('when a car is busy', () => {
  const use = (
    serviceDate: string | null,
    endDate: string | null,
    bookingEnd: string | null = '2027-01-10',
  ) =>
    busyPeriod({
      type: BookingType.TOUR,
      startDate: day('2027-01-01'),
      endDate: bookingEnd ? day(bookingEnd) : null,
      item: {
        serviceDate: serviceDate ? day(serviceDate) : null,
        endDate: endDate ? day(endDate) : null,
      },
    });

  it("uses the line's dates, then the booking's", () => {
    expect(use('2027-01-03', '2027-01-05')).toEqual({
      from: day('2027-01-03'),
      to: day('2027-01-05'),
    });
    expect(use('2027-01-03', null).to).toEqual(day('2027-01-03'));
    expect(use(null, null)).toEqual({
      from: day('2027-01-01'),
      to: day('2027-01-10'),
    });
    expect(use(null, null, null).to).toEqual(day('2027-01-01'));
  });

  it('overlaps when even one day is shared', () => {
    const a = { from: day('2027-01-03'), to: day('2027-01-05') };
    const other = (from: string, to: string) => ({
      from: day(from),
      to: day(to),
    });
    expect(overlaps(a, other('2027-01-05', '2027-01-08'))).toBe(true);
    expect(overlaps(a, other('2027-01-01', '2027-01-03'))).toBe(true);
    expect(overlaps(a, other('2027-01-04', '2027-01-04'))).toBe(true);
    expect(overlaps(a, other('2027-01-06', '2027-01-08'))).toBe(false);
    expect(overlaps(a, other('2026-12-01', '2027-01-02'))).toBe(false);
  });
});
