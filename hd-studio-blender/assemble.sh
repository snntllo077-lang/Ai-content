#!/bin/bash
# Blender kadrlari -> 4K plastinka (3840x1608, 24 fps) -> Remotion'da titr va ovoz bilan yakuniy 4K video.
set -e
cd "$(dirname "$0")"
mkdir -p plates
for s in flood lens projector desk search stage; do
  ffmpeg -v error -y -framerate 24 -i render/$s/%04d.png \
    -vf "scale=3840:1608:flags=lanczos,unsharp=5:5:0.5:5:5:0.0" -c:v libx264 -crf 12 -preset medium -pix_fmt yuv420p plates/$s.mp4
done
printf "file '%s'\n" plates/flood.mp4 plates/lens.mp4 plates/projector.mp4 plates/desk.mp4 plates/search.mp4 plates/stage.mp4 > plates/list.txt
ffmpeg -v error -y -f concat -safe 0 -i plates/list.txt -c copy ../hd-studio-intro/public/plate.mp4
cp audio/mix.wav ../hd-studio-intro/public/mix.wav
cd ../hd-studio-intro
npx remotion render src/index.ts Cinema4K out/HD_STUDIO_cinema_4K_master.mp4 --codec=h264 --crf=14 --pixel-format=yuv420p --concurrency=3
ffmpeg -v error -y -i out/HD_STUDIO_cinema_4K_master.mp4 -c:v libx264 -crf 19 -preset slow -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart out/HD_STUDIO_cinema_4K.mp4
echo ASSEMBLED
