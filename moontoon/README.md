# He flew to the moon — toon version

Toon-shaded 3D short in the style of the reference clip: bean characters with round white heads and black stick limbs, cel shading + ink outlines, one word on screen at a time, a cut every 1.5–2 s. 1080×1920, 24 fps, 33 s, male narration.

- `scripts/voice.py` — Kokoro TTS (offline), phrase by phrase → `public/narration.wav` + word timings in `src/timeline.json`.
- `src/shots.tsx` — 18 shots, each starts on a word of the narration (`W('fan')`, `LN(7)`), so the picture follows the voice.
- `src/toon.tsx` — cel ramp, inverted-hull outlines; `src/chars.tsx` — characters; `src/props.tsx` — rocket, sets.
- `scripts/music.py` — score + SFX synthesised from the same timings.

```bash
ln -s ../moon/node_modules node_modules
KOKORO_MODEL=kokoro.onnx KOKORO_VOICES=voices.bin npm run voice   # only to change the words or voice
npm run render                                                     # out/he-flew-to-the-moon-toon.mp4
```
