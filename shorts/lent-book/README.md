# Short: "He lent his friend ONE book…"

**v2, `release/lent-book-short-v2.mp4`:** the same story, narration and timing, restyled after a reference Short. Characters are 2D cut-out cartoons standing in lit 3D sets with PBR materials, an environment light, warm practical lamps, depth of field, light bloom and film grain. Captions are small, sentence-case and 1–2 words long. The on-screen extras now live inside the scenes: the phone screen counts the missed calls, and a "$20" price tag sits on the table. The v1 stick-figure scene is kept in `web/scene_v1_stick.js`.

Vertical Short, 1080×1920, 30 fps, about 45 s. It has stick figures in a toon-shaded 3D world, fast cuts, word-by-word captions and an energetic male narrator. Everything is made by code with free, open-source tools. There are no stock assets and no paid APIs.

| Layer | Tool (licence) |
|---|---|
| Narration | Kokoro-82M via `kokoro-onnx` (Apache-2.0), voice blend `am_puck` 70% + `am_fenrir` 30%, speed 1.06 |
| 3D | Three.js r170 (MIT): MeshToon materials, inverted-hull outlines, PCF soft shadows. Rendered headless in Chromium (Playwright) |
| Captions and overlays | Canvas 2D composited over the WebGL frame, Montserrat Black (OFL) |
| Music and SFX | Synthesised in NumPy/SciPy (no samples): 124 BPM comedic loop, 19 effects |
| Mix and encode | pyloudnorm for −14 LUFS integrated with a −3.6 dBFS peak. FFmpeg encodes H.264 High, CRF 17, AAC 192k |

## Build

```bash
cd shorts/lent-book
npm install                                     # three
pip install kokoro-onnx soundfile scipy pyloudnorm
# model files (GitHub release of kokoro-onnx), path set in scripts/tts.py:
#   kokoro-v1.0.onnx, voices-v1.0.bin
./scripts/build.sh                              # -> out/lent-book-short.mp4
```

Preview single frames without a full render:
`STILLS=out/check node scripts/render.mjs stills 1.0,12.5,30.2`

## How it fits together

- `script.txt`: the 16 narration sentences.
- `scripts/tts.py`: synthesises the narration one sentence at a time and adds a gag pause after some sentences. It writes `timeline.json` with the start and end of every sentence and estimated word timings (weighted by letter count).
- `web/scene.js`: the whole film. It holds the worlds (street, city with a billboard, shop exterior, shop interior, studio), a rigged stick-figure builder with poses and expressions, and 30 shots tied to word times. It also builds the caption chunks and overlay pops, and outputs the SFX cue list. Every frame is a pure function of the frame number.
- `scripts/render.mjs`: a static server plus 4 Chromium pages rendering in parallel. Frames go to `out/frames`, cues to `out/cues.json`.
- `scripts/audio.py`: builds the SFX and music. The music drops out on "total silence". It compresses the voice, ducks the music under it and limits the mix.

Changing a sentence in `script.txt` and running `build.sh` re-times every shot, caption and sound automatically.
