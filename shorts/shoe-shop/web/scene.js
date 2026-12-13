// "He went to the shoe shop and..." — same look as lent-book v2: 2D cut-out cartoon characters in lit, detailed 3D sets,
// depth of field, warm practical lights, small sentence-case captions. 1080x1920 @30fps.
// Every frame is a pure function of its frame number (seeded randomness only).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 1080, H = 1920, FPS = 30;
const TL = await (await fetch('/timeline.json')).json();
const S = TL.sentences;
const DUR = TL.duration + 0.6;
const wt = (i, k) => S[i].words[k].t0;
const st = (i) => S[i].t0 - 0.06;

await Promise.all([
  new FontFace('MB', 'url(/web/fonts/montserrat-latin-900-normal.woff2)', { weight: '900' }).load(),
  new FontFace('MX', 'url(/web/fonts/montserrat-latin-800-normal.woff2)', { weight: '800' }).load(),
]).then(fs => fs.forEach(f => document.fonts.add(f)));

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const noise1 = (t, seed = 0) => Math.sin(t * 13.1 + seed) * 0.5 + Math.sin(t * 29.7 + seed * 2.3) * 0.3 + Math.sin(t * 51.3 + seed * 4.1) * 0.2;
const M = (...ps) => Object.assign({}, ...ps);

// ---------- renderer / post ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 900);
scene.fog = new THREE.Fog(0xcfe6f5, 45, 300);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;

const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 5, aperture: 0.0016, maxblur: 0.009 });
composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.16, 0.4, 0.97);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const octx = out.getContext('2d');
let focusPoint = null, apert = 0.0016;
const focusOn = (v, a = 0.0016) => { focusPoint = v; apert = a; };

// ---------- procedural textures ----------
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.userData = { c, g, draw }; return t;
}
function redraw(t, ...args) { const { c, g, draw } = t.userData; g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, ...args); t.needsUpdate = true; }
function speckle(g, w, h, n, cols, size, seed) { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.15 + r() * 0.35; const s = size * (0.5 + r()); g.fillRect(r() * w, r() * h, s, s); } g.globalAlpha = 1; }
const T = {};
T.grass = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6fae4a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, ['#5a9a3c', '#86c25a', '#4f8a35', '#9fd06a'], 4, 1); }, [60, 60]);
T.asphalt = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4b4e55'; g.fillRect(0, 0, w, h); speckle(g, w, h, 7000, ['#3a3c42', '#5e6169', '#2f3136'], 3, 2); }, [80, 1]);
T.walk = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfc8b8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#b8b1a1', '#ddd7c9'], 3, 3); g.strokeStyle = '#a39c8c'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }, [200, 1]);
T.tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfc8b8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#b8b1a1', '#ddd7c9'], 3, 3); g.strokeStyle = '#a39c8c'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }, [80, 80]);
const siding = (base, line) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.16)'); g.fillStyle = gr; g.fillRect(0, y, w, 32); g.fillStyle = line; g.fillRect(0, y + 30, w, 2); } speckle(g, w, h, 400, ['#000', '#fff'], 2, 4); }, [3, 2]);
const shingles = (c1, c2) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); const r = rng(9); for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = r() < 0.5 ? c1 : c2; g.fillRect(x + 1, y + 1, 30, 22); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 21, 32, 3); } }, [4, 3]);
T.brick = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d8cfc2'; g.fillRect(0, 0, w, h); const r = rng(12); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { const v = r(); g.fillStyle = `rgb(${160 + v * 40},${70 + v * 25},${55 + v * 20})`; g.fillRect(x + 3, y + 3, 58, 26); } speckle(g, w, h, 1500, ['#000', '#fff'], 3, 13); }, [4, 3]);
T.planks = canvasTex(512, 512, (g, w, h) => { const r = rng(14); for (let x = 0; x < w; x += 64) { const v = r(); g.fillStyle = `rgb(${150 + v * 30},${100 + v * 20},${62 + v * 15})`; g.fillRect(x, 0, 64, h); for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(80,45,20,0.25)'; g.lineWidth = 1 + r() * 2; g.beginPath(); const xx = x + r() * 64; g.moveTo(xx, 0); g.bezierCurveTo(xx + 6, h / 3, xx - 6, h * 2 / 3, xx + 3, h); g.stroke(); } g.fillStyle = 'rgba(40,20,5,0.6)'; g.fillRect(x, 0, 3, h); const cut = r() * h; g.fillRect(x, cut, 64, 3); } }, [6, 6]);
T.plaster = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#efe2c8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, ['#d9caa8', '#f7efdc'], 3, 15); }, [6, 3]);
T.wainscot = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2f5d50'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 4, 0, 3, h); } }, [12, 1]);
T.concrete = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a8a49c'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2000, ['#8f8b84', '#bcb8b0'], 3, 71); g.strokeStyle = '#8a867e'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, [160, 160]);
const windowsTex = (c1, c2, lit) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); speckle(g, w, h, 600, ['#000', '#fff'], 3, 21); const r = rng(c1.length); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = '#2a2a2a'; g.fillRect(16 + i * 60, 16 + j * 60, 44, 48); const gr = g.createLinearGradient(0, 20 + j * 60, 0, 60 + j * 60); gr.addColorStop(0, r() < lit ? '#ffe7a8' : c2); gr.addColorStop(1, '#1c2a3a'); g.fillStyle = gr; g.fillRect(20 + i * 60, 20 + j * 60, 36, 40); } }, [1, 1]);
function fitText(g, txt, x, y, maxW, size, font = 'MB') { let s = size; g.font = `900 ${s}px ${font}`; while (g.measureText(txt).width > maxW && s > 8) { s -= 2; g.font = `900 ${s}px ${font}`; } g.fillText(txt, x, y); return s; }
const signTex = (txt, bg, fg, w = 1024, h = 256) => canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); speckle(g, w, h, 600, ['#000', '#fff'], 3, 31); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, txt, w / 2, h / 2 + 6, w - 60, h * 0.6); g.lineWidth = 14; g.strokeStyle = '#2a2018'; g.strokeRect(7, 7, w - 14, h - 14); });

// ---------- materials ----------
const cacheM = new Map();
function std(color, o = {}) {
  const key = color + '|' + (o.map?.uuid || '') + '|' + (o.rough ?? '') + '|' + (o.metal ?? '') + '|' + (o.emissive ?? '') + '|' + (o.ei ?? '');
  if (!o.unique && cacheM.has(key)) return cacheM.get(key);
  const m = new THREE.MeshStandardMaterial({ color, map: o.map || null, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1 });
  if (!o.unique) cacheM.set(key, m); return m;
}
function mesh(geo, m, { cast = true, recv = true } = {}) { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv; return o; }
function box(w, h, d, m, o) { return mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? std(m) : m, o); }
function rbox(w, h, d, r, m, o) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - r * 2), bevelEnabled: true, bevelSize: r * 0.8, bevelThickness: r, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -Math.max(0.001, d - r * 2) / 2);
  return mesh(g, typeof m === 'number' ? std(m) : m, o);
}

// ---------- lights & sky ----------
const hemi = new THREE.HemisphereLight(0xdcefff, 0x8a7a5a, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe9c8, 3.2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 90 });
scene.add(sun, sun.target);
function aimSun(x, y, z, dir = V(-0.6, 0.95, 0.7)) { sun.target.position.set(x, y, z); sun.position.set(x, y, z).addScaledVector(dir.normalize(), 35); sun.target.updateMatrixWorld(); }
const skyU = { top: { value: new THREE.Color(0x4a90e2) }, bot: { value: new THREE.Color(0xd9eefa) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vp; void main(){ vp=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vp; void main(){ float h=clamp(vp.y*1.5+0.05,0.,1.); gl_FragColor=vec4(mix(bot,top,pow(h,0.7)),1.); }',
}));
scene.add(sky);
function setSky(top, bot) { skyU.top.value.set(top); skyU.bot.value.set(bot); scene.fog.color.set(bot); }
const cloudTex = canvasTex(512, 256, (g, w, h) => { const r = rng(77); g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { const x = 90 + r() * 330, y = 150 - Math.sin((x - 90) / 330 * Math.PI) * 60 + r() * 20; g.beginPath(); g.arc(x, y, 40 + r() * 40, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 60, 0, 230); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(170,190,215,0.65)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const clouds = new THREE.Group(); scene.add(clouds);
{ const r = rng(8); for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false })); const a = r() * Math.PI * 2, d = 230 + r() * 120; s.position.set(Math.cos(a) * d, 50 + r() * 70, Math.sin(a) * d); s.scale.set(90 + r() * 60, 45 + r() * 30, 1); clouds.add(s); } }

// ---------- 2D cut-out characters ----------
const INK = '#1c1a1a', SKIN = '#f6e5c3';
const headCache = new Map();
function drawHead(g, w, h, o) {
  const cx = w / 2, top = 190, bot = 590, hw = 150;
  const look = o.look ?? 0, fx = cx + look * 34;
  const shape = () => { g.beginPath(); g.moveTo(cx - hw + 10, bot - 60); g.bezierCurveTo(cx - hw - 6, bot - 220, cx - hw + 4, top + 10, cx, top); g.bezierCurveTo(cx + hw - 4, top + 10, cx + hw + 6, bot - 220, cx + hw - 10, bot - 60); g.bezierCurveTo(cx + hw - 30, bot + 6, cx - hw + 30, bot + 6, cx - hw + 10, bot - 60); g.closePath(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  if ((o.beard ?? 0) > 0.02) { const L = o.beard * 170; g.fillStyle = '#5b4632'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 120, bot - 90); g.quadraticCurveTo(cx - 90, bot + L, cx, bot + L + 20); g.quadraticCurveTo(cx + 90, bot + L, cx + 120, bot - 90); g.closePath(); g.fill(); g.stroke(); }
  shape(); g.fillStyle = SKIN; g.fill();
  g.save(); shape(); g.clip();
  const sh = g.createLinearGradient(cx - hw, 0, cx + hw, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.65, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(150,110,60,0.35)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  if (o.red) { g.fillStyle = `rgba(225,55,35,${o.red * 0.5})`; g.fillRect(0, 0, w, h); }
  g.fillStyle = 'rgba(160,120,70,0.10)'; const r = rng(5); for (let i = 0; i < 40; i++) g.fillRect(cx - hw + r() * hw * 2, top + r() * 400, 4, 4);
  if ((o.beard ?? 0) > 0.02) { g.fillStyle = 'rgba(91,70,50,0.55)'; g.beginPath(); g.ellipse(cx, bot - 40, 140, 30 + o.beard * 70, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
  shape(); g.strokeStyle = INK; g.lineWidth = 13; g.stroke();
  const ey = 360, ex = 62;
  const eye = (x, kind, side) => {
    if (kind === 'closed') { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.arc(x, ey + 12, 30, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); return; }
    if (kind === 'squint') { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(x - 32, ey + 4 + side * 4); g.lineTo(x + 32, ey + 4 - side * 4); g.stroke(); return; }
    const big = kind === 'wide' ? 1.25 : 1; const rx = 36 * big, ry = 46 * big;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(x + look * 12, ey + 8, kind === 'wide' ? 12 : 17, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + look * 12 + 5, ey + 2, 5, 0, 7); g.fill();
    if (kind === 'half') { g.fillStyle = SKIN; g.beginPath(); g.ellipse(x, ey - 18, rx + 6, ry - 6, 0, Math.PI, 0); g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.moveTo(x - rx - 2, ey - 12); g.lineTo(x + rx + 2, ey - 12); g.stroke(); }
  };
  const kind = o.eyes ?? 'open';
  eye(fx - ex, kind === 'wink' ? 'open' : kind, -1); eye(fx + ex, kind === 'wink' ? 'closed' : kind, 1);
  const br = o.brow ?? 0, by = 292 - (o.browUp ?? 0) * 26;
  g.strokeStyle = INK; g.lineWidth = 15;
  g.beginPath(); g.moveTo(fx - ex - 34, by - br * 4 + (br < 0 ? -br * 14 : 0)); g.lineTo(fx - ex + 30, by + br * 16); g.stroke();
  g.beginPath(); g.moveTo(fx + ex + 34, by - br * 4 + (br < 0 ? -br * 14 : 0)); g.lineTo(fx + ex - 30, by + br * 16); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(fx + look * 14 - 4, 400); g.quadraticCurveTo(fx + look * 14 + 18, 428, fx + look * 14 - 8, 436); g.stroke();
  if (o.stache) { g.fillStyle = INK; g.beginPath(); g.moveTo(fx, 452); g.bezierCurveTo(fx - 40, 430, fx - 95, 445, fx - 110, 478); g.bezierCurveTo(fx - 80, 470, fx - 40, 480, fx, 466); g.bezierCurveTo(fx + 40, 480, fx + 80, 470, fx + 110, 478); g.bezierCurveTo(fx + 95, 445, fx + 40, 430, fx, 452); g.fill(); }
  const my = 488, mo = o.mouth ?? 'smile';
  g.strokeStyle = INK; g.lineWidth = 10;
  const grinPath = () => { g.moveTo(fx - 66, my - 22); g.quadraticCurveTo(fx, my - 6, fx + 66, my - 22); g.quadraticCurveTo(fx + 60, my + 62, fx, my + 64); g.quadraticCurveTo(fx - 60, my + 62, fx - 66, my - 22); };
  if (mo === 'smile') { g.beginPath(); g.arc(fx, my - 34, 46, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  else if (mo === 'frown') { g.beginPath(); g.arc(fx, my + 34, 40, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else if (mo === 'flat') { g.beginPath(); g.moveTo(fx - 32, my); g.lineTo(fx + 32, my - 3); g.stroke(); }
  else if (mo === 'smirk') { g.beginPath(); g.moveTo(fx - 36, my); g.quadraticCurveTo(fx + 10, my + 14, fx + 44, my - 18); g.stroke(); }
  else {
    g.save(); g.beginPath(); if (mo === 'grin') grinPath(); else g.ellipse(fx, my + 14, 44, 58, 0, 0, 7);
    g.closePath(); g.fillStyle = '#6b1e1e'; g.fill(); g.clip();
    g.fillStyle = '#fff'; g.fillRect(fx - 80, my - 40, 160, mo === 'grin' ? 34 : 22);
    g.fillStyle = '#e36a6a'; g.beginPath(); g.ellipse(fx, my + 66, 40, 26, 0, 0, 7); g.fill();
    g.restore(); g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); if (mo === 'grin') grinPath(); else g.ellipse(fx, my + 14, 44, 58, 0, 0, 7); g.stroke();
  }
  if (o.sweat) { g.fillStyle = '#9fd8ff'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + 125, 250); g.quadraticCurveTo(cx + 150, 300, cx + 135, 312); g.quadraticCurveTo(cx + 110, 312, cx + 125, 250); g.fill(); g.stroke(); }
  const hc = o.hatColor || '#2f6fd0';
  g.lineWidth = 12; g.strokeStyle = INK;
  if (o.hat === 'cap') {
    g.fillStyle = '#4a3322'; g.beginPath(); g.ellipse(cx - hw + 18, 258, 26, 40, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + hw - 18, 258, 26, 40, -0.3, 0, 7); g.fill();
    g.fillStyle = hc; g.beginPath(); g.moveTo(cx - hw - 2, 262); g.bezierCurveTo(cx - hw, 120, cx + hw, 120, cx + hw + 2, 262); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.moveTo(cx + 40, 150); g.bezierCurveTo(cx + 120, 170, cx + hw, 220, cx + hw, 262); g.lineTo(cx + 60, 262); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, 135); g.lineTo(cx, 258); g.stroke();
    g.fillStyle = hc; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.ellipse(cx + look * 40, 268, hw + 30, 34, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(cx + look * 40, 278, hw + 18, 18, 0, 0, Math.PI); g.fill();
    g.fillStyle = hc; g.beginPath(); g.arc(cx, 130, 14, 0, 7); g.fill(); g.lineWidth = 7; g.stroke();
  } else if (o.hat === 'top') {
    g.fillStyle = hc; g.beginPath(); g.ellipse(cx, 236, hw + 40, 30, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.rect(cx - 105, 40, 210, 196); g.fill(); g.stroke();
    g.fillStyle = '#d8b13a'; g.fillRect(cx - 99, 190, 198, 30); g.strokeRect(cx - 105, 186, 210, 38);
  } else if (o.hat === 'beanie') {
    g.fillStyle = hc; g.beginPath(); g.moveTo(cx - hw + 4, 270); g.bezierCurveTo(cx - hw, 110, cx + hw, 110, cx + hw - 4, 270); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(cx - hw - 6, 232, hw * 2 + 12, 54, 20); g.fill(); g.stroke();
    g.beginPath(); g.arc(cx, 112, 30, 0, 7); g.fill(); g.stroke();
  } else if (o.hat === 'bald') {
    g.fillStyle = o.hair || '#8a8580'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * (hw - 14), 330, 24, 56, s * 0.15, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(cx - 55, 235, 38, 16, -0.5, 0, 7); g.fill();
  } else if (o.hat === 'wild') {
    g.fillStyle = o.hair || '#f2f2f2'; g.beginPath(); g.moveTo(cx - hw + 2, 330);
    const N = 15; for (let k = 0; k <= N; k++) { const a = Math.PI + k / N * Math.PI, R = k % 2 ? 190 : 255; g.lineTo(cx + Math.cos(a) * R * 1.12, 300 + Math.sin(a) * R * 0.95); }
    g.lineTo(cx + hw - 2, 330); g.quadraticCurveTo(cx + hw - 10, 250, cx + 60, 248); g.quadraticCurveTo(cx, 232, cx - 60, 248); g.quadraticCurveTo(cx - hw + 10, 250, cx - hw + 2, 330); g.closePath(); g.fill(); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * (hw - 4), 300); g.lineTo(cx + s * (hw + 60), 330); g.lineTo(cx + s * (hw + 20), 360); g.lineTo(cx + s * (hw + 70), 400); g.lineTo(cx + s * (hw - 6), 420); g.closePath(); g.fill(); g.stroke(); }
  } else { g.fillStyle = o.hair || '#3a2a1e'; g.beginPath(); g.moveTo(cx - hw + 6, 290); g.bezierCurveTo(cx - hw - 20, 150, cx + hw + 20, 150, cx + hw - 6, 290); g.quadraticCurveTo(cx + 40, 220, cx - hw + 6, 290); g.fill(); g.stroke(); }
  if (o.tears) { g.strokeStyle = 'rgba(110,190,255,0.9)'; g.lineWidth = 22; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(fx + s * ex, 400); g.quadraticCurveTo(fx + s * (ex + 26), 470, fx + s * (ex + 14), 560); g.stroke(); } g.fillStyle = '#9fd8ff'; g.strokeStyle = INK; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.arc(fx + s * (ex + 14), 566, 16, 0, 7); g.fill(); g.stroke(); } }
  if (o.glasses) { g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = 'rgba(200,230,255,0.22)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(fx + s * ex, ey, 54, 0, 7); g.fill(); g.stroke(); } g.beginPath(); g.moveTo(fx - ex + 50, ey - 8); g.quadraticCurveTo(fx, ey - 26, fx + ex - 50, ey - 8); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.7)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(fx + s * ex - 18, ey - 22, 14, 7, -0.6, 0, 7); g.fill(); } }
  if (o.goggles) { const down = o.goggles === 'down', gy = down ? ey : 236; g.fillStyle = '#5a4a3a'; g.fillRect(cx - hw - 4, gy - 14, hw * 2 + 8, 28); g.strokeStyle = INK; g.lineWidth = 9; g.strokeRect(cx - hw - 4, gy - 14, hw * 2 + 8, 28);
    for (const s of [-1, 1]) { g.fillStyle = '#7a6a58'; g.beginPath(); g.arc(fx + s * ex, gy, 58, 0, 7); g.fill(); g.stroke(); g.fillStyle = down ? 'rgba(40,200,120,0.85)' : 'rgba(255,190,60,0.85)'; g.beginPath(); g.arc(fx + s * ex, gy, 42, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(fx + s * ex - 14, gy - 16, 12, 6, -0.6, 0, 7); g.fill(); } }
}
function headTex(o) {
  const q = { ...o, beard: o.beard ? Math.round(o.beard * 10) / 10 : 0, red: o.red ? Math.round(o.red * 5) / 5 : 0, look: Math.round((o.look ?? 0) * 4) / 4 };
  const k = JSON.stringify(q); if (headCache.has(k)) return headCache.get(k);
  const t = canvasTex(512, 800, (g, w, h) => drawHead(g, w, h, q)); headCache.set(k, t); return t;
}
const partTex = (w, h, draw) => canvasTex(w, h, (g) => { g.lineJoin = 'round'; g.lineCap = 'round'; draw(g, w, h); });
function shade(g, w, h) { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
function torsoTex(c) {
  return partTex(320, 400, (g, w, h) => {
    const path = () => { g.beginPath(); g.moveTo(70, 30); g.quadraticCurveTo(160, 8, 250, 30); g.quadraticCurveTo(288, 40, 290, 120); g.lineTo(292, 372); g.quadraticCurveTo(160, 392, 28, 372); g.lineTo(30, 120); g.quadraticCurveTo(32, 40, 70, 30); g.closePath(); };
    path(); g.fillStyle = c.shirt; g.fill(); g.save(); path(); g.clip(); shade(g, w, h);
    g.fillStyle = c.pants; g.fillRect(0, 300, w, 100); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 296, w, 10);
    if (c.style === 'hoodie') { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 6; g.beginPath(); g.roundRect(90, 190, 140, 80, 16); g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = 6; g.beginPath(); g.moveTo(135, 40); g.lineTo(130, 120); g.moveTo(185, 40); g.lineTo(190, 120); g.stroke(); }
    if (c.style === 'jacket') { g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 6; g.beginPath(); g.moveTo(160, 30); g.lineTo(160, 300); g.stroke(); g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(120, 28); g.lineTo(160, 110); g.lineTo(200, 28); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(60, 220, 60, 8); g.fillRect(200, 220, 60, 8); }
    if (c.style === 'suit') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(125, 28); g.lineTo(160, 160); g.lineTo(195, 28); g.fill(); g.fillStyle = c.tie || '#c0392b'; g.beginPath(); g.moveTo(160, 40); g.lineTo(148, 60); g.lineTo(160, 150); g.lineTo(172, 60); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(110, 30); g.lineTo(160, 200); g.lineTo(210, 30); g.stroke(); }
    if (c.style === 'vest') { g.fillStyle = c.vest; g.fillRect(0, 0, w, 300); g.fillStyle = c.shirt; g.beginPath(); g.moveTo(108, 20); g.lineTo(160, 190); g.lineTo(212, 20); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(108, 24); g.lineTo(160, 190); g.lineTo(212, 24); g.moveTo(160, 190); g.lineTo(160, 300); g.stroke(); g.fillStyle = '#e8d8a0'; for (const y of [220, 255]) { g.beginPath(); g.arc(150, y, 8, 0, 7); g.fill(); } g.fillStyle = c.tie || '#c0392b'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(160, 52); g.lineTo(118, 30); g.lineTo(118, 76); g.closePath(); g.moveTo(160, 52); g.lineTo(202, 30); g.lineTo(202, 76); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(160, 52, 11, 0, 7); g.fill(); g.stroke(); }
    if (c.style === 'coat') { g.fillStyle = c.shirt; g.fillRect(0, 290, w, 110); g.fillStyle = c.inner || '#8fb8e0'; g.beginPath(); g.moveTo(118, 22); g.lineTo(160, 170); g.lineTo(202, 22); g.fill(); g.fillStyle = '#5a3a6a'; g.beginPath(); g.moveTo(160, 36); g.lineTo(150, 56); g.lineTo(160, 150); g.lineTo(170, 56); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 6; g.beginPath(); g.moveTo(104, 26); g.lineTo(160, 190); g.lineTo(216, 26); g.moveTo(160, 190); g.lineTo(160, 400); g.stroke(); g.strokeRect(190, 140, 60, 50); g.lineWidth = 7; for (const [x, col] of [[204, '#c0392b'], [220, '#1446d8'], [236, '#222']]) { g.strokeStyle = col; g.beginPath(); g.moveTo(x, 118); g.lineTo(x, 150); g.stroke(); } }
    if (c.style === 'tee') { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.beginPath(); g.arc(160, 20, 46, 0.2, Math.PI - 0.2); g.stroke(); }
    const r = rng(c.shirt.length * 7); g.fillStyle = 'rgba(0,0,0,0.07)'; for (let i = 0; i < 30; i++) g.fillRect(r() * w, r() * 300, 6, 6);
    g.restore(); path(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke();
    g.beginPath(); g.moveTo(30, 300); g.quadraticCurveTo(160, 312, 290, 300); g.lineWidth = 8; g.stroke();
  });
}
const sleeveTex = (c, hand) => partTex(96, 260, (g, w, h) => {
  const len = hand ? 190 : 250;
  g.fillStyle = c.sleeve || c.shirt; g.beginPath(); g.roundRect(14, 6, 68, len - 6, 30); g.fill(); shade(g, w, h); g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(14, 6, 68, len - 6, 30); g.stroke();
  if (hand) { g.fillStyle = '#f7f3ea'; g.beginPath(); g.roundRect(18, 168, 60, 22, 8); g.fill(); g.stroke(); g.fillStyle = SKIN; g.beginPath(); g.arc(48, 218, 34, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(22, 205); g.quadraticCurveTo(6, 222, 22, 238); g.stroke(); }
});
const LEG_W = 380, LEG_PW = 0.27 * LEG_W / 140, SIT_K = 0.44;
const legCache = new Map();
function legTex(c, sh, sit) {
  sh = sh || { k: 'sneaker', col: c.shoe, s: 1 };
  const key = c.pants + '|' + JSON.stringify(sh) + '|' + !!sit; if (legCache.has(key)) return legCache.get(key);
  const t = partTex(LEG_W, 420, (g, w, h) => {
    const cx = LEG_W / 2, s = sh.s ?? 1, k = sh.k || 'sneaker', col = sh.col || c.shoe;
    g.fillStyle = c.pants; g.beginPath(); g.roundRect(cx - 36, 4, 72, 340, 26); g.fill();
    { const gr = g.createLinearGradient(cx - 36, 0, cx + 36, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = gr; g.fillRect(cx - 36, 4, 72, 340); }
    g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(cx - 36, 4, 72, 340, 26); g.stroke();
    g.save(); if (sit) { g.translate(0, 412); g.scale(1, 1 / SIT_K); g.translate(0, -412); }
    const rx = 50 * s, ry = 28 * Math.min(1.35, 0.8 + 0.25 * s), fx = cx + rx * 0.55 - 12, fy = 410 - ry;
    const ank = Math.min(56, rx * 1.4), ankTop = sit ? 412 - (412 - 330) * SIT_K : 330;
    g.lineWidth = 9; g.strokeStyle = INK;
    const bare = k === 'bare' || k === 'flip';
    g.fillStyle = bare ? SKIN : '#f4f4f4'; g.fillRect(cx - ank / 2, ankTop, ank, fy - ankTop); g.strokeRect(cx - ank / 2, ankTop, ank, fy - ankTop);
    if (k === 'boot') {
      const bw = Math.max(40, rx * 1.35), top = fy - 70 * Math.max(0.6, s);
      g.fillStyle = col; g.beginPath(); g.roundRect(cx - bw / 2, top, bw, fy - top + 6, 8); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#2a1c12'; g.fillRect(fx - rx - 4, 402, rx * 2 + 8, 12); g.strokeRect(fx - rx - 4, 402, rx * 2 + 8, 12);
      g.strokeStyle = '#e8d8b0'; g.lineWidth = 4; for (let y = top + 10; y < fy; y += 14) { g.beginPath(); g.moveTo(cx - bw * 0.25, y); g.lineTo(cx + bw * 0.25, y + 8); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(cx - bw / 2 + 6, top + 4, bw * 0.18, fy - top - 10);
    } else if (bare) {
      if (k === 'flip') { g.fillStyle = col; g.beginPath(); g.roundRect(fx - rx - 8, 398, rx * 2 + 22, 14, 7); g.fill(); g.stroke(); }
      g.fillStyle = SKIN; g.beginPath(); g.ellipse(fx, fy - (k === 'flip' ? 6 : 0), rx, ry, 0, 0, 7); g.fill(); g.stroke();
      const nt = 5, tr = Math.max(5, rx * 0.17); for (let i = 0; i < nt; i++) { const a = -0.15 - i * 0.28; g.fillStyle = SKIN; g.beginPath(); g.arc(fx + Math.cos(a) * rx * 0.86, fy - 6 + Math.sin(a) * ry * 0.9, tr * (i ? 0.85 : 1.1), 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); }
      if (k === 'flip') { g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.moveTo(fx + rx * 0.55, fy - ry * 0.4); g.lineTo(fx - rx * 0.1, fy - ry * 0.9); g.lineTo(fx - rx * 0.55, fy + ry * 0.4); g.stroke(); }
    } else {
      g.fillStyle = col; g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(fx + rx * 0.2, fy + ry * 0.3, rx * 0.7, ry * 0.45, 0, 0, Math.PI); g.fill();
      g.fillStyle = '#f3f3f3'; g.beginPath(); g.roundRect(fx - rx - 2, 400, rx * 2 + 4, 12, 6); g.fill(); g.lineWidth = 7; g.stroke();
      if (k === 'sneaker') { g.strokeStyle = sh.stripe || '#fff'; g.lineWidth = Math.max(5, 9 * s); g.beginPath(); g.moveTo(fx - rx * 0.6, fy + ry * 0.3); g.quadraticCurveTo(fx, fy - ry * 0.1, fx + rx * 0.5, fy - ry * 0.45); g.stroke();
        g.strokeStyle = '#fff'; g.lineWidth = Math.max(3, 5 * s); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(fx - rx * 0.15 + i * rx * 0.16, fy - ry * 0.85); g.lineTo(fx - rx * 0.05 + i * rx * 0.16, fy - ry * 0.5); g.stroke(); } }
      if (sh.gold) { g.fillStyle = 'rgba(255,215,80,0.9)'; g.beginPath(); g.arc(fx + rx * 0.45, fy - ry * 0.1, Math.max(5, 9 * s), 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(fx + rx * 0.35, fy - ry * 0.55, rx * 0.2, ry * 0.15, -0.3, 0, 7); g.fill();
    }
    g.restore();
  });
  legCache.set(key, t); return t;
}
function cutout(tex, wM, hM, pivotTop = true) {
  const geo = new THREE.PlaneGeometry(wM, hM); if (pivotTop) geo.translate(0, -hM / 2, 0);
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.95, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.18, side: THREE.DoubleSide });
  const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = false;
  o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  return o;
}
// props
const phoneLive = canvasTex(256, 480, (g, w, h, name = 'Manager', status = 'calling...') => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#26324f'); gr.addColorStop(1, '#0e1322'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 22px MX'; g.fillText('9:41', w / 2, 40);
  g.font = '900 30px MB'; fitText(g, name, w / 2, 120, w - 30, 30); g.font = '800 18px MX'; g.fillStyle = '#b9c3dd'; g.fillText(status, w / 2, 150);
  g.fillStyle = '#2ecc71'; g.beginPath(); g.arc(w / 2, 410, 36, 0, 7); g.fill();
});
function makePhone() { const g = new THREE.Group(); const b = rbox(0.12, 0.23, 0.02, 0.008, std(0x1d1f24, { rough: 0.3, metal: 0.5 })); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.2), new THREE.MeshBasicMaterial({ map: phoneLive, toneMapped: false })); s.position.z = 0.0125; b.add(s); g.add(b); return g; }
// 3D sneaker, length along +x (toe at +x), sole at y = 0. Shared geometry.
const SHOE_G = (() => {
  const ext = (shape, d, bev = 0) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; };
  const up = new THREE.Shape(); up.moveTo(-0.145, 0.03); up.lineTo(-0.15, 0.1); up.quadraticCurveTo(-0.148, 0.135, -0.118, 0.13); up.quadraticCurveTo(-0.08, 0.108, -0.048, 0.122); up.lineTo(-0.034, 0.152); up.quadraticCurveTo(-0.012, 0.156, -0.004, 0.126); up.lineTo(0.085, 0.078); up.quadraticCurveTo(0.148, 0.062, 0.15, 0.036); up.lineTo(0.145, 0.03); up.closePath();
  const so = new THREE.Shape(); so.moveTo(-0.158, 0); so.lineTo(0.135, 0); so.quadraticCurveTo(0.172, 0.004, 0.168, 0.045); so.lineTo(0.148, 0.038); so.lineTo(-0.158, 0.038); so.closePath();
  const sw = new THREE.Shape(); sw.moveTo(-0.11, 0.052); sw.quadraticCurveTo(0.0, 0.05, 0.085, 0.094); sw.lineTo(0.09, 0.083); sw.quadraticCurveTo(0.0, 0.034, -0.11, 0.042); sw.closePath();
  return { up: ext(up, 0.07, 0.012), sole: ext(so, 0.1, 0.006), sw: ext(sw, 0.1), lace: new THREE.BoxGeometry(0.012, 0.007, 0.07) };
})();
function makeShoe3D(col, s = 1, o = {}) {
  const g = new THREE.Group(), m = std(col, { rough: o.rough ?? 0.55, metal: o.metal ?? 0 });
  const add = (geo, mat) => { const k = mesh(geo, mat); g.add(k); return k; };
  add(SHOE_G.up, m); add(SHOE_G.sole, std(o.sole ?? 0xf4f4f4, { rough: 0.7 })); add(SHOE_G.sw, std(o.stripe ?? 0xffffff, { rough: 0.5 }));
  for (let i = 0; i < 4; i++) { const l = add(SHOE_G.lace, std(0xffffff, { rough: 0.6 })); const x = 0.008 + i * 0.02; l.position.set(x, 0.128 - x * 0.53 + 0.006, 0); l.rotation.z = -0.5; }
  g.scale.setScalar(s); return g;
}
const SHOE_COLS = [0xd8352a, 0x2a6fd0, 0xf0c020, 0x2e9e5a, 0x7d4fa8, 0xf08a24, 0x222222, 0xf4f4f4, 0xe84d8a, 0x18a6a0];
const SHOE_HEX = SHOE_COLS.map(c => '#' + c.toString(16).padStart(6, '0'));
function makeTape() { const g = new THREE.Group(); const b = rbox(0.12, 0.12, 0.05, 0.02, std(0xf2c230, { rough: 0.4 })); g.add(b); const t = box(0.22, 0.02, 0.03, std(0xf7e08a)); t.position.set(0.15, -0.04, 0); g.add(t); return g; }
function makeBox(col = 0xe8742a) { const g = new THREE.Group(); const b = box(0.5, 0.22, 0.32, std(col, { rough: 0.85 })); g.add(b); const lid = box(0.52, 0.05, 0.34, std(0xf4ede0, { rough: 0.8 })); lid.position.y = 0.12; g.add(lid); return g; }

function makeToon(c) {
  const root = new THREE.Group(), flip = new THREE.Group(); root.add(flip);
  const hips = new THREE.Group(); hips.position.y = 0.78; flip.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const tor = cutout(torsoTex(c), 0.66, 0.82, false); tor.position.y = 0.33; torso.add(tor);
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.66, 0.012); torso.add(headPivot);
  const headM = cutout(headTex({ hat: c.hat, hatColor: c.hatColor }), 0.7, 1.09, false); headM.position.y = 0.38; headPivot.add(headM);
  const limb = (parent, x, y, z, texA, texB, la, lb, wA) => {
    const a = new THREE.Group(); a.position.set(x, y, z); parent.add(a);
    a.add(cutout(texA, wA, la * 1.04));
    let b = null, end = null;
    if (texB) { b = new THREE.Group(); b.position.y = -la + 0.04; a.add(b); b.add(cutout(texB, wA, lb)); end = new THREE.Group(); end.position.set(0, -lb * 0.84, 0.01); b.add(end); }
    return { a, b, end };
  };
  const up = sleeveTex(c, false), fo = sleeveTex(c, true);
  const armF = limb(torso, 0.24, 0.62, 0.03, up, fo, 0.3, 0.36, 0.13), armB = limb(torso, -0.24, 0.62, -0.03, up, fo, 0.3, 0.36, 0.13);
  const legF = limb(hips, 0.13, 0.05, 0.005, legTex(c, c.feet?.[0]), null, 0.84, 0, LEG_PW), legB = limb(hips, -0.13, 0.05, -0.005, legTex(c, c.feet?.[1]), null, 0.84, 0, LEG_PW);
  const held = {};
  for (const [side, arm] of [['F', armF], ['B', armB]]) {
    const ph = makePhone(); ph.position.set(0, 0.02, 0.04); ph.visible = false; arm.end.add(ph);
    const sh = makeShoe3D(0xd8352a, 1.1); sh.position.set(0.0, -0.05, 0.08); sh.rotation.z = 0.3; sh.visible = false; arm.end.add(sh);
    const tp = makeTape(); tp.position.set(0.02, -0.02, 0.06); tp.visible = false; arm.end.add(tp);
    const bx = makeBox(); bx.position.set(0.1, -0.02, 0.12); bx.visible = false; arm.end.add(bx);
    const mg = new THREE.Group(); { const ring = mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 24), std(0x2a2a2a, { metal: 0.6, rough: 0.3 })); const lens = mesh(new THREE.CircleGeometry(0.085, 24), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.35, roughness: 0.05 })); const hd = box(0.03, 0.16, 0.03, std(0x6b3f24)); hd.position.y = -0.17; mg.add(ring, lens, hd); mg.position.set(0, 0.12, 0.06); } mg.visible = false; arm.end.add(mg);
    held[side] = { phone: ph, shoe: sh, tape: tp, box: bx, mag: mg };
  }
  return { c, root, flip, hips, torso, headPivot, headM, armF, armB, legF, legB, held };
}
// pose: {x,z,gy, face(+1 right / -1 left), y, lean, ht, aF:[shoulder,elbow], aB, lF, lB, liftF, liftB, sit, ex:{face}, hold:{F,B}}
function pose(ch, p) {
  ch.root.position.set(p.x ?? 0, p.gy ?? 0, p.z ?? 0); ch.root.visible = p.visible ?? true; ch.root.scale.setScalar(p.scale ?? 1);
  ch.flip.scale.x = p.face ?? 1; ch.flip.rotation.z = p.tilt ?? 0; ch.flip.position.y = p.lift ?? 0;
  ch.hips.position.y = 0.78 + (p.y ?? 0) - (p.sit ? 0.42 : 0);
  ch.torso.rotation.z = -(p.lean ?? 0);
  ch.headPivot.rotation.z = -(p.ht ?? 0);
  const arm = (a, v, s) => { v = v || [0.12, 0.1]; a.a.rotation.z = s * v[0]; a.b.rotation.z = s * v[1]; };
  arm(ch.armF, p.aF, 1); arm(ch.armB, p.aB, -1);
  ch.legF.a.rotation.z = p.lF ?? 0; ch.legB.a.rotation.z = -(p.lB ?? 0);
  ch.legF.a.position.y = 0.05 + (p.liftF ?? 0); ch.legB.a.position.y = 0.05 + (p.liftB ?? 0);
  ch.legF.a.scale.y = ch.legB.a.scale.y = p.sit ? SIT_K : 1;
  const e = { hat: ch.c.hat, hatColor: ch.c.hatColor, stache: !!ch.c.stache, hair: ch.c.hair, glasses: ch.c.glasses, goggles: ch.c.goggles, look: 0.5, ...(p.ex || {}) };
  const t = headTex(e); ch.headM.material.map = ch.headM.material.emissiveMap = t; ch.headM.customDepthMaterial.map = t;
  const sF = p.shoeF || ch.c.feet?.[0], sB = p.shoeB || ch.c.feet?.[1];
  for (const [leg, sh] of [[ch.legF, sF], [ch.legB, sB]]) { const lt = legTex(ch.c, sh, p.sit); const mm = leg.a.children[0]; if (mm.material.map !== lt) { mm.material.map = mm.material.emissiveMap = lt; mm.customDepthMaterial.map = lt; mm.material.needsUpdate = true; } }
  for (const s of ['F', 'B']) for (const k in ch.held[s]) ch.held[s][k].visible = p.hold?.[s] === k;
}
const blinkE = (t, s = 0) => ((t + s * 1.7) % 3.3) < 0.1;
const IDLE = (t, s = 0) => ({ y: Math.sin(t * 2.6 + s) * 0.01, aF: [0.14 + Math.sin(t * 2 + s) * 0.03, 0.12], aB: [0.14 + Math.sin(t * 2 + s + 1) * 0.03, 0.12], ht: Math.sin(t * 1.7 + s) * 0.03 });
function WALK(t, f = 1.7, amp = 1) { const ph = t * f * Math.PI * 2, s = Math.sin(ph); return { y: Math.abs(Math.cos(ph)) * 0.04 * amp, lF: s * 0.18 * amp, lB: s * 0.18 * amp, liftF: Math.max(0, s) * 0.08 * amp, liftB: Math.max(0, -s) * 0.08 * amp, aF: [0.15 + s * 0.35 * amp, 0.3], aB: [0.15 - s * 0.35 * amp, 0.3], ht: Math.sin(ph) * 0.03, lean: 0.05 * amp }; }
function RUN(t) { const p = WALK(t, 2.9, 1.8); p.lean = 0.22; p.aF = [0.6 + Math.sin(t * 18) * 0.6, 1.4]; p.aB = [0.6 - Math.sin(t * 18) * 0.6, 1.4]; return p; }

const ex = (o) => ({ ex: o });
const talk = (t, s = 0) => (Math.sin(t * 23 + s) + Math.sin(t * 13.7 + s * 2) > 0.2 ? 'open' : 'flat');

// ---------- cast ----------
const BIG = 2.4, SMALL = 0.5; // Tom's feet: left = size 14, right = size 3
const TOM = { hat: 'cap', hatColor: '#2f6fd0', shirt: '#3e8edb', pants: '#c9b48a', shoe: '#7a4a2a', style: 'hoodie', feet: [{ k: 'sneaker', col: '#8a5a3a', s: BIG }, { k: 'sneaker', col: '#8a5a3a', s: SMALL }] };
const SALES = { hat: 'none', hair: '#2a1d14', stache: true, shirt: '#f4f1ea', vest: '#7a2a3a', tie: '#1c1a1a', pants: '#2c2c34', shoe: '#1a1a1a', style: 'vest', feet: [{ k: 'dress', col: '#1a1a1a', s: 1 }, { k: 'dress', col: '#1a1a1a', s: 1 }] };
const BOSS = { hat: 'bald', hair: '#7a746c', glasses: true, shirt: '#5f6670', sleeve: '#5f6670', tie: '#2f6fd0', pants: '#4f555e', shoe: '#1a1a1a', style: 'suit', feet: [{ k: 'dress', col: '#3a2416', s: 1 }, { k: 'dress', col: '#3a2416', s: 1 }] };
const DOC = { hat: 'wild', hair: '#f4f4f4', goggles: 'up', shirt: '#f7f7f4', inner: '#8fb8e0', pants: '#3b4a66', shoe: '#222', style: 'coat', feet: [{ k: 'sneaker', col: '#d8d8d8', s: 1 }, { k: 'sneaker', col: '#d8d8d8', s: 1 }] };
const tom = makeToon(TOM), sales = makeToon(SALES), boss = makeToon(BOSS), doc = makeToon(DOC);
const chars = [tom, sales, boss, doc]; chars.forEach(c => scene.add(c.root));
const CUSTOM = [{ k: 'sneaker', col: '#d8352a', s: BIG, gold: true, stripe: '#ffd54a' }, { k: 'sneaker', col: '#d8352a', s: SMALL, gold: true, stripe: '#ffd54a' }];
const BARE = [{ k: 'bare', s: BIG }, { k: 'bare', s: SMALL }];
const LEAVE = [{ k: 'flip', col: '#18a6a0', s: BIG }, { k: 'boot', col: '#6b4226', s: SMALL }];

// ---------- worlds ----------
const worlds = {};
function world(name, x) { const g = new THREE.Group(); g.position.x = x; scene.add(g); worlds[name] = g; return g; }
const foliageMat = std(0x4f9a45, { rough: 0.9, unique: true });
function tree(g, x, z, s = 1) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
  const tr = mesh(new THREE.CylinderGeometry(0.16, 0.26, 2.2, 10), std(0x7a5232, { rough: 1 })); tr.position.y = 1.1; t.add(tr);
  const r = rng(Math.floor(Math.abs(x * 13 + z * 7) + 99));
  for (let i = 0; i < 6; i++) { const f = mesh(new THREE.SphereGeometry(0.75 + r() * 0.4, 14, 10), foliageMat); f.position.set((r() - 0.5) * 1.4, 2.6 + r() * 1.2, (r() - 0.5) * 1.4); t.add(f); }
  const pot = mesh(new THREE.CylinderGeometry(0.7, 0.6, 0.5, 16), std(0x8f8a80, { rough: 1 })); pot.position.y = 0.25; t.add(pot);
  g.add(t); return t;
}
function lamp(g, x, z, h = 4.2) { const p = mesh(new THREE.CylinderGeometry(0.07, 0.1, h, 10), std(0x2a2d33, { rough: 0.4, metal: 0.6 })); p.position.set(x, h / 2, z); g.add(p); const hd = rbox(0.5, 0.3, 0.5, 0.06, std(0x2a2d33, { rough: 0.4, metal: 0.6 })); hd.position.set(x, h + 0.1, z); g.add(hd); const b = mesh(new THREE.SphereGeometry(0.14, 12, 8), std(0xffe2a0, { emissive: 0xffd27a, ei: 2.5 }), { cast: false }); b.position.set(x, h - 0.08, z); g.add(b); }
function pendant(g, x, y, z, col = 0x2f5d50, light = 0xffc27a, power = 9) {
  const cord = box(0.03, 1.6, 0.03, std(0x111111)); cord.position.set(x, y + 0.9, z); g.add(cord);
  const sh = mesh(new THREE.ConeGeometry(0.42, 0.38, 20, 1, true), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide })); sh.position.set(x, y, z); g.add(sh);
  const bulb = mesh(new THREE.SphereGeometry(0.13, 12, 8), std(0xfff0c0, { emissive: 0xffd590, ei: 4 }), { cast: false }); bulb.position.set(x, y - 0.17, z); g.add(bulb);
  const pl = new THREE.PointLight(light, power, 9, 1.6); pl.position.set(x, y - 0.35, z); g.add(pl); return pl;
}
const stripes = (a, b, n = 16) => canvasTex(512, 128, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n, h); } g.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(i * w / n + w / n / 2, h, w / n / 2, Math.PI, 0); g.fill(); } });

// SHOP exterior (x = 400)
const OX = 400;
const shopX = world('shopX', OX);
const doorL = new THREE.Group(), doorR = new THREE.Group();
{ const gr = mesh(new THREE.PlaneGeometry(400, 400), std(0xffffff, { map: T.tiles, rough: 0.95 }), { cast: false }); gr.rotation.x = -Math.PI / 2; shopX.add(gr);
  const road = box(400, 0.04, 6, std(0xffffff, { map: T.asphalt, rough: 0.95 }), { cast: false }); road.position.set(0, 0.03, 8); shopX.add(road);
  for (let i = -40; i < 40; i++) { const l = box(1.6, 0.05, 0.18, std(0xf2c230), { cast: false }); l.position.set(i * 3.5, 0.06, 8); shopX.add(l); }
  const curb = box(400, 0.18, 0.25, std(0xb4ada0), { cast: false }); curb.position.set(0, 0.09, 4.9); shopX.add(curb);
  const f = box(15, 9, 1, std(0xffffff, { map: T.brick, rough: 1 })); f.position.set(0, 4.5, -3); shopX.add(f);
  const cor = box(15.4, 0.4, 1.3, std(0xe8e0d0, { rough: 0.8 })); cor.position.set(0, 9.0, -2.9); shopX.add(cor);
  const fr = rbox(14, 4.2, 0.3, 0.06, std(0x7a1f2a, { rough: 0.5 })); fr.position.set(0, 2.4, -2.45); shopX.add(fr);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.7), new THREE.MeshStandardMaterial({ map: signTex('SHOE PALACE', '#ffd54a', '#7a1f2a'), roughness: 0.6 })); sign.position.set(0, 6.9, -2.45); shopX.add(sign);
  const glass = std(0xb8d6ea, { rough: 0.05, metal: 0.5 });
  for (const x of [-4.5, 4.5]) { const w = box(3.8, 3.2, 0.1, glass); w.position.set(x, 2.5, -2.28); shopX.add(w);
    for (let i = 0; i < 3; i++) { const ped = box(0.7, 0.5 + i * 0.25, 0.5, std(0xf4ede0)); ped.position.set(x - 1.1 + i * 1.1, 1.0 + i * 0.12, -2.0); shopX.add(ped); const s = makeShoe3D(SHOE_COLS[(i + (x > 0 ? 3 : 0)) % 10], 1.6); s.position.set(x - 1.1 + i * 1.1, 1.25 + i * 0.25, -2.0); s.rotation.y = 0.4; shopX.add(s); } }
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), std(0xffffff, { map: stripes('#f3efe4', '#c0392b'), rough: 0.8 })); awn.material.side = THREE.DoubleSide; awn.rotation.x = -1.0; awn.position.set(0, 5.0, -1.6); awn.castShadow = true; shopX.add(awn);
  for (const [d, s] of [[doorL, 1], [doorR, -1]]) { d.position.set(-1.2 * s, 0, -2.25); const p = rbox(1.2, 3, 0.12, 0.03, std(0x7a1f2a, { rough: 0.5 })); p.position.set(0.6 * s, 1.5, 0); d.add(p); const gl = box(0.75, 1.7, 0.14, glass); gl.position.set(0.6 * s, 1.75, 0); d.add(gl); shopX.add(d); }
  const big = makeShoe3D(0xd8352a, 9); big.position.set(0, 9.2, -2.9); big.rotation.y = 0.15; shopX.add(big);
  const r = rng(11); const cols = [['#e8d6b8', '#5b8bd6'], ['#c9d7e8', '#2b3b55'], ['#f2b8a0', '#5b6fa8'], ['#bfe3c8', '#365a75']];
  for (let i = 0; i < 8; i++) { const x = i < 4 ? -14 - i * 10 : 14 + (i - 4) * 10; const [c1, c2] = cols[i % 4]; const hgt = 10 + r() * 8; const t = windowsTex(c1, c2, 0.15); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, hgt / 3);
    const b = box(10, hgt, 6, std(0xffffff, { map: t, rough: 0.8 })); b.position.set(x, hgt / 2, -5.6); shopX.add(b);
    const aw = box(7, 0.1, 1.4, std([0x2e86c1, 0x27ae60, 0xd68910, 0x8e44ad][i % 4], { rough: 0.7 })); aw.position.set(x, 3.1, -1.9); aw.rotation.x = 0.25; shopX.add(aw); }
  for (let i = -4; i <= 4; i++) { if (i === 0) continue; tree(shopX, i * 7.5, 3.2, 0.75); }
  for (let i = -4; i <= 4; i++) lamp(shopX, i * 7.5 + 3.75, 4.2);
}

// SHOP interior (x = 600)
const SX = 600;
const shopI = world('shopI', SX);
const meterLive = canvasTex(320, 200, (g, w, h, txt = '', col = '#5dff9a') => { g.fillStyle = '#0d1a14'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(93,255,154,0.06)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 3); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = 18; fitText(g, txt, w / 2, h / 2 + 6, w - 30, 130); });
const plateTex = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c9ccd2'); gr.addColorStop(1, '#8e939b'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.fillStyle = '#2a2a2a'; g.font = '800 20px MX'; g.textAlign = 'center'; for (let i = 0; i <= 30; i++) { const x = 20 + i * 15.7; g.lineWidth = i % 2 ? 2 : 4; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, i % 2 ? 22 : 40); g.stroke(); if (!(i % 2)) g.fillText(String(i / 2), x, 62); } g.fillStyle = '#1446d8'; g.fillRect(0, h - 40, w, 40); g.fillStyle = '#fff'; g.font = '900 24px MB'; g.fillText('SIZE-O-MATIC', w / 2, h - 12); });
const pairsLive = canvasTex(400, 520, (g, w, h, n = 0) => { g.fillStyle = '#2b3a33'; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ['#fff'], 2, 81); g.strokeStyle = '#8a5a30'; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26); g.fillStyle = '#f4f1ea'; g.textAlign = 'center'; g.font = '800 44px MX'; g.fillText('PAIRS', w / 2, 110); g.fillText('TRIED:', w / 2, 165); g.font = '900 210px MB'; g.fillText(String(n), w / 2, 400); });
const boxes = [], boxBase = [];
const shopLights = [];
let meterScreen, pairsBoard, displayShoe, tagW, regScreen;
{ const fl = mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, { map: T.planks, rough: 0.55 }), { cast: false }); fl.rotation.x = -Math.PI / 2; shopI.add(fl);
  const wallT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f1d9d2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2000, ['#e0c4bb', '#fae9e4'], 3, 17); for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(180,90,90,0.12)'; g.fillRect(x, 0, 22, h); } }, [8, 3]);
  const back = box(30, 8, 0.4, std(0xffffff, { map: wallT, rough: 0.95 })); back.position.set(0, 4, -7); shopI.add(back);
  const side = box(0.4, 8, 30, std(0xffffff, { map: wallT, rough: 0.95 })); side.position.set(-8, 4, 3); shopI.add(side);
  const wain = box(30, 1.0, 0.1, std(0xffffff, { map: T.wainscot, rough: 0.6 })); wain.position.set(0, 0.5, -6.75); shopI.add(wain);
  const ceil = box(30, 0.3, 30, std(0xf4ede0, { rough: 0.9 })); ceil.position.set(0, 7.6, 3); shopI.add(ceil);
  const shelfWood = std(0xf4ede0, { rough: 0.5 }), r = rng(31);
  for (let s = 0; s < 4; s++) { const shelf = box(12, 0.1, 0.8, shelfWood); shelf.position.set(0, 1.0 + s * 1.3, -6.45); shopI.add(shelf);
    for (let i = 0; i < 16; i++) { const sh = makeShoe3D(SHOE_COLS[Math.floor(r() * 10)], 1.9); sh.position.set(-5.5 + i * 0.73, 1.05 + s * 1.3, -6.35); sh.rotation.y = (r() - 0.5) * 0.5; shopI.add(sh); } }
  for (const sx of [-6.1, 6.1]) { const up = box(0.15, 5.4, 0.85, shelfWood); up.position.set(sx, 2.7, -6.45); shopI.add(up); }
  for (let s = 0; s < 4; s++) { const shelf = box(0.8, 0.1, 11, shelfWood); shelf.position.set(-7.45, 1.0 + s * 1.3, 1.5); shopI.add(shelf);
    for (let i = 0; i < 14; i++) { const sh = makeShoe3D(SHOE_COLS[Math.floor(r() * 10)], 1.9); sh.position.set(-7.35, 1.05 + s * 1.3, -3.6 + i * 0.75); sh.rotation.y = -Math.PI / 2 + (r() - 0.5) * 0.4; shopI.add(sh); } }
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), new THREE.MeshStandardMaterial({ map: signTex('PERFECT FIT GUARANTEED', '#7a1f2a', '#ffd54a'), roughness: 0.7 })); ban.position.set(0, 6.3, -6.78); shopI.add(ban);
  // bench
  const cush = rbox(3.0, 0.16, 0.7, 0.06, std(0xa8323e, { rough: 0.8 })); cush.position.set(-0.3, 0.45, -3.55); shopI.add(cush);
  for (const x of [-1.6, 1.0]) { const l = box(0.1, 0.4, 0.6, std(0x3a2a20)); l.position.set(x, 0.2, -3.55); shopI.add(l); }
  const bk = rbox(3.0, 0.7, 0.12, 0.05, std(0xa8323e, { rough: 0.8 })); bk.position.set(-0.3, 0.9, -3.9); shopI.add(bk);
  // measuring plate + size meter
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.5), [std(0x8e939b), std(0x8e939b), new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35, metalness: 0.4 }), std(0x8e939b), std(0x8e939b), std(0x8e939b)]); plate.position.set(-0.15, 0.017, -3.1); plate.receiveShadow = true; shopI.add(plate);
  const meter = rbox(0.5, 0.36, 0.1, 0.03, std(0x2a2d33, { rough: 0.4, metal: 0.4 })); meter.position.set(0.3, 0.62, -3.3); shopI.add(meter);
  const post = box(0.05, 0.45, 0.05, std(0x2a2d33)); post.position.set(0.3, 0.22, -3.3); const foot = box(0.3, 0.03, 0.25, std(0x2a2d33)); foot.position.set(0.3, 0.015, -3.3); shopI.add(foot); shopI.add(post);
  meterScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.27), new THREE.MeshBasicMaterial({ map: meterLive, toneMapped: false })); meterScreen.position.set(0.3, 0.62, -3.245); shopI.add(meterScreen);
  // pairs-tried chalkboard (A-frame)
  pairsBoard = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.04), new THREE.MeshStandardMaterial({ map: pairsLive, roughness: 0.9 })); pairsBoard.position.set(1.75, 0.62, -3.3); pairsBoard.rotation.set(-0.12, -0.25, 0); shopI.add(pairsBoard);
  for (const x of [-0.38, 0.38]) { const leg = box(0.05, 1.25, 0.05, std(0x8a5a30)); leg.position.set(1.75 + x * 0.97, 0.6, -3.38 + x * 0.24); leg.rotation.x = -0.12; shopI.add(leg); }
  // display pedestal
  const ped = mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.0, 32), std(0xf4ede0, { rough: 0.3 })); ped.position.set(2.8, 0.5, -4.8); shopI.add(ped);
  displayShoe = makeShoe3D(0xd8352a, 2.6); displayShoe.position.set(2.8, 1.0, -4.8); shopI.add(displayShoe);
  const dome = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), { cast: false }); dome.position.set(2.8, 1.45, -4.8); shopI.add(dome);
  // box stack (grows in the montage)
  for (let i = 0; i < 24; i++) { const b = makeBox([0xe8742a, 0x2a6fd0, 0xf4f4f4, 0xd8352a][i % 4]); const col = i % 3, row = Math.floor(i / 3); const p = V(-2.65 + col * 0.56 + (r() - 0.5) * 0.06, 0.135 + row * 0.27, -3.0); b.position.copy(p); b.rotation.y = (r() - 0.5) * 0.2; boxBase.push({ p, ry: b.rotation.y, d: V((r() - 0.5) * 3, 0, 0.6 + r() * 1.5), rz: (r() - 0.5) * 4 }); boxes.push(b); shopI.add(b); }
  // counter + register
  const cnt = rbox(3.2, 1.1, 1.0, 0.05, std(0x7a1f2a, { rough: 0.5 })); cnt.position.set(4.8, 0.55, -1.2); shopI.add(cnt);
  const top = rbox(3.4, 0.08, 1.15, 0.03, std(0xf4ede0, { rough: 0.3 })); top.position.set(4.8, 1.14, -1.2); shopI.add(top);
  const reg = rbox(0.6, 0.3, 0.45, 0.04, std(0x2a2d33, { rough: 0.4, metal: 0.4 })); reg.position.set(5.6, 1.33, -1.35); shopI.add(reg);
  regScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.22), new THREE.MeshBasicMaterial({ color: 0x5dff9a, toneMapped: false })); regScreen.position.set(5.6, 1.6, -1.4); regScreen.rotation.y = -0.4; shopI.add(regScreen);
  const regPost = box(0.05, 0.2, 0.05, std(0x2a2d33)); regPost.position.set(5.6, 1.5, -1.45); shopI.add(regPost);
  for (let i = 0; i < 10; i++) { const b = makeBox([0xe8742a, 0xf4f4f4][i % 2]); b.position.set(4.0 + (i % 5) * 0.56, 0.12 + Math.floor(i / 5) * 0.27, -4.0); shopI.add(b); }
  const rug = mesh(new THREE.CircleGeometry(2.4, 40), std(0x2f5d50, { rough: 1 }), { cast: false }); rug.rotation.x = -Math.PI / 2; rug.position.set(-0.2, 0.01, -2.6); shopI.add(rug);
  for (const [lx, lz] of [[-2.5, -3.2], [1.5, -3.2], [4.8, -1.2], [0, 2.0]]) shopLights.push(pendant(shopI, lx, 5.75, lz, 0x7a1f2a));
}
// price tag (two-sided card on the counter)
const tagTex = canvasTex(420, 300, (g, w, h) => { g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2018'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#2a2018'; g.textAlign = 'center'; g.font = '800 34px MX'; g.fillText('CUSTOM PAIR', w / 2, 66); g.fillStyle = '#c0392b'; fitText(g, '$10,000', w / 2, 188, w - 50, 120); g.fillStyle = '#2a2018'; g.font = '800 30px MX'; g.fillText('+ tax', w / 2, 250); });
const tagBack = canvasTex(420, 300, (g, w, h) => { g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2018'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#2a2018'; g.textAlign = 'center'; g.font = '900 56px MB'; g.fillText('PRICE', w / 2, 170); });
tagW = new THREE.Group(); { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.8 })); f.position.z = 0.002; const b = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ map: tagBack, roughness: 0.8 })); b.rotation.y = Math.PI; b.position.z = -0.002; tagW.add(f, b); } scene.add(tagW);
const receiptTex = canvasTex(300, 520, (g, w, h) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 20) { g.fillStyle = '#000'; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 10, h - 12); g.lineTo(x + 20, h); g.fill(); } g.fillStyle = '#2a2a2a'; g.textAlign = 'center'; g.font = '900 30px MB'; g.fillText('BARGAIN BIN', w / 2, 60); g.font = '800 22px MX'; g.textAlign = 'left'; g.fillText('1 FLIP-FLOP', 22, 140); g.fillText('1 BOOT', 22, 186); g.textAlign = 'right'; g.fillText('$3.50', w - 22, 140); g.fillText('$3.50', w - 22, 186); g.fillRect(22, 214, w - 44, 4); g.textAlign = 'left'; g.font = '900 34px MB'; g.fillText('TOTAL', 22, 270); g.textAlign = 'right'; g.fillStyle = '#c0392b'; g.fillText('$7.00', w - 22, 270); g.fillStyle = '#2a2a2a'; g.textAlign = 'center'; g.font = '800 20px MX'; g.fillText('NO REFUNDS', w / 2, 340); g.fillText('THANK YOU!', w / 2, 372); for (let i = 0; i < 40; i++) g.fillRect(40 + i * 5.5, 410, i % 3 ? 2 : 4, 60); });
const receiptW = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.52), new THREE.MeshStandardMaterial({ map: receiptTex, roughness: 0.9, side: THREE.DoubleSide })); scene.add(receiptW);

// LAB (x = 800)
const LX = 800;
const lab = world('lab', LX);
const blueTex = canvasTex(1024, 680, (g, w, h) => { g.fillStyle = '#1d4f8f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 2; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = '#eaf4ff'; g.fillStyle = '#eaf4ff'; g.lineWidth = 6; g.textAlign = 'center'; g.font = '900 54px MB'; g.fillText("PROJECT: TOM'S FEET", w / 2, 80);
  const foot = (x, y, s) => { g.beginPath(); g.ellipse(x, y, 60 * s, 130 * s, 0, 0, 7); g.stroke(); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x - 40 * s + i * 20 * s, y - 145 * s + Math.abs(i - 1) * 6 * s, 11 * s, 0, 7); g.stroke(); } };
  foot(300, 400, 1.9); foot(760, 470, 0.45); g.font = '900 64px MB'; g.fillText('L = 14', 300, 640); g.fillText('R = 3', 760, 600);
  g.setLineDash([14, 10]); g.beginPath(); g.moveTo(470, 180); g.lineTo(470, 640); g.stroke(); g.setLineDash([]); g.font = '800 30px MX'; g.fillText('?!', 860, 330); g.fillText('?!?!', 620, 220); speckle(g, w, h, 500, ['#fff'], 2, 93); });
const clockTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fbf8f0'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#2a2a2a'; g.stroke(); g.fillStyle = '#2a2a2a'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 98 - 4, 128 - Math.cos(a) * 98 - 10, 8, 20); } });
const clock = new THREE.Group(), hourH = new THREE.Group(), minH = new THREE.Group();
let labWin, labPL, sparks;
{ const fl = mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3d4a52'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#2f3a40', '#4a5860'], 3, 41); g.strokeStyle = '#2a3238'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); }, [30, 30]), rough: 0.5 }), { cast: false }); fl.rotation.x = -Math.PI / 2; lab.add(fl);
  const wallT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2f5e66'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1800, ['#284f56', '#3a6d76'], 3, 43); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, 4); }, [8, 3]);
  const back = box(30, 8, 0.4, std(0xffffff, { map: wallT, rough: 0.9 })); back.position.set(0, 4, -5.2); lab.add(back);
  const side = box(0.4, 8, 30, std(0xffffff, { map: wallT, rough: 0.9 })); side.position.set(-6.5, 4, 3); lab.add(side);
  const ceil = box(30, 0.3, 30, std(0x22292e)); ceil.position.set(0, 7.6, 3); lab.add(ceil);
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.86), new THREE.MeshStandardMaterial({ map: blueTex, roughness: 0.8 })); bp.position.set(0.3, 2.9, -4.98); lab.add(bp);
  const bench = rbox(3.4, 0.1, 1.1, 0.03, std(0x8a6a4a, { rough: 0.6 })); bench.position.set(1.4, 1.0, -3.6); lab.add(bench);
  for (const [x, z] of [[-0.2, -3.2], [3.0, -3.2], [-0.2, -4.0], [3.0, -4.0]]) { const l = box(0.08, 1.0, 0.08, std(0x3a3a3a, { metal: 0.6, rough: 0.4 })); l.position.set(x, 0.5, z); lab.add(l); }
  const cols = [0x3dff8a, 0xb45dff, 0x3dc8ff, 0xffd23d];
  for (let i = 0; i < 6; i++) { const h = 0.25 + (i % 3) * 0.12; const gl = mesh(new THREE.CylinderGeometry(0.08, 0.1, h, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.05 })); gl.position.set(2.1 + (i % 3) * 0.28, 1.05 + h / 2, -3.85 + Math.floor(i / 3) * 0.3); lab.add(gl); const liq = mesh(new THREE.CylinderGeometry(0.07, 0.085, h * 0.6, 16), std(cols[i % 4], { emissive: cols[i % 4], ei: 1.4 }), { cast: false }); liq.position.set(gl.position.x, 1.05 + h * 0.3, gl.position.z); lab.add(liq); }
  const wip = makeShoe3D(0xd8352a, 3.2, { stripe: 0xffd54a }); wip.position.set(0.9, 1.05, -3.5); wip.rotation.y = 0.35; lab.add(wip);
  for (const [x, w] of [[-4.8, 1.4], [-3.2, 1.0]]) { const m = rbox(w, 2.6, 0.9, 0.06, std(0x6c7a82, { rough: 0.4, metal: 0.5 })); m.position.set(x, 1.3, -4.4); lab.add(m); for (let i = 0; i < 6; i++) { const b = mesh(new THREE.SphereGeometry(0.06, 10, 8), std(cols[i % 4], { emissive: cols[i % 4], ei: 2 }), { cast: false }); b.position.set(x - w / 2 + 0.25 + (i % 3) * (w - 0.5) / 2, 1.9 + Math.floor(i / 3) * 0.25, -3.93); lab.add(b); } const dial = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 20), std(0xf4f1ea)); dial.rotation.x = Math.PI / 2; dial.position.set(x, 1.2, -3.93); lab.add(dial); }
  clock.position.set(-2.4, 4.9, -4.95); const face = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.6 })); clock.add(face); const rim = mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 40), std(0x2a2a2a, { metal: 0.6, rough: 0.3 })); clock.add(rim);
  const hh = box(0.05, 0.32, 0.02, std(0x1a1a1a)); hh.position.y = 0.14; hourH.add(hh); hourH.position.z = 0.02; const mh = box(0.035, 0.48, 0.02, std(0xc0392b)); mh.position.y = 0.22; minH.add(mh); minH.position.z = 0.035; clock.add(hourH, minH); lab.add(clock);
  labWin = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.9), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, toneMapped: false })); labWin.position.set(4.2, 3.1, -4.98); lab.add(labWin);
  const wf = rbox(1.8, 2.1, 0.1, 0.03, std(0xf4f1ea)); wf.position.set(4.2, 3.1, -5.02); lab.add(wf); const wb = box(0.06, 1.9, 0.05, std(0xf4f1ea)); wb.position.set(4.2, 3.1, -4.95); lab.add(wb); const wb2 = box(1.6, 0.06, 0.05, std(0xf4f1ea)); wb2.position.set(4.2, 3.1, -4.95); lab.add(wb2);
  const stool = new THREE.Group(); const seat = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20), std(0x2a2d33, { rough: 0.5 })); seat.position.y = 0.48; stool.add(seat); const sp = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.46, 8), std(0x9aa0a8, { metal: 0.8, rough: 0.3 })); sp.position.y = 0.24; stool.add(sp); stool.position.set(-1.5, 0, -3.0); lab.add(stool);
  pendant(lab, -1.2, 5.6, -2.8, 0x6c7a82, 0xdff0ff, 10); pendant(lab, 1.6, 5.6, -3.2, 0x6c7a82, 0xdff0ff, 10);
  labPL = new THREE.PointLight(0x3dff8a, 0, 6, 1.8); labPL.position.set(0.9, 1.6, -3.0); lab.add(labPL);
}
sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Array(120 * 3).fill(0), 3)), new THREE.PointsMaterial({ color: 0xffd27a, size: 0.05, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sparks.frustumCulled = false; scene.add(sparks);
function burst(origin, lt, seed = 1, spread = 1.6, n = 120) { const r = rng(seed), a = sparks.geometry.attributes.position; for (let i = 0; i < n; i++) { const d = V(r() - 0.5, r() * 0.9 + 0.2, r() - 0.5).normalize().multiplyScalar(spread * (0.4 + r())), tt = (lt + r() * 0.3) % 0.6; a.setXYZ(i, origin.x + d.x * tt, origin.y + d.y * tt - 4.9 * tt * tt, origin.z + d.z * tt); } a.needsUpdate = true; sparks.visible = true; }
const puffTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(240,240,240,0.95)'); gr.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const puffs = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
function puff(o, u, seed = 3, size = 0.5) { const r = rng(seed); puffs.forEach((p, i) => { p.visible = true; const a = r() * 6.28, d = (0.15 + r() * 0.35) * easeOut(u * 1.5); p.position.set(o.x + Math.cos(a) * d, o.y + u * (0.3 + r() * 0.4), o.z + Math.sin(a) * d * 0.5); p.scale.setScalar(size * (0.6 + r() * 0.6) * (0.5 + u)); p.material.opacity = clamp(1 - u) * 0.9; }); }
const dropTex = canvasTex(64, 96, (g) => { g.fillStyle = '#9fd8ff'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(60, 60, 32, 88); g.quadraticCurveTo(4, 60, 32, 6); g.fill(); g.stroke(); });
const drops = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dropTex, transparent: true, depthWrite: false })); s.scale.set(0.06, 0.09, 1); scene.add(s); return s; });
const heartTex = canvasTex(128, 128, (g) => { g.translate(64, 70); g.scale(2.2, 2.2); g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-30, -10, -12, -32, 0, -16); g.bezierCurveTo(12, -32, 30, -10, 0, 12); g.fillStyle = '#ff5470'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); });
const hearts = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, depthWrite: false, transparent: true })); s.scale.set(0.28, 0.28, 1); scene.add(s); return s; });
const starTex = canvasTex(128, 128, (g) => { g.translate(64, 64); g.fillStyle = '#fff6c0'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r = k % 2 ? 14 : 60; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
const stars = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(s); return s; });
function twinkle(c, lt, spread = 0.5, size = 0.18, seed = 7) { const r = rng(seed); stars.forEach((s, i) => { const ph = (lt * 1.4 + r()) % 1; s.visible = true; s.position.set(c.x + (r() - 0.5) * spread * 2, c.y + (r() - 0.3) * spread, c.z + (r() - 0.5) * spread * 0.6 + 0.2); s.scale.setScalar(size * Math.sin(ph * Math.PI)); s.material.rotation = ph * 2; }); }
const phoneW = makePhone(); scene.add(phoneW);

// STUDIO (x = 1000)
const PX = 1000;
const studio = world('studio', PX);
const bigShoe = makeShoe3D(0xd8352a, 6.5, { stripe: 0xffd54a, metal: 0.25, rough: 0.35 }), tinyShoe = makeShoe3D(0xd8352a, 1.6, { stripe: 0xffd54a, metal: 0.25, rough: 0.35 });
const spot = new THREE.SpotLight(0xfff0d8, 220, 40, 0.5, 0.6, 1.6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024);
{ const fl = mesh(new THREE.CircleGeometry(14, 48), std(0x2a2232, { rough: 0.45 }), { cast: false }); fl.rotation.x = -Math.PI / 2; studio.add(fl);
  for (const [x, z, r] of [[-0.6, -1.2, 1.3], [0.75, 1.2, 0.45]]) { const p = mesh(new THREE.CylinderGeometry(r, r * 1.06, 1.0, 40), std(0x3a3044, { rough: 0.3, metal: 0.2 })); p.position.set(x, 0.5, z); studio.add(p); }
  bigShoe.position.set(-0.6, 1.0, -1.2); bigShoe.rotation.y = 0.35; tinyShoe.position.set(0.75, 1.0, 1.2); tinyShoe.rotation.y = -0.4; studio.add(bigShoe, tinyShoe);
  spot.position.set(0, 9, 6); spot.target.position.set(0, 1.5, 0); studio.add(spot, spot.target);
  const shaft = mesh(new THREE.ConeGeometry(3.6, 9.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe7c0, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), { cast: false, recv: false }); shaft.position.set(0, 4.6, 2.8); shaft.rotation.x = -0.55; studio.add(shaft);
}
const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute((() => { const r = rng(91), a = []; for (let i = 0; i < 400; i++) a.push(PX + (r() - 0.5) * 10, r() * 7, (r() - 0.5) * 8); return a; })(), 3)), new THREE.PointsMaterial({ color: 0xfff0d0, size: 0.03, transparent: true, opacity: 0.7, depthWrite: false })); scene.add(dust);

function showWorld(name) {
  for (const k in worlds) worlds[k].visible = k === name;
  for (const o of [phoneW, tagW, receiptW, sparks, dust, ...puffs, ...drops, ...hearts, ...stars]) o.visible = false;
  for (const c of chars) c.root.visible = false;
  clouds.visible = name === 'shopX';
  focusPoint = null; apert = 0.0016; renderer.toneMappingExposure = 0.92;
  labPL.intensity = 0; shake = V(0, 0, 0);
}
function daylight() { setSky(0x4a90e2, 0xd9eefa); hemi.intensity = 0.9; hemi.color.set(0xdcefff); sun.intensity = 3.2; sun.color.set(0xffe9c8); scene.fog.near = 45; scene.fog.far = 300; scene.environmentIntensity = 0.45; }
function indoor() { setSky(0x2a1a10, 0x3a2a1c); hemi.intensity = 0.55; hemi.color.set(0xffe2c0); sun.intensity = 1.2; sun.color.set(0xffd9a8); scene.fog.near = 60; scene.fog.far = 300; scene.environmentIntensity = 0.32; }
function labLight() { setSky(0x10202a, 0x18282e); hemi.intensity = 0.4; hemi.color.set(0xcfe8ff); sun.intensity = 0.9; sun.color.set(0xcfe0ff); scene.fog.near = 60; scene.fog.far = 300; scene.environmentIntensity = 0.3; }
function stageLight() { setSky(0x0a0810, 0x0a0810); hemi.intensity = 0.15; sun.intensity = 0.25; scene.environmentIntensity = 0.15; dust.visible = true; }

// ---------- camera ----------
let shake = V(0, 0, 0);
function cam(p, l, fov = 45, r = 0) { camera.position.copy(p).add(shake); camera.fov = fov; camera.up.set(0, 1, 0); camera.lookAt(l.clone().add(shake)); if (r) camera.rotateZ(r); camera.updateProjectionMatrix(); camera.userData.look = l.clone(); }
function camLerp(t, p0, p1, l0, l1, f0 = 45, f1 = f0, e = ease) { const u = e(t); cam(p0.clone().lerp(p1, u), l0.clone().lerp(l1, u), lerp(f0, f1, u)); }
const shakeAt = (lt, amp, seed = 1, decay = 4) => { const a = amp * Math.exp(-lt * decay); shake = V(noise1(lt * 2, seed) * a, noise1(lt * 2, seed + 5) * a, 0); };

// ---------- cues / shots ----------
const cues = []; const cue = (t, name, gain = 1) => cues.push({ t: +t.toFixed(3), name, gain });
const shots = [];
function shot(t0, fn, sfx = 'whoosh') { shots.push({ t0, fn }); if (sfx) cue(t0, sfx, 0.5); }
const HC = 1.84, SIT_HC = HC - 0.42;
const TX = SX - 0.35, TZ = -3.1; // Tom on the bench, feet on the plate
const meter = (txt, col) => { const k = txt + col; if (meterScreen.userData.k !== k) { redraw(meterLive, txt, col); meterScreen.userData.k = k; } };
const pairs = (n) => { if (pairsBoard.userData.n !== n) { redraw(pairsLive, n); pairsBoard.userData.n = n; } };
const phoneSay = (a, b) => { const k = a + b; if (phoneW.userData.k !== k) { redraw(phoneLive, a, b); phoneW.userData.k = k; } };
function shopScene(n = 0, stack = 0, topple = 0) {
  showWorld('shopI'); indoor(); aimSun(SX, 0, -3); pairs(n);
  boxes.forEach((b, i) => { const B = boxBase[i]; b.visible = i < stack; const f = clamp(topple * 1.4 - (23 - i) * 0.02); b.position.copy(B.p).addScaledVector(B.d, easeOut(f)); b.position.y = lerp(B.p.y, 0.13 + (i % 3) * 0.05, easeOut(f)); b.rotation.set(0, B.ry, B.rz * easeOut(f)); });
  displayShoe.rotation.y = 0.4;
}
const feetCam = (dx = 0, near = 1.35, h = 0.3) => V(TX + dx, h, TZ + near);

// 0a — Tom walks up to the shoe shop
shot(0, (lt) => {
  showWorld('shopX'); daylight(); aimSun(OX, 0, 0);
  const u = clamp(lt / 1.6), x = OX - 2.2 + u * 2.0;
  pose(tom, M(WALK(lt, 1.7), { x, z: 0.6, face: 1, ...ex({ mouth: 'grin', look: 0.6, eyes: blinkE(lt) ? 'closed' : 'open' }) }));
  const op = clamp((lt - 0.9) / 0.5); doorL.rotation.y = -op * 1.2; doorR.rotation.y = op * 1.2;
  camLerp(lt / 1.6, V(OX + 0.6, 1.1, 9.4), V(OX + 0.4, 1.2, 8.4), V(OX - 0.2, 4.0, -1), V(OX - 0.2, 3.8, -1), 58, 56);
  focusOn(V(x, 1.4, 0.6), 0.0008);
}, null);
cue(0.05, 'step', 0.4); cue(0.6, 'step', 0.4); cue(1.2, 'step', 0.4);
// 0b — teaser: the size meter blows up
shot(wt(0, 7) - 0.05, (lt) => {
  shopScene(); renderer.toneMappingExposure = 0.92 + Math.max(0, 0.5 - lt) * 0.8;
  pose(tom, M(IDLE(lt), { x: TX, z: TZ, face: 1, sit: true, shoeF: BARE[0], shoeB: BARE[1], ...ex({ mouth: 'open', eyes: 'wide', browUp: 1, look: 0.2 }) }));
  meter(Math.floor(lt * 14) % 2 ? 'ERROR' : '???', '#ff4a3d');
  burst(V(TX + 0.65, 0.7, TZ - 0.1), lt, 5, 2.0); puff(V(TX + 0.65, 0.75, TZ - 0.15), clamp(lt / 0.9), 3, 0.5);
  shakeAt(lt, 0.05, 2, 3);
  cam(V(TX + 0.4, 0.55, TZ + 2.5), V(TX + 0.4, 0.45, TZ), 40);
  focusOn(V(TX + 0.4, 0.4, TZ), 0.0015);
}, 'boom');
cue(wt(0, 7) + 0.05, 'zap', 0.8);
// 1a — inside: Tom only needs one pair
shot(st(1), (lt) => {
  shopScene();
  const x = SX + 1.4 - easeOut(lt / 0.9) * 0.6;
  pose(tom, M(lt < 0.9 ? WALK(lt, 1.6) : IDLE(lt), { x, z: -1.2, face: lt < 0.9 ? -1 : 1, aF: lt > 0.9 ? [lerp(0.3, 1.5, clamp((lt - 0.9) / 0.2)), 0.1] : undefined, ...ex({ mouth: 'smile', look: 0.8, eyes: blinkE(lt, 1) ? 'closed' : 'open' }) }));
  pose(sales, M(IDLE(lt, 1), { x: SX + 4.4, z: -1.9, face: -1, ...ex({ mouth: 'smile', eyes: 'half', look: -0.6 }) }));
  camLerp(lt / 1.0, V(SX + 0.6, 1.6, 2.2), V(SX + 0.8, 1.55, 1.7), V(SX + 1.0, 1.4, -1.6), V(SX + 1.0, 1.35, -1.6), 42, 40);
  focusOn(V(x, 1.5, -1.2));
});
// 1b — the one pair (display shoe)
shot(wt(1, 4) - 0.05, (lt) => {
  shopScene(); displayShoe.rotation.y = 0.4 + lt * 1.2;
  twinkle(V(SX + 2.8, 1.25, -4.8), lt, 0.45, 0.2);
  camLerp(lt / 1.2, V(SX + 3.0, 1.55, -2.7), V(SX + 2.95, 1.45, -3.0), V(SX + 2.8, 1.2, -4.8), V(SX + 2.8, 1.2, -4.8), 34, 32);
  focusOn(V(SX + 2.8, 1.15, -4.8), 0.004);
}, 'sparkle');
// 2a — measuring
shot(st(2), (lt) => {
  shopScene(); meter(Math.floor(lt * 6) % 2 ? '. .' : '. . .', '#5dff9a');
  pose(tom, M(IDLE(lt), { x: TX, z: TZ, face: 1, sit: true, shoeF: BARE[0], shoeB: BARE[1], ...ex({ mouth: 'smile', look: -0.3, eyes: blinkE(lt) ? 'closed' : 'open' }) }));
  pose(sales, M(IDLE(lt, 1), { x: TX + 1.25, z: TZ + 0.45, face: -1, sit: true, y: -0.05, lean: 0.35, aF: [1.2 + Math.sin(lt * 5) * 0.15, 0.4], aB: [0.9, 0.5], hold: { F: 'tape' }, ...ex({ mouth: 'flat', look: 0.6, eyes: 'half', brow: 0.2 }) }));
  camLerp(lt / 1.6, V(TX + 1.9, 1.15, TZ + 2.6), V(TX + 1.6, 1.05, TZ + 2.2), V(TX + 0.4, 0.7, TZ), V(TX + 0.4, 0.65, TZ), 42, 40);
  focusOn(V(TX + 0.5, 0.7, TZ));
});
cue(st(2) + 0.4, 'scribble', 0.5);
// 2b — the gasp
shot(wt(2, 6) - 0.05, (lt) => {
  shopScene(); meter('?!', '#ffd23d');
  pose(sales, M(IDLE(lt, 1), { x: TX + 1.25, z: TZ + 0.45, face: -1, sit: true, y: -0.05 + easeOut(lt / 0.15) * 0.03, lean: 0.1, aF: [2.4, 0.4], aB: [2.4, 0.4], ...ex({ mouth: 'open', eyes: 'wide', browUp: 1, look: 0.4, sweat: true }) }));
  pose(tom, M(IDLE(lt), { x: TX, z: TZ, face: 1, sit: true, shoeF: BARE[0], shoeB: BARE[1] }));
  shakeAt(lt, 0.02, 4, 5);
  camLerp(lt / 0.8, V(TX + 1.4, SIT_HC + 0.05, TZ + 2.0), V(TX + 1.37, SIT_HC + 0.02, TZ + 1.65), V(TX + 1.25, SIT_HC - 0.05, TZ + 0.45), V(TX + 1.25, SIT_HC - 0.05, TZ + 0.45), 34, 32, easeOut);
  focusOn(V(TX + 1.25, SIT_HC, TZ + 0.45), 0.003);
}, 'shock');
// 3a — "Sir, your left foot..."
shot(st(3), (lt, t) => {
  shopScene(); meter('L: ...', '#5dff9a');
  const sp = t < S[3].t1 - 0.05;
  pose(sales, M(IDLE(lt, 1), { x: TX + 1.15, z: TZ + 0.35, face: -1, aF: [0.9 + Math.sin(lt * 4) * 0.2, 1.6], aB: [0.3, 0.3], ht: 0.05, ...ex({ mouth: sp ? talk(lt) : 'flat', eyes: 'wide', look: 0.6, sweat: true, browUp: 0.6 }) }));
  pose(tom, M(IDLE(lt), { x: TX, z: TZ, face: 1, sit: true, shoeF: BARE[0], shoeB: BARE[1], ...ex({ mouth: 'smile', look: 0.6, eyes: blinkE(lt, 2) ? 'closed' : 'open' }) }));
  camLerp(lt / 2.0, V(TX + 2.8, 1.55, TZ + 3.2), V(TX + 2.6, 1.5, TZ + 2.8), V(TX + 0.6, 1.3, TZ), V(TX + 0.6, 1.3, TZ), 42, 40);
  focusOn(V(TX + 1.15, 1.7, TZ + 0.35), 0.0015);
});
// 3b — size FOURTEEN
shot(wt(3, 6) - 0.05, (lt) => {
  shopScene(); meter('L: 14', '#5dff9a');
  pose(tom, M(IDLE(lt), { x: TX, z: TZ, face: 1, sit: true, shoeF: BARE[0], shoeB: BARE[1] }));
  pose(sales, M(IDLE(lt, 1), { x: TX + 1.15, z: TZ + 0.35, face: -1 }));
  shakeAt(lt, 0.03, 6, 6);
  camLerp(lt / 0.6, feetCam(0.42, 2.9, 0.3), feetCam(0.42, 2.5, 0.28), V(TX + 0.42, 0.32, TZ), V(TX + 0.42, 0.3, TZ), 34, 34, easeOut);
  focusOn(V(TX + 0.3, 0.15, TZ), 0.002);
}, 'boom');
// 4a — "But your right foot..."
shot(st(4), (lt, t) => {
  shopScene(); meter('R: ...', '#5dff9a');
  const sp = t < S[4].t1 - 0.05;
  pose(sales, M(IDLE(lt, 1), { x: TX + 1.15, z: TZ + 0.35, face: -1, aF: [1.5, 0.6 + Math.sin(lt * 5) * 0.3], ht: -0.05, lean: -0.05, ...ex({ mouth: sp ? talk(lt, 2) : 'frown', eyes: 'wide', look: 0.5, sweat: true, browUp: 1, red: 0.2 }) }));
  pose(tom, M(IDLE(lt), { x: TX, z: TZ, face: 1, sit: true, shoeF: BARE[0], shoeB: BARE[1] }));
  camLerp(lt / 1.8, V(TX + 1.5, HC + 0.1, TZ + 1.9), V(TX + 1.45, HC + 0.05, TZ + 1.6), V(TX + 1.15, HC - 0.05, TZ + 0.35), V(TX + 1.15, HC - 0.05, TZ + 0.35), 34, 32);
  focusOn(V(TX + 1.15, HC, TZ + 0.35), 0.003);
});
// 4b — size THREE
shot(wt(4, 6) - 0.05, (lt) => {
  shopScene(); meter('R: 3', '#5dff9a');
  pose(tom, M(IDLE(lt), { x: TX, z: TZ, face: 1, sit: true, shoeF: BARE[0], shoeB: BARE[1], ...ex({ mouth: 'smile', eyes: 'closed' }) }));
  pose(sales, M(IDLE(lt, 1), { x: TX + 1.15, z: TZ + 0.35, face: -1 }));
  camLerp(clamp((lt - 0.45) / 0.8), feetCam(-0.12, 0.85, 0.14), feetCam(0.3, 2.8, 0.3), V(TX - 0.12, 0.12, TZ), V(TX + 0.3, 0.3, TZ), 30, 36);
  focusOn(V(TX - 0.12, 0.08, TZ), lt < 0.5 ? 0.004 : 0.0015);
}, 'pop');
cue(wt(4, 6) + 0.5, 'swish', 0.4);
// 5 — montage: forty-seven pairs
const MONT0 = st(5), MONT1 = st(6);
const montU = (t) => clamp((t - MONT0) / (MONT1 - MONT0 - 0.2));
const montShoe = (t) => { const k = Math.floor((t - MONT0) / 0.16), sz = [BIG, SMALL, 1.2, BIG, SMALL, 0.8][k % 6], col = SHOE_HEX[(k * 3) % 10]; return [{ k: 'sneaker', col, s: sz }, { k: 'sneaker', col, s: sz }]; };
for (let k = 0; k < 4; k++) shot(MONT0 + k * 0.75, (lt, t) => {
  const u = montU(t), n = Math.max(1, Math.round(1 + u * 46)), sh = montShoe(t);
  shopScene(n, Math.round(u * 24));
  const fr = 0.3 + u * 0.7;
  pose(tom, M(IDLE(lt), { x: TX, z: TZ, face: 1, sit: true, shoeF: sh[0], shoeB: sh[1], aF: [0.4, 0.6], ...ex({ mouth: u > 0.5 ? 'frown' : 'flat', eyes: u > 0.6 ? 'half' : 'open', brow: fr * 0.6, look: 0.4, red: u * 0.4, sweat: u > 0.7 }) }));
  const run = ((t - MONT0) * 1.4) % 2, dir = run < 1 ? -1 : 1, sxp = TX + 0.9 - (run < 1 ? run : 2 - run) * 2.4;
  pose(sales, M(RUN(t), { x: sxp, z: TZ + 1.0, face: dir, aF: [1.3, 1.6], aB: [1.3, 1.6], hold: { F: 'box' }, ...ex({ mouth: 'open', eyes: 'wide', sweat: true, red: 0.3, look: dir * 0.5 }) }));
  if (k % 2 === 0) { camLerp(lt / 0.75, V(TX - 0.7, 1.5, TZ + 5.4), V(TX - 0.75, 1.45, TZ + 5.0), V(TX - 0.8, 1.15, TZ), V(TX - 0.8, 1.15, TZ), 44, 42); focusOn(V(TX - 0.3, 1.0, TZ)); }
  else { camLerp(lt / 0.75, feetCam(0.2, 2.4, 0.28), feetCam(0.2, 2.1, 0.26), V(TX + 0.2, 0.26, TZ), V(TX + 0.2, 0.24, TZ), 36, 36); focusOn(V(TX + 0.1, 0.18, TZ), 0.002); }
}, k ? 'swish' : 'whoosh');
for (let t = MONT0 + 0.05; t < MONT1 - 0.1; t += 0.16) cue(t, 'pop', 0.22);
// 6 — nothing fits: stands up in two clown-size shoes, wobbles, falls into the boxes
shot(st(6), (lt, t) => {
  const fall = clamp((t - (wt(6, 7) - 0.15)) / 0.35);
  shopScene(47, 24, clamp((t - wt(6, 7)) / 0.6));
  const hop = lt < 1.4 ? Math.abs(Math.sin(lt * 7)) * 0.12 : 0;
  const wob = Math.sin(lt * 9) * 0.12 * clamp(lt / 0.5);
  pose(tom, M(IDLE(lt), { x: TX + 0.1 - fall * 0.2, z: TZ + 0.3, face: 1, lift: hop * (1 - fall), tilt: lerp(wob, 1.45, easeOut(fall)), shoeF: { k: 'sneaker', col: '#f0c020', s: 2.1 }, shoeB: { k: 'sneaker', col: '#f0c020', s: 2.1 }, aF: [2.2 + Math.sin(lt * 12) * 0.5, 0.4], aB: [2.2 - Math.sin(lt * 12) * 0.5, 0.4], liftF: Math.max(0, Math.sin(lt * 7)) * 0.1, ...ex({ mouth: fall ? 'open' : 'grin', eyes: fall ? 'closed' : 'wide', red: 0.3, sweat: true, look: 0.3 }) }));
  pose(sales, M(IDLE(lt, 1), { x: TX + 1.8, z: TZ + 0.6, face: -1, aF: [1.0, 1.8], aB: [1.0, 1.8], ...ex({ mouth: fall ? 'open' : 'frown', eyes: 'wide', look: 0.5, sweat: true }) }));
  if (fall > 0.6) shakeAt(t - wt(6, 7), 0.06, 8, 5);
  camLerp(lt / 2.0, V(TX - 0.3, 1.45, TZ + 5.0), V(TX - 0.6, 1.35, TZ + 4.6), V(TX - 0.4, 1.1, TZ), V(TX - 0.9, 0.85, TZ), 46, 46);
  focusOn(V(TX - 0.1, 1.0, TZ + 0.3));
});
cue(st(6) + 0.15, 'step', 0.5); cue(st(6) + 0.6, 'step', 0.5); cue(st(6) + 1.05, 'step', 0.5); cue(wt(6, 7) + 0.1, 'bang', 0.6);
// 7a — salesman calls the manager
shot(st(7), (lt) => {
  shopScene(47, 24, 1);
  pose(sales, M(IDLE(lt, 1), { x: SX + 4.6, z: -1.95, face: 1, aF: [0.45, 2.75], hold: { F: 'phone' }, ht: noise1(lt, 3) * 0.05, ...ex({ mouth: talk(lt, 1), eyes: 'wide', look: 0.6, sweat: true, red: 0.2 }) }));
  camLerp(lt / 1.3, V(SX + 5.6, 1.9, 1.4), V(SX + 5.4, 1.85, 1.0), V(SX + 4.7, 1.6, -1.9), V(SX + 4.7, 1.6, -1.9), 40, 38);
  focusOn(V(SX + 4.6, 1.7, -1.95), 0.002);
}, 'ring');
// 7b — the manager appears
shot(wt(7, 5) - 0.05, (lt) => {
  shopScene(47, 24, 1);
  const u = easeOut(lt / 0.3);
  pose(boss, M(IDLE(lt), { x: SX + 6.6 - u * 1.2, z: -0.4, face: -1, aF: [0.25, 0.2], aB: [0.2, 0.1], ...ex({ mouth: 'flat', eyes: 'open', brow: 0.4, look: -0.3 }) }));
  pose(sales, M(IDLE(lt, 1), { x: SX + 4.2, z: -0.6, face: 1, ...ex({ mouth: 'smile', eyes: 'wide', look: 0.6, sweat: true }) }));
  twinkle(V(SX + 5.4 - 0.1, HC + 0.05, -0.2), lt, 0.12, 0.2, 11);
  cam(V(SX + 5.3, HC - 0.1, 1.9), V(SX + 5.25, HC - 0.15, -0.4), 36);
  focusOn(V(SX + 5.4, HC, -0.4), 0.002);
}, 'pop');
cue(wt(7, 5) + 0.25, 'ding', 0.5);
// 8a — manager calls the scientist
shot(st(8), (lt) => {
  shopScene(47, 24, 1);
  pose(boss, M(IDLE(lt), { x: SX + 5.4, z: -0.4, face: 1, aF: [0.45, 2.75], hold: { F: 'phone' }, ...ex({ mouth: talk(lt, 4), eyes: 'open', brow: 0.6, look: 0.4 }) }));
  phoneW.visible = false;
  camLerp(lt / 1.6, V(SX + 6.2, HC + 0.05, 1.5), V(SX + 6.0, HC + 0.02, 1.1), V(SX + 5.45, HC - 0.1, -0.4), V(SX + 5.45, HC - 0.1, -0.4), 34, 32);
  focusOn(V(SX + 5.4, HC, -0.4), 0.003);
}, 'ring');
// 8b — the famous shoe scientist
shot(wt(8, 6) - 0.05, (lt) => {
  showWorld('lab'); labLight(); aimSun(LX, 0, -3);
  renderer.toneMappingExposure = 0.92 + (lt < 0.12 || (lt > 0.22 && lt < 0.3) ? 1.2 : 0);
  labPL.intensity = 3 + Math.sin(lt * 20) * 1;
  pose(doc, M(IDLE(lt), { x: LX + 0.3, z: -2.2, face: 1, aF: [2.6, 0.5], aB: [2.6, 0.5], ...ex({ mouth: 'grin', eyes: 'wide', brow: 0.5, look: 0.0 }) }));
  camLerp(lt / 0.9, V(LX + 0.6, 0.9, 1.6), V(LX + 0.5, 1.1, 0.6), V(LX + 0.3, 1.9, -2.2), V(LX + 0.3, 1.8, -2.2), 44, 40, easeOut);
  focusOn(V(LX + 0.3, 1.7, -2.2), 0.002);
}, 'boom');
cue(wt(8, 6), 'zap', 0.7);
// 9a — studying Tom's feet
shot(st(9), (lt) => {
  showWorld('lab'); labLight(); aimSun(LX, 0, -3); labPL.intensity = 1.5;
  const t0 = clamp(lt / 1.6);
  pose(tom, M(IDLE(lt), { x: LX - 1.5, z: -2.85, face: 1, sit: true, y: 0.08, shoeF: BARE[0], shoeB: BARE[1], ...ex({ mouth: 'smile', look: -0.4, eyes: blinkE(lt) ? 'closed' : 'open' }) }));
  pose(doc, M(IDLE(lt), { x: LX - 0.55 + Math.sin(lt * 2) * 0.1, z: -2.65, face: -1, sit: true, lean: 0.4, aF: [1.0 + Math.sin(lt * 3) * 0.2, 0.3], hold: { F: 'mag' }, ...ex({ mouth: 'open', eyes: 'wide', look: 0.7, goggles: 'up', brow: 0.3 }) }));
  camLerp(t0, V(LX + 0.6, 1.2, 0.2), V(LX + 0.3, 1.1, -0.2), V(LX - 1.0, 0.75, -2.8), V(LX - 1.0, 0.7, -2.8), 42, 40);
  focusOn(V(LX - 1.0, 0.7, -2.75));
});
// 9b — three days (time-lapse)
shot(wt(9, 6) - 0.05, (lt) => {
  showWorld('lab'); labLight(); aimSun(LX, 0, -3);
  const day = (lt * 3.2) % 1, night = 0.5 - 0.5 * Math.cos(day * Math.PI * 2);
  labWin.material.color.set(0x9fd0ff).lerp(new THREE.Color(0x0b1430), night);
  hemi.intensity = 0.4 - night * 0.15; labPL.intensity = 1.5;
  minH.rotation.z = -lt * 40; hourH.rotation.z = -lt * 40 / 12;
  const jump = Math.floor(lt * 5), r = rng(jump + 3);
  pose(tom, M(IDLE(lt), { x: LX - 1.5, z: -2.85, face: 1, sit: true, y: 0.08, ht: 0.25, shoeF: BARE[0], shoeB: BARE[1], ...ex({ mouth: 'open', eyes: 'closed', look: 0 }) }));
  pose(doc, M(IDLE(lt), { x: LX - 0.6 + (r() - 0.5) * 0.6, z: -2.6 + (r() - 0.5) * 0.4, face: r() < 0.5 ? -1 : 1, sit: r() < 0.5, lean: r() * 0.4, aF: [r() * 2.5, r() * 2], aB: [r() * 2, 0.4], hold: { F: 'mag' }, ...ex({ mouth: ['open', 'grin', 'flat'][jump % 3], eyes: jump % 4 === 3 ? 'half' : 'wide', look: 0.7 }) }));
  cam(V(LX - 0.6, 2.4, 2.2), V(LX - 0.9, 2.0, -3.5), 44);
  focusOn(V(LX - 1.0, 1.0, -2.8), 0.001);
}, 'swish');
for (let t = wt(9, 6); t < st(10) - 0.1; t += 0.2) cue(t, 'tick', 0.5);
// 10a — building the pair (sparks)
shot(st(10), (lt) => {
  showWorld('lab'); labLight(); aimSun(LX, 0, -3);
  const weld = lt > 0.25;
  labPL.intensity = weld ? 4 + noise1(lt * 3, 1) * 3 : 1.5; labPL.color.set(weld ? 0xbfe8ff : 0x3dff8a);
  pose(doc, M(IDLE(lt), { x: LX + 0.4, z: -2.75, face: 1, lean: 0.15, aF: [1.35 + Math.sin(lt * 30) * 0.05, 0.5], aB: [1.1, 0.8], ...ex({ mouth: 'grin', eyes: 'squint', goggles: 'down', look: 0.6 }) }));
  if (weld) burst(V(LX + 0.95, 1.2, -3.35), lt, 9, 1.3);
  camLerp(lt / 1.1, V(LX + 2.6, 1.7, -0.8), V(LX + 2.4, 1.6, -1.2), V(LX + 0.8, 1.35, -3.2), V(LX + 0.8, 1.3, -3.2), 40, 38);
  focusOn(V(LX + 0.9, 1.3, -3.3), 0.002);
});
cue(st(10) + 0.25, 'zap', 0.8); cue(st(10) + 0.65, 'zap', 0.6);
// 10b — the perfect custom pair
shot(wt(10, 4) - 0.05, (lt) => {
  showWorld('studio'); stageLight(); aimSun(PX, 0, 0);
  bigShoe.rotation.y = 0.5 + lt * 0.25; tinyShoe.rotation.y = -0.5 - lt * 0.6;
  twinkle(V(PX - 0.2, 1.8, 0.0), lt, 1.4, 0.3, 21);
  const a = lerp(0.05, 0.35, ease(lt / 1.6));
  cam(V(PX - 0.05 + Math.sin(a) * 7.6, 2.3, Math.cos(a) * 7.6), V(PX - 0.05, 1.45, 0), 40);
  focusOn(V(PX + 0.4, 1.3, 0.6), 0.0012);
}, 'sparkle');
cue(wt(10, 4) + 0.1, 'riser', 0.4);
// 11a — happy tears
shot(st(11), (lt) => {
  showWorld('lab'); labLight(); aimSun(LX, 0, -3); labPL.intensity = 1.5;
  pose(tom, M(IDLE(lt), { x: LX - 1.0, z: -2.4, face: 1, ht: Math.sin(lt * 6) * 0.05, aF: [0.6, 2.2], aB: [0.6, 2.2], ...ex({ mouth: 'grin', eyes: 'closed', tears: true, brow: -0.6, look: 0.1 }) }));
  pose(doc, M(IDLE(lt), { x: LX + 0.2, z: -3.2, face: -1, ...ex({ mouth: 'smile', eyes: 'half', goggles: 'up', look: 0.5 }) }));
  drops.forEach((d, i) => { const s = i % 2 ? 1 : -1, u = (lt * 1.6 + i * 0.25) % 1; d.visible = true; d.position.set(LX - 1.0 + s * (0.18 + u * 0.5), HC - 0.02 + u * 0.35 - u * u * 0.9, -2.3); d.material.opacity = 1 - u * 0.8; });
  camLerp(lt / 1.3, V(LX - 0.75, HC + 0.05, -0.6), V(LX - 0.8, HC + 0.03, -0.9), V(LX - 1.0, HC - 0.05, -2.4), V(LX - 1.0, HC - 0.05, -2.4), 34, 32);
  focusOn(V(LX - 1.0, HC, -2.4), 0.003);
}, 'whoosh');
// 11b — they fit perfectly
shot(wt(11, 4) - 0.05, (lt) => {
  showWorld('lab'); labLight(); aimSun(LX, 0, -3); labPL.intensity = 1.5;
  const tap = Math.max(0, Math.sin(lt * 9));
  pose(tom, M(IDLE(lt), { x: LX - 1.0, z: -2.4, face: 1, lift: Math.abs(Math.sin(lt * 4.5)) * 0.08, shoeF: CUSTOM[0], shoeB: CUSTOM[1], liftF: tap * 0.08, liftB: Math.max(0, -Math.sin(lt * 9)) * 0.08, lF: tap * 0.2, aF: [2.4, 0.4], aB: [2.4, 0.4], ...ex({ mouth: 'grin', eyes: 'closed', tears: true }) }));
  hearts.forEach((h, i) => { const u = (lt * 0.7 + i / 6) % 1; h.visible = true; h.position.set(LX - 1.0 + Math.sin(u * 7 + i) * 0.5, 0.3 + u * 2.0, -2.3); h.material.opacity = 1 - u; });
  camLerp(lt / 1.0, V(LX - 0.7, 0.35, -1.3), V(LX - 0.6, 1.2, -0.1), V(LX - 0.9, 0.2, -2.4), V(LX - 0.95, 1.0, -2.4), 34, 42);
  focusOn(V(LX - 0.9, 0.5, -2.4), 0.0015);
}, 'ding');
cue(wt(11, 4) + 0.35, 'step', 0.4); cue(wt(11, 4) + 0.7, 'step', 0.4);
// 12 — looks at the price tag (staff grinning behind the counter)
const TAGP = V(SX + 4.15, 1.33, -0.8);
shot(st(12), (lt) => {
  shopScene(47, 24, 1);
  const fl = ease((lt - 1.0) / 0.3);
  tagW.visible = true; tagW.position.copy(TAGP); tagW.position.y += Math.sin(fl * Math.PI) * 0.08; tagW.rotation.set(-0.1, Math.PI * (1 - fl), 0);
  pose(tom, M(IDLE(lt), { x: SX + 3.45, z: -0.15, face: 1, shoeF: CUSTOM[0], shoeB: CUSTOM[1], lean: 0.15 * ease(lt / 1), aF: [lerp(0.2, 1.2, ease(lt / 0.8)), 0.2], ...ex({ mouth: 'smile', look: 0.6, eyes: 'open' }) }));
  pose(sales, M(IDLE(lt, 1), { x: SX + 3.7, z: -1.85, face: 1, ...ex({ mouth: 'grin', eyes: 'half', look: 0.4 }) }));
  pose(boss, M(IDLE(lt, 2), { x: SX + 4.7, z: -1.95, face: -1, aF: [0.3, 0.2], ...ex({ mouth: 'grin', eyes: 'half', brow: 0.4, look: 0 }) }));
  pose(doc, M(IDLE(lt, 3), { x: SX + 5.7, z: -1.85, face: -1, ...ex({ mouth: 'grin', eyes: 'wide', look: -0.3 }) }));
  camLerp(lt / 2.0, V(SX + 2.9, 2.0, 2.9), V(SX + 3.1, 1.9, 2.3), V(SX + 4.5, 1.5, -1.4), V(SX + 4.4, 1.45, -1.2), 44, 42);
  focusOn(V(SX + 4.3, 1.6, -1.2), 0.0012);
}, 'whoosh');
cue(st(12) + 0.3, 'riser', 0.6); cue(st(12) + 1.0, 'flip', 0.6);
// 13a — $10,000
shot(st(13), (lt) => {
  shopScene(47, 24, 1);
  tagW.visible = true; tagW.position.copy(TAGP); tagW.rotation.set(-0.1, 0, 0);
  pose(boss, M(IDLE(lt, 2), { x: SX + 4.7, z: -1.95, face: -1, ...ex({ mouth: 'grin', eyes: 'half', look: 0 }) }));
  shakeAt(lt, 0.006, 3, 2);
  camLerp(lt / 0.35, V(SX + 4.15, 1.45, 0.95), V(SX + 4.15, 1.4, 0.55), TAGP, TAGP, 34, 32, easeOut);
  focusOn(TAGP, 0.004);
}, 'kaching');
// 13b — Tom's face
shot(wt(13, 3) - 0.05, (lt) => {
  shopScene(47, 24, 1);
  pose(tom, M(IDLE(lt), { x: SX + 3.45, z: -0.15, face: 1, shoeF: CUSTOM[0], shoeB: CUSTOM[1], ht: noise1(lt, 2) * 0.05, aF: [0.5, 0.4], aB: [0.5, 0.4], ...ex({ mouth: 'open', eyes: 'wide', browUp: 1, red: clamp(lt / 0.5), sweat: true, look: 0 }) }));
  shakeAt(lt, 0.015, 5, 1.5);
  camLerp(lt / 0.5, V(SX + 3.7, HC + 0.05, 1.6), V(SX + 3.6, HC + 0.03, 1.25), V(SX + 3.45, HC - 0.05, -0.15), V(SX + 3.45, HC - 0.05, -0.15), 36, 32, easeOut);
  focusOn(V(SX + 3.45, HC, -0.15), 0.003);
}, 'shock');
// 14a — Tom leaves the shop
shot(st(14), (lt) => {
  showWorld('shopX'); daylight(); aimSun(OX, 0, 0); doorL.rotation.y = -1.2; doorR.rotation.y = 1.2;
  const u = lt / 1.3, x = OX + 0.2 + u * 2.4, wk = WALK(lt, 1.5);
  pose(tom, M(wk, { x, z: -1.0 + u * 1.4, face: 1, shoeF: LEAVE[0], shoeB: LEAVE[1], tilt: Math.sin(lt * 1.5 * Math.PI * 2) * 0.06, ...ex({ mouth: 'smirk', look: 0.6, eyes: 'half' }) }));
  camLerp(lt / 1.2, V(OX + 2.6, 1.4, 3.7), V(OX + 2.7, 1.4, 3.3), V(OX + 0.8, 1.4, -0.6), V(OX + 1.4, 1.35, -0.3), 44, 42);
  focusOn(V(x, 1.3, -0.6));
});
cue(st(14) + 0.2, 'step', 0.6); cue(st(14) + 0.53, 'step', 0.4); cue(st(14) + 0.86, 'step', 0.6);
// 14b — the flip-flop
shot(wt(14, 4) - 0.05, (lt) => {
  showWorld('shopX'); daylight(); aimSun(OX, 0, 0);
  const x = OX + 2.8 + lt * 0.8;
  pose(tom, M(WALK(lt, 1.5), { x, z: 0.5, face: 1, shoeF: LEAVE[0], shoeB: LEAVE[1] }));
  cam(V(x + 0.45, 0.3, 1.9), V(x + 0.25, 0.15, 0.5), 36);
  focusOn(V(x + 0.25, 0.15, 0.5), 0.0025);
}, 'swish');
cue(wt(14, 4) + 0.15, 'flop', 0.8); cue(wt(14, 4) + 0.48, 'flop', 0.8);
// 14c — the tiny boot
shot(wt(14, 7) - 0.05, (lt) => {
  showWorld('shopX'); daylight(); aimSun(OX, 0, 0);
  const x = OX + 3.6 + lt * 0.15, tap = Math.max(0, Math.sin(lt * 12));
  pose(tom, M(IDLE(lt), { x, z: 0.5, face: 1, lF: 0.28, lB: 0.22, liftB: tap * 0.04, shoeF: LEAVE[0], shoeB: LEAVE[1] }));
  cam(V(x - 0.32, 0.3, 2.0), V(x - 0.32, 0.2, 0.5), 32);
  focusOn(V(x - 0.35, 0.1, 0.5), 0.003);
}, 'swish');
cue(wt(14, 7) + 0.1, 'tick', 0.9); cue(wt(14, 7) + 0.43, 'tick', 0.9);
// 15a — the receipt
shot(st(15), (lt) => {
  showWorld('shopX'); daylight(); aimSun(OX, 0, 0);
  pose(tom, M(IDLE(lt), { x: OX + 4.5, z: 0.5, face: -1, shoeF: LEAVE[0], shoeB: LEAVE[1], aF: [1.2, 0.6], ...ex({ mouth: 'grin', eyes: 'half', look: -0.3 }) }));
  receiptW.visible = true; receiptW.position.set(OX + 4.2, 1.45 + Math.sin(lt * 2) * 0.01, 1.55); receiptW.rotation.set(-0.05, 0.12, -0.04 + Math.sin(lt * 1.7) * 0.02);
  camLerp(lt / 1.2, V(OX + 4.05, 1.45, 2.55), V(OX + 4.1, 1.42, 2.35), V(OX + 4.2, 1.36, 1.55), V(OX + 4.2, 1.36, 1.55), 36, 34);
  focusOn(V(OX + 4.2, 1.45, 1.55), 0.003);
}, 'kaching');
// 15b — best shopping trip ever (wink)
shot(wt(15, 3) - 0.05, (lt) => {
  showWorld('shopX'); daylight(); aimSun(OX, 0, 0);
  const w = lt > 0.55;
  pose(tom, M(IDLE(lt), { x: OX + 4.5, z: 0.5, face: -1, shoeF: LEAVE[0], shoeB: LEAVE[1], aF: w ? [0.9, 2.2] : [0.3, 0.2], ...ex({ mouth: w ? 'smirk' : 'grin', brow: w ? 0.3 : 0, eyes: w ? 'wink' : 'open', look: -0.1 }) }));
  if (w) twinkle(V(OX + 4.32, HC + 0.02, 0.6), lt - 0.55, 0.06, 0.1, 31);
  camLerp(lt / 2.5, V(OX + 4.2, HC + 0.05, 2.9), V(OX + 4.25, HC + 0.03, 2.4), V(OX + 4.5, HC - 0.1, 0.5), V(OX + 4.5, HC - 0.05, 0.5), 34, 32);
  focusOn(V(OX + 4.5, HC, 0.5), 0.003);
}, 'pop');
cue(wt(15, 3) + 0.5, 'ding', 0.7);
shots.sort((a, b) => a.t0 - b.t0);
// ---------- captions: small, sentence case, 1–2 words ----------
const chunks = [];
S.forEach((s) => { let cur = []; s.words.forEach((w, k) => { cur.push(w); const end = /[.,!?:]["”]?$/.test(w.w) || k === s.words.length - 1; const len = cur.reduce((a, x) => a + x.w.length, 0); const nx = s.words[k + 1]; if (end || cur.length === 2 || (nx && len + nx.w.length > 11)) { chunks.push({ words: cur }); cur = []; } }); });
chunks.forEach((c, i) => { c.t0 = c.words[0].t0 - 0.04; const nx = chunks[i + 1]; c.t1 = nx ? Math.min(nx.words[0].t0 - 0.04, c.words.at(-1).t1 + 0.35) : c.words.at(-1).t1 + 0.9; });
function drawCaption(g, t) {
  const c = chunks.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const txt = c.words.map(w => w.w.replace(/["“”]/g, '')).join(' ');
  g.save(); g.font = '800 62px MX'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 14; g.shadowOffsetY = 3;
  g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(txt, W / 2, 1330);
  g.shadowBlur = 0; g.shadowOffsetY = 0; g.fillStyle = '#fff'; g.fillText(txt, W / 2, 1330);
  g.restore();
}
const grains = Array.from({ length: 6 }, (_, k) => { const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d'); const d = g.createImageData(540, 960); const r = rng(k + 1); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return c; });
function finish(g, f) {
  const r = g.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H / 2, H * 0.78); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(10,5,0,0.42)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.05; g.globalCompositeOperation = 'overlay'; g.drawImage(grains[f % 6], 0, 0, W, H); g.restore();
}

// ---------- frame ----------
function renderAt(t, f) {
  let i = 0; while (i + 1 < shots.length && shots[i + 1].t0 <= t) i++;
  const s = shots[i]; s.fn(t - s.t0, t);
  for (const c of chars) if (c.root.visible) c.root.rotation.y = Math.atan2(camera.position.x - c.root.position.x, camera.position.z - c.root.position.z);
  const fp = focusPoint || camera.userData.look || V(0, 0, 0);
  bokeh.uniforms.focus.value = camera.position.distanceTo(fp); bokeh.uniforms.aperture.value = apert; bokeh.uniforms.maxblur.value = 0.01;
  composer.render();
  octx.drawImage(renderer.domElement, 0, 0);
  finish(octx, f); drawCaption(octx, t);
  if (t < 0.15) { octx.fillStyle = `rgba(0,0,0,${1 - t / 0.15})`; octx.fillRect(0, 0, W, H); }
}
window.TOTAL_FRAMES = Math.ceil(DUR * FPS);
window.CUES = cues;
window.renderFrame = (f) => { renderAt(f / FPS, f); return out.toDataURL('image/jpeg', 0.93); };
window.READY = true;
