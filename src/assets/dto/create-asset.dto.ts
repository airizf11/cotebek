// cotebek/src/assets/dto/create-asset.dto.ts
import {
  IsString,
  IsNumber,
  IsOptional,
  IsInt,
  Min,
  MaxLength,
  IsDateString,
  IsArray,
  IsUUID,
} from 'class-validator';

export class CreateAssetDto {
  @IsString() @MaxLength(255) name: string;
  @IsNumber() @Min(0) purchaseCost: number;
  @IsDateString() purchaseDate: string;
  @IsInt() @Min(1) usefulLifeMonths: number;
  @IsOptional() @IsNumber() @Min(0) salvageValue?: number;
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  linkedTransactionIds?: string[];
}
