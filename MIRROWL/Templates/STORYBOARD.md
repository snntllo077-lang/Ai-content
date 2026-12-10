# storyboard.json: the one file that drives a video

`Projects/<slug>/storyboard.json` is both the production storyboard (the brief's STEP 4) and the engine's input.
Working example: `Projects/channel-trailer/storyboard.json`. Blank start: `Templates/storyboard.template.json`.

## Top level
| Field | Type | Default | Meaning |
|---|---|---|---|
| `slug` | string | — | folder name, export name |
| `title` | string | — | working title |
| `format` | `short` \| `long` | `short` | 1080×1920 or 1920×1080, 30 fps |
| `voice` | `{engine, id, style, size, speed, leadIn}` | `qwen`, `ryan`, narrator style, `0.6B`, 1.0, 0.25 | Narrator. `engine`: `qwen` (brand default), `supertonic` or `kokoro`. `id`: voice. `style`: Qwen speaking instruction (default: calm, low documentary narrator). `size`: Qwen `0.6B` or `1.7B`. `speed`: Kokoro/Supertonic only. `leadIn`: silence before the first word |
| `captions` | bool | short: true, long: false | burned-in captions |
| `endCard` | bool | true | logo end card (Shorts 4.5 s, Long 12 s for end-screen elements) |
| `ownAssets` | string[] | [] | files you own (your photos/footage), exempt from CREDITS.json |

## Scene
| Field | Type | Meaning |
|---|---|---|
| `id` | string | unique, used for timing |
| `narration` | string | what is said and captioned. End factual sentences with claim ids `[C1]` (stripped from captions). |
| `spoken` | string | optional TTS-only spelling (numbers, names). `MIRROWL` → "Mirror Owl" is automatic. |
| `style` | string | optional Qwen speaking instruction for this scene only (e.g. "Slower, almost a whisper, building suspense."). |
| `pauseAfter` | seconds | silence after the line (default 0.35) |
| `duration` | seconds | only for scenes without narration |
| `visual` | object | see below |
| `text` | `{kind, value, sub?}` | `title` · `kicker` · `number` · `quote`. Max one per scene. |
| `source` | string | **SOURCE chip**. Required (QC) whenever narration/text has a number or a quote. Write only the source (`Federal Reserve History`): the engine adds the `SOURCE ·` prefix. Max 26 characters on Shorts (longer is cut off; QC warns). |
| `label` | string | provenance chip: `ARCHIVAL · NYSE, 1930`, `ILLUSTRATION`, `AI RECONSTRUCTION` |
| `keywords` | string[] | caption words set in gold (one per chunk max) |
| `transition` | `cut` \| `fade` \| `mirror` \| `sweep` | into this scene. `mirror` = signature (max 2 per Short). |
| `sfx` | (`hit` \| `whoosh` \| `shimmer` \| `riser`)[] | at the scene start; mirror adds a whoosh |
| `shot` | `{angle, movement, lighting, aiPrompt, notes}` | production notes (not rendered) |

## Visuals
| `type` | Fields | Use |
|---|---|---|
| `image` | `src`, `origin`, `move` (`pushIn` `pullOut` `panLeft` `panRight` `rise` `fall` `static`), `focus` [x,y] 0–1, `grade` (`nightGold` `mono` `natural`), `fit` | archival photos, art, stills |
| `video` | `src`, `origin`, `grade`, `startFrom` (frames), `muted` | footage, AI clips |
| `split` | `src`, `origin`, `focus` | the mirror metaphor: one image, left half gold, right half silver |
| `type` | `bg` (optional image, darkened) | typographic moments |

Portrait images in 16:9 (statues, portraits) crop to a narrow band: use `fit: "contain"` (blurred fill behind) or set `focus` on the eyes.

`origin`: `archival` · `own` · `stock` · `ai`. **`ai` requires `label: ILLUSTRATION` or `AI RECONSTRUCTION`**, and QC fails otherwise.

## Pipeline (from `MIRROWL/`)
```bash
.venv/bin/python -I Engine/scripts/fetch_archive.py search met "marble head"     # find media
.venv/bin/python -I Engine/scripts/fetch_archive.py get met 255057 Projects/<slug> --as apollo.jpg
.venv/bin/python -I Engine/scripts/narrate.py Projects/<slug>      # voice + word timings + narration QC
.venv/bin/python -I Engine/scripts/sound.py project Projects/<slug> # music bed (ducked) + sfx
cd Engine
node scripts/prepare.mjs ../Projects/<slug> && SCALE=0.4 COLS=4 node scripts/stills.mjs Video scenes   # look first
node scripts/render.mjs ../Projects/<slug>                         # → Final_Exports/<slug>/
node scripts/qc.mjs ../Projects/<slug>                             # automated gate
```
