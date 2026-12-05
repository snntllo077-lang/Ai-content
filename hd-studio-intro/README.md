# HD STUDIO — kino uslubidagi intro

36 s, 1920×1080 (va 1080×1920 vertikal), 30 fps. Remotion + three.js: barcha obyektlar (obyektiv, Fresnel svet, kino-kamera, shtativ, plyonka spirali, diafragma, xlopushka) kod bilan yasalgan, musiqa sintez qilingan (sample yo'q, mualliflik huquqi muammosi yo'q).

| Vaqt | Kadr | Titr |
|---|---|---|
| 0–6 s | Zulmatda studiya sveti miltillab yonadi | taqdim etadi / HD STUDIO |
| 6–10.5 | Obyektiv makro, fokus halqasi aylanadi | operator / LUTFULLO IBROGIMOV |
| 10.5–16.5 | Kinoplyonka spirali bo'ylab pastga | har bir kadr — bir hikoya |
| 16.5–21 | Diafragma yopilib-ochiladi, ichidan uchib o'tamiz | kamera · svet · kadr / VIDEOGRAFIYA |
| 21–25.5 | G'altakli kino-kamera shtativda, REC yonadi | — |
| 25.5–28.5 | Xlopushka urilishi (27.0 s) | bo'r bilan: HD STUDIO, L. IBROGIMOV |
| 28.5–36 | Sarlavha: HD STUDIO + Operator · Lutfullo Ibrogimov | |

## Matnni o'zgartirish
Hamma yozuvlar `src/config.ts` ichidagi `TEXT` obyektida.

## Buyruqlar
```bash
npm install
npm run music            # public/music.wav ni qayta sintez qilish
npm run studio           # brauzerda ko'rish/tahrirlash
npm run render           # out/hd-studio-intro.mp4
npm run render:vertical  # out/hd-studio-intro-9x16.mp4 (Reels/TikTok)
node scripts/stills.mjs 120,500,900   # tez ko'rish uchun kadrlar
```
