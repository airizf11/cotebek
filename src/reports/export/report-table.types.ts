// cotebek/src/reports/export/report-table.types.ts
export type ReportLang = 'id' | 'en';

export type ColumnType =
  'text' | 'date' | 'datetime' | 'currency' | 'number' | 'percent';

export interface ReportColumn {
  key: string;
  label: string;
  type: ColumnType;
  width?: number;
}

export interface ReportMeta {
  title: string;
  businessName: string;
  address?: string;
  periodLabel: string;
  generatedAt: Date;
  note?: string;
  warnings?: string[];
}

export interface ReportTable {
  meta: ReportMeta;
  columns: ReportColumn[];
  rows: Record<string, string | number | Date | null>[];
  totals?: Record<string, number>;
  numbered?: boolean;
  stats?: Record<string, number>;
}

export interface BuildContext {
  appId: string;
  startDate: string;
  endDate: string;
  lang: ReportLang;
  businessName: string;
  address?: string;
  periodLabel: string;
  generatedAt: Date;
  compare?: { startDate: string; endDate: string; periodLabel: string };
}

export interface SectionBuilder {
  key: string;
  build(ctx: BuildContext): Promise<ReportTable>;
}

export interface ReportRenderer {
  contentType: string;
  extension: string;
  render(tables: ReportTable[], lang: ReportLang): Promise<Buffer>;
}
