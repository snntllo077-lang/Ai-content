# Why people over 50 do yoga (even if they can't touch their toes)

A vertical 3D-cartoon explainer reel (1080×1920, 30 fps, 41 s). It copies the **format** of a reference reel
(object-under-threat hook, a cross-section mechanism, a mascot reacting, a "But why…?" twist, a loop ending, and a "COMMENT ___" CTA)
and applies it to a new idea. Everything is generated locally: the animation is code (Remotion/SVG), the voice is Kokoro TTS,
and the music and SFX are synthesized.

## Beat map (structure copied from the reference)

| Reference beat | This video | Time |
|---|---|---|
| "Ship is about to explode." | "This man is about to hit the floor." | 0.0 |
| "And all it did was bend one tiny spike." | "…step off one tiny curb." (macro shot + mascot puffs up) | 2.0 |
| "Those spikes aren't blades." (literal gag cutaway: chef) | "His legs aren't weak." (Walt curls a giant dumbbell) | 4.1 |
| Cross-section: vial of acid, plates, battery | Cross-section: ankle sensors (lime glow), nerve (orange), brain | 5.4 |
| "…the entire mine explodes." | "…the whole body tips over." | 15.0 |
| "But why build a bomb with a battery that doesn't work yet?" | "But why would someone who can't even touch their toes do yoga?" | 16.5 |
| "Because a normal battery slowly drains." | "Because yoga isn't really about bending." | 19.8 |
| History (WWI, copied design, COPY stamp) | Evidence (study board 60+, "#1" stamp, CDC) | 26.7 |
| Loop: "…a ship bends one tiny spike." + COMMENT ZERO | Loop: "…step off one tiny curb." + COMMENT YOGA | 34.2 |

## Facts used (verified)
- Balance relies on proprioceptors in the ankle and foot. Proprioception declines with age.
- In adults 60+, yoga produced small improvements in balance and medium improvements in mobility (Youkhana et al., *Age and Ageing*, 2016, meta-analysis).
- Falls are the leading cause of injury among adults 65+ (CDC).

## Commands
```bash
npm install
pip install kokoro-onnx soundfile scipy pyloudnorm
# Kokoro model files (GitHub release) → ./models
mkdir -p models && curl -L -o models/kokoro.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx \
  && curl -L -o models/voices.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
npm run voice      # scripts/script.json → public/audio/voice.wav + src/timeline.json (word timings)
npm run render     # synthesizes the SFX and music → out/yoga50.mp4
npm run stills -- 1.0 6.5 16.2   # review frames
```
To use your own voice-over (for example ElevenLabs), replace `public/audio/voice.wav`, update the clause times in `src/timeline.json`, then run `npm run render`.

Your handle and CTA word are in `src/brand.ts`. The script is in `scripts/script.json`. Every animation cue is tied to a spoken word (`wordAt`), so it stays in sync if you change the script or voice.

## Files
- `src/components/Person.tsx`: the character rig (Walt, Rosa, Dr., extras). Big heads, thick ink outlines, gradient shading.
- `src/components/Critters.tsx`: the mascot bird (puffs up when shocked, like the reference's pufferfish) and the brain.
- `src/components/Env.tsx`: the street with the curb, the garage gym, the living room, the yoga studio and the lab.
- `src/scenes/Leg.tsx`: the hatched cross-section of the leg (sensors and nerve).
- `src/scenes/ScenesA.tsx`, `ScenesB.tsx`: the 13 beats.
- `scripts/sound.py`: SFX (whooshes on cuts, pops, zaps, stamps, record scratch, impact), a 112 BPM music bed with ducking, and the mix at −14 LUFS.
