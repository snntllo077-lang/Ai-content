# Unified Production Plan and Publishing Order (10 Shorts)

## 1. Overview of all 10 packages

| # | File | Selected title | Story (verified) | Length | Honesty flag |
|---|---|---|---|---|---|
| 1 | 01_burned_black_house.md | Why This House Was Burned Black, On Purpose | Yakisugi (Japan) + the 2021 USDA lab twist | ~48 s | Premise substituted; illustrative carpenter |
| 2 | 02_wall_in_the_farm.md | His Field Grew Rocks Every Spring | New England stone walls / frost heave | ~47 s | "By one 1871 estimate" |
| 3 | 03_snake_village.md | This Village Raises 3 Million Snakes a Year | Zisiqiao, China | ~46 s | Field-snakes fable not used |
| 4 | 04_rejected_invention.md | 20 Companies Said No. Now It's in Every Office. | Chester Carlson / xerography | ~49 s | No logos; stylized |
| 5 | 05_buried_bentley.md | He Buried His Bentley. The Internet Lost It. | Chiquinho Scarpa / ABTO campaign, 2013 | ~47 s | Living person, so not a likeness; no logo |
| 6 | 06_desert_trees.md | He Dug Holes in the Desert for 40 Years… | Yacouba Sawadogo, zaï pits | ~48 s | Respectful depiction |
| 7 | 07_longer_road.md | Why San Francisco Made This Road Longer on Purpose | Lombard Street, 1922 | ~45 s | "Arguably" on the Vermont St. rival |
| 8 | 08_underground_village.md | This Town Moved Underground to Escape the Heat | Coober Pedy, opal 1915 | ~46 s | "Many", not "half" |
| 9 | 09_ice_inventor.md | The Doctor Who Invented Ice, and Died Mocked | Dr. John Gorrie, patent 1851 | ~49 s | Premise substituted |
| 10 | 10_stop_the_river.md | They Fought a Volcano With Fire Hoses. And Won. | Heimaey / Eldfell, 1973 | ~50 s | Reframed; "helped stop" |

## 2. Publishing order (recommended)

Logic: open with the 3 strongest hooks to give the algorithm early high-retention signals; alternate category (people / place / engineering / nature) so the channel doesn't look single-topic; keep the most "explainy" pieces mid-run once the audience exists.

| Slot | Video | Why here |
|---|---|---|
| 1 | **5 Bentley burial** | Strongest hook (luxury + outrage + twist); highest share/comment potential |
| 2 | **10 Volcano vs. fire hoses** | "Impossible matchup"; epic visuals; different category |
| 3 | **8 Underground town** | Strong visual curiosity; broad, global appeal |
| 4 | **4 Rejected invention** | Underdog arc; familiar object (photocopier) |
| 5 | **3 Snake village** | Shock-value thumbnail; comment bait |
| 6 | **7 Longer road** | Satisfying physics "aha"; famous landmark searches |
| 7 | **6 Desert forest** | Inspirational; high save rate |
| 8 | **1 Burned black house** | Design/architecture niche with a contrarian twist |
| 9 | **9 Ice doctor** | Injustice arc, relatable A/C ending; best in summer |
| 10 | **2 Stone walls** | Quietest hook; publish once there is a subscriber base |

**Cadence:** 3 per week (Mon / Wed / Fri, 17:00–19:00 viewer local time; US audience: 12:00–15:00 ET also works). Ten videos ≈ 3.5 weeks. If Slot 1–3 retention is > 70% average viewed, double down on the "shocking human decision" format (Bentley-type) in the next batch.

## 3. Production pipeline (per video)

| Step | Tool (free/available first) | Output | Time est.* |
|---|---|---|---|
| 1. Character sheets | Image model (Higgsfield / Kling / Nano Banana via connectors; any SDXL/Flux) with the sheet prompt + STYLE_BLOCK | 1 sheet per character, locked as reference | 20 min |
| 2. Scene keyframes | Same model, **image-reference = character sheet**, 11–12 prompts | 12 × 1080×1920 PNGs | 40 min |
| 3. Animation | Image-to-video (Kling / Veo / Luma / Higgsfield) with ANIMATION_BASE + per-scene prompt; 3–5 s clips | 12 clips | 60 min |
| 4. Voiceover | Kokoro TTS (local, free; am_michael 0.65 + am_fenrir 0.35) or an ElevenLabs voice | VO WAV, per-phrase | 15 min |
| 5. Music + SFX | Original/licensed only (ElevenLabs SFX/Music paid tier, or the procedural `scripts/synth.py`) | Stems | 20 min |
| 6. Assembly | Remotion project (`stickman-money` setup) or CapCut: clips + captions (Montserrat ExtraBold, 68% height) + Why-tag | Timeline | 45 min |
| 7. Mix and master | ffmpeg `loudnorm=I=-14:TP=-1.5:LRA=11` | Final MP4 (H.264, 1080×1920, 30 fps) | 10 min |
| 8. QA | Checklist §9 of each file + source links in the description | Ready to publish | 10 min |

*Estimates are rough planning figures, not measured.

**Batching (fastest route):** do step 1 for all 10 at once (one session), then steps 2–3 in 2 batches of 5, then VO for all 10 in one run, then assembly. Expected ≈ 3–4 production days for all 10 for one person (an assumption; depends on generation queues and the rerender rate).

## 4. Consistency rules (all 10)
- Same STYLE_BLOCK / NEGATIVE_BLOCK on every image; same seed family per character.
- Why-tag (mustard #F2B632) appears by 3 s and flips "?"→"!" at the reveal; the same tick-ding SFX every time.
- Captions: same font, stroke and position; key words in mustard.
- End frame: a 1 s hold of the final line, no "subscribe" voice-over (it hurts loop rate); the loop goes back to the hook.
- Label rules: "Illustration" / "Stylized depiction" on any real or composite person.

## 5. Publishing metadata template
- **Title:** the selected title (≤ 60 chars, no clickbait beyond what the video pays off).
- **Description:** 1-line hook + "Sources:" + 2–4 links from the Research table + any honesty note (substitution/reframe) + 3 hashtags (#shorts + 2 topical).
- **Pinned comment:** the question in each checklist.
- **AI disclosure:** enable YouTube's "altered or synthetic content" label where realistic depictions of real people/events are generated (required by YouTube policy for realistic synthetic content; for clearly stylized cartoons it's optional, but recommended for trust).

## 6. KPIs to watch (first 48 h per video)
| Metric | Target | Action if missed |
|---|---|---|
| Viewed vs. swiped away | ≥ 70% viewed | Rework hook frame 1 + first VO line |
| Avg % viewed | ≥ 80% (loops count) | Tighten the setup; cut 2–3 s |
| Likes per 1k views | ≥ 30 | Stronger reveal moment |
| Comments per 1k views | ≥ 3 | Sharper pinned question |
| Subs per 1k views | ≥ 2 | Make the series identity (Why-tag) more obvious |

## 7. Next actions
1. Lock the channel name (check YouTube handle + trademark availability of "ODD REASON" or an alternative).
2. Generate the character sheets for videos 5, 10 and 8 first (publishing slots 1–3).
3. Produce slot 1 end-to-end as the pilot; measure the real per-video time; adjust the batch plan.
