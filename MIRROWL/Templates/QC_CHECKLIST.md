# QC checklist — run before every export

Automated (`npm run qc -- Projects/<slug>` in Engine/):
- [ ] Narration match ≥ 95 % per scene (`qc/narration_report.txt`). Every "NOT HEARD" line explained or fixed
- [ ] Loudness −14 LUFS ±1, true peak ≤ −1 dBTP
- [ ] Resolution / fps / codec / pixel format match the format spec
- [ ] No text outside the safe area (Shorts x 60–940, y 220–1440)
- [ ] Every scene with a number, date, quote or named action has a `source`
- [ ] Every image asset has a licence entry in `assets/CREDITS.json`
- [ ] Flash check: ≤ 3 flashes per second in any region

Human review (watch once on a phone, sound on; once muted):
- [ ] Hook lands in < 3 s, muted too (on-screen text carries it)
- [ ] Every claim matches the claim ledger wording. Disputed things sound disputed.
- [ ] Reconstructions are labelled. No fake "evidence".
- [ ] Captions: correct spelling, one gold word max per chunk, readable at arm's length
- [ ] Voice clearly on top of music. No SFX masks a word.
- [ ] Brand: palette, fonts, grade, one mirror-wipe moment, no logo spam
- [ ] Ending reframes the hook. The last frame loops cleanly (Shorts).
- [ ] Description: all sources + media credits pasted
