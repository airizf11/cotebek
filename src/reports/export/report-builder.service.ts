// cotebek/src/reports/export/report-builder.service.ts
import { Injectable } from '@nestjs/common';
import { SalesBuilder } from './sales.builder';
import { IncomeBuilder } from './income.builder';
import { ExpenseBuilder } from './expense.builder';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';
import { SummaryBuilder } from './summary.builder';
import { DepreciationBuilder } from './depreciation.builder';
import { ProfitLossBuilder } from './profit-loss.builder';
import { PaymentMethodsBuilder } from './payment-methods.builder';
import { TopItemsBuilder } from './top-items.builder';
import { LedgerBuilder } from './ledger.builder';

// Urutan di sini = urutan sheet di file hasil export.
export const SECTION_KEYS = [
  'summary',
  'profit-loss',
  'sales',
  'income',
  'expense',
  'ledger',
  'payment-methods',
  'top-items',
  'depreciation',
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

// Yang dipilih kalau user tidak memilih apa-apa. Bagian opsional tidak ikut.
export const DEFAULT_SECTIONS: SectionKey[] = [
  'summary',
  'profit-loss',
  'sales',
  'income',
  'expense',
];

@Injectable()
export class ReportBuilderService {
  private readonly builders: Record<SectionKey, SectionBuilder>;

  constructor(
    summary: SummaryBuilder,
    profitLoss: ProfitLossBuilder,
    sales: SalesBuilder,
    income: IncomeBuilder,
    expense: ExpenseBuilder,
    ledger: LedgerBuilder,
    paymentMethods: PaymentMethodsBuilder,
    topItems: TopItemsBuilder,
    depreciation: DepreciationBuilder,
  ) {
    this.builders = {
      summary,
      'profit-loss': profitLoss,
      sales,
      income,
      expense,
      ledger,
      'payment-methods': paymentMethods,
      'top-items': topItems,
      depreciation,
    };
  }

  async buildSections(
    ctx: BuildContext,
    sections?: SectionKey[],
  ): Promise<ReportTable[]> {
    const wanted = sections?.length ? sections : DEFAULT_SECTIONS;
    const ordered = SECTION_KEYS.filter((key) => wanted.includes(key));

    return Promise.all(ordered.map((key) => this.builders[key].build(ctx)));
  }
}
