#!/bin/zsh
# 미디어킷 PDF 만들기: index.html 을 고친 뒤 `zsh scripts/media-kit/build.sh`
#   → public/files/Gourmevel-MediaKit.pdf
set -e
OUT="${1:-public/files/Gourmevel-MediaKit.pdf}"
cd "$(dirname "$0")/../.."
node_modules/.bin/esbuild scripts/media-kit/kit.ts --bundle --tsconfig=tsconfig.json --outfile=scripts/media-kit/kit.js --log-level=warning
python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV; rm -f scripts/media-kit/kit.js' EXIT
sleep 1
node scripts/media-kit/print.mjs http://127.0.0.1:8765/scripts/media-kit/index.html "$OUT"
ls -la "$OUT"
