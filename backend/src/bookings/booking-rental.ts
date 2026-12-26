import { BadRequestException } from '@nestjs/common';
import { BookingItemType, BookingType, Prisma } from '@prisma/client';
import {
  formatDateOnly,
  parseOptionalDateOnly,
} from '@/common/utils/date-only.util';
import { money } from './booking-totals';
import type { BookingItemDto, BookingRentalDto } from './dto/bookings.dto';

/** A rental is one car for one period; two cars are two rentals. */
export function assertRental(
  itemTypes: BookingItemType[],
  endDate: Date | null | undefined,
) {
  const cars = itemTypes.filter((type) => type === BookingItemType.VEHICLE);
  if (cars.length !== 1) {
    throw new BadRequestException('RENTAL_NEEDS_ONE_VEHICLE');
  }
  if (!endDate) throw new BadRequestException('RENTAL_END_DATE_REQUIRED');
}

/** The car goes without a driver, for exactly the period of the booking. */
export function rentalItem<T extends BookingItemDto>(
  item: T,
  startDate: Date,
  endDate: Date | null,
): T {
  return {
    ...item,
    driverId: null,
    tipAmount: null,
    ...(item.type === BookingItemType.VEHICLE && {
      serviceDate: formatDateOnly(startDate),
      endDate: formatDateOnly(endDate),
    }),
  };
}

/** What is stored for a rental. A field that was not sent is empty. */
export function rentalData(
  dto: BookingRentalDto,
  previousReturnedAt: Date | null = null,
) {
  const handoverDate = parseOptionalDateOnly(dto.handoverDate, 'handoverDate');
  const returnDate = parseOptionalDateOnly(dto.returnDate, 'returnDate');
  if (handoverDate && returnDate && returnDate < handoverDate) {
    throw new BadRequestException('INVALID_DATE_RANGE');
  }
  const handoverMileage = dto.handoverMileage ?? null;
  const returnMileage = dto.returnMileage ?? null;
  if (
    handoverMileage !== null &&
    returnMileage !== null &&
    returnMileage < handoverMileage
  ) {
    throw new BadRequestException('RETURN_MILEAGE_TOO_LOW');
  }
  // Nothing to give back without a deposit
  const depositAmount = dto.depositAmount ? money(dto.depositAmount) : null;
  const depositReturned = !!depositAmount && !!dto.depositReturned;

  return {
    ownerName: dto.ownerName ?? null,
    ownerPhone: dto.ownerPhone ?? null,
    depositAmount,
    depositReturned,
    depositReturnedAt: depositReturned
      ? (previousReturnedAt ?? new Date())
      : null,
    handoverDate,
    handoverTime: dto.handoverTime ?? null,
    handoverPlace: dto.handoverPlace ?? null,
    handoverMileage,
    handoverFuel: dto.handoverFuel ?? null,
    handoverNotes: dto.handoverNotes ?? null,
    returnDate,
    returnTime: dto.returnTime ?? null,
    returnPlace: dto.returnPlace ?? null,
    returnMileage,
    returnFuel: dto.returnFuel ?? null,
    returnNotes: dto.returnNotes ?? null,
  };
}

export interface VehicleUse {
  type: BookingType;
  startDate: Date;
  endDate: Date | null;
  item: { serviceDate: Date | null; endDate: Date | null };
}

/** First and last day a line keeps its car busy. */
export function busyPeriod(use: VehicleUse): { from: Date; to: Date } {
  const { serviceDate, endDate } = use.item;
  // Without a date of its own a line is assumed to take the whole booking
  if (!serviceDate) {
    const to = endDate ?? use.endDate ?? use.startDate;
    return { from: use.startDate, to: to < use.startDate ? use.startDate : to };
  }
  return {
    from: serviceDate,
    to: endDate && endDate > serviceDate ? endDate : serviceDate,
  };
}

/**
 * Both ends count: a car that comes back on the day another client takes it
 * is worth a look too, which is why this only ever warns.
 */
export function overlaps(
  a: { from: Date; to: Date },
  b: { from: Date; to: Date },
): boolean {
  return a.from <= b.to && b.from <= a.to;
}

export const RENTAL_SELECT = {
  ownerName: true,
  ownerPhone: true,
  depositAmount: true,
  depositReturned: true,
  depositReturnedAt: true,
  handoverDate: true,
  handoverTime: true,
  handoverPlace: true,
  handoverMileage: true,
  handoverFuel: true,
  handoverNotes: true,
  returnDate: true,
  returnTime: true,
  returnPlace: true,
  returnMileage: true,
  returnFuel: true,
  returnNotes: true,
} satisfies Prisma.BookingRentalSelect;

export function formatRental(
  row: Prisma.BookingRentalGetPayload<{ select: typeof RENTAL_SELECT }> | null,
) {
  return (
    row && {
      ...row,
      depositAmount:
        row.depositAmount !== null ? Number(row.depositAmount) : null,
      handoverDate: formatDateOnly(row.handoverDate),
      returnDate: formatDateOnly(row.returnDate),
    }
  );
}
