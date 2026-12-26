import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@/common/guards/auth.guard';
import { AuthenticatedOnly, CurrentUser } from '@/access/access.decorators';
import type { AuthUser } from '@/access/access.types';
import { EarningsService } from './earnings.service';
import { MyEarningsQueryDto } from './dto/earnings.dto';

@ApiTags('Earnings')
@ApiBearerAuth('JWT-auth')
@Controller('earnings')
@UseGuards(AuthGuard)
export class EarningsController {
  constructor(private readonly earningsService: EarningsService) {}

  @Get('me')
  @AuthenticatedOnly()
  @ApiOperation({ summary: "The signed-in person's bookings and commissions" })
  mine(@CurrentUser() user: AuthUser, @Query() query: MyEarningsQueryDto) {
    return this.earningsService.mine(user, query);
  }
}
