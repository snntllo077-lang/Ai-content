# Research — mars-climate-orbiter

**Working title:** The Spacecraft Was Right
**Format:** Short  **Category:** Science and engineering / History  **Date researched:** 2026-12-10

## 1. The central story (one sentence)
NASA's Mars Climate Orbiter was lost on arrival at Mars on September 23, 1999, because one ground program reported its thruster impulses in pound-seconds where the interface specification required newton-seconds. The navigators read the numbers as metric and underestimated every logged push by a factor of 4.45. Meanwhile, the spacecraft's own software did the same calculation in metric, correctly, and sent its figures home. The navigation team did not know those figures existed until long after launch.

## 2. Why a US viewer cares (the stakes)
Americans live in pounds and feet while science and engineering work in metric. This is the best-known real case of that mix costing something: a NASA spacecraft. The twist is the story's thesis, and the reason it's worth a Short: the correct numbers were already in the system, on board. The failure was in the handoffs between teams: a spec nobody checked, concerns raised by email instead of the formal process, and data nobody compared.

## 3. Claim ledger
Sources read directly for this ledger (2026-12-10):
- **[MIB]** NASA, *Mars Climate Orbiter Mishap Investigation Board Phase I Report*, November 10, 1999 (Board chair Arthur G. Stephenson, MSFC). PDF, 48 pp., hosted by NASA's Lessons Learned Information System: https://llis.nasa.gov/llis_lib/pdf/1009464main1_0641-mr.pdf. Page numbers below are the report's own printed numbers, which match the PDF pages.
- **[SCI]** NASA Science, "Mars Climate Orbiter" mission page. https://science.nasa.gov/mission/mars-climate-orbiter/
- **[PIA]** NASA/JPL Photojournal PIA02330, "Mars Climate Orbiter MARCI Approach Image", credit NASA/JPL/MSSS. https://photojournal.jpl.nasa.gov/catalog/PIA02330
- **[KSC]** NASA image KSC-98pc1838 (launch) caption. https://images.nasa.gov/details/KSC-98pc1838
- **[NSSDC]** NASA NSSDCA Master Catalog, Mars Climate Orbiter (1998-073A). https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1998-073A. Read, but **not** used for any on-screen number (see §6).

| # | Claim (wording used in script) | Status | Source | Type | Notes |
|---|---|---|---|---|---|
| M0 | "You'd never guess what lost NASA a Mars orbiter." | documented (the loss); framing | [MIB] p. 6, [SCI] | primary | MCO "was lost sometime following the spacecraft's entry into Mars occultation during the Mars Orbit Insertion" [MIB p. 6]. [SCI]: "lost on arrival". Hook label: launch December 11, 1998 [MIB p. 6, 9; KSC: 1:45:51 p.m. EST, Launch Complex 17A]. On-screen kicker "Lost at Mars · 1999": lost September 23, 1999 [MIB p. 6]. |
| M4 | "Its own computer had the right numbers." / "On board, the same math was done in metric. Correctly." | documented | [MIB] p. 17, 22; [SCI] | primary (NASA board) | [MIB p. 17]: "The calculation of the thruster performance is carried out both on-board the spacecraft and on ground support system computers. Mismodeling only occurred in the ground software." … "The AMD software installed on the spacecraft used metric units for the computation and was correct." [MIB p. 22]: "the spacecraft routinely calculated, and transmitted to Earth, velocity change data for the angular momentum desaturation events." [SCI]: "Ground software used English units, while onboard software worked in metric." "Computer" = the on-board AMD software; "the right numbers" = its impulse/ΔV figures. |
| M2 | "Small thruster bursts kept it steady on the way." | documented (simplified) | [MIB] p. 6, 17 | primary | [MIB p. 17]: "Angular momentum management is required to keep the spacecraft's reaction wheels (or flywheels) within their linear (unsaturated) range. This is accomplished through thruster firings using a procedure called Angular Momentum Desaturation (AMD)." [MIB p. 6]: these were "periodically performed" during "the 9-month journey". "Kept it steady" simplifies attitude control by reaction wheels, which the firings unloaded. |
| M3 | "Each was logged for the navigators." | documented | [MIB] p. 17 | primary | "When an AMD event occurs, relevant spacecraft data is telemetered to the ground, processed by the SM_FORCES software, and placed into a file called the Angular Momentum Desaturation (AMD) file. The JPL operations navigation team used data derived from the Angular Momentum Desaturation (AMD) file to model the forces on the spacecraft". Caveat (not narrated): for the first four months the files had format errors and were not used. Navigators modelled the burns from e-mailed timing instead [MIB p. 17–18]. |
| M5 | "The spec said newton-seconds. The ground software wrote pound-seconds." (On screen: [MIB] p. 17, both phrases marked) | documented | [MIB] p. 6, 16, 17 | primary | [MIB p. 17]: the Software Interface Specification "specifies the units associated with the impulse bit to be Newton-seconds (N-s)" … "In the case of the ground software, the impulse bit reported to the AMD file was in English units of pounds (force)-seconds (lbf-s) rather than the metric units specified." [MIB p. 16]: "The SIS, which was not followed". Root cause [MIB p. 6, 16]: "the failure to use metric units in the coding of a ground software file, 'Small Forces,' used in trajectory models." |
| M6 | "So the pushes were underestimated, by a factor of 4.45." (On screen: ×4.45; bars 1 vs 4.45; "1 pound-force = 4.45 newtons") | documented | [MIB] p. 14, 16, 17 | primary | [MIB p. 17]: the navigation software "underestimated the effect of the thruster firings on the spacecraft trajectory by a factor of 4.45 (1 pound force=4.45 Newtons)". [MIB p. 14]: the small-forces ΔVs were "low by a factor of 4.45". The script says "the pushes", not "every push", because of the M3 caveat. The bars are drawn exactly 1 : 4.45. |
| M7 | "By April, the numbers looked off." | documented | [MIB] p. 18 | primary | "it was not until April 1999 that the operations team could begin using the correctly formatted files. Almost immediately (within a week) it became apparent that the files contained anomalous data that was indicating underestimation of the trajectory perturbations due to desaturation events." Also "In April 1999, it became apparent that there was some type of mismodeling of the AMD maneuvers." |
| M8 | "Concerns went by email, and slipped through the cracks." (On screen: [MIB] p. 22, both phrases marked) | documented | [MIB] p. 13, 22 | primary | [MIB p. 22]: "When conflicts in the data were uncovered, the team relied on e-mail to solve problems, instead of formal problem resolution processes such as the Incident, Surprise, Anomaly (ISA) reporting procedure. Failing to adequately employ the problem tracking system contributed to this problem 'slipping through the cracks.'" [MIB p. 13]: the residuals were "noted but only informally reported". |
| M9 | "The plan was to pass 226 kilometers above Mars. The survivable minimum was 80. It came in at about 57." (v1: "The plan: pass Mars at 226 kilometers. The survivable minimum: 80. Actual: about 57.") (On screen: lines at 226, 80, 57 km over Mars's limb, to scale) | documented | [MIB] p. 13, 14, 7 | primary | [MIB p. 13]: after TCM-4, "the first periapse altitude (point of closest approach to the planet) would be at a distance of 226km". [MIB p. 14]: "The minimum periapse altitude considered survivable by MCO is 80 km". After-the-fact estimates "indicated an initial periapsis (lowest point of orbit) of 57 km which was judged too low for spacecraft survival". [MIB p. 7]: "approximately 170 kilometers lower than planned" (226 − 57 = 169). "About" because 57 km is an after-the-fact estimate. |
| M10 | "The signal vanished 49 seconds early, and never came back." (On screen: clock 09:04:52 UTC, "Loss of signal", "49 seconds early") | documented | [MIB] p. 6, 13 | primary | [MIB p. 13]: "All systems performed nominally until Mars's occultation loss of signal at 09:04:52 (UTC), which occurred 49 seconds earlier than predicted. Signal was not reacquired following the 21 minute predicted occultation interval." [MIB p. 6]: carrier "last seen at approximately 09:04:52 UTC on Thursday, September 23, 1999". Loss of signal itself was expected (the orbiter passed behind Mars). It came 49 s early, and the signal never returned. |
| M11 | "An emergency burn could have lifted it higher. It was discussed just before arrival, and never made." (On screen: [MIB] p. 19, both sentences marked) | documented | [MIB] p. 19, 26 | primary | [MIB p. 19], Contributing Cause No. 3: "For a low initial periapsis, TCM-5 could also have been used shortly before the Mars Orbit Insertion (MOI) as an emergency maneuver to attain a safer altitude. A request to perform a TCM-5 was discussed verbally shortly before the MOI onboard procedure was initiated, but was never executed." Why not: analysis, tests and procedures were "not completed, nor attempted", and the onboard MOI timeline "did not allow time for the upload, execution, and navigation verification" [MIB p. 19]. [MIB p. 26]: "The absence of planning, tests, and commitment criteria for the execution of TCM-5 may have played a significant role in the decision to not change the MCO trajectory". "Lifted it higher" = "attain a safer altitude". The script does not say the burn would have saved the orbiter. |
| A1 | "The right numbers were on board the whole time." | analysis (closing line) | [MIB] p. 17, 22 | — | Follows from M4: the on-board computation was correct, and the spacecraft "routinely calculated, and transmitted to Earth" its ΔV data. [MIB p. 22]: "An early comparison of these spacecraft-generated data with the tracking data might have uncovered the units problem that ultimately led to the loss of the spacecraft." The script does not claim the comparison would certainly have saved it. |

Status rules: **documented** = stated plainly · **disputed** = "historians disagree…", both sides cited · **theory/legend** = "the story goes…", never shown as fact.

## 4. Numbers check
| Number on screen / spoken | Unit | Source | Rounded how |
|---|---|---|---|
| Dec 11, 1998 | launch | [MIB] p. 6, [KSC] | — |
| 1999 / Sept 23, 1999 | loss | [MIB] p. 6 | — |
| ×4.45 / 1 lbf = 4.45 N | factor of underestimation | [MIB] p. 14, 17 | as published (exact: 4.448) |
| April (1999) | anomaly first apparent | [MIB] p. 18 | — |
| 226 km | planned first periapsis after TCM-4 | [MIB] p. 13 | exact |
| 80 km | minimum survivable periapsis | [MIB] p. 14 | exact |
| about 57 km | after-the-fact periapsis estimate | [MIB] p. 14 | "about" |
| 09:04:52 UTC | loss of signal | [MIB] p. 13 | to the second, as published |
| 49 s | earlier than predicted | [MIB] p. 13 | exact |
| Sept 7, 1999 / 4.5 million km | MARCI's first view of Mars (label only) | [PIA] | label shows the date only |

## 5. Quotes
- Marked on the page images, not re-typed: [MIB] p. 17 "Newton-seconds (N-s)", "English units of pounds (force)-seconds (lbf-s)", "The AMD software installed on the spacecraft used metric units for the computation and was correct." [MIB] p. 22 "the team relied on e-mail to solve problems," and "'slipping through the cracks.'" The page images are the report's own pages, rendered from the PDF at 220 dpi and cropped. The text is unaltered.

## 6. Deliberately NOT said
- **Any cost figure.** Popular accounts cite $125 million for the orbiter. [NSSDC] gives program-level figures for Mars Surveyor '98 (spacecraft development $193.1M for both spacecraft, launch $91.7M, operations $42.8M). These are not separable into one orbiter's cost from the sources read, so no dollar figure is used.
- **"Lockheed Martin used imperial units."** Widely reported, but the [MIB] Phase I text we hold says "spacecraft engineers" / "ground software" and does not name the company that wrote SM_FORCES. Not claimed.
- **"It burned up."** [SCI] says the investigation "found that the spacecraft burned up". The board report says it "either was destroyed in the atmosphere or re-entered heliocentric space after leaving Mars' atmosphere" [MIB p. 7]. The script says "lost" and "never came back".
- **"NASA ignored warnings."** The board says concerns were "only informally reported", sent by e-mail, and "not resolved" [MIB p. 13, 22]. The script says exactly that and no more.
- **NSSDC's "intended 140–150 km".** It conflicts with the board's 226 km after TCM-4. The board report is primary, so we use 226.
- **TCM-5 in full.** v2 (film cut, 2026-12-10) uses it as the ending (M11). The reasons it was not flown (unprepared team, MOI timeline, aerobraking schedule for the lander relay) stay for a long-form version.

## 7. Visual evidence
| Moment | Media | Note |
|---|---|---|
| Hook | KSC-98pc1838, Delta II launch with MCO, Dec 11, 1998 | 2.5D dolly (depth parallax on the still, no pixels generated); the tower sign reads "MARS SURVEYOR 98 CLIMATE ORBITER" |
| Its own computer | KSC-98pc1084, the orbiter under its NASA/JPL/Lockheed Martin cover at KSC's SAEF-2, Sept 1998 | 2.5D orbit + rack focus |
| Thruster bursts | KSC-98pc1352, the orbiter (foreground) at SAEF-2, Oct 1998 | 2.5D truck |
| Spec / pound-seconds / on-board correct | [MIB] p. 17, SIS paragraph | gold marker on the spoken phrases. The third scene returns to the same paragraph: the correct line sat between the two wrong ones |
| E-mail / cracks | [MIB] p. 22 | gold marker |
| ×4.45 | typographic bars, 1 : 4.45 exact | — |
| Arrival | Mars's limb rendered at 2.6 px/km from Viking MDIM 2.1 (NASA/JPL/USGS, public domain; NASA Mars Trek tiles) | label ILLUSTRATION · ALTITUDES TO SCALE; lines drawn at 226 / 80 / 57 km against the planet's true curvature; lighting and haze illustrative |
| Loss of signal | PIA02330, MCO's own first photo of Mars, 7 Sept 1999 (200×200 px original, pixels enlarged 10× as blocks) | trace and clock are graphics; the clock stops at the published 09:04:52 UTC |
