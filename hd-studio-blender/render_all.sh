#!/bin/bash
# Barcha shotlarni ketma-ket render qiladi; to'xtasa qayta ishga tushirish mumkin (tayyor kadrlar o'tkazib yuboriladi).
cd "$(dirname "$0")"
for s in flood lens projector desk search stage; do
  echo "START $s $(date +%T)"
  SAMPLES=${SAMPLES:-16} blender -b -P shots.py -- $s all > logs/$s.log 2>&1
  echo "DONE $s $(date +%T) frames=$(ls render/$s | wc -l)"
done
echo ALLDONE
