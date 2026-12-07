// Barcha matnlar shu yerda — o'zgartirish uchun faqat shu faylni tahrirlang.
export const TEXT = {
  studio: 'HD STUDIO',
  presents: 'taqdim etadi',
  operatorLabel: 'operator',
  operatorName: 'LUTFULLO IBROGIMOV',
  operator2Label: 'operator',
  operator2Name: 'MUHAMMADALI MARUFOV',
  tagline: 'har bir kadr — bir hikoya',
  craftLabel: 'kamera · svet · kadr',
  craftName: 'VIDEOGRAFIYA',
  titleSub: 'Lutfullo Ibrogimov · Muhammadali Marufov',
  // xlopushka (clapperboard) yozuvlari
  slateProd: 'HD STUDIO',
  slateDirector: 'L. IBROGIMOV · M. MARUFOV',
  slateCamera: 'A-CAM',
};

export const FPS = 30;
// 120 BPM, 3/4 → 1 takt = 1.5 s = 45 kadr. Kesimlar taktga tushadi.
export const SHOTS = {
  light: { from: 0, dur: 180 },     // 0–6 s   studiya svet yonadi
  lens: { from: 180, dur: 135 },    // 6–10.5  obyektiv makro
  film: { from: 315, dur: 180 },    // 10.5–16.5 plyonka spirali
  iris: { from: 495, dur: 135 },    // 16.5–21 diafragma
  camera: { from: 630, dur: 135 },  // 21–25.5 kino-kamera
  slate: { from: 765, dur: 90 },    // 25.5–28.5 xlopushka
  title: { from: 855, dur: 225 },   // 28.5–36 sarlavha
};
export const TOTAL = 1080;

export const COLORS = {
  ink: '#e9e4f2',
  violet: '#8f6bff',
  violetDeep: '#3a2a7a',
  moon: '#9fb2ff',
  warm: '#ffd7a0',
};
