#!/usr/bin/env bash
# MIRROWL production system: one-command setup (idempotent). Run from anywhere:
#   bash MIRROWL/setup.sh
# Installs: Python venv (Kokoro TTS, faster-whisper), models (~600 MB), Remotion engine (npm),
# then regenerates logo cut-outs, the SFX library (incl. sting) and engine public assets.
set -euo pipefail
cd "$(dirname "$0")"

echo "== python venv"
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/pip install -q --upgrade pip
.venv/bin/pip install -q kokoro-onnx soundfile faster-whisper numpy pillow

echo "== models"
mkdir -p .models/kokoro
for f in kokoro-v1.0.onnx voices-v1.0.bin; do   # MIT, hf.co/fastrtc/kokoro-onnx (Kokoro-82M weights: Apache-2.0)
  [ -s ".models/kokoro/$f" ] || curl -sSfL -o ".models/kokoro/$f" "https://huggingface.co/fastrtc/kokoro-onnx/resolve/main/$f"
done
# Whisper small.en downloads on first use into .models/whisper

echo "== engine (Remotion)"
(cd Engine && [ -d node_modules ] || npm install --no-audit --no-fund)

echo "== brand assets"
.venv/bin/python -I Brand_Assets/tools/cut_logo.py >/dev/null
.venv/bin/python -I Engine/scripts/sound.py library >/dev/null
(cd Engine && node scripts/prepare.mjs)

echo "== project media (re-download from CREDITS.json manifests)"
for p in Projects/*/assets/CREDITS.json; do
  [ -e "$p" ] && .venv/bin/python -I Engine/scripts/fetch_archive.py restore "$(dirname "$(dirname "$p")")"
done
echo "MIRROWL ready."
