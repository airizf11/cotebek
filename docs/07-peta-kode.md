# Bab 7 — Peta Kode

> Tujuan: mau membahas topik A → **cukup berikan docs + beberapa file**, bukan seluruh kode.
> Oleh: Claude Chat × riziyan · 2026-10-19 · diverifikasi: <baca kode / perkiraan dari nama file>

## 7.1 Cara pakai

1. Pilih topik di 7.3. Jalankan `docs/bundle.sh <topik>` → terbentuk `context-<topik>.txt` (docs + file inti, dengan header path). Unggah file itu ke sesi/AI mana pun. Tanpa script: salin manual path dari blok `bundle` topik tersebut.
2. Tulis tugasmu di bawahnya. Template:

   ```text
   Konteks proyek ada di file terlampir (docs + kode terpilih).
   Tugas: <apa yang mau dibahas/dikerjakan>
   Aturan: jika butuh file lain, sebutkan path-nya; jangan menebak isi file yang belum kulihat.
   Output edit sebagian file: gaya diff. Jawab dalam <bahasa>.
   ```
3. Jika AI meminta file tambahan, tambahkan **hanya itu**. Jika sering kurang, perbaiki blok topiknya di sini.

`docs/bundle.sh --list` menampilkan semua topik; `docs/bundle.sh --check` memeriksa peta ini masih cocok dengan isi repo (jalankan saat rilis).

## 7.2 Peta file

Ukuran: **S** < 60 baris · **M** 60–160 · **L** > 160 (tanda ≈ = perkiraan).

| File | Peran | Ukuran |
|---|---|---|
| `<path>` | <peran satu baris> | <S/M/L> |

### Siapa mengimpor siapa
- `<file>` → `<file>`, `<file>`

### Hubungan lintas file yang gampang terlewat
| Hal | Di mana |
|---|---|
| <mis. key/channel yang ditulis di satu file dan dibaca di file lain> | <file A (menulis), file B (membaca)> |

## 7.3 Peta topik → file

Daftar kunci topik: `marketing` · `timeline` · `<tambah di sini>`

Tiap blok `bundle` berisi **docs + file inti** (dibaca oleh `bundle.sh`; baris berawalan `#` diabaikan). Daftar "pendukung" ditambahkan hanya bila perlu.

### marketing · Landing page, copy, konten, harga — **tanpa kode**
Dokumen saja; klaim hanya dari lapis non-teknis dan tabel batas di Bab 2.

```bundle:marketing
docs/00-ringkasan-ai.md
docs/01-overview.md
docs/02-fitur.md
```

### timeline · Riwayat kerja kronologis (Bab 8) — **tanpa kode**
Hanya untuk membahas sejarah, menambah entri, atau membuat visualisasi; tidak ikut bundle topik lain.

```bundle:timeline
docs/00-ringkasan-ai.md
docs/08-timeline.md
```

### topik-contoh · <Judul topik> (F-xxx; AUD-xxx)
Pendukung: `<file>` (hanya bila <kondisi>).

```bundle:topik-contoh
docs/00-ringkasan-ai.md
docs/01-overview.md
# <path/file-inti-1>
# <path/file-inti-2>
```

<!-- Salin blok topik-contoh untuk topik baru; ganti kunci, hapus tanda # pada path yang nyata. Topik umum: auth, db, deploy, security, frontend-api. -->

## 7.4 Perawatan peta
- File baru di kode → tambahkan ke 7.2 dan ke blok topik yang relevan; file dihapus/diganti nama → perbarui juga.
- `docs/bundle.sh --check` melaporkan file kode yang belum tercantum di peta dan path di blok topik yang sudah tidak ada.
- Tambahkan `context-*.txt` ke `.gitignore` (keluaran script, bukan bagian repo).
- Topik baru: tambahkan blok `bundle` baru di 7.3; `--list` otomatis mengenalinya.
