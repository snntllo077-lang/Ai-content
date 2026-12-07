# White Truck — Christmas Interstate Commercial (prompt pack)

Target: 15 s, 16:9, 4K (or 1080p), photoreal live-action look, 2 shots in one take.
Recommended model: **Kling 3 Pro** (multi-shot, 4K/60, up to 15 s).
Fallbacks: **Veo 3.1** (best photoreal + native audio, 8 s per clip → chain 2 clips),
**Seedance 2.5** (Higgsfield default, up to 30 s, 4K).

## Realism fixes baked into the prompts (why they differ from the brief)

1. **Heavy snow + blazing sunset can't happen at once.** Heavy snow needs full cloud cover.
   The prompts use a *snow squall breaking up*: snow is still falling, with a low sun cutting
   under the cloud deck at the horizon. This is the real-world version, and it's what stops the "CGI" look.
2. **Thousands of lights on every tree along an interstate reads as a theme park.** Lights are
   *dense on the near trees, fading into the distance*. That keeps the scale believable.
3. **"High speed" in heavy snow + traffic** → models exaggerate it and get warping wheels.
   Ask for "steady highway speed, ~65 mph", and let motion blur sell the speed.
4. **A blank white trailer** tends to make models invent logos. The negative prompt blocks text and branding,
   and the trailer is described as a "plain unmarked white dry-van trailer".

## Step 1 — Keyframe (image → video gives far better truck consistency)

Model: Seedream 5 Pro / FLUX 3 / GPT-Image 2.x, 16:9, highest resolution.

```
Photograph, 3/4 front view from a low camera car, of a modern long-nose American semi-truck with a
spotless glossy pearl-white cab and a plain unmarked white 53-foot dry-van trailer, driving on a wide
four-lane snowy interstate at dusk. Tasteful multicolor Christmas mini-lights outline the grille, cab
roofline, sun visor, mirror arms and trailer edges. Light snow squall: large snowflakes caught in the
headlights. The low sun breaks under a dark cloud deck on the horizon, with gold, orange and pink fading
into deep blue overhead. Tall snow-covered spruce trees line both shoulders, wrapped in warm and
multicolor string lights and glowing ornaments, densest near camera and thinning into the distance. Wet,
packed-snow asphalt reflects the lights and the sunset. Three small passenger cars follow far behind,
headlights glowing through the snow. Shot on ARRI Alexa 35, 35mm anamorphic lens, f/2.8, natural motion
blur on the wheels and road, real film grain, commercial car-ad cinematography, HDR.
No text, no logos, no lettering, no license plate text.
```

## Step 2 — Video (Kling 3 Pro, multi-shot, start_image = keyframe)

Settings: 15 s · 16:9 · 4K · native audio on · cfg ~0.5

```
Shot 1 (0–7s): Low dramatic front-side tracking shot from a camera car just ahead and to the left of the
white semi-truck. The truck charges toward camera at steady highway speed, about 65 mph. Its chrome
wheels spin with real motion blur, snow sprays off the tires, and the multicolor Christmas lights on the
grille and mirrors glint. Snowflakes streak past the lens, and the light-covered spruce trees whip by in
the background.

Shot 2 (7–15s): The camera arcs smoothly around the cab to a side-following shot, parallel to the truck
at the same speed and framing the full length of the white cab and plain white trailer. Lit spruce trees
streak past in shallow-focus bokeh. The low golden sun flares between the trees and reflects off the
glossy white paint and the wet road. Small cars follow at a safe distance behind, headlights soft in the
snow. The truck holds its lane steadily, then the camera settles into a stable side hero frame.

Same truck in both shots: pearl-white long-nose cab, white trailer, multicolor lights. Audio: deep diesel
engine hum, tire hiss on wet snow, wind, faint distant sleigh bells. Live-action commercial footage,
ARRI Alexa, anamorphic, film grain, photoreal, not CGI.
```

Negative prompt:
```
text, logo, lettering, brand, sticker, decal, watermark, license plate characters, CGI, 3D render,
cartoon, video game, plastic look, oversaturated, warped wheels, morphing truck, extra wheels, duplicate
trailer, flickering lights, floating cars, cars driving through each other, oncoming traffic in our lane
```

## Fallback — Veo 3.1 (two 8 s clips, then cut together)

Clip A = Shot 1 text + style line. Clip B = Shot 2 text + style line, with the **last frame of clip A
as start image**. Join with a 6-frame cross-dissolve in CapCut, Descript or Remotion (this repo already has Remotion).

## Finishing (optional, makes a big difference)

- Upscale: Topaz Video (via Higgsfield `upscale_video` or ElevenLabs `topaz-video-upscale-v2`).
- Grade: lift the warm highlights a little and keep the shadows teal/blue. This sells the "real ad" look.
- Music: licensed or AI-generated orchestral bed (ElevenLabs Music), mixed under the engine sound.
- End card (if needed later): a 2 s hold on the side hero frame for a logo or tagline. It's kept clean now, as requested.

## Cost reference (verify before running)

- Higgsfield: Seedance 2.5 / Cinema Studio 3.0 → run `estimate_video_cost` first; the account currently has 0.1 credits.
- ElevenLabs: video models need a paid plan; the account is on the free tier.
- Kling direct (klingai.com): Kling 3 Pro, 15 s, is the most direct route.
