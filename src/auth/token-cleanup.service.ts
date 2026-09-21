// cotebek/src/auth/token-cleanup.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import { isProduction } from 'src/common/utils/env.util';
import { APP_TIMEZONE } from 'src/common/utils/timezone.util';

@Injectable()
export class TokenCleanupService {
  private readonly logger = new Logger(TokenCleanupService.name);

  constructor(
    private authService: AuthService,
    private config: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT, { timeZone: APP_TIMEZONE })
  async handleCleanup() {
    if (!isProduction(this.config)) {
      this.logger.debug('Skipping cleanup — not running in production.');
      return;
    }

    this.logger.log('Running expired refresh token cleanup...');
    try {
      const deleted = await this.authService.cleanupExpiredTokens();
      this.logger.log(`Cleanup done. ${deleted} expired token(s) removed.`);
    } catch (error) {
      this.logger.error(
        'Token cleanup failed',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
