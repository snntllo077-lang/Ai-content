# MIRROWL narrator: free TTS comparison (2026-12-10)

**Decision (chosen by ear, 2026-12-10): Qwen3-TTS, preset speaker `ryan`, 0.6B CustomVoice model, with the
narrator style instruction below.** This is now the default in `Engine/scripts/narrate.py`.

```
Calm, low, confident documentary narrator. Measured pace, slight pauses, quietly intriguing.
```

## Requirements
1. **Free**, with **commercial use allowed** for the weights *and* the voice. That rules out a lot. Not allowed:
   - ElevenLabs free tier (output is non-commercial).
   - XTTS-v2 (Coqui Public Model License).
   - Fish Audio S2 Pro (research licence).
   - OmniVoice (CC-BY-NC).
   - Pocket TTS voices from the Expresso and EARS sets (CC-BY-NC).
2. **Runs here**: CPU only (4 cores, no GPU), English (US audience).
3. **Survives the narration QC gate**: Whisper must hear every word of the script.

## Where the candidates came from
- **Hugging Face Open TTS Leaderboard** (objective metrics, published 2026-09-30). English word error rate (WER) top 5:
  Kokoro-82M, Supertonic-3, Fish S2 Pro, OmniVoice and Pocket TTS. Qwen3-TTS-1.7B-CustomVoice is #8 and Chatterbox is #7.
  https://huggingface.co/blog/open-tts-leaderboard
- **TTS Arena V2** (human votes, read 2026-12-10). The open models there score below the paid leaders:
  - Chatterbox 1489 ± 19 and Kokoro 1476 ± 20, a statistical tie.
  - ElevenLabs Multilingual v2 scores 1522 and the top paid model scores 1694.
  - Most 2026 open models (Qwen3-TTS, Supertonic-3, Pocket TTS) are not on the arena yet, so they were tested here.
  https://huggingface.co/spaces/TTS-AGI/TTS-Arena-V2
- **Licences** were read from each model card and LICENSE file on Hugging Face, not from blog summaries.

## Test
Every candidate read the same 37-word, claim-free line (`samples/2026-12-voice-test/test-text.txt`) on this CPU. Measurements:

| Metric | How it was measured |
|---|---|
| Speed | Generation time ÷ audio length (RTF; below 1 is faster than real time) |
| Intelligibility | Whisper small.en word error rate |
| Naturalness (machine estimate) | UTMOS22 (1–5) |
| Delivery | Words per minute and pitch range (5th–95th percentile, in semitones) |

Loudness-matched MP3s of the finalists are in `samples/2026-12-voice-test/`.

| # | Engine / voice | Licence | UTMOS | WER | WPM | Pitch range | RTF (CPU) |
|---|---|---|---|---|---|---|---|
| 01 | Kokoro `am_michael` (previous default) | Apache-2.0 | 4.41 | 0 % | 149 | 10.3 st | 0.26 |
| 02 | Kokoro `af_heart` | Apache-2.0 | 4.55 | 0 % | 167 | 9.1 st | 0.22 |
| 03 | Supertonic-3 `M1` | OpenRAIL-M | 4.52 | 0 % | 149 | 14.2 st | 0.25 |
| 04 | Supertonic-3 `F1` | OpenRAIL-M | 4.54 | 0 % | 149 | 19.0 st | 0.24 |
| **05** | **Qwen3-TTS 0.6B `ryan` + style** | **Apache-2.0** | **4.48** | **0 %** | **147** | **19.7 st** | **3.35** |
| 06 | Qwen3-TTS designed voice A (cloned) | Apache-2.0 | 4.52 | 0 % | — | — | 3.75 |
| 07 | Qwen3-TTS designed voice B (cloned) | Apache-2.0 | 4.49 | 0 % | — | — | 3.63 |
| 08 | Qwen3-TTS designed voice C (cloned) | Apache-2.0 | 4.55 | 0 % | — | — | 3.56 |
| 05b | Qwen3-TTS 1.7B `ryan` + style | Apache-2.0 | 4.46 | 0 % | 128 | 18.4 st | 4.62 |
| – | Chatterbox Turbo (built-in voice) | MIT | 4.46 | 0 % | 176 | 10.3 st | 2.29 |
| – | Chatterbox (built-in voice) | MIT | 4.49 | 0 % | 209 | 16.0 st | 3.38 |
| – | Pocket TTS `alba` / `george` / `michael` | CC-BY-4.0 | 4.49 / 4.43 / 4.40 | 0 % | 172–185 | 8–18 st | 0.45–0.59 |

## What the numbers do and don't say
- **Every candidate was perfectly intelligible** (0 % WER), and machine-estimated naturalness sits in a narrow 4.4–4.55 band.
  The objective metrics cannot separate the finalists. The choice was made **by ear**, which is the right test for a narrator.
- **What separates #05**: a natural-language style instruction controls the delivery. It also has a pitch range about twice
  Kokoro's (19.7 vs 10.3 semitones), so it sounds less monotone. Its pace of 147 wpm is in the usual documentary range.
- **Cost of #05**: it runs about 3.4× slower than real time on this CPU, so a 45 s Short takes about 2.5 min of narration time.
  It samples at random, so `narrate.py` re-generates any scene where Whisper does not hear every word, keeps the best of 3 takes,
  and seeds each take.
- **Trade-off taken knowingly**: `ryan` is a built-in voice that any Qwen3-TTS user can produce. A designed voice (#06–08)
  would be unique to MIRROWL. This matters for the "inauthentic content" risk (DECISIONS.md D9). The pipeline supports both:
  set `voice.id` to `design_A`, `design_B` or `design_C`, or create a new one with `Engine/scripts/design_voice.py`.

## Usage
```bash
bash MIRROWL/setup.sh                                                       # installs .venv-qwen (torch CPU) + weights
.venv/bin/python -I Engine/scripts/narrate.py Projects/<slug>               # storyboard.voice, default qwen/ryan
.venv/bin/python -I Engine/scripts/narrate.py Projects/<slug> --engine supertonic --voice M1   # fast draft voice
```
Per scene, `"style": "Slower, almost a whisper, building suspense."` changes the delivery for that scene only.

## Free cloud options, not used
Azure AI Speech F0 includes 0.5 M neural characters a month. Google Cloud Text-to-Speech has a monthly free tier; the
Chirp 3 HD numbers differ between Google's own pricing pages. Both allow commercial use, but both need a cloud account with
billing enabled (a card). Neither was tested. The unofficial "Edge read-aloud" TTS endpoints are not licensed for this use
and are excluded.

## Update 2026-12-11: the 0.6B model ignores the style line
`qwen_tts` (0.1.1, `generate_custom_voice`) sets `instruct = None` for the 0.6B model. Sample 05 and every video up to MCO v2
were therefore read by plain `ryan`; the style instruction above never applied. Only the 1.7B model follows it.

The owner asked for a more realistic and slightly faster voice, so the 1.7B model was tested with three style lines on three
MCO lines (hook, the numbers-heavy arrival line, the burn line), seed 1, no time-stretch:

| Style | hook | arrival | burn | Notes |
|---|---|---|---|---|
| "Like a real person telling a friend a gripping true story…" | 137 wpm | 130 wpm | 127 wpm | 1.2 s of noise before one line |
| **"Confident American narrator of a fast-paced YouTube Short…"** | **186 wpm** | **147 wpm** | **173 wpm** | all words except one number line at 95 % (retaken in production) |
| "Relaxed male voice… like a podcast host" | 118 wpm | – | – | a statement read as a question; stopped |

**Decision (D7b):** 1.7B `ryan` with the fast-paced Short narrator line is the default. Videos may add `voice.tempo`
(MCO v3: 1.08) with `voice.gap` [0.5, 0.32] so natural pauses survive. Generation is ~5× slower than real time on this CPU.
