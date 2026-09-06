// cotebek/src/common/utils/report-theme.util.ts
export type ReportThemeInput = {
  businessName?: string | null;
  businessType?: string | null;
  primaryColor?: string | null;
  phone?: string | null;
  websiteUrl?: string | null;
  receiptFooter?: string | null;
};

export type ReportTheme = {
  businessName: string;
  businessType: string;
  footerLine: string;
  colors: {
    primary: string;
    primarySoft: string;
    primaryDark: string;
    primaryDarkSoft: string;
    onPrimary: string;
  };
  ui: UiTheme | null;
};

export type UiThemeTokens = Record<string, string>;

export type UiTheme = {
  light: UiThemeTokens;
  dark: UiThemeTokens;
};

export const BRAND_MARK = 'Powered by CoTE System';

export const DEFAULT_PRIMARY = '#D88900';

export const SEMANTIC: Record<string, string> = {
  blue: '#2563EB',
  blueSoft: '#EFF6FF',
  green: '#059669',
  greenSoft: '#ECFDF5',
  purple: '#7C3AED',
  purpleSoft: '#F5F3FF',
  orange: '#EA580C',
  orangeSoft: '#FFF7ED',
  pink: '#DB2777',
  pinkSoft: '#FDF2F8',
  text: '#0F172A',
  muted: '#64748B',
  subtle: '#334155',
  border: '#D7E0E9',
  surface: '#F1F5F9',
  white: '#FFFFFF',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
};

export function normalizeHex(value?: string | null): string | null {
  if (!value) return null;

  let v = value.trim();
  if (!v) return null;
  if (!v.startsWith('#')) v = `#${v}`;
  if (!/^#[0-9a-fA-F]{6}$/.test(v)) return null;

  return v.toUpperCase();
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) return { h: 0, s: 0, l };

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;

  return { h: h * 60, s, l };
}

function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);

  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };

  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function relativeLuminance(hex: string): number {
  const channel = (v: number) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

  const r = channel(parseInt(hex.slice(1, 3), 16) / 255);
  const g = channel(parseInt(hex.slice(3, 5), 16) / 255);
  const b = channel(parseInt(hex.slice(5, 7), 16) / 255);

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function buildReportTheme(input: ReportThemeInput): ReportTheme {
  const custom = normalizeHex(input.primaryColor);
  const primary = custom ?? DEFAULT_PRIMARY;

  let primaryDark: string;
  let primaryDarkSoft: string;
  let primarySoft: string;

  if (custom) {
    const { h, s } = hexToHsl(custom);
    const sat = Math.min(s, 0.65);

    primaryDark = hslToHex(h, sat, 0.16);
    primaryDarkSoft = hslToHex(h, sat, 0.22);
    primarySoft = hslToHex(h, Math.min(s, 0.9), 0.93);
  } else {
    primaryDark = '#0A192F';
    primaryDarkSoft = '#10233D';
    primarySoft = '#FFF4D6';
  }

  const onPrimary = relativeLuminance(primary) > 0.4 ? '#0F172A' : '#FFFFFF';

  const footerLine = [input.phone, input.websiteUrl]
    .map((v) => v?.trim())
    .filter((v): v is string => !!v)
    .join(' · ');

  return {
    businessName: input.businessName?.trim() || 'CoTE System',
    businessType: input.businessType?.trim() || 'JASA',
    footerLine,
    colors: { primary, primarySoft, primaryDark, primaryDarkSoft, onPrimary },
    ui: custom ? buildUiTheme(custom) : null,
  };
}

export function toArgb(hex: string): string {
  return `FF${hex.replace('#', '')}`.toUpperCase();
}

export function buildUiTheme(primaryHex: string): UiTheme {
  const { h, s, l } = hexToHsl(primaryHex);
  const sat = Math.min(s, 0.85);
  const clamp = (v: number, min: number, max: number) =>
    Math.min(max, Math.max(min, v));
  const shade = (lightness: number, saturation = sat) =>
    hslToHex(h, saturation, lightness);

  const onPrimary = relativeLuminance(primaryHex) > 0.4 ? '#0F172A' : '#FFFFFF';

  const darkPrimaryL = clamp(Math.max(l + 0.08, 0.5), 0, 0.62);
  const darkPrimary = shade(darkPrimaryL);
  const darkOnPrimary =
    relativeLuminance(darkPrimary) > 0.4 ? '#0A192F' : '#FFFFFF';

  return {
    light: {
      '--primary': primaryHex,
      '--primary-foreground': onPrimary,
      '--primary-hover': shade(clamp(l - 0.08, 0.25, 0.9)),
      '--primary-active': shade(clamp(l - 0.16, 0.2, 0.85)),
      '--primary-subtle': shade(0.93, Math.min(s, 0.9)),
      '--ring': primaryHex,
      '--accent': shade(0.93, Math.min(s, 0.9)),
      '--accent-foreground': shade(0.3),
      '--accent-hover': shade(0.89, Math.min(s, 0.9)),
      '--accent-active': shade(0.84, Math.min(s, 0.9)),
      '--sidebar-primary': primaryHex,
      '--sidebar-primary-foreground': onPrimary,
      '--sidebar-ring': primaryHex,
      '--sidebar-selected': shade(0.93, Math.min(s, 0.9)),
      '--sidebar-selected-foreground': shade(0.3),
    },
    dark: {
      '--primary': darkPrimary,
      '--primary-foreground': darkOnPrimary,
      '--primary-hover': shade(clamp(darkPrimaryL + 0.07, 0, 0.75)),
      '--primary-active': shade(clamp(darkPrimaryL - 0.06, 0.3, 1)),
      '--primary-subtle': shade(0.18, sat * 0.5),
      '--ring': darkPrimary,
      '--accent': shade(0.22, 0.25),
      '--accent-foreground': '#F8FAFC',
      '--accent-hover': shade(0.27, 0.25),
      '--accent-active': shade(0.18, 0.25),
      '--sidebar-primary': darkPrimary,
      '--sidebar-primary-foreground': darkOnPrimary,
      '--sidebar-ring': darkPrimary,
      '--sidebar-selected': shade(0.2, 0.4),
      '--sidebar-selected-foreground': shade(0.82, 0.65),
    },
  };
}
