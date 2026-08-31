// cotebek/src/app-submissions/dto/approve-submission.dto.ts
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ApproveSubmissionDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  adminUrl?: string;
}
