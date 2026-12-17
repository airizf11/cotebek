# Bab 8 — Timeline

> Log kronologis **append-only** (entri terbaru di bawah): apa yang terjadi tiap sesi/hari kerja, termasuk yang tidak punya ID: kegagalan, hal yang ditunda, dan yang dibahas tapi belum dibangun. Keadaan *sekarang* ada di Bab 3 dan 4; di sini hanya sejarahnya.
> Tidak disertakan di bundle topik mana pun kecuali `timeline` (lihat [Bab 7](07-peta-kode.md)).

## Format

```md
## YYYY-MM-DD · <alat> × <manusia>
- [tipe] <satu kalimat: apa, di mana, kenapa> (ID-yang-terkait)
```

| Tipe | Dipakai untuk |
|---|---|
| `dibuat` | sesuatu yang baru ditambahkan (fitur, file, bab, script) |
| `diubah` | perubahan atau koreksi pada yang sudah ada (termasuk koreksi temuan) |
| `diperbaiki` | bug/temuan yang diselesaikan (sertakan `AUD-xxx`) |
| `keputusan` | keputusan desain (sertakan `DEC-xxx`) |
| `gagal` | sesuatu yang gagal (deploy, job, integrasi) beserta penyebab bila diketahui |
| `ditunda` | sengaja ditunda + alasannya |
| `dibahas` | dibicarakan tapi belum dikerjakan |
| `rencana` | rencana / langkah berikutnya yang disebut saat itu (untuk grafik rencana → selesai) |

Aturan:
- Satu entri = satu baris, diawali tag tipe. Satu sesi AI = satu heading tanggal.
- Rujuk ID (`F-`, `AUD-`, `IMP-`, `DEC-`) di akhir baris; jangan menyalin isi entri tersebut.
- Jangan menulis secret.
- Jangan menghapus atau menulis ulang entri lama; koreksi = entri baru bertag `diubah`.

Untuk visualisasi (regex): heading `^## (\d{4}-\d{2}-\d{2}) · (.+)$` · entri `^- \[(\w+)\] (.+)$` · ID `\b(F|AUD|IMP|DEC)-\d{3}\b`.

## Log

> Entri 2026-04-06 s.d. 2026-10-12 dan 2026-10-29 **diimpor 2026-12-05** (Claude Code × riziyan) dari: (A) memory Claude Chat `cote-timeline` — komentar `<!-- raw:N -->` = nomor baris di salinan asli lokal `.tools/timeline-sources/cote-timeline-raw-backup.md` (tidak di repo); (B) `git log` — ditandai `(git <hash>)`. Nama tenant klien disamarkan. Label `(coteadmin)`/`(cotebek-mcp)`/`(coteweb)` = repo lain; tanpa label = cotebek.
> Celah tanpa catatan: 13–18 Okt, 30 Okt – 3 Des 2026.

## 2026-04-06 · git × riziyan
- [dibuat] Commit pertama, "1st stable so far, need much improves" (git 97c573a)

## 2026-04-08 · git × riziyan
- [dibuat] auditLogs baru, handledBy baru; perbaikan security & konsistensi, refine checkpoint (git 73acccc)

## 2026-04-10 · git × riziyan
- [dibuat] customers, appSettings, DTO baru; banyak update kode & pesan (git 77a8c77)

## 2026-04-13 · git × riziyan
- [dibuat] swagger, throttler, envValidation, dockerize; perbaikan beberapa API (git 5f43f65)

## 2026-04-22 · git × riziyan
- [dibuat] promos, logger, refreshToken, roleBasedAccess; perbaikan & cleanup kode (git 5847ce4)

## 2026-04-23 · git × riziyan
- [diperbaiki] Audit dilengkapi; update swagger, security, kode; perbaikan orders, items, customers, users, promos (git f428055)

## 2026-05-22 · git × riziyan
- [diubah] Beberapa perbaikan kode, sebagian lupa dicatat (git eeade68)

## 2026-07-08 · git × riziyan
- [dibuat] #10: banyak perbaikan fitur & kode; route auditLogs baru (git ee89a84)
- [diubah] #10: pindah file (git 0357a8a)
- [diubah] #10: hapus default ratelimit; /reports baru & diperbaiki (git 7f48f31)
- [diubah] #10: nilai ratelimit sementara; sentuhan kode (git 08941aa)

## 2026-07-10 · git × riziyan
- [dibuat] #10: waktu & status bayar baru; update reports; sesuaikan pagination; update db & schema (git d05ff79)

## 2026-07-11 · git × riziyan
- [dibuat] #10: update schema & enums; nilai pagination; fee di transaksi (git 58918c6)
- [dibuat] #10: teamMembers baru; /reports dengan orderReports & txReports; izin role DEV (git c4d440f)
- [diubah] #10: migrasi db (git 731d9f0)

## 2026-07-12 · git × riziyan
- [dibuat] #10: filter & DTO transaksi baru (git e20a7d0)
- [dibuat] #10: README baru, fitur order & transaksi; sebagian fitur masih berjalan (git 0c0eae8)
- [dibuat] #10: seed demo baru; implementasi teamMembers; backdate order; query di paymentMethods (git 9ebcc56)

## 2026-07-14 · git × riziyan
- [dibuat] #10: rawMaterials & attachments baru; update transaksi, migrasi db, enums (git f20718d)
- [diubah] #10: hapus kode tes; update README (git b2a2b50)

## 2026-07-23 · git × riziyan
- [dibuat] Naik ke sesi #11; internal tools baru; update kode (git 0f498c2)

## 2026-08-31 · git × riziyan
- [dibuat] #11 (Claude Chat; banyak commit sempat hilang): /app-submissions baru, migrasi db, role superAdmin, trackingWord menggantikan ordNum, reports/staff-activity, demografi customer, export Excel & PDF (git f4b4542)

## 2026-09-02 · git × riziyan
- [dibuat] Endpoint /health (git 518cc1b)
- [diperbaiki] Output getReceipt diselaraskan dengan endpoint order-service lain; checkpoint sebelum update dependency (git 518cc1b)

## 2026-09-03 · git × riziyan
- [diperbaiki] Controller audit-logs & health; update dependency (git 9b5a48b)

## 2026-09-06 · git × riziyan
- [dibuat] Modul apiKeys & notifications baru (git 37c8858)
- [diubah] apps.apiKey dipindah ke apiKeys sebagai legacy (git 37c8858)
- [diperbaiki] Export laporan PDF & Excel, terapkan brandTheme; migrasi db, validasi env (git 37c8858)

## 2026-09-09 · git × riziyan
- [dibuat] Modul adminTools & assets, shared delete DTO, API delete untuk assets & transaksi; migrasi db (git f5c64fc)
- [diperbaiki] Update export PDF & XLS (git f5c64fc)

## 2026-09-21 · git × riziyan
- [dibuat] Modul agent, notifChannel, platformStat; audit query, util timezone, laporan durasi order; sebagian state hilang (git ee8f168)

## 2026-09-25 · Claude Chat × riziyan
<!-- raw:8 -->
- [diperbaiki] Satu putaran audit report-logic selesai (F-01–F-03, payment breakdown, unit display, crash XLS tenant klien (laundry), dead code V1)

## 2026-09-26 · Claude Chat × riziyan
<!-- raw:9 -->
- [dibuat] Full source tree di-dump untuk cotebek, coteadmin, coteweb, cotebek-mcp
- [dibuat] Index `cotesystem.md` dan `cotebek-mcp.md` dibuat (memory Claude Chat)

## 2026-09-27 · Claude Chat × riziyan
<!-- raw:10 -->
- [keputusan] Multi-PoV map CoTE System (capability, arsitektur, positioning, journey) difinalkan
- [dibuat] Log `cote-timeline.md` dimulai

## 2026-09-28 · Claude Chat × riziyan
<!-- raw:11 -->
- [dibahas] Batch audit kedua (main/infra/schema/common/notification-channels/agent) di-dump & direview
- [diperbaiki] `hermes_webhook_hmac_secret` sudah di-mask di response
- [rencana] Disepakati lanjut: migration email unik + index, fix modul Telegram, lengkapi enum TS transaksi/order
- [dibahas] (cotebek-mcp) file index/client/openapi-tools/overrides di-dump untuk bahas kunci docs-json
<!-- raw:12 lanjut -->
- [diubah] (cotebek-mcp) env diisi (tag filter + shared secret)
- [keputusan] Bahasa standar CoTE System = English penuh, terutama level sistem (kode/backend)
- [rencana] Lanjut ke cotebek untuk kunci docs-json/yaml
<!-- raw:13 lanjut 2 -->
- [diperbaiki] docs-json/yaml dikunci basic auth; (cotebek-mcp) tetap bisa load spec pakai `COTEBEK_SWAGGER_USER/PASS`
- [diubah] (cotebek-mcp) log mulai diganti ke English
<!-- raw:14 lanjut 3 -->
- [diperbaiki] `telegram-webhook.controller.ts` versi fix diterapkan (secret compare aman, kode link dites dari cleanText)
- [rencana] Sisa Telegram: channel-link.service atomic consume + DTO channel; masih antre: enum TS, migration email/index
<!-- raw:15 lanjut 4 -->
- [diperbaiki] Enum TS `TransactionCategory` + `INVENTORY_PURCHASE` diterapkan, build OK
- [rencana] Berikutnya `database.module.ts` (pool error handler)
<!-- raw:16 lanjut 5 -->
- [diperbaiki] `database.module.ts`: pool error handler + connection timeout, build OK
- [rencana] Berikutnya channel-link.service atomic consume
<!-- raw:17 lanjut 6 -->
- [diperbaiki] `channel-link.service` consumeLinkCode jadi atomic (update...returning), build OK
- [rencana] (cotebek-mcp) sapu bahasa ke English (cotebek-client.ts + tool-overrides.ts); sisa Telegram: DTO channel
<!-- raw:18 lanjut 7 -->
- [diubah] (cotebek-mcp) sapu bahasa ke English selesai (log, error message cotebek-client.ts, deskripsi tool-overrides.ts)
- [rencana] Berikutnya DTO channel di Telegram link-code
<!-- raw:19 lanjut 8 -->
- [dibuat] DTO channel link-code (`CreateLinkCodeDto`) diterapkan, build OK — semua item Telegram selesai
- [rencana] Berikutnya pembatasan `hermes_webhook_url` (allowlist host)
<!-- raw:20 lanjut 9 -->
- [diperbaiki] `agent-webhook.service.ts` pakai allowlist host (`HERMES_WEBHOOK_ALLOWED_HOSTS`) + timeout + redirect ditolak
- [rencana] Berikutnya migration email unik / user_apps unik / index (mulai dari pre-check data)
<!-- raw:21 lanjut 10 -->
- [diperbaiki] Pre-check data migration: email tidak ada duplikat; 1 pasangan user_apps dobel ditemukan & dihapus manual via DBeaver (kemungkinan penyebab bug lama di coteweb internal)
- [rencana] Berikutnya edit schema unique email + user_apps lalu generate migration
<!-- raw:22 lanjut 11 -->
- [dibuat] Migration unique index (user.email lower + user_apps user/app) dijalankan & di-push
- [rencana] Berikutnya index performa (transactions, orders, order_items, transaction_items, audit_logs)
<!-- raw:23 lanjut 12 -->
- [dibuat] Index performa (transaction_items, transactions, orders, order_items, audit_logs) di-migrate & di-push
- [diubah] publicUrl cotebek sekarang hanya dipakai Telegram webhook
- [rencana] Fokus berikutnya: polish Telegram daily report + MCP tool
<!-- raw:24 lanjut 13 -->
- [diubah] Plugin `@nestjs/swagger` diaktifkan di `nest-cli.json`; MCP sekarang bisa pakai filter (search, tanggal, page) di semua modul (tx dll)
- [rencana] Berikutnya polish Telegram daily report
<!-- raw:25 lanjut 14 -->
- [dibuat] `getDailyReportOrders()` di `orders-reports.service.ts` (yesterdayOrders/inProcessOrders/unpaidOrders), build OK
- [rencana] Berikutnya query kas masuk/keluar di `transactions-reports.service.ts`
<!-- raw:26 lanjut 15 -->
- [dibuat] `getDailyReportCashFlow()` di `transactions-reports.service.ts` (totalIn/totalOut/topExpenses), build OK
- [rencana] Berikutnya rakit `daily-report-scheduler.service.ts` (format pesan HTML + perbandingan minggu lalu)

## 2026-09-29 · Claude Chat × riziyan
<!-- raw:27 lanjut 16 -->
- [dibuat] Telegram daily report selesai: format HTML lengkap (ringkasan, order kemarin, sedang diproses, kas, belum lunas, terlaris), trigger via chat command `/laporan` (bukan endpoint HTTP terpisah)
- [diperbaiki] DI export `TransactionsReportsService`/`NetProfitService` di `reports.module.ts`
- [ditunda] Item awal roadmap sudah semua kecuali allowlist AGENT scope + sisa item 🟡/🟢 (prioritas rendah karena LAN-only)
- [rencana] Topik berikutnya: audit-logs filter by date
<!-- raw:28 -->
- [keputusan] Fitur baru: rekonsiliasi kas/closing — tabel `cash_closings` (periodStart/periodEnd supaya bisa diperluas ke shift; lines jsonb per metode pembayaran dengan expected vs actual; flag hasOverrideAfterLock)
- [keputusan] Staf terkunci dari edit transaksi setelah closing; ADMIN/OWNER boleh override dengan alasan wajib (pola DeleteReasonDto, dibuat wajib untuk kasus ini) + AuditService yang ada, tanpa sistem approval baru
- [keputusan] Harus agnostik lintas tipe usaha (JASA/FNB/RETAIL/PERSONAL/OTHER): membaca dari transactions, bukan orders
- [dibahas] Konteks: pemilik berencana membuka usaha minimarket (selain usaha laundry keluarga), ingin dukungan shift nanti tanpa ubah schema
- [dibuat] Migration tabel `cash_closings` diterapkan
<!-- raw:29 lanjut 17 -->
- [dibuat] Modul cash-closings lengkap (dto, service dengan getExpectedByMethod dari transactions, controller GET preview/POST/GET list, didaftarkan di app.module.ts), build OK
- [ditunda] Belum ada: lock transaksi setelah closing dibuat, UI coteadmin
<!-- raw:30 lanjut 18 -->
- [diperbaiki] Lock cash-closing dihitung dari paidAt (bukan createdAt) supaya order/tx beda hari (umum di jasa) tidak salah closing
- [dibuat] Delete di `transactions.service.ts` dikunci per periode closing (reason wajib + set hasOverrideAfterLock), build OK; tidak breaking karena baru berlaku begitu ada entry cash_closings yang mencakup tanggalnya
- [keputusan] Topik cash-closing dianggap selesai untuk versi awal
- [ditunda] (coteadmin) UI cash-closing menyusul
<!-- raw:31 lanjut 19 -->
- [keputusan] Desain product feedback: satu tabel `product_feedback` dengan target (enum COTE/BUSINESS), submittedBy, submittedRole (role di appId konteks saat submit, tidak bisa pilih usaha lain), ratings jsonb per kategori (UI/UX, Fitur, Kemudahan, Performa) + message teks bebas + status (OPEN/IN_PROGRESS/DONE)
- [keputusan] Visibility: target COTE hanya superadmin; target BUSINESS hanya OWNER/ADMIN appId itu, identitas di-mask jadi role saja (keamanan psikologis staf supaya bisa jujur ke atasan); superadmin bisa membuka identitas asli kasus BUSINESS dengan alasan wajib + tercatat AuditService (pola sama dengan override cash-closing)
- [keputusan] Sinkron dari Google Form via Apps Script POST ke endpoint baru (API key khusus, bukan JWT) supaya bisa dipakai sebelum UI coteadmin ada
- [dibuat] Schema migration diterapkan (feedbackTargetEnum, feedbackStatusEnum, tabel product_feedback)
- [ditunda] Antre: integrasi WhatsApp self-host (Evolution API/Baileys via Docker, mirip pola TelegramChannel) dan "customer portal" gabungan (review customer per usaha + akun seller/buyer gabungan ala marketplace, memanfaatkan customers.userId yang sudah ada di schema tapi belum ada alur link-nya)
<!-- raw:32 lanjut 20 -->
- [dibuat] Backend product-feedback: schema (target COTE/BUSINESS, source APP/GFORM, appId/submittedBy nullable, submittedEmailRaw); service (create, createFromForm dengan email-match ke users, findForCote, findForBusiness dengan mask identitas, findMine, reveal dengan reason wajib, updateStatus)
- [dibuat] 2 controller: `product-feedback.controller.ts` (konteks usaha via JWT biasa); `product-feedback-admin.controller.ts` (superadmin cote + reveal via JwtAuthGuard+SuperadminGuard, dan endpoint `/gform` via API key `FEEDBACK_GFORM_API_KEY` di header `x-feedback-key`)
- [dibuat] Semua CRUD teraudit (3 AUDIT_ACTIONS baru, disinkronkan schema + enums.constant.ts); modul didaftarkan di app.module.ts, build OK
- [ditunda] Sisa: skrip Google Apps Script untuk POST dari Google Form ke `/product-feedback/gform`; (coteadmin) UI
<!-- raw:33 lanjut 21 -->
- [dibuat] Integrasi WhatsApp jalan penuh: Evolution API (Baileys) self-host LAN-only memakai Postgres+Redis yang sudah ada
- [dibuat] `WhatsappChannel` (implement NotificationChannel; interface send() ditambah param meta untuk instanceName karena WA butuh instance+nomor, beda dari Telegram)
- [dibuat] WhatsappConnectService+Controller untuk create instance per-app via Evolution API (qrcode: true); alur yang benar-benar dipakai: command Telegram `/waconnect` (generate + kirim QR sebagai foto) dan `/watest` (kirim tes pesan), karena user tidak bisa tes lewat Swagger/JWT
- [dibuat] sendPhoto ditambah ke `telegram.channel.ts`
- [diubah] Diverifikasi: `/waconnect` scan QR + `/watest` berhasil
- [keputusan] Arsitektur: satu deployment Evolution API (master key hanya untuk cotebek, tidak pernah diberikan ke owner) bisa multi-instance per appId
<!-- raw:34 lanjut 22 -->
- [dibuat] WA presence/typing delay di `whatsapp.channel.ts` (sendPresence composing + random delay 1.2–2.5 dtk sebelum kirim; tidak menjamin anti-ban tapi sedikit membantu; IP rumahan lebih aman daripada VPS cloud)
- [dibuat] Laporan harian juga terkirim ke WA jika `whatsapp_instance_name` + `whatsapp_report_number` ada di app_settings (versi teks ringkas, beda dari HTML Telegram)
- [keputusan] Preferensi: testing/apply fitur via command Telegram (tanpa Swagger/JWT); command baru lebih disukai daripada endpoint manual

## 2026-09-30 · Claude Chat × riziyan
<!-- raw:35 lanjut 23 -->
- [dibuat] Update order via WhatsApp: NotificationChannels export ChannelDispatcherService, OrdersModule meng-import; `orders.service.ts` sendOrderWhatsapp() (skip diam-diam jika customer tanpa nomor/walk-in/WA belum tersambung; normalizePhone 08xx→628xx)
- [dibuat] Jalur auto hanya untuk status READY dan DONE jika app_setting `wa_auto_send_order_status` true (default mati); jalur manual `POST /orders/:id/send-whatsapp` (semua status, tanpa filter); command Telegram `/waauto on|off`
- [ditunda] (coteadmin) tombol 1 klik pengganti wa.me + toggle di Settings
- [dibahas] Self-audit konsistensi: otorisasi command Telegram (`/waconnect`, `/waauto`, `/wareportto`, `/watest`) hanya "chat sudah terhubung" (lebih lemah dari guard OWNER/ADMIN di HTTP); aksi WA/link/toggle belum masuk audit log; komentar/log Indonesia tersisa (whatsapp.channel.ts, agent-webhook.service.ts)
- [rencana] Diusulkan diperbaiki berikutnya
<!-- raw:36 lanjut 24 -->
- [keputusan] Urutan perbaikan konsistensi modul notifikasi disetujui: otorisasi command Telegram → audit log → sapu bahasa Inggris
- [gagal] Laporan harian terkirim 2x; penyebab belum pasti (cek: proses cotebek ganda, chat yang sama ter-link ke 2 usaha, atau Telegram+WA sekaligus)
- [dibahas] Laporan harian belum mencantumkan nama usaha padahal ada di draf awal

## 2026-10-01 · Claude Chat × riziyan
<!-- raw:37 lanjut 25 -->
- [diperbaiki] Cron laporan harian di-guard `isProduction` (instance dev tidak ikut kirim; penyebab laporan 2x)
- [dibahas] Status fix otorisasi command Telegram (telegram_admin_user_id + re-link) belum dikonfirmasi diterapkan
- [rencana] Berikutnya nama usaha di laporan + perbaikan hitungan tanggal 'minggu lalu', lalu audit log notifikasi, lalu sapu bahasa Inggris
<!-- raw:38 -->
- [diperbaiki] Berjalan di production: otorisasi pemilik chat Telegram (`telegram_admin_user_id`), nama usaha di laporan harian, perbaikan banding 'minggu lalu'
- [keputusan] Command Telegram untuk banyak usaha pakai selector stateless (`/cmd <nomor|nama usaha> <nilai>`) + `/usaha` untuk daftar
- [dibuat] Langkah 1 selesai: `telegram-command.util.ts` + findAppsByChatId
- [rencana] Langkah 2–3: pasang ke command, `/usaha`
- [dibahas] Ide menyusul: ekstrak template pesan Telegram/WA ke satu file
<!-- raw:39 -->
- [keputusan] Template pesan Telegram/WA diekstrak ke satu file di kode (opsi a), parameter bernama supaya bisa dimigrasi ke template per-usaha di database (opsi b) nanti; dikerjakan setelah command multi-usaha selesai
- [dibahas] Resolver + gerbang pemilik per usaha + `/usaha` sedang diterapkan
<!-- raw:40 -->
- [dibuat] Command Telegram multi-usaha selesai dan berjalan (selector stateless, `/usaha`, gerbang pemilik chat per usaha)
- [diperbaiki] `/watest` dibatasi ke nomor laporan; `/wareportto` divalidasi angka; `/laporan` pakai tanggal WIB
- [rencana] Berikutnya audit log notifikasi (langkah A: 5 tipe aksi baru), lalu sapu bahasa Inggris, lalu ekstrak template pesan
<!-- raw:41 -->
- [dibuat] Audit notifikasi langkah A: 5 tipe aksi baru di schema + enums.constant, migrated, AuditModule diimpor ke NotificationChannelsModule
- [rencana] Langkah B (audit kode link + penghubungan chat) sedang diterapkan, lalu langkah C (WA connect, `/waauto`, `/wareportto`, kirim WA manual)
<!-- raw:42 -->
- [dibuat] Audit langkah B: `CREATE_CHANNEL_LINK_CODE` dan `LINK_NOTIFICATION_CHANNEL` tercatat
- [rencana] C1 (`CONNECT_WHATSAPP`, jalur HTTP dan Telegram) sedang diterapkan, lalu C2 (`/waauto`, `/wareportto`) dan C3 (kirim WA manual)
- [dibahas] Belum ada alur reconnect/QR ulang untuk instance WA yang sudah ada

## 2026-10-02 · Claude Chat × riziyan
<!-- raw:43 -->
- [dibuat] Audit C1 selesai (`CONNECT_WHATSAPP`)
- [rencana] C2 (`/waauto`, `/wareportto`) sedang diterapkan, lalu C3 (kirim WA manual)
- [keputusan] Urutan: audit C2–C3 → WA reconnect + putus WA + rapikan unlink Telegram (perlu cek app-settings.service: baris telegram_chat_id dihapus atau cuma null; telegram_admin_user_id tidak ikut dibersihkan) → baru ekstrak template pesan
<!-- raw:44 -->
- [dibuat] Audit C2 selesai (`/waauto`, `/wareportto`)
- [dibahas] Temuan review app-settings: secret (mis. `hermes_webhook_hmac_secret`) tercatat polos di audit log; fix redaksi di app-settings.service sedang diterapkan; setelahnya ganti HMAC secret sekali jika sempat tercatat
- [dibahas] Unlink Telegram di coteadmin kemungkinan gagal karena UpsertSettingDto menolak value null; solusi: endpoint unlink khusus di server, digabung dengan WA reconnect/putus + migration 2 aksi audit baru
- [dibahas] Audit dobel antara UPDATE_APP_SETTINGS umum dan aksi khusus (rapikan nanti dengan flag skip audit umum)
- [rencana] Berikutnya C3 (kirim WA manual)
<!-- raw:45 -->
- [diperbaiki] Redaksi secret di audit log (app-settings.service)
- [rencana] C3 (audit kirim WA manual, `SEND_ORDER_WHATSAPP`) sedang diterapkan; berikutnya WA reconnect/putus + unlink Telegram (migration `UNLINK_NOTIFICATION_CHANNEL` dan `DISCONNECT_WHATSAPP`)
- [ditunda] `WhatsappChannel.send` menelan error sehingga respons 'terkirim' bisa menyesatkan jika Evolution gagal
<!-- raw:46 -->
- [dibuat] C3 selesai (audit kirim WA manual)
- [keputusan] Nomor tujuan customer dicatat utuh di audit supaya bukti tetap valid walau nomor customer diedit kemudian
- [keputusan] Rancangan WA reconnect/putus dan unlink Telegram berdasarkan endpoint Evolution yang sudah diverifikasi (connect/connectionState/logout/delete): `/waconnect` pintar (buat baru atau kirim QR baru), `/wadisconnect`, `/unlink` + endpoint HTTP untuk tombol coteadmin
- [rencana] D1 (2 tipe aksi audit baru + migration) sedang diterapkan, D2 unlink Telegram, D3 WA
<!-- raw:47 -->
- [dibuat] D1: `UNLINK_NOTIFICATION_CHANNEL` dan `DISCONNECT_WHATSAPP` ada di enum + migrated
- [rencana] D2 (unlink Telegram server-side: ChannelLinkService.unlink, `POST /notification-channels/unlink`, command `/unlink`, tombol coteadmin diarahkan ke endpoint baru) sedang diterapkan; berikutnya D3 (WA reconnect/putus)
- [ditunda] Scheduler laporan harian hanya iterasi usaha yang punya link Telegram sehingga usaha khusus-WA tidak dapat laporan (perlu iterasi per channel)
<!-- raw:48 -->
- [dibuat] D2 selesai: unlink Telegram server-side + `/unlink` + tombol coteadmin
- [keputusan] Laporan harian harus terkirim walau usaha hanya punya Telegram atau hanya WA: scheduler memilih usaha dengan link Telegram atau instance WA; `/laporan` jadi chat-saja (tanpa WA)
- [rencana] Sedang diterapkan, lalu D3 (WA reconnect/putus)

## 2026-10-03 · Claude Chat × riziyan
<!-- raw:49 -->
- [dibuat] Scheduler laporan harian jalan untuk usaha dengan Telegram atau WA; `/laporan` chat-saja
- [dibahas] D3 dikirim, sedang diterapkan/dites: `/waconnect` pintar (bikin-baru/QR-baru/sudah-tersambung), `/wadisconnect`, `POST /notification-channels/whatsapp/disconnect`, audit CONNECT/DISCONNECT_WHATSAPP
- [rencana] Sesudahnya: sapu bahasa Inggris → ekstrak template pesan → (coteadmin) tombol 1 klik kirim WA + toggle
<!-- raw:50 -->
- [dibuat] D3 selesai dan dites aman (WA reconnect + `/wadisconnect`)
- [diubah] Mulai sapu bahasa Inggris sisi sistem (log agent-webhook, pesan roles.guard, komentar whatsapp.channel; sisanya dicari lewat grep)
- [ditunda] Teks yang dibaca user dan agent-context.service ditunda ke ekstrak template / keputusan terpisah
<!-- raw:51 -->
- [keputusan] `agent-context.service` dibiarkan berbahasa Indonesia
- [dibahas] Ekstrak template dimulai: T1 (WA update order + push siap diambil, file baru `common/templates/message-templates.ts`) sedang diterapkan
- [rencana] Lalu T2 (laporan harian) dan T3 (balasan bot Telegram); (coteadmin) toggle WA + tombol kirim 1 klik butuh file halaman Settings dan detail order
<!-- raw:52 -->
- [dibuat] T1 selesai: template WA order + push di `common/templates/message-templates.ts`
- [rencana] T2 (format laporan harian Telegram + WA pindah ke template, data laporan dibangun sekali di scheduler) sedang diterapkan; berikutnya T3 (balasan bot Telegram)
<!-- raw:53 -->
- [dibuat] T2 selesai (format laporan harian di template)
- [rencana] T3a (botMessages: semua balasan bot Telegram di message-templates.ts + telegram-command.util.ts pakai template) sedang diterapkan; berikutnya T3b (pasang template ke telegram-webhook.controller.ts)
- [dibahas] Ditemukan `/help` dan sapaan masih bersintaks Markdown padahal mode kirim sudah HTML (akan diperbaiki lewat template, `/help` dilengkapi daftar command)
<!-- raw:54 -->
- [dibuat] T3a selesai
- [gagal] `/watest` gagal; penyebab dari log Evolution v2.3.7: (1) sendPresence salah bentuk (presence+delay harus top-level) sehingga typing tidak pernah aktif; (2) nomor laporan dari setting jsonb kembali sebagai angka sehingga ditolak ('Invalid format')
- [diperbaiki] Fix: hapus sendPresence, pakai delay di sendText, paksa number jadi String di `whatsapp.channel.ts`
- [ditunda] `WhatsappChannel.send` harus melaporkan gagal/berhasil (sekarang menelan error sehingga bot bilang terkirim padahal gagal); T3b menunggu
<!-- raw:55 -->
- [diperbaiki] `/watest` berhasil setelah fix (nomor dipaksa String, typing lewat delay di sendText); log 'Closing session' Evolution dinilai normal
- [rencana] Status kirim WA jujur (WhatsappChannel melempar error, orders.sendOrderWhatsapp mengembalikan SEND_FAILED, `/watest` membalas gagal), lalu T3b
<!-- raw:56 -->
- [diperbaiki] Status kirim WA jujur (error tidak lagi ditelan)
- [rencana] T3b (semua balasan bot Telegram dipasang ke template botMessages, `/help` dilengkapi dan dirapikan untuk HTML) sedang diterapkan
- [ditunda] Antre: (coteadmin) toggle WA + tombol kirim 1 klik (butuh file Settings page dan detail order), sapu bahasa via grep, product feedback (Apps Script + UI)
<!-- raw:57 -->
- [dibuat] T3b selesai — ekstrak template pesan tuntas (semua teks bot Telegram, laporan harian, WA order, push ada di `common/templates/message-templates.ts`)
- [dibahas] Checkpoint: laporan harian WA+Telegram baru terbukti besok 07:00
- [ditunda] Antrean: (1) (coteadmin) toggle WA + tombol kirim 1 klik; (2) hardening backend sisa (AGENT scope, api_keys.key plaintext, refresh token); (3) product feedback Apps Script; (4) sapu bahasa via grep; (5) customer portal
<!-- raw:58 -->
- [keputusan] Dipilih lanjut ke product feedback via Google Form
- [dibuat] Skrip Apps Script tunggal: membangun form lengkap (teks semi-formal hangat tanpa sapaan kamu/Anda) + trigger kirim ke `POST /cteapi/v1/product-feedback/gform` dengan header `x-feedback-key`; rating key: ui_ux, features, ease_of_use, performance; peran dan jenis usaha masuk sebagai baris konteks di message
- [dibahas] Syarat: path gform harus ikut dibuka di jalur publik reverse proxy/tunnel (cotebek LAN-only); (coteadmin) toggle WA + tombol kirim tetap antre
<!-- raw:59 -->
- [dibuat] Form + skrip Google Form feedback selesai dan terpasang
- [keputusan] Standar nada copy user-facing: profesional-hangat, informal rapi
- [diubah] Respons endpoint WA (connect/status/disconnect) dirapikan ke bentuk `{message, data}`
- [dibuat] Catatan serah terima untuk thread coteadmin (toggle WA di Settings + tombol kirim 1 klik di detail order)
- [dibahas] Checkpoint terbuka: laporan harian WA+Telegram besok 07:00

## 2026-10-04 · Claude Chat × riziyan
<!-- raw:60 -->
- [diubah] Memory CoTE dirapikan (cotesystem dibagi section, cotebek dirampingkan + section keputusan desain, coteadmin dirampingkan)
- [keputusan] Rilis iteratif ala software standar (asal tidak merusak production)
- [ditunda] Antrean UI (coteadmin): toggle WA + kirim 1 klik, cash-closing, product-feedback
<!-- raw:61 -->
- [dibahas] (cotebek-mcp) direview
- [keputusan] (cotebek-mcp) `index.ts` fail-closed (`MCP_SHARED_SECRET` wajib); error tool dikembalikan sebagai isError (bukan throw) supaya AI bisa baca & retry; arah multitenant = key tenant dikirim per request (Authorization Bearer → diteruskan ke cotebek sebagai x-api-key; satu URL banyak key, tanpa redeploy per tenant)
- [dibahas] (cotebek-mcp) langkah 1 (callCotebek terima apiKey di cotebek-client.ts) dikirim; langkah 2 (openapi-tools.ts) lalu 3 (index.ts) sedang diterapkan
- [ditunda] Ide antre: WA 'tanya bisnis' + briefing pagi proaktif via agent
<!-- raw:62 -->
- [dibuat] (cotebek-mcp) multitenant per-request key selesai (cotebek-client.ts, openapi-tools.ts, index.ts; .env final: `MCP_SHARED_SECRET` dihapus, `COTEBEK_AGENT_KEY` tetap hanya untuk fetch spec); dikonfirmasi aman
- [rencana] Berikutnya briefing pagi proaktif (diskusi: di cotebek, bukan di MCP)
<!-- raw:63 -->
- [keputusan] Mulai rancang WA bot owner-only di cotebek (Evolution API v2.3.7, instance `app-<appId>`; saat itu cotebek baru bisa kirim, belum ada webhook receiver)
- [keputusan] Whitelist nomor owner (setting `bisnis_owner_wa`) sebelum LLM, secret di URL webhook, dedupe + rate limit; bot pelanggan ditunda; uji di tenant sendiri dulu, baru tenant klien (laundry)
- [rencana] Langkah 1 = webhook controller yang cuma log payload mentah

## 2026-10-05 · Claude Chat × riziyan
<!-- raw:64 -->
- [dibuat] Webhook WA terdaftar di Evolution, payload asli terkonfirmasi (event messages.upsert, instance app-<appId>, pengirim di key.remoteJid + remoteJidAlt untuk kasus LID, fromMe, teks di message.conversation)
- [diperbaiki] Token webhook di-regen; raw payload log dihapus karena memuat apikey Evolution
- [rencana] Langkah 2 = whitelist owner (`bisnis_owner_wa`) + cocokkan instance dengan `whatsapp_instance_name`, belum balas/LLM
<!-- raw:65 -->
- [dibuat] Whitelist owner WA bot terverifikasi di tenant sendiri (pesan owner diterima, nomor lain diabaikan, ikut berubah saat `bisnis_owner_wa` diganti)
- [rencana] Berikutnya balasan echo via WhatsappChannel.send, lalu LLM (9router) + dedupe + rate limit; belum dipasang di tenant klien (laundry)
<!-- raw:66 -->
- [dibuat] Echo balasan WA owner terverifikasi
- [keputusan] Bot WA memakai AgentContextService sebagai satu-satunya sumber aturan (core.md terpisah dibatalkan, hindari dua sumber)
- [keputusan] LLM lewat 9router (OpenAI-compatible, env `LLM_BASE_URL`/`LLM_API_KEY`/`LLM_MODEL`) dengan LlmService baru di modul agent; tools data nanti dipanggil in-process di cotebek (bukan lewat MCP)
- [dibahas] Step 4 (LLM tanpa tools) dikirim, belum dikonfirmasi
- [rencana] Berikutnya tools reports, dedupe pesan, rate limit
<!-- raw:67 -->
- [dibuat] LLM via 9router jalan di WA owner (fix: stream:false + parse manual)
- [keputusan] Konteks percakapan in-memory per tenant (8 pesan terakhir, lupa setelah 30 menit idle, perintah reset); batas topik lewat prompt (bukan classifier); fallback error tidak disimpan ke riwayat
- [dibahas] Step 5 dikirim, belum dikonfirmasi
- [rencana] Berikutnya dedupe + rate limit, lalu tools data in-process (reports services, butuh report-query.dto.ts untuk format tanggal)

## 2026-10-06 · Claude Chat × riziyan
<!-- raw:68 -->
- [dibahas] Ide/arah baru (belum dibangun): (1) pisahkan konteks MCP vs LLM cotebek karena WA harus balas cepat; (2) tangani timeout dan burst/spam pesan selain rate limit; (3) AI salah paham 'CoTE' sebagai nama usaha → tegaskan di konteks, nama usaha ada di app settings; (4) modul drafting: aksi AI masuk draft dulu, dikonfirmasi di coteadmin sebelum ke data asli (Fase 2 setelah WA read-only jalan)
- [rencana] Urutan: tes step 5, fix prompt CoTE, step 6 pengaman, step 7 tools + nama usaha, lalu drafting
- [diperbaiki] Fix tipe compile conversation-memory.service dikirim
<!-- raw:69 -->
- [dibuat] Konteks percakapan WA (step 5) selesai; error tipe compile diperbaiki
- [diubah] Combo 9router untuk WA diisi model kecil (gpt-oss-20b, gemma-31b, dll.)
- [diubah] Key setting aslinya business_name/business_type/timezone (konvensi business_*, whatsapp_*), bukan bisnis_*; nama usaha dibaca langsung dari app settings (bukan ReportTheme) lalu disuntik ke prompt WA
- [ditunda] (coteadmin) tertinggal dari cotebek (belum ada field owner WA/timezone/currency)
- [rencana] Ganti key `bisnis_owner_wa` → `whatsapp_owner_number`; pengaman (antrean, timeout, dedupe, rate limit); tools data berbasis periode (kode hitung tanggal, bukan LLM); lalu drafting
<!-- raw:70 -->
- [dibuat] Nama + tipe usaha tersuntik ke prompt WA (tes ok)
- [keputusan] Model kecil di combo 9router terbukti bisa tool call + filter tanggal di OpenWebUI/Hermes, jadi tools pakai startDate/endDate langsung
- [keputusan] (coteadmin) diurus terpisah oleh riziyan (scope sesi ini cotebek/mcp)
- [dibahas] Topik baru: pertanyaan tak lazim yang rutenya belum ada tapi datanya ada (aktivitas order per timeline, banding range, customer per item/jasa)
- [dibahas] Step 7 (dedupe + antrean per tenant + timeout 20 dtk) dikirim, belum dikonfirmasi
- [rencana] Berikutnya step 8 (rate limit, batas input, rename key ke whatsapp_owner_number), lalu tools data
<!-- raw:71 -->
- [dibuat] Step 7 dikonfirmasi jalan (dedupe + antrean per tenant + timeout 20 dtk)
- [keputusan] Penamaan key kontak berbasis role: `owner_whatsapp_number` (ganti bisnis_owner_wa), nanti `admin_whatsapp_numbers` dst. (cek dulu apakah owner Telegram sudah tercakup mekanisme link-code)
- [dibahas] Step 8 dikirim, belum dikonfirmasi (rename key, riwayat disimpan setelah kirim sukses, rate limit 10/menit & 200/hari, batas input 500 karakter, notifikasi sekali-saja)
- [rencana] Berikutnya tools data v1 (overview, summary, net-profit, top-items, sales-trend, top-customers)
<!-- raw:72 -->
- [dibuat] Step 8 dikonfirmasi ok (rename ke owner_whatsapp_number, rate limit, batas input, notifikasi)
- [dibahas] Ide: pindahkan pengetahuan platform CoTE + konteks ke DB (global + per tenant) supaya tidak mengakar di kode; staf bisa tanya 'apa itu CoTE' (sekaligus promo), owner bisa menyuapi pengetahuan usaha
- [rencana] Tools data v1 dulu, lalu modul agent-knowledge (aturan keras/definisi hitungan tetap di kode; butuh contoh schema Drizzle + cara migrasi)
<!-- raw:73 -->
- [keputusan] Arah tools bot WA: cakup semua modul report + transaksi + order + audit; tenant PERSONAL tidak punya order (hanya transaksi, saat itu 2 user) sehingga tools disaring per business_type; pengetahuan (CoTE + per usaha) hanya on-demand, bukan konteks default
- [dibahas] Minta route gabungan untuk kasus kompleks multi-step (contoh: order reguler yang selesai secepat express?) karena tool call multi-step via MCP gagal di OpenWebUI/Hermes meski model besar/thinking
- [dibahas] Step 9a dikirim, belum dikonfirmasi: registry 21 tools report (AgentToolsService + AgentToolsModule, export StaffActivity/OrderDuration dari ReportsModule, buang field PII)
- [rencana] 9b loop tool calling + pasang ke WA, lalu tools orders/transaksi/audit (butuh controller orders, transactions, pembaca audit, dan cara order express ditandai)
<!-- raw:74 -->
- [dibahas] Controller orders, transactions, audit-logs diterima; info express/reguler ada di item module (riziyan lupa persisnya, perlu contoh GET /items)
- [dibahas] Step 9b dikirim, belum dikonfirmasi (loop tool calling di LlmService + pasang ke bot WA, log tool call, aturan pemakaian tools di prompt, budget 30 dtk / 2 putaran)
- [rencana] Berikutnya tools orders/transaksi/audit (butuh query-order.dto, get-transactions.dto, query-audit-logs.dto) dan route gabungan untuk kasus multi-step
<!-- raw:75 -->
- [dibuat] Step 9b (tool calling di WA) dikonfirmasi jalan
- [diubah] Budget total LLM dinaikkan dari 30 ke 100 dtk
- [dibuat] Nama model di log (log model|ms|token dari field model di respons 9router)
- [dibahas] Bot WA hanya jawab di prod (flag env `WHATSAPP_BOT_ENABLED`, opt-in), belum dikonfirmasi diterapkan
- [dibahas] Arsitektur: 1 nomor WA untuk banyak usaha (sekarang 1 instance = 1 tenant; nomor asisten pusat ditunda sampai ada beberapa tenant) dan banyak nomor owner/admin (tanpa ubah Evolution; admin_whatsapp_numbers + role ke registry tools + riwayat per pengirim)
- [rencana] Berikutnya langkah banyak nomor + role, lalu tools orders/transaksi/audit (butuh 3 DTO + contoh item express)
<!-- raw:76 -->
- [keputusan] `owner_whatsapp_number` boleh berisi banyak nomor (string, koma, atau array); admin ditunda tapi kerangka sender + role disiapkan (riwayat chat per pengirim, balasan ke nomor penanya)
- [keputusan] CoTE tidak menyediakan nomor WA pusat
- [dibahas] Kasus owner dengan 2 usaha (F&B kampus + keuangan pribadi): opsi Telegram untuk tenant PERSONAL / nomor kedua / instance bersama (belum diputuskan)
- [dibahas] Step 10 dikirim, belum dikonfirmasi
- [rencana] Berikutnya tools orders/transaksi/audit (butuh 3 DTO) atau runner agent netral channel
<!-- raw:77 -->
- [dibahas] DTO order/transaksi/audit/item diterima; menunggu pagination.dto.ts dan contoh hasil GET /items (penanda express)
- [rencana] Tools v1b: list_orders, get_active_orders, get_order_detail, get_order_timeline, list_transactions, get_transaction, list_audit_logs (audit tanpa before/after dan IP, action divalidasi di kode)
- [dibahas] Risiko modul melingkar (OrdersModule ↔ modul notifikasi), solusi: pindah WhatsappWebhookController ke modul sendiri; netralkan runner LLM setelah tools
<!-- raw:78 -->
- [dibahas] pagination.dto diterima (limit default 50/max 100; offset adalah getter sehingga tools wajib pakai plainToInstance; tools memakai default 10/maks 20)
- [keputusan] Aturan arsitektur modul: panah dependensi hanya turun (modul Agent* boleh import modul bisnis, bukan sebaliknya) supaya tidak ada circular dependency
- [dibahas] Step 11a (modul daun AgentWhatsappModule memindahkan WhatsappWebhookController) dan 11b (tools list_orders, get_active_orders, get_order_detail, get_order_timeline, list_transactions, get_transaction, list_audit_logs; total 28 tools) dikirim, belum dikonfirmasi
- [ditunda] Penanda express di item module menunggu jawaban (nama layanan / kategori / metadata)
<!-- raw:79 -->
- [diperbaiki] Boot step 11a/11b diperbaiki riziyan (OrdersService di-export dari OrdersModule; AuditModule ditambah ke imports AgentToolsModule; AuditService ternyata tidak global)
- [keputusan] Grup/channel WA: sekarang diabaikan dengan aman; grup relevan nanti dengan role sendiri (STAFF) + hanya jawab jika disebut/di-reply + capture payload grup dulu; channel tidak relevan untuk asisten
- [ditunda] Hardening opsional: allowlist chat pribadi (@s.whatsapp.net/@lid)
- [rencana] Berikutnya tes tools 11b, lalu netralkan runner LLM (membuka Telegram untuk tenant PERSONAL); penanda express masih menunggu
<!-- raw:80 -->
- [keputusan] Semua pekerjaan menggantung ditutup dulu sebelum topik baru; definisi selesai agent v1: step 10 + 11b terkonfirmasi, step 12, briefing pagi versi LLM (cron di modul Agent* memanggil runner, template v1 jadi fallback), env prod, lalu tenant klien (laundry)
- [dibahas] Step 12 dikirim (runner LLM netral channel: AgentRunnerService + AgentRunnerModule, env `AGENT_TOTAL_TIMEOUT_MS` dan `AGENT_MAX_ROUNDS`, buildWhatsappPrompt diganti buildChatPrompt)
- [ditunda] Backlog: export laporan lewat WA (layak, bergantung runner, perlu aksi audit baru), route gabungan express vs reguler, perbaikan MCP (deskripsi param/enum/batas ukuran hasil), knowledge DB, drafting, role admin/staf + grup, Telegram untuk tenant PERSONAL, log pertanyaan tak terjawab
- [dibahas] Menunggu dari riziyan: hasil tes step 10/11b, penanda express, cara cron briefing menentukan prod
<!-- raw:81 -->
- [dibuat] Step 10 (multi nomor), 11b (tools orders/transaksi/audit), 12 (runner LLM netral channel) dinyatakan done (diterapkan dan dites)
- [dibahas] Contoh item tenant klien (laundry) diterima via Hermes: kategori 'Reguler', nama berakhiran [R], metadata.estimatedDays 3 (penanda express diduga kategori Express, belum terlihat; akan diminta Hermes menampilkan semua item)
- [dibahas] Catatan konsistensi: respons list items membungkus meta dua kali (meta.meta)
- [rencana] Berikutnya step 13 briefing pagi versi LLM (butuh file cron briefing 7 pagi + modulnya), lalu env prod, URL webhook ke prod, tenant klien (laundry)
<!-- raw:82 -->
- [dibahas] File cron briefing diterima (DailyReportSchedulerService: cron 0 7 APP_TIMEZONE, guard isProduction dari env.util, kirim Telegram via telegram_chat_id dan WhatsApp via whatsapp_instance_name + whatsapp_report_number, skip hari kosong)
- [keputusan] Briefing LLM menempel di cron yang ada lewat AgentBriefingService.compose() (di AgentModule, tanpa tools, hanya menceritakan reportData, per tenant lewat setting `ai_briefing_enabled`, hanya WhatsApp; Telegram tetap template; fallback ke template jika LLM gagal); util redact.util dipakai bersama agent-tools
- [keputusan] Aturan prod bot WA diganti isProduction (menggantikan `WHATSAPP_BOT_ENABLED`)
- [dibahas] Step 13a–e dikirim, belum dikonfirmasi
- [ditunda] Backlog: samakan penerima briefing (whatsapp_report_number vs owner_whatsapp_number)
<!-- raw:83 -->
- [dibahas] Laporan masalah step 13: (1) swap prod-guard bot WA ke isProduction terasa membingungkan (maksud 'beleber' belum pasti; dikirim bentuk akhir utuh bagian awal handle)
- [diubah] (2) Audit before/after harus ikut (itu isi aksinya): tool list_audit_logs diubah dari menyembunyikan menjadi ringkasan 'changes' (update: field berubah from/to; create/delete: record; dibatasi 500 karakter; field sensitif tetap dibuang)
- [gagal] (3) Tes cron gagal, kemungkinan karena tenant tes bertipe PERSONAL (cron skip tanpa log jika tidak ada order) dan whatsapp_report_number belum diisi
- [diubah] Ditambah log alasan skip di scheduler
- [ditunda] Backlog: tenant PERSONAL tidak pernah dapat laporan harian (perlu varian berbasis arus kas, butuh bentuk getDailyReportCashFlow + template)

## 2026-10-07 · Claude Chat × riziyan
<!-- raw:84 -->
- [dibahas] Perbaikan step 13 (audit changes, log alasan skip, swap isProduction) diterapkan riziyan, status 'kurasa', belum terbukti karena tes di tenant PERSONAL yang selalu di-skip cron
- [dibahas] Briefing varian PERSONAL: ukuran kecil-menengah satu langkah (aturan skip memperhitungkan transaksi, data builder arus kas, template fallback WA/Telegram, prompt AI); isi v1 usulan: pemasukan/pengeluaran/selisih kemarin, pengeluaran 7 hari vs 7 hari sebelumnya, top 3 kategori pengeluaran (tagihan jatuh tempo ditunda)
- [rencana] Direkomendasikan dikerjakan sekarang karena 2 pengguna personal aktif belum dapat laporan; butuh fungsi dailyReportWhatsapp/dailyReportTelegram dan method getDailyReportCashFlow; pembuktian step 13 menunggu tes di tenant non-PERSONAL (angka WA AI vs Telegram template)
<!-- raw:85 -->
- [dibuat] Step 13 (briefing pagi versi LLM dengan fallback template) dan 13f (varian PERSONAL lewat field kind: ringkasan pemasukan/pengeluaran/selisih, skip berdasarkan transaksi) dinyatakan done
- [rencana] Sisa definisi selesai agent v1: step 14 (teks user-facing agent dipindah ke agentMessages di message-templates.ts), env prod, URL webhook Evolution ke prod, pasang di tenant klien (laundry)
- [ditunda] Backlog tetap: route gabungan express vs reguler, perbaikan MCP, knowledge DB, drafting, role admin/staf + grup, Telegram untuk PERSONAL, log pertanyaan tak terjawab, export laporan, samakan penerima briefing
<!-- raw:86 -->
- [dibuat] Semua step agent v1 (13e swap isProduction, step 14 agentMessages) dinyatakan done
- [rencana] Berikutnya step 15 log pertanyaan yang gagal dijawab bot (baris log GAP + tool report_missing_data, tanpa migrasi DB dulu), lalu step 16 perbaikan deskripsi/enum/batas ukuran MCP
- [dibahas] Diminta daftar pertanyaan aneh (edge case) user untuk dicatat sebagai bahan uji dan backlog route (contoh: express vs reguler, aktivitas hari ini lewat audit)
<!-- raw:87 -->
- [dibuat] Step 17 done: trigger prefix WA (default `/cote`, setting `agent_trigger_prefix`, nilai `*` = jawab semua pesan; pesan tanpa prefix diabaikan)
- [keputusan] Aturan gaya balasan bot: jangan menawarkan bantuan tiap respons kecuali diminta; tanpa filler/pengulangan/simpulan berulang (boleh panjang asal padat, nada ramah tidak ketus); pesan receh (ok/makasih/ya) dibalas sangat singkat tanpa overthinking
- [dibahas] Ide: tandai pesan sudah dibaca sebelum menjawab dan balas dengan reply-quote ke pesan yang dijawab (Evolution markMessageAsRead dan quoted di sendText, bentuk body perlu diuji)
- [dibahas] Step 18 (aturan gaya + short-circuit ack) dan step 19 (read + quote) dikirim, belum dikonfirmasi
<!-- raw:88 -->
- [dibuat] Step 15 (log GAP + tool report_missing_data), 18 (aturan gaya balasan + short-circuit ack/makasih), 19 (tandai dibaca + reply-quote lewat Evolution) dinyatakan done; kode agent v1 lengkap
- [rencana] Sisa go-live: env prod, URL webhook Evolution ke prod, key per tenant klien (laundry), cek siapa yang bisa membuka nomor WA yang dipair (jawaban AI terlihat di thread itu)
- [dibahas] Dua keputusan kecil dari daftar edge case masih terbuka (default: nomor HP pelanggan ke owner tetap dibuang; pesan non-teks diabaikan)
- [ditunda] Penanda express masih menggantung
- [rencana] Berikutnya step 16 deskripsi/enum/batas ukuran MCP, lalu backlog diprioritaskan dari log GAP

## 2026-10-08 · Claude Chat × riziyan
<!-- raw:89 -->
- [dibuat] Setup go-live agent v1 dinyatakan done (env prod, webhook, key tenant)
- [diubah] App settings baru dari pekerjaan agent: `owner_whatsapp_number` (satu/banyak nomor), `agent_trigger_prefix` (default /cote, * = jawab semua), `ai_briefing_enabled` (boolean); `bisnis_owner_wa` deprecated
- [ditunda] (coteadmin) belum punya field untuk tiga key baru (diurus riziyan terpisah)
- [rencana] Berikutnya step 16 deskripsi/enum/batas ukuran MCP, lalu backlog dari log GAP
<!-- raw:90 -->
- [dibuat] Report export langkah 1–10 (topik baru: rombak export XLS dulu, POS menyusul): ReportTable/BuildContext types, kamus label id/en, builder sales/income/expense, rename ke bahasa Inggris, penerima pembayaran handledBy+teamMemberId kini tercatat di transaksi SALES, ReportBuilderService, setting language, xlsx renderer polos
- [dibahas] Desain dan keputusan lengkap di `cotebek-export-report.md` (memory Claude Chat)

## 2026-10-09 · Claude Chat × riziyan
<!-- raw:91 -->
- [dibuat] Report export langkah 11–31: cara-baca per sheet, ReportExportService + endpoint sections, sheet Ringkasan + compare, Penyusutan, Laba Rugi, Metode Pembayaran, Item Terlaris, Buku Kas, Piutang, peringatan HPP/CAPEX, layout xls dengan kolom No, pengelompokan hari WIB
- [dibuat] Endpoint `GET reports/export/sections` dan `reports/tables`
- [diubah] `reports-excel.service` dihapus <!-- catatan 2026-12-05: file src/reports/reports-excel.service.ts masih ada di repo per 2026-12-04, perlu dicek -->
- [dibuat] (coteadmin) dialog export + kartu Laba Rugi dari reports/tables
- [dibahas] Aturan akuntansi dan desain lengkap di `cotebek-export-report.md`
- [dibuat] Modul cashClosing, productFeedback, llmService baru; rework modul agent dan export XLS; sebagian state hilang (git 8eff54e)

## 2026-10-10 · Claude Chat × riziyan
<!-- raw:92 -->
- [diubah] Langkah 32: buang filter order lunas di getSummary, getTopItems, getSalesTrend, getPromoBudget — satu definisi omset akrual di layar, export, net-profit, bot
- [dibahas] agent-tools.service.ts diterima; dibahas: gabung halaman Laporan + Lanjutan (tab per tipe usaha) dan pruning endpoint report berbasis log pemakaian (belum diputuskan)
- [rencana] Langkah 33 = selaraskan deskripsi tool agent
<!-- raw:93 -->
- [diubah] Langkah 33: deskripsi tool agent diselaraskan
- [dibahas] (coteadmin) lima file diterima untuk desain profil usaha
- [gagal] Log cotebek hilang tiap redeploy (docker compose up)
- [ditunda] Ide pemakaian rute lewat tabel penghitung harian, dibahas nanti
- [rencana] Langkah 34 = (coteadmin) form transaksi filter kategori per jenis IN/OUT
<!-- raw:94 -->
- [dibuat] (coteadmin) Langkah 34: form transaksi, kategori mengikuti jenis IN/OUT
- [rencana] Langkah 35 = (coteadmin) `lib/business-profile.ts` (PERSONAL sembunyikan kategori stok dan aset di form transaksi, label dana keluar/masuk netral)
- [dibahas] (coteadmin) `more/page.tsx` diterima; menu per tipe usaha jadi langkah berikutnya
<!-- raw:95 -->
- [dibuat] (coteadmin) Langkah 35: `lib/business-profile.ts` + form transaksi per tipe usaha
- [rencana] Langkah 36 = (coteadmin) menu Lainnya per tipe usaha (PERSONAL sembunyikan Pesanan, Item, Bahan, Pelanggan, Promo, Aset); berikutnya satukan halaman Laporan dengan tab per profil
<!-- raw:96 -->
- [dibuat] (coteadmin) Langkah 36: menu Lainnya per tipe usaha
- [rencana] Langkah 37 = (coteadmin) satukan halaman Laporan (reports/advanced dipindah ke reports, advanced jadi redirect, tab per profil, tab di URL, export disembunyikan untuk PERSONAL sampai cotebek punya daftar section per tipe); berikutnya label kategori bersama, section export per tipe usaha di cotebek
<!-- raw:97 -->
- [dibuat] (coteadmin) Langkah 37: halaman Laporan disatukan, tab per tipe, advanced redirect
- [dibahas] Feedback: Ringkasan selfinans terlalu polos
- [rencana] Langkah 38 = section cash-summary di cotebek; 39 = (coteadmin) Ringkasan selfinans dari reports/tables; 40 = section per tipe usaha + label kategori di Excel + export selfinans
<!-- raw:98 -->
- [dibuat] Langkah 38: section cash-summary
- [dibahas] FUND_OUT/FUND_IN di selfinans dipakai untuk pinjaman ke teman (keluar tgl 1, kembali tgl 5, tanpa bunga) dan talangan; usulan belum diputuskan: enum baru LOAN_OUT/LOAN_IN + kolom nama pihak, FUND_* tetap untuk modal pemilik usaha
- [rencana] Langkah 39 (coteadmin Ringkasan selfinans) aman jalan duluan karena membaca id baris
<!-- raw:99 -->
- [keputusan] Disetujui: enum LOAN_OUT/LOAN_IN + kolom counterparty (lihat cotebek-export-report.md)
- [rencana] Urutan: 39 (coteadmin) Ringkasan selfinans dari cash-summary; 40 database dan backend (enum, kolom, validasi); 41 (coteadmin) form dan label; 42 laporan LOAN_* + pinjaman per pihak + migrasi data akun sendiri
<!-- raw:100 -->
- [dibuat] (coteadmin) Langkah 39: Ringkasan selfinans dari cash-summary
- [rencana] Langkah 40a = enum LOAN_OUT/LOAN_IN + kolom transactions.counterparty + validasi create (migrasi: drizzle-kit generate lalu migrate, push jika gagal); 40b laporan sadar LOAN (pengecualian biaya, cash-summary, label) sebelum 41 form coteadmin
<!-- raw:101 -->
- [dibuat] Langkah 40a: enum LOAN_OUT/LOAN_IN + kolom counterparty + validasi create
- [dibahas] Usulan revisi menunggu keputusan: pihak pinjaman pakai tabel customers sebagai kontak (FK customerId, kolom counterparty dibuang karena belum berisi data); LOAN_IN ditolak jika melebihi sisa pinjaman kontak itu
- [rencana] 40b migrasi + validasi, 40c laporan sadar LOAN
<!-- raw:102 -->
- [keputusan] Revisi 40b disetujui: transactions.customerId FK ke customers menggantikan counterparty
- [gagal] `drizzle-kit push` gagal (FK varchar vs uuid) karena memilih rename counterparty jadi customer_id; solusi: drop kolom customer_id lalu push dan pilih create column
- [dibahas] Kode 40b belum diterapkan saat itu
<!-- raw:103 -->
- [dibuat] Langkah 40b: customerId FK (masalah kolom ternyata cache DBeaver, perlu F5)
- [rencana] 40c = laporan sadar LOAN_* (pengecualian biaya/pemasukan, cash-summary, label); berikutnya 40d section Pinjaman per Kontak, 41 (coteadmin) form dengan pemilih kontak, 42 migrasi data FUND_* akun sendiri
- [dibahas] Minimart/konsinyasi dibahas, belum dikerjakan
<!-- raw:104 -->
- [dibuat] Langkah 40b–40c: customerId FK, laporan sadar LOAN_* (sempat tertunda karena langkah 18 belum diterapkan dan cache DBeaver)
- [rencana] 40d = pusatkan daftar kategori (`common/constants/transaction-categories.constant.ts`: PASS_THROUGH_IN/OUT, NON_OPERATING_OUT, NON_INCOME_IN), FUND_IN ikut keluar dari income-by-category; berikutnya 40e section Pinjaman per Kontak, 41 (coteadmin) form pemilih kontak, 42 migrasi FUND_* akun sendiri

## 2026-10-11 · Claude Chat × riziyan
<!-- raw:105 -->
- [diubah] Langkah 40d: daftar kategori terpusat
- [dibahas] Standar jejak FUND/LOAN: bukan laba, tetap tampil sebagai kas terpisah
- [rencana] 40e = perbaiki Ringkasan: Selisih Kas dari total Buku Kas + baris Pemasukan Lain & Refund; berikutnya 40f section Pinjaman per Kontak, 41 (coteadmin) form pemilih kontak, 42 migrasi FUND_* akun sendiri
<!-- raw:106 -->
- [diperbaiki] Langkah 40e: Ringkasan — Selisih Kas dari Buku Kas + baris Pemasukan Lain & Refund
- [rencana] 40f = section loans (Pinjaman per Kontak); berikutnya 41 (coteadmin) form dengan pemilih kontak (butuh CustomerPicker, customer-actions, transactions/actions, TransactionList), 42 migrasi FUND_* akun sendiri
<!-- raw:107 -->
- [dibuat] Langkah 40f dan 41a: section loans, `GET reports/loan-balances`, customerName di transaksi
- [rencana] 41b = (coteadmin) form transaksi dengan pemilih kontak untuk LOAN_OUT/LOAN_IN (kategori LOAN di constants, customerId di actions, loanBalances di page); 41c tampilan nama kontak di daftar transaksi
- [ditunda] FUND_* belum disembunyikan untuk PERSONAL sampai migrasi dan konfirmasi pemakaian user selfinans lain

## 2026-10-12 · Claude Chat × riziyan
<!-- raw:108 -->
- [dibuat] (coteadmin) Langkah 41b: form transaksi dengan pemilih kontak untuk LOAN_OUT/LOAN_IN
- [rencana] 41c = nama kontak di daftar transaksi; berikutnya 42 migrasi FUND_* akun sendiri ke LOAN_* (baris lama tanpa kontak, kontak bisa diisi manual), lalu sembunyikan FUND_* untuk PERSONAL setelah selfinans lain terkonfirmasi
<!-- raw:109 -->
- [dibuat] (coteadmin) Langkah 41c
- [dibahas] Diminta rekap perubahan selfinans sampai 41 untuk tes; temuan saat rekap: menu Pelanggan disembunyikan untuk PERSONAL padahal kontak pinjaman memakai tabel customers (usul: tampilkan sebagai Kontak)
- [rencana] Berikutnya 42 migrasi FUND_* akun sendiri
<!-- raw:110 -->
- [keputusan] Migrasi SQL FUND_* ke LOAN_* dilewati (data lama dibiarkan, pinjaman lama ditutup dengan Dana Masuk, pinjaman baru pakai Pinjaman); fitur pinjaman dianggap final untuk sekarang
- [ditunda] Opsional: menu Kontak untuk PERSONAL, sembunyikan Dana untuk akun tanpa riwayat
- [rencana] Berikutnya section export per tipe usaha (selfinans bisa export), label kategori bersama
<!-- raw:111 -->
- [rencana] Langkah 43 = section export per tipe usaha (`export/section-profiles.ts`: PERSONAL punya cash-summary, ledger, loans, payment-methods; usaha semua) + (coteadmin) tombol Excel tampil untuk PERSONAL tanpa PDF; `GET reports/tables` tidak difilter profil; berikutnya 44 label kategori bersama (coteadmin dan Excel, nama Pemasukan untuk selfinans)
<!-- raw:112 -->
- [dibuat] Langkah 43: export per tipe usaha
- [diperbaiki] PlRow.explanation diperbaiki
- [rencana] Langkah 44 = (coteadmin) `txCategoryLabel(category, businessType)` dipakai halaman Laporan (peta label ganda dihapus, EXPENSE berlabel Operasional); berikutnya 45 label kategori Excel sadar tipe usaha (BuildContext.businessType), 46 (coteadmin) daftar/filter/detail transaksi pakai label bersama (butuh transactions/page.tsx, TransactionFilterBar, [id]/page.tsx)

## 2026-10-19 · Claude Chat × riziyan
- [dibuat] Dokumentasi dibuat dari template

## 2026-10-29 · git × riziyan
- [dibuat] Docs baru, beberapa util; update reports & exports; sebagian konteks hilang (git 1cf6e25)

## 2026-12-04 · Claude Code × riziyan
- [diubah] Normalisasi line ending CRLF→LF via `.gitattributes` setelah migrasi Windows→macOS
- [keputusan] Package manager pindah dari npm ke pnpm 12; Dockerfile disesuaikan (corepack + pnpm)
- [dibuat] Uji build Docker `linux/arm64` & `linux/amd64` dari Mac: lolos (bcrypt OK, app start sampai validasi env)
- [diubah] Hapus 17 file backup/sisa dari repo (daftar di pesan commit `14817a6`)
- [diubah] `.tools/` dan `filelist.txt` keluar dari git (tetap lokal); perbaiki `.gitignore` (`uploads` sebelumnya tidak ter-ignore)
- [dibuat] Isi Bab 0 & Bab 1 dari kode; tambah `CLAUDE.md` yang merujuk ke docs
- [dibahas] Alur deploy baru: `docker buildx --platform linux/amd64 --push` dari Mac → homeserver pull
- [ditunda] CI GitHub Actions (tidak wajib untuk proyek solo)
- [dibahas] Temuan saat baca kode, belum diaudit: `start:prod` menunjuk `dist/main` (seharusnya `dist/src/main.js`); 17 env var dipakai tapi tidak divalidasi Joi; komentar throttler `strict` tidak sesuai nilai

## 2026-12-05 · Claude Code × riziyan
- [dibuat] Impor timeline lama: 105 entri memory Claude Chat `cote-timeline` (25 Sep – 12 Okt) + 29 commit git (Apr – Okt) digabung ke bab ini; detail dipertahankan, nama tenant klien disamarkan
- [diubah] Tipe entri baru `rencana` ditambahkan ke tabel format
- [dibahas] Timeline 9 Okt menyebut `reports-excel.service` dihapus, tetapi `src/reports/reports-excel.service.ts` masih ada di repo — cek saat audit
- [rencana] Isi Bab 4 (`DEC-`/`IMP-`) dari entri `keputusan`/`ditunda`/`rencana` yang belum selesai; Bab 3 dari temuan & `gagal`; lalu audit teknis `src/`
- [rencana] Sesi khusus: baca kode → daftar fitur detail lengkap (isi Bab 2 `02-fitur.md`, lapis teknis + lapis marketing)
- [rencana] Buat ulang UI (coteadmin) dari daftar fitur itu dengan model yang lebih kuat, lalu bandingkan dengan UI lama (dulu dibuat dengan model campur-campur)
- [rencana] Remake landing page untuk menarik pelanggan
- [rencana] Rencana konten untuk menjangkau audiens lebih luas (mis. video dengan Remotion)

## 2026-12-17 · Claude Code × riziyan
- [keputusan] Branch kerja bareng Claude Code memakai prefix `cc/<jenis>-<topik>`; branch ini `cc/docs-groundwork`
- [diubah] Lisensi MIT → All Rights Reserved (source-available, repo tetap publik); pemegang hak cipta "CoTE System by BisRizz"; versi lama di history GitHub tetap MIT
- [dibuat] Bab 2 diisi dari baca kode: 26 fitur (F-001–F-026), tabel batas, daftar fitur yang belum ada
- [dibahas] Temuan saat isi Bab 2: paket langganan (`FREE/PAID/RIZIYAN`) tidak dipakai kode; `loyalty_points` dan setting pajak tidak dipakai; bahan baku tanpa stok
- [ditunda] Isi Bab 3 & 4 (draft sudah dibahas di sesi ini); pemilik memilih jeda dari pekerjaan teknis dulu

## 2026-12-17 · Claude Code × riziyan (2)
- [diubah] Branch `cc/chore-remove-unused`: hapus `reports-excel.service.ts` (dead code, diganti `reports/export/`) + 4 baris komentar rujukannya (AUD-004)
- [diubah] Hapus 21 file tak terpakai: 12 `*.entity.ts` kosong, 8 `update-*.dto.ts` sisa scaffold, `common/services/logger.service.ts`; `pnpm build` lolos
- [gagal] Percobaan pertama ikut menghapus 5 `update-*.dto.ts` yang masih dipakai (glob terlalu lebar) → build gagal, dikembalikan sebelum commit
- [diubah] File lokal non-git dihapus: `package-lock.json.bak2mac`, `.DS_Store`
- [dibahas] 17 file backup (`.b09`, `.b131`, `.1`, `.bak1`, dst.) sudah dihapus 2026-12-04 (`14817a6`); `.gitignore` belum menangkap pola `*.b[0-9]*`
