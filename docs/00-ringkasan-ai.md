# Bab 0 — Ringkasan untuk AI

> Tempel bab ini di awal sesi AI baru. Perbarui tiap ada perubahan besar. Usahakan tidak lebih dari satu halaman.
> Terakhir diperbarui: 2026-10-19 · Oleh: Claude Chat × riziyan

## Apa ini
**CoTEBek** — <satu-dua kalimat: apa yang dikerjakan proyek ini, untuk siapa>.

## Stack
<bahasa/runtime · framework · database · antrian/cache · library kunci · alat build/deploy>

## Komponen / proses runtime
| Komponen | Entry | Tugas |
|---|---|---|
| <nama> | `<path>` | <tugas> |

## Struktur kode
```
<tempel pohon folder ringkas, satu komentar per folder>
```

## Perintah penting
| Tujuan | Perintah |
|---|---|
| Jalankan dev | `<...>` |
| Build | `<...>` |
| Tes | `<...>` |

## Deploy
<satu-dua kalimat; detail di [Bab 6](06-operasional.md)>

## Konvensi kode
<gaya import, penamaan, bahasa komentar, aturan khas proyek ini>

## Status terkini (2026-10-19)
- <apa yang sudah jalan>
- <apa yang sedang dikerjakan / langkah berikut → [Bab 4](04-improvement.md)>

## Yang belum diketahui / belum dilihat AI
- <mis. frontend, skema DB, konfigurasi jaringan>

## Aturan untuk AI yang membaca ini
1. **Jangan menebak** skema data, isi file, atau konfigurasi yang belum dilihat. Minta file spesifik (path) dari [Bab 7](07-peta-kode.md).
2. Output edit sebagian file ditulis **gaya diff** (`-` baris dihapus, `+` baris ditambah); blok kode penuh hanya jika hampir seluruh file ditulis ulang.
3. Bahasa balasan: <Bahasa Indonesia / sesuaikan>.
4. Temuan baru → entri di [Bab 3](03-audit.md) dengan ID dan baris meta (oleh / tanggal / status / diverifikasi).
5. Bedakan "baca kode" dari "sudah diuji".
6. Di **akhir sesi**, bila ada perubahan, keputusan, kegagalan, atau hal yang ditunda, tambahkan entri ke [Bab 8](08-timeline.md) sesuai format di sana.
