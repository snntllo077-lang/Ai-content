// Umumiy yordamchilar: easing, seed'li tasodif, shovqin, rang, chizish.
(function (G) {
  const W = 1920, H = 1080;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const inv = (a, b, x) => clamp((x - a) / (b - a));
  const ease = {
    io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    out: (k) => 1 - Math.pow(1 - k, 3),
    in: (k) => k * k * k,
    sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
    back: (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
    expo: (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
  };
  // deterministik xesh -> [0,1)
  function hash(n) {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  const h2 = (a, b) => hash(Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663));
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // 1D silliq shovqin
  function noise1(x, seed = 0) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return lerp(h2(i, seed), h2(i + 1, seed), u) * 2 - 1;
  }
  function fbm(x, seed = 0) { return noise1(x, seed) * 0.6 + noise1(x * 2.1, seed + 7) * 0.3 + noise1(x * 4.3, seed + 13) * 0.1; }

  function hexToRgb(h) { h = h.replace('#', ''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) { const A = hexToRgb(a), B = hexToRgb(b); return `rgb(${Math.round(lerp(A[0], B[0], k))},${Math.round(lerp(A[1], B[1], k))},${Math.round(lerp(A[2], B[2], k))})`; }
  function rgba(h, a) { const A = hexToRgb(h); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }

  function lg(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function rg(ctx, x, y, r0, r1, stops) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function glow(ctx, x, y, r, color, a = 1) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    ctx.fillStyle = rg(ctx, x, y, 0, r, [[0, color], [1, 'rgba(0,0,0,0)']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); }

  // Offscreen canvas keshi (statik qatlamlar bir marta chiziladi)
  const cache = {};
  function layer(key, w, h, draw) {
    if (!cache[key]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); cache[key] = c; }
    return cache[key];
  }
  function scratch(key, w = W, h = H) {
    if (!cache['s_' + key]) { const c = document.createElement('canvas'); c.width = w; c.height = h; cache['s_' + key] = c; }
    const c = cache['s_' + key]; return c;
  }

  // Kamera: dunyo koordinatasi -> ekran, parallaks
  function camApply(ctx, cam, depth = 1) {
    const s = 1 + (cam.zoom - 1) * depth;
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-W / 2 - cam.x * depth, -H / 2 - cam.y * depth);
  }

  // Shriftlar
  const F = {
    title: (px, w = 900) => `${w} ${px}px Cinzel`,
    ui: (px, w = 800) => `${w} ${px}px Nunito`,
  };

  // Matnni qatorlarga bo'lish
  function wrap(ctx, text, maxW) {
    const words = text.split(' '); const out = []; let cur = '';
    for (const w of words) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; }
    if (cur) out.push(cur); return out;
  }

  G.C = { W, H, clamp, lerp, inv, ease, hash, h2, rng, noise1, fbm, mix, rgba, hexToRgb, lg, rg, rrect, glow, poly, ell, layer, scratch, camApply, F, wrap };
})(window);
