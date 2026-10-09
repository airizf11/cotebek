// cotebek/src/reports/dto/export-report-query.dto.ts

// import { IsOptional, IsDateString, IsIn, IsNotEmpty } from 'class-validator';

import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsArray,
} from 'class-validator';
import { SECTION_KEYS } from '../export/report-builder.service';
import type { SectionKey } from '../export/report-builder.service';

export class ExportReportQueryDto {
  @IsNotEmpty() @IsDateString() startDate: string;
  @IsNotEmpty() @IsDateString() endDate: string;
  @IsOptional() @IsDateString() compareStartDate?: string;
  @IsOptional() @IsDateString() compareEndDate?: string;
  @IsOptional() @IsIn(['xlsx', 'pdf']) format?: 'xlsx' | 'pdf';

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean)
      : value,
  )
  @IsArray()
  @IsIn(SECTION_KEYS, { each: true })
  sections?: SectionKey[];
}
