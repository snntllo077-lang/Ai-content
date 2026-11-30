// Kadr yig'uvchi: sahna + qahramonlar + portal + insertlar + subtitr + grading.
(function (G) {
  const { W, H, clamp, lerp, ease, hash, noise1, mix, rgba, lg, rg, rrect, glow, ell, layer, scratch, camApply } = C;
  const BAR = 92;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');

  function segAt(t) {
    const S = TL.segs;
    for (let i = 0; i < S.length; i++) if (t < S[i].t1) return i;
    return S.length - 1;
  }

  // Leo soati qo'lidagi nuqta (lokal koordinatada, 'watch' pozasida)
  const WATCH_LOCAL = [129, -302];

  function drawChars(c, seg, t, info, extra) {
    const isHome = seg.kind === 'home';
    const pos = isHome ? HOME.POS : info.pos;
    if (!pos) return null;
    const ks = CH.stateFor('kai', seg, t), ls = CH.stateFor('leo', seg, t);
    const sp = ks.speaker || ls.speaker;
    c.save();
    if (isHome) camApply(c, info.cam, 1); else camApply(c, info.cam, 0.15);
    let lookK, lookL;
    if (isHome) { lookK = 0.7; lookL = 0.7; }
    else { lookK = sp === 'leo' ? -0.9 : 0.5; lookL = sp === 'kai' ? 0.8 : 0.6; }
    const order = [['kai', pos.kai, ks, lookK], ['leo', pos.leo, ls, lookL]];
    let watch = null;
    for (const [who, p, st, look] of order) {
      CH.drawPerson(c, who, Object.assign({ t, look, watchGlow: who === 'leo' ? (extra.watchGlow || 0) : 0 }, p, st));
      if (who === 'leo') {
        const m = c.getTransform();
        const lx = p.x + WATCH_LOCAL[0] * p.s * p.face, ly = p.y + WATCH_LOCAL[1] * p.s;
        watch = [m.a * lx + m.c * ly + m.e, m.b * lx + m.d * ly + m.f];
      }
    }
    c.restore();
    return watch;
  }

  // Bitta sahnani chizish (portalsiz)
  function drawScene(c, seg, t, extra = {}) {
    c.save();
    let info;
    if (seg.kind === 'home') info = HOME.draw(c, seg, t, {});
    else info = LOCS[seg.loc](c, seg, t, {});
    const watch = drawChars(c, seg, t, info, extra);
    // grading
    if (info.grade) { c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = rgba(info.grade[0], 1); c.globalAlpha = info.grade[1] * 2.2; c.fillRect(0, 0, W, H); c.restore(); }
    if (seg.loc === 'home') { c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.35; c.fillStyle = rg(c, 300, 560, 0, 1400, [[0, '#ffb060'], [1, '#2a3a8a']]); c.fillRect(0, 0, W, H); c.restore(); }
    if (seg.loc === 'dawn') { c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.4; c.fillStyle = rg(c, 960, 300, 0, 1300, [[0, '#ffd090'], [1, '#8a5a7a']]); c.fillRect(0, 0, W, H); c.restore(); }
    if (info.warm) { c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.6; c.fillStyle = rg(c, 200, 900, 0, 1500, [[0, '#ff9a40'], [0.5, 'rgba(255,154,64,0.2)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, W, H); c.restore(); }
    if (info.flicker) { const f = info.flicker * (0.5 + 0.5 * noise1(t * 9, 3)); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#ff7a30', f); c.fillRect(0, 0, W, H); c.restore(); }
    c.restore();
    return { info, watch };
  }

  // ---------- portal
  function portal(c, idx, t) {
    const P = TL.segs[idx], A = TL.segs[idx - 1], B = TL.segs[idx + 1];
    const p = clamp((t - P.t0) / P.dur);
    const cA = scratch('A'), cB = scratch('B');
    const gctx = (cv) => { const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; return x; };
    let center = [W / 2, H / 2];
    if (p < 0.5) {
      const q = p / 0.5;
      const r = drawScene(gctx(cA), A, t, { watchGlow: ease.in(Math.min(1, q * 1.6)) });
      if (r.watch) center = r.watch;
      const z = 1 + 2.2 * ease.in(q), rot = 0.35 * ease.in(q);
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      warpDraw(c, cA, center, z, rot, q);
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#ffcf70', 0.85 * Math.pow(q, 2.2)); c.fillRect(0, 0, W, H); c.restore();
    } else {
      const q = (p - 0.5) / 0.5;
      drawScene(gctx(cB), B, t, {});
      const z = 1 + 1.6 * Math.pow(1 - ease.out(q), 1.5), rot = -0.3 * Math.pow(1 - ease.out(q), 2);
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      warpDraw(c, cB, center, z, rot, 1 - q);
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#ffcf70', 0.85 * Math.pow(1 - q, 2.2)); c.fillRect(0, 0, W, H); c.restore();
    }
    // halqalar va nur chiziqlari
    const inten = Math.sin(p * Math.PI);
    c.save(); c.globalCompositeOperation = 'lighter';
    const cx = p < 0.5 ? lerp(center[0], W / 2, ease.in(p / 0.5)) : W / 2, cy = p < 0.5 ? lerp(center[1], H / 2, ease.in(p / 0.5)) : H / 2;
    for (let i = 0; i < 7; i++) {
      const ph = ((p * 2.2 + i / 7) % 1);
      const r = ph * 1300;
      c.strokeStyle = rgba('#ffd27a', (1 - ph) * 0.5 * inten); c.lineWidth = 3 + (1 - ph) * 10;
      c.beginPath(); c.ellipse(cx, cy, r, r * 0.92, p * 2 + i, 0, Math.PI * 2); c.stroke();
    }
    for (let i = 0; i < 90; i++) {
      const a = hash(i) * Math.PI * 2, sp = 0.6 + hash(i + 3) * 0.8;
      const ph = ((p * 3 * sp + hash(i + 7)) % 1);
      const r0 = 60 + ph * 1200, r1 = r0 + 40 + ph * 260;
      c.strokeStyle = rgba(hash(i + 9) < 0.5 ? '#fff0c0' : '#ffb040', 0.55 * inten * (1 - ph * 0.5)); c.lineWidth = 2 + hash(i + 2) * 3;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke();
    }
    glow(c, cx, cy, 600 * inten + 1, rgba('#ffe0a0', 0.6 * inten));
    c.restore();
    // yil hisoblagichi
    const ya = clamp((p - 0.12) / 0.12) * (1 - clamp((p - 0.84) / 0.12));
    if (ya > 0) {
      const yk = ease.io(clamp((p - 0.22) / 0.56));
      const y = Math.round(lerp(P.yearA, P.yearB, yk));
      c.save(); c.globalAlpha = ya; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = C.F.title(220); c.letterSpacing = '6px';
      c.shadowColor = 'rgba(120,60,0,0.8)'; c.shadowBlur = 40;
      c.fillStyle = lg(c, 0, 420, 0, 640, [[0, '#fffbe8'], [1, '#ffcf60']]);
      c.fillText(String(y), W / 2, H / 2 - 10);
      c.shadowBlur = 0; c.font = C.F.ui(36, 900); c.letterSpacing = '12px'; c.fillStyle = '#fff3d0';
      c.fillText(P.yearB === 2026 ? 'HOZIRGI KUN' : 'MILODIY', W / 2, H / 2 + 120);
      c.restore(); c.letterSpacing = '0px';
    }
  }

  function warpDraw(c, src, center, z, rot, q) {
    const [cx, cy] = center;
    const draw = (zz, rr, a) => {
      c.save(); c.globalAlpha = a; c.translate(cx, cy); c.rotate(rr); c.scale(zz, zz); c.translate(-cx, -cy); c.drawImage(src, 0, 0); c.restore();
    };
    draw(z, rot, 1);
    // radial "blur" — kattalashtirilgan nusxalar
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 4; i++) draw(z * (1 + i * 0.06 * q), rot * (1 + i * 0.1), 0.16 * q);
    c.restore();
  }

  // ---------- subtitr
  function subtitles(c, t) {
    let L = null;
    for (const l of TL.lines) if (t >= l.t0 - 0.12 && t <= l.t1 + 0.2) L = l;
    if (!L) return;
    const a = clamp((t - L.t0 + 0.12) / 0.18) * (1 - clamp((t - L.t1) / 0.2));
    c.save(); c.globalAlpha = a;
    c.font = C.F.ui(44, 800);
    const lines = C.wrap(c, L.text, 1360);
    const lh = 56, y0 = H - BAR - 26 - (lines.length - 1) * lh;
    const wmax = Math.max(...lines.map((s) => c.measureText(s).width));
    c.fillStyle = 'rgba(8,6,10,0.62)'; rrect(c, W / 2 - wmax / 2 - 36, y0 - 46, wmax + 72, lines.length * lh + 34, 18); c.fill();
    // ism belgisi
    const name = L.who === 'kai' ? 'KAI' : 'LEO', col = L.who === 'kai' ? '#f2a23a' : '#4fc4bb';
    c.font = C.F.ui(26, 900); c.letterSpacing = '4px';
    const nw = c.measureText(name).width + 34;
    c.fillStyle = col; rrect(c, W / 2 - nw / 2, y0 - 66, nw, 38, 19); c.fill();
    c.fillStyle = '#140c08'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, W / 2 + 2, y0 - 46);
    c.letterSpacing = '0px';
    c.font = C.F.ui(44, 800); c.fillStyle = '#fbf4e6'; c.textBaseline = 'alphabetic';
    c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 6;
    lines.forEach((s, i) => c.fillText(s, W / 2, y0 + 8 + i * lh));
    c.restore();
  }

  // ---------- joy/yil sarlavhasi
  function placeTitle(c, seg, t) {
    const rel = t - seg.t0;
    const hold = (seg.pre || 2) + 3.0;
    const a = ease.out(clamp((rel - 0.3) / 0.6)) * (1 - clamp((rel - hold) / 0.6));
    if (a <= 0) return;
    const x = 110, y = BAR + 70;
    c.save(); c.globalAlpha = a;
    const lk = ease.io(clamp((rel - 0.3) / 0.8));
    c.fillStyle = '#d9a64a'; c.fillRect(x, y + 8, 520 * lk, 3);
    c.font = C.F.title(60, 900); c.letterSpacing = '6px'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const rk = ease.out(clamp((rel - 0.5) / 0.8));
    c.save(); c.beginPath(); c.rect(x - 10, y - 70, 1400 * rk, 80); c.clip();
    c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 14; c.fillStyle = '#fff3d8'; c.fillText(seg.place, x, y - 6); c.restore();
    c.font = C.F.ui(32, 900); c.letterSpacing = '10px'; c.fillStyle = '#f0c870';
    c.globalAlpha = a * ease.out(clamp((rel - 1.0) / 0.6));
    c.lineWidth = 6; c.strokeStyle = 'rgba(10,6,4,0.55)'; c.strokeText(seg.year, x, y + 56);
    c.fillText(seg.year, x, y + 56);
    c.restore(); c.letterSpacing = '0px';
  }

  // ---------- post: vin'yetka, don, letterbox
  function post(c, t, f) {
    c.drawImage(layer('vignette', W, H, (v) => {
      v.fillStyle = rg(v, W / 2, H / 2, H * 0.35, H * 1.05, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.62)']]); v.fillRect(0, 0, W, H);
    }), 0, 0);
    const gi = f % 8;
    const g = layer('grain' + gi, 640, 360, (v) => {
      const d = v.createImageData(640, 360); const r = C.rng(1000 + gi);
      for (let i = 0; i < d.data.length; i += 4) { const n = 128 + (r() - 0.5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; }
      v.putImageData(d, 0, 0);
    });
    c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.07; c.drawImage(g, 0, 0, W, H); c.restore();
    c.fillStyle = '#000'; c.fillRect(0, 0, W, BAR); c.fillRect(0, H - BAR, W, BAR);
  }

  function fadeBlack(t) {
    let a = 0;
    a = Math.max(a, 1 - clamp(t / 0.8));
    a = Math.max(a, clamp((t - (TL.total - 1.0)) / 1.0));
    const S = TL.segs;
    for (let i = 0; i < S.length - 1; i++) {
      const s = S[i], n = S[i + 1];
      if (s.kind === 'portal' || n.kind === 'portal') continue;
      const d = t - s.t1; // kesish atrofida qora orqali
      if (Math.abs(d) < 0.5) a = Math.max(a, 1 - Math.abs(d) / 0.5);
    }
    return a;
  }

  function renderFrame(f) {
    const t = f / TL.FPS;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const i = segAt(t), seg = TL.segs[i];
    if (seg.kind === 'portal') portal(ctx, i, t);
    else {
      drawScene(ctx, seg, t);
      if (seg.kind === 'loc') {
        const dim = INS.insertDim(t);
        if (dim > 0) { ctx.fillStyle = rgba('#000000', 0.5 * dim); ctx.fillRect(0, 0, W, H); }
        INS.drawInserts(ctx, t);
        placeTitle(ctx, seg, t);
      }
    }
    subtitles(ctx, t);
    post(ctx, t, f);
    const fb = fadeBlack(t);
    if (fb > 0) { ctx.fillStyle = rgba('#000000', fb); ctx.fillRect(0, 0, W, H); }
  }

  G.renderFrame = renderFrame;
  G.ready = document.fonts.ready.then(() => Promise.all([
    document.fonts.load(C.F.title(60, 900)), document.fonts.load(C.F.title(60, 700)),
    document.fonts.load(C.F.ui(40, 800)), document.fonts.load(C.F.ui(40, 900)), document.fonts.load(C.F.ui(40, 700)),
    document.fonts.load(C.F.ui(40, 800), 'o‘g‘’'),
  ])).then(() => { renderFrame(0); return { frames: TL.frames, fps: TL.FPS, total: TL.total }; });
})(window);
