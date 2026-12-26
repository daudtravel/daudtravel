import { parseDateOnly } from '@/common/utils/date-only.util';
import { assertBookingDates, assertItemDates } from './booking-dates';

describe('assertBookingDates', () => {
  const start = parseDateOnly('2026-12-26');

  it('accepts an open end, the same day and a later day', () => {
    expect(() => assertBookingDates(start, null)).not.toThrow();
    expect(() => assertBookingDates(start, undefined)).not.toThrow();
    expect(() => assertBookingDates(start, start)).not.toThrow();
    expect(() =>
      assertBookingDates(start, parseDateOnly('2027-01-02')),
    ).not.toThrow();
  });

  it('rejects an end before the start', () => {
    expect(() =>
      assertBookingDates(start, parseDateOnly('2026-12-25')),
    ).toThrow('INVALID_DATE_RANGE');
  });
});

describe('assertItemDates', () => {
  it('rejects a check-out before the check-in on any line', () => {
    expect(() =>
      assertItemDates([
        { checkIn: '2026-12-01', checkOut: '2026-12-03' },
        { checkIn: '2026-12-26', checkOut: '2026-11-28' },
      ]),
    ).toThrow('CHECK_OUT_BEFORE_CHECK_IN');
  });

  it('accepts the same day and a stay across the new year', () => {
    expect(() =>
      assertItemDates([
        { checkIn: '2026-12-26', checkOut: '2026-12-26' },
        { checkIn: '2026-12-30', checkOut: '2027-01-02' },
      ]),
    ).not.toThrow();
  });

  it('ignores lines without both dates', () => {
    expect(() =>
      assertItemDates([
        {},
        { checkIn: '2026-12-26' },
        { checkIn: null, checkOut: '2026-11-28' },
      ]),
    ).not.toThrow();
  });

  it('checks the last day of a service the same way', () => {
    expect(() =>
      assertItemDates([{ serviceDate: '2027-01-08', endDate: '2027-01-01' }]),
    ).toThrow('INVALID_DATE_RANGE');
    expect(() =>
      assertItemDates([
        { serviceDate: '2027-01-01', endDate: '2027-01-08' },
        { serviceDate: '2027-01-01', endDate: '2027-01-01' },
        { serviceDate: '2027-01-01' },
        { endDate: '2027-01-01' },
      ]),
    ).not.toThrow();
  });
});
