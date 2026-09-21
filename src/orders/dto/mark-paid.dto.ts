// cotebek/src/orders/dto/mark-paid.dto.ts
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class MarkPaidDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  paymentMethod?: string;

  @IsOptional()
  @IsUUID()
  teamMemberId?: string;
}
