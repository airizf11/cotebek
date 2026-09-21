// cotebek/src/app-settings/report-theme.service.ts
import { Injectable } from '@nestjs/common';
import { AppSettingsService } from './app-settings.service';
import {
  buildReportTheme,
  type ReportTheme,
} from 'src/common/utils/report-theme.util';

const CACHE_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class ReportThemeService {
  private readonly cache = new Map<
    string,
    { theme: ReportTheme; expiresAt: number }
  >();

  constructor(private readonly appSettingsService: AppSettingsService) {}

  async resolve(appId: string): Promise<ReportTheme> {
    const cached = this.cache.get(appId);
    if (cached && cached.expiresAt > Date.now()) return cached.theme;

    const settings = await this.appSettingsService.findAll(appId);
    const raw = (settings.data ?? {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' ? v : null);

    const theme = buildReportTheme({
      businessName: str(raw.business_name),
      businessType: str(raw.business_type),
      primaryColor: str(raw.primary_color),
      uiColor: str(raw.ui_theme_color),
      uiThemePreset: str(raw.ui_theme_preset),
      phone: str(raw.business_phone),
      websiteUrl: str(raw.website_url),
      receiptFooter: str(raw.receipt_footer),
    });

    this.cache.set(appId, { theme, expiresAt: Date.now() + CACHE_TTL_MS });

    return theme;
  }

  invalidate(appId: string): void {
    this.cache.delete(appId);
  }
}
