# Kai & Leo — uslub (style bible)

Manba: `characters/kai.png`, `characters/leo.png`, `reference/*_sheet.jpg` (o'zgarmas).

## Umumiy
- Stilizatsiyalangan 3D animatsion film (Pixar/DreamWorks ruhida): yumshoq subsurface teri, katta ifodali ko'zlar, toza silliq materiallar.
- Yorug'lik: qorong'u, kinematografik. Asosiy yorug'lik yuqori-chapdan iliq (amber), orqadan moviy/iliq rim-light, qirralarda yaltirash. Fon to'q ko'mir (#1E1E22 atrofida) + binafsha-ko'k gradient.
- Soya: personajlar ostida yumshoq elliptik soya + yerda xira aks (reflection) — varaqlardagi kabi.

## Kai (bola, 12 yosh, 145 sm)
- Jingalak to'q jigarrang soch, jigarrang ko'z, sepkilli iliq teri.
- Qora zip-hoodie (kapyushon), oq futbolka, qora cargo shim (yon cho'ntaklar), oq-qora krossovka, to'q kulrang ryukzak.
- Fe'l: qiziquvchan, jasur, quvnoq. Shiori: "Let's find out together!" (ruscha: «Давай выясним вместе!»).
- Rang: #1C1A1C (kiyim), #F3EDE6 (futbolka), #D9A88A / #A8796A (teri).
- `kai.png`: 420x853, to'liq bo'y, 3/4 burilish, qo'llar cho'ntakda. Chap tomonga qarab turadi -> kadrda **o'ng tomonga** qo'y (Leo'ga qarab).

## Leo (AI-robot, ~80 sm)
- Yaltiroq to'q sariq plastik korpus, qora bo'g'imlar, katta to'rtburchak bosh, qora ekran-yuz, moviy yonuvchi ko'zlar va tabassum (#19D3FF), quloqchin, antennalar (uchi to'q sariq).
- Fe'l: aqlli, do'stona, sodiq. Shiori: "Always here, for you!" (ruscha: «Я всегда рядом!»).
- Rang: #FF8A1F (korpus), #1E1E22 (bo'g'imlar), #F3EDE6, #19D3FF (ko'z/UI glow).
- `leo.png`: 350x460, bosh barmog'ini ko'targan "thumbs up" poza, o'ngga burilgan -> kadrda **chap tomonga** qo'y.
- Ifodalar varag'ida: oddiy, kulgan (^ ^), hayratlangan (o), ko'z qisgan, jahldor, xafa, yulduz ko'z, "?" , uyquda (zzz).

## Masshtab
- Haqiqiy bo'y nisbati: Leo ~ Kai'ning 55% i.
- 9:16 da sinalgan joylashuv (MKS videosi): Kai balandligi 900 px (markaz x=772), Leo 490 px (markaz x=300), oyoqlar y=1500. Subtitr y=1545 dan pastda, infografika y=150-470. Yaqin planlar zoom 1.06-1.2 (teg chiqadigan repliqada <=1.06, aks holda Kai boshi tegga tegadi).
- Fon rasmida teleskop/ustun kabi detallar Kai boshining orqasidan "chiqib" qolmasin: fon plastinkasini siljitib tekshir.

## Ovoz (2026-11 holati)
- Kai: `ru-RU-SvetlanaNeural`, rate +5%, pitch +25Hz.
- Leo: `ru-RU-DmitryNeural` uzun jumlalarda ulanishni uzadi -> barcha Leo repliqalari bitta ovozda: `en-US-AndrewMultilingualNeural` (rate -5%, yengil aecho). Ovozni video ichida aralashtirmang.
- Pipeline: `project/build_audio.py` (mix.wav -14 LUFS + timeline.json), render: repo ildizidan `npx remotion render claude-video/project/src/index.ts FaktVideo ... --public-dir=claude-video/project/public`.

## Texnik eslatmalar
- `kai.png` qirralarida biroz qora "halo" bor (rembg kesimi). Sahnada 1-2 px qorong'u rim yashiradi; yorug' fonga qo'yishdan saqlan yoki `drop-shadow` bilan yumshat.
- Varaqlardan yangi poza kesilsa: `rembg` (o'rnatilgan), natija `characters/<nom>_<poza>.png`.
