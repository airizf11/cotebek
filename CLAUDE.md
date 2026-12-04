# CLAUDE.md

Sumber kebenaran proyek ada di `docs/` (portabel, juga dipakai di Claude Chat). File ini hanya pintu masuk + aturan khusus Claude Code — jangan menduplikasi isi docs di sini.

@docs/00-ringkasan-ai.md

## Aturan khusus Claude Code
- **Jangan pernah membaca, menampilkan, atau meng-grep `.env`** (termasuk `cat`, `grep -r` di root tanpa exclude). Nama variabel ada di `docs/01-overview.md` §1.5.
- Pakai **pnpm** (bukan npm/yarn). Jangan buat `package-lock.json`.
- Kerja bertahap: **audit dulu, tunjukkan daftar, baru eksekusi** setelah disetujui.
- Jangan baca `README.md` root sebagai sumber — sudah usang. Pakai `docs/` + kode.
- Butuh detail? Baca bab docs yang relevan (`docs/README.md` = daftar bab), lalu hanya file `src/` yang perlu. Jangan dump seluruh folder.
- Commit kecil & terpisah per topik, pesan conventional commit, rujuk ID docs bila ada (`fix: ... (AUD-002)`). Jangan push tanpa diminta.
- Image prod harus `--platform linux/amd64` (homeserver Intel); Mac ini arm64.
- Akhir sesi dengan perubahan: tambah entri di `docs/08-timeline.md`; temuan → `docs/03-audit.md`; backlog/keputusan → `docs/04-improvement.md`.
