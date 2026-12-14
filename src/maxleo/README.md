# Max & Leo — 3 qismli Shorts (Remotion, 1080×1920, 30 fps)

Ssenariy: `episodes.ts` (har bir kadr: hikoyachi matni, SFX va ularning vaqti). Rasm ham, ovoz ham shu fayldagi vaqtlardan olinadi.

| Buyruq | Natija |
|---|---|
| `npm run maxleo:render` | ovozni sintez qiladi → `out/MaxLeo1.mp4`, `MaxLeo2.mp4`, `MaxLeo3.mp4` |
| `npm run maxleo:sheet` | har bir kadrdan bittadan still → `out/ml/<id>-sheet.png` |
| `npm run maxleo:sound` | faqat musiqa + SFX → `public/maxleo/` |
| `npm run studio` | Remotion Studio (MaxLeo1/2/3) |

- `chars.tsx`: Max (ko'zoynak, tik soch; 2–3-qismda soqol), Leo (ko'k kepka, sendvich; 2–3-qismda tuk), Tovuq (pilot ko'zoynagi bilan ham).
- `ep1.tsx`, `ep2.tsx`, `ep3.tsx`: har bir kadr. `props.tsx`: samolyot, effektlar. `world.tsx`: garaj, hovli, osmon.
- Subtitrlar: 1–2 so'z, ekranning pastki uchdan birida (Shorts UI ostida qolmaydi), qahramon gapi sariq rangda.
- Hikoyachi ovozi hozircha yo'q: so'z vaqtlari bo'g'inlardan hisoblanadi. `public/maxleo/voice/<id>.wav` va `generated/voice.json` (kadr bo'yicha so'z vaqtlari) qo'yilsa, kadr uzunligi va barcha effektlar ovozga moslashadi, musiqa esa pasayadi.
