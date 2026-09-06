// cotebek/src/notifications/dto/subscribe-push.dto.ts
import {
  IsString,
  IsNotEmpty,
  IsUrl,
  ValidateNested,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

class PushKeysDto {
  @IsString() @IsNotEmpty() p256dh: string;
  @IsString() @IsNotEmpty() auth: string;
}

export class SubscribePushDto {
  @IsUrl() @IsNotEmpty() endpoint: string;

  @ValidateNested()
  @Type(() => PushKeysDto)
  keys: PushKeysDto;

  // subscription.toJSON() dari browser SELALU nyertain field ini (null kalau
  // gak ada expiry) — wajib didefinisiin di sini biar lolos forbidNonWhitelisted,
  // meski kita gak pernah pake value-nya.
  @IsOptional()
  expirationTime?: number | null;
}
