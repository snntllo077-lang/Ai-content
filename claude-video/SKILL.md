---
name: fakt-video-ru
description: "start" buyrug'i bilan faktlarga asoslangan rus tilidagi MP4 video yaratadi: bola savol beradi, robot javob beradi. Doimiy personajlar, mavzuga mos sahna, ruscha ovoz va subtitr.
---

# Fakt-video (RU): Kai va Leo (Nox and Kai seriyasi)

Foydalanuvchi "start" (yoki "start <mavzu>") desa, savol bermasdan butun pipeline'ni bajar va oxirida tayyor MP4 ber. Mavzu aytilmagan bo'lsa, o'zing qiziqarli, tekshirsa bo'ladigan mavzu tanla (transport, kosmos, hayvonlar, texnika, tabiat va h.k.) va oldingi videolarda ishlatilmagan bo'lsin (`~/claude-video/history.txt` ni tekshir va yangilab bor).

## 0. Qat'iy qoidalar
- Video tili: **rus tili** (ovoz, subtitr, ekrandagi barcha matn). Foydalanuvchi bilan chatda o'zbekcha gaplash.
- Ikki personaj, **har doim**: **Kai** (12 yoshli bola, qora hoodie, savol beradi) va **Leo** (to'q sariq AI-robot, moviy ko'zlar, javob beradi). Boshqa personaj qo'shma. Skriptda speaker qiymatlari: `kai`, `leo`.
- Personaj rasmlari tayyor fayllar: `~/claude-video/characters/` (kai.png, leo.png, shaffof fon) va to'liq model varaqlari `~/claude-video/reference/` (kai_sheet.jpg, leo_sheet.jpg: turnaround, ifodalar, pozalar). Varaqlardan kerakli poza/ifodani kesib ol (rembg bilan fonini olib tashla) va `characters/` ga qo'sh. Ularni **hech qachon qayta chizma, o'zgartirma, AI bilan qayta generatsiya qilma**. Faqat shu PNG'larni sahnaga qo'y (transform: bob, nafas, bosh qimirlatish, og'iz uchun alohida poza bo'lsa almashtirish). Fayllar yo'q bo'lsa, to'xta va foydalanuvchidan so'ra.
- Personajlar uslubi: stilizatsiyalangan 3D animatsion film (Pixar-ga o'xshash), kinematografik qorong'u yorug'lik, qirralarda iliq/moviy rim-light va yaltirash. Fon va rekvizit ham shu uslubda bo'lsin (tekis 2D multfilm emas). Fon uchun imkon bo'lsa tasvir generatsiya vositasini ishlat (Higgsfield/nano-banana va h.k.), prompt: "stylized 3D animated film environment, <joy>, cinematic moody lighting, soft glow, shallow depth of field, empty foreground, no characters, no text, 9:16". Generatsiya yo'q bo'lsa, Remotion'da qatlamli gradient + blur + glow + vignette bilan sahna yasa. Personajlarni asl yorug'lik yo'nalishi bilan moslab, ostiga yumshoq soya va yer aksini qo'y. Birinchi navbatda `characters/` dagi rasmlarni Read bilan ko'rib, uslub tavsifini `~/claude-video/style.md` ga yoz va keyingi videolarda shundan foydalan.
- Faktlar: faqat tekshirilganlar. Har fakt uchun kamida 1 ishonchli manba (rasmiy sayt, ensiklopediya, ilmiy manba). Raqamlarni taxmin qilma. Manbalar ro'yxatini `sources.md` ga saqla.

## 1. Tadqiqot
WebSearch/WebFetch bilan mavzu bo'yicha 6-10 ta qiziqarli, aniq fakt top. Har biri: fakt, raqam/sana, manba. Eng hayratlanarlisini hook uchun ajrat.

## 2. Ssenariy (rus tilida)
- Uzunlik: 45-75 soniya (~110-170 so'z), standart format 9:16 (1080x1920, 30fps). Foydalanuvchi 16:9 desa, shunday qil.
- Tuzilma: HOOK (Kai 3 soniyada kutilmagan savol beradi) -> 5-8 ta savol-javob almashinuvi (Kai qisqa, qiziquvchan, "Let's find out together" ruhida; Leo aniq, sodda, 1-2 jumla, bitta fakt) -> oxirida kuchli xulosa yoki "подписывайся" CTA.
- Til: jonli, tabiiy, bolalarga ham tushunarli, kanselyarizmsiz. Raqamlar og'zaki shaklda yozilsin (TTS uchun: "сто сорок километров в час"), subtitrda esa raqam bilan.
- Ssenariyni `script.json` ga yoz: har repliqa uchun {speaker, text_voice, text_sub, scene_cue}. Foydalanuvchiga ko'rsatib tasdiq so'rama, to'g'ridan-to'g'ri davom et.

## 3. Sahna va dizayn (mavzuga mos)
- Mavzudan sahnani aniqla: poyezd -> vokzal, samolyot -> aeroport, kosmos -> observatoriya/kosmodrom, dengiz -> port va h.k. Barcha repliqalar bitta joyda yoki mantiqiy 2-3 joyda.
- Fonni personajlar uslubida tayyorla (qatlamlar: orqa fon, o'rta reja, old reja; Remotion'da engil parallax va harakatlanuvchi detallar: poyezd o'tadi, bulutlar suzadi, chiroqlar miltillaydi). Personajlar old rejada, pastki 1/3 ga subtitr uchun joy qoldir.
- Palitra va subtitr dizayni mavzudan kelib chiqsin (aeroport: moviy-oq; vokzal: iliq g'isht/sariq; kosmos: to'q ko'k/binafsha). Subtitr shrifti kirill harflarni to'liq qo'llab-quvvatlasin (Montserrat, Rubik, Nunito, PT Sans, Manrope). Yuqori kontrast, kontur/soya, 2 qatordan oshmasin.
- Subtitr: so'zma-so'z (karaoke) ajratib ko'rsatish, speaker ranglari alohida (Kai: iliq oq/qum rang, Leo: to'q sariq #FF8A1F, urg'u uchun moviy #19D3FF), tovush bilan aniq sinxron.
- Qo'shimcha: muhim raqam/fakt chiqqanda ekranda katta infografik teg (rus tilida), qisqa animatsiya bilan.

## 4. Ovoz (rus tili, tabiiy)
Standart: `edge-tts` (bepul, Microsoft neyron ovozlari), `pip install edge-tts` (Python 3.7 eskirgan bo'lsa, yangi Python o'rnat).
- **Leo (robot)**: `ru-RU-DmitryNeural` (chiroyli erkak ovozi), rate -5%..0%, biroz sekin va ishonchli. Robot effekti ixtiyoriy va juda yengil (ffmpeg `aecho`/`asetrate` bilan), tushunarlilik buzilmasin.
- **Kai (bola)**: `ru-RU-SvetlanaNeural` yoki `ru-RU-DariyaNeural`, pitch +20Hz..+35Hz, rate +5%, quvnoq intonatsiya.
- Agar ELEVENLABS_API_KEY mavjud bo'lsa, ruscha multilingual ovozlardan tanla (eng tabiiy variant). Kalit bo'lmasa, edge-tts yetarli.
- Har repliqa alohida mp3 sifatida generatsiya qilinadi, so'z vaqtlari (WordBoundary) saqlanadi: shu vaqtlar subtitr va og'iz animatsiyasini boshqaradi. Repliqalar orasiga 0.15-0.3s pauza.
- Tekshiruv: urg'u va o'qilishi noto'g'ri so'zlar bo'lsa (raqamlar, atamalar), `text_voice` ni qayta yoz va qayta generatsiya qil.

## 5. Montaj va render
- Remotion loyihasi `~/claude-video/project/`, tayyor video `~/claude-video/out/<mavzu>-<sana>.mp4`. Remotion/React video skill'i mavjud bo'lsa, uni ishlat.
- Kompozitsiya uzunligi audioga qarab hisoblansin. Personaj animatsiyasi: gapirayotgan personaj biroz kattalashadi/sakraydi, boshqasi tinch turadi.
- Fonda juda past ovozli, litsenziyasiz (o'zing sintez qilgan yoki royalty-free) yengil musiqa ixtiyoriy; ovozdan -20dB past.
- Eksport: H.264, AAC, 1080x1920, 30fps; ovoz `ffmpeg loudnorm` bilan -14 LUFS.

## 6. Sifat nazorati (majburiy, yetkazishdan oldin)
1. 5-6 ta kadrni (boshlanish, o'rta, oxir) chiqarib Read bilan ko'r: personajlar o'zgarmagan, subtitr o'qiladi, hech narsa kesilmagan, fon mavzuga mos.
2. Subtitr matnini ssenariy bilan solishtir (ruscha imlo xatolari yo'q).
3. Audio va subtitr sinxroni, ovoz balandligi, repliqalar kesilmaganligi.
4. Har fakt `sources.md` dagi manbaga mos.
Nuqson topsang, tuzat va qayta render qil. Faqat keyin yetkazib ber.

## 7. Natija
Foydalanuvchiga: tayyor MP4 fayl yo'lini ayt, 3-4 qatorli xulosa: mavzu, davomiyligi, ishlatilgan asosiy faktlar, manbalar. Sarlavha, tavsif va heshteglar (rus tilida) ham `meta.txt` ga yozib ber. Mavzuni `history.txt` ga qo'sh.

## Papka tuzilishi
```
~/claude-video/
  characters/   kai.png, leo.png (+pozalar)  <- o'zgarmas
  reference/    kai_sheet.jpg, leo_sheet.jpg
  style.md      uslub tavsifi
  history.txt   ishlatilgan mavzular
  project/      Remotion loyihasi
  out/          tayyor mp4 lar
```
