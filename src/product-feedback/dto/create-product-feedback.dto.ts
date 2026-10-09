// cotebek/src/product-feedback/dto/create-product-feedback.dto.ts
import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export enum FeedbackTarget {
  COTE = 'COTE',
  BUSINESS = 'BUSINESS',
}

export class CreateProductFeedbackDto {
  @IsEnum(FeedbackTarget)
  target: FeedbackTarget;

  @IsOptional()
  @IsObject()
  ratings?: Record<string, number>;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;
}
