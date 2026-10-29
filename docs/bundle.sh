#!/usr/bin/env bash
# Membuat satu file konteks (docs + kode terpilih) dari peta di docs/07-peta-kode.md
#
#   docs/bundle.sh --list           daftar topik
#   docs/bundle.sh <topik>          buat context-<topik>.txt di root repo
#   docs/bundle.sh --check          cek peta masih cocok dengan isi repo
#
# Sumber kebenaran: blok ```bundle:<topik> di docs/07-peta-kode.md
set -euo pipefail
cd "$(dirname "$0")/.."

# ---- konfigurasi (sesuaikan per proyek) ----
PROJECT_NAME="CoTEBek"
SRC_DIRS="src"                                   # folder kode untuk --check (pisahkan spasi)
SRC_EXT="ts"                                     # ekstensi kode (pisahkan spasi), mis. "ts tsx" atau "py"
IGNORE_DIRS="node_modules dist build .git .next __pycache__ .venv"
# --------------------------------------------

MAP="docs/07-peta-kode.md"
[ -f "$MAP" ] || { echo "Tidak menemukan $MAP" >&2; exit 1; }

arg="${1:-}"

if [ "$arg" = "--list" ]; then
  grep -o '^```bundle:[A-Za-z0-9_-]*' "$MAP" | sed 's/^```bundle://'
  exit 0
fi

if [ "$arg" = "--check" ]; then
  rc=0
  prune=()
  for p in $IGNORE_DIRS; do prune+=(-not -path "*/$p/*"); done
  for d in $SRC_DIRS; do
    [ -d "$d" ] || { echo "PERINGATAN: SRC_DIRS '$d' tidak ada" >&2; continue; }
    for e in $SRC_EXT; do
      while IFS= read -r f; do
        grep -qF "$f" "$MAP" || { echo "BELUM ADA DI PETA : $f"; rc=1; }
      done < <(find "$d" -type f -name "*.$e" ${prune[@]+"${prune[@]}"} | sort)
    done
  done
  while IFS= read -r f; do
    [ -f "$f" ] || { echo "TIDAK ADA DI REPO : $f"; rc=1; }
  done < <(awk '/^```bundle:/{f=1; next} f && /^```/{f=0; next} f' "$MAP" | grep -Ev '^[[:space:]]*(#|$)' | sort -u || true)
  [ "$rc" -eq 0 ] && echo "Peta kode cocok dengan repo."
  exit "$rc"
fi

topic="${arg:?pakai: docs/bundle.sh <topik> | --list | --check}"
files=$(awk -v t="$topic" '$0=="```bundle:"t {f=1; next} f && /^```/ {exit} f' "$MAP" \
  | grep -Ev '^[[:space:]]*(#|$)' || true)
if [ -z "$files" ]; then
  echo "Topik '$topic' tidak ditemukan atau kosong. Topik yang ada:" >&2
  "$0" --list >&2
  exit 1
fi

out="context-$topic.txt"
{
  echo "# Konteks proyek $PROJECT_NAME — topik: $topic — dibuat $(date +%F)"
  echo "# Aturan: jika butuh file lain, sebutkan path-nya; jangan menebak isi file yang belum dilihat."
} > "$out"

missing=0
for f in $files; do
  if [ ! -f "$f" ]; then
    echo "PERINGATAN: $f tidak ada (dilewati)" >&2
    missing=$((missing + 1))
    continue
  fi
  printf '\n===== %s =====\n' "$f" >> "$out"
  cat "$f" >> "$out"
done

echo "Selesai: $out ($(wc -l < "$out") baris, $(( $(wc -c < "$out") / 1024 )) KB, $missing file hilang)"
