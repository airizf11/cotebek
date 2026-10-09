// cotebek/src/orders/dto/mark-paid.dto.ts
import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class MarkPaidDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  paymentMethod?: string;

  @IsOptional()
  @IsUUID()
  teamMemberId?: string;

  @IsOptional()
  @IsDateString()
  paidAt?: string;
}
