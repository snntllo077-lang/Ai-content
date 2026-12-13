#!/usr/bin/env bash
# Full pipeline: narration -> frames -> audio -> MP4.  Run from shorts/guitar-school.
set -euo pipefail
python3 scripts/tts.py                      # audio/voice_raw.wav + timeline.json
node scripts/render.mjs frames 4            # out/frames/*.jpg + out/cues.json
python3 scripts/audio.py                    # audio/mix.wav (music + SFX + voice, -14 LUFS)
ffmpeg -y -loglevel error -framerate 30 -i out/frames/%05d.jpg -i audio/mix.wav \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -movflags +faststart \
  -c:a aac -b:a 192k -shortest out/guitar-school-short.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of compact out/guitar-school-short.mp4
