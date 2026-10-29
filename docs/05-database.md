# Bab 5 — Database

> **Status: kerangka.** Jika proyek tidak memakai database, tulis `Tidak berlaku` dan jelaskan di mana state/data disimpan.
> Sumber kebenaran = skema asli (`pg_dump --schema-only`, introspeksi ORM, atau file migrasi), **bukan** tebakan dari query.
> Oleh: Claude Chat × riziyan · 2026-10-19 · diverifikasi: <skema asli / baca kode>

## 5.1 Latar belakang
<engine & versi, di mana DB berjalan, bagaimana skema dibuat/dikelola, apa yang hilang/tidak diketahui>

## 5.2 Tabel dan kolom

| Tabel | Kolom penting | Dipakai di |
|---|---|---|
| `<tabel>` | `<kolom>` | `<modul>` |

## 5.3 Constraint & relasi yang diasumsikan kode (verifikasi di DB)
- <unique / FK / cascade yang dipakai `ON CONFLICT`, join, dsb.>

## 5.4 Constraint / index yang diusulkan
| Usulan | Terkait |
|---|---|
| <usulan> | AUD-xxx |

## 5.5 Alur migrasi
1. Backup penuh.
2. <langkah: ambil skema → baseline → migrasi bertahap>

## 5.6 Catatan
- Jangan menulis kredensial atau connection string di dokumen ini.
