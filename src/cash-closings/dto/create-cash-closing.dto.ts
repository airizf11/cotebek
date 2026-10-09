// cotebek/src/cash-closings/dto/create-cash-closing.dto.ts
import { Type } from 'class-transformer';
import {
  IsArray,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

class CashClosingLineDto {
  @IsString()
  method: string;

  @IsNumber()
  actualAmount: number;
}

export class CreateCashClosingDto {
  @IsISO8601()
  periodStart: string;

  @IsISO8601()
  periodEnd: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CashClosingLineDto)
  lines: CashClosingLineDto[];

  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string;
}
