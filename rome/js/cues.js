// Ovoz va tasvir uchun umumiy hodisalar ro'yxati (brauzer + Node).
(function (G) {
  const TL = G.TL;
  const S = Object.fromEntries(TL.segs.map((s) => [s.id, s]));
  const lightning = [S.home1.t0 + 0.6, S.home4.t0 + 0.4, S.ravenna.t0 + 1.4];
  const ev = [];
  const add = (t, type, extra) => ev.push(Object.assign({ t: +t.toFixed(4), type }, extra || {}));

  // cold open
  const c = S.cold.t0;
  add(c + 0.0, 'cold_wind', { dur: S.cold.dur });
  add(c + 2.4, 'crack'); add(c + 3.0, 'crack', { soft: 1 }); add(c + 3.6, 'creak');
  add(c + 5.0, 'impact', { big: 1 }); add(c + 5.4, 'title_hit');
  add(S.end.t0 + 0.0, 'title_hit', { soft: 1 });

  for (const s of TL.segs) {
    if (s.kind === 'portal') {
      add(s.t0, s.back ? 'portal_back' : 'portal', { dur: s.dur });
      add(s.t0 + s.dur * 0.5, 'portal_mid', { dur: s.dur });
      add(s.t0 + s.dur, 'arrive', { back: !!s.back, to: s.to });
    }
    if (s.kind === 'loc') add(s.t0 + 0.35, 'place_title');
    if (s.kind === 'home' || s.kind === 'loc' || s.kind === 'cold' || s.kind === 'end') add(s.t0, 'amb', { loc: s.loc, dur: s.dur, id: s.id });
  }
  for (const L of lightning) add(L, 'thunder');

  // insertlar
  for (const ins of TL.inserts) {
    add(ins.t0, 'panel_in', { id: ins.id });
    add(ins.t1, 'panel_out', { id: ins.id });
    const dur = ins.t1 - ins.t0;
    if (ins.id === 'map117') add(ins.t0 + 0.5, 'map_grow', { dur: 2.2 });
    if (ins.id === 'emperors') {
      const N = 24, step = Math.min(0.32, (dur - 2.4) / N);
      for (let i = 0; i < N; i++) {
        add(ins.t0 + 0.5 + i * step, 'coin_pop', { i });
        const h = (n) => { let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
        if (h(i * 7 + 3) < 0.72) add(ins.t0 + 0.5 + i * step + 0.6, 'slash', { i });
      }
    }
    if (ins.id === 'coin') add(ins.t0 + 0.8, 'coin_drain', { dur: Math.max(2, dur - 2.5) });
    if (ins.id === 'split') add(ins.t0 + 0.8, 'split_crack', { dur: 1.4 });
    if (ins.id === 'migr') add(ins.t0 + 0.5, 'map_grow', { dur: 3.0 });
  }
  // qarorgoh: qalqonda ko'tarish hayqiriqlari
  for (let r = 0.65; r < S.camp.dur - 1; r += Math.PI / 2.4) add(S.camp.t0 + r, 'cheer');
  // Ravenna voqealari
  const RL = S.ravenna.lineList;
  add(RL[1].t0 - 0.5, 'steps_heavy', { dur: 2.5 });
  add(RL[1].t0 + 0.6, 'steps_light', { dur: 1.6 });
  add(RL[1].t0 + 3.4, 'clink');
  add(RL[1].t0 + 3.8, 'steps_light', { dur: 3.0 });
  const last = RL[RL.length - 1];
  add(last.t0 + 0.4 + 0.2, 'snuff'); add(last.t0 + 1.0 + 0.2, 'snuff');
  // Rim 410: legion qadamlari / gotlar yurishi
  add(S.rome117.t0, 'march', { dur: S.rome117.dur, rate: 7.5 / Math.PI });
  add(S.rome410.t0, 'march', { dur: S.rome410.dur, rate: 6 / Math.PI, heavy: 1 });

  ev.sort((a, b) => a.t - b.t);
  G.CUES = { lightning, events: ev };
})(typeof window !== 'undefined' ? window : globalThis);
