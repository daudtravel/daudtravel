import { Injectable } from '@nestjs/common';
import { BookingStatus, Currency, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AccessService } from '@/access/access.service';
import { CurrencyService } from '@/currency/currency.service';
import type { AuthUser } from '@/access/access.types';
import { MODULE_BY_TYPE } from '@/bookings/bookings.service';
import { money } from '@/bookings/booking-totals';
import {
  formatDateOnly,
  parseDateRange,
  todayDateOnly,
} from '@/common/utils/date-only.util';
import { MyEarningsQueryDto } from './dto/earnings.dto';
import { bookingEarnings, earningsTotals } from './earnings-totals';

/**
 * What the signed-in person brought in and earns. Everyone sees only their
 * own figures, whatever their permissions, so nothing about the price, the
 * cost or anyone else's commission may be returned here.
 */
@Injectable()
export class EarningsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly currency: CurrencyService,
  ) {}

  async mine(user: AuthUser, query: MyEarningsQueryDto) {
    const range = parseDateRange(query.dateFrom, query.dateTo);
    const display = query.displayCurrency ?? Currency.GEL;
    const [displayRate, partner] = await Promise.all([
      this.currency.getRate(display, todayDateOnly()),
      this.prisma.partner.findUnique({
        where: { userId: user.userId },
        select: { id: true, name: true },
      }),
    ]);

    // An empty list matches nothing: no partner record, no commissions
    const mine: Prisma.BookingCommissionWhereInput = {
      partnerId: { in: partner ? [partner.id] : [] },
    };
    // Cancelled bookings earn nothing, as in the finance report
    const active = { status: { not: BookingStatus.CANCELLED } };

    const [rows, unpaidEver] = await Promise.all([
      this.prisma.booking.findMany({
        where: {
          ...active,
          ...(range && { startDate: range }),
          OR: [{ createdById: user.userId }, { commissions: { some: mine } }],
        },
        orderBy: [{ startDate: 'desc' }, { id: 'asc' }],
        select: {
          id: true,
          number: true,
          type: true,
          status: true,
          touristName: true,
          startDate: true,
          endDate: true,
          currency: true,
          fxRate: true,
          createdById: true,
          commissions: {
            where: mine,
            select: { amount: true, paid: true },
          },
        },
        take: 20000,
      }),
      this.prisma.booking.findMany({
        where: { ...active, commissions: { some: { ...mine, paid: false } } },
        select: {
          fxRate: true,
          commissions: {
            where: { ...mine, paid: false },
            select: { amount: true, paid: true },
          },
        },
        take: 20000,
      }),
    ]);

    return {
      data: {
        partner,
        displayCurrency: display,
        count: rows.length,
        ...earningsTotals(rows, displayRate),
        /** Still to be paid for every month, not only the chosen one. */
        unpaidTotal: earningsTotals(unpaidEver, displayRate).unpaid,
        bookings: rows.map((row) => {
          const own = bookingEarnings(row);
          return {
            id: row.id,
            number: row.number,
            type: row.type,
            status: row.status,
            touristName: row.touristName,
            startDate: formatDateOnly(row.startDate),
            endDate: formatDateOnly(row.endDate),
            currency: row.currency,
            enteredByMe: row.createdById === user.userId,
            canOpen: this.access.canAccessRecord(
              user,
              MODULE_BY_TYPE[row.type],
              'view',
              row.createdById,
            ),
            earned: Number(money(own.earned)),
            paid: Number(money(own.paid)),
            unpaid: Number(money(own.unpaid)),
          };
        }),
      },
    };
  }
}
