// cotebek/src/notification-channels/dto/create-link-code.dto.ts
import { IsIn } from 'class-validator';

export class CreateLinkCodeDto {
  @IsIn(['telegram'])
  channel: string;
}
