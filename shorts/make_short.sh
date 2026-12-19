#!/bin/bash
# Usage: make_short.sh <spec.js> <work-dir> [stills|final]
# Renders a SolanaSweeper Short (1080x1920) with cinecode Quick mode.
# Output: <work-dir>/short.mp4 (master) and <work-dir>/upload.mp4 (<3.8 MB, for browser upload).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SPEC="$(realpath "$1")"; WORK="$2"; MODE="${3:-final}"
KIT="${CINECODE_KIT:-$HOME/cinecode}"
[ -d "$KIT" ] || git clone -q --depth 1 https://github.com/sarpstar/cinecode.git "$KIT"
command -v google-chrome >/dev/null && export PUPPETEER_EXECUTABLE_PATH="$(command -v google-chrome)"
mkdir -p "$WORK"; WORK="$(realpath "$WORK")"
[ -f "$WORK/STATE.md" ] || python3 "$KIT/scripts/init_film.py" "$WORK" --quick >/dev/null
# fonts (Space Grotesk + JetBrains Mono) from fontsource
if [ ! -f "$WORK/fonts/space-grotesk-latin-700-normal.woff2" ]; then
  (cd "$HERE" && [ -d node_modules/@fontsource/space-grotesk ] || npm i -s @fontsource/space-grotesk @fontsource/jetbrains-mono >/dev/null 2>&1)
  mkdir -p "$WORK/fonts"
  for w in 500 700; do cp "$HERE/node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-$w-normal.woff2" "$WORK/fonts/"; done
  for w in 400 700; do cp "$HERE/node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-$w-normal.woff2" "$WORK/fonts/"; done
fi
python3 "$HERE/build.py" "$SPEC" "$WORK" "$KIT"
cd "$WORK"
if [ "$MODE" = stills ]; then
  DUR=$(grep -oP '^// META DURATION: \K[0-9.]+' "$SPEC")
  AT=$(python3 -c "d=$DUR; print(','.join(f'{d*f:.1f}' for f in (0.08,0.3,0.55,0.75,0.95)))")
  timeout 600 python3 tools/make.py stills --at "$AT" > logs/stills.log 2>&1 || { tail -20 logs/stills.log; exit 1; }
  ls -dt review/stills-*/ | head -1; exit 0
fi
timeout 1800 python3 tools/make.py final --size 1080x1920 > logs/final.log 2>&1 || true
OUT=$(ls -t renders/*.mp4 2>/dev/null | head -1); [ -n "$OUT" ] || { tail -20 logs/final.log; exit 1; }
cp "$OUT" short.mp4
ffmpeg -loglevel error -y -i short.mp4 -c:v libx264 -preset veryfast -b:v 1000k -maxrate 1100k -bufsize 2000k -c:a aac -b:a 96k -movflags +faststart upload.mp4
ls -la short.mp4 upload.mp4; grep -E "^(NOT DELIVERED|qc:)" logs/final.log || true
