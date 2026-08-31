// cotebek/src/reports/dto/export-report-query.dto.ts
import { IsOptional, IsDateString, IsIn, IsNotEmpty } from 'class-validator';

export class ExportReportQueryDto {
  @IsNotEmpty() @IsDateString() startDate: string;
  @IsNotEmpty() @IsDateString() endDate: string;
  @IsOptional() @IsDateString() compareStartDate?: string;
  @IsOptional() @IsDateString() compareEndDate?: string;
  @IsOptional() @IsIn(['xlsx', 'pdf']) format?: 'xlsx' | 'pdf';
}
