# Bab 0 — Ringkasan untuk AI

> Tempel bab ini di awal sesi AI baru. Perbarui tiap ada perubahan besar. Usahakan tidak lebih dari satu halaman.
> Terakhir diperbarui: 2026-12-04 · Oleh: Claude Code × riziyan · diverifikasi: baca kode

## Apa ini
**CoTEBek** — backend API universal multi-tenant untuk usaha kecil (jasa/laundry, FnB, retail, personal): order, transaksi/kas, item & bahan baku, pelanggan, promo, laporan (PDF/Excel), notifikasi (web push, Telegram, WhatsApp), dan agen AI via chat. Satu deployment melayani banyak "app" (tenant).

## Stack
TypeScript · NestJS 11 · PostgreSQL + Drizzle ORM (drizzle-kit untuk migrasi) · Joi (validasi env) · JWT + Google OAuth · pdfkit, exceljs · web-push · @nestjs/schedule (cron) · pnpm 12 · Docker (node:24-alpine) · Node 24.

## Komponen / proses runtime
| Komponen | Entry | Tugas |
|---|---|---|
| API HTTP | `src/main.ts` | Prefix `/cteapi`, versi URI default `v1`, Swagger di `/cteapi/docs` |
| Cron | `@Cron` di `auth/token-cleanup.service.ts`, `notification-channels/daily-report-scheduler.service.ts` | Bersihkan token (tengah malam), laporan harian (07:00), job tiap 10 menit |
| Integrasi luar | `notification-channels/`, `agent/` | Telegram Bot API, WhatsApp (Evolution API), LLM OpenAI-compatible (`/chat/completions`), webhook Hermes |

## Struktur kode
```
src/
  main.ts, app.module.ts   bootstrap & registrasi modul
  database/                schema.ts (semua tabel Drizzle), database.module.ts (token DRIZZLE)
  common/                  guard, decorator, filter, interceptor, DTO, util, audit log, tracking words, env.validation
  auth/                    login (Google/JWT), refresh token, dual-auth guard (x-api-key + JWT), api-key guard
  apps/ api-keys/ app-settings/ app-submissions/ team-members/ users/   tenant & akses
  orders/ transactions/ items/ raw-materials/ customers/ promos/ assets/ attachments/ cash-closings/   bisnis inti
  reports/                 laporan + export PDF/Excel (file terbesar)
  notification-channels/   Telegram, WhatsApp, dispatcher, laporan harian terjadwal
  notifications/           web push
  agent/                   agen AI: runner, tools, memory, LLM service, webhook
  admin-tools/ platform-stats/ product-feedback/ health/
drizzle/                   file migrasi SQL + meta
test/http-tests/           file .http manual (belum ada unit test)
docs/                      dokumentasi ini
```

## Perintah penting
| Tujuan | Perintah |
|---|---|
| Install | `pnpm install` |
| Jalankan dev | `pnpm start:dev` |
| Build | `pnpm build` (output `dist/src/main.js`) |
| Lint / format | `pnpm lint` · `pnpm format` |
| Migrasi DB | `pnpm drizzle-kit generate` lalu `pnpm drizzle-kit migrate` |
| Build image prod | `docker buildx build --platform linux/amd64 -t <user>/cotebek:<versi> --push .` |

## Deploy
Build image amd64 di Mac → push ke Docker Hub → homeserver (Debian, Intel) `docker pull` lalu run. Detail di [Bab 6](06-operasional.md).

## Konvensi kode
- Komentar campur Indonesia/Inggris; baris pertama file berisi path (`// cotebek/src/...`).
- Akses DB via `@Inject(DRIZZLE) db: NodePgDatabase<typeof schema>`; query Drizzle langsung di service.
- Request diautentikasi dengan `x-api-key` (menentukan app/tenant → `req.appInfo`) + JWT Bearer opsional (`req.user`). `@Public()` untuk melewati guard.
- Respons dibungkus global `ResponseInterceptor`; error lewat `HttpExceptionFilter`.
- DTO divalidasi `class-validator` (`whitelist` + `forbidNonWhitelisted`).

## Status terkini (2026-12-04)
- Repo dirapikan: line ending LF, pindah ke pnpm, file backup dihapus, Dockerfile pnpm lolos tes amd64/arm64.
- Belum ada unit test; README root sudah usang (terakhir Juli 2026).
- Langkah berikut: audit teknis `src/` → isi [Bab 3](03-audit.md) & [Bab 4](04-improvement.md).

## Yang belum diketahui / belum dilihat AI
- Frontend/klien yang memakai API ini.
- Isi detail tiap modul (baru struktur & entry yang dibaca).
- Konfigurasi server, reverse proxy, backup DB.

## Aturan untuk AI yang membaca ini
1. **Jangan menebak** skema data, isi file, atau konfigurasi yang belum dilihat. Minta file spesifik (path) dari [Bab 7](07-peta-kode.md).
2. Output edit sebagian file ditulis **gaya diff** (`-` baris dihapus, `+` baris ditambah); blok kode penuh hanya jika hampir seluruh file ditulis ulang.
3. Bahasa balasan: Bahasa Indonesia santai (boleh campur istilah Inggris).
4. Temuan baru → entri di [Bab 3](03-audit.md) dengan ID dan baris meta (oleh / tanggal / status / diverifikasi).
5. Bedakan "baca kode" dari "sudah diuji".
6. Di **akhir sesi**, bila ada perubahan, keputusan, kegagalan, atau hal yang ditunda, tambahkan entri ke [Bab 8](08-timeline.md) sesuai format di sana.
7. **Jangan pernah membaca atau menampilkan `.env`** atau nilai secret apa pun.
