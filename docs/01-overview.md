# Bab 1 — Overview

> Oleh: Claude Code × riziyan · 2026-12-04 · diverifikasi: baca kode (`main.ts`, `app.module.ts`, `env.validation.ts`, `schema.ts`, `dual-auth.guard.ts`)

## 1.1 Tujuan
Satu backend untuk banyak aplikasi bisnis kecil (tenant = "app"): pencatatan order & transaksi, stok item/bahan baku, pelanggan, promo, tutup kas, laporan, notifikasi, dan agen AI lewat chat (Telegram/WhatsApp).
**Tidak dicakup:** frontend/klien (repo terpisah, belum dilihat AI).

## 1.2 Arsitektur

```mermaid
flowchart LR
  K[Klien app / web] -->|x-api-key + JWT| API[CoTEBek API /cteapi]
  TG[Telegram] -->|webhook| API
  WA[WhatsApp via Evolution API] -->|webhook| API
  API --> DB[(PostgreSQL)]
  API -->|chat/completions| LLM[LLM OpenAI-compatible]
  API -->|web push / pesan| K
  API -->|webhook HMAC| H[Hermes]
  CRON[Cron internal] --> API
```

## 1.3 Alur utama
**Request API biasa:**
1. Klien kirim `x-api-key` → `DualAuthGuard` hash key, cari di `api_keys` join `apps`; key/app nonaktif → 401.
2. `req.appInfo` = app (tenant), `req.apiKeyInfo` = id/label/role key.
3. Bila ada `Authorization: Bearer <JWT>` valid → `req.user = { id, email }`, selain itu `null` (tidak throw).
4. Service memfilter query berdasarkan app; mutasi dicatat ke `audit_logs`.

**Laporan harian:** cron 07:00 (`daily-report-scheduler.service.ts`) → kirim ringkasan lewat channel notifikasi.

## 1.4 Identitas teknis penting
| Hal | Nilai |
|---|---|
| Global prefix | `/cteapi` |
| Versi API | URI, default `v1` (mis. `/cteapi/v1/orders`) |
| Swagger | `/cteapi/docs` (Basic Auth bila `SWAGGER_USER`/`SWAGGER_PASS` di-set) |
| Port | `PORT` (default 3000) |
| Header auth | `x-api-key`, `Authorization: Bearer` |
| Role (`user_role`) | `DEV`, `OWNER`, `ADMIN`, `STAFF`, `USER` |
| Tipe bisnis (`business_type`) | `JASA`, `FNB`, `RETAIL`, `PERSONAL`, `OTHER` |
| Rate limit | `default` 3100 req/30 dtk (global), `strict` 30 req/30 dtk |
| Timezone cron | `APP_TIMEZONE` (`common/utils/timezone.util.ts`) |

## 1.5 Environment variable (nama saja, **jangan** tulis nilainya)
**Wajib (divalidasi Joi):** `DATABASE_URL`, `JWT_SECRET` (min 32 char), `GOOGLE_CLIENT_ID`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
**Wajib di production:** `ALLOWED_ORIGINS`, `SUPERADMIN_EMAILS`.
**Opsional (divalidasi):** `NODE_ENV`, `PORT`, `SWAGGER_USER`, `SWAGGER_PASS`.
**Dipakai kode tapi tidak divalidasi Joi:** `ATTACHMENTS_DIR`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `OPS_ALERT_TELEGRAM_CHAT_ID`, `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `WHATSAPP_BOT_ENABLED`, `WHATSAPP_WEBHOOK_TOKEN`, `WHATSAPP_DELAY_MIN_MS`, `WHATSAPP_DELAY_MAX_MS`, `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `AGENT_MAX_ROUNDS`, `AGENT_TOTAL_TIMEOUT_MS`, `HERMES_WEBHOOK_ALLOWED_HOSTS`, `FEEDBACK_GFORM_API_KEY`.

## 1.6 Otentikasi & keamanan (ringkas)
- Login Google (`GOOGLE_CLIENT_ID`) → JWT + refresh token (tabel `refresh_token`, `session`); token kedaluwarsa dibersihkan cron tengah malam.
- API key disimpan sebagai **hash** (`api_keys.key_hash`), bisa dicabut (`revoked_at`) dan punya role.
- Superadmin = allowlist email (`SUPERADMIN_EMAILS`) + `superadmin.guard.ts`.
- `helmet`, CORS dibatasi `ALLOWED_ORIGINS`, `ValidationPipe` whitelist, throttler global.

## 1.7 Deploy
Lihat [Bab 6](06-operasional.md).
