// cotebek/src/reports/export/section-profiles.ts
import { DEFAULT_SECTIONS, SECTION_KEYS } from './report-builder.service';
import type { SectionKey } from './report-builder.service';

// Bagian laporan yang tersedia dan yang jadi default untuk tiap kelompok tipe usaha.
export interface SectionProfile {
  available: SectionKey[];
  defaults: SectionKey[];
}

export const BUSINESS_SECTIONS: SectionProfile = {
  available: [...SECTION_KEYS],
  defaults: DEFAULT_SECTIONS,
};

export const PERSONAL_SECTIONS: SectionProfile = {
  available: ['cash-summary', 'ledger', 'loans', 'payment-methods'],
  defaults: ['cash-summary', 'ledger'],
};
