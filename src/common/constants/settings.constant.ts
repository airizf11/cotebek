// cotebek/src/common/constants/settings.constant.ts
export const SETTINGS_KEYS = {
  // Business
  BUSINESS_TYPE: 'business_type', // 'laundry' | 'fnb' | 'retail'
  BUSINESS_NAME: 'business_name',
  BUSINESS_ADDRESS: 'business_address',
  BUSINESS_PHONE: 'business_phone',
  BUSINESS_HOURS: 'business_hours', // { open: '08:00', close: '21:00' }

  // Finance
  CURRENCY: 'currency', // 'IDR'
  TAX_RATE: 'tax_rate', // 0.11
  TAX_ENABLED: 'tax_enabled', // true | false

  // Localization
  TIMEZONE: 'timezone', // 'Asia/Jakarta'
  LANGUAGE: 'language',

  // Contacts
  OWNER_WHATSAPP_NUMBER: 'owner_whatsapp_number',
  REPORT_WHATSAPP_NUMBER: 'report_whatsapp_number',

  // Laundry-specific
  DEFAULT_DUE_DAYS: 'default_due_days', // 2 (hari)
  EXPRESS_DUE_HOURS: 'express_due_hours', // 6 (jam)
  MINIMUM_WEIGHT_KG: 'minimum_weight_kg', // 3
  WEIGHT_UNIT: 'weight_unit', // 'kg'

  // Receipt
  RECEIPT_FOOTER: 'receipt_footer',

  // Dashboard
  DASHBOARD_WINDOW_DAYS: 'dashboard_window_days',

  // Agent / Integrasi AI
  HERMES_WEBHOOK_URL: 'hermes_webhook_url',
  HERMES_WEBHOOK_HMAC_SECRET: 'hermes_webhook_hmac_secret',
  HERMES_WEBHOOK_ENABLED: 'hermes_webhook_enabled',
  AI_BRIEFING_ENABLED: 'ai_briefing_enabled',
  AGENT_TRIGGER_PREFIX: 'agent_trigger_prefix',
  AGENT_BRIEFING_HINT_DAYS: 'agent_briefing_hint_days',
} as const;

export type SettingsKey = (typeof SETTINGS_KEYS)[keyof typeof SETTINGS_KEYS];
