// Nox va Kai — 15 s teaser. Qahramonlar listdan qirqilgan rasmlar; Leo yuzi (ko'z, og'iz) vektor bilan jonli chiziladi.
(function (G) {
  const W = 1920, H = 1080;
  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const inv = (a, b, x) => clamp((x - a) / (b - a));
  const E = {
    io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    out: (k) => 1 - Math.pow(1 - k, 3), in: (k) => k * k * k,
    back: (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
    sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
  };
  const hash = (n) => { let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const noise = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i * 31 + s), hash((i + 1) * 31 + s), u) * 2 - 1; };
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const glow = (c, x, y, r, col, a = 1) => { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); };
  const CYAN = '#3fe4ff';

  const IMG = {}, NAMES = ['kai_hero', 'kai_point', 'kai_back', 'leo_hero_blank', 'leo_wave_blank', 'leo_front_blank', 'leo_back'];
  let FACE = {};
  const scratch = {};
  function sc(k, w, h) { let c = scratch[k]; if (!c) { c = scratch[k] = document.createElement('canvas'); } if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } return c; }

  // ---------- spritlar
  // Rasmni pastki-markaz (x,y) ga, balandligi h px qilib chizadi; rim — yon yorug'lik rangi; refl — poldagi aks.
  function sprite(c, key, x, y, h, o = {}) {
    const im = IMG[key], s = h / im.height, w = im.width * s;
    const sx = o.sx || 1, sy = o.sy || 1;
    // yon yorug'lik (rim) — alohida qatlamda, faqat rasm piksellariga
    const pad = 4, cw = Math.ceil(im.width) + pad * 2, ch = Math.ceil(im.height) + pad * 2;
    const L = sc('spr', cw, ch), lc = L.getContext('2d');
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1;
    lc.clearRect(0, 0, cw, ch);
    lc.drawImage(im, pad, pad);
    if (o.face) o.face(lc, pad);
    if (o.rim) {
      lc.globalCompositeOperation = 'source-atop';
      const [col, a, side] = o.rim;
      const g = lc.createLinearGradient(side > 0 ? cw : 0, 0, side > 0 ? cw * 0.45 : cw * 0.55, 0);
      g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
      lc.fillStyle = g; lc.fillRect(0, 0, cw, ch);
    }
    if (o.dark) { lc.globalCompositeOperation = 'source-atop'; lc.fillStyle = `rgba(6,4,10,${o.dark})`; lc.fillRect(0, 0, cw, ch); }
    c.save(); c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s * sx * (o.flip ? -1 : 1), s * sy);
    c.drawImage(L, 0, 0, cw, ch, -im.width / 2 - pad, -im.height - pad, cw, ch);
    c.restore();
    if (o.refl) {
      // aks: rasmni teskari qilib, oyoqdan pastga qarab shaffoflashtirish (alohida qatlamda)
      const Rf = sc('refl', cw, ch), rc = Rf.getContext('2d');
      rc.setTransform(1, 0, 0, 1, 0, 0); rc.globalCompositeOperation = 'source-over'; rc.clearRect(0, 0, cw, ch);
      rc.save(); rc.translate(0, ch); rc.scale(1, -1); rc.drawImage(L, 0, 0, cw, ch, 0, 0, cw, ch); rc.restore();
      rc.globalCompositeOperation = 'destination-in';
      const g = rc.createLinearGradient(0, 0, 0, ch * 0.45); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      rc.fillStyle = g; rc.fillRect(0, 0, cw, ch);
      c.save(); c.globalAlpha = o.refl;
      c.translate(x, y + (o.reflOff || 0)); c.scale(s * sx * (o.flip ? -1 : 1), s * sy * 0.9);
      c.drawImage(Rf, 0, 0, cw, ch, -im.width / 2 - pad, -pad, cw, ch);
      c.restore();
    }
    if (o.shadow) { c.save(); c.globalAlpha = o.shadow; const g = c.createRadialGradient(x, y, 0, x, y, w * 0.55); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.translate(x, y); c.scale(1, 0.16); c.fillRect(-w, -w, 2 * w, 2 * w); c.restore(); }
  }

  // ---------- Leo yuzi
  // st: { power 0..1, blink 0..1, mode 'normal'|'happy'|'star'|'wink', look [dx,dy] (-1..1), talk 0..1, t }
  function leoFace(key, st) {
    const F = FACE[key.replace('_blank', '')], S = 2; // hi rasmlar 2x
    return (c, pad) => {
      if (!F || !st.power) return;
      const [e1, e2] = F.eyes;
      const ang = Math.atan2(e2.cy - e1.cy, e2.cx - e1.cx);
      const mx = (e1.cx + e2.cx) / 2, my = (e1.cy + e2.cy) / 2;
      const dist = Math.hypot(e2.cx - e1.cx, e2.cy - e1.cy) / 2;
      const r = Math.max(e1.w, e2.w) * 0.5;
      c.save(); c.translate(pad + mx * S, pad + my * S); c.rotate(ang); c.scale(S, S);
      const p = st.power, k = E.back(clamp(p));
      const lx = (st.look ? st.look[0] : 0) * r * 0.45, ly = (st.look ? st.look[1] : 0) * r * 0.35;
      c.shadowColor = CYAN; c.shadowBlur = r * 1.4 * S;
      c.fillStyle = '#7ff0ff'; c.strokeStyle = '#7ff0ff'; c.lineCap = 'round'; c.lineJoin = 'round';
      for (const side of [-1, 1]) {
        const ex = side * dist + lx, ey = ly;
        const mode = st.mode === 'wink' && side > 0 ? 'happy' : st.mode;
        c.save(); c.translate(ex, ey); c.scale(k, k);
        if (mode === 'happy') {
          c.lineWidth = r * 0.42; c.beginPath(); c.arc(0, r * 0.35, r * 0.72, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
        } else if (mode === 'star') {
          const sp = 1 + 0.12 * Math.sin(st.t * 10);
          c.beginPath();
          for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + st.t * 0.8, rr = (i % 2 ? r * 0.45 : r * 1.1) * sp; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          c.closePath(); c.fill();
        } else {
          const bl = clamp(st.blink || 0);
          c.beginPath(); c.ellipse(0, 0, r * 0.95, Math.max(r * 0.08, r * 1.0 * (1 - bl)), 0, 0, Math.PI * 2); c.fill();
          c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,0.85)';
          if (bl < 0.5) { c.beginPath(); c.ellipse(-r * 0.3, -r * 0.35, r * 0.2, r * 0.16, 0, 0, Math.PI * 2); c.fill(); }
          c.fillStyle = '#7ff0ff';
        }
        c.restore();
      }
      // og'iz: tabassum yoki gapirish
      if (F.mouth) {
        const mo = F.mouth, mxl = (mo.cx - mx), myl = (mo.cy - my);
        const qx = Math.cos(-ang) * mxl - Math.sin(-ang) * myl, qy = Math.sin(-ang) * mxl + Math.cos(-ang) * myl;
        const mw = mo.w * 0.55 * k, open = clamp(st.talk || 0);
        c.save(); c.translate(qx + lx * 0.4, qy); c.lineWidth = r * 0.3;
        if (open > 0.06) {
          c.beginPath(); c.moveTo(-mw, -r * 0.1); c.quadraticCurveTo(0, -r * 0.25, mw, -r * 0.1);
          c.quadraticCurveTo(mw * 0.9, r * 1.1 * open, 0, r * 1.15 * open); c.quadraticCurveTo(-mw * 0.9, r * 1.1 * open, -mw, -r * 0.1); c.fill();
        } else {
          c.beginPath(); c.moveTo(-mw, -r * 0.15); c.quadraticCurveTo(0, r * (st.mode === 'happy' || st.mode === 'star' ? 0.75 : 0.5), mw, -r * 0.15); c.stroke();
        }
        c.restore();
      }
      c.restore();
    };
  }

  // gapirish konverti
  function talkOf(who, t) {
    for (const L of TL.lines) {
      if (L.who !== who || t < L.t0 || t > L.t1) continue;
      const v = G.VOICE && G.VOICE[L.who + '|' + L.text];
      if (!v) return 0.5 + 0.5 * Math.sin(t * 22);
      const i = Math.floor((t - L.t0) * 60);
      return i < v.env.length ? clamp(v.env[i] / 100 * 1.2) : 0;
    }
    return 0;
  }
  const blinkAt = (t, times) => { let b = 0; for (const s of times) { const d = t - s; if (d >= 0 && d < 0.16) b = Math.max(b, Math.sin(d / 0.16 * Math.PI)); } return b; };

  // ---------- fon: qorong'i studiya
  function studio(c, cam, t, o = {}) {
    const FL = o.floor || 940;
    c.save();
    c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-W / 2 - cam.x * 0.4, -H / 2 - cam.y * 0.4);
    let g = c.createLinearGradient(0, -200, 0, FL); g.addColorStop(0, '#0d0a12'); g.addColorStop(1, '#221a26');
    c.fillStyle = g; c.fillRect(-600, -400, W + 1200, FL + 400);
    g = c.createLinearGradient(0, FL, 0, H + 300); g.addColorStop(0, '#1d161d'); g.addColorStop(1, '#09070b');
    c.fillStyle = g; c.fillRect(-600, FL, W + 1200, H + 400);
    glow(c, o.warmX || 1450, 520, 950, 'rgba(255,120,40,0.30)');
    glow(c, o.coolX || 420, 380, 850, 'rgba(120,70,200,0.26)');
    glow(c, 960, FL, 900, 'rgba(255,150,80,0.10)');
    // pol to'ri
    c.strokeStyle = rgba(CYAN, o.grid || 0.06); c.lineWidth = 1.5;
    for (let i = -24; i <= 24; i++) { c.beginPath(); c.moveTo(960 + i * 60, FL); c.lineTo(960 + i * 260, H + 300); c.stroke(); }
    for (let k = 1; k < 12; k++) { const y = FL + Math.pow(k / 12, 1.8) * 420; c.beginPath(); c.moveTo(-600, y); c.lineTo(W + 600, y); c.stroke(); }
    c.fillStyle = 'rgba(255,170,110,0.08)'; c.fillRect(-600, FL - 1, W + 1200, 2);
    c.restore();
  }
  function dust(c, t, n = 60, col = '#ffc89a', a = 0.5) {
    for (let i = 0; i < n; i++) {
      const z = 0.3 + hash(i * 7) * 0.9;
      const x = ((hash(i) * W * 1.2 + t * 14 * z + noise(t * 0.3 + i, 4) * 40) % (W * 1.2)) - W * 0.1;
      const y = ((hash(i + 99) * H - t * 10 * z) % H + H) % H;
      const r = 1.2 + z * 3.5 + (hash(i + 5) < 0.08 ? 10 : 0);
      c.globalAlpha = a * (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 1.3 + i))) * (r > 8 ? 0.25 : 1);
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.globalAlpha = 1;
  }

  // ===================== 1. Leo yoqiladi (yaqin plan)
  function shotBoot(c, t) {
    const k = inv(0, 3, t);
    const cam = { x: 0, y: 0, z: 1.0 };
    studio(c, cam, t, { warmX: 1300 });
    dust(c, t, 40, '#ffc89a', 0.35);
    const z = lerp(1.55, 1.72, E.sine(k));
    const lit = E.out(inv(0.1, 0.9, t));
    const power = inv(0.85, 1.15, t);
    const look = t < 1.15 ? [0, 0] : t < 1.4 ? [-0.8 * E.out(inv(1.15, 1.3, t)), 0] : [lerp(-0.8, 0.2, E.io(inv(1.4, 1.6, t))), 0];
    const st = { power, t, look, talk: talkOf('leo', t), blink: blinkAt(t, [2.55]), mode: t > 2.7 ? 'happy' : 'normal' };
    // bosh markazi (hi rasmda ~410,200) ekranning markaziga
    const h = 986 * z * 0.95, s = h / 986;
    c.save();
    c.translate(W / 2, H / 2); c.rotate(noise(t * 0.5, 2) * 0.01 + 0.04); c.translate(-W / 2, -H / 2);
    sprite(c, 'leo_hero_blank', 960 - (410 - 361) * s + noise(t * 0.6, 1) * 6, 500 + (986 - 200) * s + Math.sin(t * 2) * 4, h, { face: leoFace('leo_hero_blank', st), rim: ['#ff9a4a', 0.35, 1] });
    c.restore();
    // ekran nuri (CRT yoqilishi)
    if (t > 0.5 && t < 1.0) {
      const q = inv(0.5, 1.0, t);
      c.save(); c.globalCompositeOperation = 'lighter';
      const y = 500, hh = lerp(2, 300, E.out(q)), a = (1 - q) * 0.8;
      c.fillStyle = rgba('#9ff4ff', a); c.fillRect(960 - 440 * Math.min(1, q * 3), y - hh / 2, 880 * Math.min(1, q * 3), hh);
      c.restore();
    }
    if (power > 0) glow(c, 960, 500, 560, 'rgba(60,220,255,0.16)', power);
    // boshida qorong'ilik
    c.fillStyle = `rgba(0,0,0,${1 - lit * 0.92})`; c.fillRect(0, 0, W, H);
  }

  // ===================== 2. Ikkalasi (keng plan)
  function shotTwo(c, t) {
    const r = t - 3.0, k = inv(3.0, 8.2, t);
    const cam = { x: lerp(-30, 30, k), y: 0, z: lerp(1.0, 1.06, E.sine(k)) };
    studio(c, cam, t);
    dust(c, t, 50);
    c.save();
    c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-W / 2 - cam.x, -H / 2 - cam.y);
    const FL = 965;
    // Kai: nafas olish
    const br = Math.sin(t * 2.1) * 0.006;
    sprite(c, 'kai_hero', 620, FL, 830, { sy: 1 + br, sx: 1 - br * 0.4, rim: ['#ff9a4a', 0.28, 1], refl: 0.16, shadow: 0.8 });
    // Leo: sakrab kiradi -> qo'l silkitadi -> "a'lo" pozasi
    const leoX = t < 3.75 ? lerp(2150, 1440, E.out(inv(3.0, 3.75, t))) : t < 4.4 ? lerp(1440, 1370, inv(4.05, 4.4, t)) : 1370;
    let jump = 0, sq = 0;
    if (t < 3.75) jump = Math.sin(inv(3.0, 3.75, t) * Math.PI) * 260;
    else if (t < 4.05) sq = Math.sin(inv(3.75, 4.05, t) * Math.PI) * 0.12;
    else if (t < 4.4) jump = Math.sin(inv(4.05, 4.4, t) * Math.PI) * 70;
    else if (t < 4.6) sq = Math.sin(inv(4.4, 4.6, t) * Math.PI) * 0.06;
    const talk = talkOf('leo', t);
    const look = [-0.6, 0];
    const blink = blinkAt(t, [5.9, 7.6]);
    if (t < 4.4) {
      const st = { power: 1, t, look: [-0.5, 0], blink, talk, mode: 'normal' };
      sprite(c, 'leo_front_blank', leoX, FL - jump, 445, { sx: 1 + sq, sy: 1 - sq, rot: t < 3.75 ? -0.25 * Math.sin(inv(3, 3.75, t) * Math.PI) : 0, face: leoFace('leo_front_blank', st), rim: ['#ffb070', 0.25, 1], refl: jump < 5 ? 0.16 : 0.08, shadow: clamp(1 - jump / 300) * 0.8 });
    } else if (t < 7.05) {
      const st = { power: 1, t, look, blink, talk, mode: t > 6.5 ? 'happy' : 'normal' };
      const bob = Math.abs(Math.sin(t * 4.2)) * 8;
      sprite(c, 'leo_wave_blank', leoX, FL - bob, 452, { sx: 1 + sq, sy: 1 - sq + bob * 0.0015, rot: Math.sin(t * 4.2) * 0.035, face: leoFace('leo_wave_blank', st), rim: ['#ffb070', 0.25, 1], refl: 0.16, shadow: 0.8 });
    } else {
      const pk = inv(7.05, 7.4, t), s = lerp(0.85, 1, E.back(pk));
      const st = { power: 1, t, look: [-0.4, 0], blink, talk, mode: 'happy' };
      sprite(c, 'leo_hero_blank', leoX + 10, FL, 500 * s, { face: leoFace('leo_hero_blank', st), rim: ['#ffb070', 0.25, 1], refl: 0.16, shadow: 0.8 });
      if (pk < 1) glow(c, leoX - 160, FL - 300, 160, 'rgba(255,200,120,0.5)', 1 - pk);
    }
    c.restore();
  }

  // ===================== 3. Golografik Rim
  function colosseum(c, cx, cy, w, t, build) {
    const h = w * 0.36;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(CYAN, 0.85); c.lineWidth = 2.2; c.shadowColor = CYAN; c.shadowBlur = 12;
    const tiers = 4;
    for (let k = 0; k < tiers; k++) {
      const bk = clamp(build * tiers - k);
      if (bk <= 0) break;
      const y0 = cy - k * h / tiers, y1 = y0 - h / tiers;
      const rw = w / 2 * (1 - k * 0.02), rh = w * 0.13;
      c.globalAlpha = bk * (0.7 + 0.3 * noise(t * 12 + k, 3) * 0.5 + 0.15);
      c.beginPath(); c.ellipse(cx, y0, rw, rh, 0, 0, Math.PI * 2 * bk); c.stroke();
      if (k === tiers - 1 || bk < 1) { c.beginPath(); c.ellipse(cx, y1, rw, rh, 0, Math.PI, Math.PI + Math.PI * bk); c.stroke(); }
      // arkalar (old yarim)
      const n = 18;
      for (let i = 0; i < n * bk; i++) {
        const a = Math.PI * (i + 0.5) / n, x = cx - Math.cos(a) * rw, yb = y0 + Math.sin(a) * rh, ah = (y0 - y1) * 0.72, aw = rw * 0.055;
        c.beginPath(); c.moveTo(x - aw, yb); c.lineTo(x - aw, yb - ah * 0.6); c.arc(x, yb - ah * 0.6, aw, Math.PI, 0); c.lineTo(x + aw, yb); c.stroke();
      }
    }
    // skaner chizig'i
    if (build < 1) { const y = cy - build * h; c.globalAlpha = 0.8; c.fillStyle = rgba('#bff8ff', 0.5); c.fillRect(cx - w * 0.55, y - 2, w * 1.1, 4); }
    c.restore();
  }
  function shotHolo(c, t) {
    const k = inv(8.2, 11.6, t);
    const cam = { x: lerp(-40, 40, k), y: 0, z: lerp(1.04, 1.12, E.sine(k)) };
    studio(c, cam, t, { grid: 0.12, coolX: 1200 });
    dust(c, t, 40, '#a8f0ff', 0.4);
    c.save();
    c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-W / 2 - cam.x, -H / 2 - cam.y);
    const FL = 975;
    const on = E.out(inv(8.35, 8.8, t)), build = E.io(inv(8.9, 11.1, t));
    // Kai planshet bilan
    const br = Math.sin(t * 2.1) * 0.006;
    sprite(c, 'kai_point', 620, FL, 700, { sy: 1 + br, rim: ['#5fe0ff', 0.35 * on, 1], refl: 0.15, shadow: 0.8 });
    const tabX = 620 + (150 - 92) * (700 / 288), tabY = FL - 700 + 100 * (700 / 288);
    // nur konusi
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = on * (0.55 + 0.1 * noise(t * 8, 2));
    const g = c.createLinearGradient(tabX, tabY, 1180, 420); g.addColorStop(0, 'rgba(90,230,255,0.55)'); g.addColorStop(1, 'rgba(90,230,255,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(tabX - 10, tabY - 20); c.lineTo(830, 360); c.lineTo(1530, 470); c.lineTo(tabX + 20, tabY + 20); c.closePath(); c.fill();
    c.restore();
    glow(c, tabX, tabY, 140, 'rgba(90,230,255,0.7)', on);
    if (on > 0) colosseum(c, 1180, 560, 620 * (0.85 + 0.15 * on), t, build);
    // golografik zarrachalar
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 50 * on; i++) { const ph = (t * 0.4 + hash(i)) % 1; const x = 880 + hash(i + 3) * 620, y = 620 - ph * 360; c.fillStyle = rgba('#9ff4ff', (1 - ph) * 0.7); c.fillRect(x, y, 3, 3); }
    c.restore();
    // Leo hayratda: yulduz ko'zlar
    const st = { power: 1, t, look: [-0.7, -0.4], blink: blinkAt(t, [9.4]), talk: 0, mode: t > 10.3 ? 'star' : 'normal' };
    const hop = t > 10.3 && t < 10.7 ? Math.sin(inv(10.3, 10.7, t) * Math.PI) * 40 : 0;
    sprite(c, 'leo_hero_blank', 1640, FL - hop, 430, { face: leoFace('leo_hero_blank', st), rim: ['#5fe0ff', 0.3, -1], refl: 0.15, shadow: 0.8 });
    c.restore();
  }

  // ===================== 4. Portal va sarlavha
  function shotPortal(c, t) {
    const k = inv(11.6, 15, t);
    const cam = { x: 0, y: 0, z: lerp(1.0, 1.1, E.in(k)) };
    studio(c, cam, t, { warmX: 960, coolX: 960 });
    const open = E.back(inv(11.65, 12.5, t)), R = 360 * open;
    const px = 960, py = 470;
    c.save();
    c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-W / 2, -H / 2);
    if (R > 1) {
      glow(c, px, py, R * 2.6, 'rgba(255,150,60,0.35)');
      glow(c, px, py, R * 1.6, 'rgba(80,220,255,0.35)');
      c.save(); c.globalCompositeOperation = 'lighter';
      const core = c.createRadialGradient(px, py, 0, px, py, R);
      core.addColorStop(0, 'rgba(255,250,230,0.95)'); core.addColorStop(0.5, 'rgba(120,230,255,0.55)'); core.addColorStop(1, 'rgba(255,140,50,0.0)');
      c.fillStyle = core; c.beginPath(); c.ellipse(px, py, R, R * 1.05, 0, 0, Math.PI * 2); c.fill();
      // spiral qo'llar
      for (let arm = 0; arm < 6; arm++) {
        c.strokeStyle = arm % 2 ? rgba('#ff9a4a', 0.7) : rgba(CYAN, 0.7); c.lineWidth = 5;
        c.beginPath();
        for (let i = 0; i <= 40; i++) { const q = i / 40, a = arm * Math.PI / 3 + t * 3.2 + q * 5.0, rr = R * (1.05 - q * 0.95); c.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr * 1.05); }
        c.stroke();
      }
      // ichkariga tortilgan uchqunlar
      for (let i = 0; i < 120; i++) { const ph = (t * 0.9 + hash(i)) % 1, a = hash(i + 7) * Math.PI * 2 + ph * 2.5, rr = R * 1.6 * (1 - ph); c.fillStyle = rgba(hash(i + 2) < 0.5 ? '#ffd29a' : '#a8f4ff', ph * 0.9); c.fillRect(px + Math.cos(a) * rr, py + Math.sin(a) * rr, 3, 3); }
      c.restore();
    }
    // qahramonlar orqadan, portal tomon yuradi
    const walk = E.in(inv(12.7, 14.0, t));
    const FL = lerp(1010, 830, walk), sK = lerp(1, 0.55, walk);
    const bob = Math.abs(Math.sin(t * 7)) * 6 * (walk > 0 && walk < 1 ? 1 : 0);
    sprite(c, 'kai_back', 760 - walk * 10, FL - bob, 560 * sK, { rim: ['#ffd8a0', 0.55, 1], dark: 0.15, shadow: 0.6 });
    sprite(c, 'leo_back', 1190 - walk * 130, FL + 5 - bob * 0.7, 330 * sK, { rim: ['#ffd8a0', 0.55, -1], dark: 0.1, shadow: 0.6 });
    c.restore();
    // oq chaqnash
    const fl = t < 13.95 ? 0 : Math.max(0, 1 - (t - 13.95) / 0.5);
    const pre = E.in(inv(13.4, 13.95, t));
    c.fillStyle = `rgba(255,248,235,${Math.max(pre * 0.9, fl)})`; c.fillRect(0, 0, W, H);
    // sarlavha
    const tk = inv(14.05, 14.45, t);
    if (tk > 0) {
      c.fillStyle = `rgba(12,8,14,${E.out(tk) * 0.94})`; c.fillRect(0, 0, W, H);
      glow(c, W / 2, 500, 900, 'rgba(255,120,40,0.22)', E.out(tk)); glow(c, W / 2, 620, 600, 'rgba(60,200,255,0.12)', E.out(tk));
      c.save(); c.globalAlpha = E.out(tk); c.textAlign = 'center'; c.textBaseline = 'middle';
      const s = lerp(1.12, 1, E.out(tk));
      c.translate(W / 2, 480); c.scale(s, s);
      c.font = '900 150px Nunito'; c.letterSpacing = '10px';
      c.shadowColor = 'rgba(255,140,50,0.9)'; c.shadowBlur = 40;
      const g = c.createLinearGradient(0, -80, 0, 80); g.addColorStop(0, '#ffe2b0'); g.addColorStop(1, '#ff8a2a');
      c.fillStyle = g; c.fillText('NOX VA KAI', 0, 0);
      c.shadowBlur = 20; c.shadowColor = 'rgba(60,220,255,0.9)';
      c.font = '800 44px Nunito'; c.letterSpacing = '8px'; c.fillStyle = '#bff6ff';
      c.fillText('KEYINGI SARGUZASHT: QADIMGI RIM', 0, 130);
      c.restore(); c.letterSpacing = '0px';
    }
  }

  // ---------- subtitr
  function subtitles(c, t) {
    let L = null; for (const l of TL.lines) if (t >= l.t0 - 0.1 && t <= l.t1 + 0.25) L = l;
    if (!L || t > 14.0) return;
    const a = clamp((t - L.t0 + 0.1) / 0.15) * (1 - clamp((t - L.t1 - 0.05) / 0.2));
    c.save(); c.globalAlpha = a; c.font = '800 46px Nunito'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(L.text).width;
    c.fillStyle = 'rgba(8,6,10,0.6)'; c.beginPath(); c.roundRect(W / 2 - w / 2 - 34, H - 128, w + 68, 76, 38); c.fill();
    const col = L.who === 'kai' ? '#ffffff' : '#7ff0ff';
    c.fillStyle = col; c.fillText(L.text, W / 2, H - 89);
    c.restore();
  }

  function post(c, t, f) {
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const gi = f % 6, key = 'grain' + gi;
    if (!scratch[key]) { const gc = document.createElement('canvas'); gc.width = 640; gc.height = 360; const x = gc.getContext('2d'), d = x.createImageData(640, 360); for (let i = 0; i < d.data.length; i += 4) { const n = 128 + (hash(i * 7 + gi * 99991) - 0.5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); scratch[key] = gc; }
    c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.06; c.drawImage(scratch[key], 0, 0, W, H); c.restore();
    // kadrlar orasidagi tez qorong'i "blink" kesish
    for (const cut of [3.0, 8.2, 11.6]) { const d = Math.abs(t - cut); if (d < 0.12) { c.fillStyle = `rgba(0,0,0,${(1 - d / 0.12) * 0.85})`; c.fillRect(0, 0, W, H); } }
    if (t > 14.6) { c.fillStyle = `rgba(0,0,0,${inv(14.6, 15, t)})`; c.fillRect(0, 0, W, H); }
  }

  function renderFrame(f) {
    const t = f / TL.FPS;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (t < 3.0) shotBoot(ctx, t); else if (t < 8.2) shotTwo(ctx, t); else if (t < 11.6) shotHolo(ctx, t); else shotPortal(ctx, t);
    subtitles(ctx, t);
    post(ctx, t, f);
  }

  G.renderFrame = renderFrame;
  G.ready = Promise.all([
    document.fonts.load('900 150px Nunito'), document.fonts.load('800 46px Nunito'), document.fonts.load('800 46px Nunito', 'o‘g‘'),
    fetch('assets/leo_faces.json').then((r) => r.json()).then((j) => { FACE = j; }),
    ...NAMES.map((n) => new Promise((res, rej) => { const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = rej; im.src = 'assets/hi/' + n + '.png'; })),
  ]).then(() => { renderFrame(0); return { frames: TL.frames, fps: TL.FPS, total: TL.total }; });
})(window);
