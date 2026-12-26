import { BookingType, Prisma } from '@prisma/client';
import { AccessService } from '@/access/access.service';
import type { AuthUser } from '@/access/access.types';
import { CurrencyService } from '@/currency/currency.service';
import { PrismaService } from '@/prisma/prisma.service';
import { FinanceService } from './finance.service';

const d = (value: number) => new Prisma.Decimal(value);

const line = (type: string, sale: number, cost: number, extra = {}) => ({
  type,
  salePrice: d(sale),
  costPrice: d(cost),
  supplierPaid: false,
  hotelId: null,
  driverId: null,
  vehicleId: null,
  hotel: null,
  driver: null,
  vehicle: null,
  ...extra,
});

const booking = (
  type: BookingType,
  agreedPrice: number | null,
  price: number,
  items: ReturnType<typeof line>[],
) => {
  const cost = items.reduce((sum, item) => sum + Number(item.costPrice), 0);
  return {
    id: type,
    type,
    startDate: new Date('2026-12-01T00:00:00Z'),
    currency: 'GEL',
    fxRate: d(1),
    agreedPrice: agreedPrice === null ? null : d(agreedPrice),
    totalPrice: d(price),
    totalCost: d(cost),
    totalCommission: d(0),
    paidAmount: d(0),
    balanceDue: d(price),
    items,
    commissions: [],
  };
};

const report = async (bookings: ReturnType<typeof booking>[]) => {
  const service = new FinanceService(
    {
      booking: { findMany: () => Promise.resolve(bookings) },
    } as unknown as PrismaService,
    {
      // Only bookings: no ledger, no website payments
      can: () => false,
      canAll: () => false,
      scopeWhere: () => ({}),
    } as unknown as AccessService,
    { getRate: () => Promise.resolve(d(1)) } as unknown as CurrencyService,
  );
  return (await service.report({} as AuthUser, {})).data;
};

const hotel = { hotel: { id: 'h1', name: 'Rooms' } };
const vehicle = { vehicle: { id: 'v1', brand: 'Mercedes', model: 'Vito' } };

describe('FinanceService with packages', () => {
  it('earns a one-price package in its own row, not as losses elsewhere', async () => {
    const data = await report([
      booking(BookingType.PACKAGE, 1200, 1200, [
        line('HOTEL', 0, 140, hotel),
        line('VEHICLE', 0, 300, vehicle),
      ]),
      booking(BookingType.HOTEL, null, 500, [line('HOTEL', 500, 400, hotel)]),
    ]);

    const byType = new Map(data.byItemType.map((row) => [row.type, row]));
    expect(byType.get('PACKAGE')).toMatchObject({
      revenue: 1200,
      cost: 440,
      profit: 760,
    });
    expect(byType.get('HOTEL')).toMatchObject({
      revenue: 500,
      cost: 400,
      packageCost: 140,
      profit: 100,
    });
    expect(byType.get('VEHICLE')).toMatchObject({
      revenue: 0,
      cost: 0,
      packageCost: 300,
      profit: 0,
    });
    expect(data.hotels[0]).toMatchObject({ commission: 100, packageCost: 140 });
    expect(data.perVehicle[0]).toMatchObject({ net: 0, packageCost: 300 });

    // The rows still add up to the profit at the top
    const sum = data.byItemType.reduce((total, row) => total + row.profit, 0);
    expect(sum).toBe(data.kpis.bookingProfit);
  });

  it('leaves packages priced line by line as they were', async () => {
    const data = await report([
      booking(BookingType.PACKAGE, null, 1200, [
        line('HOTEL', 1200, 140, hotel),
        line('VEHICLE', 0, 300, vehicle),
      ]),
    ]);
    expect(data.byItemType).toEqual([
      { type: 'HOTEL', revenue: 1200, cost: 140, packageCost: 0, profit: 1060 },
      { type: 'VEHICLE', revenue: 0, cost: 300, packageCost: 0, profit: -300 },
    ]);
  });

  it('gives a hotel typed by hand one row per name', async () => {
    const data = await report([
      booking(BookingType.HOTEL, null, 300, [
        line('HOTEL', 200, 150, { hotelName: 'Kazbegi Cottage' }),
        line('HOTEL', 100, 80, { hotelName: 'kazbegi cottage' }),
        line('HOTEL', 0, 0),
      ]),
    ]);

    expect(data.hotels).toHaveLength(1);
    expect(data.hotels[0]).toMatchObject({
      name: 'Kazbegi Cottage',
      revenue: 300,
      cost: 230,
      commission: 70,
    });
  });
});
