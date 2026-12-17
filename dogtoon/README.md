# Biscuit — toon short #3

A stray dog waits at the same corner for seven years for the boy who shared his sandwich.

- **Story**: cold open in the present (old dog in the snow) → flashback (sandwich, red scarf, rain, snow) → the family moves, the chase → seasons montage, the dog greys → the young man returns → reunion → half a sandwich again.
- **New**: rigged toon dog (sit / lie / walk / run, tail wag, ears, brows, ageing), car with see-through windows, seasonal sets (petals, leaves, rain, snow), bloom post-processing, film grain, present = cold grade / past = warm grade.
- **Score**: synthesised piano + strings + music box with a recurring theme, footsteps, engine, wind; simple room reverb.
- 1080×1920, 30 fps, ~54 s, audio −14 LUFS.

```bash
ln -s ../moon/node_modules node_modules
npm install --no-save @react-three/postprocessing@2.16.3   # inside ../moon
KOKORO_MODEL=kokoro.onnx KOKORO_VOICES=voices.bin npm run voice
npm run render                                              # out/biscuit.mp4
```
