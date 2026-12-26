import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';

import { ToursModule } from './tours/tours.module';
import { MailModule } from './mail/mail.module';
import { GuardsModule } from './guards/guards.module';
import { AuthModule } from './auth/auth.module';
import { FileUploadModule } from './common/modules/file-upload.module';
import { TourPaymentsModule } from './tour-payment/tour-payments.module';
import { TransfersModule } from './transfers/transfer.module';
import { TransferPaymentsModule } from './transfer-payment/transfer-payment.module';
import { DriversModule } from './drivers/drivers.module';
import { FaqModule } from './faq/faq.module';
import { VideosModule } from './videos/videos.module';
import { QuickPaymentModule } from './quick-payment/quick-payment.module';
import { InsuranceModule } from './insurance/insurance.module';
import { AccommodationsModule } from './accommodations/accommodations.module';
import { PaymentStatsModule } from './payment-stats/payment-stats.module';
import { HealthController } from './health.controller';
import { AccessModule } from './access/access.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { CurrencyModule } from './currency/currency.module';
import { PartnersModule } from './partners/partners.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { HotelsModule } from './hotels/hotels.module';
import { BookingsModule } from './bookings/bookings.module';
import { TransactionsModule } from './transactions/transactions.module';
import { FinanceModule } from './finance/finance.module';
import { EarningsModule } from './earnings/earnings.module';
import { CatalogModule } from './catalog/catalog.module';
import { CalendarModule } from './calendar/calendar.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Needed by the daily exchange-rate refresh
    ScheduleModule.forRoot(),
    PrismaModule,
    AccessModule,
    UsersModule,
    RolesModule,
    CurrencyModule,
    PartnersModule,
    VehiclesModule,
    HotelsModule,
    BookingsModule,
    TransactionsModule,
    FinanceModule,
    EarningsModule,
    CatalogModule,
    CalendarModule,
    TourPaymentsModule,
    ToursModule,
    MailModule,
    GuardsModule,
    AuthModule,
    FileUploadModule,
    TransferPaymentsModule,
    TransfersModule,
    DriversModule,
    FaqModule,
    VideosModule,
    QuickPaymentModule,
    InsuranceModule,
    AccommodationsModule,
    PaymentStatsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
