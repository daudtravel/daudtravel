import { Module } from '@nestjs/common';
import { EarningsController } from './earnings.controller';
import { EarningsService } from './earnings.service';

// PrismaService, AccessService and CurrencyService come from global modules.
@Module({
  controllers: [EarningsController],
  providers: [EarningsService],
})
export class EarningsModule {}
