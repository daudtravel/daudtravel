import { BadRequestException } from '@nestjs/common';
import { parseOptionalDateOnly } from '@/common/utils/date-only.util';

/** A booking may start and end on the same day, but never end before it starts. */
export function assertBookingDates(
  startDate: Date,
  endDate: Date | null | undefined,
) {
  if (endDate && endDate < startDate) {
    throw new BadRequestException('INVALID_DATE_RANGE');
  }
}

/** The same rule for the stay on every line that has both dates. */
export function assertItemDates(
  items: { checkIn?: string | null; checkOut?: string | null }[],
) {
  for (const item of items) {
    const checkIn = parseOptionalDateOnly(item.checkIn, 'checkIn');
    const checkOut = parseOptionalDateOnly(item.checkOut, 'checkOut');
    if (checkIn && checkOut && checkOut < checkIn) {
      throw new BadRequestException('CHECK_OUT_BEFORE_CHECK_IN');
    }
  }
}
