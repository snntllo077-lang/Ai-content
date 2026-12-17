# He flew to the moon — 2D version

2D vector cartoon (SVG in Remotion), 1080×1920, 30 fps, 43 s, narrated.

- Voice: Kokoro TTS (`af_heart`, offline, free) → `public/vo/*.wav`, durations in `public/vo/lines.json`.
- Voice timing: `src/timeline.ts`; scenes: `src/scenes.tsx`; character/props: `src/art.tsx`.
- Music + SFX synthesised by `scripts/music2d.py` (numpy), ducked under the voice.

```bash
ln -s ../moon/node_modules node_modules   # or npm install
npm run render                            # out/he-flew-to-the-moon-2d.mp4
```
