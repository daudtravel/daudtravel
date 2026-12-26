import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import {
  CreateTourDto,
  GetToursQueryDto,
  TOUR_SORT_FIELDS,
  TourType,
  UpdateTourDto,
} from './dto/tours.dto';
import { resolveSort } from '@/common/utils/pagination.util';
import { FileUploadService } from '@/common/utils/file-upload.util';

@Injectable()
export class ToursService {
  private readonly FALLBACK_LOCALES = ['en', 'ka', 'ru', 'tr', 'ar'];

  private readonly DEFAULT_INCLUDE = {
    localizations: true,
    images: { orderBy: { order: 'asc' as const } },
    groupPricing: true,
    individualPricing: true,
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUpload: FileUploadService,
  ) {}

  async create(dto: CreateTourDto) {
    this.validateTourData(dto);

    const mainImageFile = await this.uploadMainImage(dto.mainImage);
    const galleryFiles = await this.uploadGalleryImages(dto.gallery);

    try {
      return await this.createTourInDatabase(dto, mainImageFile, galleryFiles);
    } catch (error) {
      await this.cleanupUploadedFiles(mainImageFile, galleryFiles);
      throw error;
    }
  }

  async findAll(
    query: GetToursQueryDto,
    publicOnly = false,
  ): Promise<{
    data: any[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const {
      page = 1,
      limit = 10,
      type,
      locale,
      search,
      startLocation,
      isPublic,
      isDaily,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;
    const where = this.buildWhereClause({
      type,
      search,
      startLocation,
      isPublic,
      isDaily,
      publicOnly,
    });
    const orderBy = this.buildOrderBy(sortBy, sortOrder);

    const [tours, total] = await Promise.all([
      this.prisma.tour.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: this.DEFAULT_INCLUDE,
      }),
      this.prisma.tour.count({ where }),
    ]);

    // Pick the requested locale with fallback so a tour is never hidden
    // just because a translation is missing
    const processedTours = tours.map((tour) =>
      this.applyLocaleWithFallback(tour, locale),
    );

    return {
      data: processedTours,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /** Every tour, hidden ones too, with what a booking copies from it. */
  options() {
    return this.prisma.tour.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        days: true,
        nights: true,
        localizations: {
          select: {
            locale: true,
            name: true,
            description: true,
            startLocation: true,
            locations: true,
          },
        },
      },
    });
  }

  /** The website's view: a hidden tour doesn't exist there. */
  async findPublic(id: string, locale?: string) {
    const published = await this.prisma.tour.count({
      where: { id, isPublic: true },
    });
    if (!published) {
      throw new NotFoundException(`Tour with ID ${id} not found`);
    }
    return this.findOne(id, locale) as Promise<unknown>;
  }

  async findOne(id: string, locale?: string) {
    const tour = await this.prisma.tour.findUnique({
      where: { id },
      include: this.DEFAULT_INCLUDE,
    });

    if (!tour) {
      throw new NotFoundException(`Tour with ID ${id} not found`);
    }

    return this.applyLocaleWithFallback(tour, locale);
  }

  async update(id: string, dto: UpdateTourDto) {
    const existingTour = await this.prisma.tour.findUnique({
      where: { id },
      include: {
        groupPricing: true,
        individualPricing: true,
        images: true,
      },
    });

    if (!existingTour) {
      throw new NotFoundException('Tour not found');
    }

    // Build the update data
    const updateData: any = {
      days: dto.days,
      nights: dto.nights,
      isPublic: dto.isPublic,
      isDaily: dto.isDaily,
    };

    // Handle localizations
    if (dto.localizations) {
      updateData.localizations = {
        deleteMany: {},
        create: dto.localizations.map((loc) => ({
          locale: loc.locale,
          name: loc.name,
          description: loc.description,
          startLocation: loc.startLocation,
          locations: loc.locations || [],
        })),
      };
    }

    if (dto.mainImage?.startsWith('data:image/')) {
      const newImage = await this.uploadMainImage(dto.mainImage);
      updateData.mainImage = newImage.url;

      await this.deleteMainImage(existingTour.mainImage);
    }
    if (dto.gallery !== undefined) {
      if (dto.gallery.length === 0) {
        if (existingTour.images.length > 0) {
          await this.deleteGalleryImages(existingTour.images);
        }

        updateData.images = {
          deleteMany: {},
        };
      } else {
        const newBase64Images = dto.gallery.filter((img) =>
          img.startsWith('data:image/'),
        );
        const existingUrls = dto.gallery.filter((img) =>
          img.startsWith('/uploads/'),
        );

        const uploadedFiles =
          newBase64Images.length > 0
            ? await this.uploadGalleryImages(newBase64Images)
            : [];

        const removedImages = existingTour.images.filter(
          (img: any) => !existingUrls.includes(img.url),
        );

        if (removedImages.length > 0) {
          await this.deleteGalleryImages(removedImages);
        }

        updateData.images = {
          deleteMany: {},
          create: [
            ...existingUrls.map((url, index) => ({
              url,
              order: index,
            })),

            ...uploadedFiles.map((file, index) => ({
              url: file.url,
              order: existingUrls.length + index,
            })),
          ],
        };
      }
    }

    if (existingTour.type === 'GROUP') {
      if (dto.groupPricing) {
        if (existingTour.groupPricing) {
          updateData.groupPricing = {
            update: {
              totalPrice: dto.groupPricing.totalPrice,
              reservationPrice: dto.groupPricing.reservationPrice,
              discountedPrice: dto.groupPricing.discountedPrice,
            },
          };
        } else {
          updateData.groupPricing = {
            create: {
              totalPrice: dto.groupPricing.totalPrice,
              reservationPrice: dto.groupPricing.reservationPrice,
              discountedPrice: dto.groupPricing.discountedPrice,
            },
          };
        }
      }

      if (existingTour.individualPricing) {
        updateData.individualPricing = { delete: true };
      }

      if (dto.startDate) {
        updateData.startDate = new Date(dto.startDate);
      }
    } else {
      if (dto.individualPricing) {
        if (existingTour.individualPricing) {
          updateData.individualPricing = {
            update: {
              seasonTotalPrice: dto.individualPricing.seasonTotalPrice,
              seasonReservationPrice:
                dto.individualPricing.seasonReservationPrice,
              seasonDiscountedPrice:
                dto.individualPricing.seasonDiscountedPrice,
              offSeasonTotalPrice: dto.individualPricing.offSeasonTotalPrice,
              offSeasonReservationPrice:
                dto.individualPricing.offSeasonReservationPrice,
              offSeasonDiscountedPrice:
                dto.individualPricing.offSeasonDiscountedPrice,
            },
          };
        } else {
          updateData.individualPricing = {
            create: {
              seasonTotalPrice: dto.individualPricing.seasonTotalPrice,
              seasonReservationPrice:
                dto.individualPricing.seasonReservationPrice,
              seasonDiscountedPrice:
                dto.individualPricing.seasonDiscountedPrice,
              offSeasonTotalPrice: dto.individualPricing.offSeasonTotalPrice,
              offSeasonReservationPrice:
                dto.individualPricing.offSeasonReservationPrice,
              offSeasonDiscountedPrice:
                dto.individualPricing.offSeasonDiscountedPrice,
            },
          };
        }
      }

      if (existingTour.groupPricing) {
        updateData.groupPricing = { delete: true };
      }

      if (dto.maxPersons) {
        updateData.maxPersons = dto.maxPersons;
      }
    }

    return this.prisma.tour.update({
      where: { id },
      data: updateData,
      include: {
        localizations: true,
        images: true,
        groupPricing: true,
        individualPricing: true,
      },
    });
  }

  async remove(id: string) {
    const tour = await this.prisma.tour.findUnique({
      where: { id },
      include: { images: true },
    });

    if (!tour) {
      throw new NotFoundException(`Tour with ID ${id} not found`);
    }

    await this.deleteMainImage(tour.mainImage);
    await this.deleteGalleryImages(tour.images);

    await this.prisma.tour.delete({ where: { id } });

    return { success: true };
  }

  private async uploadMainImage(base64: string) {
    return this.fileUpload.uploadBase64Image(base64, 'tours');
  }

  private async uploadGalleryImages(gallery?: string[]) {
    if (!gallery?.length) return [];
    return this.fileUpload.uploadBase64Images(gallery, 'tours/gallery');
  }

  private async createTourInDatabase(
    dto: CreateTourDto,
    mainImageFile: any,
    galleryFiles: any[],
  ) {
    return this.prisma.tour.create({
      data: {
        type: dto.type,
        days: dto.days,
        nights: dto.nights,
        maxPersons: dto.type === TourType.INDIVIDUAL ? dto.maxPersons : null,
        startDate:
          dto.type === TourType.GROUP && dto.startDate
            ? new Date(dto.startDate)
            : null,
        isPublic: dto.isPublic ?? false,
        isDaily: dto.isDaily ?? false,
        mainImage: mainImageFile.url,
        localizations: {
          create: dto.localizations.map((loc) => ({
            locale: loc.locale,
            name: loc.name,
            description: loc.description,
            startLocation: loc.startLocation,
            locations: loc.locations || [],
          })),
        },
        images: galleryFiles.length
          ? {
              create: galleryFiles.map((file, index) => ({
                url: file.url,
                order: index,
              })),
            }
          : undefined,
        groupPricing:
          dto.type === TourType.GROUP && dto.groupPricing
            ? { create: dto.groupPricing }
            : undefined,
        individualPricing:
          dto.type === TourType.INDIVIDUAL && dto.individualPricing
            ? { create: dto.individualPricing }
            : undefined,
      },
      include: this.DEFAULT_INCLUDE,
    });
  }

  private buildWhereClause(params: {
    type?: TourType;
    search?: string;
    startLocation?: string;
    isPublic?: boolean;
    isDaily?: boolean;
    publicOnly: boolean;
  }): Prisma.TourWhereInput {
    const { type, search, startLocation, isPublic, isDaily, publicOnly } =
      params;
    const where: Prisma.TourWhereInput = {};

    if (publicOnly) {
      where.isPublic = true;
    } else if (isPublic !== undefined) {
      // Admin list can filter published vs hidden tours
      where.isPublic = isPublic;
    }

    if (isDaily !== undefined) {
      where.isDaily = isDaily;
    }

    if (type) {
      where.type = type;
    }

    // Match against any localization so tours stay visible regardless of
    // which languages the admin has filled in
    if (search || startLocation) {
      where.localizations = {
        some: {
          ...(startLocation && { startLocation }),
          ...(search && {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { startLocation: { contains: search, mode: 'insensitive' } },
            ],
          }),
        },
      };
    }

    return where;
  }

  /** Whitelisted so an unknown sort field can't reach Prisma (500). */
  private buildOrderBy(
    sortBy: string,
    sortOrder: string,
  ): Prisma.TourOrderByWithRelationInput {
    const { field, order } = resolveSort(
      sortBy,
      sortOrder as 'asc' | 'desc',
      TOUR_SORT_FIELDS,
      'createdAt',
    );
    return { [field]: order };
  }

  /**
   * Return the tour with only the best-matching localization:
   * requested locale → fallback locales → first available.
   * Without a requested locale, all localizations are returned (admin).
   */
  private applyLocaleWithFallback(tour: any, locale?: string) {
    if (!tour || !locale || !tour.localizations?.length) {
      return tour;
    }

    let localization = tour.localizations.find(
      (loc: any) => loc.locale === locale,
    );

    if (!localization) {
      for (const fallbackLocale of this.FALLBACK_LOCALES) {
        localization = tour.localizations.find(
          (loc: any) => loc.locale === fallbackLocale,
        );
        if (localization) break;
      }
    }

    if (!localization) {
      localization = tour.localizations[0];
    }

    return {
      ...tour,
      localizations: [localization],
    };
  }

  private validateTourData(dto: CreateTourDto | UpdateTourDto) {
    if (dto.type === TourType.GROUP && !dto.groupPricing) {
      throw new BadRequestException(
        'Group pricing is required for group tours',
      );
    }

    if (dto.type === TourType.INDIVIDUAL) {
      if (!dto.individualPricing) {
        throw new BadRequestException(
          'Individual pricing is required for individual tours',
        );
      }
      if (!dto.maxPersons) {
        throw new BadRequestException(
          'Max persons is required for individual tours',
        );
      }
    }
  }

  private async deleteMainImage(imagePath: string) {
    await this.fileUpload.deleteFile(imagePath);
  }

  private async deleteGalleryImages(images: any[]) {
    await this.fileUpload.deleteFiles(images.map((img) => img.url));
  }

  private async cleanupUploadedFiles(mainImageFile: any, galleryFiles: any[]) {
    await this.deleteMainImage(mainImageFile.path);
    await this.fileUpload.deleteFiles(galleryFiles.map((f) => f.path));
  }
}
