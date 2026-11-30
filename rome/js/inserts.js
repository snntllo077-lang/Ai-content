// Ma'lumot insertlari: xaritalar (117, 395 bo'linish, ko'chishlar), imperatorlar, tanga.
(function (G) {
  const { W, H, clamp, lerp, ease, hash, noise1, mix, rgba, lg, rg, rrect, glow, poly, ell, layer } = C;

  // ---- geografiya (lon, lat), soddalashtirilgan
  const MED = [[-5.6, 36.0], [-4.4, 36.7], [-2.1, 36.7], [-0.8, 37.6], [-0.3, 39.5], [0.9, 41.0], [3.2, 41.9], [3.1, 43.1], [4.6, 43.4], [6.0, 43.1], [7.3, 43.7], [8.9, 44.4], [9.8, 44.1], [10.3, 43.4], [11.2, 42.4], [12.2, 41.8], [13.6, 41.2], [14.3, 40.8], [15.6, 40.0], [15.6, 38.2], [16.2, 38.0], [17.1, 38.9], [16.6, 39.7], [17.2, 40.5], [18.5, 40.1], [17.9, 40.7], [16.9, 41.2], [15.9, 41.9], [14.0, 42.7], [13.5, 43.6], [12.3, 44.5], [12.3, 45.4], [13.8, 45.6], [14.4, 45.1], [15.4, 44.1], [16.4, 43.5], [18.1, 42.6], [19.4, 41.9], [19.4, 40.9], [20.0, 39.7], [20.7, 38.8], [21.1, 38.3], [21.7, 36.8], [22.5, 36.4], [23.2, 36.4], [23.1, 37.3], [23.7, 37.9], [24.1, 38.4], [22.9, 39.4], [23.0, 40.6], [24.4, 40.9], [26.0, 40.8], [26.2, 40.1], [26.6, 39.2], [27.1, 38.4], [27.3, 37.0], [28.3, 36.6], [30.6, 36.8], [32.5, 36.1], [34.6, 36.8], [36.2, 36.6], [35.8, 35.5], [35.5, 33.9], [35.0, 32.8], [34.4, 31.5], [32.3, 31.3], [29.9, 31.2], [27.0, 31.4], [24.0, 32.1], [22.0, 32.9], [20.1, 32.1], [19.6, 30.6], [18.0, 30.8], [15.6, 31.3], [13.2, 32.9], [11.1, 33.3], [10.1, 33.9], [10.8, 34.7], [11.1, 35.8], [10.5, 36.7], [10.2, 36.8], [9.9, 37.3], [7.8, 36.9], [5.1, 36.7], [3.1, 36.8], [1.0, 36.5], [-0.6, 35.7], [-2.2, 35.1], [-3.9, 35.2], [-5.3, 35.9]];
  const BLACK = [[28.9, 41.1], [28.0, 41.7], [27.9, 43.2], [28.7, 44.2], [29.7, 45.2], [30.7, 46.5], [31.8, 46.5], [33.3, 46.0], [32.6, 45.4], [33.5, 44.5], [35.0, 44.8], [36.5, 45.3], [37.5, 44.7], [38.8, 44.3], [39.7, 43.6], [41.6, 41.6], [41.0, 41.1], [39.7, 41.0], [37.8, 41.0], [36.3, 41.3], [35.1, 42.0], [33.3, 42.0], [31.5, 41.2], [29.6, 41.2]];
  const ATL = [[-5.6, 36.0], [-6.3, 36.8], [-8.9, 37.0], [-8.8, 38.7], [-9.5, 39.4], [-8.7, 42.0], [-9.3, 43.2], [-8.0, 43.7], [-3.8, 43.5], [-1.5, 43.4], [-1.2, 44.7], [-1.2, 46.2], [-2.2, 47.2], [-4.5, 47.8], [-4.7, 48.4], [-3.0, 48.8], [-1.6, 48.7], [-1.3, 49.7], [0.2, 49.5], [1.6, 50.4], [1.9, 51.0], [3.2, 51.3], [4.3, 51.9], [4.8, 52.9], [6.5, 53.5], [8.5, 53.8], [8.6, 55.5], [8.2, 56.7], [10.5, 57.7], [10.5, 62], [-20, 62], [-20, 24], [-16, 24], [-13, 27.7], [-9.8, 29.9], [-9.8, 31.5], [-8.5, 33.3], [-6.8, 34.1], [-5.9, 35.8]];
  const BALTIC = [[9.9, 54.6], [11.0, 54.0], [13.0, 54.1], [14.5, 53.9], [16.5, 54.5], [18.5, 54.6], [21.0, 55.0], [21.2, 57.2], [23.5, 57.2], [24.4, 58], [26, 59.5], [26, 62], [12, 62], [12.5, 56.2], [10.6, 56.5], [10.5, 57.7]];
  const RED = [[32.5, 30.0], [33.4, 28.2], [34.3, 27.8], [34.9, 29.5], [35.5, 27.5], [37.0, 25.5], [38.6, 22], [36.2, 22], [35.0, 24.6], [33.7, 27.0], [32.6, 29.2]];
  const GULF = [[47.9, 30.0], [50.0, 29.8], [52.2, 27.5], [55, 25.5], [55, 22], [51.5, 24.5], [51.2, 26.0], [49.6, 26.8], [48.4, 28.5]];
  const CASP = [[46.8, 44.6], [48.5, 46.5], [51.5, 47.0], [55, 46], [55, 37], [53.9, 36.9], [50.5, 37.0], [49.0, 38.4], [49.5, 40.5], [47.5, 42.8]];
  const BRIT = [[-5.7, 50.1], [-3.0, 51.2], [-4.3, 51.6], [-5.1, 51.8], [-4.6, 52.7], [-4.5, 53.4], [-3.0, 53.3], [-3.2, 54.0], [-3.5, 54.9], [-5.0, 55.0], [-5.6, 56.5], [-6.0, 57.5], [-5.0, 58.6], [-3.0, 58.6], [-2.0, 57.7], [-2.5, 56.6], [-2.0, 55.9], [-1.5, 55.0], [-0.1, 54.0], [0.3, 53.4], [1.7, 52.7], [1.4, 51.4], [1.4, 51.1], [0.2, 50.8], [-1.3, 50.8], [-3.5, 50.4]];
  const IRL = [[-6.0, 52.2], [-6.2, 53.4], [-5.9, 54.6], [-7.3, 55.3], [-8.4, 54.6], [-10.0, 54.2], [-9.9, 53.0], [-10.3, 51.9], [-8.5, 51.6]];
  const ISL = {
    sicily: [[12.4, 37.8], [13.3, 38.2], [15.6, 38.3], [15.1, 36.7], [14.3, 37.0], [12.5, 37.6]],
    sardinia: [[8.4, 39.0], [9.6, 39.1], [9.8, 40.9], [9.2, 41.3], [8.2, 40.9], [8.4, 40.0]],
    corsica: [[8.6, 41.6], [9.3, 41.4], [9.5, 42.7], [9.3, 43.0], [8.6, 42.3]],
    crete: [[23.5, 35.3], [24.3, 35.6], [26.3, 35.3], [25.8, 35.0], [24.7, 34.9], [23.6, 35.2]],
    cyprus: [[32.3, 34.8], [33.0, 34.6], [34.0, 34.9], [34.6, 35.7], [33.0, 35.4], [32.3, 35.1]],
  };
  // 117-yildagi imperiya
  const EMP117 = [[-9.5, 37.0], [-9.3, 43.5], [-1.8, 43.4], [-1.2, 46.0], [-4.5, 48.5], [1.6, 50.9], [4.2, 51.5], [6.0, 51.8], [6.5, 51.2], [7.5, 50.3], [8.5, 49.6], [9.8, 49.0], [12.0, 48.9], [13.5, 48.5], [16.4, 48.2], [18.0, 47.9], [19.0, 47.6], [20.5, 46.8], [21.5, 47.3], [23.0, 47.8], [25.0, 47.6], [26.6, 47.2], [27.5, 46.0], [28.4, 45.3], [30, 46.0], [33, 45.5], [36.5, 45.3], [39, 44.5], [41.7, 42.0], [43.5, 41.8], [45.5, 41.2], [47, 40.0], [46.5, 38.6], [45.5, 36.2], [47.0, 33.5], [47.8, 30.3], [46.5, 29.8], [44.2, 31.5], [41.0, 33.5], [38.6, 32.2], [37.6, 30.0], [36.0, 28.3], [35.0, 28.0], [34.5, 28.0], [33.8, 26.4], [33.0, 24.1], [32.4, 23.2], [31.0, 23.5], [30.4, 27.0], [29.0, 30.3], [25.0, 31.0], [22.0, 30.6], [20.0, 30.0], [17.0, 30.6], [15.0, 30.4], [12.0, 31.3], [9.6, 32.3], [8.5, 34.0], [6.0, 34.8], [3.0, 35.2], [-1.0, 34.6], [-4.5, 34.2], [-6.5, 33.9], [-6.9, 34.3], [-6.1, 35.8]];
  // 395: Dakiya va Mesopotamiya yo'q, chegara Dunay va Furot bo'ylab
  const EMP395 = [[-9.5, 37.0], [-9.3, 43.5], [-1.8, 43.4], [-1.2, 46.0], [-4.5, 48.5], [1.6, 50.9], [4.2, 51.5], [6.0, 51.8], [6.5, 51.2], [7.5, 50.3], [8.0, 48.3], [9.8, 47.6], [12.0, 48.0], [13.5, 48.5], [16.4, 48.2], [18.0, 47.9], [19.0, 47.6], [19.0, 46.0], [20.2, 44.8], [22.5, 44.6], [23.5, 43.8], [26.0, 43.7], [28.0, 45.2], [29.6, 45.2], [29.6, 44.0], [36.5, 41.6], [41.7, 42.0], [42.5, 40.8], [42.0, 38.5], [41.2, 37.1], [39.8, 36.0], [38.4, 33.5], [36.9, 32.0], [36.0, 29.0], [35.0, 28.0], [34.5, 28.0], [33.8, 26.4], [33.0, 24.1], [32.4, 23.2], [31.0, 23.5], [30.4, 27.0], [29.0, 30.3], [25.0, 31.0], [22.0, 30.6], [20.0, 30.0], [17.0, 30.6], [15.0, 30.4], [12.0, 31.3], [9.6, 32.3], [8.5, 34.0], [6.0, 34.8], [3.0, 35.2], [-1.0, 34.6], [-4.5, 34.2], [-6.5, 33.9], [-6.9, 34.3], [-6.1, 35.8]];
  const BRIT_ROM = [[-5.7, 50.1], [-3.0, 51.2], [-4.3, 51.6], [-5.1, 51.8], [-4.6, 52.7], [-4.5, 53.4], [-3.0, 53.3], [-3.2, 54.0], [-3.5, 54.9], [-1.5, 55.0], [-0.1, 54.0], [0.3, 53.4], [1.7, 52.7], [1.4, 51.4], [1.4, 51.1], [0.2, 50.8], [-1.3, 50.8], [-3.5, 50.4]];
  // 395 bo'linish chizig'i (G'arb / Sharq)
  const SPLIT = [[19.0, 49], [19.0, 46.0], [19.6, 44.6], [19.3, 43.0], [19.4, 41.9], [19.2, 39.8], [19.0, 36.0], [19.6, 32.5], [19.2, 29.0]];

  const LON0 = -12, LON1 = 50, LAT0 = 27, LAT1 = 57.5;
  function projector(x, y, w, h) {
    return ([lon, lat]) => [x + (lon - LON0) / (LON1 - LON0) * w, y + (LAT1 - lat) / (LAT1 - LAT0) * h];
  }
  function path(ctx, P, pts) { ctx.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); }

  const MW = 1000, MH = 600;
  // Pergament va dengizlar (statik)
  function baseMap(key, empire) {
    return layer(key, MW, MH, (c) => {
      const P = projector(0, 0, MW, MH);
      c.fillStyle = lg(c, 0, 0, MW, MH, [[0, '#ead9b0'], [1, '#d6bf8e']]); c.fillRect(0, 0, MW, MH);
      const r = C.rng(31);
      for (let i = 0; i < 1600; i++) { c.fillStyle = rgba('#8a6a3a', r() * 0.06); c.fillRect(r() * MW, r() * MH, 2 + r() * 6, 2 + r() * 6); }
      if (empire) {
        c.fillStyle = rgba('#a3262a', 0.42);
        path(c, P, empire); c.fill(); path(c, P, BRIT_ROM); c.fill();
        c.strokeStyle = '#7a1418'; c.lineWidth = 3; path(c, P, empire); c.stroke();
      }
      const sea = '#7fa3a8';
      c.fillStyle = sea;
      for (const s of [ATL, MED, BLACK, BALTIC, RED, GULF, CASP]) { path(c, P, s); c.fill(); }
      c.fillStyle = '#e4d1a4'; path(c, P, BRIT); c.fill(); path(c, P, IRL); c.fill();
      for (const k in ISL) { path(c, P, ISL[k]); c.fill(); }
      if (empire) { c.fillStyle = rgba('#a3262a', 0.42); path(c, P, BRIT_ROM); c.fill(); for (const k in ISL) { path(c, P, ISL[k]); c.fill(); } }
      c.strokeStyle = rgba('#3a4a4a', 0.55); c.lineWidth = 1.6;
      for (const s of [ATL, MED, BLACK, BALTIC, RED, GULF, CASP]) { path(c, P, s); c.stroke(); }
      path(c, P, BRIT); c.stroke(); path(c, P, IRL); c.stroke(); for (const k in ISL) { path(c, P, ISL[k]); c.stroke(); }
      // to'lqin chiziqlari
      c.strokeStyle = rgba('#ffffff', 0.18); c.lineWidth = 1.5;
      for (let i = 0; i < 40; i++) { const x = r() * MW, y = r() * MH; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 4, x + 16, y); c.stroke(); }
    });
  }

  function panel(ctx, k, x, y, w, h, title) {
    ctx.save();
    const s = lerp(0.92, 1, ease.back(k)); ctx.globalAlpha = clamp(k * 1.4);
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-w / 2, -h / 2);
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#c8ad78'; rrect(ctx, -14, -14, w + 28, h + 28, 10); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#6a4a20'; ctx.lineWidth = 3; rrect(ctx, -8, -8, w + 16, h + 16, 6); ctx.stroke();
    if (title) {
      ctx.fillStyle = '#3a2412'; rrect(ctx, w / 2 - 260, -40, 520, 52, 26); ctx.fill();
      ctx.fillStyle = '#f0d590'; ctx.font = C.F.title(28, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '4px'; ctx.fillText(title, w / 2, -13); ctx.letterSpacing = '0px';
    }
    return ctx; // chaqiruvchi restore qiladi
  }

  function label(ctx, text, x, y, size = 22, color = '#3a2412', align = 'center', a = 1) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.font = C.F.title(size, 900); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.letterSpacing = '2px';
    ctx.lineWidth = 5; ctx.strokeStyle = rgba('#f2e4c0', 0.85); ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
  }
  function city(ctx, P, ll, name, a, dx = 0, dy = -22, big) {
    if (a <= 0) return;
    const [x, y] = P(ll);
    ctx.save(); ctx.globalAlpha *= a;
    ell(ctx, x, y, big ? 9 : 6, big ? 9 : 6); ctx.fillStyle = '#1a0e08'; ctx.fill(); ell(ctx, x, y, big ? 4 : 3, big ? 4 : 3); ctx.fillStyle = '#f0d590'; ctx.fill();
    ctx.restore();
    label(ctx, name, x + dx, y + dy, big ? 24 : 20, '#1a0e08', 'center', a);
  }

  // ---------- 117: imperiya chegaralari
  function map117(ctx, ins, t) {
    const rel = t - ins.t0, dur = ins.t1 - ins.t0;
    const k = ease.out(clamp(rel / 0.6)) * (1 - ease.in(clamp((rel - dur) / 0.4)));
    if (k <= 0) return;
    const x = 110, y = 175;
    panel(ctx, k, x, y, MW, MH, 'IMPERIYA · 117-YIL');
    const P = projector(0, 0, MW, MH);
    ctx.drawImage(baseMap('map_plain'), 0, 0);
    // imperiya Rimdan tarqaladi
    const grow = ease.io(clamp((rel - 0.5) / 2.2));
    const [rx, ry] = P([12.5, 41.9]);
    ctx.save(); ctx.beginPath(); ctx.arc(rx, ry, grow * 1100, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(baseMap('map117', EMP117), 0, 0);
    ctx.restore();
    if (grow > 0 && grow < 1) { ctx.strokeStyle = rgba('#a3262a', 0.6 * (1 - grow)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(rx, ry, grow * 1100, 0, Math.PI * 2); ctx.stroke(); }
    city(ctx, P, [12.5, 41.9], 'RIM', ease.out(clamp((rel - 0.3) / 0.5)), 0, -26, true);
    label(ctx, 'BRITANIYA', ...P([-2.5, 53.2]), 22, '#5a0e10', 'center', clamp((rel - 1.6) / 0.6));
    label(ctx, 'MESOPOTAMIYA', ...P([43.5, 34.2]), 20, '#5a0e10', 'center', clamp((rel - 2.2) / 0.6));
    label(ctx, 'MISR', ...P([30.0, 29.2]), 20, '#5a0e10', 'center', clamp((rel - 2.0) / 0.6));
    label(ctx, 'HISPANIYA', ...P([-4.0, 40.0]), 20, '#5a0e10', 'center', clamp((rel - 1.4) / 0.6));
    label(ctx, 'GALLIYA', ...P([2.5, 46.6]), 20, '#5a0e10', 'center', clamp((rel - 1.2) / 0.6));
    // raqamlar (ikkinchi satr)
    const L = TL.lines.find((l) => l.insert === 'map117' && l.t0 > ins.t0 + 0.5);
    if (L) {
      const s = clamp((t - L.t0) / 0.5);
      if (s > 0) {
        const n1 = Math.round(ease.out(clamp((t - L.t0) / 1.6)) * 5);
        const n2 = Math.round(ease.out(clamp((t - L.t0 - 0.6) / 1.6)) * 60);
        ctx.save(); ctx.globalAlpha = s;
        ctx.fillStyle = rgba('#2a160a', 0.88); rrect(ctx, MW - 454, 22, 430, 106, 12); ctx.fill();
        ctx.font = C.F.title(40, 900); ctx.fillStyle = '#f0d590'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(`≈ ${n1} mln km²`, MW - 432, 52);
        ctx.fillText(`${n2} mln+ aholi`, MW - 432, 100);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // ---------- 235–284: imperatorlar almashinuvi
  function emperors(ctx, ins, t) {
    const rel = t - ins.t0, dur = ins.t1 - ins.t0;
    const k = ease.out(clamp(rel / 0.6)) * (1 - ease.in(clamp((rel - dur) / 0.4)));
    if (k <= 0) return;
    const x = 140, y = 190, w = 940, h = 560;
    panel(ctx, k, x, y, w, h, '235 — 284');
    ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, '#2a1a12'], [1, '#1a100a']]); rrect(ctx, 0, 0, w, h, 6); ctx.fill();
    const N = 24, cols = 8, cs = 96;
    const step = Math.min(0.32, (dur - 2.4) / N);
    let shown = 0;
    for (let i = 0; i < N; i++) {
      const ti = 0.5 + i * step;
      const a = clamp((rel - ti) / 0.25);
      if (a <= 0) continue;
      shown = i + 1;
      const cx = 100 + (i % cols) * 106, cy = 95 + Math.floor(i / cols) * 120;
      const pop = ease.back(a);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop);
      ell(ctx, 0, 0, cs / 2, cs / 2); ctx.fillStyle = lg(ctx, -40, -40, 40, 40, [[0, '#f4dc8a'], [1, '#9a6a20']]); ctx.fill();
      ctx.strokeStyle = '#6a4a10'; ctx.lineWidth = 3; ctx.stroke();
      ell(ctx, 0, 0, cs / 2 - 8, cs / 2 - 8); ctx.strokeStyle = rgba('#6a4a10', 0.5); ctx.lineWidth = 2; ctx.stroke();
      // profil
      ctx.fillStyle = '#8a5a18';
      ctx.beginPath(); ctx.moveTo(-14, 30); ctx.lineTo(-16, 10); ctx.quadraticCurveTo(-22, -22, 2, -26); ctx.quadraticCurveTo(18, -24, 18, -8);
      ctx.lineTo(24, 0); ctx.lineTo(17, 4); ctx.quadraticCurveTo(18, 14, 10, 14); ctx.lineTo(8, 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6a8a2a'; for (let j = 0; j < 5; j++) { ell(ctx, -16 + j * 7, -24 + Math.abs(j - 2) * 2, 5, 3); ctx.fill(); }
      // ko'pchiligi zo'ravonlik bilan o'lgan: qizil chiziq
      const killed = hash(i * 7 + 3) < 0.72;
      const xk = clamp((rel - ti - 0.6) / 0.25);
      if (killed && xk > 0) {
        ctx.fillStyle = rgba('#000000', 0.45 * xk); ell(ctx, 0, 0, cs / 2, cs / 2); ctx.fill();
        ctx.strokeStyle = '#d02a2a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-30, -30); ctx.lineTo(-30 + 60 * xk, -30 + 60 * xk); ctx.stroke();
      }
      ctx.restore();
    }
    // hisoblagich
    const year = Math.round(lerp(235, 284, clamp((rel - 0.5) / (N * step))));
    ctx.font = C.F.title(46, 900); ctx.fillStyle = '#f0d590'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`${year}-YIL`, 40, h - 50);
    ctx.textAlign = 'right'; ctx.fillText(shown > 20 ? '20+ IMPERATOR' : `${shown} IMPERATOR`, w - 40, h - 50);
    ctx.restore();
  }

  // ---------- tanga: kumush -> mis
  function coin(ctx, ins, t) {
    const rel = t - ins.t0, dur = ins.t1 - ins.t0;
    const k = ease.out(clamp(rel / 0.6)) * (1 - ease.in(clamp((rel - dur) / 0.4)));
    if (k <= 0) return;
    const x = 160, y = 200, w = 900, h = 540;
    panel(ctx, k, x, y, w, h, 'KUMUSH TANGA');
    ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, '#1e1a1c'], [1, '#121012']]); rrect(ctx, 0, 0, w, h, 6); ctx.fill();
    const p = ease.io(clamp((rel - 0.8) / Math.max(2, dur - 2.5)));
    // aylanayotgan tanga
    const cx = 260, cy = 280, R = 150, sx = Math.cos(rel * 2.2);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.max(0.06, Math.abs(sx)), 1);
    const c1 = mix('#e8ecf2', '#b06a3a', p), c2 = mix('#8a909a', '#5a2a14', p);
    ell(ctx, 0, 0, R, R); ctx.fillStyle = lg(ctx, -R, -R, R, R, [[0, c1], [1, c2]]); ctx.fill();
    ctx.strokeStyle = c2; ctx.lineWidth = 8; ctx.stroke();
    ell(ctx, 0, 0, R - 18, R - 18); ctx.strokeStyle = rgba('#000000', 0.2); ctx.lineWidth = 3; ctx.stroke();
    if (sx > 0) {
      ctx.fillStyle = rgba('#000000', 0.28);
      ctx.beginPath(); ctx.moveTo(-40, 90); ctx.lineTo(-46, 30); ctx.quadraticCurveTo(-60, -66, 6, -76); ctx.quadraticCurveTo(52, -70, 52, -24); ctx.lineTo(70, 0); ctx.lineTo(50, 12); ctx.quadraticCurveTo(52, 42, 30, 42); ctx.lineTo(24, 90); ctx.closePath(); ctx.fill();
    } else {
      ctx.font = C.F.title(40, 900); ctx.fillStyle = rgba('#000000', 0.3); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('SC', 0, 0);
    }
    // yaltirash
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lg(ctx, -R, -R, R, R, [[0.3, 'rgba(255,255,255,0)'], [0.45, `rgba(255,255,255,${0.35 * (1 - p)})`], [0.6, 'rgba(255,255,255,0)']]); ell(ctx, 0, 0, R, R); ctx.fill();
    ctx.restore();
    // ustun-diagramma
    const bx = 520, by = 90, bw = 120, bh = 340;
    const silver = lerp(1, 0.045, p);
    ctx.fillStyle = '#2a2a30'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = lg(ctx, 0, by, 0, by + bh, [[0, '#f0f4fa'], [1, '#9aa0aa']]); ctx.fillRect(bx, by + bh * (1 - silver), bw, bh * silver);
    ctx.fillStyle = lg(ctx, 0, by, 0, by + bh, [[0, '#d0804a'], [1, '#7a3a18']]); ctx.fillRect(bx, by, bw, bh * (1 - silver));
    ctx.strokeStyle = '#f0d590'; ctx.lineWidth = 3; ctx.strokeRect(bx, by, bw, bh);
    ctx.font = C.F.ui(26, 900); ctx.fillStyle = '#e8ecf2'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('KUMUSH', bx + bw + 24, by + bh - 20);
    ctx.fillStyle = '#e09a6a'; ctx.fillText('MIS', bx + bw + 24, by + 24);
    const yr = Math.round(lerp(100, 270, p));
    ctx.font = C.F.title(52, 900); ctx.fillStyle = '#f0d590'; ctx.fillText(`${yr}-YIL`, bx + bw + 24, by + bh / 2 + 10);
    if (p > 0.97) { ctx.font = C.F.title(40, 900); ctx.fillStyle = '#ff8a6a'; ctx.globalAlpha *= clamp((p - 0.97) / 0.03); ctx.fillText('< 5% KUMUSH', bx + bw + 24, by + bh / 2 + 70); }
    ctx.restore();
  }

  // ---------- 395: bo'linish
  function split(ctx, ins, t) {
    const rel = t - ins.t0, dur = ins.t1 - ins.t0;
    const k = ease.out(clamp(rel / 0.6)) * (1 - ease.in(clamp((rel - dur) / 0.4)));
    if (k <= 0) return;
    const x = 110, y = 175;
    panel(ctx, k, x, y, MW, MH, 'BO‘LINISH · 395-YIL');
    const P = projector(0, 0, MW, MH);
    const crack = ease.io(clamp((rel - 0.8) / 1.4));
    const apart = ease.out(clamp((rel - 2.2) / 1.2)) * 22;
    const [sx] = P([19.2, 40]);
    // g'arb
    ctx.save(); ctx.beginPath(); ctx.rect(-50, -50, sx + 50, MH + 100); ctx.clip(); ctx.translate(-apart, 0);
    ctx.drawImage(baseMap('map395', EMP395), 0, 0);
    ctx.restore();
    // sharq (boshqa rang)
    ctx.save(); ctx.beginPath(); ctx.rect(sx, -50, MW, MH + 100); ctx.clip(); ctx.translate(apart, 0);
    ctx.drawImage(baseMap('map395', EMP395), 0, 0);
    ctx.save(); path(ctx, P, EMP395); ctx.clip();
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = mix('#ffffff', '#6a7ad0', crack); ctx.fillRect(0, 0, MW, MH);
    ctx.restore();
    ctx.fillStyle = '#7fa3a8'; for (const s of [MED, BLACK, RED]) { path(ctx, P, s); ctx.fill(); }
    ctx.fillStyle = mix('#e4d1a4', '#8a7ab0', crack * 0.6); path(ctx, P, ISL.crete); ctx.fill(); path(ctx, P, ISL.cyprus); ctx.fill();
    ctx.strokeStyle = rgba('#3a4a4a', 0.55); ctx.lineWidth = 1.6; for (const s of [MED, BLACK, RED]) { path(ctx, P, s); ctx.stroke(); }
    // dengizni qayta chizish (multiply dengizga ham tushmasin)
    ctx.restore();
    // yoriq chizig'i
    if (crack > 0) {
      ctx.save(); ctx.strokeStyle = '#1a0e08'; ctx.lineWidth = 5; ctx.setLineDash([]);
      ctx.beginPath();
      const n = SPLIT.length, upto = crack * (n - 1);
      for (let i = 0; i <= Math.ceil(upto) && i < n; i++) {
        let p = SPLIT[i];
        if (i > upto) { const a = SPLIT[i - 1], f = upto - (i - 1); p = [lerp(a[0], p[0], f), lerp(a[1], p[1], f)]; }
        const q = P(p); i ? ctx.lineTo(q[0] + (i % 2 ? 4 : -4), q[1]) : ctx.moveTo(q[0], q[1]);
      }
      ctx.stroke(); ctx.restore();
    }
    const la = clamp((rel - 2.4) / 0.6);
    label(ctx, 'G‘ARBIY RIM', ...P([-3.5, 41.6]).map((v, i) => v - (i ? 0 : apart)), 30, '#6a0e12', 'center', la);
    label(ctx, 'Honoriy', ...P([-3.5, 39.9]).map((v, i) => v - (i ? 0 : apart)), 22, '#3a1a0a', 'center', la);
    label(ctx, 'SHARQIY RIM', ...P([35.5, 38.4]).map((v, i) => v + (i ? 0 : apart)), 30, '#2a1a6a', 'center', la);
    label(ctx, 'Arkadiy', ...P([35.5, 36.8]).map((v, i) => v + (i ? 0 : apart)), 22, '#1a0e3a', 'center', la);
    ctx.save(); ctx.translate(-apart, 0); city(ctx, P, [12.5, 41.9], 'Rim', la, 0, 22); city(ctx, P, [9.2, 45.5], 'Mediolanum', la, 0, -24); ctx.restore();
    ctx.save(); ctx.translate(apart, 0); city(ctx, P, [28.97, 41.0], 'Konstantinopol', la, 0, -24, true); ctx.restore();
    ctx.restore();
  }

  // ---------- 376–410: ko'chishlar
  function migr(ctx, ins, t) {
    const rel = t - ins.t0, dur = ins.t1 - ins.t0;
    const k = ease.out(clamp(rel / 0.6)) * (1 - ease.in(clamp((rel - dur) / 0.4)));
    if (k <= 0) return;
    const x = 110, y = 175;
    panel(ctx, k, x, y, MW, MH, 'XALQLARNING KO‘CHISHI');
    const P = projector(0, 0, MW, MH);
    ctx.drawImage(baseMap('map395', EMP395), 0, 0);
    function arrow(pts, prog, color, w) {
      if (prog <= 0) return;
      const q = pts.map(P);
      // umumiy uzunlik bo'yicha qisman chizish
      let L = 0; const seg = []; for (let i = 1; i < q.length; i++) { const d = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); seg.push(d); L += d; }
      let rem = L * prog; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); let end = q[0], dir = [1, 0];
      for (let i = 1; i < q.length && rem > 0; i++) {
        const f = Math.min(1, rem / seg[i - 1]); end = [lerp(q[i - 1][0], q[i][0], f), lerp(q[i - 1][1], q[i][1], f)];
        dir = [(q[i][0] - q[i - 1][0]) / seg[i - 1], (q[i][1] - q[i - 1][1]) / seg[i - 1]];
        ctx.lineTo(end[0], end[1]); rem -= seg[i - 1];
      }
      ctx.stroke();
      const [ex, ey] = end, [dx, dy] = dir, s = w * 2.2;
      ctx.fillStyle = color; poly(ctx, [[ex + dx * s, ey + dy * s], [ex - dy * s * 0.8, ey + dx * s * 0.8], [ex + dy * s * 0.8, ey - dx * s * 0.8]]); ctx.fill();
    }
    const hun = ease.io(clamp((rel - 0.5) / 1.6));
    const goth = ease.io(clamp((rel - 1.6) / 1.4));
    const L2 = TL.lines.find((l) => l.insert === 'migr' && l.t0 > ins.t0 + 0.5);
    const visi = L2 ? ease.io(clamp((t - L2.t0) / 2.4)) : 0;
    arrow([[49, 47.5], [42, 47.8], [35, 47.2]], hun, '#5a1a1a', 10);
    label(ctx, 'HUNLAR', ...P([44, 49.2]), 26, '#3a0a0a', 'center', clamp(hun * 2));
    arrow([[32, 47.0], [29.5, 45.6], [27.5, 44.0], [25.5, 43.0]], goth, '#2a2a6a', 9);
    label(ctx, 'GOTLAR', ...P([33.5, 48.6]), 26, '#1a1a4a', 'center', clamp(goth * 2));
    if (goth > 0.6) label(ctx, '376', ...P([28.8, 43.0]), 24, '#1a1a4a', 'center', clamp((goth - 0.6) * 3));
    arrow([[25.0, 42.5], [21.5, 41.3], [19.0, 42.5], [15.5, 45.6], [12.5, 44.5], [12.6, 42.3]], visi, '#1a3a1a', 9);
    if (visi > 0.85) { city(ctx, P, [12.5, 41.9], 'RIM · 410', clamp((visi - 0.85) * 6), 0, 26, true); }
    label(ctx, 'ALARIX', ...P([19.5, 44.4]), 22, '#1a3a1a', 'center', clamp(visi * 2 - 0.5));
    ctx.restore();
  }

  const FN = { map117, emperors, coin, split, migr };
  function drawInserts(ctx, t) {
    for (const ins of TL.inserts) if (t >= ins.t0 - 0.1 && t <= ins.t1 + 0.6) FN[ins.id](ctx, ins, t);
  }
  function insertDim(t) {
    let d = 0;
    for (const ins of TL.inserts) d = Math.max(d, clamp((t - ins.t0) / 0.5) * (1 - clamp((t - ins.t1) / 0.5)));
    return d;
  }
  G.INS = { drawInserts, insertDim };
})(window);
