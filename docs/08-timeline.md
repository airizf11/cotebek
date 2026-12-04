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

Aturan:
- Satu entri = satu baris, diawali tag tipe. Satu sesi AI = satu heading tanggal.
- Rujuk ID (`F-`, `AUD-`, `IMP-`, `DEC-`) di akhir baris; jangan menyalin isi entri tersebut.
- Jangan menulis secret.
- Jangan menghapus atau menulis ulang entri lama; koreksi = entri baru bertag `diubah`.

Untuk visualisasi (regex): heading `^## (\d{4}-\d{2}-\d{2}) · (.+)$` · entri `^- \[(\w+)\] (.+)$` · ID `\b(F|AUD|IMP|DEC)-\d{3}\b`.

## Log

## 2026-10-19 · Claude Chat × riziyan
- [dibuat] Dokumentasi dibuat dari template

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
