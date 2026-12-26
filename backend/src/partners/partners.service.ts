import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PermissionModule, Prisma } from '@prisma/client';
import { assertNotInUse } from '@/common/utils/in-use.util';
import { PrismaService } from '@/prisma/prisma.service';
import { AccessService } from '@/access/access.service';
import type { AuthUser } from '@/access/access.types';
import {
  buildMeta,
  resolvePagination,
  resolveSort,
} from '@/common/utils/pagination.util';
import {
  CreatePartnerDto,
  ListPartnersQueryDto,
  PARTNER_SORT_FIELDS,
  UpdatePartnerDto,
} from './dto/partners.dto';

const MODULE = PermissionModule.PARTNERS;

const PARTNER_SELECT = {
  id: true,
  name: true,
  type: true,
  phone: true,
  email: true,
  commissionRate: true,
  notes: true,
  isActive: true,
  userId: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  user: { select: { id: true, firstName: true, lastName: true } },
  createdBy: { select: { id: true, firstName: true, lastName: true } },
} satisfies Prisma.PartnerSelect;

type PartnerRow = Prisma.PartnerGetPayload<{ select: typeof PARTNER_SELECT }>;

@Injectable()
export class PartnersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  private format(row: PartnerRow) {
    return { ...row, commissionRate: Number(row.commissionRate) };
  }

  /**
   * Whoever is linked sees every booking with a commission to this partner, so
   * only users with access to all partners may link, one partner per person.
   */
  private async resolveUserLink(
    user: AuthUser,
    action: 'create' | 'edit',
    userId: string | null | undefined,
    partnerId?: string,
  ): Promise<string | null | undefined> {
    if (userId === undefined || !this.access.canAll(user, MODULE, action)) {
      return undefined;
    }
    if (userId === null) return null;
    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { partner: { select: { id: true } } },
    });
    if (!target) throw new BadRequestException('USER_NOT_FOUND');
    if (target.partner && target.partner.id !== partnerId) {
      throw new ConflictException('USER_ALREADY_LINKED');
    }
    return userId;
  }

  async findAll(user: AuthUser, query: ListPartnersQueryDto) {
    // An "all records" user can narrow the list down to one owner
    const scope =
      this.access.scopeWhereForOwner(user, MODULE, 'view', query.createdById) ??
      {};
    const { page, limit, skip } = resolvePagination(query.page, query.limit);
    const { field, order } = resolveSort(
      query.sortBy,
      query.sortOrder,
      PARTNER_SORT_FIELDS,
      'name',
      'asc',
    );

    const where: Prisma.PartnerWhereInput = {
      ...scope,
      ...(query.type && { type: query.type }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
      ...((query.minRate !== undefined || query.maxRate !== undefined) && {
        commissionRate: {
          ...(query.minRate !== undefined && { gte: query.minRate }),
          ...(query.maxRate !== undefined && { lte: query.maxRate }),
        },
      }),
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { phone: { contains: query.search, mode: 'insensitive' } },
          { email: { contains: query.search, mode: 'insensitive' } },
          { notes: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [rows, total] = await Promise.all([
      this.prisma.partner.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ [field]: order }, { id: 'asc' }],
        select: PARTNER_SELECT,
      }),
      this.prisma.partner.count({ where }),
    ]);

    return {
      data: rows.map((row) => this.format(row)),
      meta: buildMeta(total, page, limit),
    };
  }

  /** Minimal list for pickers (bookings, drivers…), within the user's scope. */
  async options(user: AuthUser) {
    const scope = this.access.scopeWhere(user, MODULE, 'view');
    const rows = await this.prisma.partner.findMany({
      where: { isActive: true, ...(scope ?? {}) },
      orderBy: { name: 'asc' },
      take: 500,
      select: { id: true, name: true, commissionRate: true, type: true },
    });
    return {
      data: rows.map((row) => ({
        ...row,
        commissionRate: Number(row.commissionRate),
      })),
    };
  }

  async findOne(user: AuthUser, id: string) {
    const row = await this.prisma.partner.findUnique({
      where: { id },
      select: PARTNER_SELECT,
    });
    if (!row) throw new NotFoundException('NOT_FOUND');
    this.access.assertRecordAccess(user, MODULE, 'view', row.createdById);
    return this.format(row);
  }

  async create(user: AuthUser, dto: CreatePartnerDto) {
    const userId = await this.resolveUserLink(user, 'create', dto.userId);
    const row = await this.prisma.partner.create({
      data: {
        name: dto.name,
        type: dto.type ?? 'AGENT',
        phone: dto.phone ?? null,
        email: dto.email ?? null,
        commissionRate: new Prisma.Decimal(dto.commissionRate ?? 0),
        notes: dto.notes ?? null,
        isActive: dto.isActive ?? true,
        userId: userId ?? null,
        createdById: this.access.resolveOwnerId(
          user,
          MODULE,
          'create',
          dto.createdById,
        ),
      },
      select: PARTNER_SELECT,
    });
    return this.format(row);
  }

  async update(user: AuthUser, id: string, dto: UpdatePartnerDto) {
    const existing = await this.prisma.partner.findUnique({
      where: { id },
      select: { id: true, createdById: true },
    });
    if (!existing) throw new NotFoundException('NOT_FOUND');
    this.access.assertRecordAccess(user, MODULE, 'edit', existing.createdById);
    const userId = await this.resolveUserLink(user, 'edit', dto.userId, id);

    const row = await this.prisma.partner.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.type !== undefined && { type: dto.type }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.commissionRate !== undefined && {
          commissionRate: new Prisma.Decimal(dto.commissionRate),
        }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(userId !== undefined && { userId }),
        ...(dto.createdById !== undefined &&
          this.access.canAll(user, MODULE, 'edit') && {
            createdById: dto.createdById,
          }),
      },
      select: PARTNER_SELECT,
    });
    return this.format(row);
  }

  async remove(user: AuthUser, id: string) {
    const existing = await this.prisma.partner.findUnique({
      where: { id },
      select: { id: true, createdById: true },
    });
    if (!existing) throw new NotFoundException('NOT_FOUND');
    this.access.assertRecordAccess(
      user,
      MODULE,
      'delete',
      existing.createdById,
    );
    const [bookings, commissions, drivers, transactions] = await Promise.all([
      this.prisma.booking.count({ where: { referrerId: id } }),
      this.prisma.bookingCommission.count({ where: { partnerId: id } }),
      this.prisma.driver.count({ where: { referrerId: id } }),
      this.prisma.transaction.count({ where: { partnerId: id } }),
    ]);
    assertNotInUse({ bookings, commissions, drivers, transactions });

    await this.prisma.partner.delete({ where: { id } });
  }
}
