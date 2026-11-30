// Tarixiy joylar: Rim 117, Dunay qarorgohi 238, Mediolanum 395, Rim 410, Ravenna 476, cold open, end.
(function (G) {
  const { W, H, clamp, lerp, ease, inv, hash, h2, noise1, fbm, mix, rgba, lg, rg, rrect, glow, poly, ell, layer, camApply } = C;
  const PAD = 300; // parallaks uchun kesh qatlamlari kengroq

  function cached(key, draw) { return layer(key, W + PAD * 2, H, (c) => { c.translate(PAD, 0); draw(c); }); }
  function drawLayer(ctx, cam, depth, key, draw) {
    ctx.save(); camApply(ctx, cam, depth); ctx.drawImage(cached(key, draw), -PAD, 0); ctx.restore();
  }
  function locCam(seg, t, amp = 70, z = 0.05) {
    const k = clamp((t - seg.t0) / seg.dur);
    return { x: lerp(-amp, amp, ease.sine(k)) + noise1(t * 0.3, 2) * 5, y: noise1(t * 0.25, 7) * 4, zoom: 1 + z * ease.sine(k) };
  }

  // ---------- umumiy bino elementlari
  function column(ctx, x, yb, h, w, col, sh, cap = '#e8dcc0') {
    ctx.fillStyle = lg(ctx, x - w / 2, 0, x + w / 2, 0, [[0, sh], [0.35, col], [0.7, mix(col, '#ffffff', 0.2)], [1, sh]]);
    ctx.fillRect(x - w / 2, yb - h, w, h);
    ctx.strokeStyle = rgba('#000000', 0.12); ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * w / 4, yb - h + 6); ctx.lineTo(x - w / 2 + i * w / 4, yb - 6); ctx.stroke(); }
    ctx.fillStyle = cap; ctx.fillRect(x - w * 0.75, yb - h - 14, w * 1.5, 16); ctx.fillRect(x - w * 0.7, yb - 10, w * 1.4, 12);
  }
  function temple(ctx, x, yb, w, h, n, stone, shade) {
    const ph = h * 0.22, colH = h - ph - 40;
    // zinapoya
    for (let i = 0; i < 5; i++) { ctx.fillStyle = mix(stone, shade, i * 0.08); ctx.fillRect(x - w / 2 - 30 + i * 6, yb - 8 * (i + 1), w + 60 - i * 12, 8); }
    const top = yb - 40 - colH;
    ctx.fillStyle = shade; ctx.fillRect(x - w / 2 + 20, top, w - 40, colH);
    for (let i = 0; i < n; i++) column(ctx, x - w / 2 + 24 + i * (w - 48) / (n - 1), yb - 40, colH, (w / n) * 0.42, stone, shade);
    ctx.fillStyle = stone; ctx.fillRect(x - w / 2 - 6, top - 34, w + 12, 34);
    ctx.fillStyle = shade; ctx.fillRect(x - w / 2 - 6, top - 12, w + 12, 6);
    poly(ctx, [[x - w / 2 - 14, top - 34], [x, top - 34 - ph], [x + w / 2 + 14, top - 34]]); ctx.fillStyle = stone; ctx.fill();
    poly(ctx, [[x - w / 2 + 20, top - 42], [x, top - 30 - ph], [x + w / 2 - 20, top - 42]]); ctx.fillStyle = mix(stone, shade, 0.45); ctx.fill();
  }

  // ===================================================== COLD OPEN
  function cold(ctx, seg, t) {
    const rel = t - seg.t0;
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#141a24'], [0.55, '#3a3438'], [0.8, '#8a5a3a'], [1, '#2a1e1a']]); ctx.fillRect(0, 0, W, H);
    glow(ctx, 1300, 700, 700, 'rgba(255,140,70,0.25)');
    // bulutlar
    for (let i = 0; i < 10; i++) {
      const x = ((hash(i) * 2600 + rel * (30 + hash(i + 9) * 40)) % 2600) - 340, y = 120 + hash(i + 3) * 380;
      ctx.fillStyle = rgba('#0c0f16', 0.5); ell(ctx, x, y, 260 + hash(i + 5) * 200, 50 + hash(i + 7) * 30); ctx.fill();
    }
    const shake = rel > 5.0 && rel < 5.9 ? (1 - (rel - 5.0) / 0.9) * 14 : 0;
    const zoom = 1.0 + rel * 0.012;
    ctx.save(); ctx.translate(W / 2 + noise1(rel * 40, 1) * shake, H / 2 + noise1(rel * 40, 2) * shake); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
    // xarobalar siluetlari
    ctx.fillStyle = '#120f12';
    const r = C.rng(41);
    for (let i = 0; i < 14; i++) {
      const x = r() * W, h = 60 + r() * 260, w = 30 + r() * 26;
      if (Math.abs(x - 1180) < 160) continue;
      ctx.fillRect(x, 860 - h, w, h); ctx.fillRect(x - 8, 860 - h - 12, w + 16, 12);
    }
    // arka
    ctx.fillRect(240, 560, 60, 300); ctx.fillRect(460, 560, 60, 300); ctx.beginPath(); ctx.moveTo(240, 600); ctx.arc(380, 600, 140, Math.PI, 0); ctx.lineTo(520, 560); ctx.lineTo(240, 560); ctx.fill();
    ctx.fillStyle = lg(ctx, 0, 820, 0, H, [[0, '#1a1416'], [1, '#0a0809']]); ctx.fillRect(0, 850, W, 240);
    // tuman
    for (let i = 0; i < 6; i++) { ctx.fillStyle = rgba('#a08a80', 0.07); ell(ctx, ((i * 420 + rel * 25) % 2400) - 200, 840 + Math.sin(i) * 20, 420, 60); ctx.fill(); }

    // ustun: 2.4 s da yoriladi, 3.6 s da qulay boshlaydi, 5.0 s da yerga uriladi
    const px = 1180, py = 860, ch = 560, cw = 86;
    const fall = ease.in(clamp((rel - 3.6) / 1.4));
    const ang = -fall * 1.48 + (rel > 5.0 ? Math.sin((rel - 5.0) * 18) * 0.02 * Math.max(0, 1 - (rel - 5.0) * 2) : 0);
    const prefall = rel > 2.4 && rel < 3.6 ? noise1(rel * 30, 5) * 0.006 : 0;
    ctx.save(); ctx.translate(px - cw / 2, py); ctx.rotate(ang + prefall);
    ctx.fillStyle = lg(ctx, 0, 0, cw, 0, [[0, '#5a4c44'], [0.4, '#b8a48a'], [0.75, '#d8c6a6'], [1, '#6a5a4e']]);
    ctx.fillRect(0, -ch, cw, ch);
    ctx.strokeStyle = rgba('#2a2018', 0.35); ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * cw / 6, -ch + 10); ctx.lineTo(i * cw / 6, -10); ctx.stroke(); }
    ctx.fillStyle = '#c8b494'; ctx.fillRect(-18, -ch - 30, cw + 36, 32); ctx.fillRect(-10, -ch - 52, cw + 20, 22); ctx.fillRect(-14, -18, cw + 28, 18);
    // yoriqlar
    const crack = clamp((rel - 2.4) / 1.2);
    if (crack > 0) {
      ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 3.5; ctx.beginPath();
      const pts = [[cw * 0.2, -ch * 0.55], [cw * 0.45, -ch * 0.5], [cw * 0.38, -ch * 0.42], [cw * 0.7, -ch * 0.36], [cw * 0.62, -ch * 0.28], [cw * 0.95, -ch * 0.22]];
      const n = Math.floor(crack * (pts.length - 1)) + 1;
      ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n && i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cw * 0.45, -ch * 0.5); ctx.lineTo(cw * 0.55 * Math.min(1, crack * 1.4), -ch * (0.5 + 0.12 * crack)); ctx.stroke();
    }
    ctx.restore();
    // chang
    if (rel > 4.95) {
      const d = rel - 4.95;
      for (let i = 0; i < 46; i++) {
        const a = hash(i) * Math.PI - Math.PI, sp = 120 + hash(i + 50) * 420;
        const x = px - 300 + hash(i + 3) * -340 + Math.cos(a) * sp * ease.out(Math.min(1, d / 2.5)), y = py - 20 + Math.sin(a) * sp * 0.35 * ease.out(Math.min(1, d / 2.5));
        const rr = 40 + hash(i + 7) * 90 + d * 40;
        ctx.fillStyle = rgba('#8a7a6a', Math.max(0, 0.22 - d * 0.05)); ell(ctx, x, y, rr, rr * 0.6); ctx.fill();
      }
    }
    ctx.restore();
    // sarlavha
    const tk = clamp((rel - 5.4) / 1.2);
    if (tk > 0) {
      const out = 1 - clamp((rel - 8.2) / 0.8);
      ctx.save(); ctx.globalAlpha = tk * out; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = C.F.title(96); ctx.letterSpacing = `${lerp(40, 10, ease.out(tk))}px`;
      ctx.fillStyle = rgba('#000000', 0.5); ctx.fillText('RIM IMPERIYASINING', W / 2 + 4, 420 + 4);
      ctx.fillStyle = lg(ctx, 0, 370, 0, 470, [[0, '#fff0c8'], [1, '#d9a64a']]); ctx.fillText('RIM IMPERIYASINING', W / 2, 420);
      ctx.font = C.F.title(150); ctx.fillStyle = rgba('#000000', 0.5); ctx.fillText('QULASHI', W / 2 + 5, 560 + 5);
      ctx.fillStyle = lg(ctx, 0, 480, 0, 640, [[0, '#ffe6a6'], [1, '#c0812e']]); ctx.fillText('QULASHI', W / 2, 560);
      const sk = clamp((rel - 6.4) / 0.8);
      ctx.globalAlpha = sk * out; ctx.letterSpacing = '8px'; ctx.font = C.F.ui(34, 800); ctx.fillStyle = '#e8dcc8';
      ctx.fillText('KAI VA LEO  ·  VAQT BO‘YLAB SAYOHAT', W / 2, 680);
      ctx.fillStyle = '#d9a64a'; ctx.fillRect(W / 2 - 200 * sk, 640, 400 * sk, 3);
      ctx.restore(); ctx.letterSpacing = '0px';
    }
    return { cam: { x: 0, y: 0, zoom: 1 } };
  }

  // ===================================================== RIM 117
  function rome117(ctx, seg, t, opt) {
    const cam = opt.cam || locCam(seg, t);
    const rel = t - seg.t0;
    ctx.fillStyle = lg(ctx, 0, 0, 0, 700, [[0, '#4f8fcf'], [0.6, '#a9cde6'], [1, '#ffe2b0']]); ctx.fillRect(0, 0, W, H);
    glow(ctx, 1560, 200, 520, 'rgba(255,236,190,0.6)');
    ell(ctx, 1560, 200, 56, 56); ctx.fillStyle = '#fff8e2'; ctx.fill();
    for (let i = 0; i < 7; i++) {
      const x = ((hash(i + 20) * 2600 + rel * (6 + hash(i) * 6)) % 2600) - 340, y = 80 + hash(i + 4) * 260;
      ctx.fillStyle = rgba('#ffffff', 0.75);
      for (let k = 0; k < 5; k++) { ell(ctx, x + k * 50 - 100, y + Math.sin(k * 1.7) * 12, 70 + (k % 2) * 30, 30 + (k % 3) * 8); ctx.fill(); }
    }
    // uzoq tepaliklar + Kolizey + akveduk
    drawLayer(ctx, cam, 0.2, 'r117_far', (c) => {
      c.fillStyle = '#9db68a';
      c.beginPath(); c.moveTo(-300, 640); c.bezierCurveTo(100, 520, 400, 560, 700, 590); c.bezierCurveTo(1000, 610, 1300, 520, 1700, 560); c.bezierCurveTo(2000, 590, 2200, 560, 2300, 600); c.lineTo(2300, 760); c.lineTo(-300, 760); c.fill();
      // Kolizey
      const cx = 380, cy = 610;
      c.fillStyle = '#d6c29a';
      c.beginPath(); c.moveTo(cx - 250, cy); c.lineTo(cx - 250, cy - 150); c.quadraticCurveTo(cx, cy - 190, cx + 250, cy - 150); c.lineTo(cx + 250, cy); c.fill();
      c.fillStyle = '#a8916a';
      for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) { const ax = cx - 236 + i * 30, ay = cy - 132 + row * 44 - Math.sin((i / 15) * Math.PI) * 18 * (1 - row * 0.3); rrect(c, ax, ay, 16, 30, [8, 8, 0, 0]); c.fill(); }
      c.fillStyle = '#c4ae86'; c.fillRect(cx - 250, cy - 158, 500, 10);
      // sarv daraxtlari
      const r = C.rng(8);
      for (let i = 0; i < 26; i++) { const x = r() * 2300 - 300, y = 600 + r() * 40, hh = 70 + r() * 70; c.fillStyle = mix('#3f6a3a', '#2a4a2a', r()); c.beginPath(); c.ellipse(x, y - hh / 2, 11 + r() * 5, hh / 2, 0, 0, Math.PI * 2); c.fill(); }
      // akveduk
      c.fillStyle = '#c9b089';
      c.fillRect(1250, 520, 900, 18);
      for (let i = 0; i < 18; i++) { c.fillRect(1250 + i * 52, 538, 14, 80); c.beginPath(); c.arc(1250 + i * 52 + 33, 540, 19, 0, Math.PI); c.fill(); }
    });
    // o'rta qatlam: ibodatxona, arka, bazilika
    drawLayer(ctx, cam, 0.5, 'r117_mid', (c) => {
      // bazilika arkadasi
      c.fillStyle = '#e8dcc2'; c.fillRect(-300, 470, 620, 300);
      c.fillStyle = '#b8a27c';
      for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) { rrect(c, -280 + i * 68, 500 + row * 130, 40, 100, [20, 20, 0, 0]); c.fill(); }
      c.fillStyle = '#cbb894'; c.fillRect(-300, 456, 620, 18);
      temple(c, 820, 780, 560, 420, 8, '#f1e7d0', '#b9a37e');
      // yaltiroq tom
      c.fillStyle = '#b5553a'; poly(c, [[540, 362], [820, 268], [1100, 362], [1100, 350], [820, 256], [540, 350]]); c.fill();
      // zafar arkasi
      const ax = 1460, ay = 780;
      c.fillStyle = '#eadcbc'; c.fillRect(ax - 150, ay - 300, 300, 300);
      c.fillStyle = '#c8b28a'; c.fillRect(ax - 160, ay - 320, 320, 30); c.fillRect(ax - 150, ay - 240, 300, 10);
      c.fillStyle = '#7a6a52'; c.beginPath(); c.moveTo(ax - 60, ay); c.lineTo(ax - 60, ay - 130); c.arc(ax, ay - 130, 60, Math.PI, 0); c.lineTo(ax + 60, ay); c.fill();
      for (const s of [-1, 1]) column(c, ax + s * 110, ay - 10, 210, 22, '#f1e7d0', '#b9a37e');
      c.fillStyle = '#8a6a3a'; c.font = C.F.title(26, 900); c.textAlign = 'center'; c.fillText('SENATVS POPVLVSQVE', ax, ay - 268);
      // haykal ustun ustida
      column(c, 1180, 780, 300, 34, '#efe3c8', '#b9a37e');
      CH.figure(c, 1180, 466, { h: 120, color: '#c9a84a', skin: '#c9a84a', toga: true, leg: '#b08f3a' });
    });
    // bayroqlar (shamolda)
    ctx.save(); camApply(ctx, cam, 0.5);
    for (const bx of [600, 1040]) {
      const sway = Math.sin(rel * 2 + bx) * 6;
      ctx.fillStyle = '#a3262a'; ctx.beginPath(); ctx.moveTo(bx - 40, 400); ctx.lineTo(bx + 40, 400); ctx.lineTo(bx + 40 + sway, 600); ctx.lineTo(bx + sway, 570); ctx.lineTo(bx - 40 + sway, 600); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e2b84a'; ctx.font = C.F.title(28, 900); ctx.textAlign = 'center'; ctx.fillText('SPQR', bx + sway * 0.5, 470);
      ctx.fillRect(bx - 46, 394, 92, 8);
    }
    ctx.restore();
    // yaqin qatlam: maydon, olomon, legion
    ctx.save(); camApply(ctx, cam, 1);
    ctx.fillStyle = lg(ctx, 0, 770, 0, H, [[0, '#d9c7a3'], [1, '#a88e68']]); ctx.fillRect(-400, 770, W + 800, H);
    ctx.strokeStyle = rgba('#7a6448', 0.35); ctx.lineWidth = 2;
    for (let y = 790; y < H + 40; y += 26 + (y - 770) * 0.12) { ctx.beginPath(); ctx.moveTo(-400, y); ctx.lineTo(W + 400, y); ctx.stroke(); }
    for (let i = -20; i <= 20; i++) { ctx.beginPath(); ctx.moveTo(960 + i * 80, 770); ctx.lineTo(960 + i * 200, H + 40); ctx.stroke(); }
    // olomon
    const togas = ['#f4eedf', '#e9dcc0', '#c96a3a', '#6a7fa8', '#d8b45a', '#8a5a7a', '#f4eedf'];
    for (let i = 0; i < 16; i++) {
      const dir = hash(i + 1) < 0.5 ? 1 : -1, sp = 30 + hash(i + 2) * 40, span = 2600;
      const x = ((hash(i + 3) * span + dir * rel * sp) % span + span) % span - 340;
      const y = 800 + hash(i + 4) * 70, sc = 0.5 + (y - 800) / 70 * 0.2;
      CH.figure(ctx, x, y, { h: 200 * sc * 1.15, color: togas[i % togas.length], skin: '#c98d66', hair: '#3a2a20', toga: true, stripe: i % 5 === 0 ? '#8a2030' : null, walk: rel * sp * 0.09 + i, face: dir });
    }
    // legion o'tadi
    for (let i = 0; i < 9; i++) {
      const x = -260 + rel * 85 - i * 95 + 200, y = 868;
      if (x < -300 || x > W + 300) continue;
      CH.figure(ctx, x, y, { h: 175, color: '#8a2a24', armor: '#9a9a9e', skin: '#c08860', helmet: '#b8b8be', crest: i === 0 ? '#c0302a' : '#c0302a', shield: i === 0 ? null : 'scutum', standard: i === 0, spear: false, walk: rel * 7.5 + (i % 2) * Math.PI, face: 1 });
    }
    ctx.restore();
    // kaptarlar
    for (let i = 0; i < 5; i++) {
      const x = ((rel * (90 + i * 12) + hash(i + 40) * 1800) % 2400) - 200, y = 160 + hash(i + 41) * 200 + Math.sin(rel * 2 + i) * 10;
      const fl = Math.sin(rel * 20 + i * 2) * 8;
      ctx.strokeStyle = '#3a3a48'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 12, y - fl); ctx.lineTo(x, y); ctx.lineTo(x + 12, y - fl); ctx.stroke();
    }
    // havo pardasi
    ctx.fillStyle = lg(ctx, 0, 400, 0, 800, [[0, 'rgba(255,230,190,0)'], [1, 'rgba(255,230,190,0.18)']]); ctx.fillRect(0, 400, W, 400);
    return { cam, pos: { kai: { x: 1270, y: 968, s: 0.82, face: -1 }, leo: { x: 1540, y: 968, s: 0.82, face: -1 } }, grade: ['#ffcf8a', 0.18] };
  }

  // ===================================================== DUNAY QARORGOHI 238
  function camp(ctx, seg, t, opt) {
    const cam = opt.cam || locCam(seg, t, 55, 0.06);
    const rel = t - seg.t0;
    ctx.fillStyle = lg(ctx, 0, 0, 0, 700, [[0, '#070c1c'], [0.7, '#1e2a4c'], [1, '#3a3a58']]); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 220; i++) {
      const x = hash(i * 3) * W, y = hash(i * 5) * 560, tw = 0.5 + 0.5 * Math.sin(rel * (1 + hash(i) * 3) + i);
      ctx.fillStyle = rgba('#dfe8ff', 0.25 + 0.6 * tw * hash(i + 9)); ctx.fillRect(x, y, 2, 2);
    }
    glow(ctx, 1500, 160, 260, 'rgba(180,200,255,0.35)');
    ell(ctx, 1500, 160, 44, 44); ctx.fillStyle = '#eef2ff'; ctx.fill();
    ell(ctx, 1512, 152, 40, 40); ctx.fillStyle = rgba('#c8d0e8', 0.25); ctx.fill();
    for (let i = 0; i < 5; i++) { const x = ((hash(i + 70) * 2600 + rel * 14) % 2600) - 340; ctx.fillStyle = rgba('#0a0e1c', 0.6); ell(ctx, x, 130 + hash(i + 71) * 220, 300, 26); ctx.fill(); }
    drawLayer(ctx, cam, 0.2, 'camp_far', (c) => {
      c.fillStyle = '#1a2440'; c.fillRect(-300, 560, 2600, 60);
      c.fillStyle = '#070a14';
      c.beginPath(); c.moveTo(-300, 570);
      const r = C.rng(3);
      for (let x = -300; x < 2300; x += 18) c.lineTo(x, 540 - r() * 50 - (x % 54 === 0 ? 20 : 0));
      c.lineTo(2300, 580); c.lineTo(-300, 580); c.fill();
      c.fillStyle = '#0b1020'; c.fillRect(-300, 610, 2600, 200);
    });
    // daryo yaltirashi
    ctx.save(); camApply(ctx, cam, 0.2);
    for (let i = 0; i < 26; i++) { const x = 1500 - 160 + hash(i) * 320 + Math.sin(rel * 2 + i) * 10; ctx.fillStyle = rgba('#cdd8ff', 0.25 + 0.2 * Math.sin(rel * 3 + i)); ctx.fillRect(x, 575 + hash(i + 3) * 30, 18 + hash(i + 5) * 30, 2); }
    ctx.restore();
    drawLayer(ctx, cam, 0.5, 'camp_mid', (c) => {
      c.fillStyle = '#161210';
      for (let x = -300; x < 2300; x += 26) { c.beginPath(); c.moveTo(x, 720); c.lineTo(x, 600 + (x % 52) * 0.2); c.lineTo(x + 11, 584); c.lineTo(x + 22, 600); c.lineTo(x + 22, 720); c.fill(); }
      c.fillStyle = '#120e0c'; c.fillRect(260, 430, 140, 290); c.beginPath(); c.moveTo(240, 440); c.lineTo(330, 380); c.lineTo(420, 440); c.fill();
      c.fillStyle = '#0c0a09'; c.fillRect(-300, 715, 2600, 200);
      for (let i = 0; i < 6; i++) { const x = 820 + i * 190; c.fillStyle = '#2a221a'; poly(c, [[x - 80, 760], [x, 650], [x + 80, 760]]); c.fill(); c.fillStyle = '#1a140f'; poly(c, [[x, 650], [x + 80, 760], [x + 110, 745], [x + 34, 645]]); c.fill(); }
    });
    // chodir ichidagi yorug'lik + minora mash'alasi
    ctx.save(); camApply(ctx, cam, 0.5);
    for (let i = 0; i < 6; i++) { const x = 820 + i * 190; ctx.fillStyle = rgba('#ff9a3a', 0.35 + 0.15 * noise1(rel * 4 + i, 5)); poly(ctx, [[x - 16, 760], [x, 712], [x + 16, 760]]); ctx.fill(); }
    flame(ctx, 330, 430, 0.8, rel, 1); glow(ctx, 330, 420, 180, 'rgba(255,140,50,0.4)');
    ctx.restore();
    // yaqin qatlam: yer, gulxan, qalqonda ko'tarish
    ctx.save(); camApply(ctx, cam, 1);
    ctx.fillStyle = lg(ctx, 0, 780, 0, H, [[0, '#1e1812'], [1, '#0e0a08']]); ctx.fillRect(-400, 780, W + 800, H);
    // askarlar halqasi
    const cx = 860, gy = 900;
    const lift = 70 + 40 * Math.abs(Math.sin(rel * 2.4));
    // qalqondagi sarkarda
    ctx.save(); ctx.translate(cx, gy - 150 - lift);
    CH.figure(ctx, 0, 0, { h: 190, color: '#7a1e1e', armor: '#b8a46a', skin: '#c08860', hair: '#2a1c14', cape: '#9a1a1a' });
    // ko'tarilgan qo'l
    ctx.strokeStyle = '#c08860'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, -140); ctx.lineTo(-44, -210 + Math.sin(rel * 2.4) * 6); ctx.stroke();
    ell(ctx, 0, 6, 70, 14); ctx.fillStyle = '#8a2a24'; ctx.fill(); ctx.strokeStyle = '#d8b04a'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 9; i++) {
      const x = cx - 340 + i * 85, y = gy + (i % 2) * 18, up = Math.sin(rel * 2.4 + i * 0.6);
      CH.figure(ctx, x, y, { h: 200, color: '#5a1a18', armor: '#6a6a70', skin: '#9a6a48', helmet: '#7a7a80', shield: i % 3 === 0 ? 'scutum' : null, face: x < cx ? 1 : -1 });
      // nayzalar yuqoriga-pastga
      const sx = x + (x < cx ? 24 : -24), top = y - 300 - Math.max(0, up) * 40;
      ctx.strokeStyle = '#3a2614'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, y - 120); ctx.lineTo(sx + (x < cx ? 10 : -10), top); ctx.stroke();
      ctx.fillStyle = '#b8bcc4'; poly(ctx, [[sx + (x < cx ? 10 : -10), top - 22], [sx + (x < cx ? 16 : -4), top + 4], [sx + (x < cx ? 4 : -16), top + 4]]); ctx.fill();
    }
    // gulxan
    const fx = 300, fy = 960;
    ctx.fillStyle = '#2a1a10'; for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(fx, fy); ctx.rotate(-0.6 + i * 0.3); ctx.fillRect(-60, -6, 120, 12); ctx.restore(); }
    flame(ctx, fx, fy - 4, 2.0, rel, 7);
    glow(ctx, fx, fy - 60, 520, 'rgba(255,130,40,0.42)');
    // uchqunlar
    for (let i = 0; i < 40; i++) {
      const life = 1.6 + hash(i) * 1.4, ph = ((rel + hash(i + 4) * life) % life) / life;
      const x = fx + (hash(i + 8) - 0.5) * 80 + Math.sin(ph * 6 + i) * 30 * ph, y = fy - 40 - ph * (260 + hash(i + 2) * 200);
      ctx.fillStyle = rgba('#ffb04a', (1 - ph) * 0.9); ctx.fillRect(x, y, 3, 3);
    }
    // qahramonlar ortidagi mash'ala
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(1462, 760, 10, 180);
    flame(ctx, 1467, 762, 0.55, rel, 21); glow(ctx, 1467, 740, 520, 'rgba(255,150,60,0.45)');
    ctx.restore();
    return { cam, pos: { kai: { x: 1330, y: 968, s: 0.82, face: -1 }, leo: { x: 1600, y: 968, s: 0.82, face: -1 } }, grade: ['#3a5aa8', 0.1], warm: [300, 900, 0.25] };
  }

  function flame(ctx, x, y, s, t, seed) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const layers = [['rgba(255,90,20,0.85)', 1], ['rgba(255,170,40,0.9)', 0.7], ['rgba(255,240,170,0.95)', 0.4]];
    for (const [col, k] of layers) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-26 * k, 0);
      for (let i = 0; i <= 8; i++) {
        const a = i / 8, xx = lerp(-26 * k, 26 * k, a);
        const yy = -Math.sin(a * Math.PI) * (70 * k) * (0.8 + 0.4 * noise1(t * 6 + i * 1.3, seed)) - (i === 4 ? 30 * k * (0.7 + 0.5 * noise1(t * 8, seed + 2)) : 0);
        ctx.lineTo(xx + noise1(t * 5 + i, seed + 1) * 6 * k, yy);
      }
      ctx.lineTo(26 * k, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // ===================================================== MEDIOLANUM 395
  function milan(ctx, seg, t, opt) {
    const cam = opt.cam || locCam(seg, t, 45, 0.06);
    const rel = t - seg.t0;
    ctx.fillStyle = '#0c0f14'; ctx.fillRect(0, 0, W, H);
    drawLayer(ctx, cam, 0.6, 'milan_back', (c) => {
      c.fillStyle = lg(c, 0, 0, 0, 800, [[0, '#121a1c'], [1, '#1e2a2a']]); c.fillRect(-300, 0, 2600, 800);
      for (const wx of [560, 960, 1360]) {
        c.fillStyle = '#0a1630'; c.beginPath(); c.moveTo(wx - 80, 560); c.lineTo(wx - 80, 230); c.arc(wx, 230, 80, Math.PI, 0); c.lineTo(wx + 80, 560); c.fill();
        c.fillStyle = lg(c, 0, 150, 0, 560, [[0, '#1a2c5a'], [1, '#2a3e6a']]); c.beginPath(); c.moveTo(wx - 70, 556); c.lineTo(wx - 70, 232); c.arc(wx, 232, 70, Math.PI, 0); c.lineTo(wx + 70, 556); c.fill();
        c.strokeStyle = '#a88a3a'; c.lineWidth = 6; c.beginPath(); c.moveTo(wx - 84, 562); c.lineTo(wx - 84, 230); c.arc(wx, 230, 84, Math.PI, 0); c.lineTo(wx + 84, 562); c.stroke();
        c.fillStyle = '#0a1020'; c.fillRect(wx - 4, 160, 8, 400); c.fillRect(wx - 70, 380, 140, 8);
      }
      c.fillStyle = '#a88a3a'; c.fillRect(-300, 640, 2600, 8); c.fillRect(-300, 110, 2600, 6);
      c.fillStyle = '#1a2424'; c.fillRect(-300, 648, 2600, 160);
    });
    ctx.save(); camApply(ctx, cam, 0.6);
    ell(ctx, 990, 250, 26, 26); ctx.fillStyle = '#e8eeff'; ctx.fill(); glow(ctx, 990, 250, 90, 'rgba(180,200,255,0.4)');
    ctx.restore();
    // ustunlar
    drawLayer(ctx, cam, 0.8, 'milan_cols', (c) => {
      for (const x of [300, 760, 1160, 1620]) {
        c.fillStyle = lg(c, x - 40, 0, x + 40, 0, [[0, '#3a1424'], [0.4, '#7a2a44'], [0.7, '#9a4060'], [1, '#3a1424']]); c.fillRect(x - 40, 40, 80, 740);
        c.fillStyle = '#b8963e'; c.fillRect(x - 58, 30, 116, 30); c.fillRect(x - 54, 760, 108, 26);
      }
    });
    // pol
    ctx.save(); camApply(ctx, cam, 1);
    ctx.fillStyle = '#1a1c22'; ctx.fillRect(-400, 780, W + 800, 400);
    for (let row = 0; row < 8; row++) {
      const y0 = 780 + Math.pow(row / 8, 1.6) * 330, y1 = 780 + Math.pow((row + 1) / 8, 1.6) * 330;
      for (let i = -14; i < 14; i++) {
        if ((i + row) % 2) continue;
        const sp0 = 60 + row * 14, sp1 = 60 + (row + 1) * 14;
        ctx.fillStyle = '#2c2e36'; poly(ctx, [[960 + i * sp0 * 2, y0], [960 + (i + 1) * sp0 * 2, y0], [960 + (i + 1) * sp1 * 2, y1], [960 + i * sp1 * 2, y1]]); ctx.fill();
      }
    }
    // derazadan tushgan nurlar
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const wx of [560, 960, 1360]) {
      ctx.fillStyle = lg(ctx, 0, 200, 0, 1000, [[0, 'rgba(120,150,230,0.16)'], [1, 'rgba(120,150,230,0)']]);
      poly(ctx, [[wx - 70, 230], [wx + 70, 230], [wx + 260, 1080], [wx + 20, 1080]]); ctx.fill();
      ctx.fillStyle = rgba('#8aa0e0', 0.08); ctx.fillRect(wx + 60, 820, 40, 260);
    }
    ctx.restore();
    // supa va taxt
    ctx.fillStyle = '#2a2430'; ctx.fillRect(760, 800, 400, 30); ctx.fillStyle = '#3a3240'; ctx.fillRect(790, 770, 340, 32);
    ctx.fillStyle = '#b8963e'; ctx.fillRect(880, 560, 160, 210); ctx.fillStyle = '#4a1450'; ctx.fillRect(894, 580, 132, 120); ctx.fillRect(880, 690, 160, 40);
    ctx.fillStyle = '#d8b65a'; ell(ctx, 960, 548, 30, 30); ctx.fill();
    // purpur plash
    ctx.fillStyle = '#5a1660'; ctx.beginPath(); ctx.moveTo(1030, 600); ctx.quadraticCurveTo(1090, 660, 1060, 790); ctx.lineTo(1010, 790); ctx.quadraticCurveTo(1030, 680, 1000, 610); ctx.fill();
    // dafna gulchambari
    ctx.strokeStyle = '#7a9a3a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(960, 690, 40, 14, 0, Math.PI * 0.1, Math.PI * 1.9); ctx.stroke();
    for (let i = 0; i < 10; i++) { const a = Math.PI * 0.15 + i * 0.17 * Math.PI; ctx.fillStyle = i % 2 ? '#9aba4a' : '#c9b04a'; ell(ctx, 960 + Math.cos(a) * 40, 690 + Math.sin(a) * 14, 8, 4); ctx.fill(); }
    // shamdonlar
    for (const sx of [780, 1140]) {
      ctx.fillStyle = '#8a6a2a'; ctx.fillRect(sx - 6, 560, 12, 220); ctx.fillRect(sx - 30, 770, 60, 10); ctx.fillRect(sx - 40, 556, 80, 8);
      for (const dx of [-30, 0, 30]) { ctx.fillStyle = '#efe6d0'; ctx.fillRect(sx + dx - 5, 520, 10, 36); flame(ctx, sx + dx, 520, 0.28, rel + dx * 0.1, 3 + dx); glow(ctx, sx + dx, 505, 70, 'rgba(255,190,100,0.5)'); }
      glow(ctx, sx, 520, 360, 'rgba(255,170,80,0.2)');
    }
    // saroy ahli (motam)
    for (const [x, c] of [[250, '#1a1a24'], [380, '#24202a'], [500, '#1c1c26']]) {
      CH.figure(ctx, x, 880, { h: 230, color: c, skin: '#a87a5a', hair: '#1a1412', toga: true, face: 1, cape: '#14121a' });
    }
    ctx.restore();
    return { cam, pos: { kai: { x: 1340, y: 968, s: 0.82, face: -1 }, leo: { x: 1610, y: 968, s: 0.82, face: -1 } }, grade: ['#3a4a8a', 0.2] };
  }

  // ===================================================== RIM 410
  function rome410(ctx, seg, t, opt) {
    const cam = opt.cam || locCam(seg, t, 60, 0.05);
    const rel = t - seg.t0;
    ctx.fillStyle = lg(ctx, 0, 0, 0, 700, [[0, '#07040a'], [0.5, '#3a1210'], [1, '#b8461c']]); ctx.fillRect(0, 0, W, H);
    // tutun ustunlari
    for (let c = 0; c < 5; c++) {
      const bx = 200 + c * 380 + hash(c) * 100;
      for (let i = 0; i < 26; i++) {
        const life = 9, ph = ((rel + i * life / 26 + hash(c * 31 + i) * 3) % life) / life;
        const x = bx + (hash(c * 17 + i) - 0.5) * 120 + Math.sin(ph * 3 + c + i) * 40 + ph * 200, y = 640 - ph * 720 + (hash(i + c) - 0.5) * 60, r = 60 + ph * 220 + hash(i * 5 + c) * 40;
        ctx.fillStyle = rg(ctx, x, y, 0, r, [[0, rgba('#2a1410', (1 - ph) * 0.62)], [1, 'rgba(20,10,10,0)']]); ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    drawLayer(ctx, cam, 0.25, 'r410_far', (c) => {
      c.fillStyle = '#1a0a08';
      const r = C.rng(14);
      let x = -300;
      while (x < 2300) {
        const w = 60 + r() * 120, h = 60 + r() * 140, k = r();
        if (k < 0.15) { c.beginPath(); c.arc(x + w / 2, 650 - h, w / 2, Math.PI, 0); c.fill(); c.fillRect(x, 650 - h, w, h); }
        else if (k < 0.3) { poly(c, [[x, 650 - h], [x + w / 2, 650 - h - 40], [x + w, 650 - h]]); c.fill(); c.fillRect(x, 650 - h, w, h); }
        else c.fillRect(x, 650 - h, w, h);
        x += w - 10;
      }
      c.fillRect(-300, 640, 2600, 200);
    });
    ctx.save(); camApply(ctx, cam, 0.25);
    for (let i = 0; i < 7; i++) { const x = 80 + i * 300 + hash(i + 3) * 120, y = 560 - hash(i + 5) * 60; flame(ctx, x, y, 0.9 + hash(i) * 0.6, rel, 10 + i); glow(ctx, x, y - 30, 220, 'rgba(255,120,40,0.35)'); }
    ctx.restore();
    // devor va darvoza
    drawLayer(ctx, cam, 0.55, 'r410_wall', (c) => {
      c.fillStyle = '#3a1c14'; c.fillRect(-300, 600, 2600, 230);
      c.fillStyle = '#2a120c'; for (let x = -300; x < 2300; x += 56) c.fillRect(x, 572, 32, 30);
      c.strokeStyle = rgba('#000000', 0.25); c.lineWidth = 2;
      for (let y = 620; y < 830; y += 22) { c.beginPath(); c.moveTo(-300, y); c.lineTo(2300, y); c.stroke(); }
      for (const tx of [-100, 380, 1300, 1800]) { c.fillStyle = '#331810'; c.fillRect(tx, 520, 150, 310); c.fillStyle = '#24100a'; for (let k = 0; k < 4; k++) c.fillRect(tx + k * 40, 500, 26, 24); }
      // darvoza
      const gx = 820;
      for (const s of [-1, 1]) { c.fillStyle = '#3e2016'; c.beginPath(); c.moveTo(gx + s * 150 - 75, 830); c.lineTo(gx + s * 150 - 75, 480); c.arc(gx + s * 150, 480, 75, Math.PI, 0); c.lineTo(gx + s * 150 + 75, 830); c.fill(); }
      c.fillStyle = '#331a12'; c.fillRect(gx - 90, 520, 180, 310);
    });
    ctx.save(); camApply(ctx, cam, 0.55);
    const gx = 820;
    ctx.fillStyle = lg(ctx, 0, 620, 0, 830, [[0, '#ff9a3a'], [1, '#ffcf7a']]);
    ctx.beginPath(); ctx.moveTo(gx - 70, 830); ctx.lineTo(gx - 70, 680); ctx.arc(gx, 680, 70, Math.PI, 0); ctx.lineTo(gx + 70, 830); ctx.fill();
    glow(ctx, gx, 760, 320, 'rgba(255,150,60,0.45)');
    // ochiq darvoza tabaqalari
    ctx.fillStyle = '#1a0c08'; poly(ctx, [[gx - 70, 830], [gx - 70, 690], [gx - 120, 700], [gx - 120, 850]]); ctx.fill(); poly(ctx, [[gx + 70, 830], [gx + 70, 690], [gx + 120, 700], [gx + 120, 850]]); ctx.fill();
    ctx.restore();
    // yaqin: yo'l va gotlar
    ctx.save(); camApply(ctx, cam, 1);
    ctx.fillStyle = lg(ctx, 0, 820, 0, H, [[0, '#2a140e'], [1, '#0e0806']]); ctx.fillRect(-400, 820, W + 800, H);
    ctx.fillStyle = rgba('#5a2a18', 0.6); poly(ctx, [[gx * 0.9 + 60, 830], [gx * 0.9 + 140, 830], [W + 400, H], [900, H]]); ctx.fill();
    const N = 34;
    for (let i = N - 1; i >= 0; i--) {
      const start = i * 0.95 - 4.0, k = clamp((rel - start) / 9.5);
      if (k <= 0 || k >= 1) continue;
      const x = lerp(2150, 830, k) + (i % 2) * 30, y = lerp(1000, 835, ease.sine(k)), sc = lerp(1.0, 0.38, k);
      const a = k > 0.9 ? 1 - (k - 0.9) / 0.1 : 1;
      ctx.save(); ctx.globalAlpha = a;
      CH.figure(ctx, x, y, { h: 230 * sc, color: '#2a1a14', skin: '#3a2418', hair: '#1a100a', shield: 'round', shieldColor: i % 3 ? '#4a2e1c' : '#5a3a20', spear: i % 2 === 0, walk: rel * 6 + i, face: -1, leg: '#1a100a' });
      if (i % 3 === 1) { flame(ctx, x - 30 * sc, y - 250 * sc, 0.35 * sc * 2, rel, i); glow(ctx, x - 30 * sc, y - 270 * sc, 140 * sc, 'rgba(255,140,50,0.45)'); }
      ctx.restore();
    }
    ctx.restore();
    // cho'g'lar
    for (let i = 0; i < 110; i++) {
      const life = 3 + hash(i) * 3, ph = ((rel + hash(i + 1) * life) % life) / life;
      const x = hash(i + 2) * W + Math.sin(ph * 8 + i) * 40 + ph * 120, y = H + 20 - ph * (H + 120);
      ctx.fillStyle = rgba(hash(i + 3) < 0.5 ? '#ffb04a' : '#ff6a2a', (1 - ph) * 0.85); ctx.fillRect(x, y, 3, 3);
    }
    return { cam, pos: { kai: { x: 1460, y: 968, s: 0.82, face: -1 }, leo: { x: 1720, y: 968, s: 0.82, face: -1 } }, grade: ['#ff6a2a', 0.2], flicker: 0.06 };
  }

  // ===================================================== RAVENNA 476
  function ravenna(ctx, seg, t, opt) {
    const cam = opt.cam || locCam(seg, t, 40, 0.08);
    const rel = t - seg.t0;
    const L = seg.lineList;
    const lightning = G.HOME.lightningAt(t);
    ctx.fillStyle = '#080a10'; ctx.fillRect(0, 0, W, H);
    drawLayer(ctx, cam, 0.6, 'rav_back', (c) => {
      c.fillStyle = lg(c, 0, 0, 0, 800, [[0, '#0e1620'], [1, '#18242e']]); c.fillRect(-300, 0, 2600, 800);
      // apsida mozaikasi
      const ax = 960, ay = 520, R = 360;
      c.save(); c.beginPath(); c.moveTo(ax - R, ay); c.arc(ax, ay, R, Math.PI, 0); c.lineTo(ax + R, 760); c.lineTo(ax - R, 760); c.closePath(); c.clip();
      const r = C.rng(19);
      for (let y = 120; y < 760; y += 14) for (let x = ax - R; x < ax + R; x += 14) { c.fillStyle = mix('#8a6a22', '#d8b04a', r() * 0.8); c.fillRect(x, y, 13, 13); }
      c.fillStyle = '#132a4a'; c.beginPath(); c.arc(ax, ay, R * 0.78, Math.PI, 0); c.lineTo(ax + R * 0.78, ay + 10); c.lineTo(ax - R * 0.78, ay + 10); c.fill();
      for (let i = 0; i < 60; i++) { const a = Math.PI + r() * Math.PI, d = r() * R * 0.74; c.fillStyle = '#e8c86a'; c.fillRect(ax + Math.cos(a) * d, ay + Math.sin(a) * d, 5, 5); }
      c.restore();
      c.strokeStyle = '#b8963e'; c.lineWidth = 10; c.beginPath(); c.arc(ax, ay, R, Math.PI, 0); c.stroke();
      for (const wx of [330, 1590]) { c.fillStyle = '#060a12'; c.beginPath(); c.moveTo(wx - 70, 620); c.lineTo(wx - 70, 300); c.arc(wx, 300, 70, Math.PI, 0); c.lineTo(wx + 70, 620); c.fill(); }
      c.fillStyle = '#121a22'; c.fillRect(-300, 760, 2600, 60);
    });
    ctx.save(); camApply(ctx, cam, 0.6);
    // mozaika yaltirashi
    for (let i = 0; i < 30; i++) { const x = 960 - 340 + hash(i) * 680, y = 180 + hash(i + 1) * 560; const a = Math.max(0, Math.sin(rel * 1.5 + i * 2.1)); ctx.fillStyle = rgba('#fff0b0', a * 0.35); ctx.fillRect(x, y, 13, 13); }
    // derazalarda yomg'ir
    for (const wx of [330, 1590]) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(wx - 62, 612); ctx.lineTo(wx - 62, 300); ctx.arc(wx, 300, 62, Math.PI, 0); ctx.lineTo(wx + 62, 612); ctx.clip();
      ctx.fillStyle = mix('#1a2440', '#c8d4ff', lightning * 0.8); ctx.fillRect(wx - 70, 220, 140, 400);
      ctx.strokeStyle = rgba('#8a9ac8', 0.4); ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i < 40; i++) { const sx = wx - 70 + hash(i + wx) * 150, y0 = ((rel * 1400 + hash(i * 3 + wx) * 900) % 460) + 200; ctx.moveTo(sx, y0); ctx.lineTo(sx - 5, y0 + 28); }
      ctx.stroke(); ctx.restore();
    }
    ctx.restore();
    // pol, taxt, yostiq, sham
    ctx.save(); camApply(ctx, cam, 1);
    ctx.fillStyle = lg(ctx, 0, 800, 0, H, [[0, '#1a1e26'], [1, '#0a0c10']]); ctx.fillRect(-400, 800, W + 800, H);
    ctx.fillStyle = '#242a34'; ctx.fillRect(780, 800, 360, 26); ctx.fillStyle = '#2c3440'; ctx.fillRect(810, 776, 300, 26);
    ctx.fillStyle = '#9a7a32'; ctx.fillRect(895, 600, 130, 176); ctx.fillStyle = '#3a1046'; ctx.fillRect(907, 620, 106, 100); ctx.fillRect(895, 710, 130, 36);
    // yostiqli ustuncha
    ctx.fillStyle = '#3a3a44'; ctx.fillRect(1180, 700, 60, 120); ctx.fillRect(1166, 690, 88, 14);
    ctx.fillStyle = '#4a1050'; ell(ctx, 1210, 684, 52, 14); ctx.fill();
    // shamlar: oxirgi satrda o'chadi
    const last = L[L.length - 1];
    for (const [i, sx] of [[0, 840], [1, 1080]]) {
      const off = last ? clamp((t - last.t0 - 0.4 - i * 0.6) / 0.25) : 0;
      ctx.fillStyle = '#8a6a2a'; ctx.fillRect(sx - 5, 640, 10, 160); ctx.fillStyle = '#efe6d0'; ctx.fillRect(sx - 6, 606, 12, 36);
      if (off < 1) { ctx.save(); ctx.globalAlpha = 1 - off; flame(ctx, sx, 606, 0.3, rel, 40 + i); glow(ctx, sx, 590, 300, 'rgba(255,170,80,0.35)'); ctx.restore(); }
      if (off > 0) { const d = t - last.t0 - 0.4 - i * 0.6; for (let k = 0; k < 8; k++) { const p = clamp(d / 3 - k * 0.04); if (p <= 0 || p >= 1) continue; ctx.fillStyle = rgba('#a0a0aa', (1 - p) * 0.25); ell(ctx, sx + Math.sin(p * 6 + k) * 14 * p, 600 - p * 200 - k * 10, 6 + p * 18, 6 + p * 18); ctx.fill(); } }
    }
    // voqea: Odoakr keladi, Romul diademani yostiqqa qo'yadi va ketadi
    const L1 = L[1] ? L[1].t0 : seg.t0 + 999;
    const odoX = lerp(470, 700, ease.io(clamp((t - L1 + 0.5) / 2.5)));
    CH.figure(ctx, odoX, 880, { h: 300, color: '#3a2a22', armor: '#5a5a62', skin: '#b07a52', hair: '#2a1a10', cape: '#5a1414', helmet: '#6a6a72', face: 1, spear: true });
    const walk1 = clamp((t - L1 - 0.6) / 1.6), place = clamp((t - L1 - 2.4) / 1.0), leave = clamp((t - L1 - 3.8) / 3.5);
    const boyX = leave > 0 ? lerp(1120, 1760, ease.in(leave)) : lerp(960, 1120, ease.io(walk1));
    const boyA = 1 - clamp((leave - 0.55) / 0.45);
    const moving = (walk1 > 0 && walk1 < 1) || leave > 0;
    if (boyA > 0) {
      ctx.save(); ctx.globalAlpha = boyA;
      CH.figure(ctx, boyX, 790, { h: 175, color: '#5a1a66', skin: '#d8a07a', hair: '#5a3a20', cape: '#6a2070', toga: true, stripe: '#d8b04a', face: leave > 0 ? 1 : (walk1 > 0 ? 1 : -1), walk: moving ? (t - L1) * 6 : null });
      ctx.restore();
    }
    // diadema
    const headPos = [boyX, 790 - 175 * 1.025], cushion = [1210, 672];
    let dx = headPos[0], dy = headPos[1];
    if (place > 0) { dx = lerp(headPos[0] + 20, cushion[0], ease.io(place)); dy = lerp(headPos[1], cushion[1], ease.io(place)) - Math.sin(place * Math.PI) * 40; }
    if (place >= 1 || leave > 0) { dx = cushion[0]; dy = cushion[1]; }
    ctx.fillStyle = '#e7c35a'; ctx.strokeStyle = '#7a5a12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(dx, dy, 22, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ell(ctx, dx + i * 8, dy - 6, 3.5, 3.5); ctx.fillStyle = i % 2 ? '#c03040' : '#3a8ac0'; ctx.fill(); }
    if (place >= 1) glow(ctx, dx, dy, 60, 'rgba(255,220,120,0.4)');
    ctx.restore();
    if (lightning > 0) { ctx.fillStyle = rgba('#b8c8ff', 0.15 * lightning); ctx.fillRect(0, 0, W, H); }
    return { cam, pos: { kai: { x: 1470, y: 968, s: 0.82, face: -1 }, leo: { x: 1730, y: 968, s: 0.82, face: -1 } }, grade: ['#4a6a9a', 0.22] };
  }

  // ===================================================== END
  function end(ctx, seg, t) {
    const rel = t - seg.t0;
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#0e0a10'], [1, '#1a1210']]); ctx.fillRect(0, 0, W, H);
    glow(ctx, W / 2, H / 2, 700, 'rgba(255,170,80,0.12)');
    const a = ease.out(clamp(rel / 1.0)), out = 1 - clamp((rel - 5.2) / 0.8);
    ctx.save(); ctx.globalAlpha = a * out; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.letterSpacing = '14px'; ctx.font = C.F.ui(34, 800); ctx.fillStyle = '#c9b89a'; ctx.fillText('KEYINGI QISMDA', W / 2, 400);
    ctx.letterSpacing = '6px'; ctx.font = C.F.title(110); ctx.fillStyle = lg(ctx, 0, 450, 0, 570, [[0, '#ffe6a6'], [1, '#c0812e']]); ctx.fillText('KONSTANTINOPOL', W / 2, 515);
    const k2 = ease.out(clamp((rel - 0.8) / 1.0));
    ctx.globalAlpha = k2 * out; ctx.font = C.F.title(80, 700); ctx.fillStyle = '#e8dcc8'; ctx.fillText('1453', W / 2, 640);
    ctx.fillStyle = '#d9a64a'; ctx.fillRect(W / 2 - 180 * k2, 584, 360 * k2, 3);
    ctx.restore(); ctx.letterSpacing = '0px';
    return { cam: { x: 0, y: 0, zoom: 1 } };
  }

  G.LOCS = { cold, rome117, camp, milan, rome410, ravenna, end, flame };
})(window);
