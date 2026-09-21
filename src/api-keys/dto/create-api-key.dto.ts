// cotebek/src/api-keys/dto/create-api-key.dto.ts
import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsOptional,
  IsIn,
} from 'class-validator';

export class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  label: string; // misal: "worker-nightly-recon"

  @IsOptional()
  @IsIn(['AGENT', 'WORKER'])
  role?: 'AGENT' | 'WORKER';
}
