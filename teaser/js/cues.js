// Ovoz hodisalari (audio.py o'qiydi). Vaqtlar main.js dagi animatsiya bilan bir xil.
(function (G) {
  const ev = [
    { t: 0.0, type: 'drone', dur: 3.0 },
    { t: 0.55, type: 'power_on' },
    { t: 0.85, type: 'eyes_on' },
    { t: 2.55, type: 'blink' },
    { t: 2.75, type: 'whoosh', dur: 0.6 },
    { t: 3.0, type: 'music', dur: 8.6 },
    { t: 3.15, type: 'hop' }, { t: 3.75, type: 'land' }, { t: 4.05, type: 'hop', small: 1 }, { t: 4.4, type: 'land', small: 1 },
    { t: 5.2, type: 'servo', dur: 1.2 },
    { t: 7.05, type: 'pop' },
    { t: 7.95, type: 'whoosh', dur: 0.5 },
    { t: 8.35, type: 'holo_on' },
    { t: 8.9, type: 'holo_build', dur: 2.2 },
    { t: 10.3, type: 'stars' },
    { t: 11.35, type: 'whoosh', dur: 0.6 },
    { t: 11.6, type: 'portal', dur: 2.1 },
    { t: 13.95, type: 'flash' },
    { t: 14.05, type: 'title' },
  ];
  G.CUES = { events: ev, lightning: [] };
})(typeof window !== 'undefined' ? window : globalThis);
