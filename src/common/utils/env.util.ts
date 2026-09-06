// cotebek/src/common/utils/env.util.ts
import { ConfigService } from '@nestjs/config';

export function isProduction(config: ConfigService): boolean {
  return config.get<string>('NODE_ENV') === 'production';
}
