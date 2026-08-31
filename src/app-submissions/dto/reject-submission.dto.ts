// cotebek/src/app-submissions/dto/reject-submission.dto.ts
import { IsString, MaxLength } from 'class-validator';

export class RejectSubmissionDto {
  @IsString()
  @MaxLength(3000)
  reason: string;
}
