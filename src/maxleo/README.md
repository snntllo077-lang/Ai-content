# Max & Leo — 3 qismli Shorts (Remotion, 1080×1920, 30 fps)

Uslub: 3D muhit (three.js / `@remotion/three`) ichida konturli yassi 2D qahramonlar, haqiqiy soyalar, kamera harakatlari, hikoyachi ovozi, 1–2 so'zli subtitrlar.

Ssenariy: `episodes.ts` (har bir kadr: matn, kim gapiradi, SFX va ularning vaqti). Rasm ham, ovoz ham shu fayldagi vaqtlardan olinadi.

## Birinchi marta (toza klon)

```bash
npm install
pip install kokoro-onnx soundfile numpy
# Kokoro modeli (~350 MB) birinchi ishga tushirishda ~/.cache/kokoro/ ga avtomatik yuklanadi
npm run maxleo:voice    # ovozlar + so'z vaqtlari (generated/voice.json)
npm run maxleo:render   # musiqa + SFX + 3 ta MP4 -> out/
```

| Buyruq | Natija |
|---|---|
| `npm run maxleo:voice` | Kokoro TTS: hikoyachi `am_michael`, Max `am_puck`, Leo `am_fenrir` → `public/maxleo/voice/shots/*.wav`, `generated/voice.json` |
| `npm run maxleo:sound` | musiqa + SFX + ovoz treki → `public/maxleo/` |
| `npm run maxleo:render` | `out/MaxLeo1.mp4`, `MaxLeo2.mp4`, `MaxLeo3.mp4` |
| `npm run maxleo:sheet` | har bir kadrdan still → `out/ml/<id>-sheet.png` (kadrlashni tekshirish) |

## Tuzilishi

- `three/` — 3D: `stage.tsx` (kamera, yorug'lik, soyalar), `Sprite.tsx` (SVG qahramon → tekstura → soya tashlaydigan tekislik), `sets.tsx` (garaj, hovli), `sky.tsx` (bulutlar ustida), `props3d.tsx` (samolyot, kir mashinasi, tovuqxona…), `fx3d.tsx` (tutun, chang, pat), `tex.ts` (protsedural teksturalar), `ep1_3d.tsx`…`ep3_3d.tsx` (har bir kadr).
- `chars.tsx` — Max, Leo, Tovuq (SVG). `Overlay.tsx` — subtitr, sarlavha, teglar.
- `Episode.tsx` — `mode: '3d'` (standart) yoki `'2d'` (eski yassi versiya).
- SFX: `scripts/maxleo_sound.py` — Kenney CC0 namunalari (`assets/maxleo-sfx/`) + sintez qilingan effektlar va musiqa.
- Render: Chrome `--gl=angle` (WebGL uchun shart; `remotion.config.ts` da ham yoqilgan).
