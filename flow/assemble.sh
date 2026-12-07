#!/usr/bin/env bash
# Finish the Google Flow (Veo) clips into one 15 s, 3840x2160 commercial.
#
# Usage: ./assemble.sh shot1.mp4 shot2.mp4 [out.mp4]
#   shot1 = front-side tracking shot (8 s), shot2 = side-following shot (8 s)
#
# What it does:
#   - joins the two shots with a 0.5 s cross-dissolve -> exactly 15.0 s
#   - commercial grade: warm highlights, cool shadows, light contrast, fine grain
#   - upscales to 3840x2160 (lanczos + light sharpening). Note: this is an
#     upscale, not native 4K detail.
#   - audio: keeps Veo's own sound (engine, snow) and lays the Christmas music
#     bed from christmas-truck/public/audio/mix.wav under it, if present
set -euo pipefail
A=${1:?shot1.mp4}
B=${2:?shot2.mp4}
OUT=${3:-white-truck-christmas-4k.mp4}
BED="$(dirname "$0")/../christmas-truck/public/audio/mix.wav"

DA=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$A")
XF=0.5
OFF=$(python3 -c "print(max(0.1, min(${DA}, 7.5) - ${XF}))")

has_audio() { ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$1" | grep -q .; }

V="[0:v]trim=0:${DA},setpts=PTS-STARTPTS,fps=30,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1[a];\
[1:v]setpts=PTS-STARTPTS,fps=30,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1[b];\
[a][b]xfade=transition=fade:duration=${XF}:offset=${OFF},trim=0:15,setpts=PTS-STARTPTS,\
colorbalance=rs=-0.03:bs=0.04:rh=0.04:bh=-0.03,eq=contrast=1.05:saturation=1.06,\
scale=3840:2160:flags=lanczos,unsharp=5:5:0.45,noise=alls=3:allf=t,format=yuv420p[v]"

if has_audio "$A" && has_audio "$B"; then
  AUD="[0:a]atrim=0:${DA},asetpts=PTS-STARTPTS[x];[1:a]asetpts=PTS-STARTPTS[y];[x][y]acrossfade=d=${XF}[veo]"
  SRC="[veo]"
else
  AUD="anullsrc=r=48000:cl=stereo,atrim=0:15[veo]"
  SRC="[veo]"
fi
if [ -f "$BED" ]; then
  INPUTS=(-i "$A" -i "$B" -i "$BED")
  MIX="${AUD};[2:a]volume=0.55[bed];${SRC}[bed]amix=inputs=2:duration=longest:normalize=0,atrim=0:15,afade=t=out:st=14.4:d=0.6,alimiter=limit=0.89[aout]"
else
  INPUTS=(-i "$A" -i "$B")
  MIX="${AUD};${SRC}atrim=0:15,afade=t=out:st=14.4:d=0.6[aout]"
fi

ffmpeg -y -loglevel error "${INPUTS[@]}" -filter_complex "${V};${MIX}" \
  -map "[v]" -map "[aout]" -t 15 -c:v libx264 -preset slow -crf 16 -profile:v high -level 5.1 \
  -c:a aac -b:a 320k -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_type,width,height,duration -of compact "$OUT"
