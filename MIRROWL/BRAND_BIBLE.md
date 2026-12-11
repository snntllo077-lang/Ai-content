# MIRROWL — Brand Bible (production spec)

This file is the source of truth for every MIRROWL production. The engine (`Engine/src/lib/brand.ts`) uses the same values. Change both together and only with owner approval.
Items marked **[OPEN]** are waiting on a decision in `DECISIONS.md`.

---

## 1. Brand core

| | |
|---|---|
| Name | **MIRROWL** = MIRR(or) + OWL. The logo shows the idea: the owl's face is **half gold, half silver**, as if mirrored. |
| Promise (on banner) | **LOOK CLOSER · SOURCES IN EVERY VIDEO** |
| Philosophy | Curiosity starts here. Stay curious. Think deeper. Know more. |
| Audience | English-speaking, US first. Smart, skeptical, mobile-first. |
| Categories | Facts · Psychology · Business stories · History · Money, power and influence · Mysteries · Human behavior **[OPEN: focus, see D5]** |
| Language | All narration, titles, captions: natural US English. |

**What makes a video MIRROWL:** dark luxury with a documentary's honesty. Every claim is sourced and shown on screen. The look is gold on near-black, and the move that recurs is the **mirror**: two halves meeting, a hidden side revealed.

---

## 2. Colour

### Production palette (UI, typography, grading): from the brief
| Token | Hex | Use |
|---|---|---|
| `black` | `#050505` | Base plate, letterbox, end card |
| `charcoal` | `#151515` | Panels, chips, secondary plates |
| `goldAntique` | `#C6A15B` | Rules, frames, secondary accents |
| `goldWarm` | `#D4AF6A` | Highlighted words, numbers, key lines |
| `ivory` | `#E8E3D8` | Primary text and captions |
| `bronze` | `#60451F` | Shadows in the gold grade, deep accents |

### Logo palette (measured from the approved banner/avatar, logo only)
| Token | Hex | Source |
|---|---|---|
| `logoGold` | `#E5A73F` (shadow `#C88D2A`, highlight `#F6C35A`) | median of gold logo pixels, banner |
| `logoSilver` | `#E2E0DD` (shade `#C9C6C4`) | median of silver logo pixels, banner |

The logo's gold is brighter and more saturated than the brief's golds, and the logo's silver half is not in the brief's palette at all. **[OPEN: D4]** Until that is decided: the logo is always the master raster, never recoloured. Everything else uses the production palette.

Contrast on `#050505` (WCAG, computed): ivory 15.9:1, goldWarm 9.8:1, goldAntique 8.4:1, all pass AAA for text. `bronze` is 2.3:1: **never use it for text**.

---

## 3. Logo

| File | What | Max clean size |
|---|---|---|
| `Brand_Assets/source/youtube-banner-2560x1440.png` | Approved banner (YouTube spec, safe area passes; see `qc/banner-safe-area.png`) | — |
| `Brand_Assets/source/avatar-800x800.png` | Approved avatar | — |
| `Brand_Assets/logo/owl-mark.png` | Owl, pixel-exact cut-out from the banner, RGBA | 337×365 px (≤1.25× upscale) |
| `Brand_Assets/logo/wordmark.png` | "MIRROWL" (MIRR silver, OWL gold), RGBA | 945×139 px |
| `Brand_Assets/logo/logo.json` | Gold/silver seam position (`seamRatio` 0.4985) for the mirror animation | — |

Rules
- Dark plates only (≤ `#151515`). The cut-outs carry their glow and fringe on light backgrounds.
- Never recolour, redraw, outline, add effects inside the mark, or stretch.
- Clear space = the owl's eye diameter on all sides.
- The owl is a **signature, not a watermark**. It appears in the sting and end card, plus at most one story moment if the owl symbol means something there. No corner bug.
- **[OPEN: D6]** There is no vector master. The raster limits the logo to 1080p and rules out stroke-draw animation.

Regenerate cut-outs: `python3 Brand_Assets/tools/cut_logo.py`

---

## 4. Typography

| Role | Font | Weight | Shorts (1080×1920) | Long (1920×1080) |
|---|---|---|---|---|
| Editorial titles, chapter cards, quotes | **Cormorant Garamond** (OFL) | 600–700 | 96–128 px | 72–110 px |
| Captions | **Montserrat** (OFL, same geometry as the wordmark) | 800 | 64 px, sentence case | 46 px |
| Labels, source chips, kickers | Montserrat | 600, +0.18em tracking, UPPERCASE | 26 px min | 22 px min |
| Big numbers | Cormorant Garamond | 700 | up to 260 px | up to 220 px |

- Ivory for primary text. **Gold only for the one word that matters** in a line (max 1 per caption chunk).
- Shorts captions: 1–4 words per chunk, one line, ≤ 18 characters. Long: one line, ≤ 42 characters.
- Text never moves while it is being read: in 0.4 s (fade + 12 px rise, ease-out-expo), hold, out 0.25 s.
- At most **two text layers** on screen at once (e.g. caption + source chip).

---

## 5. Frame and safe zones

**Short-form (Shorts / Reels / TikTok), 1080×1920.** No platform publishes an official organic safe zone, and third-party figures disagree. MIRROWL uses one conservative zone that clears all three platforms:

| Edge | Keep clear | Why |
|---|---|---|
| Top | 220 px | status bar, search, "Shorts" tab |
| Bottom | 480 px | title, channel, music, CTA |
| Right | 140 px | like / comment / share rail |
| Left | 60 px | |

→ **Text safe area x 60–940, y 220–1440.** Caption baseline sits at y ≈ 1360, over a soft scrim. Faces and key subjects go in the upper 2/3.

**Long-form 1920×1080:** title-safe 5% (96/54 px). Captions are not burned in (YouTube CC from `captions.srt`), except for key-phrase emphasis.

**Grade, "Night Gold":** blacks to `#050505`, saturation −30 %, highlights warmed toward `goldWarm`, shadows toward `bronze`, vignette 30 %, film grain ≈ 6 %. Archival B/W material stays B/W with a slight warm tone.

---

## 6. Motion language

| Element | Spec |
|---|---|
| **Signature: Mirror wipe** | Frame splits at the centre line, the halves slide apart (gold edge left, silver edge right) and reveal the next shot. Chapter changes only, max 2 per Short. |
| Gold light sweep | Diagonal specular pass across a title, logo or object. Once per reveal. |
| Camera on stills | Never static: push-in 4–8 % per shot, or a slow pan towards the point of interest. Ease in-out. |
| Cuts | On narration word boundaries (from `timeline.json`). Default = hard cut; dissolves only for a passage of time. |
| Atmosphere | Dust particles in light, volumetric rays, smoke. Subtle (≤ 15 % opacity), seeded, never in front of text. |
| Pace | Shorts: new visual information every 1.5–3 s. Long: every 4–8 s. |
| Forbidden | Lens-flare spam, glitch, zoom punches on every word, emoji, stock "subscribe" animations. |

---

## 7. Sound

| | |
|---|---|
| Master | **−14 LUFS integrated, −1 dBTP true peak** (YouTube does not raise quiet uploads; −14 is the de-facto reference) |
| Voice | Always dominant. Music ducks −12 dB under narration; SFX ≤ −6 dB under voice. |
| Music | Original (engine synth) or licensed with a written licence in `Audio/music/LICENSES.md`. A different bed per video. |
| SFX | Sparse: 1 impact per ~8 s max in Shorts. Low-frequency hit on the key reveal, soft whoosh on the mirror wipe, shimmer on the logo. Cut below 30 Hz. |

### Voice
- Narrator: **Qwen3-TTS, preset voice `ryan`**, **1.7B model** (free, local, Apache-2.0). Voice decided 2026-12-10 (D7), delivery 2026-12-11 (D7b), comparison in `Audio/voice/VOICE_TEST.md`. Style instruction: *"Confident American narrator of a fast-paced YouTube Short. Quick, energetic, warm and natural delivery, crisp emphasis, short pauses."* The 0.6B model ignores style instructions. Per-scene `style` may change the delivery (slower, a near-whisper for a reveal); a long-form video may set a calmer `voice.style`; never change the voice itself inside a video or between videos.
- Draft or fallback voices: Supertonic-3 `M1` (fast) or Kokoro `am_michael`. Not for published videos without a new decision.
- Pronunciation lexicon (enforced in `Engine/scripts/narrate.py`): **MIRROWL → "Mirror Owl"**. Tested with Whisper: "Mirrowl" was heard as "Meryl"/"Mural", "Mirr-owl" as "morale". **[OPEN: D1]**
- Spoken "Know more" is heard as **"no more"** (homophone). **[OPEN: D2]**

---

## 8. Story structure

| Part | Shorts (30–60 s) | Long (8–15 min) |
|---|---|---|
| Hook | 0–3 s: contradiction, surprising fact (sourced), or a question that hurts not to answer. No greeting. | 0–30 s: cold open on the most striking moment, then the promise of the video. |
| Development | Each beat reveals one new piece of information. | Chapters every 2–3 min, each ending on an open question. |
| Reveal | The key answer at 70–85 % of the runtime. | The climax at ~80 %. |
| Ending | One line that reframes the hook. Optional sign-off. Loop-friendly last frame. | Takeaway + sign-off + end card (20 s, YouTube end-screen safe). |

---

## 9. Accuracy and sources (non-negotiable)

1. No claim is scripted before it is in `Research/<slug>.md` with a source. Primary sources (archives, filings, papers, official data) come before secondary ones (books, major outlets), which come before tertiary ones (Wikipedia: used only to find the primary source).
2. Every number, date, quote and named action on screen carries a **source chip** (`SOURCE · Federal Reserve History`).
3. Status labels: *documented* (say it plainly) · *disputed* ("historians disagree…") · *theory/legend* ("the story goes…"; never shown as fact).
4. Reconstructions (AI, illustration, 3D) carry a chip **"ILLUSTRATION"** or **"AI RECONSTRUCTION"**, and are never used for an event that has real footage or a real photo.
5. Quotes: verbatim, from the original source, attributed. No quote-site quotes.
6. The YouTube description lists every source with a link (template: `Templates/description.md`). That keeps the banner's promise.

---

## 10. Platform formats

| | Shorts | Reels / TikTok | Long |
|---|---|---|---|
| Frame | 1080×1920, 30 fps | 1080×1920, 30 fps | 1920×1080, 30 fps (60 for motion-heavy) |
| Length | 30–60 s | 20–45 s | 8–15 min |
| Export | H.264 High, CRF 16, yuv420p, AAC 320k 48 kHz | same | same, or ProRes for the archive |
| Captions | burned in | burned in | `.srt` upload + burned key phrases |

## Approved variant: the film look (2026-12-10)
The owner asked for a full-colour, short-film treatment of the Mars Climate Orbiter Short, without the logo end card. It is a per-video option (`"look": "film"` in the storyboard), not a change to the identity: the default stays Night Gold. Fonts, chips, captions and the sourcing rules are unchanged. Colours: amber `#FFC24B` for highlights, Mars orange `#FF6A3D` for the value that matters, telemetry cyan `#5AD7FF` for reference data, deep navy `#0E1B33` → `#03060C` for plates. Archival photos keep their real colour under a teal-shadow / warm-highlight grade. Make it the default only with the owner's approval.

