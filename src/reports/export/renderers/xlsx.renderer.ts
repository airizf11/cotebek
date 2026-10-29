// cotebek/src/reports/export/renderers/xlsx.renderer.ts
import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { APP_TIMEZONE } from 'src/common/utils/timezone.util';
import { t } from '../report-labels';
import type {
  ColumnType,
  ReportLang,
  ReportRenderer,
  ReportTable,
} from '../report-table.types';

// Excel tidak mengenal zona waktu, jadi tanggal digeser ke jam dinding WIB.
// Ganti dengan offset dari setting timezone saat timezone dinamis dikerjakan.
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

// Blok identitas di baris 1-4, catatan di baris 5, header tabel di baris 7.
const HEADER_ROW = 7;

const NUM_FORMATS: Partial<Record<ColumnType, string>> = {
  date: 'dd mmm yyyy',
  datetime: 'dd mmm yyyy hh:mm',
  currency: '#,##0',
  number: '#,##0',
  percent: '0.0%',
};

@Injectable()
export class XlsxRenderer implements ReportRenderer {
  contentType =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  extension = 'xlsx';

  async render(tables: ReportTable[], lang: ReportLang): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CoTE';
    workbook.created = new Date();

    const usedNames = new Set<string>();
    for (const table of tables) {
      this.addSheet(workbook, table, lang, usedNames);
    }

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  private addSheet(
    workbook: ExcelJS.Workbook,
    table: ReportTable,
    lang: ReportLang,
    usedNames: Set<string>,
  ) {
    // const { meta, columns, rows } = table;
    const { meta } = table;
    const columns = table.numbered
      ? [
          {
            key: '__no',
            label: t(lang, 'no'),
            type: 'number' as const,
            width: 6,
          },
          ...table.columns,
        ]
      : table.columns;
    const rows = table.numbered
      ? table.rows.map((r, i) => ({ __no: i + 1, ...r }))
      : table.rows;
    const warnings = meta.warnings ?? [];
    const headerRow = HEADER_ROW + warnings.length;
    const ws = workbook.addWorksheet(this.sheetName(meta.title, usedNames));

    const generated = new Intl.DateTimeFormat(
      lang === 'id' ? 'id-ID' : 'en-GB',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: APP_TIMEZONE,
      },
    ).format(meta.generatedAt);

    const info: [string, string][] = [
      [t(lang, 'metaName'), meta.businessName],
      [t(lang, 'metaAddress'), meta.address ?? '-'],
      [t(lang, 'metaPeriod'), meta.periodLabel],
      [t(lang, 'metaGenerated'), generated],
    ];
    info.forEach(([label, value], i) => {
      ws.getCell(i + 1, 1).value = label;
      ws.getCell(i + 1, 2).value = value;
    });

    if (meta.note) ws.getCell(5, 1).value = meta.note;

    warnings.forEach((warning, i) => {
      const cell = ws.getCell(6 + i, 1);
      cell.value = warning;
      cell.font = { bold: true };
    });

    columns.forEach((col, c) => {
      // const cell = ws.getCell(HEADER_ROW, c + 1);
      const cell = ws.getCell(headerRow, c + 1);
      cell.value = col.label;
      cell.font = { bold: true };
      ws.getColumn(c + 1).width = col.width ?? 16;
    });

    rows.forEach((row, r) => {
      columns.forEach((col, c) => {
        // const cell = ws.getCell(HEADER_ROW + 1 + r, c + 1);
        const cell = ws.getCell(headerRow + 1 + r, c + 1);
        const value = row[col.key];
        cell.value =
          value instanceof Date
            ? new Date(value.getTime() + WIB_OFFSET_MS)
            : (value ?? null);
        const format = NUM_FORMATS[col.type];
        if (format) cell.numFmt = format;
      });
    });

    if (table.totals && rows.length > 0) {
      // const totalRow = HEADER_ROW + rows.length + 2; // satu baris kosong
      // const label = ws.getCell(totalRow, 1);
      const totalRow = headerRow + rows.length + 2; // satu baris kosong
      const label = ws.getCell(totalRow, table.numbered ? 2 : 1);
      label.value = t(lang, 'total');
      label.font = { bold: true };

      columns.forEach((col, c) => {
        const value = table.totals?.[col.key];
        if (value === undefined) return;
        const cell = ws.getCell(totalRow, c + 1);
        cell.value = value;
        cell.font = { bold: true };
        const format = NUM_FORMATS[col.type];
        if (format) cell.numFmt = format;
      });
    }

    if (rows.length > 0) {
      ws.autoFilter = {
        // from: { row: HEADER_ROW, column: 1 },
        // to: { row: HEADER_ROW + rows.length, column: columns.length },
        from: { row: headerRow, column: 1 },
        to: { row: headerRow + rows.length, column: columns.length },
      };
    }
  }

  private sheetName(title: string, used: Set<string>): string {
    const base =
      title
        .replace(/[*?:\\/[\]]/g, ' ')
        .trim()
        .slice(0, 28) || 'Sheet';
    let name = base;
    let i = 2;
    while (used.has(name.toLowerCase())) {
      name = `${base} ${i++}`;
    }
    used.add(name.toLowerCase());
    return name;
  }
}
