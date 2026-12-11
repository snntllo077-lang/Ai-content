# storyboard.json: the one file that drives a video

`Projects/<slug>/storyboard.json` is both the production storyboard (the brief's STEP 4) and the engine's input.
Working example: `Projects/channel-trailer/storyboard.json`. Blank start: `Templates/storyboard.template.json`.

## Top level
| Field | Type | Default | Meaning |
|---|---|---|---|
| `slug` | string | — | folder name, export name |
| `title` | string | — | working title |
| `format` | `short` \| `long` | `short` | 1080×1920 or 1920×1080, 30 fps |
| `voice` | `{engine, id, style, size, speed, tempo, gap, takes, leadIn}` | `qwen`, `ryan`, narrator style, `1.7B`, 1.0, 1.0, [0.36, 0.24], 1 (3 with a tempo), 0.25 | Narrator. `engine`: `qwen` (brand default), `supertonic` or `kokoro`. `id`: voice. `style`: Qwen speaking instruction (default: confident, fast-paced Short narrator; a long video may set a calmer one). `size`: Qwen `1.7B` (follows `style`) or `0.6B` (faster, **ignores `style`**). `takes`: clean takes heard per line, the tightest kept. `gap`: with a tempo, pauses inside a line longer than `gap[0]` are cut to `gap[1]`. `speed`: Kokoro/Supertonic only. `tempo`: any engine, e.g. 1.12 = 12 % faster read with the same pitch (rubberband time-stretch after the take, pauses inside lines cut per `gap`, scene pauses scaled; cached takes are reused). `leadIn`: silence before the first word |
| `captions` | bool | short: true, long: false | burned-in captions |
| `captions` (scene) | bool | true | `false` hides captions during that scene, e.g. a closing title that shows the spoken words |
| `endCard` | bool | true | logo end card (Shorts 4.5 s, Long 12 s for end-screen elements) |
| `look` | `brand` \| `film` | `brand` | `brand`: Night Gold identity. `film` (owner-approved per video): full colour with a teal/orange split-tone grade, deep-navy plates, amber captions, telemetry cyan for reference data and Mars orange for the value that matters (pass tones `cool`/`hot`). Without an end card the last 0.4 s dips to black and the music fades over 0.9 s |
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
| `text` | `{kind, value, sub?}` | `title` · `kicker` · `number` · `quote` · `scale` · `bars` · `pass` · `signal`. Max one per scene. `number` also takes `count: true` (digits run up from 0) and `focusIn: true` (arrives out of focus). `scale`: `{value, sub, ratio, big, small, word}`: a wide band labelled `big` (a human hair) with a line `ratio` as wide labelled `small` (the error) striking beside it on the narrated `word`. `bars`: `{value, sub, bars: [{label, value}], word}`: a ratio as bars, the last one stretching from the first's length to its own on `word` while `value` ("×4.45") counts up from ×1. `pass`: `{lines: [{km, label, word, tone}]}` (tone `gold` | `silver` (dashed: a threshold) | `ivory`; anything else falls back to gold): altitude lines drawn at true scale over a `planet.py` limb (same `kmPx`/`limbY`/`radiusKm`), each on its word. `signal`: `{word, note, clock, label}`: a telemetry trace that flatlines on `word`; `clock` ("09:04:52") counts to the documented UTC time of loss at that word. |
| `source` | string | **SOURCE chip**. Required (QC) whenever narration/text has a number or a quote. Write only the source (`Federal Reserve History`): the engine adds the `SOURCE ·` prefix. Max 26 characters on Shorts (longer is cut off; QC warns). |
| `label` | string | provenance chip: `ARCHIVAL · NYSE, 1930`, `ILLUSTRATION`, `AI RECONSTRUCTION` |
| `keywords` | string[] | caption words set in gold (one per chunk max) |
| `transition` | `cut` \| `fade` \| `mirror` \| `sweep` | into this scene. `mirror` = signature (max 2 per Short). |
| `sfx` | (`hit` \| `whoosh` \| `shimmer` \| `riser` \| `drop`)[] | at the scene start; `"shimmer@glasses"` fires on that narrated word instead. `"drop@vanished"`: a telemetry carrier tone from the scene start that cuts dead on the word. Mirror adds a whoosh |
| `shot` | `{angle, movement, lighting, aiPrompt, notes}` | production notes (not rendered) |
| `shots` | `[{word \| at, visual, label?, source?, punch?}]` | **cuts inside the scene** (fast edit): from each shot's narrated `word` (or `at` s into the scene) the picture changes. `visual` is merged onto the scene's visual when the type matches (a tighter framing of the same page: `{"zoom": 2.3, "focus": [0.3, 0.6]}`) and replaces it otherwise (a different photo: a full visual). Text, captions and the source chip carry on; `label` changes the provenance chip from the cut on (QC warns when a cut to another file keeps the scene's label). The cut lands 0.06 s before the word, 5 % tight, settling in 0.3 s (`punch: false` for a plain cut). Shot 0 keeps the scene's parallax clip and rack focus, rendered only up to the first cut; later shots use 2D moves. Aim for a new picture every 1.5–2.5 s on Shorts |

## Visuals
| `type` | Fields | Use |
|---|---|---|
| `image` | `src`, `origin`, `move` (`pushIn` `pullOut` `panLeft` `panRight` `rise` `fall` `static`), `focus` [x,y] 0–1, `grade` (`nightGold` `mono` `natural`), `fit`, `pull` `{word, at?, blur?}`, `zoom`, `pixelated`, `parallax` `{move, amount}` | archival photos, art, stills. `pull` = rack focus: soft until the narrated word, then sharp (a camera effect: never on data such as telescope images). `parallax` = 2.5D: a real depth-separated camera move (`dolly` `pull` `truckLeft` `truckRight` `rise` `fall` `orbit`, `amount` 0.03–0.10) pre-rendered by `parallax.py` to `assets/px/<id>.mp4`; every pixel stays an original pixel. `pixelated`: enlarge a tiny original as blocks instead of smoothing it |
| `video` | `src`, `origin`, `grade`, `startFrom` (s), `rate`, `muted`, `fit` (`contain` = whole frame over its own blurred fill), `zoom` (contain: >1 crops the sides), `move`, `focus` | footage. Cut clips to their own files (`ffmpeg -ss … -t …`) and keep source videos out of `assets/` (e.g. `raw/`): every file in `assets/` is copied for render. SD 4:3 archive: `fit: contain`, `zoom` 1.3–1.6 |
| `compare` | `before`, `after`, `origin`, `grade` (default `natural`), `focus`, `word` / `at`, `hold`, `labels` | before/after: the mirror seam enters from the right on `word`, holds with both halves side by side, then completes. Align the two images first (same framing) |
| `document` | `src`, `origin`, `zoom`, `zoomTo`, `focus`, `focusTo`, `tone` (`paper` \| `photo`), `marks` `[{boxes, word \| at}]` | the receipt: a scanned page or figure as paper on the dark plate, gold marker sweeping over the quoted lines on the narrated word. `boxes` are 0–1 of the image (get them from `pdftotext -bbox`); `at: -1` = already marked |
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
.venv-qwen/bin/python -I Engine/scripts/parallax.py Projects/<slug>  # 2.5D clips for every `parallax` scene (after narration: uses scene lengths)
.venv/bin/python -I Engine/scripts/planet.py Projects/<slug> --dur 10  # optional: Mars limb plate at true scale for `pass`
cd Engine
node scripts/prepare.mjs ../Projects/<slug> && SCALE=0.4 COLS=4 node scripts/stills.mjs Video scenes   # look first
node scripts/render.mjs ../Projects/<slug>                         # → Final_Exports/<slug>/
node scripts/qc.mjs ../Projects/<slug>                             # automated gate
```
