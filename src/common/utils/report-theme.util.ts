// cotebek/src/common/utils/report-theme.util.ts
export type ReportThemeInput = {
  businessName?: string | null;
  businessType?: string | null;
  primaryColor?: string | null;
  uiColor?: string | null;
  uiThemePreset?: string | null;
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

export const UI_THEME_PRESETS: Record<string, UiTheme> = {
  playful: {
    light: {
      '--background': '#fff0f6',
      '--foreground': '#4a0e2b',
      '--card': '#ffffff',
      '--card-foreground': '#4a0e2b',
      '--primary': '#ec4899',
      '--primary-foreground': '#ffffff',
      '--primary-hover': '#db2777',
      '--primary-active': '#be185d',
      '--primary-subtle': '#fce7f3',
      '--secondary': '#fbcfe8',
      '--secondary-foreground': '#831843',
      '--muted': '#fdf2f8',
      '--muted-foreground': '#9d174d',
      '--accent': '#fce7f3',
      '--accent-foreground': '#831843',
      '--border': '#fbcfe8',
      '--ring': '#ec4899',
      '--chart-1': '#ec4899',
      '--chart-2': '#8b5cf6',
      '--chart-3': '#06b6d4',
      '--chart-4': '#f59e0b',
      '--chart-5': '#10b981',
      '--sidebar': '#fdf2f8',
      '--sidebar-foreground': '#4a0e2b',
      '--sidebar-primary': '#ec4899',
      '--sidebar-primary-foreground': '#ffffff',
      '--sidebar-accent': '#fbcfe8',
      '--sidebar-accent-foreground': '#831843',
      '--sidebar-border': '#fbcfe8',
      '--sidebar-selected': '#fce7f3',
      '--sidebar-selected-foreground': '#831843',
    },
    dark: {
      '--background': '#2a0a18',
      '--foreground': '#fce7f3',
      '--card': '#3d1226',
      '--card-foreground': '#fce7f3',
      '--primary': '#f9a8d4',
      '--primary-foreground': '#500724',
      '--primary-hover': '#f472b6',
      '--primary-active': '#ec4899',
      '--primary-subtle': '#4a0e2b',
      '--secondary': '#4a0e2b',
      '--secondary-foreground': '#fbcfe8',
      '--muted': '#3d1226',
      '--muted-foreground': '#f0abcf',
      '--accent': '#4a0e2b',
      '--accent-foreground': '#fce7f3',
      '--border': '#5c1a35',
      '--ring': '#f9a8d4',
      '--chart-1': '#f9a8d4',
      '--chart-2': '#c4b5fd',
      '--chart-3': '#67e8f9',
      '--chart-4': '#fcd34d',
      '--chart-5': '#6ee7b7',
      '--sidebar': '#22040f',
      '--sidebar-foreground': '#fce7f3',
      '--sidebar-primary': '#f9a8d4',
      '--sidebar-primary-foreground': '#500724',
      '--sidebar-accent': '#4a0e2b',
      '--sidebar-accent-foreground': '#fce7f3',
      '--sidebar-border': '#5c1a35',
      '--sidebar-selected': '#4a0e2b',
      '--sidebar-selected-foreground': '#fbcfe8',
    },
  },
  bold: {
    light: {
      '--background': '#f5f3ff',
      '--foreground': '#2e1065',
      '--card': '#ffffff',
      '--card-foreground': '#2e1065',
      '--primary': '#7c3aed',
      '--primary-foreground': '#ffffff',
      '--primary-hover': '#6d28d9',
      '--primary-active': '#5b21b6',
      '--primary-subtle': '#ede9fe',
      '--secondary': '#ddd6fe',
      '--secondary-foreground': '#4c1d95',
      '--muted': '#f4f2ff',
      '--muted-foreground': '#5b21b6',
      '--accent': '#ede9fe',
      '--accent-foreground': '#4c1d95',
      '--border': '#ddd6fe',
      '--ring': '#7c3aed',
      '--chart-1': '#7c3aed',
      '--chart-2': '#2563eb',
      '--chart-3': '#db2777',
      '--chart-4': '#ea580c',
      '--chart-5': '#059669',
      '--sidebar': '#f4f2ff',
      '--sidebar-foreground': '#2e1065',
      '--sidebar-primary': '#7c3aed',
      '--sidebar-primary-foreground': '#ffffff',
      '--sidebar-accent': '#ddd6fe',
      '--sidebar-accent-foreground': '#4c1d95',
      '--sidebar-border': '#ddd6fe',
      '--sidebar-selected': '#ede9fe',
      '--sidebar-selected-foreground': '#4c1d95',
    },
    dark: {
      '--background': '#1a0a30',
      '--foreground': '#ede9fe',
      '--card': '#281246',
      '--card-foreground': '#ede9fe',
      '--primary': '#a78bfa',
      '--primary-foreground': '#2e1065',
      '--primary-hover': '#c4b5fd',
      '--primary-active': '#8b5cf6',
      '--primary-subtle': '#3b0764',
      '--secondary': '#3b0764',
      '--secondary-foreground': '#ddd6fe',
      '--muted': '#281246',
      '--muted-foreground': '#c4b5fd',
      '--accent': '#3b0764',
      '--accent-foreground': '#ede9fe',
      '--border': '#3f2166',
      '--ring': '#a78bfa',
      '--chart-1': '#a78bfa',
      '--chart-2': '#60a5fa',
      '--chart-3': '#f472b6',
      '--chart-4': '#fb923c',
      '--chart-5': '#34d399',
      '--sidebar': '#150826',
      '--sidebar-foreground': '#ede9fe',
      '--sidebar-primary': '#a78bfa',
      '--sidebar-primary-foreground': '#2e1065',
      '--sidebar-accent': '#3b0764',
      '--sidebar-accent-foreground': '#ede9fe',
      '--sidebar-border': '#3f2166',
      '--sidebar-selected': '#3b0764',
      '--sidebar-selected-foreground': '#ddd6fe',
    },
  },
  mono: {
    light: {
      '--background': '#fafafa',
      '--foreground': '#18181b',
      '--card': '#ffffff',
      '--card-foreground': '#18181b',
      '--primary': '#18181b',
      '--primary-foreground': '#ffffff',
      '--primary-hover': '#27272a',
      '--primary-active': '#3f3f46',
      '--primary-subtle': '#f4f4f5',
      '--secondary': '#e4e4e7',
      '--secondary-foreground': '#18181b',
      '--muted': '#f4f4f5',
      '--muted-foreground': '#52525b',
      '--accent': '#f4f4f5',
      '--accent-foreground': '#18181b',
      '--border': '#e4e4e7',
      '--ring': '#18181b',
      '--chart-1': '#52525b',
      '--chart-2': '#71717a',
      '--chart-3': '#a1a1aa',
      '--chart-4': '#3f3f46',
      '--chart-5': '#27272a',
      '--sidebar': '#f4f4f5',
      '--sidebar-foreground': '#18181b',
      '--sidebar-primary': '#18181b',
      '--sidebar-primary-foreground': '#ffffff',
      '--sidebar-accent': '#e4e4e7',
      '--sidebar-accent-foreground': '#18181b',
      '--sidebar-border': '#e4e4e7',
      '--sidebar-selected': '#e4e4e7',
      '--sidebar-selected-foreground': '#18181b',
    },
    dark: {
      '--background': '#09090b',
      '--foreground': '#f4f4f5',
      '--card': '#18181b',
      '--card-foreground': '#f4f4f5',
      '--primary': '#e4e4e7',
      '--primary-foreground': '#18181b',
      '--primary-hover': '#d4d4d8',
      '--primary-active': '#a1a1aa',
      '--primary-subtle': '#27272a',
      '--secondary': '#27272a',
      '--secondary-foreground': '#e4e4e7',
      '--muted': '#18181b',
      '--muted-foreground': '#a1a1aa',
      '--accent': '#27272a',
      '--accent-foreground': '#f4f4f5',
      '--border': '#27272a',
      '--ring': '#e4e4e7',
      '--chart-1': '#a1a1aa',
      '--chart-2': '#d4d4d8',
      '--chart-3': '#71717a',
      '--chart-4': '#52525b',
      '--chart-5': '#3f3f46',
      '--sidebar': '#09090b',
      '--sidebar-foreground': '#f4f4f5',
      '--sidebar-primary': '#e4e4e7',
      '--sidebar-primary-foreground': '#18181b',
      '--sidebar-accent': '#27272a',
      '--sidebar-accent-foreground': '#f4f4f5',
      '--sidebar-border': '#27272a',
      '--sidebar-selected': '#27272a',
      '--sidebar-selected-foreground': '#f4f4f5',
    },
  },
};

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

  const uiColor = normalizeHex(input.uiColor) ?? custom;
  const preset = input.uiThemePreset
    ? UI_THEME_PRESETS[input.uiThemePreset]
    : null;

  let ui: UiTheme | null;
  if (preset) {
    // Preset ngasih token "vibe" (background/card/secondary/muted/border/chart/sidebar
    // background), tapi token primary/brand-family selalu ikut warna brand resmi
    // (primaryColor), bukan preset atau custom ui color - jadi tombol/state aktif/aksen
    // logo tetep konsisten kepake warna brand apapun tema yang dipilih.
    const brandUi = buildUiTheme(primary);
    ui = {
      light: { ...preset.light, ...brandUi.light },
      dark: { ...preset.dark, ...brandUi.dark },
    };
  } else {
    ui = uiColor ? buildUiTheme(uiColor) : null;
  }

  return {
    businessName: input.businessName?.trim() || 'CoTE System',
    businessType: input.businessType?.trim() || 'JASA',
    footerLine,
    colors: { primary, primarySoft, primaryDark, primaryDarkSoft, onPrimary },
    // ui: preset ?? (uiColor ? buildUiTheme(uiColor) : null),
    ui,
  };
}

export function toArgb(hex: string): string {
  return `FF${hex.replace('#', '')}`.toUpperCase();
}
