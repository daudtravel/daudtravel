import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, Matches } from 'class-validator';
import { Currency } from '@prisma/client';
import { DATE_ONLY_REGEX } from '@/common/dto/pagination.dto';
import { trimToUndefined } from '@/common/dto/transforms';

export class MyEarningsQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Transform(trimToUndefined)
  @Matches(DATE_ONLY_REGEX, { message: 'dateFrom must be YYYY-MM-DD' })
  dateFrom?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Transform(trimToUndefined)
  @Matches(DATE_ONLY_REGEX, { message: 'dateTo must be YYYY-MM-DD' })
  dateTo?: string;

  @ApiPropertyOptional({
    enum: Currency,
    description: 'Currency the totals are shown in (default GEL)',
  })
  @IsOptional()
  @IsEnum(Currency)
  displayCurrency?: Currency;
}
