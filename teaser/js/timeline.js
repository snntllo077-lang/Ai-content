// 15 s teaser: Leo yoqiladi -> Kai bilan salomlashadi -> golografik Rim -> portal -> sarlavha.
(function (G) {
  const VO = G.VOICE || {};
  const SHOTS = [
    { id: 'boot', t0: 0.0, t1: 3.0 },
    { id: 'two', t0: 3.0, t1: 8.2 },
    { id: 'holo', t0: 8.2, t1: 11.6 },
    { id: 'portal', t0: 11.6, t1: 15.0 },
  ];
  const RAW = [
    ['leo', 'Salom, Kai!', 1.45],
    ['leo', 'Bugun qayerga sayohat qilamiz?', 4.75],
    ['kai', 'Qadimgi Rimga! Qani, birga bilib olamiz!', 8.3],
    ['leo', 'Tayyormisan? Ketdik!', 11.7],
  ];
  const lines = RAW.map(([who, text, t0], idx) => {
    const v = VO[who + '|' + text];
    const d = v ? v.dur : Math.max(1.2, text.length / 14);
    return { idx, who, text, t0, t1: t0 + d, vo: v ? v.file : null, seg: SHOTS.find((s) => t0 >= s.t0 && t0 < s.t1).id };
  });
  const FPS = 60, total = 15.0;
  G.TL = { FPS, W: 1920, H: 1080, total, frames: Math.round(total * FPS), segs: SHOTS, lines, inserts: [] };
})(typeof window !== 'undefined' ? window : globalThis);
