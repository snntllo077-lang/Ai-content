// "He lent his friend one book" — 3D stick-figure Short. 1080x1920 @30fps.
// Every frame is a pure function of its frame number (seeded randomness only).
import * as THREE from '/node_modules/three/build/three.module.js';

const W = 1080, H = 1920, FPS = 30;
const TL = await (await fetch('/timeline.json')).json();
const S = TL.sentences;
const DUR = TL.duration + 0.6;
const wt = (i, k) => S[i].words[k].t0;
const st = (i) => S[i].t0 - 0.06;              // cut lands a hair before the voice

await Promise.all([
  new FontFace('MB', 'url(/web/fonts/montserrat-latin-900-normal.woff2)', { weight: '900' }).load(),
  new FontFace('MX', 'url(/web/fonts/montserrat-latin-800-normal.woff2)', { weight: '800' }).load(),
]).then(fs => fs.forEach(f => document.fonts.add(f)));

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const backOut = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const noise1 = (t, seed = 0) => Math.sin(t * 13.1 + seed) * 0.5 + Math.sin(t * 29.7 + seed * 2.3) * 0.3 + Math.sin(t * 51.3 + seed * 4.1) * 0.2;

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const out = document.createElement('canvas'); out.width = W; out.height = H;
document.body.appendChild(out);
const octx = out.getContext('2d');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 900);
scene.fog = new THREE.Fog(0xcfe9ff, 40, 260);

const grad = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.unique && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...opts }); delete m.unique;
  if (!opts.unique) matCache.set(key, m);
  return m;
}
const BLACK = new THREE.MeshBasicMaterial({ color: 0x111111 });
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.BackSide });
function mesh(geo, m, { cast = true, recv = false, outline = 0 } = {}) {
  const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv;
  if (outline) { const h = new THREE.Mesh(geo, OUTLINE); h.scale.setScalar(1 + outline); o.add(h); }
  return o;
}
function box(w, h, d, color, o = {}) { return mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'object' ? color : mat(color), o); }
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { c, g, draw }; return t;
}
function redraw(t, ...args) { const { c, g, draw } = t.userData; g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, ...args); t.needsUpdate = true; }
function fitText(g, txt, x, y, maxW, size, font = 'MB') {
  let s = size; g.font = `900 ${s}px ${font}`;
  while (g.measureText(txt).width > maxW && s > 8) { s -= 2; g.font = `900 ${s}px ${font}`; }
  g.fillText(txt, x, y); return s;
}

// ---------- lights & sky ----------
const hemi = new THREE.HemisphereLight(0xdff1ff, 0x6c8a4a, 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 });
scene.add(sun, sun.target);
function aimSun(x, y, z, dir = V(-0.55, 1, 0.65)) { sun.target.position.set(x, y, z); sun.position.set(x, y, z).addScaledVector(dir.normalize(), 30); sun.target.updateMatrixWorld(); }

const skyU = { top: { value: new THREE.Color(0x3d8bff) }, bot: { value: new THREE.Color(0xd6eeff) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vp; void main(){ vp=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vp; void main(){ float h=clamp(vp.y*1.6+0.08,0.,1.); gl_FragColor=vec4(mix(bot,top,pow(h,0.8)),1.); }',
}));
scene.add(sky);
function setSky(top, bot) { skyU.top.value.set(top); skyU.bot.value.set(bot); scene.fog.color.set(bot); }

// ---------- textures ----------
function drawDragon(g, cx, cy, s) {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineWidth = 6; g.strokeStyle = '#111';
  g.fillStyle = '#2fbf5b';
  g.beginPath(); g.moveTo(-20, -10); g.lineTo(-95, -95); g.lineTo(-40, -30); g.lineTo(-120, -40); g.closePath(); g.fill(); g.stroke(); // wing
  g.beginPath(); g.ellipse(0, 20, 70, 55, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // body
  g.beginPath(); g.moveTo(-60, 40); g.quadraticCurveTo(-140, 90, -150, 20); g.lineWidth = 14; g.stroke(); g.lineWidth = 6;
  g.beginPath(); g.ellipse(55, -45, 42, 36, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // head
  g.fillStyle = '#fff'; g.beginPath(); g.arc(62, -55, 11, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.arc(65, -55, 5, 0, 7); g.fill();
  g.fillStyle = '#e8e8e8'; // sneeze cloud
  [[120, -40, 22], [150, -55, 18], [148, -22, 16], [178, -38, 14]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); });
  g.restore();
}
// state: {strike:0..1, jake:0..1, sticker:bool, sign:0..1}
function drawCover(g, w, h, st = {}) {
  g.fillStyle = '#e0452f'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f7c948'; g.fillRect(24, 24, w - 48, h - 48);
  g.fillStyle = '#e0452f'; g.fillRect(40, 40, w - 80, h - 80);
  g.textAlign = 'center'; g.fillStyle = '#fff8e0';
  fitText(g, 'THE DRAGON', w / 2, 150, w - 110, 74); fitText(g, 'WHO SNEEZED', w / 2, 230, w - 110, 74);
  drawDragon(g, w / 2 - 20, 420, 1.25);
  g.fillStyle = '#fff8e0'; g.font = '900 52px MB'; g.fillText('by R. FLINT', w / 2, 640);
  if (st.strike) {
    g.strokeStyle = '#d01818'; g.lineWidth = 16; g.lineCap = 'round';
    const x0 = w / 2 - 150, x1 = w / 2 + 150, p = clamp(st.strike);
    for (let k = 0; k < 2; k++) { const pp = clamp(p * 2 - k); if (!pp) continue; g.beginPath(); g.moveTo(x0, 615 + k * 18); g.lineTo(lerp(x0, x1, pp), 630 - k * 10); g.stroke(); }
  }
  if (st.jake) {
    g.save(); g.translate(w / 2 + 40, 575); g.rotate(-0.18); g.fillStyle = '#1446d8';
    g.font = '900 64px MX'; const t = 'JAKE!'; const tw = g.measureText(t).width;
    g.beginPath(); g.rect(-tw / 2 - 4, -70, (tw + 8) * clamp(st.jake), 100); g.clip(); g.textAlign = 'center'; g.fillText(t, 0, 0); g.restore();
  }
  if (st.sticker) {
    g.fillStyle = '#ffd400'; g.strokeStyle = '#111'; g.lineWidth = 5;
    g.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r = k % 2 ? 62 : 74; g.lineTo(w - 92 + Math.cos(a) * r, 104 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#111'; g.font = '900 40px MB'; g.fillText('#1', w - 92, 104); g.font = '900 15px MB'; g.fillText('BESTSELLER', w - 92, 126);
  }
  if (st.sign) {
    g.save(); g.strokeStyle = '#1446d8'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
    const p = clamp(st.sign), N = 60; g.beginPath();
    for (let k = 0; k <= N * p; k++) { const u = k / N; const x = w / 2 - 170 + u * 340; const y = 690 - 20 + Math.sin(u * 40) * 22 * Math.sin(u * 7 + 1) - u * 30; k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.restore();
  }
}
const COVER_W = 512, COVER_H = 712;
const coverTom = canvasTex(COVER_W, COVER_H, (g, w, h) => drawCover(g, w, h));
const coverJake = canvasTex(COVER_W, COVER_H, (g, w, h) => drawCover(g, w, h, { strike: 1, jake: 1, sticker: 1 }));
const coverLive = canvasTex(COVER_W, COVER_H, (g, w, h, s = {}) => drawCover(g, w, h, s));

function drawStick2D(g, x, y, s, cap) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 12; g.strokeStyle = '#111'; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 60); g.lineTo(0, 230); g.moveTo(0, 230); g.lineTo(-50, 360); g.moveTo(0, 230); g.lineTo(50, 360);
  g.moveTo(0, 110); g.lineTo(-70, 150); g.lineTo(30, 165); g.moveTo(0, 110); g.lineTo(70, 150); g.lineTo(-30, 175); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill(); g.lineWidth = 8; g.stroke();
  g.fillStyle = cap; g.beginPath(); g.arc(0, -4, 72, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
  g.fillRect(0, -10, 95, 14); g.strokeRect(0, -10, 95, 14);
  g.fillStyle = '#111'; g.beginPath(); g.arc(-22, 18, 8, 0, 7); g.arc(24, 18, 8, 0, 7); g.fill();
  g.lineWidth = 7; g.beginPath(); g.arc(0, 30, 28, 0.2, Math.PI - 0.2); g.stroke(); // smug smile
  g.beginPath(); g.moveTo(-36, 0); g.lineTo(-10, 6); g.moveTo(36, 0); g.lineTo(10, 6); g.stroke();
  g.restore();
}
const billboardTex = canvasTex(1600, 800, (g, w, h) => {
  g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 18; k++) { g.fillStyle = k % 2 ? '#ffc21a' : '#ffd23f'; g.beginPath(); g.moveTo(1150, 420); const a = k / 18 * Math.PI * 2; g.lineTo(1150 + Math.cos(a) * 1400, 420 + Math.sin(a) * 1400); g.lineTo(1150 + Math.cos(a + 0.35) * 1400, 420 + Math.sin(a + 0.35) * 1400); g.fill(); }
  g.save(); g.translate(130, 90); g.rotate(-0.06); g.drawImage(coverJake.userData.c, 0, 0, 440, 612); g.lineWidth = 10; g.strokeRect(0, 0, 440, 612); g.restore();
  drawStick2D(g, 1260, 250, 1.05, '#e23b3b');
  g.textAlign = 'left'; g.fillStyle = '#111';
  fitText(g, 'JAKE', 640, 250, 420, 230);
  g.fillStyle = '#e0452f'; fitText(g, '#1 BESTSELLING', 650, 360, 470, 70); fitText(g, 'AUTHOR', 650, 440, 470, 70);
  g.fillStyle = '#111'; fitText(g, '"A TOTAL ORIGINAL!"', 650, 560, 470, 46);
  g.font = '800 30px MX'; g.fillText('— Jake', 650, 610);
});
const calTex = (day, col) => canvasTex(512, 600, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, 150);
  g.fillStyle = '#fff'; g.textAlign = 'center'; fitText(g, day, w / 2, 110, w - 40, 96);
  g.fillStyle = '#222'; g.font = '900 300px MB'; g.fillText(day === 'MONDAY' ? '13' : '14', w / 2, 460);
  g.lineWidth = 12; g.strokeStyle = '#111'; g.strokeRect(6, 6, w - 12, h - 12);
});
const calMon = calTex('MONDAY', '#e23b3b'), calTue = calTex('TUESDAY', '#2f6fe0');
const phoneTex = canvasTex(256, 480, (g, w, h) => {
  g.fillStyle = '#1b2236'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = '900 34px MB'; g.fillText('JAKE', w / 2, 140); g.font = '800 22px MX'; g.fillText('calling...', w / 2, 180);
  g.fillStyle = '#e23b3b'; g.beginPath(); g.arc(w / 2, 380, 40, 0, 7); g.fill();
});
const windowsTex = (c1, c2) => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(20 + i * 60, 20 + j * 60, 40, 44); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const signTex = (txt, bg, fg, w = 1024, h = 256) => canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, txt, w / 2, h / 2 + 6, w - 60, h * 0.62); g.lineWidth = 14; g.strokeStyle = '#111'; g.strokeRect(7, 7, w - 14, h - 14); });

// ---------- props ----------
function makeBook(tex, size = 1) {
  const page = mat(0xfff3d6), spine = mat(0xb8321f);
  const front = new THREE.MeshToonMaterial({ map: tex, gradientMap: grad });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.36 * size, 0.5 * size, 0.08 * size), [page, spine, page, page, front, spine]);
  b.castShadow = true; return b;
}
function makePhone() { const g = new THREE.Group(); const b = box(0.12, 0.22, 0.025, 0x222222); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.19), new THREE.MeshBasicMaterial({ map: phoneTex })); s.position.z = 0.014; b.add(s); g.add(b); return g; }
function makeBill() { const t = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#7cc576'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2d6b2a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#2d6b2a'; g.textAlign = 'center'; g.font = '900 64px MB'; g.fillText('$20', w / 2, 88); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); return m; }

// ---------- stick figure ----------
const capsule = (len, r = 0.055) => { const g = new THREE.CapsuleGeometry(r, len, 4, 10); g.translate(0, -len / 2, 0); return g; };
function makeStick(capColor, opts = {}) {
  const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = 0.96; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const body = mesh(capsule(0.62, 0.065), BLACK); body.rotation.x = Math.PI; torso.add(body);
  const headPivot = new THREE.Group(); headPivot.position.y = 0.66; torso.add(headPivot);
  const headMat = mat(0xffffff, { unique: true });
  const head = mesh(new THREE.SphereGeometry(0.34, 32, 20), headMat, { outline: 0.06 }); head.position.y = 0.36; headPivot.add(head);
  const face = new THREE.Group(); face.position.z = 0.0; head.add(face);
  const eye = new THREE.SphereGeometry(0.048, 12, 10);
  const eyeL = mesh(eye, BLACK, { cast: false }), eyeR = mesh(eye, BLACK, { cast: false });
  eyeL.position.set(0.115, 0.05, 0.305); eyeR.position.set(-0.115, 0.05, 0.305); face.add(eyeL, eyeR);
  const browG = new THREE.BoxGeometry(0.14, 0.03, 0.03);
  const browL = mesh(browG, BLACK, { cast: false }), browR = mesh(browG, BLACK, { cast: false });
  browL.position.set(0.115, 0.17, 0.3); browR.position.set(-0.115, 0.17, 0.3); face.add(browL, browR);
  const smile = mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 20, Math.PI), BLACK, { cast: false }); smile.rotation.z = Math.PI; smile.position.set(0, -0.06, 0.3);
  const frown = mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 20, Math.PI), BLACK, { cast: false }); frown.position.set(0, -0.17, 0.3);
  const open = mesh(new THREE.SphereGeometry(0.1, 16, 12), BLACK, { cast: false }); open.scale.set(1, 1.15, 0.35); open.position.set(0, -0.12, 0.29);
  const grin = mesh(new THREE.CircleGeometry(0.13, 20, Math.PI, Math.PI), BLACK, { cast: false }); grin.position.set(0, -0.07, 0.336); grin.rotation.x = -0.15;
  const flat = mesh(new THREE.BoxGeometry(0.16, 0.025, 0.03), BLACK, { cast: false }); flat.position.set(0, -0.13, 0.3);
  face.add(smile, frown, open, grin, flat);
  const mouths = { smile, frown, open, grin, flat };
  // cap
  const capM = mat(capColor);
  const cap = mesh(new THREE.SphereGeometry(0.355, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), capM, { outline: 0.04 });
  cap.rotation.x = -0.25; cap.position.y = 0.04; head.add(cap);
  const brim = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24, 1, false, -Math.PI / 2, Math.PI), capM, { outline: 0.05 });
  brim.position.set(0, 0.12, 0.24); brim.rotation.x = -0.18; brim.scale.z = 1.4; head.add(brim);
  // extras
  const beard = mesh(new THREE.ConeGeometry(0.26, 0.7, 16), mat(0x3a3a3a)); beard.rotation.x = Math.PI; beard.position.set(0, -0.42, 0.12); beard.visible = false; head.add(beard);
  const stache = mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), BLACK); stache.position.set(0, -0.06, 0.33); stache.visible = !!opts.stache; face.add(stache);
  // limbs
  const limb = (parent, x, y, l1, l2, endR) => {
    const a = new THREE.Group(); a.position.set(x, y, 0); parent.add(a);
    a.add(mesh(capsule(l1), BLACK));
    const b = new THREE.Group(); b.position.y = -l1; a.add(b); b.add(mesh(capsule(l2), BLACK));
    const end = mesh(new THREE.SphereGeometry(endR, 12, 10), BLACK); end.position.y = -l2; b.add(end);
    return { a, b, end };
  };
  const armL = limb(torso, 0.06, 0.6, 0.38, 0.36, 0.075), armR = limb(torso, -0.06, 0.6, 0.38, 0.36, 0.075);
  const legL = limb(hips, 0.08, 0, 0.46, 0.46, 0.07), legR = limb(hips, -0.08, 0, 0.46, 0.46, 0.07);
  for (const l of [legL, legR]) { l.end.scale.set(1.2, 0.7, 2.1); l.end.position.z = 0.06; }
  // held items: each hand can show a book / phone / bill
  const held = {};
  for (const [side, arm] of [['L', armL], ['R', armR]]) {
    const bk = makeBook(coverTom); bk.position.set(0, -0.12, 0.08); bk.rotation.set(-1.2, 0, 0); bk.visible = false; arm.end.add(bk);
    const bj = makeBook(coverJake); bj.position.copy(bk.position); bj.rotation.copy(bk.rotation); bj.visible = false; arm.end.add(bj);
    const ph = makePhone(); ph.position.set(0, -0.04, 0.06); ph.visible = false; arm.end.add(ph);
    const bill = makeBill(); bill.position.set(0, -0.08, 0.1); bill.rotation.set(-1.2, 0, 0); bill.visible = false; arm.end.add(bill);
    held[side] = { book: bk, jbook: bj, phone: ph, bill };
  }
  const ch = { root, hips, torso, headPivot, head, headMat, eyeL, eyeR, browL, browR, mouths, armL, armR, legL, legR, beard, held, cap };
  return ch;
}
// pose: {x,z,ry,y,lean,side, hx,hy,hz, aL:[sw,out,el], aR, lL:[sw,kn], lR, mouth, brow, eyes, eyeL, eyeR, red, hold:{L:'book'|..}}
function pose(ch, p) {
  ch.root.position.set(p.x ?? 0, p.gy ?? 0, p.z ?? 0); ch.root.rotation.set(0, p.ry ?? 0, 0);
  ch.root.scale.setScalar(p.scale ?? 1);
  ch.hips.position.y = 0.96 + (p.y ?? 0);
  ch.torso.rotation.set(p.lean ?? 0, p.twist ?? 0, p.side ?? 0);
  ch.headPivot.rotation.set(p.hx ?? 0, p.hy ?? 0, p.hz ?? 0);
  const arm = (a, v, s) => { v = v || [0, 0.12, 0]; a.a.rotation.set(-v[0], 0, s * v[1]); a.b.rotation.set(-v[2], 0, 0); };
  arm(ch.armL, p.aL, 1); arm(ch.armR, p.aR, -1);
  const leg = (l, v) => { v = v || [0, 0]; l.a.rotation.set(-v[0], 0, 0); l.b.rotation.set(v[1], 0, 0); };
  leg(ch.legL, p.lL); leg(ch.legR, p.lR);
  for (const k in ch.mouths) ch.mouths[k].visible = k === (p.mouth || 'smile');
  const br = p.brow ?? 0; ch.browL.rotation.z = br; ch.browR.rotation.z = -br;
  ch.browL.position.y = ch.browR.position.y = 0.17 + (p.browY ?? 0) - Math.abs(br) * 0.04;
  const e = p.eyes ?? 1; ch.eyeL.scale.set(p.eyeS ?? 1, p.eyeL ?? e, 1); ch.eyeR.scale.set(p.eyeS ?? 1, p.eyeR ?? e, 1);
  ch.eyeL.scale.multiplyScalar(1); ch.headMat.color.setRGB(1, 1 - (p.red ?? 0) * 0.55, 1 - (p.red ?? 0) * 0.6);
  ch.beard.visible = (p.beard ?? 0) > 0.01; ch.beard.scale.set(lerp(0.4, 1, p.beard ?? 0), p.beard ?? 0.01, lerp(0.4, 1, p.beard ?? 0));
  for (const s of ['L', 'R']) for (const k in ch.held[s]) ch.held[s][k].visible = p.hold?.[s] === k;
  ch.root.visible = p.visible ?? true;
}
const blink = (t, seed = 0) => { const c = (t + seed * 1.7) % 3.1; return c < 0.12 ? 0.15 : 1; };
const IDLE = (t, s = 0) => ({ y: Math.sin(t * 3 + s) * 0.012, aL: [0.05, 0.16 + Math.sin(t * 2 + s) * 0.03, 0.15], aR: [0.05, 0.16 + Math.sin(t * 2 + s + 1) * 0.03, 0.15], eyes: blink(t, s) });
function WALK(t, f = 1.6, amp = 0.55) {
  const ph = t * f * Math.PI * 2, s = Math.sin(ph);
  return { y: -Math.abs(Math.cos(ph)) * 0.05 + 0.02, lL: [s * amp, Math.max(0, -Math.cos(ph)) * 0.9 * amp + 0.1], lR: [-s * amp, Math.max(0, Math.cos(ph)) * 0.9 * amp + 0.1], aL: [-s * amp * 0.9, 0.15, 0.35], aR: [s * amp * 0.9, 0.15, 0.35], eyes: blink(t) };
}
function RUN(t) { const p = WALK(t, 2.8, 0.95); p.lean = 0.35; p.aL[2] = 1.5; p.aR[2] = 1.5; p.y -= 0.03; return p; }
const M = (...ps) => Object.assign({}, ...ps);

const tom = makeStick(0x2f7df6), jake = makeStick(0xe23b3b), villain = makeStick(0x7a3fc4, { stache: true });
scene.add(tom.root, jake.root, villain.root);
const fans = []; { const cols = [0x2ec4b6, 0xff9f1c, 0x9b5de5, 0xf15bb5, 0x00bbf9, 0x8ac926, 0xffca3a]; for (let i = 0; i < 7; i++) { const f = makeStick(cols[i]); fans.push(f); scene.add(f.root); } }

// ---------- worlds ----------
const worlds = {};
function world(name, x) { const g = new THREE.Group(); g.position.x = x; scene.add(g); worlds[name] = g; return g; }
const groundMat = mat(0x7cc456, { unique: true });
const foliageMat = mat(0x3fa34d, { unique: true });
function tree(g, x, z, s = 1) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
  const tr = mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 8), mat(0x8a5a32)); tr.position.y = 0.8; t.add(tr);
  const f1 = mesh(new THREE.IcosahedronGeometry(1.3, 0), foliageMat, { outline: 0.03 }); f1.position.y = 2.4; t.add(f1);
  const f2 = mesh(new THREE.IcosahedronGeometry(0.9, 0), foliageMat, { outline: 0.03 }); f2.position.set(0.5, 3.2, 0.2); t.add(f2);
  g.add(t); return t;
}
function house(g, x, z, wall, roof) {
  const h = new THREE.Group(); h.position.set(x, 0, z); g.add(h);
  const b = box(7, 4, 6, wall, { outline: 0.006, recv: true }); b.position.y = 2; h.add(b);
  const r = mesh(new THREE.ConeGeometry(5.6, 2.6, 4), mat(roof), { outline: 0.01 }); r.rotation.y = Math.PI / 4; r.scale.z = 0.8; r.position.y = 5.3; h.add(r);
  const d = box(1.2, 2.2, 0.12, 0x7a4a2a); d.position.set(0, 1.1, 3.02); h.add(d);
  const knob = box(0.1, 0.1, 0.1, 0xf7c948); knob.position.set(0.4, 1.1, 3.1); h.add(knob);
  for (const sx of [-2.3, 2.3]) { const w = box(1.4, 1.2, 0.1, 0xbfe6ff); w.position.set(sx, 2.3, 3.02); h.add(w); const fr = box(1.6, 1.4, 0.06, 0xffffff); fr.position.set(sx, 2.3, 2.99); h.add(fr); }
  const porch = box(4, 0.3, 1.6, 0xb07a4a, { recv: true }); porch.position.set(0, 0.15, 3.8); h.add(porch);
  return h;
}
// STREET (x = 0)
const street = world('street', 0);
{ const gr = mesh(new THREE.PlaneGeometry(400, 400), groundMat, { cast: false, recv: true }); gr.rotation.x = -Math.PI / 2; street.add(gr);
  const road = box(400, 0.04, 5, 0x55575e, { recv: true, cast: false }); road.position.set(0, 0.02, 7); street.add(road);
  for (let i = -40; i < 40; i++) { const l = box(1.4, 0.05, 0.18, 0xffffff, { cast: false }); l.position.set(i * 3, 0.04, 7); street.add(l); }
  const walk = box(400, 0.08, 1.6, 0xd9d4c7, { recv: true, cast: false }); walk.position.set(0, 0.04, 3.6); street.add(walk);
  house(street, 0, -4, 0x8fc4ff, 0x2a4f9e); house(street, 14, -4, 0xffb3a1, 0x9e2a2a); house(street, -14, -4, 0xfff0a8, 0x5b8f3a);
  const r = rng(7); for (let i = 0; i < 16; i++) { const x = -60 + i * 8 + r() * 3; if (Math.abs(x) < 4 || Math.abs(x - 14) < 4.5 || Math.abs(x + 14) < 4.5) continue; tree(street, x, -3 - r() * 4, 0.9 + r() * 0.4); }
  for (let i = 0; i < 12; i++) tree(street, -50 + i * 9 + r() * 4, 12 + r() * 6, 1 + r() * 0.5);
  for (let i = -30; i < 30; i++) { const p = box(0.12, 0.8, 0.12, 0xffffff); p.position.set(i * 0.7, 0.4, 2.6); if (Math.abs(i * 0.7) > 0.9 && Math.abs(i * 0.7 - 14) > 0.9) street.add(p); }
  const rail = box(42, 0.1, 0.08, 0xffffff); rail.position.set(0, 0.62, 2.6); street.add(rail);
}
const chair = new THREE.Group(); { const s = box(0.7, 0.1, 0.7, 0x9e5a2a); s.position.y = 0.55; chair.add(s); const bk = box(0.7, 0.8, 0.1, 0x9e5a2a); bk.position.set(0, 0.95, -0.32); chair.add(bk); for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) { const l = box(0.08, 0.55, 0.08, 0x7a4a2a); l.position.set(a, 0.27, b); chair.add(l); } chair.position.set(1.4, 0.3, -0.4); street.add(chair); }
const calA = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.35), new THREE.MeshBasicMaterial({ map: calMon, side: THREE.DoubleSide }));
const calB = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.35), new THREE.MeshBasicMaterial({ map: calTue }));
const calPivot = new THREE.Group(); calPivot.add(calA); calA.position.y = -1.175; const calGrp = new THREE.Group(); calGrp.add(calPivot, calB); calB.position.set(0, -1.175, -0.01); calPivot.position.y = 1.175; scene.add(calGrp);
const tumble = new THREE.Group(); { const r = rng(5); for (let i = 0; i < 14; i++) { const t = mesh(new THREE.TorusGeometry(0.45 + r() * 0.12, 0.022, 5, 18), mat(0x9a6a34)); t.rotation.set(r() * 6, r() * 6, r() * 6); tumble.add(t); } } scene.add(tumble);
// CITY (x = 200)
const city = world('city', 200);
{ const gr = mesh(new THREE.PlaneGeometry(400, 400), mat(0x9aa0a6), { cast: false, recv: true }); gr.rotation.x = -Math.PI / 2; city.add(gr);
  const road = box(400, 0.04, 7, 0x44464c, { recv: true, cast: false }); road.position.set(0, 0.02, 6); city.add(road);
  for (let i = -40; i < 40; i++) { const l = box(1.6, 0.05, 0.2, 0xffd400, { cast: false }); l.position.set(i * 3.5, 0.05, 6); city.add(l); }
  const r = rng(11); const cols = [['#e8d6b8', '#5b8bd6'], ['#c9d7e8', '#2b3b55'], ['#f2b8a0', '#5b6fa8'], ['#bfe3c8', '#365a75'], ['#e0c6f0', '#4a4a7a']];
  for (let i = 0; i < 24; i++) { const [c1, c2] = cols[i % 5]; const hgt = 8 + r() * 16, wd = 6 + r() * 3; const t = windowsTex(c1, c2); t.repeat.set(wd / 3, hgt / 3);
    const b = mesh(new THREE.BoxGeometry(wd, hgt, 6), new THREE.MeshToonMaterial({ map: t, gradientMap: grad }), { recv: true }); const x = -70 + i * 8 + r() * 2; if (Math.abs(x) < 9) continue; b.position.set(x, hgt / 2, -8 - r() * 4); city.add(b); }
  for (let i = -6; i < 7; i++) { const p = mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 8), mat(0x333333)); p.position.set(i * 9 + 4, 2.25, 2.4); city.add(p); const l = box(0.9, 0.25, 0.35, 0x333333); l.position.set(i * 9 + 4, 4.5, 2.7); city.add(l); }
  // billboard
  const bb = new THREE.Group(); bb.position.set(0, 0, -9); city.add(bb);
  for (const x of [-4, 4]) { const p = box(0.5, 8, 0.5, 0x5a5f66); p.position.set(x, 4, -0.3); bb.add(p); }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshBasicMaterial({ map: billboardTex })); board.position.set(0, 12, 0); bb.add(board);
  const frame = box(16.6, 8.6, 0.4, 0x22252b); frame.position.set(0, 12, -0.25); bb.add(frame);
  const catwalk = box(16, 0.15, 1.2, 0x5a5f66); catwalk.position.set(0, 7.8, 0.4); bb.add(catwalk);
}
// STORE exterior (x = 400)
const storeX = world('storeX', 400);
const doorL = new THREE.Group(), doorR = new THREE.Group();
{ const gr = mesh(new THREE.PlaneGeometry(400, 400), mat(0x9aa0a6), { cast: false, recv: true }); gr.rotation.x = -Math.PI / 2; storeX.add(gr);
  const f = box(16, 9, 1, 0x3b6e8f, { recv: true }); f.position.set(0, 4.5, -3); storeX.add(f);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.2), new THREE.MeshBasicMaterial({ map: signTex('BOOKS', '#f7c948', '#7a2b16') })); sign.position.set(0, 7.2, -2.45); storeX.add(sign);
  for (const x of [-5, 5]) { const w = box(4, 3.4, 0.1, 0xbfe6ff); w.position.set(x, 2.6, -2.45); storeX.add(w); const r = rng(x + 50); for (let i = 0; i < 9; i++) { const bk = box(0.35, 0.5 + r() * 0.2, 0.1, [0xe23b3b, 0x2f7df6, 0xf7c948, 0x2fbf5b][i % 4]); bk.position.set(x - 1.6 + i * 0.4, 1.3, -2.38); storeX.add(bk); } }
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.1), new THREE.MeshBasicMaterial({ map: signTex('SIGNING TODAY: JAKE', '#e23b3b', '#fff') })); banner.position.set(0, 5.0, -2.44); storeX.add(banner);
  for (const [d, s] of [[doorL, 1], [doorR, -1]]) { d.position.set(-1.2 * s, 0, -2.4); const p = box(1.2, 3, 0.12, 0x8a5a32); p.position.x = 0.6 * s; d.add(p); const gl = box(0.7, 1.6, 0.14, 0xbfe6ff); gl.position.set(0.6 * s, 1.9 - 0.3, 0); d.add(gl); p.position.y = 1.5; storeX.add(d); }
  const r = rng(3); for (let i = 0; i < 6; i++) tree(storeX, -26 + i * 10 + r() * 2, -6, 1);
}
// STORE interior (x = 600)
const storeI = world('storeI', 600);
const tableBook = makeBook(coverLive, 2.2); tableBook.rotation.x = -Math.PI / 2; tableBook.position.set(0, 1.08, -2.7); storeI.add(tableBook);
{ const fl = mesh(new THREE.PlaneGeometry(60, 60), mat(0xc49a6c), { cast: false, recv: true }); fl.rotation.x = -Math.PI / 2; storeI.add(fl);
  const back = box(30, 8, 0.4, 0xf2e3c6, { recv: true }); back.position.set(0, 4, -7); storeI.add(back);
  const side = box(0.4, 8, 30, 0xe9d6b2, { recv: true }); side.position.set(-8, 4, 3); storeI.add(side);
  const r = rng(21); const bc = [0xe23b3b, 0x2f7df6, 0xf7c948, 0x2fbf5b, 0x9b5de5, 0xff9f1c];
  for (let s = 0; s < 4; s++) { const shelf = box(12, 0.12, 0.9, 0x8a5a32); shelf.position.set(0, 1 + s * 1.4, -6.4); storeI.add(shelf);
    let x = -5.8; while (x < 5.8) { const w = 0.15 + r() * 0.12, h = 0.7 + r() * 0.4; const b = box(w, h, 0.6, bc[Math.floor(r() * 6)]); b.position.set(x + w / 2, 1.06 + s * 1.4 + h / 2, -6.4); storeI.add(b); x += w + 0.02; } }
  for (let s = 0; s < 4; s++) { const shelf = box(0.9, 0.12, 12, 0x8a5a32); shelf.position.set(-7.4, 1 + s * 1.4, 2); storeI.add(shelf); let z = -3.8; while (z < 7.8) { const w = 0.15 + r() * 0.12, h = 0.7 + r() * 0.4; const b = box(0.6, h, w, bc[Math.floor(r() * 6)]); b.position.set(-7.4, 1.06 + s * 1.4 + h / 2, z + w / 2); storeI.add(b); z += w + 0.02; } }
  const table = box(3.4, 0.1, 1.5, 0xffffff); table.position.set(0, 1.0, -2.9); storeI.add(table);
  const cloth = box(3.45, 0.95, 1.55, 0xe23b3b); cloth.position.set(0, 0.5, -2.9); storeI.add(cloth);
  for (let i = 0; i < 5; i++) { const st = makeBook(coverJake, 1.4); st.rotation.x = -Math.PI / 2; st.rotation.z = (i % 2 - 0.5) * 0.1; st.position.set(-1.15, 1.1 + i * 0.12, -2.9); storeI.add(st); }
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.4), new THREE.MeshBasicMaterial({ map: signTex('MEET JAKE — #1 AUTHOR', '#ffd23f', '#111') })); ban.position.set(0, 5.6, -6.7); storeI.add(ban);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: billboardTex })); poster.position.set(-7.15, 3.6, -1.5); poster.rotation.y = Math.PI / 2; storeI.add(poster);
}
const pen = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), mat(0x1446d8)); scene.add(pen);
// STUDIO (x = 800)
const studio = world('studio', 800);
const bookA = makeBook(coverTom, 5), bookB = makeBook(coverJake, 5);
{ const fl = mesh(new THREE.CircleGeometry(8, 48), mat(0x2a2140), { cast: false, recv: true }); fl.rotation.x = -Math.PI / 2; studio.add(fl);
  const ring = mesh(new THREE.RingGeometry(7.8, 8.2, 64), new THREE.MeshBasicMaterial({ color: 0xffd23f }), { cast: false }); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; studio.add(ring);
  studio.add(bookA, bookB);
}

function showWorld(name) { for (const k in worlds) worlds[k].visible = k === name; calGrp.visible = false; tumble.visible = false; pen.visible = false; for (const f of fans) f.root.visible = false; villain.root.visible = false; tom.root.visible = jake.root.visible = false; chair.visible = name === 'street'; }
function setSeason(u) { // u in 0..1 over a year: green -> orange -> white -> green
  const k = [[0x7cc456, 0x3fa34d], [0xc9b458, 0xe08a2e], [0xf4f7fb, 0xe6eef7], [0x7cc456, 0x3fa34d]];
  const x = clamp(u) * 3, i = Math.min(2, Math.floor(x)), f = ease(x - i);
  groundMat.color.set(k[i][0]).lerp(new THREE.Color(k[i + 1][0]), f); foliageMat.color.set(k[i][1]).lerp(new THREE.Color(k[i + 1][1]), f);
}
function daylight() { setSky(0x3d8bff, 0xd6eeff); hemi.intensity = 1.6; sun.intensity = 2.6; sun.color.set(0xfff4e0); setSeason(0); scene.fog.near = 40; scene.fog.far = 260; }

// ---------- camera ----------
let shake = 0;
function cam(p, l, fov = 50, roll = 0) {
  camera.position.copy(p); camera.fov = fov; camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.lookAt(l);
  camera.updateProjectionMatrix();
}
function camLerp(t, p0, p1, l0, l1, f0 = 50, f1 = f0, e = ease) { const u = e(t); cam(p0.clone().lerp(p1, u), l0.clone().lerp(l1, u), lerp(f0, f1, u)); }
const punch = (lt, amt = 9, d = 0.22) => amt * (1 - easeOut(lt / d));

// ---------- cues (audio) & overlay pops ----------
const cues = []; const cue = (t, name, gain = 1) => cues.push({ t: +t.toFixed(3), name, gain });
const pops = []; const pop = (t0, t1, text, o = {}) => pops.push({ t0, t1, text, ...o });

// ---------- shots ----------
const shots = [];
function shot(t0, fn, sfx = 'whoosh') { shots.push({ t0, fn }); if (sfx) cue(t0, sfx, 0.7); }
const X0 = 0;
// 0a — the hand-over
shot(0, (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0);
  const grab = clamp((lt - 1.0) / 0.25);
  pose(tom, M(IDLE(lt), { x: -0.85, z: 0.6, ry: Math.PI / 2, aR: [lerp(1.35, 0.3, grab), 0.1, 0.2], hold: { R: grab < 1 ? 'book' : null }, mouth: 'smile' }));
  pose(jake, M(IDLE(lt, 2), { x: 0.85, z: 0.6, ry: -Math.PI / 2, aL: [grab ? 1.0 : 0.6 + lt * 0.3, 0.12, grab ? 1.2 : 0.3], hold: { L: grab ? 'book' : null }, mouth: grab ? 'grin' : 'smile', brow: grab * 0.25, lean: grab * -0.08 }));
  camLerp(lt / 2.0, V(0.6, 1.5, 6.2), V(0.2, 1.5, 4.1), V(0, 1.45, 0.4), V(0, 1.55, 0.5), 46 + punch(lt), 44);
}, null);
cue(1.0, 'grab', 0.8);
// 0b — evil close-up
shot(wt(0, 6) - 0.05, (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0);
  const turn = easeOut(lt / 0.25);
  pose(tom, M(IDLE(lt), { x: -0.85, z: 0.6, ry: Math.PI / 2 }));
  pose(jake, M(IDLE(lt, 2), { x: 0.85, z: 0.6, ry: lerp(-Math.PI / 2, -0.15, turn), aL: [0.75, 0.3, 0.9], aR: [0.8, 0.35, 1.2], hold: { L: 'book' }, mouth: 'grin', brow: 0.45, eyes: 0.6, lean: 0.12, hz: Math.sin(lt * 8) * 0.04 }));
  setSky(0x7a2b3a, 0xf0a07a); hemi.intensity = 1.1;
  camLerp(lt / 1.3, V(1.0, 2.1, 3.9), V(0.95, 2.1, 3.3), V(0.85, 1.95, 0.6), V(0.85, 2.0, 0.6), 44 + punch(lt, 14), 36, easeOut);
}, 'boom');
// 1 — bring it back Monday
shot(st(1), (lt) => {
  showWorld('street'); daylight(); aimSun(2, 0, 2);
  const wave = Math.sin(lt * 9) * 0.35;
  pose(tom, M(IDLE(lt), { x: -1.2, z: 2.5, ry: -0.9, aR: [1.25, 0.25, 1.5 + Math.sin(lt * 6) * 0.1], aL: [0.05, 0.25, 0.4], mouth: lt > 1.3 ? 'grin' : 'smile', hz: Math.sin(lt * 5) * 0.06 }));
  const jw = clamp((lt - 0.2) / 2.4);
  pose(jake, M(WALK(lt, 1.5), { x: 0.6 + jw * 5.5, z: 1.9, ry: Math.PI / 2 + 0.1, hy: -1.1, aR: [0.3, 2.6 + wave, 0.3], hold: { L: 'book' }, aL: [0.6, 0.15, 1.2] }));
  camLerp(lt / 2.6, V(-4.4, 1.9, 4.6), V(-4.1, 1.85, 4.3), V(0.2, 1.5, 1.6), V(0.8, 1.5, 1.5), 46 + punch(lt), 44);
});
// 2a — Monday came and went (calendar flip)
shot(st(2), (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0); calGrp.visible = true;
  calGrp.position.set(-0.9, 4.0, -0.6); calGrp.rotation.y = 0.2;
  const flip = ease((lt - 0.55) / 0.45); calPivot.rotation.x = -flip * Math.PI * 0.95;
  pose(tom, M(IDLE(lt), { x: 0.6, z: 0.6, ry: -0.2, aL: [1.2, 0.1, 1.7], hx: 0.25, hy: 0.3, mouth: 'flat', eyes: blink(lt) }));
  camLerp(lt / 1.3, V(0.2, 2.3, 8.4), V(0.1, 2.35, 7.8), V(-0.2, 2.45, 0), V(-0.2, 2.45, 0), 50 + punch(lt), 48);
});
cue(st(2) + 0.55, 'flip', 0.8);
// 2b — tumbleweed
shot(wt(2, 4) - 0.05, (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 3); tumble.visible = true;
  tumble.position.set(-3.2 + lt * 5.5, 0.55 + Math.abs(Math.sin(lt * 5)) * 0.4, 5.2); tumble.rotation.set(0, 0, -lt * 6);
  pose(tom, M(IDLE(lt), { x: 0, z: 3.4, ry: 0, hy: Math.sin(lt * 3) * 0.6, mouth: 'frown', brow: -0.15, aL: [0, 0.1, 0], aR: [0, 0.1, 0] }));
  camLerp(lt / 1.2, V(0, 1.0, 11.5), V(0, 1.1, 10.8), V(0, 1.4, 3), V(0, 1.4, 3), 44, 44);
}, 'wind');
// 3 — 47 calls
pop(st(3) + 0.1, st(4) - 0.04, '', { kind: 'calls' });
{ let t = st(3) + 0.15, d = 0.55; while (t < st(4) - 0.2) { cue(t, 'ring', 0.55); t += d; d = Math.max(0.16, d * 0.86); } }
cue(st(3) + 0.1, 'pop', 0.7);
cue(st(4) - 0.05, 'scratch', 0.9);
const callCuts = [st(3), wt(3, 3) - 0.04, wt(3, 6) - 0.04];
callCuts.forEach((c, k) => shot(c, (lt, gt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0);
  const u = clamp((gt - st(3)) / (st(4) - st(3)));
  const angry = u, sh = k === 2 ? 0.05 : k * 0.02;
  pose(tom, M(IDLE(gt), { x: 0, z: 1.5, ry: 0.15, aR: [1.4, 0.55, 2.3], hold: { R: 'phone' }, mouth: k === 2 ? 'open' : k ? 'frown' : 'flat', brow: angry * 0.5, red: k === 2 ? 0.6 : k * 0.2, hz: noise1(gt, 3) * sh, hx: -0.05, eyes: k === 2 ? 1.3 : blink(gt) }));
  const f = [44, 34, 25][k];
  camLerp(lt / 1.2, V(-0.3, 2.1, [5.8, 4.6, 3.6][k]), V(-0.3, 2.1, [5.5, 4.4, 3.4][k]), V(0, 1.95, 1.5), V(0, 1.98, 1.5), f + punch(lt, 8), f - 2);
}, k ? 'boom' : 'whoosh'));
// 4 — a year passes (time-lapse on porch)
shot(st(4), (lt, gt) => {
  showWorld('street'); aimSun(0, 0, -1);
  const u = clamp(lt / (st(5) - st(4) - 0.2)); setSeason(u);
  const day = (u * 4) % 1, light = Math.max(0, Math.sin(day * Math.PI * 2 + 0.6));
  const top = new THREE.Color(0x0b1030).lerp(new THREE.Color(0x3d8bff), light), bot = new THREE.Color(0x2a2a55).lerp(new THREE.Color(0xd6eeff), light);
  setSky(top, bot); hemi.intensity = 0.5 + light * 1.1; sun.intensity = 0.2 + light * 2.4;
  aimSun(1, 0, -1, V(Math.cos(day * Math.PI * 2) * 1.2, 1, 0.6));
  chair.position.set(1.4, 0.3, -0.4);
  pose(tom, M({ x: 1.4, z: -0.42, gy: 0.3, ry: 0, y: -0.32, lL: [1.5, 1.5], lR: [1.5, 1.5], aL: [0.4, 0.2, 0.5], aR: [0.4, 0.2, 0.5], beard: u, mouth: 'flat', eyes: lerp(1, 0.45, u), hz: 0.1 * u, lean: -0.1 }));
  camLerp(lt / 2.6, V(3.2, 2.1, 5.4), V(2.7, 1.9, 4.3), V(1.3, 1.6, -0.4), V(1.3, 1.55, -0.4), 48 + punch(lt), 44);
}, 'whoosh');
for (let k = 0; k < 10; k++) cue(st(4) + 0.15 + k * 0.24, 'tick', 0.5);
pop(st(4) + 0.1, st(5) - 0.05, '1 YEAR LATER...', { y: 420, size: 92, color: '#fff' });
// 5a — walking in the city
shot(st(5), (lt) => {
  showWorld('city'); daylight(); const x = 200 - 10 + lt * 2.4; aimSun(x, 0, 2);
  pose(tom, M(WALK(lt, 1.7), { x, z: 2.0, ry: Math.PI / 2, mouth: 'smile' }));
  cam(V(x + 1.2, 1.6, 7.5), V(x + 0.4, 1.5, 2), 48 + punch(lt));
});
// 5b — the billboard reveal (tilt up)
shot(wt(5, 5) - 0.05, (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, 0);
  const stop = easeOut(lt / 0.3);
  pose(tom, M(IDLE(lt), { x: 200 + 0.2, z: 1.5, ry: Math.PI - 0.15, hx: -0.55, mouth: 'open', eyes: 1.4, aL: [0.1, 0.4, 0.2], aR: [0.1, 0.4, 0.2], lean: -0.1 * stop }));
  const tilt = ease(lt / 1.0);
  cam(V(200.6, 0.9, 4.6), V(200.2, lerp(1.8, 10.5, tilt), lerp(1.5, -9, tilt)), 52 + punch(lt));
}, 'riser');
// 6 — Jake famous (billboard push, flashes)
shot(st(6), (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, -6);
  camLerp(lt / 1.2, V(200, 10.5, 10), V(200, 11.4, 4.5), V(200, 11.8, -9), V(200, 12, -9), 55 + punch(lt, 12), 50, easeOut);
}, 'boom');
pop(st(6) + 0.05, wt(6, 5) - 0.05, '', { kind: 'flashes' });
// 6b — Tom shocked close-up
shot(wt(6, 5) - 0.05, (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, 0);
  pose(tom, M(IDLE(lt), { x: 200.2, z: 1.5, ry: -0.05, mouth: 'open', eyes: 1.7, eyeS: 1.3, browY: 0.04, aL: [0.4, 1.1, 2.4], aR: [0.4, 1.1, 2.4] }));
  cam(V(200.2, 2.0, 3.6), V(200.2, 1.95, 1.5), 34 + punch(lt, 12));
}, 'shock');
// 7a — squint
shot(st(7), (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, 0);
  pose(tom, M(IDLE(lt), { x: 200.2, z: 1.5, ry: -0.05, hx: -0.15, mouth: 'flat', eyes: 0.28, brow: 0.3, aL: [0.9, 0.2, 2.2], hz: 0.12 }));
  camLerp(lt / 1.2, V(200.0, 2.05, 3.8), V(200.1, 2.05, 3.0), V(200.2, 2.0, 1.5), V(200.2, 2.0, 1.5), 34, 30);
});
// 7b/7c — snap zooms to the cover on the billboard
[wt(7, 4) - 0.04, wt(7, 5) - 0.04].forEach((c, k) => shot(c, (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, -6);
  const cx = 200 - 8 + (130 + 220) / 1600 * 16, cy = 12 + 4 - (90 + 306) / 800 * 8;
  cam(V(cx, cy, -9 + [8, 5][k]), V(cx, cy, -9), [42, 36][k] + punch(lt, 10));
}, 'boom'));
// 8 — same / same / same (studio)
[wt(8, 0) - 0.05, wt(8, 2) - 0.05, wt(8, 4) - 0.05].forEach((c, k) => shot(c, (lt, gt) => {
  showWorld('studio'); setSky(0x1a1030, 0x3a2a60); scene.fog.near = 200; hemi.intensity = 1.2; sun.intensity = 2.4; aimSun(800, 0, 0, V(0.3, 1, 0.8));
  const tt = gt - st(8);
  bookA.position.set(-1.6, 2.6 + Math.sin(tt * 2) * 0.12, 0); bookB.position.set(1.6, 2.6 + Math.sin(tt * 2 + 1) * 0.12, 0);
  bookA.rotation.set(0, 0.25 + Math.sin(tt) * 0.08, 0.04); bookB.rotation.set(0, -0.25 - Math.sin(tt) * 0.08, -0.04);
  const P = [[V(800, 2.8, 8.5), V(800, 2.6, 0), 42], [V(797.5, 2.2, 6.5), V(799, 2.6, 0), 40], [V(802.6, 3.6, 6.2), V(800.6, 2.6, 0), 38]][k];
  cam(P[0], P[1], P[2] + punch(lt, 8));
}, k ? 'swish' : 'whoosh'));
['SAME STORY', 'SAME DRAGON', 'SAME ENDING'].forEach((s, k) => { const t = wt(8, k * 2) + 0.05; pop(t, st(9) - 0.05, s, { y: 330 + k * 120, size: 84, color: '#fff', check: true, align: 'left' }); cue(t + 0.1, 'ding', 0.8); });
// 9 — the crossed-out name
shot(st(9), (lt) => {
  showWorld('storeI'); daylight(); aimSun(600, 0, -2);
  const strike = clamp((lt - 0.55) / 0.5), jk = clamp((lt - 1.15) / 0.45);
  redraw(coverLive, { strike, jake: jk });
  const bx = 600, bz = -2.7;
  cam(V(bx + 0.15, 1.08 + lerp(2.2, 1.7, ease(lt / 2)), bz + 0.6 + lerp(0.2, 0.05, ease(lt / 2))), V(bx, 1.08, bz + 0.6), 40 + punch(lt), 0);
  camera.up.set(0, 0, -1); camera.lookAt(V(bx, 1.08, bz + 0.62)); camera.updateProjectionMatrix();
  pen.visible = lt > 0.45 && lt < 1.7; const pu = lt < 1.1 ? strike : jk; pen.position.set(bx - 0.25 + pu * 0.6, 1.4, bz + 0.6 + (lt < 1.1 ? 0.0 : -0.25)); pen.rotation.set(0.5, 0, -0.5);
});
cue(st(9) + 0.55, 'scribble', 0.9); cue(st(9) + 1.15, 'scribble', 0.9);
// 10a — storming to the shop
shot(st(10), (lt) => {
  showWorld('storeX'); daylight(); aimSun(400, 0, 0);
  const x = 400 - 9 + lt * 6.4;
  pose(tom, M(RUN(lt), { x: Math.min(x, 400), z: x > 400 ? -1.2 : 0.8, ry: Math.PI / 2 - 0.25, brow: 0.6, mouth: 'frown', red: 0.7 }));
  const op = easeOut((lt - 1.15) / 0.2); doorL.rotation.y = -op * 1.7; doorR.rotation.y = op * 1.7;
  camLerp(lt / 1.6, V(400 - 6, 1.6, 8), V(400 - 1, 2.0, 8.5), V(400 - 5, 1.4, 0.5), V(400, 2, -1), 50 + punch(lt));
});
cue(st(10) + 1.15, 'bang', 1.0);
for (let k = 0; k < 6; k++) cue(st(10) + 0.12 + k * 0.18, 'step', 0.5);
// 10b — interior, Tom bursts in
shot(wt(10, 4) - 0.05, (lt) => {
  showWorld('storeI'); daylight(); aimSun(600, 0, 0); redraw(coverLive, {});
  pose(jake, M(IDLE(lt), { x: 600, z: -4.1, ry: 0, aR: [0.9, 0.3, 0.8], mouth: 'smile' }));
  fans.forEach((f, i) => pose(f, M(IDLE(lt, i), { x: 600 + 0.15 * Math.sin(i), z: -1.4 + i * 1.05, ry: Math.PI + (lt > 0.35 ? 0 : 0), hy: lt > 0.3 ? Math.PI * 0.9 * (i % 2 ? 1 : -1) * 0.55 : 0, mouth: lt > 0.35 ? 'open' : 'smile' })));
  const x = clamp(lt / 0.6);
  pose(tom, M(RUN(lt), { x: 601.6, z: lerp(8, 2, x), ry: Math.PI, brow: 0.6, mouth: 'frown', red: 0.7 }));
  cam(V(606.5, 3.2, 5.5), V(600.6, 1.5, 0.5), 50 + punch(lt));
}, 'boom');
// 11 — "Where is my book?!"
shot(st(11), (lt) => {
  showWorld('storeI'); daylight(); aimSun(600, 0, -2); redraw(coverLive, {});
  const yell = 0.06 + 0.04 * Math.sin(lt * 30);
  pose(tom, M(IDLE(lt), { x: 600, z: -1.4, ry: Math.PI, mouth: 'open', brow: 0.7, red: 0.85, aL: [2.6, 0.5, 0.6 + Math.sin(lt * 20) * 0.2], aR: [2.6, 0.5, 0.6 + Math.cos(lt * 20) * 0.2], hz: Math.sin(lt * 25) * yell, lean: -0.12 }));
  pose(jake, M(IDLE(lt), { x: 600, z: -4.1, ry: 0, mouth: 'smile', eyes: blink(lt) }));
  fans.forEach((f, i) => pose(f, M(IDLE(lt, i), { x: 600 + 1.4, z: 0.2 + i * 1.05, ry: Math.PI, hy: Math.PI * 0.35, mouth: 'open', lean: -0.25, eyes: 1.4 })));
  cam(V(600.4 + noise1(lt, 1) * 0.06, 2.05 + noise1(lt, 2) * 0.06, -3.25), V(600, 2.05, -1.4), 44 + punch(lt, 14), noise1(lt, 5) * 0.04);
}, 'boom');
// 11b — Tom screamed: wide
shot(wt(11, 5) - 0.05, (lt) => {
  showWorld('storeI'); daylight(); aimSun(600, 0, -2);
  pose(tom, M(IDLE(lt), { x: 600, z: -1.4, ry: Math.PI, mouth: 'open', brow: 0.7, red: 0.85, aL: [2.8, 0.6, 0.3], aR: [2.8, 0.6, 0.3], hz: Math.sin(lt * 25) * 0.08 }));
  pose(jake, M(IDLE(lt), { x: 600, z: -4.1, ry: 0, mouth: 'smile', eyes: 0.25 }));
  fans.forEach((f, i) => pose(f, M(IDLE(lt, i), { x: 601.4 + (i % 2) * 0.5, z: 0.2 + i * 1.0, ry: Math.PI, hy: 0.9, mouth: 'open', lean: -0.3, eyes: 1.4, aL: [0.5, 1.2, 1.2], aR: [0.5, 1.2, 1.2] })));
  cam(V(605 + noise1(lt, 3) * 0.08, 3.4, 3.5), V(600.5, 1.4, -1.8), 52 + punch(lt, 10));
}, 'crowd');
// 12a — Jake smiles
shot(st(12), (lt) => {
  showWorld('storeI'); daylight(); aimSun(600, 0, -2);
  pose(jake, M(IDLE(lt), { x: 600, z: -4.1, ry: 0, mouth: 'grin', eyes: 0.22, browY: 0.04, hz: 0.1, aR: [0.9, 0.3, 0.9], aL: [0.9, 0.3, 0.9] }));
  pose(tom, M(IDLE(lt), { x: 600, z: -1.4, ry: Math.PI, mouth: 'open', red: 0.5 }));
  camLerp(lt / 1.1, V(600.2, 2.05, -1.9), V(600.15, 2.05, -2.2), V(600, 2.0, -4.1), V(600, 2.0, -4.1), 36 + punch(lt), 34);
}, 'sparkle');
pop(st(12) + 0.15, wt(12, 4) - 0.06, '', { kind: 'sparkle' });
// 12b — signing
shot(wt(12, 4) - 0.05, (lt) => {
  showWorld('storeI'); daylight(); aimSun(600, 0, -2);
  const sp = clamp(lt / 0.9); redraw(coverLive, { strike: 1, jake: 1, sticker: 1, sign: sp });
  const bx = 600, bz = -2.7;
  cam(V(bx + 0.3, 3.1, bz + 0.9), V(bx, 1.08, bz + 0.15), 40 + punch(lt));
  pen.visible = true; pen.position.set(bx - 0.4 + sp * 0.8, 1.35, bz + 0.62 - sp * 0.06 + Math.sin(sp * 40) * 0.02); pen.rotation.set(0.5, 0, -0.5);
  pose(jake, M(IDLE(lt), { x: 600, z: -4.1, ry: 0, lean: 0.4, mouth: 'smile', aR: [1.3, 0.1, 0.4], aL: [0.6, 0.2, 0.6] }));
});
cue(wt(12, 4), 'scribble', 0.9);
// 13 — twenty dollars
shot(st(13), (lt) => {
  showWorld('storeI'); daylight(); aimSun(600, 0, -2);
  pose(jake, M(IDLE(lt), { x: 600, z: -4.1, ry: 0.1, mouth: 'grin', brow: 0.2, aR: [1.4, 0.2, 0.1], hold: { L: 'jbook' }, aL: [0.9, 0.2, 1.2] }));
  const tw = lt > (wt(13, 4) - st(13)) ? 1 : 0;
  pose(tom, M(IDLE(lt), { x: 600, z: -1.6, ry: Math.PI, mouth: tw ? 'frown' : 'flat', eyeL: tw ? 0.4 + 0.6 * Math.abs(Math.sin(lt * 25)) : 1, eyeR: 1, red: 0.2 }));
  camLerp(lt / 2.2, V(607.2, 2.5, -2.6), V(606.6, 2.4, -2.6), V(600, 1.75, -2.85), V(600, 1.8, -2.85), 44 + punch(lt), 41);
});
pop(wt(13, 4), st(14) - 0.02, '$20', { y: 440, size: 230, color: '#5fd35a', kind: 'big' });
cue(wt(13, 4) + 0.05, 'kaching', 1.0);
// 14a — Tom pays
shot(st(14), (lt) => {
  showWorld('storeI'); daylight(); aimSun(600, 0, -2);
  const give = easeOut(lt / 0.5);
  pose(tom, M(IDLE(lt), { x: 600, z: -1.6, ry: Math.PI, aR: [lerp(0.3, 1.45, give), 0.05, 0.1], hold: { R: 'bill' }, mouth: 'flat', eyes: 0.6 }));
  pose(jake, M(IDLE(lt), { x: 600, z: -4.1, ry: 0, mouth: 'grin', aR: [1.4, 0.15, 0.1], aL: [1.4, 0.15, 0.1], hold: { L: 'jbook' } }));
  cam(V(606.4, 2.3, -2.2), V(600, 1.6, -2.85), 42 + punch(lt));
});
// 14b — happily reading
shot(wt(14, 3) - 0.05, (lt) => {
  showWorld('street'); daylight(); aimSun(lt, 0, 3);
  const x = -3 + lt * 1.1;
  pose(tom, M(WALK(lt, 1.1, 0.35), { x, z: 3.6, ry: Math.PI / 2 - 0.5, aL: [1.3, 0.1, 1.3], aR: [1.3, -0.1, 1.3], hold: { L: 'jbook' }, hx: 0.35, mouth: 'grin', eyes: 0.22 }));
  cam(V(x + 2.6, 1.9, 7.6), V(x + 0.2, 1.7, 3.6), 44 + punch(lt));
}, 'pop');
pop(wt(14, 3), st(15) - 0.05, '', { kind: 'hearts' });
// 15 — lesson learned
shot(st(15), (lt, gt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0);
  const g = clamp((lt - 1.0) / 0.25), leave = clamp((lt - 1.35) / 1.6);
  pose(villain, M(leave ? WALK(lt, 1.6) : IDLE(lt), { x: 0.9 + leave * 4, z: 1.3, ry: leave ? Math.PI / 2 : -Math.PI / 2, brow: 0.6, mouth: g ? 'grin' : 'frown', aL: g && !leave ? [0.9, 0.2, 1.2] : undefined, hold: { L: g ? 'book' : null } }));
  const wink = lt > 2.0;
  pose(tom, M(IDLE(lt), { x: -0.7, z: 1.3, ry: wink ? 0.1 : Math.PI / 2, aR: [g ? 0.2 : 1.35, 0.1, 0.2], hold: { R: g ? null : 'book' }, mouth: wink ? 'grin' : 'smile', brow: wink ? 0.35 : 0, eyeL: wink ? 0.12 : 1, aL: wink ? [1.3, 0.2, 1.9] : undefined }));
  if (!wink) camLerp(lt / 2, V(0.2, 1.6, 6.4), V(0.1, 1.6, 5.4), V(0, 1.5, 1.3), V(0, 1.5, 1.3), 46 + punch(lt), 44);
  else cam(V(-0.55, 2.05, 3.6 - ease((lt - 2) / 2) * 0.6), V(-0.65, 2.0, 1.3), 36 + punch(lt - 2, 10));
});
cue(st(15) + 2.0, 'ding', 0.9);
pop(st(15), DUR, 'LESSON LEARNED', { y: 380, size: 104, color: '#ffd23f', kind: 'title' });

shots.sort((a, b) => a.t0 - b.t0);
// cut whooshes on sub-shots are already cued above

// ---------- captions ----------
const chunks = [];
S.forEach((s, si) => {
  let cur = [];
  s.words.forEach((w, k) => { cur.push(w); const end = /[.,!?:]["”]?$/.test(w.w) || k === s.words.length - 1; const len = cur.reduce((a, x) => a + x.w.length, 0); const nx = s.words[k + 1]; if (end || cur.length === 3 || (nx && len + nx.w.length > 15)) { chunks.push({ si, words: cur }); cur = []; } });
});
chunks.forEach((c, i) => { c.t0 = c.words[0].t0 - 0.05; const nx = chunks[i + 1]; c.t1 = nx ? Math.min(nx.words[0].t0 - 0.05, c.words.at(-1).t1 + 0.45) : c.words.at(-1).t1 + 1; });
const clean = w => w.replace(/["“”]/g, '').toUpperCase();
function drawCaption(g, t) {
  const c = chunks.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const a = backOut((t - c.t0) / 0.16), size = 104;
  g.save(); g.translate(W / 2, 1270); g.scale(lerp(0.6, 1, a), lerp(0.6, 1, a)); g.rotate(-0.02);
  g.font = `900 ${size}px MB`; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const words = c.words.map(w => clean(w.w)); const sp = size * 0.28;
  let widths = words.map(w => g.measureText(w).width); let total = widths.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const k = Math.min(1, 960 / total); g.scale(k, k);
  let x = -total / 2;
  words.forEach((w, i) => {
    const on = t >= c.words[i].t0 - 0.03;
    g.lineWidth = 22; g.strokeStyle = '#000'; g.strokeText(w, x, 0);
    g.fillStyle = on ? (i === c.words.findLastIndex(ww => t >= ww.t0 - 0.03) ? '#ffe11a' : '#ffffff') : '#ffffff';
    g.fillText(w, x, 0); x += widths[i] + sp;
  });
  g.restore();
}
function strokeText(g, txt, x, y, size, color, align = 'center') { g.font = `900 ${size}px MB`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = '#000'; g.strokeText(txt, x, y); g.fillStyle = color; g.fillText(txt, x, y); }
function star(g, x, y, r, rot = 0) { g.beginPath(); for (let k = 0; k < 8; k++) { const a = rot + k * Math.PI / 4, rr = k % 2 ? r * 0.3 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
function heart(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-30, -10, -12, -32, 0, -16); g.bezierCurveTo(12, -32, 30, -10, 0, 12); g.fill(); g.lineWidth = 3; g.strokeStyle = '#000'; g.stroke(); g.restore(); }
function drawPops(g, t) {
  for (const p of pops) {
    if (t < p.t0 || t >= p.t1) continue; const lt = t - p.t0, a = backOut(lt / 0.18);
    if (p.kind === 'flashes') { const r = rng(Math.floor(t * 10)); g.fillStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 4; i++) star(g, 120 + r() * 840, 300 + r() * 700, 30 + r() * 50, r()); continue; }
    if (p.kind === 'sparkle') { g.fillStyle = '#fff'; const s = 60 + 20 * Math.sin(lt * 20); g.strokeStyle = '#000'; star(g, 640, 1050, s, lt * 3); star(g, 420, 760, s * 0.6, -lt * 3); continue; }
    if (p.kind === 'hearts') { g.fillStyle = '#ff4d6d'; for (let i = 0; i < 5; i++) { const u = (lt * 0.7 + i * 0.2) % 1; heart(g, 440 + Math.sin(u * 9 + i) * 60 + i * 45, 720 - u * 380, 1.6 + i * 0.15); } continue; }
    if (p.kind === 'calls') { const n = Math.max(1, Math.min(47, Math.round(1 + 46 * Math.pow(clamp(lt / (p.t1 - p.t0 - 0.35)), 1.6))));
      g.save(); g.translate(W / 2, 330); const sc = backOut(lt / 0.2) * (1 + 0.05 * Math.sin(lt * 40) * (n > 40)); g.scale(sc, sc);
      g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 10; g.beginPath(); g.roundRect(-400, -110, 800, 220, 40); g.fill(); g.stroke();
      g.fillStyle = '#e23b3b'; g.beginPath(); g.arc(-290, 0, 70, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '900 70px MB'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✆', -290, 4);
      g.fillStyle = '#111'; g.textAlign = 'left'; g.font = '900 56px MB'; g.fillText('MISSED CALLS', -190, -40);
      g.fillStyle = '#e23b3b'; g.font = '900 96px MB'; g.fillText(String(n), -190, 48); g.restore(); continue; }
    g.save(); g.translate(p.align === 'left' ? 110 : W / 2, p.y); g.scale(a, a);
    if (p.kind === 'big') g.rotate(-0.08 + Math.sin(lt * 18) * 0.02);
    if (p.check) {
      strokeText(g, p.text, 120, 0, p.size, p.color, 'left');
      g.lineWidth = 30; g.strokeStyle = '#000'; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(30, 32); g.lineTo(84, -34); g.stroke();
      g.lineWidth = 16; g.strokeStyle = '#3ddc68'; g.stroke();
    } else strokeText(g, p.text, 0, 0, p.size, p.color);
    g.restore();
  }
}
function vignette(g, strength = 0.35) { const r = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, `rgba(0,0,0,${strength})`); g.fillStyle = r; g.fillRect(0, 0, W, H); }

// ---------- frame ----------
function renderAt(t) {
  let i = 0; while (i + 1 < shots.length && shots[i + 1].t0 <= t) i++;
  const s = shots[i]; s.fn(t - s.t0, t);
  renderer.render(scene, camera);
  octx.drawImage(renderer.domElement, 0, 0);
  vignette(octx);
  drawPops(octx, t); drawCaption(octx, t);
  // fade-in from black on the very first frames only
  if (t < 0.12) { octx.fillStyle = `rgba(0,0,0,${1 - t / 0.12})`; octx.fillRect(0, 0, W, H); }
}
window.TOTAL_FRAMES = Math.ceil(DUR * FPS);
window.CUES = cues;
window.renderFrame = (f) => { renderAt(f / FPS); return out.toDataURL('image/jpeg', 0.93); };
window.READY = true;
