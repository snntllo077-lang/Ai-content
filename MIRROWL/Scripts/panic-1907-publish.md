# Publish pack — panic-1907 (YouTube Short)

Written with youtube-agent `yt-package` (`title.py`) and `yt-seo`. Nothing here is published automatically.

## Titles (10 written, ranked by `title.py`; top 3 shown, with the accuracy filter applied)
| Rank | Title | Score | Issue |
|---|---|---|---|
| **1** | **J.P. Morgan's $25 Million Lock-In (1907)** | 100 | none: 40 chars, fits the mobile cut; figure + name + date |
| 2 | Nobody Leaves Until You Pay: J.P. Morgan, 1907 | 98 | 46 chars: the mobile feed cuts after "J.P." |
| 3 | The Night J.P. Morgan Locked New York's Bankers In | 80 | 50 chars, mobile cut; no number |

Dropped despite a 100 score: "How One Banker Ended the Panic of 1907" (overclaims: runs continued for weeks and the Clearing House and Treasury acted too) and "J.P. Morgan Locked 120 Bankers in a Room" (the 120 comes only from Wikipedia; not verified).

## Thumbnail / cover frame brief (winner)
- **Words (2):** NOBODY LEAVES. Different words from the title, same promise; `title.py` passes it.
- **Image:** Steichen's 1903 Morgan portrait, cropped to the eyes and moustache, face filling the upper 60 %. His stare carries the threat; no added props, no fake padlock.
- **Type:** Montserrat 800, ivory, with LEAVES in gold `#D4AF6A`. Two lines, left-aligned in the safe area, lower third.
- **Contrast:** the portrait is already near-black around the face. Darken the background to `#050505` so the gold and ivory hold at feed size. No outline or glow.
- On Shorts the cover is usually a frame you pick in the upload flow. The hook's first second (portrait + push-in) is that frame.

## Description
```
In 1907, with no central bank, J.P. Morgan kept New York's bankers in his library all night until they put up $25 million. The Panic of 1907, and the road to the Federal Reserve.

📚 SOURCES — every claim in this video
[C1, C2, C3 context] Jon R. Moen & Ellis W. Tallman, "The Panic of 1907", Federal Reserve History, Federal Reserve, 2015. https://www.federalreservehistory.org/essays/panic-of-1907
[C2, C4, C5, C6, C7] Federal Reserve Bank of Boston, "Panic of 1907" (education booklet). https://www.bostonfed.org/about/pubs/panicof1.pdf
[C3, C4, C5, C8] Ellen Sheng, "The Financial Panic That Led to the Start of the Federal Reserve", HISTORY.com, A&E Television Networks, 2025 (updated 2026). https://www.history.com/articles/federal-reserve-bank-origins-history
Note: the locked doors are stated by The Morgan Library & Museum's director (via HISTORY.com); the Boston Fed booklet says "according to some accounts". The famous "key in his pocket" detail is left out: we could not verify it at the source.

{{MEDIA_CREDITS}}

🎵 Music: original score (MIRROWL)
🎙 Narration: synthetic voice (Qwen3-TTS, Apache-2.0)

MIRROWL — Look closer.
#panicof1907 #jpmorgan #history
```

## Tags (disambiguation only)
Panic of 1907, J.P. Morgan, JP Morgan, Pierpont Morgan, Knickerbocker Trust, Federal Reserve history, Federal Reserve Act 1913, bank run, financial crisis history, Wall Street history, Morgan Library, central bank, MIRROWL

## Query test
| Query a person types | In title? | In first 2 description lines? |
|---|---|---|
| panic of 1907 | "1907" | yes |
| jp morgan locked bankers in library | "J.P. Morgan", "Lock-In" | "J.P. Morgan", "library" |
| why was the federal reserve created | no | "Federal Reserve" |

The title wins on the name-and-date queries. The Fed query relies on the description, which is acceptable for a Short.
