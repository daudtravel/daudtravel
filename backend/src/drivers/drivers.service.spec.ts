import { Prisma } from '@prisma/client';
import { AccessService } from '@/access/access.service';
import { FileUploadService } from '@/common/utils/file-upload.util';
import { PrismaService } from '@/prisma/prisma.service';
import { DriversService } from './drivers.service';

// uuid ships only as ESM, which Jest does not load
jest.mock('uuid', () => ({ v4: () => '00000000-0000-4000-8000-000000000000' }));

const driver = {
  id: 'drv_1',
  firstName: 'Test',
  lastName: 'Driver',
  photo: null,
  languages: ['EN'],
  dailyRentPrice: new Prisma.Decimal('150.00'),
  carPhotos: ['/uploads/car.avif'],
  phone: '+995555000000',
  email: null,
  notes: 'internal',
  createdAt: new Date('2026-10-01T00:00:00Z'),
  updatedAt: new Date('2026-10-01T00:00:00Z'),
  reviews: [],
};

describe('DriversService public website data', () => {
  const prisma = {
    driver: {
      findMany: jest.fn().mockResolvedValue([driver]),
      findFirst: jest.fn().mockResolvedValue(driver),
    },
    driverReview: { groupBy: jest.fn().mockResolvedValue([]) },
  };
  const service = new DriversService(
    prisma as unknown as PrismaService,
    {} as AccessService,
    {} as FileUploadService,
  );

  const expectNoBackOfficeData = (row: object) => {
    for (const key of ['dailyRentPrice', 'phone', 'email', 'notes']) {
      expect(row).not.toHaveProperty(key);
    }
  };

  it('leaves the daily price out of the driver list', async () => {
    const { drivers } = await service.findAllPublic();
    expect(drivers).toHaveLength(1);
    expectNoBackOfficeData(drivers[0]);
  });

  it('leaves the daily price out of the driver page', async () => {
    const row = await service.findOnePublic('drv_1');
    expect(row.firstName).toBe('Test');
    expectNoBackOfficeData(row);
  });
});
