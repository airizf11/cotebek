// cotebek/src/app-submissions/dto/set-admin-url.dto.ts
import { IsString, MaxLength, MinLength } from 'class-validator';

export class SetAdminUrlDto {
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  adminUrl: string;
}
