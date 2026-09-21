// cotebek/src/platform-stats/platform-stats.controller.ts
import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PlatformStatsService } from './platform-stats.service';

// Sengaja TANPA @UseGuards sama sekali — beda dari pola controller lain
// (yang selalu pasang DualAuthGuard + @Public() eksplisit), karena modul
// ini emang publik total, gak ada 1 pun endpoint yang butuh auth. Gak
// perlu import guard yang gak akan pernah kepake.
@ApiTags('Platform Stats')
@Controller('platform-stats')
export class PlatformStatsController {
  constructor(private readonly platformStatsService: PlatformStatsService) {}

  @Get()
  @ApiOperation({
    summary: 'Public aggregate platform stats (cross-tenant, cached 60s)',
  })
  getStats() {
    return this.platformStatsService.getStats();
  }
}
