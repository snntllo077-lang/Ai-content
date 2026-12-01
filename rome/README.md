# Rim imperiyasining qulashi — Kai va Leo

2D multfilm, HTML/Canvas sahnalarda qurilgan va kadrma-kadr MP4 ga render qilinadi: **1920×1080 (16:9), 60 fps, H.264 + AAC 48 kHz**. Davomiyligi ≈ 4:22. O‘zbekcha dublyaj (Kai va Leo), lablar ovozga sinxron.

**Format:** Kai uyda savol beradi → Leo cho‘ntak soatini ochadi → portal ularni javob bo‘lgan joy va vaqtga olib boradi → Leo javob beradi → uyga qaytishadi. Har bir savolning o‘z joyi va o‘z yili bor.

| # | Kai uyda so‘raydi | Joy va vaqt | Javob |
|---|---|---|---|
| 0 | — | Xarobalar, ustun qulaydi | Cold open + sarlavha |
| 1 | «Rim qanday qulagan? U juda qudratli edi-ku!» | **Rim, 117-yil** (Trayan) | Eng katta hudud: ≈5 mln km², 60 mln+ aholi — animatsiyali xarita |
| 2 | «Ichkaridan nima buzilgan?» | **Dunay chegarasi, 238-yil** | 235–284: 50 yilda 20+ imperator; tangada kumush < 5% — tangalar va diagramma |
| 3 | «Bitta odam boshqara oladimi?» | **Mediolanum, 395-yil** | Feodosiy vafoti, Sharq (Arkadiy) / G‘arb (Honoriy) bo‘linishi — xarita yoriladi |
| 4 | «Qanaqa dushmanlar?» | **Rim, Salariya darvozasi, 410-yil 24-avgust** | Hunlar → gotlar (376) → Alarix Rimni egalladi; 455 vandallar — ko‘chishlar xaritasi |
| 5 | «Oxiri qanday bo‘ldi?» | **Ravenna, 476-yil** | Odoakr Romul Avgustulni taxtdan tushiradi, regaliyalar Konstantinopolga |
| 6 | «Demak, yuzlab yoriqlardan qulagan» | Uy, tong | Sharqiy Rim 1453-yilgacha yashadi → «Keyingi qismda: Konstantinopol, 1453» |

## Ishga tushirish

```bash
python3 rome/audio/voice.py              # dublyaj: rome/voice/*.mp3 (kesh) + rome/js/voice.js (davomiylik, og‘iz konverti)
node rome/render.mjs --timeline          # rome/out/timeline.json (ssenariy + hodisalar)
python3 rome/audio/sfx.py                # rome/out/mix.wav — SFX, ambient, musiqa (-15 LUFS)
node rome/render.mjs                     # rome/out/rim-qulashi.mp4 (mix.wav avtomatik qo‘shiladi)

node rome/render.mjs --stills 12,40,95   # tanlangan soniyalardan PNG kadrlar
node rome/render.mjs --from 30 --to 45   # qisqa parcha -> rome/out/preview.mp4
```

Brauzerda ko‘rish: `rome/` papkasini istalgan statik server bilan oching (`npx serve rome`), keyin `index.html?play` (real vaqtda) yoki `index.html?t=42.5` (bitta kadr).

Talablar: Node 18+, Playwright Chromium, ffmpeg, Python 3 + numpy, `pip install edge-tts` (faqat yangi satrlarni ovozlash uchun).

## Tuzilishi

- `js/timeline.js` — butun ssenariy (o‘zbekcha satrlar, pozalar, insertlar). Satr davomiyligi matn uzunligidan hisoblanadi; matnni o‘zgartirsangiz, hamma vaqtlar, kamera, subtitr va ovoz o‘zi qayta moslashadi.
- `js/cues.js` — ovoz va tasvir uchun umumiy hodisalar (portal, zarba, momaqaldiroq, tanga, qadamlar...). Bitta manba → SFX kadrga aniq tushadi.
- `js/characters.js` — Kai va Leo rigi (nafas, ko‘z qisish, gapirishda og‘iz, qosh, qo‘l pozalari: `gesture`, `point`, `watch`, `think`, `awe`, `book`) + ikkinchi darajali figuralar (legion, gotlar, saroy ahli).
- `js/env_home.js` — uy: yomg‘ir, chaqmoq, 1 Hz mayatnik (soat chiqillashi ovozi bilan sinxron), chiroq nuri; final uchun tong varianti.
- `js/env_locs.js` — 6 ta tarixiy joy, parallaks qatlamlar (0.2 / 0.5 / 1.0), kamera dreyfi.
- `js/inserts.js` — pergament xaritalar (117 chegaralari, 395 bo‘linish, ko‘chishlar), imperatorlar tangalari, kumush→mis diagramma.
- `js/main.js` — portal (zoom + aylanish + radial nur + yil hisoblagichi), subtitr, joy/yil sarlavhasi, grading, vin’yetka, plyonka doni, letterbox.
- `audio/sfx.py` — namunasiz sintez: muhit (yomg‘ir, olomon, olov, shamol, chigirtka, qushlar), SFX (portal riser/whoosh/boom, ustun yorilishi, momaqaldiroq, tanga jarangi, qilich, hayqiriq, qadamlar, sham o‘chishi), musiqa (har joyga o‘z kayfiyati: uy — music box, Rim 117 — mahobatli pad + timpani, qarorgoh — ostinato, Mediolanum — xor, Rim 410 — taiko, Ravenna — yolg‘iz pianino, tong — major). Reverb — FFT konvolyutsiya, yakuniy loudnorm ikki o‘tishda.

Hamma kadr vaqtning sof funksiyasi, tasodif seed'li — render har safar bir xil chiqadi.

## Faktlar

Raqamlar ehtiyotkor diapazonda berilgan: 117-yilda ≈5 mln km² va 60 mln dan ortiq aholi (baholar 50–70+ mln); 235–284-yillarda «20 dan ortiq» imperator; 270-yillarda antoninian tangasida kumush 5 % dan kam; 410-yilgacha Rim oxirgi marta miloddan avvalgi 390-yil atrofida gallar qo‘liga o‘tgan («sakkiz yuz yil»). Xaritalar soddalashtirilgan.

## Dublyaj

- Ovozlar: Microsoft Edge neyron TTS — **Leo** `uz-UZ-SardorNeural` (−4% tezlik), **Kai** `uz-UZ-MadinaNeural` (+28 Hz, +6% — bola ovozi, ~247 Hz). Sozlamalar `audio/voice.py` dagi `VOICES` da.
- Raqamlar TTS uchun so‘z bilan yoziladi (`NUM` jadvali: «117-yil» → «bir yuz o‘n yettinchi yil»), imlo rasmiy `oʻ gʻ ʼ` belgilariga o‘tkaziladi.
- Har bir satr davomiyligi = audio uzunligi; og‘iz 60 fps ovoz konverti bo‘yicha ochiladi; nutq paytida musiqa −9 dB, fon −6 dB pasayadi (ducking); joyga mos xona reverbi (Ravenna, Mediolanum — ko‘proq).
- Matnni o‘zgartirsangiz: `voice.py` faqat o‘zgargan satrlarni qayta generatsiya qiladi, keyin `sfx.py` va `render.mjs`.
- Boshqa ovoz (masalan, ElevenLabs yoki o‘z yozuvingiz): `rome/voice/NN_kai_*.mp3` fayllarini almashtirib, `voice.py` ni qayta ishga tushiring — davomiylik va lab-sinxron o‘zi yangilanadi.

Shriftlar: Cinzel va Nunito (SIL Open Font License).
