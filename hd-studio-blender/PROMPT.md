# Boshqa Claude Code uchun tayyor prompt

Quyidagi matnni to'liq nusxalab, yangi Claude Code sessiyasiga yuboring.

---

Videograflar studiyasi uchun 4K, fotorealistik, kino uslubidagi intro yarat. Natija "3D multfilm"ga o'xshamasligi kerak, haqiqiy filmdagi kabi ko'rinsin.

## Ma'lumotlar
- Studiya: **HD STUDIO**
- Asosiy operator: **Lutfullo Ibrogimov**. Uning ismi katta, aniq va ko'zga tashlanadigan bo'lsin.
- Ikkinchi operator: **Muhammadali Marufov**. Detektiv filmlardagi kabi yashirin tursin: kichik, xira (~40% shaffoflik), kadrning chetida, yozuv mashinkasidek harfma-harf terilib chiqsin.
- **Ikki ism hech qachon bir kadrda birga chiqmasin.** Yakuniy ekranda ham faqat Lutfullo ismi tursin.
- Til: o'zbekcha (lotin).

## Uslub
Wednesday (Netflix) serialining intro'si kabi: qorong'i, sirli, sekin kamera harakati, hajmli tuman va nur. Qo'g'irchoq va qo'rqinchli narsalar bo'lmasin. O'rniga videografiya jihozlari ishlatilsin:
- kino-kamera, proyektor, prozhektor, sofit;
- megafon, kasseta pleyer, radio, eski televizor, multimetr, osma lampa;
- proyektor ekrani, temir javon, yashiklar.

Rang: sovuq binafsha-ko'k tun, issiq volfram nurlar bilan kontrast.

Shrift:
- Asosiy titrlar: **Barlow Condensed**, katta harflar, harflar orasi keng (thriller uslubi).
- Yashirin titr: **IBM Plex Mono**.
- Bezakli yoki "bolalarcha" shriftlar ishlatilmasin.

## Dasturlar va texnologiyalar
1. **Blender 4.5 LTS**, Cycles render (CPU), Python orqali boshqariladi (`blender -b -P shots.py`).
   - Fotorealizm uchun: OpenImageDenoise, AgX rang boshqaruvi, hajmli tuman (Principled Volume + noise), anamorfik bokeh (aperture ratio 1.3), DOF, motion blur, compositor'da Fog Glow.
2. **Poly Haven** (CC0) modellari, glTF 2k. Yuklab olishda `User-Agent` sarlavhasini qo'shish shart:
   - vintage_video_camera, Camera_01, filmstrip_projector_8mm, flood_lights, portable_searchlight, Megaphone_01;
   - portable_cassette_player, vintage_radio_transceiver, projector_screen, worn_metal_rack, metal_office_desk;
   - old_military_crate, caged_hanging_light, television_02, retro_multimeter, concrete_floor_worn_001.
3. **Python + PIL**: ekranga proyeksiya qilinadigan kadrlar (eski kino 3-2-1 sanog'i va "HD STUDIO" sarlavhasi). Blender'ga image sequence tekstura sifatida beriladi.
4. **Python + numpy/scipy**: ovoz dizayni va musiqa sintezi (`mix.wav`). Kadrlarga aniq sinxron:
   - lampa chiqillashi va yonish zarbasi, obyektiv chiqillashi, proyektor shitirlashi, TV shovqini, radio signallari, zanjir g'ichirlashi;
   - prozhektor servo ovozi va kuchayib boruvchi riser, 1 kHz "2-pop" signali, sarlavha zarbasi va torli akkord;
   - reverb va mastering.
5. **Remotion 4** (React): 4K kompozitsiya, 2.39:1 kino formatidagi letterbox, titr animatsiyalari, plyonka donadorligi, vinyetka.
6. **FFmpeg**: kadrlarni 3840 px ga lanczos bilan kattalashtirish, sahnalarni birlashtirish, siqish.

## Tuzilma: 24 fps, 32,5 soniya
| Vaqt | Sahna | Titr |
|---|---|---|
| 0–5 s | Zulmatdagi tumanda prozhektor miltillab yonadi | TAQDIM ETADI / HD STUDIO |
| 5–9,5 s | 8mm kino-kamera obyektivlari, 85mm makro, nur yaltirashi | OPERATOR / LUTFULLO IBROGIMOV (katta) |
| 9,5–14 s | 8mm proyektor, g'altaklar aylanadi, nur | yashirin: op. MUHAMMADALI MARUFOV |
| 14–18,5 s | Stol: TV shovqini, radio, kasseta, megafon, kamera, tebranuvchi lampa | KAMERA · SVET · OVOZ · MONTAJ / VIDEOGRAFIYA |
| 18,5–22 s | Prozhektor kameraga buriladi, oq nurga to'lib ketadi | HAR BIR KADR — BIR HIKOYA |
| 22–32,5 s | Studiya: proyektor ekranga 3-2-1 sanog'ini, keyin HD STUDIO / OPERATOR LUTFULLO IBROGIMOV yozuvini chiqaradi; kamera ekranga yaqinlashadi | ekranda |

## Muhim texnik saboqlar
- Avval har bir sahnadan 1–2 ta sinov kadrini render qilib, ko'zdan kechir. Faqat shundan keyin to'liq render boshla.
- Render uzoq davom etadi: 4 yadroli CPU'da 1600×670, 16 sample bilan bir kadr ~23–32 s, jami ~5–6 soat.
  - Render'ni sessiyadan alohida ishga tushir: `setsid nohup ./render_all.sh &`.
  - `use_overwrite=False` va `use_placeholder=True` sozla, shunda render to'xtasa o'sha joydan davom etadi.
  - Render tugagach, yig'ish avtomatik boshlansin.
- Tuman zichligi ~0.006–0.016 bo'lsin. Undan ko'p bo'lsa, kadr oqarib ketadi.
- Lens distortion ishlatma: kadr chetlarida artefakt beradi.
- Pastki titrlar 2.39 kadr chegarasidan chiqib ketmasin (y ≤ 0.8).
- Agar GPU yoki pullik AI video krediti (Higgsfield, Kling) bo'lsa, 4K'ni to'g'ridan-to'g'ri render qil. Aks holda kattalashtirilganini foydalanuvchiga ochiq ayt.

## Natija
`HD_STUDIO_cinema_4K.mp4`: 3840×2160, 24 fps, H.264, AAC ovoz. Tayyor bo'lgach, MP4 faylni menga yubor.

Tayyor kod (shu uslubdagi ish) GitHub'da bor: `snntllo077-lang/Ai-content` repozitoriysi, `claude/determined-heisenberg-is1qfp` branch, `hd-studio-blender/` va `hd-studio-intro/` papkalari. Ruxsat bo'lsa, shuni asos qilib ol.
