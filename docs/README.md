# CoTEBek — Dokumentasi Proyek

> Dokumentasi hidup. Tujuannya satu: **sumber konteks tunggal**, supaya tidak perlu menebak dari dump kode, mengingat-ingat, atau menggali thread AI lama.
>
> Dibuat: 2026-10-19 · Oleh: Claude Chat × riziyan

## Daftar bab

| Bab | File | Isi |
|---|---|---|
| 0 | [00-ringkasan-ai.md](00-ringkasan-ai.md) | Satu halaman konteks untuk ditempel ke sesi AI baru |
| 1 | [01-overview.md](01-overview.md) | Tujuan, arsitektur, alur data, env var, deploy |
| 2 | [02-fitur.md](02-fitur.md) | Detil fitur: ringkasan non-teknis (landing/marketing/konten) + detail teknis |
| 3 | [03-audit.md](03-audit.md) | Temuan audit (AUD-xxx) beserta status |
| 4 | [04-improvement.md](04-improvement.md) | Backlog, keputusan desain, changelog |
| 5 | [05-database.md](05-database.md) | Skema data, constraint, migrasi |
| 6 | [06-operasional.md](06-operasional.md) | Runbook: backup, deploy, troubleshooting |
| 7 | [07-peta-kode.md](07-peta-kode.md) | Peta topik → file kode + paket konteks (`bundle.sh`) |
| 8 | [08-timeline.md](08-timeline.md) | Log kronologis per sesi (dibuat/diubah/gagal/ditunda/dibahas) |

> Bab yang tidak relevan: **biarkan file-nya**, isi satu baris `Tidak berlaku: <alasan>`. Nomor bab sengaja sama di semua proyek.

## Konvensi

### ID
ID **tetap**, tidak dipakai ulang, tidak dihapus (entri yang salah diberi status `retracted`, bukan dibuang).

| Prefix | Arti | Contoh |
|---|---|---|
| `F-` | Fitur | `F-003` |
| `AUD-` | Temuan audit | `AUD-012` |
| `IMP-` | Improvement / backlog | `IMP-004` |
| `DEC-` | Keputusan desain | `DEC-001` |

### Baris meta (wajib di tiap entri)

```md
> Oleh: Claude Chat × riziyan · 2026-10-19 · severity: tinggi · status: open · diverifikasi: baca kode
> File: `path/ke/file`
```

- **Oleh**: siapa yang menginput. Format `<alat> × <manusia>`, mis. `Claude Chat × <nama>`, `Claude Code × <nama>`.
- **Tanggal**: `YYYY-MM-DD`, tanggal entri dibuat atau status terakhir berubah.
- **severity** (khusus audit): `tinggi` = keamanan / kehilangan data / bisa menghentikan layanan; `sedang` = bug atau perilaku salah yang terlihat; `rendah` = hygiene / kualitas kode.
- **status**: `open` · `in-progress` · `fixed` · `wontfix` · `needs-decision` · `retracted`.
- **diverifikasi**: `baca kode` (hanya dibaca) · `diuji` (sudah dijalankan/direproduksi, tulis caranya) · `asumsi` (belum pasti, tulis apa yang perlu dicek).

> Temuan AI bisa salah. Jika sebuah temuan ternyata keliru, jangan dihapus: ubah status ke `retracted` dan tulis faktanya.

### Aturan isi
- **Satu fakta, satu tempat.** Tempat lain cukup menautkan ke ID/bab-nya.
- **Jangan menulis secret** (password, token, nilai env). Nama variabelnya saja.
- Tulis hanya yang diketahui; selebihnya tandai `asumsi` atau `belum diketahui`.

### Commit / PR
Rujuk ID di pesan commit: `fix: <ringkas> (AUD-002)`. Saat selesai, ubah status entri dan isi tanggalnya.

## Cara memakai dengan AI

1. Tempel `00-ringkasan-ai.md`.
2. Tambahkan bab yang relevan (mis. `02-fitur.md` untuk copy landing page, `03-audit.md` untuk memperbaiki bug, `05-database.md` untuk query).
3. Butuh kode? Jangan dump semua. Lihat [Bab 7](07-peta-kode.md) atau jalankan `docs/bundle.sh <topik>` untuk membuat satu file konteks siap unggah.
4. Setelah pekerjaan selesai, minta AI memperbarui entri dan baris meta-nya, lalu menambah entri di [Bab 8](08-timeline.md).

## Riwayat dokumen

| Tanggal | Oleh | Perubahan |
|---|---|---|
| 2026-10-19 | Claude Chat × riziyan | Kerangka awal dari template |
