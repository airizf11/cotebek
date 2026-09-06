// cotebek/src/apps/dto/join-app.dto.ts
import { IsString, Length } from 'class-validator';

export class JoinAppDto {
  @IsString()
  @Length(8, 8)
  joinCode: string;
}
