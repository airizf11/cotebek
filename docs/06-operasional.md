# Bab 6 — Operasional

> Runbook singkat. Perintah bertanda `<...>` harus disesuaikan.
> Oleh: Claude Chat × riziyan · 2026-10-19 · diverifikasi: <baca kode / sudah dijalankan>

## 6.1 Alur deploy
1. <build>
2. <publish / push>
3. <jalankan di server>
4. Pengecekan setelah deploy: <health check, log>

Env/secret: <di mana disimpan; **tidak** di dalam image/repo>.

## 6.2 Backup & restore
```bash
# backup
<perintah>
# restore (uji dulu di lingkungan kosong)
<perintah>
```

## 6.3 Memeriksa komponen
<cara melihat antrian, job, cache, proses, log>

## 6.4 Troubleshooting

| Gejala | Kemungkinan penyebab | Rujukan |
|---|---|---|
| <gejala> | <penyebab> | <AUD-xxx> |

## 6.5 Checklist rilis
- [ ] Backup terbaru ada
- [ ] Build lolos
- [ ] Smoke test jalur utama: <sebutkan>
- [ ] Tag/versi rilis bisa di-rollback
- [ ] Entri Bab 3/4 yang terkait diperbarui (status + tanggal) dan dirujuk di commit/PR
- [ ] Entri timeline ([Bab 8](08-timeline.md)) untuk sesi/rilis ini sudah ditambahkan
- [ ] `docs/bundle.sh --check` bersih (peta kode di Bab 7 masih mutakhir)
