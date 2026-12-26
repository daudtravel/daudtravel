import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AccommodationsService } from './accommodations.service';
import { AuthGuard } from '@/common/guards/auth.guard';
import {
  CurrentUser,
  RequireAnyPermission,
  RequirePermission,
} from '@/access/access.decorators';
import type { AuthUser } from '@/access/access.types';
import { PermissionModule } from '@prisma/client';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import {
  CreateAccommodationDto,
  GetAccommodationsQueryDto,
  UpdateAccommodationDto,
} from './dto/accommodations.dto';

@ApiTags('Accommodations')
@Controller('accommodations')
export class AccommodationsController {
  constructor(
    private readonly accommodationsService: AccommodationsService,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  @RequirePermission(PermissionModule.WEBSITE, 'create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new accommodation' })
  @ApiResponse({ status: 201, description: 'Accommodation created successfully' })
  async create(@Body() dto: CreateAccommodationDto) {
    const accommodation = await this.accommodationsService.create(dto);
    return {
      message: 'Accommodation created successfully',
      data: accommodation,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Get all public accommodations' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'type', required: false, enum: ['HOTEL', 'APARTMENT'] })
  @ApiQuery({ name: 'locale', required: false, type: String })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'roomType', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Accommodations retrieved successfully' })
  async findAllPublic(@Query() query: GetAccommodationsQueryDto) {
    const result = await this.accommodationsService.findAll(query, true);
    return {
      message:
        result.data.length > 0
          ? 'Accommodations retrieved successfully'
          : 'No accommodations found',
      ...result,
    };
  }

  @Get('all')
  @UseGuards(AuthGuard)
  @RequirePermission(PermissionModule.WEBSITE, 'view')
  @ApiOperation({ summary: 'Get all accommodations (admin)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'type', required: false, enum: ['HOTEL', 'APARTMENT'] })
  @ApiQuery({ name: 'locale', required: false, type: String })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'roomType', required: false, type: String })
  @ApiQuery({ name: 'inDirectory', required: false, type: Boolean })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Accommodations retrieved successfully' })
  async findAll(
    @CurrentUser() user: AuthUser,
    @Query() query: GetAccommodationsQueryDto,
  ) {
    const result = await this.accommodationsService.findAll(query, false, user);
    return {
      message:
        result.data.length > 0
          ? 'Accommodations retrieved successfully'
          : 'No accommodations found',
      ...result,
    };
  }

  @Get('filter-options')
  @UseGuards(AuthGuard)
  @RequirePermission(PermissionModule.WEBSITE, 'view')
  @ApiOperation({
    summary: 'Distinct cities and custom room types for the admin filters',
  })
  async filterOptions() {
    return { data: await this.accommodationsService.getFilterOptions() };
  }

  @Get('options')
  @UseGuards(AuthGuard)
  @ApiBearerAuth('JWT-auth')
  @RequireAnyPermission(
    { module: PermissionModule.HOTELS, action: 'create' },
    { module: PermissionModule.HOTELS, action: 'edit' },
    { module: PermissionModule.WEBSITE, action: 'view' },
  )
  @ApiOperation({ summary: 'Every listing, for the hotel directory picker' })
  async listingOptions(@CurrentUser() user: AuthUser) {
    return { data: await this.accommodationsService.getListingOptions(user) };
  }

  @Get('admin/:id')
  @UseGuards(AuthGuard)
  @RequirePermission(PermissionModule.WEBSITE, 'view')
  @ApiOperation({ summary: 'Get any accommodation, to edit it' })
  async findOneAdmin(@Param('id') id: string) {
    return { data: await this.accommodationsService.findOneAdmin(id) };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get accommodation by ID' })
  @ApiQuery({ name: 'locale', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Accommodation retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Accommodation not found' })
  async findOne(@Param('id') id: string, @Query('locale') locale?: string) {
    const accommodation = await this.accommodationsService.findPublic(
      id,
      locale,
    );
    return {
      message: 'Accommodation retrieved successfully',
      data: accommodation,
    };
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  @RequirePermission(PermissionModule.WEBSITE, 'edit')
  @ApiOperation({ summary: 'Update accommodation' })
  @ApiResponse({ status: 200, description: 'Accommodation updated successfully' })
  @ApiResponse({ status: 404, description: 'Accommodation not found' })
  async update(@Param('id') id: string, @Body() dto: UpdateAccommodationDto) {
    const accommodation = await this.accommodationsService.update(id, dto);
    return {
      message: 'Accommodation updated successfully',
      data: accommodation,
    };
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @RequirePermission(PermissionModule.WEBSITE, 'delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete accommodation' })
  @ApiResponse({ status: 204, description: 'Accommodation deleted successfully' })
  @ApiResponse({ status: 404, description: 'Accommodation not found' })
  async remove(@Param('id') id: string) {
    await this.accommodationsService.remove(id);
  }
}
