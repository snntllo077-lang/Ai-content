# Why Money Changes People's Behavior — 2D stickman animation

A fully procedural animated YouTube video, about 8 min 53 s long, at 1920x1080 and 30 fps. It is built with Remotion (React and SVG), local neural TTS and synthesized audio.

## Pipeline
```bash
npm install
npm run tts      # Kokoro TTS: script/script.json -> public/vo/*.wav, public/narration.wav, src/generated/timeline.json, out_subtitles.srt
npm run sound    # Music, SFX, ambience and ducking -> public/mix.wav (-16 LUFS)
npm run stills   # Contact sheet of key frames -> out/contact.png
npm run render   # Full film -> MP4
# YouTube loudness:
ffmpeg -i out/film_raw.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=7 -c:a aac -b:a 256k out/why-money-changes-people.mp4
```
The TTS step needs `pip install kokoro-onnx soundfile` and the model files `kokoro-v1.0.onnx` and `voices-v1.0.bin` (pass their folder with `--model DIR`). The score step needs `numpy` and `scipy`. Generated WAVs are git-ignored; regenerate them with the two commands above.

## Structure
| Path | Purpose |
|---|---|
| `script/script.json` | Screenplay: 12 scenes (cold open, 10 chapters, final message) |
| `SCREENPLAY.md` | Voice-over with timestamps and a shot description per line (storyboard) |
| `src/rig/` | Stickman rig (joint-angle poses, faces, looks, walk/run cycles locked to distance travelled) |
| `src/world/` | Sets, props, camera with parallax and shake |
| `src/scenes/A–D.tsx` | The 12 scenes; shots are keyed to the narration timeline |
| `src/Film.tsx` | Scene sequencing, chapter cards, transitions (flash, iris, coin wipe, whip), audio |
| `scripts/score.py` | Procedural music beds per chapter, about 30 SFX types, reverb, side-chain ducking, limiter |

## Research cited on screen
- Brickman, Coates & Janoff-Bulman (1978), lottery winners and happiness.
- Vohs, Mead & Goode (2006), *Science*: money priming reduces helping.
- Piff et al. (2012), *PNAS*: drivers of expensive cars yield less at crosswalks.

## Known limitations
- The narrator is Kokoro TTS (a blend of the American male voices am_michael and am_fenrir), not a human or an ElevenLabs voice. To upgrade, replace `public/vo/*.wav` with the same file names, rerun `npm run tts` (timings come from the WAV lengths), then rerun sound and render.
- Music and SFX are synthesized, not recorded samples. This keeps them copyright-free (no Content ID claims), but they are less rich than a licensed library.
