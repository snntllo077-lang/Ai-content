#!/usr/bin/env bash
# MIRROWL production system: one-command setup (idempotent). Run from anywhere:
#   bash MIRROWL/setup.sh             # everything, incl. the brand narrator (Qwen3-TTS "ryan")
#   bash MIRROWL/setup.sh --no-qwen   # skip .venv-qwen (torch CPU ~1.5 GB + ~3 GB models); Kokoro/Supertonic only
# Installs: Python venv (Kokoro + Supertonic TTS, faster-whisper), models, Remotion engine (npm),
# then regenerates logo cut-outs, the SFX library (incl. sting) and engine public assets.
set -euo pipefail
cd "$(dirname "$0")"
QWEN=1; [ "${1:-}" = "--no-qwen" ] && QWEN=0

echo "== python venv"
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/pip install -q --upgrade pip
.venv/bin/pip install -q kokoro-onnx supertonic soundfile faster-whisper numpy pillow

if [ "$QWEN" = 1 ]; then
  echo "== qwen venv (brand narrator)"
  [ -x .venv-qwen/bin/python ] || python3 -m venv .venv-qwen
  .venv-qwen/bin/pip install -q --upgrade pip
  .venv-qwen/bin/pip install -q --extra-index-url https://download.pytorch.org/whl/cpu torch torchaudio qwen-tts soundfile
  # Apache-2.0 weights into the Hugging Face cache (Base / VoiceDesign models download on first use)
  HF_HUB_DISABLE_PROGRESS_BARS=1 .venv-qwen/bin/python -c "from huggingface_hub import snapshot_download as d; d('Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice'); d('Qwen/Qwen3-TTS-Tokenizer-12Hz')" >/dev/null
fi

echo "== models"
mkdir -p .models/kokoro
for f in kokoro-v1.0.onnx voices-v1.0.bin; do   # MIT, hf.co/fastrtc/kokoro-onnx (Kokoro-82M weights: Apache-2.0)
  [ -s ".models/kokoro/$f" ] || curl -sSfL -o ".models/kokoro/$f" "https://huggingface.co/fastrtc/kokoro-onnx/resolve/main/$f"
done
# Whisper small.en downloads on first use into .models/whisper; Supertonic-3 (~400 MB) into ~/.cache/supertonic3
.venv/bin/python -c "from supertonic import TTS; TTS(auto_download=True)" >/dev/null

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
