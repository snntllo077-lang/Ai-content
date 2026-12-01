// Kai va Leo — 2D cel-shaded rig. Hamma narsa vaqtning sof funksiyasi.
(function (G) {
  const { clamp, lerp, ease, noise1, h2, mix, rgba, lg, rg, ell, glow } = C;
  const INK = '#1a1420';

  const STYLE = {
    kai: {
      hipY: -100, shY: -196, headY: -262, headR: 60, hipW: 22, shW: 44, torsoBot: 92, upper: 62, fore: 58, leg: 100,
      skin: '#e8ad80', skinSh: '#c98a60', hair: '#3a2418', top: '#f2a23a', topSh: '#c97a1c', pants: '#3d5f93', pantsSh: '#2b4570',
      shoe: '#f4efe6', shoeSole: '#c8463b', eye: 1.25, seed: 11,
    },
    leo: {
      hipY: -178, shY: -330, headY: -388, headR: 47, hipW: 20, shW: 46, torsoBot: 150, upper: 82, fore: 76, leg: 178,
      skin: '#d79c74', skinSh: '#b07650', hair: '#211c26', top: '#2f7d78', topSh: '#1d5753', pants: '#2c2a36', pantsSh: '#1d1b26',
      shoe: '#5a3a26', shoeSole: '#2a1a12', eye: 0.9, seed: 29, scarf: '#9b2f3c',
    },
  };

  // Pozalar: [oldingi qo'l yelka, tirsak], [orqa qo'l yelka, tirsak]
  function poseAngles(name, t, who) {
    const w = noise1(t * 1.3, who === 'kai' ? 3 : 5) * 0.12;
    switch (name) {
      case 'gesture': return [0.55 + Math.sin(t * 3.1) * 0.12 + w, 1.25 + Math.sin(t * 4.3 + 1) * 0.25, -0.18, -0.25];
      case 'point': return [1.72 + w * 0.3, 0.06, -0.14, -0.15];
      case 'watch': return [0.38, 1.95 + w * 0.2, -0.16, -0.2];
      case 'think': return [0.22, 2.78, -0.12, -0.1];
      case 'awe': return [0.95 + w, 0.55, -0.95 - w, -0.55];
      case 'book': return [0.32, 1.35, 0.12, 1.45];
      default: return [0.1 + w * 0.5, 0.14, -0.1 - w * 0.5, -0.12];
    }
  }

  function limb(ctx, x0, y0, a1, l1, a2, l2, w, color, shade, s) {
    const x1 = x0 + Math.sin(a1) * l1, y1 = y0 + Math.cos(a1) * l1;
    const x2 = x1 + Math.sin(a1 + a2) * l2, y2 = y1 + Math.cos(a1 + a2) * l2;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = w + 9 * s;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = shade; ctx.lineWidth = w * 0.3;
    ctx.beginPath(); ctx.moveTo(x0 - w * 0.25, y0 + 4); ctx.lineTo(x1 - w * 0.25, y1); ctx.stroke();
    return [x2, y2];
  }

  function hand(ctx, x, y, r, P, s) {
    ell(ctx, x, y, r, r); ctx.fillStyle = P.skin; ctx.fill(); ctx.lineWidth = 4.5 * s; ctx.strokeStyle = INK; ctx.stroke();
  }

  // st: { x, y, s, face, t, talk, look, pose, prevPose, poseK, light, rim, watchGlow, alpha }
  function drawPerson(ctx, who, st) {
    const P = STYLE[who];
    const s = st.s || 1, t = st.t;
    ctx.save();
    ctx.translate(st.x, st.y);
    // soya
    ctx.fillStyle = 'rgba(10,6,14,0.35)'; ell(ctx, 0, 2, 95 * s * (who === 'leo' ? 0.9 : 1), 16 * s); ctx.fill();
    ctx.scale(s * (st.face || 1), s);
    if (st.alpha != null) ctx.globalAlpha = st.alpha;
    const breath = Math.sin(t * 2.2 + P.seed) * 2.2;
    const bob = st.talk ? Math.abs(Math.sin(t * 7.5)) * 1.5 * st.talk : 0;
    const sway = noise1(t * 0.6, P.seed) * 3;

    // oyoqlar
    const legW = who === 'kai' ? 30 : 30;
    for (const side of [-1, 1]) {
      const hx = side * P.hipW, hy = P.hipY;
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = legW + 9;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + side * 4, -14); ctx.stroke();
      ctx.strokeStyle = side < 0 ? P.pantsSh : P.pants; ctx.lineWidth = legW;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + side * 4, -14); ctx.stroke();
      // poyabzal
      ell(ctx, hx + side * 4 + 12, -8, 27, 13); ctx.fillStyle = P.shoe; ctx.fill(); ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = P.shoeSole; ctx.fillRect(hx + side * 4 - 14, -2, 52, 4);
    }

    ctx.translate(sway * 0.3, -breath * 0.5 - bob);
    const A = poseAngles(st.pose || 'rest', t, who);
    if (st.prevPose && st.poseK < 1) {
      const B = poseAngles(st.prevPose, t, who); const k = ease.io(clamp(st.poseK));
      for (let i = 0; i < 4; i++) A[i] = lerp(B[i], A[i], k);
    }
    const shY = P.shY + breath * 0.3;

    // orqa qo'l
    const armW = who === 'kai' ? 26 : 24;
    const bh = limb(ctx, -P.shW + 6, shY + 14, A[2], P.upper, A[3], P.fore, armW, P.topSh, rgba('#000000', 0.15), 1);
    hand(ctx, bh[0], bh[1], who === 'kai' ? 13 : 12, P, 1);

    // tana
    ctx.lineWidth = 5; ctx.strokeStyle = INK;
    if (who === 'leo') {
      // uzun palto
      ctx.beginPath();
      ctx.moveTo(-P.shW, shY + 6);
      ctx.quadraticCurveTo(-P.shW - 6, shY + 80, -56, -P.torsoBot + 20 - 0);
      ctx.lineTo(-58, -78); ctx.lineTo(58, -78);
      ctx.lineTo(56, -P.torsoBot + 20);
      ctx.quadraticCurveTo(P.shW + 6, shY + 80, P.shW, shY + 6);
      ctx.quadraticCurveTo(0, shY - 8, -P.shW, shY + 6);
      ctx.closePath();
      ctx.fillStyle = lg(ctx, -60, 0, 60, 0, [[0, P.topSh], [0.55, P.top], [1, mix(P.top, '#ffffff', 0.12)]]);
      ctx.fill(); ctx.stroke();
      // palto bo'linishi va tugmalar
      ctx.strokeStyle = rgba('#0d2b29', 0.8); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(6, shY + 30); ctx.lineTo(4, -80); ctx.stroke();
      for (let i = 0; i < 4; i++) { ell(ctx, 16, shY + 50 + i * 38, 4.5, 4.5); ctx.fillStyle = '#d9b154'; ctx.fill(); }
      // sharf
      ctx.fillStyle = P.scarf; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(-30, shY - 4); ctx.quadraticCurveTo(0, shY + 22, 32, shY - 4); ctx.lineTo(28, shY + 10); ctx.quadraticCurveTo(0, shY + 34, -26, shY + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, shY + 18); ctx.lineTo(-22, shY + 96 + Math.sin(t * 1.7) * 3); ctx.lineTo(-4, shY + 98 + Math.sin(t * 1.7 + 0.5) * 3); ctx.lineTo(2, shY + 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      // xudi
      ctx.beginPath();
      ctx.moveTo(-P.shW, shY + 8);
      ctx.quadraticCurveTo(-P.shW - 4, shY + 60, -40, P.hipY + 12);
      ctx.lineTo(40, P.hipY + 12);
      ctx.quadraticCurveTo(P.shW + 4, shY + 60, P.shW, shY + 8);
      ctx.quadraticCurveTo(0, shY - 10, -P.shW, shY + 8);
      ctx.closePath();
      ctx.fillStyle = lg(ctx, -50, 0, 50, 0, [[0, P.topSh], [0.55, P.top], [1, mix(P.top, '#ffffff', 0.15)]]);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.topSh; ctx.fillRect(-40, P.hipY + 2, 80, 10);
      // cho'ntak
      ctx.strokeStyle = rgba('#7a4a10', 0.9); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-24, P.hipY - 4); ctx.lineTo(-18, P.hipY - 34); ctx.lineTo(18, P.hipY - 34); ctx.lineTo(24, P.hipY - 4); ctx.stroke();
      // kapyushon bog'ichlari
      ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-10, shY + 12); ctx.lineTo(-12 + Math.sin(t * 2) * 1.5, shY + 44); ctx.moveTo(12, shY + 12); ctx.lineTo(14 + Math.sin(t * 2 + 1) * 1.5, shY + 42); ctx.stroke();
      // kapyushon yoqasi
      ctx.fillStyle = P.topSh; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(-34, shY + 2); ctx.quadraticCurveTo(0, shY + 26, 34, shY + 2); ctx.quadraticCurveTo(0, shY - 4, -34, shY + 2); ctx.fill(); ctx.stroke();
    }

    // bosh
    const look = clamp(st.look || 0, -1, 1);
    const hx = look * 4 + sway * 0.2, hy = P.headY + Math.sin(t * 7.5) * (st.talk || 0) * 1.2;
    const R = P.headR;
    // bo'yin
    ctx.fillStyle = P.skinSh; ctx.fillRect(-10, shY - 22, 20, 26);
    // quloqlar
    ell(ctx, hx - R * 0.95, hy + 6, 10, 14); ctx.fillStyle = P.skin; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
    // yuz
    ell(ctx, hx, hy, R, R * (who === 'kai' ? 0.98 : 1.08));
    ctx.fillStyle = rg(ctx, hx + R * 0.3, hy - R * 0.3, R * 0.2, R * 1.3, [[0, mix(P.skin, '#ffffff', 0.12)], [0.7, P.skin], [1, P.skinSh]]);
    ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // soch
    ctx.fillStyle = P.hair; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    if (who === 'kai') {
      ctx.beginPath();
      ctx.moveTo(hx - R * 1.02, hy + 2);
      const spikes = [[-0.95, -0.55], [-0.85, -1.15], [-0.5, -0.9], [-0.35, -1.35], [0.0, -1.0], [0.2, -1.42], [0.45, -0.98], [0.75, -1.2], [0.85, -0.7], [1.05, -0.5]];
      for (const [px, py] of spikes) ctx.lineTo(hx + px * R + Math.sin(t * 1.3 + px * 4) * 1.2, hy + py * R);
      ctx.lineTo(hx + R * 1.0, hy - R * 0.1);
      ctx.quadraticCurveTo(hx + R * 0.5, hy - R * 0.55, hx + R * 0.15, hy - R * 0.45);
      ctx.quadraticCurveTo(hx - R * 0.3, hy - R * 0.62, hx - R * 0.7, hy - R * 0.35);
      ctx.quadraticCurveTo(hx - R * 0.9, hy - R * 0.1, hx - R * 1.02, hy + 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(hx - R * 1.04, hy + 4);
      ctx.bezierCurveTo(hx - R * 1.25, hy - R * 1.1, hx - R * 0.2, hy - R * 1.55, hx + R * 0.55, hy - R * 1.2);
      ctx.bezierCurveTo(hx + R * 1.1, hy - R * 1.05, hx + R * 1.15, hy - R * 0.4, hx + R * 1.0, hy - R * 0.25);
      ctx.quadraticCurveTo(hx + R * 0.7, hy - R * 0.7, hx + R * 0.1, hy - R * 0.62);
      ctx.quadraticCurveTo(hx - R * 0.55, hy - R * 0.55, hx - R * 0.82, hy - R * 0.05);
      ctx.lineTo(hx - R * 0.86, hy + R * 0.3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // soqol soyasi
      ctx.fillStyle = rgba('#3a2a2a', 0.18);
      ell(ctx, hx + R * 0.12, hy + R * 0.62, R * 0.62, R * 0.36); ctx.fill();
    }

    // ko'zlar
    const fx = hx + R * 0.12; // 3/4 ko'rinish
    const bl = blink(t, P.seed);
    const eR = R * 0.17 * P.eye * (st.expr === 'awe' ? 1.15 : 1);
    const pupX = (st.lookX != null ? st.lookX : look) * eR * 0.45, pupY = (st.lookY || 0) * eR * 0.4;
    for (const side of [-1, 1]) {
      const ex = fx + side * R * 0.38, ey = hy + R * 0.02;
      ctx.save();
      ell(ctx, ex, ey, eR * 0.82, eR * Math.max(0.08, 1 - bl)); ctx.fillStyle = '#fffaf2'; ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
      if (bl < 0.7) {
        ctx.clip();
        ell(ctx, ex + pupX, ey + pupY, eR * 0.5, eR * 0.56); ctx.fillStyle = who === 'kai' ? '#3b2416' : '#2a2430'; ctx.fill();
        ell(ctx, ex + pupX + eR * 0.18, ey + pupY - eR * 0.22, eR * 0.16, eR * 0.16); ctx.fillStyle = '#ffffff'; ctx.fill();
      }
      ctx.restore();
      // qosh
      const browUp = (st.talk ? Math.sin(t * 3.3 + side) * 2.5 * st.talk : 0) + (st.expr === 'awe' ? 7 : 0) + (st.expr === 'think' && side > 0 ? 6 : 0);
      ctx.strokeStyle = who === 'kai' ? P.hair : '#141018'; ctx.lineWidth = who === 'kai' ? 6 : 5.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - eR * 0.8, ey - eR * 1.35 - browUp + side * 2); ctx.quadraticCurveTo(ex, ey - eR * 1.75 - browUp, ex + eR * 0.85, ey - eR * 1.4 - browUp - side * 2); ctx.stroke();
    }
    // ko'zoynak (Leo)
    if (who === 'leo') {
      ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 3.5;
      for (const side of [-1, 1]) { ell(ctx, fx + side * R * 0.38, hy + R * 0.03, eR * 1.25, eR * 1.15); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(fx - R * 0.17, hy); ctx.lineTo(fx + R * 0.17, hy); ctx.stroke();
      ctx.fillStyle = rgba('#ffffff', 0.12); ell(ctx, fx + R * 0.45, hy - R * 0.05, eR * 0.5, eR * 0.3); ctx.fill();
    }
    // burun
    ctx.strokeStyle = rgba(P.skinSh, 1); ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(fx + R * 0.06, hy + R * 0.18); ctx.quadraticCurveTo(fx + R * 0.16, hy + R * 0.3, fx + R * 0.02, hy + R * 0.34); ctx.stroke();
    // yonoqlar
    if (who === 'kai') { ctx.fillStyle = rgba('#ff7a6a', 0.25); ell(ctx, fx - R * 0.5, hy + R * 0.38, R * 0.15, R * 0.09); ctx.fill(); ell(ctx, fx + R * 0.55, hy + R * 0.38, R * 0.15, R * 0.09); ctx.fill(); }
    // og'iz
    const talkOpen = st.lip ? st.talk : st.talk ? st.talk * (0.35 + 0.65 * Math.abs(Math.sin(t * 13 + Math.sin(t * 5.3) * 2))) * (0.6 + 0.4 * (noise1(t * 6, P.seed) * 0.5 + 0.5)) : 0;
    const my = hy + R * 0.55, mw = R * (who === 'kai' ? 0.3 : 0.26);
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    if (st.expr === 'awe' && !st.talk) {
      ell(ctx, fx, my, mw * 0.45, mw * 0.55); ctx.fillStyle = '#5a1e22'; ctx.fill(); ctx.stroke();
    } else if (talkOpen > 0.05) {
      ctx.beginPath(); ctx.moveTo(fx - mw, my - 2); ctx.quadraticCurveTo(fx, my + mw * 1.4 * talkOpen + 4, fx + mw, my - 2); ctx.quadraticCurveTo(fx, my + 2, fx - mw, my - 2);
      ctx.fillStyle = '#5a1e22'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0615e'; ell(ctx, fx, my + mw * 0.9 * talkOpen, mw * 0.45, mw * 0.3 * talkOpen + 1); ctx.fill();
    } else {
      const smile = st.expr === 'think' ? -0.2 : 0.5;
      ctx.beginPath(); ctx.moveTo(fx - mw * 0.8, my); ctx.quadraticCurveTo(fx, my + mw * smile, fx + mw * 0.8, my - (st.expr === 'think' ? 4 : 0)); ctx.stroke();
    }

    // oldingi qo'l
    const fh = limb(ctx, P.shW - 6, shY + 14, A[0], P.upper, A[1], P.fore, armW, P.top, rgba('#000000', 0.12), 1);
    // kitob (Kai)
    if (st.pose === 'book' || (st.prevPose === 'book' && st.poseK < 1)) {
      const k = st.pose === 'book' ? ease.out(clamp(st.poseK == null ? 1 : st.poseK)) : 1 - ease.out(clamp(st.poseK));
      ctx.save(); ctx.globalAlpha *= k;
      ctx.translate((fh[0] + bh[0]) / 2 + 6, (fh[1] + bh[1]) / 2 - 18); ctx.rotate(-0.12);
      ctx.fillStyle = '#7b2d26'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.rect(-58, -38, 116, 70); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5ead2'; ctx.fillRect(-52, -34, 50, 62); ctx.fillRect(2, -34, 50, 62);
      ctx.strokeStyle = rgba('#8a7350', 0.6); ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(8, -24 + i * 10); ctx.lineTo(46, -24 + i * 10); ctx.stroke(); }
      // kitobdagi ustun rasmi
      ctx.fillStyle = '#b9a27a'; ctx.fillRect(-36, -24, 18, 44); ctx.fillRect(-42, -28, 30, 6); ctx.fillRect(-42, 18, 30, 6);
      ctx.restore();
    }
    hand(ctx, fh[0], fh[1], who === 'kai' ? 14 : 13, P, 1);
    // soat (Leo)
    if (who === 'leo' && (st.pose === 'watch' || st.watchGlow > 0)) {
      const k = st.pose === 'watch' ? ease.out(clamp(st.poseK == null ? 1 : st.poseK)) : 0;
      const g = Math.max(k * (0.55 + 0.2 * Math.sin(t * 6)), st.watchGlow || 0);
      ctx.save(); ctx.translate(fh[0] + 4, fh[1] - 10);
      glow(ctx, 0, 0, 90 + 160 * (st.watchGlow || 0), rgba('#ffcf6a', 0.55 * g), 1);
      ell(ctx, 0, 0, 19, 19); ctx.fillStyle = lg(ctx, -19, -19, 19, 19, [[0, '#ffe7a3'], [0.5, '#d9a63a'], [1, '#8a5d17']]); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      ell(ctx, 0, 0, 13, 13); ctx.fillStyle = mix('#fff6dc', '#ffffff', g); ctx.fill();
      ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 2.5; ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(Math.sin(t * 2.5) * 9, -Math.cos(t * 2.5) * 9); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(t * 0.4) * 6, -Math.cos(t * 0.4) * 6); ctx.stroke();
      ctx.fillStyle = '#d9a63a'; ctx.fillRect(-3, -26, 6, 7);
      ctx.restore();
    }
    ctx.restore();
  }

  function blink(t, seed) {
    const period = 3.1 + h2(seed, 1) * 1.6;
    const ph = (t + h2(seed, 2) * 10) % period;
    if (ph > 0.16) return 0;
    return Math.sin((ph / 0.16) * Math.PI);
  }

  // Sahnadagi qahramon holatini timeline'dan hisoblash
  function stateFor(who, seg, t) {
    const rel = t - seg.t0;
    let talk = 0, pose = 'rest', prevPose = 'rest', poseK = 1, expr = null, lip = false;
    const list = seg.lineList || [];
    let lastMine = null, prevMine = null;
    for (const L of list) {
      if (L.who === who && t >= L.t0 - 0.25) { prevMine = lastMine; lastMine = L; }
    }
    if (lastMine) {
      // gapirib bo'lgach 1.2 s pozani ushlab, keyin 'rest'
      const active = t <= lastMine.t1 + 1.2 || lastMine.pose === 'watch' || lastMine.pose === 'book';
      pose = active ? lastMine.pose : 'rest';
      prevPose = prevMine ? prevMine.pose : 'rest';
      if (active) poseK = (t - (lastMine.t0 - 0.25)) / 0.45;
      else { prevPose = lastMine.pose; poseK = (t - lastMine.t1 - 1.2) / 0.45; }
      const v = G.VOICE && G.VOICE[lastMine.who + '|' + lastMine.text];
      if (v && t >= lastMine.t0 && t <= lastMine.t1) {
        // haqiqiy ovoz konverti (60 fps) bo'yicha og'iz
        const i = Math.floor((t - lastMine.t0) * 60);
        talk = i < v.env.length ? clamp(v.env[i] / 100 * 1.25) : 0;
        lip = true;
      } else if (t >= lastMine.t0 && t <= lastMine.t1) {
        const k = Math.min((t - lastMine.t0) / 0.15, (lastMine.t1 - 0.25 - t) / 0.15);
        talk = clamp(k);
      }
      if (lastMine.pose === 'awe' && active) expr = 'awe';
      if (lastMine.pose === 'think' && active) expr = 'think';
    } else if (who === 'kai' && seg.kind === 'home' && seg.loc === 'home' && seg.id === 'home1') {
      pose = 'book'; poseK = 1;
    }
    // kim gapiryapti — o'sha tomonga qarash
    let speaker = null;
    for (const L of list) if (t >= L.t0 - 0.2 && t <= L.t1 + 0.3) speaker = L.who;
    return { talk, pose, prevPose, poseK, expr, speaker, lip };
  }

  // Ikkinchi darajali odamlar: siluet/flat figura
  // o: { h, color, skin, toga, shield, spear, helmet, crest, cape, walk, face, dark }
  function figure(ctx, x, y, o) {
    const h = o.h || 200, k = h / 200, ph = o.walk || 0, f = o.face || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(k * f, k);
    const ink = o.ink || 'rgba(20,14,24,0.9)';
    const lift = o.walk != null ? Math.abs(Math.sin(ph)) * 4 : 0;
    ctx.translate(0, -lift);
    // oyoqlar
    ctx.lineCap = 'round'; ctx.strokeStyle = o.leg || o.dark || '#3a2c26'; ctx.lineWidth = 15;
    const sw = o.walk != null ? Math.sin(ph) * 0.45 : 0;
    ctx.beginPath(); ctx.moveTo(-6, -92); ctx.lineTo(-6 + Math.sin(sw) * 90, -92 + Math.cos(sw) * 90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -92); ctx.lineTo(6 + Math.sin(-sw) * 90, -92 + Math.cos(-sw) * 90); ctx.stroke();
    // plash
    if (o.cape) { ctx.fillStyle = o.cape; ctx.beginPath(); ctx.moveTo(-22, -158); ctx.quadraticCurveTo(-40 - Math.sin(ph) * 4, -90, -30 - Math.sin(ph) * 6, -48); ctx.lineTo(10, -60); ctx.lineTo(18, -158); ctx.fill(); }
    // tana
    ctx.fillStyle = o.color || '#8a6a50';
    ctx.beginPath();
    if (o.toga) { ctx.moveTo(-24, -160); ctx.quadraticCurveTo(-34, -90, -28, -22); ctx.lineTo(28, -22); ctx.quadraticCurveTo(34, -90, 24, -160); }
    else { ctx.moveTo(-24, -160); ctx.quadraticCurveTo(-30, -120, -24, -82); ctx.lineTo(24, -82); ctx.quadraticCurveTo(30, -120, 24, -160); }
    ctx.closePath(); ctx.fill();
    if (o.toga) { ctx.strokeStyle = rgba('#000000', 0.18); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(18, -156); ctx.quadraticCurveTo(-6, -110, -22, -40); ctx.stroke(); if (o.stripe) { ctx.strokeStyle = o.stripe; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(22, -156); ctx.quadraticCurveTo(0, -110, -18, -40); ctx.stroke(); } }
    if (o.armor) { ctx.fillStyle = o.armor; ctx.fillRect(-22, -150, 44, 54); ctx.fillStyle = rgba('#000000', 0.2); for (let i = 0; i < 4; i++) ctx.fillRect(-22, -140 + i * 12, 44, 3); }
    // qo'llar
    ctx.strokeStyle = o.skin || '#c98d66'; ctx.lineWidth = 11;
    const aw = o.walk != null ? Math.sin(ph) * 0.35 : 0;
    ctx.beginPath(); ctx.moveTo(-22, -150); ctx.lineTo(-26 - Math.sin(aw) * 40, -150 + 60); ctx.stroke();
    // bosh
    ctx.fillStyle = o.skin || '#c98d66'; ell(ctx, 0, -182, 20, 22); ctx.fill();
    if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(0, -186, 21, Math.PI * 1.05, Math.PI * 2.0); ctx.fill(); }
    if (o.helmet) {
      ctx.fillStyle = o.helmet; ctx.beginPath(); ctx.arc(0, -186, 23, Math.PI, 0); ctx.lineTo(25, -176); ctx.lineTo(-25, -176); ctx.fill();
      if (o.crest) { ctx.fillStyle = o.crest; ctx.beginPath(); ctx.ellipse(0, -212, 26, 9, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-3, -212, 6, 6); }
    }
    if (o.crown) { ctx.fillStyle = '#e7c35a'; ctx.fillRect(-18, -205, 36, 7); for (let i = -2; i <= 2; i++) { ell(ctx, i * 8, -206, 3, 3); ctx.fill(); } }
    // nayza
    if (o.spear) { ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(30, -10); ctx.lineTo(30, -280); ctx.stroke(); ctx.fillStyle = '#c9ccd2'; ctx.beginPath(); ctx.moveTo(30, -300); ctx.lineTo(37, -276); ctx.lineTo(23, -276); ctx.fill(); }
    if (o.standard) { ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(30, -10); ctx.lineTo(30, -330); ctx.stroke(); drawEagle(ctx, 30, -345, 1); }
    // qo'l (oldingi) + qalqon
    ctx.strokeStyle = o.skin || '#c98d66'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(22, -150); ctx.lineTo(30, -96); ctx.stroke();
    if (o.shield === 'scutum') {
      ctx.fillStyle = '#a3262a'; ctx.strokeStyle = '#d8b04a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(-2, -168, 46, 104, 6); ctx.fill(); ctx.stroke();
      ell(ctx, 21, -116, 8, 8); ctx.fillStyle = '#d8b04a'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, -116); ctx.lineTo(38, -116); ctx.moveTo(21, -160); ctx.lineTo(21, -72); ctx.stroke();
    } else if (o.shield === 'round') {
      ell(ctx, 22, -120, 34, 34); ctx.fillStyle = o.shieldColor || '#6b4a2c'; ctx.fill(); ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 4; ctx.stroke();
      ell(ctx, 22, -120, 9, 9); ctx.fillStyle = '#9a9aa0'; ctx.fill();
    }
    ctx.restore();
  }

  function drawEagle(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#e2b84a'; ctx.strokeStyle = '#7a5a12'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(6, -12); ctx.lineTo(4, -4);
    ctx.lineTo(34, -26); ctx.lineTo(28, -6); ctx.lineTo(38, -10); ctx.lineTo(24, 6); ctx.lineTo(8, 8);
    ctx.lineTo(6, 20); ctx.lineTo(-6, 20); ctx.lineTo(-8, 8); ctx.lineTo(-24, 6); ctx.lineTo(-38, -10); ctx.lineTo(-28, -6); ctx.lineTo(-34, -26); ctx.lineTo(-4, -4); ctx.lineTo(-4, -14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(-16, 20, 32, 6);
    ctx.restore();
  }

  G.CH = { drawPerson, stateFor, figure, drawEagle, STYLE };
})(window);
