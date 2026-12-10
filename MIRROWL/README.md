# MIRROWL — production system

Premium knowledge/storytelling videos: Shorts, Reels/TikTok and long-form YouTube. **€0 per video by default** (local AI voice, archival media, original sound, local render). Paid AI generation is an optional per-shot upgrade.

| Read first | |
|---|---|
| `BRAND_BIBLE.md` | colour, logo, type, safe zones, motion, sound, accuracy rules: the spec the engine implements |
| `DECISIONS.md` | **8 open brand decisions** found during setup (pronunciation, tagline, palette, niche, avatar…) |
| `TOOLS_AUDIT.md` | what is actually available, verified, with credits and limits |
| `Templates/STORYBOARD.md` | the storyboard format that drives every video |

## Setup (new container / machine)
```bash
bash MIRROWL/setup.sh      # venvs + narrator (Qwen3-TTS) + Whisper + Remotion + brand assets + project media. Idempotent.
```

## The brief's workflow → commands (run from `MIRROWL/`)
| Step | What | How |
|---|---|---|
| 1 Understand | topic, audience, format | `Research/<slug>.md` from `Templates/research.md` |
| 2 Research | claim ledger, every claim sourced | `Templates/research.md` §3. No ledger row, no claim. |
| 3 Script | hook → development → reveal → ending | `Scripts/<slug>.md` from `Templates/script.md` |
| 4 Storyboard | narration, visual, camera, light, transition, sound, AI prompt per scene | `Projects/<slug>/storyboard.json` (`Templates/STORYBOARD.md`) |
| 5 Visuals | archival media with licences | `Engine/scripts/fetch_archive.py search/get` |
| 6 Edit | voice, timings, sound, picture | `narrate.py` → `sound.py project` → `stills.mjs` (look) → `render.mjs` |
| 7 QC | automated gate + human checklist | `node Engine/scripts/qc.mjs Projects/<slug>` + `Templates/QC_CHECKLIST.md` |
| 8 Deliver | MP4 + captions.srt + media credits | `Final_Exports/<slug>/` + `Templates/description.md` |

Full command list: `Templates/STORYBOARD.md` → Pipeline.

## Structure
```
MIRROWL/
  Brand_Assets/   source/ (approved banner + avatar) · logo/ (pixel-exact cut-outs + seam data) · qc/ · tools/
  Engine/         Remotion engine: compositions Sting-16x9, Sting-9x16, Video (driven by a project) + scripts
  Projects/<slug>/  storyboard.json · timeline.json · assets/ (+CREDITS.json) · audio/ · qc/
  Research/ Scripts/ Storyboards/ Images/ Audio/ Video_Clips/ Templates/ Final_Exports/
```

## What exists now (all rendered and checked in this session)
- **Brand sting** 16:9 + 9:16 with original sound: `Final_Exports/brand/`. The owl's gold and silver halves close into one face (the mirror), then the wordmark opens from the MIRR|OWL split.
- **Channel trailer (pipeline test)**: 33 s Short, claim-free, archival CC0/PD media, narrator Qwen3-TTS `ryan`. Passed the QC gate: narration 100 % heard with no added words, media licensed and labelled, H.264 1080×1920 30 fps bt709, −14 LUFS / −1.4 dBTP, ≤ 1 flash/s.
- Brand motion kit in code: Night Gold grade + spotlight, 2.5D camera moves, **mirror wipe**, **gold|silver split** (the logo's idea applied to footage), light sweep, captions with gold keywords + scrim, SOURCE and provenance chips, editorial titles/numbers/quotes, end card.

## Known limits (honest)
- **Long-form (16:9)** is verified with stills (grade, chips, split, titles, 12 s end card with room for end-screen elements), but no full long-form render has run yet. Portrait images (statues) crop tightly in 16:9: set `fit: "contain"` or a deliberate `focus`.
- Logo is a **raster cut-out** (max ~1080p, no stroke animation) until a vector master exists (DECISIONS D6).
- The narrator (Qwen3-TTS `ryan`) is still a synthetic voice, and a preset that other Qwen users can also produce. A designed voice unique to MIRROWL (`design_voice.py`) or your own recorded voice would be more original (D9). It runs about 3.4× slower than real time on CPU: a 45 s Short takes about 2.5 min to narrate.
- Synthesized music beds are tasteful ambient, not emotional scores. Use licensed music for big moments.
- Render speed (4 CPU, no GPU): ~1.5 min per 25 s Short; a 10-min long-form will be ~35–45 min.
