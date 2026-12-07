# Channel Bible: "ODD REASON" (working name)

> Working name; check YouTube, trademark and domain availability before locking it.
> Positioning: *Every strange decision has a reason. We find it.* Real stories only. Anything illustrative is labeled.

## 1. Visual identity (applies to all 10 videos)

| Element | Rule |
|---|---|
| Format | 1080×1920, 9:16, 30 fps, 35–55 s |
| World | Cinematic stylized **3D environments**: soft global illumination, volumetric light, depth of field, atmospheric haze, rich but natural color |
| Characters | **Flat 2D toon characters** composited into the 3D world: oversized round heads (≈ 40% of body height), off-white skin `#F4EFE6`, 4 px dark outline `#1A1A1E`, simple dot eyes with clear eyelids/brows for emotion, small oval bodies in solid clothing colors, thin limbs with rounded hands |
| Signature element (ours, not borrowed) | **The "Why?" tag**: a small mustard-yellow `#F2B632` speech-tag with a black "?" that pops above the key object in the hook and flips to "!" at the reveal. It appears in every video. |
| Palette anchors | Mustard `#F2B632` (brand), Deep teal `#14505C` (brand dark), plus each story's own environment palette |
| Lighting arc | Hook/setup in natural daylight → development drifts warmer/more contrasty → reveal gets a **motivated key light** (sunbeam, lamp, fire, lava glow) on the "answer" object → ending settles into a calm wide |
| Camera grammar | Average shot length 1.5–2.5 s; at least one drone/aerial establishing shot, one low-angle hero shot, one extreme close-up of a reaction; slow constant push-ins (never fully static) |
| Transitions | Hard cuts by default. Two signature transitions only: **"Tag Wipe"** (the Why-tag swells to fill the frame and opens on the next scene) and **Match Cut** (same shape, new scene) |
| Captions | 1–3 words per card, **Montserrat ExtraBold**, white with an 8 px black stroke, centered at 68% of frame height; key words in mustard `#F2B632`; numbers always in mustard |
| End frame | Last 1.5 s: calm wide shot + a mustard caption that answers the title in ≤ 6 words. No "like and subscribe" voiceover; a mid-video verbal CTA hurts retention. |

## 2. Reusable prompt blocks

**STYLE_BLOCK** (append to every image prompt):
`vertical 9:16 frame, stylized cinematic 3D environment with soft global illumination, volumetric light, subtle depth of field, atmospheric haze, combined with flat 2D cartoon characters with oversized round off-white heads, thick dark outlines, simple expressive dot eyes and eyebrows, solid-color clothing, thin limbs, clean composition with space in the lower-middle third for captions, polished animated YouTube Shorts aesthetic, high detail, no text, no watermark`

**NEGATIVE_BLOCK**: `photorealistic people, anime style, realistic human skin, extra limbs, distorted hands, text artifacts, logos, watermark, gore, cluttered composition, low resolution`

**ANIMATION_BASE** (append to every animation prompt):
`keep the 2D characters flat-shaded with consistent proportions and outline thickness; smooth eased motion; secondary animation on hair/clothing; subtle environmental motion (wind, particles, light flicker); camera never fully static`

## 3. Audio identity

| Element | Rule |
|---|---|
| Voice | American male or female narrator, 30–45, warm, conversational, slightly conspiratorial ("let me tell you something weird"). 165–175 wpm; it speeds up slightly at the reveal. |
| Music | A light pizzicato/marimba pulse for curiosity, then a cinematic swell (strings + low pad) at the reveal. Use one bed per video; licensed (Epidemic/Artlist) or original. **Never trending copyrighted songs.** |
| Signature sound | A soft two-note "tick-ding" every time the Why-tag pops. It becomes the audio brand. |
| Mix | Voice −16 to −14 LUFS short-term, music ducked 8–10 dB under VO, final master −14 LUFS integrated, −1 dBTP |

## 4. Production pipeline (per video)

1. Lock the script → record or generate the VO (ElevenLabs or a human) → get word timestamps.
2. Generate keyframes for each scene with the image prompts (Midjourney, Flux or Nano Banana), using the same character reference sheet throughout.
3. Animate each scene with image-to-video (Kling, Veo, Luma or Runway) using the animation prompts, 5 s clips; or animate the 2D characters in After Effects/Remotion over 3D backplates.
4. Edit in CapCut, Premiere or Descript: cut on the VO, add captions per the style, and the SFX and music bed.
5. QA with the checklist in each file → export H.264 1080×1920 at 16–20 Mbps.

## 5. Honesty rules

- Real names, dates and numbers appear only if they are in the sources listed.
- Composite or illustrative characters get an on-screen label in the first scene they appear: *"Illustration"*.
- Contested facts are worded with attribution ("an 1871 estimate", "the campaign says").
