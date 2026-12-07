#!/bin/bash
# usage: scripts/odd_render.sh Odd01 v01 "01_burned_black_house"
set -e
cd "$(dirname "$0")/.."
mkdir -p out/odd
npx remotion render src/index.ts "$1" "out/odd/$2_raw.mp4" --codec=h264 --crf=18 --pixel-format=yuv420p --audio-bitrate=256k --concurrency=4 \
  --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell --log=error
ffmpeg -y -loglevel error -i "out/odd/$2_raw.mp4" -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 256k -movflags +faststart "out/odd/$3.mp4"
rm "out/odd/$2_raw.mp4"
ffprobe -v error -show_entries format=duration:stream=width,height -of csv=p=0 "out/odd/$3.mp4"
