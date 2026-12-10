# MIRROWL — Tool audit (verified 2026-12-10)

Everything here was checked in this environment, not assumed. "Verified" means a real call or run succeeded.

## Verdict

**Paid AI generation is effectively unavailable right now** (Higgsfield 0.1 credits, ElevenLabs 70 characters left, Kling not authorized). The production system is therefore built to be **€0 per video by default**:

> real archival media (CC0 / public domain) + 2.5D cinematic camera + procedural atmosphere + local AI narration + original synthesized sound → rendered locally in Remotion.

Paid AI generation is an **optional upgrade per shot** (reconstructions only), not a dependency.

## 1. Local software (cloud container)

| Tool | Version | Status | Role |
|---|---|---|---|
| Remotion | 4.0.545 | ✅ installed (`Engine/`) | Compositing, motion design, typography, final render |
| Chromium headless shell | 1243 (preinstalled) | ✅ | Remotion's renderer |
| Node.js | 22.23 | ✅ | Engine, scripts |
| FFmpeg | 6.1.1 (libx264, libx265, aac, libopus, libmp3lame) | ✅ | Encode, loudness, conforming clips |
| Python | 3.13 + venv `MIRROWL/.venv` | ✅ | Pipeline tools |
| **Qwen3-TTS** 0.6B CustomVoice (torch CPU, `.venv-qwen`) | Apache-2.0 | ✅ verified: ~3.4× slower than real time; trailer narration 100 % heard | **Brand narrator** (voice `ryan`, D7). Can also design and clone a unique voice. |
| **Supertonic-3** (ONNX, CPU) | OpenRAIL-M | ✅ verified: ~4× faster than real time | Draft and fallback voice |
| **Kokoro-82M TTS** (ONNX, CPU) | v1.0, Apache-2.0 | ✅ verified: 3 scenes in ~10 s | Fallback voice |
| **faster-whisper** `small.en` | CPU int8 | ✅ verified | Word timestamps for captions + narration QC |
| Pillow / NumPy | 13.0 / 2.5 | ✅ | Logo cut-outs, grading, QC sheets |
| Fonts | Cormorant Garamond, Montserrat (OFL, via @fontsource) | ✅ | Brand typography |
| Hardware | 4 CPU, 15 GB RAM, no GPU | ⚠️ | Local diffusion (image/video generation) is not practical. Use archival media or cloud generators. |

The container is ephemeral. `MIRROWL/setup.sh` reinstalls everything (venv, models, npm) in one command.

## 2. Connected AI / creative services

| Service | Account state (checked) | Usable for | Limit / note |
|---|---|---|---|
| **ElevenLabs** | Free tier, **9,930 / 10,000** chars used, resets **2026-12-20** | Premium TTS, SFX, music, image/video gen | ~70 chars left. **Free-tier output is non-commercial only and needs attribution** (ElevenLabs help center), so the 2026-12-20 reset does not make it usable on a monetized channel. Production use needs a paid plan (Starter or higher). |
| **Higgsfield** | Free plan, **0.1 credits**; 2 free "cameo" gens | Image/video generation (Kling, Veo, etc. via Higgsfield) | No credits. |
| **Kling AI** (plugin) | ❌ needs authorization (claude.ai connector settings) | Image→video, text→video | Not available until you connect it. |
| **Adobe** (Express / Firefly / Photoshop APIs) | ✅ signed-in account (`auth`) | Background removal, generative expand, upscaling, Express designs, font tools | Quota by plan, not checked per tool. Good for thumbnails and image cleanup. |
| **Canva** | ✅ connected, no Brand Kit | Thumbnails, social graphics | Brand Kit is a paid Canva feature; templates still usable. |
| **Descript / OpusClip** | connected | Long-form → Shorts clipping, transcript editing | Useful once long-form exists. |
| **Hugging Face** | ✅ via proxy (downloads) | Open models (Qwen3-TTS, Supertonic, Kokoro, Whisper) | Used for model downloads only. |
| Telegram plugin | ❌ failed to connect | — | Not needed for production. |

## 3. Free media sources (reachable, licence recorded per file)

| Source | Licence | Best for |
|---|---|---|
| The Met Open Access (`collectionapi.metmuseum.org`) | **CC0** for objects with `isPublicDomain: true` | Classical marble sculpture, antique objects, manuscripts: the brand's core imagery. (Note: `v1/search` was retired 2026-10-01; the fetcher uses `v1.1`.) |
| Art Institute of Chicago (`api.artic.edu`) | **CC0** for `is_public_domain: true` | Paintings, prints, historic photography |
| Library of Congress (`loc.gov`) | Per item: the fetcher accepts only "No known restrictions" / public domain, downloads the TIFF master | American business & financial history, Wall Street, industry, portraits. **Best primary source for US business stories.** Flaky (503 bursts): the fetcher retries. |
| Wikimedia Commons | **Per file** (PD, CC0, CC-BY, CC-BY-SA). CC-BY/SA need on-screen or description credit | Anything historical. Always read the file's licence. Strict bot rate limits: only standard widths (≤2880 px), and a 10-min cool-down if you burst. Prefer LoC for LoC scans. |
| NASA Image Library (`images-api.nasa.gov`) | Generally not copyrighted (NASA-produced), exceptions noted per item | Space, Earth, science |

`Engine/scripts/fetch_archive.py` searches these (`met`, `aic`, `loc`, `commons`, `nasa`), downloads the full-resolution file and writes the licence + attribution into `Projects/<slug>/assets/CREDITS.json`. Description credits are generated from that file, and `restore` re-downloads all media from it (images are not stored in git). Verified: all five sources, and a byte-identical restore.

## 4. What this means for quality

| Need | €0 route (now) | Upgrade route (when funded) |
|---|---|---|
| Historical scenes | Real archival photos and art. Stronger for credibility than AI. | AI reconstruction only where no record exists, labelled "AI RECONSTRUCTION" |
| Psychology / abstract topics | Classical sculpture + typography + symbolic procedural visuals | Kling / Veo clips of human expression and environments |
| Narration | Qwen3-TTS `ryan` with a narrator style instruction (chosen by ear over Kokoro, Supertonic-3, Pocket TTS and Chatterbox; `Audio/voice/VOICE_TEST.md`) | Your own recorded voice (best for long-form trust and D9), or a **paid** ElevenLabs plan |
| Music | Engine-synthesized ambient beds (original, no licence risk) | Licensed library (YouTube Audio Library is free for use on YouTube) |
| Motion | Remotion: 2.5D camera, mirror wipes, light sweeps, particles, captions | Same engine. AI clips drop in as `video` scenes. |

## 5. Recommended spend (only if you want the upgrade)

1. **First: voice.** Narration quality has the biggest effect on retention per dollar. A paid TTS tier or your own mic.
2. **Second: image→video for 2–4 hero shots per video** (Kling via Higgsfield or direct). Animate *real* archival stills or brand-styled reconstructions; never generate fake "evidence".
3. Everything else stays local.
