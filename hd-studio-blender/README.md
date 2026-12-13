# HD STUDIO — Blender (Cycles) kino intro, 4K

Fotorealistik versiya: Poly Haven'ning skanerlangan CC0 modellari (8mm kino-kamera, proyektor, prozhektorlar, megafon, kasseta pleyer, radio, televizor, ekran va boshqalar), Cycles ray-tracing, hajmli tuman, DOF, motion blur. Final: proyektor ekranga countdown va sarlavhani "proyeksiya qiladi".

| Vaqt | Kadr | Titr |
|---|---|---|
| 0–5 s | Zulmatda prozhektor miltillab yonadi | taqdim etadi / HD STUDIO |
| 5–9.5 | 8mm kamera obyektivlari (makro) | operator / LUTFULLO IBROGIMOV |
| 9.5–14 | 8mm proyektor ishlaydi, g'altaklar aylanadi | operator / MUHAMMADALI MARUFOV |
| 14–18.5 | Stol: TV shovqini, megafon, radio, kasseta, tebranuvchi lampa | VIDEOGRAFIYA |
| 18.5–22 | Prozhektor kameraga buriladi, oq nur | har bir kadr — bir hikoya |
| 22–31 | Studiya: proyektor ekranga 3-2-1 va HD STUDIO sarlavhasini chiqaradi | (ekranda) |

```bash
python3 -I fetch_assets.py          # modellar (Poly Haven, CC0)
python3 -I gen_projection.py        # ekrandagi countdown + sarlavha kadrlari
python3 -I audio/sound.py           # ovoz dizayni + musiqa -> audio/mix.wav
./render_all.sh                     # Blender render (to'xtasa qayta ishga tushirsa davom etadi)
./assemble.sh                       # 4K plastinka + titrlar + ovoz -> ../hd-studio-intro/out/HD_STUDIO_cinema_4K.mp4
blender -b -P shots.py -- desk 60   # bitta sinov kadri
```
Render: 1600×670, 16 sample + OpenImageDenoise, 4K ga lanczos bilan kattalashtiriladi.
