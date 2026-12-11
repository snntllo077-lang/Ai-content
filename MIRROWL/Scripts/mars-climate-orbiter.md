# Script — mars-climate-orbiter

**Format:** Short (~105 words). Runtime: see `Scripts/mars-climate-orbiter-publish.md` (final specs from QC)
**Voice:** Qwen3-TTS `ryan`, narrator style (DECISIONS D7; the 1.7B model was already benchmarked and is not better, see `Audio/voice/VOICE_TEST.md`)  **Claim ledger:** `Research/mars-climate-orbiter.md`
**Written with:** youtube-agent `yt-script` (hooks scored by `hookscore.py`), `yt-package` (`title.py`), `yt-seo`

## Hooks (`hookscore.py`, three rounds, 19 written; the top five that survived the accuracy check are shown)
| # | Hook | Verdict | Formula | Weakest |
|---|---|---|---|---|
| 1 | You've never seen a spacecraft lost like this. In 1999, its own computer had the right numbers, but nobody used them. | 68 WORKABLE | The Impossible Claim | curiosity. **Rejected for accuracy:** the board says the navigators "did not know until long after launch" that the spacecraft sent these figures, and that an early comparison "might have" caught the error. "Nobody used them" goes further than the report. |
| **2 (used)** | You'd never guess what lost NASA a Mars orbiter. Its own computer had the right numbers. | **62 WORKABLE** (with "in 1999"; the year moved to the on-screen kicker) | The Impossible Claim | curiosity |
| 3 | Your spacecraft can have the right answer and still be lost. Here's how NASA did it in 1999. | 58 WORKABLE | — | curiosity; "your spacecraft" reads oddly |
| 4 | You learned this conversion in school. In 1999, one NASA file skipped it, and a Mars orbiter never came back. | 50 WEAK | The Impossible Claim | curiosity; presumes what the viewer learned |
| 5 | This spacecraft did its math in metric, and got it right. NASA lost it anyway. | 38 WEAK | — | address, curiosity |

Dropped before scoring: any hook with a dollar figure (no orbiter-only cost in the sources, ledger §6). The first round had no "you" and scored 29–46. Addressing the viewer raised Address from 26 to 76.

Why hook 2: it states the paradox the video resolves. A spacecraft was lost while holding the correct numbers. "You'd never guess" sets up the answer (a units mix-up), which arrives at 40 % as the receipt.

## Script
| Beat | Narration | Claim | [ON SCREEN] |
|---|---|---|---|
| HOOK | You'd never guess what lost NASA a Mars orbiter. | M0 | The Delta II launch, Dec 11, 1998, as a **2.5D dolly**: depth-separated parallax on the archival still, so smoke, rocket and tower move apart. Kicker **LOST AT MARS · 1999** · hit |
| | Its own computer had the right numbers. | M4 | The orbiter under its NASA / JPL / Lockheed Martin cover at Kennedy, 2.5D orbit; **rack focus snaps sharp on "right"** · shimmer |
| SETUP | Small thruster bursts kept it steady on the way. Each was logged for the navigators. | M2, M3 | The orbiter itself in the clean room, 2.5D truck left · fade |
| RECEIPT | The spec said newton-seconds. The ground software wrote pound-seconds. | M5 | **The receipt**: NASA mishap board report p. 17. The marker sweeps "Newton-seconds (N-s)" on *newton*, the camera travels down the paragraph, and the marker sweeps "pounds (force)-seconds (lbf-s)" on *pound* · hit |
| | So the pushes were underestimated, by a factor of 4.45. | M6 | **Ratio bars**: "what the navigators modeled" (1) and "what the thrusters did", which stretches to exactly 4.45× on *factor* while **×4.45** counts up · "1 pound-force = 4.45 newtons" · hit |
| WARNING | By April, the numbers looked off. Concerns went by email, and slipped through the cracks. | M7, M8 | Mirror wipe → report p. 22: marker on "the team relied on e-mail to solve problems," then on "'slipping through the cracks.'" |
| TWIST | On board, the same math was done in metric. Correctly. | M4 | **Back to p. 17**. The two wrong phrases are still marked, and the camera rises to the line between them: "The AMD software installed on the spacecraft used metric units for the computation and was correct." It is marked on *metric* · shimmer |
| ARRIVAL | The plan was to pass 226 kilometers above Mars. The survivable minimum was 80. It came in at about 57. | M9 | **Mars's limb rendered at true scale** (Viking colour mosaic, 2.6 px per km, slowly turning). Each altitude line draws across the planet on its number: 226 ivory, 80 silver dashed, 57 gold. ILLUSTRATION · ALTITUDES TO SCALE · riser |
| LOSS | The signal vanished 49 seconds early, and never came back. | M10 | The orbiter's own first photo of Mars (Sept 7, 1999, 200 px original, pixels enlarged as blocks). A gold carrier trace runs while a UTC clock reaches **09:04:52**, then it flatlines on *vanished*: **Loss of signal** · **49 seconds early**. The carrier tone cuts dead with it |
| CLOSE | The right numbers were on board the whole time. | A1 | Fade → the orbiter at Kennedy again (bookend of beat 2), now as a 2.5D pull-back in full colour |
| TWIST 2 | An emergency burn could have lifted it higher. It was discussed just before arrival, and never made. | M11 | Mirror wipe → **report p. 19**: marker on the TCM-5 emergency-manoeuvre sentence on *emergency*, then on "discussed verbally shortly before the MOI … but was never executed" on *discussed* · hit on *never* |
| ASK | Would you have fired it? | — | Fade → Mars's limb; **Would you have fired it?** / "Sources in the description". The last 0.4 s dips to black and the Short loops (no logo end card) |

**v2, film cut (2026-12-10, owner request):** no brand end card, a faster read (tempo 1.12), full colour (`look: film`). The ending now lands on a decision the viewer can argue about. The TCM-5 burn is real, it was discussed, and it was never flown [MIB p. 19], so the closing question has a true answer to debate rather than a call to subscribe.

**v3, fast cut (2026-12-11, owner request: a more realistic voice, faster, quicker cuts):** the same words, read by the 1.7B model with a brisk natural style (D7b), 8 % stretch instead of 12 %, shorter pauses. The picture changes 22 times instead of 12 (`shots`: cuts on narrated words inside scenes, landing 5 % tight). New archival cut-ins, all NASA/KSC 1998: the orbiter on its rocket at the pad (hook), technicians at the orbiter (bursts), the spin test (correct), the orbiter lowered onto its rocket stage (close). Document scenes cut wide → tight on the quoted line instead of drifting. Fades between scenes became hard cuts except the ending.

Close = the hook answered: the "right numbers" from the hook were on the spacecraft all along. The receipt (p. 17) proves it in the board's own words.

## What changed from the previous Short (quality and creativity)
- **2.5D parallax on archival stills** (Depth-Anything-V2-Small depth, `parallax.py`): real depth separation, every pixel an original one, nothing generated. The Hubble Short used flat Ken Burns moves on its stills.
- **A rendered planet at true scale**: Mars's limb from NASA/USGS Viking data at 2.6 px/km, so the 226 / 80 / 57 km lines are not schematic. The 23 km gap between "survivable" and "actual" is the real gap.
- **One page, three visits**: the receipt returns to the same paragraph, and the correct sentence turns out to sit between the two wrong ones. The structure of the page is the twist.
- **Sound that is the story**: a telemetry carrier tone that cuts on the loss of signal, synced to the trace and to a clock that stops at the documented second.
- **New kinetic devices**: ratio bars (×4.45 drawn exactly), altitude pass lines, the signal trace. Each device is used once (D9: vary the structure between videos).
