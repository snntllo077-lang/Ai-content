// Ssenariy + vaqt jadvali. Brauzerda ham, Node'da ham ishlaydi (global TL).
// Har bir mavzu: Kai uyda savol beradi -> Leo uni javob joyiga va vaqtiga olib ketadi -> uyga qaytish.
(function (G) {
  const FPS = 60;
  const CPS = 15.5; // subtitr o'qish tezligi (belgi/sek)
  // Ovoz bor bo'lsa (js/voice.js), satr davomiyligi = audio uzunligi; aks holda o'qish tezligidan.
  const VO = G.VOICE || {};
  const voKey = (who, s) => who + '|' + s;
  const lineDur = (s, who) => { const v = VO[voKey(who, s)]; return v ? v.dur + 0.25 : Math.max(2.3, 0.9 + s.length / CPS); };

  // seg: { id, kind, loc, year, place, lines:[[who, text, opts]], pre, post, cues }
  // opts: { pose, insert, gap }
  const SEGMENTS = [
    { id: 'cold', kind: 'cold', loc: 'cold', dur: 9.0 },

    { id: 'home1', kind: 'home', loc: 'home', pre: 1.2, post: 0.4, lines: [
      ['kai', 'Leo, Rim imperiyasi qanday qilib qulagan? Axir u juda qudratli edi-ku!', { pose: 'book' }],
      ['leo', 'Bir kunda qulamagan, Kai. Bu — uch yuz yillik hikoya.', { pose: 'gesture' }],
      ['leo', 'Avval uning qanchalik qudratli bo‘lganini ko‘r. Ketdik!', { pose: 'watch' }],
    ] },
    { id: 'p1', kind: 'portal', from: 'home', to: 'rome117', yearA: 2026, yearB: 117, dur: 3.2 },

    { id: 'rome117', kind: 'loc', loc: 'rome117', place: 'RIM', year: 'MILODIY 117-YIL', pre: 2.4, post: 0.6, lines: [
      ['leo', 'Milodiy 117-yil. Imperator Trayan davri.', { pose: 'gesture' }],
      ['kai', 'Voy... Hamma yoq marmar!', { pose: 'awe' }],
      ['leo', 'Bu — Rimning eng katta davri. Britaniyadan Mesopotamiyagacha.', { pose: 'point', insert: 'map117' }],
      ['leo', 'Taxminan 5 million kvadrat kilometr yer va 60 milliondan ortiq odam.', { pose: 'gesture', insert: 'map117' }],
      ['kai', 'Bunday imperiyani kim yengishi mumkin?', { pose: 'think' }],
      ['leo', 'Hech kim. U ichkaridan yemirila boshlaydi. Uyga qaytamiz.', { pose: 'watch' }],
    ] },
    { id: 'r1', kind: 'portal', from: 'rome117', to: 'home', yearA: 117, yearB: 2026, dur: 2.2, back: true },

    { id: 'home2', kind: 'home', loc: 'home', pre: 0.8, post: 0.4, lines: [
      ['kai', 'Ichkaridan? Ya’ni Rimning ichida nima buzilgan?', { pose: 'think' }],
      ['leo', 'Hokimiyat va pul. Uchinchi asrga, Dunay bo‘yidagi qarorgohga boramiz.', { pose: 'watch' }],
    ] },
    { id: 'p2', kind: 'portal', from: 'home', to: 'camp', yearA: 2026, yearB: 238, dur: 3.2 },

    { id: 'camp', kind: 'loc', loc: 'camp', place: 'DUNAY CHEGARASI', year: 'MILODIY 238-YIL', pre: 2.4, post: 0.6, lines: [
      ['kai', 'Ular nega bu odamni qalqonda ko‘tarishyapti?', { pose: 'point' }],
      ['leo', 'Askarlar o‘z sarkardasini imperator deb e’lon qilishyapti.', { pose: 'gesture' }],
      ['leo', '235-yildan 284-yilgacha — ellik yilda yigirmadan ortiq imperator almashdi.', { pose: 'gesture', insert: 'emperors' }],
      ['leo', 'Ko‘pchiligi o‘ldirildi — ko‘pincha o‘z askarlari tomonidan.', { pose: 'gesture', insert: 'emperors' }],
      ['kai', 'Askarlarga maosh qayerdan topilgan?', { pose: 'think' }],
      ['leo', 'Tangalarga kumush o‘rniga mis qo‘shishdi. 270-yillarga kelib kumush 5 foizdan ham kam qoldi.', { pose: 'point', insert: 'coin' }],
      ['leo', 'Pul qadrsizlandi, narxlar osmonga chiqdi.', { pose: 'gesture', insert: 'coin' }],
    ] },
    { id: 'r2', kind: 'portal', from: 'camp', to: 'home', yearA: 238, yearB: 2026, dur: 2.2, back: true },

    { id: 'home3', kind: 'home', loc: 'home', pre: 0.8, post: 0.4, lines: [
      ['kai', 'Shuncha ulkan davlatni bitta odam boshqara oladimi o‘zi?', { pose: 'think' }],
      ['leo', 'Rimliklar ham shuni so‘rashgan. Javobi — 395-yilda.', { pose: 'watch' }],
    ] },
    { id: 'p3', kind: 'portal', from: 'home', to: 'milan', yearA: 2026, yearB: 395, dur: 3.2 },

    { id: 'milan', kind: 'loc', loc: 'milan', place: 'MEDIOLANUM', year: 'MILODIY 395-YIL', pre: 2.4, post: 0.6, lines: [
      ['leo', 'Imperator Feodosiy vafot etdi. Imperiya uning ikki o‘g‘liga bo‘lindi.', { pose: 'gesture' }],
      ['leo', 'Sharq — Arkadiyga, poytaxti Konstantinopol. G‘arb — Honoriyga.', { pose: 'point', insert: 'split' }],
      ['leo', 'Sharq boy va mustahkam edi. G‘arbning esa chegaralari uzun, xazinasi bo‘sh.', { pose: 'gesture', insert: 'split' }],
      ['kai', 'Demak, endi ikkita Rim bor?', { pose: 'awe' }],
      ['leo', 'Ha. Va G‘arbiy Rimning dushmanlari allaqachon eshik oldida.', { pose: 'watch' }],
    ] },
    { id: 'r3', kind: 'portal', from: 'milan', to: 'home', yearA: 395, yearB: 2026, dur: 2.2, back: true },

    { id: 'home4', kind: 'home', loc: 'home', pre: 0.8, post: 0.4, lines: [
      ['kai', 'Qanaqa dushmanlar? Kimlar edi ular?', { pose: 'think' }],
      ['leo', 'Gotlar. Sharqdan kelgan hunlar ularni Rim chegarasiga siqib chiqardi. Rim darvozalariga ketdik.', { pose: 'watch' }],
    ] },
    { id: 'p4', kind: 'portal', from: 'home', to: 'rome410', yearA: 2026, yearB: 410, dur: 3.2 },

    { id: 'rome410', kind: 'loc', loc: 'rome410', place: 'RIM, SALARIYA DARVOZASI', year: '410-YIL, 24-AVGUST', pre: 2.6, post: 0.6, lines: [
      ['leo', 'Hunlardan qochgan gotlar 376-yilda Dunaydan o‘tishgan edi.', { pose: 'point', insert: 'migr' }],
      ['leo', 'Endi esa qirol Alarix boshchiligidagi vestgotlar Rimga kirmoqda.', { pose: 'point', insert: 'migr' }],
      ['kai', 'Rimning o‘ziga-ya?!', { pose: 'awe' }],
      ['leo', 'Sakkiz yuz yil ichida birinchi marta Rim shahri dushman qo‘liga o‘tdi.', { pose: 'gesture' }],
      ['leo', 'Butun dunyo larzaga keldi. 455-yilda vandallar Rimni yana talon-taroj qildi.', { pose: 'gesture' }],
    ] },
    { id: 'r4', kind: 'portal', from: 'rome410', to: 'home', yearA: 410, yearB: 2026, dur: 2.2, back: true },

    { id: 'home5', kind: 'home', loc: 'home', pre: 0.8, post: 0.4, lines: [
      ['kai', 'Xo‘sh, oxiri qanday bo‘ldi? Katta jang bo‘lganmi?', { pose: 'think' }],
      ['leo', 'Yo‘q. Hammasi jimgina tugadi. Ravennaga boramiz.', { pose: 'watch' }],
    ] },
    { id: 'p5', kind: 'portal', from: 'home', to: 'ravenna', yearA: 2026, yearB: 476, dur: 3.2 },

    { id: 'ravenna', kind: 'loc', loc: 'ravenna', place: 'RAVENNA', year: 'MILODIY 476-YIL', pre: 2.4, post: 1.0, lines: [
      ['leo', 'Bu — G‘arbning so‘nggi imperatori, o‘smir Romul Avgustul.', { pose: 'point' }],
      ['leo', 'Sarkarda Odoakr uni taxtdan tushirdi va imperator belgilarini Konstantinopolga jo‘natdi.', { pose: 'gesture' }],
      ['kai', 'U o‘zi imperator bo‘lmadimi?', { pose: 'think' }],
      ['leo', 'Yo‘q. G‘arbga endi imperator kerak emas, deb e’lon qildi.', { pose: 'gesture' }],
      ['leo', 'G‘arbiy Rim imperiyasi shu bilan tugadi.', { pose: 'rest', gap: 0.6 }],
    ] },
    { id: 'r5', kind: 'portal', from: 'ravenna', to: 'dawn', yearA: 476, yearB: 2026, dur: 2.2, back: true },

    { id: 'outro', kind: 'home', loc: 'dawn', pre: 0.8, post: 1.2, lines: [
      ['kai', 'Demak, Rim bitta zarbadan emas, yuzlab yoriqlardan qulagan.', { pose: 'think' }],
      ['leo', 'Aynan. Hokimiyat uchun kurash, qadrsiz pul, bo‘linish va bosqinlar.', { pose: 'gesture' }],
      ['leo', 'Sharqiy Rim esa — Vizantiya — yana ming yil yashadi, 1453-yilgacha.', { pose: 'gesture' }],
      ['kai', 'Keyingi safar o‘sha yerga boramizmi?', { pose: 'awe' }],
      ['leo', 'Va’da.', { pose: 'watch' }],
    ] },
    { id: 'end', kind: 'end', loc: 'end', dur: 6.0 },
  ];

  // Absolute vaqtlarni hisoblash
  let t = 0;
  const segs = [];
  const lines = [];
  for (const s of SEGMENTS) {
    const seg = Object.assign({}, s, { t0: t });
    if (s.lines) {
      let lt = s.pre || 0;
      seg.lineList = [];
      s.lines.forEach(([who, text, o], i) => {
        o = o || {};
        lt += o.gap || 0;
        const d = lineDur(text, who);
        const vo = VO[voKey(who, text)] || null;
        const L = { who, text, vo: vo ? vo.file : null, pose: o.pose || 'gesture', insert: o.insert || null, t0: t + lt, t1: t + lt + d, rel0: lt, rel1: lt + d, seg: s.id, idx: lines.length };
        seg.lineList.push(L);
        lines.push(L);
        lt += d + (vo ? 0.3 : 0.35);
      });
      seg.dur = lt + (s.post || 0);
    }
    seg.t1 = t + seg.dur;
    segs.push(seg);
    t += seg.dur;
  }

  // Insert oynalari: ketma-ket bir xil insert'li satrlar bitta oynaga birlashadi
  const inserts = [];
  for (const L of lines) {
    if (!L.insert) continue;
    const last = inserts[inserts.length - 1];
    if (last && last.id === L.insert && L.t0 - last.t1 < 1.0) last.t1 = L.t1;
    else inserts.push({ id: L.insert, t0: L.t0 - 0.3, t1: L.t1, seg: L.seg });
  }

  G.TL = { FPS, W: 1920, H: 1080, segs, lines, inserts, total: t, frames: Math.ceil(t * FPS) };
})(typeof window !== 'undefined' ? window : globalThis);
