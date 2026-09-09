// cotebek/src/common/dto/delete-reason.dto.ts
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class DeleteReasonDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
