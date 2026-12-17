# Bab 2 — Detil Fitur

> Tiap fitur punya **dua lapis**:
> - **Untuk landing / marketing / konten**: bahasa non-teknis, hanya klaim yang didukung kode. Bahan mentah, bukan copy final.
> - **Detail teknis**: endpoint/command, tabel, file, alur.
>
> Status fitur: `aktif` = ada di kode · `sebagian` = ada tapi ada catatan · `rencana` = belum ada.
> Oleh: Claude Code × riziyan · 2026-12-17 · diverifikasi: baca kode (controller, schema, konstanta) + timeline Bab 8. **Belum ada yang diuji jalan di sesi ini.**
>
> Semua endpoint berprefix `/cteapi/v1/`. Role: `OWNER` > `ADMIN` > `STAFF`; `DEV` = developer; superadmin = role platform.
> Sisi UI ada di repo lain (coteadmin); bab ini hanya memastikan **backend**-nya ada.

## Ringkasan batas (untuk copy plan / harga)

| Hal | Nilai di kode | Catatan |
|---|---|---|
| Paket langganan | enum `FREE` / `PAID` / `RIZIYAN` di `apps.plan` | **Belum dipakai di mana pun** — tidak ada batas/fitur yang dibedakan per paket. Semua tenant dapat semua fitur. |
| Tipe usaha | `JASA`, `FNB`, `RETAIL`, `PERSONAL`, `OTHER` | Mempengaruhi section export, tools bot, isi laporan harian |
| Lampiran | maks 15 MB; JPG, PNG, WEBP, PDF | `attachments.controller.ts` |
| Daftar data per halaman | maks 100 baris (default 50) | `pagination.dto.ts` |
| Rate limit login | 10×/menit (login, Google), 20×/menit (refresh) | `auth.controller.ts` |
| Rate limit global | 3100 request / 30 dtk | `app.module.ts` |
| Bot AI WhatsApp | 10 pesan/menit, 200/hari per pengirim; maks 3 antre; ingat 8 pesan terakhir, lupa setelah 30 menit diam | `agent-guard.service.ts`, `conversation-memory.service.ts` |
| Bahasa laporan export | Indonesia & Inggris | setting `language` |
| Laporan harian | tiap 07:00 (zona `APP_TIMEZONE`) | hanya di production |
| Kanal notifikasi | Web push, Telegram, WhatsApp | WA butuh Evolution API self-host |

---

## A. Usaha, tim & akses

## F-001 · Banyak usaha dalam satu akun
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Satu akun bisa mengelola beberapa usaha sekaligus — laundry, warung, toko, atau keuangan pribadi — masing-masing datanya terpisah.
- Manfaat: Pemilik dengan lebih dari satu usaha tidak perlu banyak aplikasi.
- Batasan: Pendaftaran usaha baru lewat pengajuan yang disetujui admin CoTE (bukan langsung jadi).

**Detail teknis**
- Endpoint: `POST apps`, `POST apps/self-serve`, `GET apps/me`, `GET users/me/apps`, `POST app-submissions` (+ `me`, `pending`, `:id/approve|reject|admin-url`)
- Tabel: `apps`, `user_apps`, `app_submissions`
- Alur: user mengajukan (nama, tipe usaha, deskripsi) → superadmin approve → app dibuat, pengaju jadi OWNER.
- Catatan: isolasi data per tenant lewat `appId` dari API key — belum diaudit (lihat Bab 3 "Belum diaudit").

## F-002 · Tim & peran (Owner / Admin / Staf)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Ajak karyawan bergabung, atur siapa boleh melihat dan mengubah apa.
- Manfaat: Staf bisa mencatat order & kas tanpa melihat laporan keuangan penuh.
- Batasan: Hanya 3 tingkat peran, belum bisa atur izin per fitur.

**Detail teknis**
- Endpoint: `POST apps/join` (kode gabung / API key), `POST apps/:appId/invite` (email), `GET apps/:appId/invites`, `GET apps/:appId/members`, `PUT .../members/:id/approve`, `DELETE .../members/:id`; `team-members` (POST, GET) untuk staf tanpa akun login
- Tabel: `user_apps` (status `PENDING/ACTIVE/REJECTED`), `app_invites`, `team_members`
- Contoh pembatasan: staf hanya melihat transaksi yang ia catat sendiri; laporan laba/pengeluaran hanya OWNER/ADMIN.

## F-003 · Login & keamanan akun
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Masuk dengan Google atau email & kata sandi.
- Batasan: Belum ada lupa-password/verifikasi email di backend (tidak terlihat endpoint-nya).

**Detail teknis**
- Endpoint: `POST auth/login`, `auth/google`, `auth/refresh`, `auth/logout`, `GET auth/membership`
- Tabel: `users`, `refresh_tokens`; password bcrypt; token kedaluwarsa dibersihkan cron tengah malam (`token-cleanup.service.ts`)
- Klien aplikasi wajib header `x-api-key` (per usaha) + JWT Bearer.

## F-004 · API key per usaha
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Sambungkan CoTE ke aplikasi atau AI lain dengan kunci akses yang bisa dicabut kapan saja.

**Detail teknis**
- Endpoint: `POST api-keys` (OWNER), `GET api-keys`, `DELETE api-keys/:id`
- Tabel: `api_keys` (`key_hash`, `key_prefix`, `role` null/`AGENT` = baca-saja, `last_used_at`, `revoked_at`)
- Catatan: kolom `key` plaintext masih ada + `apps.api_key` legacy (IMP hardening, Bab 4).

---

## B. Operasional harian

## F-005 · Katalog item & layanan
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Daftar layanan (cuci kiloan, express) atau barang (menu, produk) lengkap dengan harga dan modal per item.
- Manfaat: Laba kotor per transaksi terhitung otomatis dari modal (HPP).
- Batasan: **Belum ada stok barang** (jumlah tersedia tidak dilacak).

**Detail teknis**
- Endpoint: `items` (POST, GET, GET :id, PUT :id, DELETE :id = soft delete)
- Tabel: `items` (`type` SERVICE/GOOD, `price`, `cogs`, `sku`, `category`, `unit`, `metadata` mis. `estimatedDays`)

## F-006 · Pesanan (order) dengan alur status
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Catat pesanan, pantau dari diterima → diproses → siap → selesai, lengkap dengan tenggat dan nota.
- Manfaat: Tahu pesanan mana yang telat, mana yang belum dibayar.
- Batasan: Satu pesanan = satu metode bayar.

**Detail teknis**
- Endpoint: `orders` (POST, GET dengan filter), `GET orders/active` (urut tenggat), `GET :id`, `GET :id/receipt` (data nota), `GET :id/timeline`, `PATCH :id/status`, `PATCH :id/pay`
- Tabel: `orders`, `order_items`, `doc_counters`, `tracking_words`
- Status: `PENDING, RECEIVED, IN_PROCESS, READY, DONE, CANCELLED`; transisi dijaga state machine, fase bisa diatur per usaha (setting `order_flow`, default IN_PROCESS + READY)
- Bisa bayar nanti (`UNPAID` → `PAID`), pakai promo, tautkan pelanggan, backdate (timeline Juli).

## F-007 · Lacak pesanan untuk pelanggan
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Pelanggan cek status cucian/pesanan sendiri lewat link, tanpa login, dan bisa dapat notifikasi saat siap.
- Manfaat: Mengurangi chat "udah selesai belum?".

**Detail teknis**
- Endpoint publik: `GET orders/track/:orderNumber`, `GET orders/track-token/:trackingToken`, `POST orders/track-token/:token/subscribe` (web push), dibatasi 10×/menit
- Tabel: `push_subscriptions`; file `notifications/push-sender.service.ts`

## F-008 · Kirim update pesanan via WhatsApp
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode + timeline (dites 30 Sep)

**Untuk landing/marketing**
- Ringkasan: Kabari pelanggan otomatis lewat WhatsApp saat pesanan siap atau selesai — dari nomor WA usaha sendiri.
- Batasan: Perlu menghubungkan WhatsApp usaha (scan QR). Tidak dijamin bebas blokir WhatsApp.

**Detail teknis**
- Otomatis: status READY & DONE bila setting `wa_auto_send_order_status` = true (default mati); manual: `POST orders/:id/send-whatsapp`
- Template pesan: `common/templates/message-templates.ts`; kirim lewat `whatsapp.channel.ts` (Evolution API)

## F-009 · Data pelanggan
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Simpan pelanggan (nomor HP, alamat, tanggal lahir, catatan), cari cepat lewat nomor HP, lihat siapa pelanggan terbaik.
- Batasan: Poin loyalitas **belum** berjalan (lihat "Fitur yang belum ada").

**Detail teknis**
- Endpoint: `customers` (CRUD), `GET customers/search/phone`
- Tabel: `customers` (unik per usaha + nomor HP; gender, tanggal lahir, alamat sampai kode pos, `tags`)
- Laporan terkait: `reports/top-customers`, `reports/customer-demographics`

## F-010 · Promo & diskon
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Buat promo persen atau potongan harga, untuk semua item, item tertentu, atau pelanggan tertentu — dan lihat berapa biaya promonya.

**Detail teknis**
- Endpoint: `promos` (CRUD, DELETE = nonaktif), `POST promos/check`; laporan `reports/promo-budget`
- Tabel: `promos` (`PERCENTAGE/NOMINAL`, scope `ALL/SPECIFIC_ITEMS/SPECIFIC_CUSTOMERS`), `promo_usages`

---

## C. Keuangan

## F-011 · Buku kas (pemasukan & pengeluaran)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Catat semua uang masuk dan keluar dengan kategori yang jelas: penjualan, biaya operasional, belanja bahan, beli aset, modal, pinjaman.
- Manfaat: Laporan laba rugi dan arus kas terbentuk sendiri dari catatan harian.
- Batasan: Transaksi tidak bisa diedit (hanya dihapus dengan alasan, lalu catat ulang).

**Detail teknis**
- Endpoint: `transactions` (POST, GET, GET :id, `PATCH :id/pay`, DELETE :id dengan alasan; OWNER/ADMIN)
- Tabel: `transactions`, `transaction_items` (rincian belanja bahan)
- Kategori: `SALES, EXPENSE, FUND_IN, FUND_OUT, OTHER, ADJUSTMENT, CAPEX, INVENTORY_PURCHASE, LOAN_OUT, LOAN_IN`; pengelompokan di `common/constants/transaction-categories.constant.ts`
- Bisa bayar nanti (piutang/utang), lampiran foto/PDF (F-013).

## F-012 · Bahan baku
> Oleh: Claude Code × riziyan · 2026-12-17 · status: sebagian · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Daftar bahan (deterjen, bahan makanan) untuk mencatat belanja bahan secara rinci.
- Batasan: Hanya katalog + riwayat belanja; **tidak ada sisa stok**. Jangan klaim "manajemen stok".

**Detail teknis**
- Endpoint: `raw-materials` (POST, GET, PUT :id); dipakai di `transaction_items.raw_material_id`

## F-013 · Lampiran bukti (foto/PDF)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Simpan foto nota atau bukti transfer langsung di catatan.

**Detail teknis**
- Endpoint: `attachments` (POST, GET, `:id/download`, `:id/view`, DELETE); maks 15 MB, JPG/PNG/WEBP/PDF; disimpan di disk (`ATTACHMENTS_DIR`)
- Tabel: `attachments`

## F-014 · Aset & penyusutan
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Catat mesin cuci, kulkas, atau peralatan; biaya penyusutannya otomatis masuk ke laba rugi.

**Detail teknis**
- Endpoint: `assets` (POST, GET, DELETE = berhenti disusutkan); laporan `reports/depreciation-detail`
- Tabel: `assets`

## F-015 · Tutup kas (cash closing)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode + timeline (29 Sep)

**Untuk landing/marketing**
- Ringkasan: Cocokkan uang di laci/rekening dengan catatan sistem per metode bayar, lalu kunci periodenya supaya tidak diubah diam-diam.
- Manfaat: Selisih kas ketahuan; perubahan setelah dikunci tercatat dengan alasan.
- Batasan: Belum per shift (desain sudah siap, lihat Bab 4).

**Detail teknis**
- Endpoint: `GET cash-closings/preview`, `POST cash-closings`, `GET cash-closings`
- Tabel: `cash_closings` (`period_start/end`, `lines` jsonb expected vs actual per metode, `has_override_after_lock`)
- Hapus transaksi dalam periode terkunci wajib alasan (`transactions.service.ts`). Keputusan → DEC cash-closing (Bab 4).

## F-016 · Pinjaman & keuangan pribadi
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode + timeline (Okt)

**Untuk landing/marketing**
- Ringkasan: Mode keuangan pribadi: catat pemasukan, pengeluaran, dan uang yang dipinjam/dipinjamkan ke teman — lengkap dengan sisa per orang.
- Batasan: Mode pribadi tidak punya pesanan/item/promo.

**Detail teknis**
- Tipe usaha `PERSONAL`; kategori `LOAN_OUT/LOAN_IN` dengan `transactions.customer_id` sebagai kontak
- Endpoint: `reports/loan-balances`; export section `cash-summary, ledger, loans, payment-methods` (`export/section-profiles.ts`)

---

## D. Laporan

## F-017 · Laporan & dashboard
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Omzet, laba bersih, item terlaris, tren penjualan, arus kas, pengeluaran per kategori, metode bayar, pelanggan terbaik, aktivitas staf, sampai pesanan yang terlalu lama dikerjakan.
- Manfaat: Pemilik tahu kondisi usaha tanpa hitung manual.

**Detail teknis**
- Endpoint `reports/…`: `overview, summary, net-profit, sales-trend, top-items, top-customers, customer-demographics, payment-methods, payment-method-breakdown, status-breakdown, staff-dashboard, staff-activity, expense-summary, expense-by-category, income-by-category, cash-flow-trend, transaction-detail, depreciation-detail, adjustments, loan-balances, promo-budget, order-duration-anomalies, tables`
- Staf hanya akses sebagian (overview, tren, item terlaris, dashboard staf).
- Omzet dihitung akrual — satu definisi di layar, export, dan bot (timeline 10 Okt).

## F-018 · Export laporan Excel & PDF
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Unduh laporan rapi berlogo usaha sendiri — pilih bagian yang perlu: ringkasan, laba rugi, buku kas, piutang, penyusutan, dan lainnya. Bahasa Indonesia atau Inggris.

**Detail teknis**
- Endpoint: `GET reports/export/sections`, `GET reports/export` (`format=xlsx|pdf`)
- Section: `summary, sales, income, expense, profit-loss, cash-summary, ledger, receivables, depreciation, payment-methods, top-items, loans` (`reports/export/*.builder.ts`)
- Branding dari `report-theme.util.ts`; profil section per tipe usaha (`section-profiles.ts`)
- Catatan: `reports-excel.service.ts` lama masih ada sebagai dead code (Bab 3).

## F-019 · Laporan harian otomatis (Telegram & WhatsApp)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode + timeline

**Untuk landing/marketing**
- Ringkasan: Setiap pagi jam 7, pemilik menerima ringkasan kemarin: pesanan, yang belum dibayar, uang masuk-keluar, item terlaris — dibandingkan minggu lalu.
- Manfaat: Tidak perlu buka aplikasi untuk tahu kondisi usaha.
- Batasan: Hari tanpa aktivitas dilewati.

**Detail teknis**
- Cron `0 7 * * *` + job tiap 10 menit di `daily-report-scheduler.service.ts` (hanya production)
- Telegram (HTML) via `telegram_chat_id`; WhatsApp via `whatsapp_instance_name` + nomor laporan; varian PERSONAL berbasis arus kas
- Versi AI (F-021) bila `ai_briefing_enabled`, jatuh ke template bila AI gagal.

---

## E. Bot & AI

## F-020 · Bot Telegram pemilik
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Kelola notifikasi dan minta laporan dari Telegram; satu chat bisa untuk beberapa usaha.

**Detail teknis**
- Hubungkan: `POST notification-channels/link-code` → kirim kode ke bot; putus: `POST notification-channels/unlink` atau `/unlink`
- Command: `/usaha, /laporan [kemarin], /ping, /help, /waconnect, /wadisconnect, /waauto on|off, /wareportto <nomor>, /watest, /unlink` (`common/commands/command-registry.ts`, `telegram-webhook.controller.ts`)
- Hanya pemilik chat terdaftar (`telegram_admin_user_id`) yang boleh command sensitif; aksi tercatat di audit log.

## F-021 · Asisten AI via WhatsApp
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode + timeline (go-live 8 Okt)

**Untuk landing/marketing**
- Ringkasan: Tanya kondisi usaha lewat WhatsApp dengan bahasa sehari-hari — "omzet minggu ini berapa?", "pesanan mana yang belum diambil?" — dijawab dari data asli.
- Manfaat: Laporan tanpa buka aplikasi; briefing pagi ditulis AI.
- Batasan: Hanya untuk nomor pemilik yang didaftarkan; hanya **membaca** data (tidak bisa mengubah); pesan perlu diawali `/cote` (bisa diatur); bukan untuk melayani pelanggan.

**Detail teknis**
- Webhook: `POST webhooks/whatsapp/:token`; runner `agent-runner.service.ts`, LLM OpenAI-compatible (`llm.service.ts`)
- 29 tools in-process (`agent-tools.service.ts`): 21 laporan + order/transaksi/audit + `report_missing_data` (log pertanyaan tak terjawab)
- Setting: `owner_whatsapp_number` (boleh banyak), `agent_trigger_prefix`, `ai_briefing_enabled`; batas di tabel "Ringkasan batas"
- Data pribadi (mis. nomor HP pelanggan) disaring (`redact.util.ts`).

## F-022 · Integrasi AI eksternal (Hermes, MCP)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Data usaha bisa dibaca asisten AI lain (mis. Claude, OpenWebUI) lewat kunci baca-saja.

**Detail teknis**
- `GET agent-context` (konteks usaha untuk AI), `POST agent/webhook/test`; webhook keluar ke Hermes (`hermes_webhook_*`, host di-allowlist)
- API key role `AGENT`; server MCP ada di repo terpisah `cotebek-mcp` (key per request)

---

## F. Lain-lain

## F-023 · Riwayat aktivitas (audit log)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Setiap perubahan penting tercatat: siapa, kapan, apa yang diubah.
- Manfaat: Aman memberi akses ke karyawan.

**Detail teknis**
- Endpoint: `GET audit-logs` (OWNER/ADMIN, filter tanggal/aksi); tabel `audit_logs`; `common/services/audit.service.ts`; secret di-redaksi.

## F-024 · Pengaturan & branding usaha
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Nama, logo, warna, alamat, jam buka, zona waktu, dan bahasa usaha — tampil di nota dan laporan.

**Detail teknis**
- Endpoint: `app-settings` (GET, GET :key, POST, POST bulk, DELETE :key); publik: `public/branding`, `public/branding-theme`, `public/logo`
- Tabel: `app_settings` (key-value jsonb); daftar key di `common/constants/settings.constant.ts`

## F-025 · Masukan produk (feedback)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing**
- Ringkasan: Staf bisa memberi masukan ke pemilik secara anonim; semua pengguna bisa memberi masukan ke tim CoTE.

**Detail teknis**
- Endpoint: `product-feedback` (POST, `mine`, `business`, `:id/status`); admin: `product-feedback/cote`, `:id/reveal` (alasan wajib), `gform` (dari Google Form, header `x-feedback-key`)
- Tabel: `product_feedback`

## F-026 · Alat admin platform (internal)
> Oleh: Claude Code × riziyan · 2026-12-17 · status: aktif · diverifikasi: baca kode

**Untuk landing/marketing** — tidak untuk dipasarkan (internal).

**Detail teknis**
- `GET platform-stats`, `GET admin/role-map` (peta role semua endpoint), persetujuan `app-submissions`, `GET health`

---

## Fitur yang belum ada (jangan ditulis di marketing)
- **Batas per paket langganan / billing** — enum paket ada, tidak dipakai.
- **Stok barang/bahan** — tidak ada jumlah tersedia.
- **Poin loyalitas** — kolom `customers.loyalty_points` ada, tidak dipakai kode.
- **Pajak (PPN)** — setting `tax_rate`/`tax_enabled` ada, tidak dipakai kode.
- **Edit transaksi** — hanya hapus + catat ulang.
- **Shift kasir** di tutup kas.
- **Bot WhatsApp untuk pelanggan** dan **nomor WA pusat CoTE**.
- **Lupa password / verifikasi email**.
- **Customer portal** (akun pelanggan lintas usaha).
- **Asisten AI yang bisa mengubah data** (rencana "drafting", Bab 4).

## Bahan yang masih perlu (untuk landing/marketing)
- [ ] Nama produk final, tagline, target audiens
- [ ] Screenshot / GIF tiap fitur (dari coteadmin)
- [ ] Rencana harga / plan (perlu keputusan + kode pembatas, lihat "Ringkasan batas")
- [ ] Peta jalan fitur berikutnya
- [ ] Konfirmasi fitur di atas memang tampil di UI coteadmin (bab ini hanya memeriksa backend)
