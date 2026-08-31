// cotebek/src/app-submissions/dto/create-submission.dto.ts
import {
  IsString,
  IsEnum,
  IsOptional,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateSubmissionDto {
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  businessName: string;

  @IsEnum(['JASA', 'FNB', 'RETAIL', 'PERSONAL', 'OTHER'])
  businessType: 'JASA' | 'FNB' | 'RETAIL' | 'PERSONAL' | 'OTHER';

  @IsOptional()
  @IsString()
  @MaxLength(300)
  shortDescription?: string;
}
