// cotebek/src/reports/export/report-export.service.ts
import { Injectable } from '@nestjs/common';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { SETTINGS_KEYS } from 'src/common/constants/settings.constant';
import {
  // DEFAULT_SECTIONS,
  ReportBuilderService,
  SECTION_KEYS,
} from './report-builder.service';
import type { SectionKey } from './report-builder.service';
import { BUSINESS_SECTIONS, PERSONAL_SECTIONS } from './section-profiles';
import type { SectionProfile } from './section-profiles';
import { XlsxRenderer } from './renderers/xlsx.renderer';
import { t } from './report-labels';
import type { LabelKey } from './report-labels';
import type { BuildContext, ReportLang } from './report-table.types';

export interface ExportParams {
  appId: string;
  businessName: string;
  startDate: string;
  endDate: string;
  sections?: SectionKey[];
  compareStartDate?: string;
  compareEndDate?: string;
}

// Judul dan penjelasan tiap bagian untuk daftar pilihan di UI.
// Kalau ada bagian baru di SECTION_KEYS tapi belum didaftarkan di sini,
// TypeScript akan memberi error, jadi tidak mungkin terlewat.
const SECTION_LABELS: Record<SectionKey, { title: LabelKey; note: LabelKey }> =
  {
    summary: { title: 'summaryTitle', note: 'summaryNote' },
    'cash-summary': { title: 'cashSummaryTitle', note: 'cashSummaryNote' },
    'profit-loss': { title: 'profitLossTitle', note: 'profitLossNote' },
    sales: { title: 'salesTitle', note: 'salesNote' },
    receivables: { title: 'receivablesTitle', note: 'receivablesNote' },
    income: { title: 'incomeTitle', note: 'incomeNote' },
    expense: { title: 'expenseTitle', note: 'expenseNote' },
    ledger: { title: 'ledgerTitle', note: 'ledgerNote' },
    loans: { title: 'loansTitle', note: 'loansNote' },
    'payment-methods': {
      title: 'paymentMethodsTitle',
      note: 'paymentMethodsNote',
    },
    'top-items': { title: 'topItemsTitle', note: 'topItemsNote' },
    depreciation: { title: 'depreciationTitle', note: 'depreciationNote' },
  };

@Injectable()
export class ReportExportService {
  constructor(
    private readonly appSettingsService: AppSettingsService,
    private readonly builder: ReportBuilderService,
    private readonly xlsxRenderer: XlsxRenderer,
  ) {}

  async exportXlsx(params: ExportParams) {
    const ctx = await this.makeContext(params);
    // const tables = await this.builder.buildSections(ctx, params.sections);
    const profile = await this.resolveProfile(params.appId);
    const tables = await this.builder.buildSections(
      ctx,
      this.pick(params.sections, profile),
    );
    const buffer = await this.xlsxRenderer.render(tables, ctx.lang);

    return {
      buffer,
      contentType: this.xlsxRenderer.contentType,
      extension: this.xlsxRenderer.extension,
    };
  }

  async buildTables(params: ExportParams) {
    const ctx = await this.makeContext(params);
    return this.builder.buildSections(ctx, params.sections);
  }

  private async makeContext(params: ExportParams): Promise<BuildContext> {
    const lang = await this.resolveLang(params.appId);

    const address = await this.appSettingsService.getValue<string>(
      params.appId,
      SETTINGS_KEYS.BUSINESS_ADDRESS,
    );

    const ctx: BuildContext = {
      appId: params.appId,
      startDate: params.startDate,
      endDate: params.endDate,
      lang,
      businessName: params.businessName,
      address: typeof address === 'string' && address ? address : undefined,
      periodLabel: this.periodLabel(params.startDate, params.endDate, lang),
      generatedAt: new Date(),
      compare:
        params.compareStartDate && params.compareEndDate
          ? {
              startDate: params.compareStartDate,
              endDate: params.compareEndDate,
              periodLabel: this.periodLabel(
                params.compareStartDate,
                params.compareEndDate,
                lang,
              ),
            }
          : undefined,
    };

    /* const tables = await this.builder.buildSections(ctx, params.sections);
    const buffer = await this.xlsxRenderer.render(tables, lang);

    return {
      buffer,
      contentType: this.xlsxRenderer.contentType,
      extension: this.xlsxRenderer.extension,
    }; */

    return ctx;
  }

  async listSections(appId: string) {
    const lang = await this.resolveLang(appId);
    const profile = await this.resolveProfile(appId);

    // return SECTION_KEYS.map((key) => ({
    return SECTION_KEYS.filter((key) => profile.available.includes(key)).map(
      (key) => ({
        key,
        label: t(lang, SECTION_LABELS[key].title),
        description: t(lang, SECTION_LABELS[key].note),
        // default: DEFAULT_SECTIONS.includes(key),
        default: profile.defaults.includes(key),
      }),
    );
  }

  private async resolveLang(appId: string): Promise<ReportLang> {
    const value = await this.appSettingsService.getValue<string>(
      appId,
      SETTINGS_KEYS.LANGUAGE,
      'id',
    );
    return value === 'en' ? 'en' : 'id';
  }

  private async resolveProfile(appId: string): Promise<SectionProfile> {
    const type = await this.appSettingsService.getValue<string>(
      appId,
      SETTINGS_KEYS.BUSINESS_TYPE,
    );
    return String(type ?? '').toUpperCase() === 'PERSONAL'
      ? PERSONAL_SECTIONS
      : BUSINESS_SECTIONS;
  }

  private pick(
    requested: SectionKey[] | undefined,
    profile: SectionProfile,
  ): SectionKey[] {
    const allowed = (requested ?? []).filter((key) =>
      profile.available.includes(key),
    );
    return allowed.length > 0 ? allowed : profile.defaults;
  }

  private periodLabel(start: string, end: string, lang: ReportLang): string {
    const fmt = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
    const format = (d: string) =>
      fmt.format(new Date(`${d.slice(0, 10)}T00:00:00Z`));

    return `${format(start)} ${lang === 'id' ? 'sampai' : 'to'} ${format(end)}`;
  }
}
