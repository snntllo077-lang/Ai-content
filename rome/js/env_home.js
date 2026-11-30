// Kai uyi: kechasi (yomg'ir, chiroq) va tong (final).
(function (G) {
  const { W, H, clamp, lerp, ease, h2, hash, noise1, mix, rgba, lg, rg, rrect, glow, poly, ell, layer } = C;

  function base(ctx, dawn) {
    // devor
    ctx.fillStyle = lg(ctx, 0, 0, 0, 800, dawn ? [[0, '#5b4a56'], [1, '#7a6066']] : [[0, '#1f1a2c'], [1, '#33263a']]);
    ctx.fillRect(0, 0, W, 820);
    // gulqog'oz chiziqlari
    for (let x = 0; x < W; x += 64) { ctx.fillStyle = rgba('#ffffff', dawn ? 0.035 : 0.025); ctx.fillRect(x, 0, 26, 800); }

    for (let x = 32; x < W; x += 64) for (let y = 40; y < 780; y += 90) { ctx.fillStyle = rgba('#ffffff', dawn ? 0.05 : 0.035); ell(ctx, x + 13, y + ((x / 64) % 2) * 45, 5, 8); ctx.fill(); }
    // plintus
    ctx.fillStyle = dawn ? '#3a2a26' : '#191219'; ctx.fillRect(0, 780, W, 40);
    // pol
    ctx.fillStyle = lg(ctx, 0, 820, 0, H, dawn ? [[0, '#6e4a32'], [1, '#4a2f20']] : [[0, '#3a2620'], [1, '#22160f']]);
    ctx.fillRect(0, 820, W, H - 820);
    ctx.strokeStyle = rgba('#000000', 0.25); ctx.lineWidth = 2;
    for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(960 + i * 90, 820); ctx.lineTo(960 + i * 260, H); ctx.stroke(); }
    for (let y = 850; y < H; y += 40 + (y - 820) * 0.25) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // gilam
    ell(ctx, 980, 950, 640, 95); ctx.fillStyle = dawn ? '#8c3b3b' : '#4f1f2a'; ctx.fill();
    ell(ctx, 980, 950, 600, 80); ctx.strokeStyle = dawn ? '#d4a656' : '#8a6a36'; ctx.lineWidth = 6; ctx.stroke();
    ell(ctx, 980, 950, 520, 62); ctx.strokeStyle = rgba('#d4a656', 0.5); ctx.lineWidth = 3; ctx.stroke();

    // deraza romi
    const wx = 760, wy = 140, ww = 400, wh = 480;
    ctx.fillStyle = dawn ? '#4a3228' : '#1a120f'; ctx.fillRect(wx - 26, wy - 26, ww + 52, wh + 52);
    ctx.clearRect(wx, wy, ww, wh);
    ctx.fillStyle = dawn ? '#6b4a3a' : '#2a1c16'; ctx.fillRect(wx - 40, wy + wh + 10, ww + 80, 26);
    // pardalar
    for (const side of [-1, 1]) {
      const cx = side < 0 ? wx - 70 : wx + ww + 70;
      ctx.fillStyle = lg(ctx, cx - 70, 0, cx + 70, 0, dawn ? [[0, '#7a2833'], [0.5, '#b0414c'], [1, '#6a2029']] : [[0, '#3a1018'], [0.5, '#5e1a26'], [1, '#2e0b12']]);
      ctx.beginPath(); ctx.moveTo(cx - 70, 90); ctx.lineTo(cx + 70, 90);
      ctx.quadraticCurveTo(cx + 40 - side * 10, 420, cx + 56, 790); ctx.lineTo(cx - 56, 790); ctx.quadraticCurveTo(cx - 40 - side * 10, 420, cx - 70, 90); ctx.fill();
      ctx.strokeStyle = rgba('#000000', 0.25); ctx.lineWidth = 3;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 22, 100); ctx.quadraticCurveTo(cx + k * 18, 450, cx + k * 26, 785); ctx.stroke(); }
    }
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(560, 78, 800, 14);

    // kitob javoni
    const bx = 1440, by = 210, bw = 360, bh = 590;
    ctx.fillStyle = dawn ? '#5a3a24' : '#2a1a12'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = dawn ? '#3e2616' : '#170e09'; ctx.fillRect(bx + 16, by + 16, bw - 32, bh - 32);
    const r = C.rng(77);
    const bookCols = ['#8c2f39', '#2f6b7d', '#c9963a', '#3f5e3a', '#6a4a8a', '#a8552c', '#d9c9a3', '#284a6e'];
    for (let sh = 0; sh < 5; sh++) {
      const sy = by + 24 + sh * 112; let x = bx + 22;
      ctx.fillStyle = dawn ? '#6a4630' : '#2f1d12'; ctx.fillRect(bx + 10, sy + 96, bw - 20, 12);
      while (x < bx + bw - 40) {
        const w = 14 + r() * 20, hh = 62 + r() * 30;
        if (r() < 0.08) { x += 24; continue; }
        const col = bookCols[Math.floor(r() * bookCols.length)];
        ctx.fillStyle = dawn ? col : mix(col, '#000000', 0.45); ctx.fillRect(x, sy + 96 - hh, w, hh);
        ctx.fillStyle = rgba('#ffffff', 0.15); ctx.fillRect(x + 3, sy + 96 - hh + 10, w - 6, 3);
        x += w + 2;
      }
    }
    // stol
    ctx.fillStyle = dawn ? '#6a4024' : '#2e1b10'; ctx.fillRect(120, 640, 520, 26);
    ctx.fillStyle = dawn ? '#4e2e18' : '#1e110a'; ctx.fillRect(140, 666, 22, 140); ctx.fillRect(598, 666, 22, 140); ctx.fillRect(140, 690, 480, 70);
    ctx.fillStyle = rgba('#000000', 0.2); ctx.fillRect(360, 700, 6, 50);
    // globus
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(500, 620, 60, 20);
    ell(ctx, 530, 560, 52, 52); ctx.fillStyle = dawn ? '#4f86a0' : '#22405a'; ctx.fill();
    ctx.fillStyle = dawn ? '#c9a45c' : '#6a5630'; ell(ctx, 515, 545, 22, 16); ctx.fill(); ell(ctx, 548, 580, 14, 18); ctx.fill();
    ctx.strokeStyle = '#a8823a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(530, 560, 62, -2.2, 0.9); ctx.stroke();
    // kitoblar stolda
    ctx.fillStyle = dawn ? '#2f6b7d' : '#173640'; ctx.fillRect(420, 612, 70, 28); ctx.fillStyle = dawn ? '#c9963a' : '#5e4720'; ctx.fillRect(426, 594, 60, 18);
    // rasm ramkasi: Kolizey
    ctx.fillStyle = '#8a6a36'; ctx.fillRect(1218, 250, 180, 130);
    ctx.fillStyle = dawn ? '#e8c89a' : '#6a5a48'; ctx.fillRect(1230, 262, 156, 106);
    ctx.fillStyle = dawn ? '#b98a5a' : '#4a3a2e';
    ctx.beginPath(); ctx.moveTo(1244, 356); ctx.lineTo(1244, 300); ctx.quadraticCurveTo(1308, 276, 1372, 300); ctx.lineTo(1372, 356); ctx.fill();
    ctx.fillStyle = dawn ? '#e8c89a' : '#6a5a48';
    for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) { rrect(ctx, 1250 + i * 15, 306 + row * 16, 8, 11, [4, 4, 0, 0]); ctx.fill(); }
    // devor soati korpusi
    ctx.fillStyle = dawn ? '#5a3420' : '#2a160c'; rrect(ctx, 420, 190, 110, 300, 14); ctx.fill();
    ctx.fillStyle = dawn ? '#3a2014' : '#160b06'; rrect(ctx, 436, 330, 78, 140, 8); ctx.fill();
  }

  // Leo va Kai joylashuvi
  const POS = { kai: { x: 780, y: 930, s: 1.12, face: 1 }, leo: { x: 1200, y: 940, s: 1.12, face: -1 } };

  function camFor(seg, t) {
    const rel = t - seg.t0;
    const L = seg.lineList || [];
    // har bir satr boshida kamera gapiruvchiga ozgina suriladi
    let x = 0, zoom = 1.07 + 0.015 * Math.sin(rel * 0.25);
    let prev = 0;
    for (const l of L) {
      const target = l.who === 'kai' ? -70 : 70;
      const k = ease.io(clamp((t - l.t0 + 0.4) / 1.2));
      x = lerp(prev, target, k);
      if (t < l.t0 - 0.4) break;
      prev = x;
    }
    x += noise1(t * 0.35, 4) * 6;
    return { x, y: noise1(t * 0.3, 9) * 4 + 30, zoom: zoom + Math.min(rel, 12) * 0.002 };
  }

  function draw(ctx, seg, t, opt) {
    const dawn = seg.loc === 'dawn';
    const cam = opt.cam || camFor(seg, t);
    const lightning = dawn ? 0 : lightningAt(t);
    ctx.save();
    C.camApply(ctx, cam, 1);
    // deraza tashqarisi
    const wx = 760, wy = 140, ww = 400, wh = 480;
    ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
    if (dawn) {
      ctx.fillStyle = lg(ctx, 0, wy, 0, wy + wh, [[0, '#7fa6c9'], [0.55, '#f2b48a'], [1, '#ffd9a0']]); ctx.fillRect(wx, wy, ww, wh);
      glow(ctx, wx + 280, wy + 380, 260, 'rgba(255,220,150,0.9)');
      ell(ctx, wx + 280, wy + 380, 34, 34); ctx.fillStyle = '#fff1c8'; ctx.fill();
      ctx.fillStyle = '#4a3a4a';
    } else {
      ctx.fillStyle = lg(ctx, 0, wy, 0, wy + wh, [[0, '#0b1124'], [1, '#1d2440']]); ctx.fillRect(wx, wy, ww, wh);
      if (lightning > 0) { ctx.fillStyle = rgba('#c8d8ff', 0.7 * lightning); ctx.fillRect(wx, wy, ww, wh); }
      ctx.fillStyle = '#070912';
    }
    // shahar siluetlari
    const r = C.rng(5);
    let x = wx - 10;
    const lights = [];
    while (x < wx + ww) {
      const bw = 30 + r() * 50, bh = 80 + r() * 170;
      ctx.fillRect(x, wy + wh - bh, bw, bh);
      for (let yy = wy + wh - bh + 12; yy < wy + wh - 8; yy += 18) for (let xx = x + 6; xx < x + bw - 8; xx += 14) if (r() < 0.3) lights.push([xx, yy]);
      x += bw + 4;
    }
    if (!dawn) for (const [lx, ly] of lights) { ctx.fillStyle = rgba('#ffd27a', 0.55 + 0.3 * noise1(t * 0.5 + lx, 3)); ctx.fillRect(lx, ly, 6, 8); }
    // yomg'ir
    if (!dawn) {
      ctx.strokeStyle = rgba('#9fb4e0', 0.35); ctx.lineWidth = 1.6; ctx.beginPath();
      for (let i = 0; i < 140; i++) {
        const sx = wx + hash(i * 3) * (ww + 60) - 30, sp = 1300 + hash(i * 7) * 600;
        const y0 = ((t * sp + hash(i * 11) * 2000) % (wh + 80)) + wy - 40;
        ctx.moveTo(sx, y0); ctx.lineTo(sx - 6, y0 + 34);
      }
      ctx.stroke();
      // oynadagi tomchilar
      for (let i = 0; i < 46; i++) {
        const dx = wx + hash(i * 13 + 1) * ww, life = 3 + hash(i * 17) * 4;
        const ph = ((t + hash(i * 19) * life) % life) / life;
        const dy = wy + hash(i * 23) * wh * 0.6 + (ph > 0.6 ? ease.in((ph - 0.6) / 0.4) * 260 : 0);
        ell(ctx, dx, dy, 3.5, 4.5); ctx.fillStyle = rgba('#cfe0ff', 0.35); ctx.fill();
        ell(ctx, dx - 1, dy - 1.5, 1.2, 1.2); ctx.fillStyle = rgba('#ffffff', 0.5); ctx.fill();
      }
    }
    ctx.restore();
    // statik qatlam
    ctx.drawImage(layer(dawn ? 'home_dawn' : 'home_night', W, H, (c) => base(c, dawn)), 0, 0);
    // deraza panjarasi
    ctx.fillStyle = dawn ? '#4a3228' : '#1a120f'; ctx.fillRect(wx + ww / 2 - 8, wy, 16, wh); ctx.fillRect(wx, wy + wh * 0.45 - 8, ww, 16);

    // devor soati: mayatnik 1 Hz
    const ang = Math.sin(t * Math.PI) * 0.32;
    ctx.save(); ctx.beginPath(); rrect(ctx, 436, 330, 78, 140, 8); ctx.clip();
    ctx.translate(475, 335); ctx.rotate(ang);
    ctx.strokeStyle = '#b8913e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 100); ctx.stroke();
    ell(ctx, 0, 108, 15, 15); ctx.fillStyle = '#d9b154'; ctx.fill();
    ctx.restore();
    ell(ctx, 475, 262, 50, 50); ctx.fillStyle = dawn ? '#f6ead0' : '#cbbd9e'; ctx.fill(); ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(475 + Math.sin(a) * 40, 262 - Math.cos(a) * 40); ctx.lineTo(475 + Math.sin(a) * 46, 262 - Math.cos(a) * 46); ctx.stroke(); }
    const hh = dawn ? 6.6 : 9.2 + t / 3600, mm = (t / 60 + (dawn ? 0.5 : 0.2)) % 1;
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(475, 262); ctx.lineTo(475 + Math.sin(hh / 12 * Math.PI * 2) * 24, 262 - Math.cos(hh / 12 * Math.PI * 2) * 24); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(475, 262); ctx.lineTo(475 + Math.sin(mm * Math.PI * 2) * 36, 262 - Math.cos(mm * Math.PI * 2) * 36); ctx.stroke();

    // stol chirog'i
    const lampOn = !dawn;
    ctx.fillStyle = '#2a2a30'; ctx.fillRect(196, 626, 80, 14);
    ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(236, 628); ctx.lineTo(210, 520); ctx.lineTo(280, 470); ctx.stroke();
    ctx.fillStyle = lampOn ? '#6a4a22' : '#4a3418'; ctx.beginPath(); ctx.moveTo(250, 440); ctx.lineTo(330, 470); ctx.lineTo(300, 540); ctx.lineTo(220, 510); ctx.closePath(); ctx.fill();
    if (lampOn) {
      const fl = 0.95 + noise1(t * 3, 2) * 0.03;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = lg(ctx, 270, 520, 330, 700, [[0, 'rgba(255,200,120,0.35)'], [1, 'rgba(255,190,110,0)']]);
      ctx.beginPath(); ctx.moveTo(220, 510); ctx.lineTo(300, 540); ctx.lineTo(560, 650); ctx.lineTo(160, 650); ctx.closePath(); ctx.fill();
      ctx.restore();
      glow(ctx, 270, 530, 520 * fl, 'rgba(255,170,90,0.33)');
      glow(ctx, 262, 530, 60, 'rgba(255,230,170,0.85)');
    }
    // chang zarralari chiroq nurida
    ctx.fillStyle = rgba(dawn ? '#fff0d0' : '#ffd9a0', 0.5);
    for (let i = 0; i < 40; i++) {
      const px = 200 + hash(i * 5) * 600 + noise1(t * 0.2 + i, 1) * 40, py = 300 + hash(i * 9) * 450 + noise1(t * 0.15 + i, 2) * 50;
      const a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.8 + i));
      ctx.globalAlpha = a * (dawn ? 0.6 : 0.4); ell(ctx, px, py, 2, 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (dawn) {
      // tong nurlari derazadan
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = lg(ctx, 960, 200, 960, 1000, [[0, 'rgba(255,200,140,0.28)'], [1, 'rgba(255,200,140,0)']]);
      ctx.beginPath(); ctx.moveTo(760, 150); ctx.lineTo(1160, 150); ctx.lineTo(1500, 1080); ctx.lineTo(600, 1080); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // chaqmoq: xona yoritiladi
    if (lightning > 0) { ctx.fillStyle = rgba('#b8c8ff', 0.18 * lightning); ctx.fillRect(-200, -200, W + 400, H + 400); }
    ctx.restore();
    return { cam, lightning };
  }

  // Chaqmoq vaqtlari (timeline'dan, faqat kechqurun)
  function lightningAt(t) {
    let v = 0;
    for (const lt of (G.CUES ? G.CUES.lightning : [])) {
      const d = t - lt;
      if (d >= 0 && d < 0.5) v = Math.max(v, d < 0.08 ? 1 : d < 0.14 ? 0.3 : d < 0.22 ? 0.8 : Math.max(0, 1 - (d - 0.22) / 0.28) * 0.5);
    }
    return v;
  }

  G.HOME = { draw, POS, camFor, lightningAt };
})(window);
