# Too small — toon short #2

Same toon engine as `moontoon` (cel shading, ink outlines, bean characters), new story and a sharper Shorts format:

- **Cold open hook**: starts at the climax ("Three seconds left…"), freeze-frame + rewind into the flashback.
- **Keyword captions**: one word at a time; key words pop bigger, yellow, uppercase.
- **Montage counter** 0 → 10,000 shots with quick cuts through day/night/rain/snow.
- **Slow-motion** jump and ball flight, white flash + crowd roar on the swish.
- **Loop ending**: a kid in the stands with a ball, the next "small guy".
- 1080×1920, **30 fps**, CRF 17, audio normalized to **−14 LUFS** (YouTube/Instagram target).

```bash
ln -s ../moon/node_modules node_modules
KOKORO_MODEL=kokoro.onnx KOKORO_VOICES=voices.bin npm run voice   # narration + word timings
npm run render                                                     # out/too-small.mp4
```
