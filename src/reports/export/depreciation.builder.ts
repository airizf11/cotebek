// cotebek/src/reports/export/depreciation.builder.ts
import { Injectable } from '@nestjs/common';
import { NetProfitService } from '../net-profit.service';
import { t } from './report-labels';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

@Injectable()
export class DepreciationBuilder implements SectionBuilder {
  key = 'depreciation';

  constructor(private readonly netProfitService: NetProfitService) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const res = await this.netProfitService.getDepreciationBreakdown(
      ctx.appId,
      ctx.startDate,
      ctx.endDate,
    );

    const rows = res.data.map((a) => ({
      name: a.name,
      purchaseDate: a.purchaseDate ? new Date(a.purchaseDate) : null,
      purchaseCost: Number(a.purchaseCost || 0),
      usefulLife: Number(a.usefulLifeMonths || 0),
      depreciation: Number(a.depreciationThisPeriod || 0),
    }));

    return {
      meta: {
        title: t(lang, 'depreciationTitle'),
        note: t(lang, 'depreciationNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'name', label: t(lang, 'assetName'), type: 'text', width: 32 },
        {
          key: 'purchaseDate',
          label: t(lang, 'purchaseDate'),
          type: 'date',
          width: 16,
        },
        {
          key: 'purchaseCost',
          label: t(lang, 'purchaseCost'),
          type: 'currency',
          width: 16,
        },
        {
          key: 'usefulLife',
          label: t(lang, 'usefulLife'),
          type: 'number',
          width: 18,
        },
        {
          key: 'depreciation',
          label: t(lang, 'depreciationPeriod'),
          type: 'currency',
          width: 24,
        },
      ],
      rows,
      numbered: true,
      totals: {
        purchaseCost: rows.reduce((acc, r) => acc + r.purchaseCost, 0),
        depreciation: rows.reduce((acc, r) => acc + r.depreciation, 0),
      },
    };
  }
}
