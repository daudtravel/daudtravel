import { BookingItemType, BookingType, Prisma } from '@prisma/client';
import { AccessService } from '@/access/access.service';
import type { AuthUser } from '@/access/access.types';
import { parseDateOnly } from '@/common/utils/date-only.util';
import { CurrencyService } from '@/currency/currency.service';
import { PrismaService } from '@/prisma/prisma.service';
import { BookingsService } from './bookings.service';
import { UpdateBookingDto } from './dto/bookings.dto';

const user = {} as AuthUser;

/** Stops the service right where it would start writing. */
const REACHED_WRITE = 'REACHED_WRITE';

const createService = (endDate: Date | null) => {
  const write = jest.fn().mockRejectedValue(new Error(REACHED_WRITE));
  const prisma = {
    booking: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'bkg_1',
        type: BookingType.HOTEL,
        createdById: null,
        currency: 'GEL',
        startDate: parseDateOnly('2026-12-20'),
        endDate,
        paidAmount: new Prisma.Decimal(0),
        tourOrderId: null,
        transferOrderId: null,
      }),
      create: write,
    },
    $transaction: write,
  };
  const access = {
    assertRecordAccess: jest.fn(),
    assertAccess: jest.fn(),
    can: () => true,
    canAll: () => true,
    resolveOwnerId: () => null,
  };
  const currency = {
    getRate: jest.fn().mockResolvedValue(new Prisma.Decimal(1)),
  };
  const service = new BookingsService(
    prisma as unknown as PrismaService,
    access as unknown as AccessService,
    currency as unknown as CurrencyService,
  );
  /** Partial bodies are valid requests, though the DTO type extends create. */
  const update = (dto: Partial<UpdateBookingDto>) =>
    service.update(user, 'bkg_1', dto as UpdateBookingDto);
  return { service, update, write };
};

const badStay = {
  type: BookingItemType.HOTEL,
  title: 'Cottage',
  checkIn: '2026-12-26',
  checkOut: '2026-11-28',
};

describe('BookingsService dates', () => {
  it('update: a new start is checked against the stored end', async () => {
    const { update, write } = createService(parseDateOnly('2026-12-25'));
    await expect(update({ startDate: '2026-12-28' })).rejects.toThrow(
      'INVALID_DATE_RANGE',
    );
    expect(write).not.toHaveBeenCalled();
  });

  it('update: clearing the end lets the start move past it', async () => {
    const { update } = createService(parseDateOnly('2026-12-25'));
    await expect(
      update({ startDate: '2026-12-28', endDate: null }),
    ).rejects.toThrow(REACHED_WRITE);
  });

  it('update: an edit without dates is not blocked by old bad dates', async () => {
    const { update } = createService(parseDateOnly('2026-12-01'));
    await expect(update({ notes: 'late arrival' })).rejects.toThrow(
      REACHED_WRITE,
    );
  });

  it('update: rejects a line with check-out before check-in', async () => {
    const { update, write } = createService(null);
    await expect(update({ items: [badStay] })).rejects.toThrow(
      'CHECK_OUT_BEFORE_CHECK_IN',
    );
    expect(write).not.toHaveBeenCalled();
  });

  it('create: rejects a line with check-out before check-in', async () => {
    const { service, write } = createService(null);
    await expect(
      service.create(user, {
        type: BookingType.HOTEL,
        touristName: 'Test',
        startDate: '2026-12-26',
        items: [badStay],
      }),
    ).rejects.toThrow('CHECK_OUT_BEFORE_CHECK_IN');
    expect(write).not.toHaveBeenCalled();
  });
});
