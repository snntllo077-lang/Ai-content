// "He lent his friend one book" — v2 look: 2D cut-out cartoon characters in lit, detailed 3D sets,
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
  } else { g.fillStyle = '#3a2a1e'; g.beginPath(); g.moveTo(cx - hw + 6, 290); g.bezierCurveTo(cx - hw - 20, 150, cx + hw + 20, 150, cx + hw - 6, 290); g.quadraticCurveTo(cx + 40, 220, cx - hw + 6, 290); g.fill(); g.stroke(); }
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
    if (c.style === 'suit') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(125, 28); g.lineTo(160, 160); g.lineTo(195, 28); g.fill(); g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(160, 40); g.lineTo(148, 60); g.lineTo(160, 150); g.lineTo(172, 60); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(110, 30); g.lineTo(160, 200); g.lineTo(210, 30); g.stroke(); }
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
const legTex = (c) => partTex(140, 420, (g, w, h) => {
  g.fillStyle = c.pants; g.beginPath(); g.roundRect(36, 4, 72, 340, 26); g.fill(); shade(g, w, h); g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(36, 4, 72, 340, 26); g.stroke();
  g.fillStyle = c.shoe; g.beginPath(); g.ellipse(80, 372, 56, 34, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f3f3f3'; g.fillRect(26, 386, 110, 10); g.strokeRect(26, 384, 110, 14);
});
function cutout(tex, wM, hM, pivotTop = true) {
  const geo = new THREE.PlaneGeometry(wM, hM); if (pivotTop) geo.translate(0, -hM / 2, 0);
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.95, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.18, side: THREE.DoubleSide });
  const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = false;
  o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  return o;
}
// props
const COVER_W = 512, COVER_H = 712;
function drawDragon(g, cx, cy, s) {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineWidth = 6; g.strokeStyle = '#111'; g.fillStyle = '#2fbf5b';
  g.beginPath(); g.moveTo(-20, -10); g.lineTo(-95, -95); g.lineTo(-40, -30); g.lineTo(-120, -40); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, 20, 70, 55, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-60, 40); g.quadraticCurveTo(-140, 90, -150, 20); g.lineWidth = 14; g.stroke(); g.lineWidth = 6;
  g.beginPath(); g.ellipse(55, -45, 42, 36, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(62, -55, 11, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(65, -55, 5, 0, 7); g.fill();
  g.fillStyle = '#e8e8e8'; [[120, -40, 22], [150, -55, 18], [148, -22, 16], [178, -38, 14]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); });
  g.restore();
}
function drawCover(g, w, h, st = {}) {
  g.fillStyle = '#c9382a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8b84a'; g.fillRect(24, 24, w - 48, h - 48); g.fillStyle = '#c9382a'; g.fillRect(40, 40, w - 80, h - 80);
  g.textAlign = 'center'; g.fillStyle = '#fff3d6'; fitText(g, 'THE DRAGON', w / 2, 150, w - 110, 74); fitText(g, 'WHO SNEEZED', w / 2, 230, w - 110, 74);
  drawDragon(g, w / 2 - 20, 420, 1.25);
  g.fillStyle = '#fff3d6'; g.font = '900 52px MB'; g.fillText('by R. FLINT', w / 2, 640);
  if (st.strike) { g.strokeStyle = '#d01818'; g.lineWidth = 16; g.lineCap = 'round'; const x0 = w / 2 - 150, x1 = w / 2 + 150, p = clamp(st.strike); for (let k = 0; k < 2; k++) { const pp = clamp(p * 2 - k); if (!pp) continue; g.beginPath(); g.moveTo(x0, 615 + k * 18); g.lineTo(lerp(x0, x1, pp), 630 - k * 10); g.stroke(); } }
  if (st.jake) { g.save(); g.translate(w / 2 + 40, 575); g.rotate(-0.18); g.fillStyle = '#1446d8'; g.font = '900 64px MX'; const t = 'JAKE!'; const tw = g.measureText(t).width; g.beginPath(); g.rect(-tw / 2 - 4, -70, (tw + 8) * clamp(st.jake), 100); g.clip(); g.textAlign = 'center'; g.fillText(t, 0, 0); g.restore(); }
  if (st.sticker) { g.fillStyle = '#ffd400'; g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r = k % 2 ? 62 : 74; g.lineTo(w - 92 + Math.cos(a) * r, 104 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#111'; g.font = '900 40px MB'; g.fillText('#1', w - 92, 104); g.font = '900 15px MB'; g.fillText('BESTSELLER', w - 92, 126); }
  if (st.sign) { g.save(); g.strokeStyle = '#1446d8'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; const p = clamp(st.sign), N = 60; g.beginPath(); for (let k = 0; k <= N * p; k++) { const u = k / N; const x = w / 2 - 170 + u * 340; const y = 670 + Math.sin(u * 40) * 22 * Math.sin(u * 7 + 1) - u * 30; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); }
  speckle(g, w, h, 250, ['#000', '#fff'], 2, 41);
}
const coverTom = canvasTex(COVER_W, COVER_H, (g, w, h) => drawCover(g, w, h));
const coverJake = canvasTex(COVER_W, COVER_H, (g, w, h) => drawCover(g, w, h, { strike: 1, jake: 1, sticker: 1 }));
const coverLive = canvasTex(COVER_W, COVER_H, (g, w, h, s = {}) => drawCover(g, w, h, s));
function makeBook(tex, size = 1) {
  const page = std(0xfff1d2, { rough: 0.9 }), spine = std(0xa52e22, { rough: 0.6 });
  const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.36 * size, 0.5 * size, 0.07 * size), [page, spine, page, page, front, spine]); b.castShadow = true; b.receiveShadow = true; return b;
}
const phoneLive = canvasTex(256, 480, (g, w, h, n = 0) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#26324f'); gr.addColorStop(1, '#0e1322'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 22px MX'; g.fillText('9:41', w / 2, 40);
  g.font = '900 30px MB'; g.fillText('Jake', w / 2, 120); g.font = '800 18px MX'; g.fillStyle = '#b9c3dd'; g.fillText(n ? 'no answer' : 'calling...', w / 2, 150);
  if (n) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.beginPath(); g.roundRect(20, 200, w - 40, 110, 18); g.fill(); g.fillStyle = '#ff5a4f'; g.font = '900 64px MB'; g.fillText(String(n), w / 2, 268); g.fillStyle = '#fff'; g.font = '800 18px MX'; g.fillText('missed calls', w / 2, 296); }
  g.fillStyle = '#e23b3b'; g.beginPath(); g.arc(w / 2, 410, 36, 0, 7); g.fill();
});
function makePhone() { const g = new THREE.Group(); const b = rbox(0.12, 0.23, 0.02, 0.008, std(0x1d1f24, { rough: 0.3, metal: 0.5 })); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.2), new THREE.MeshBasicMaterial({ map: phoneLive, toneMapped: false })); s.position.z = 0.0125; b.add(s); g.add(b); return g; }
const billTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#8fc98a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2d6b2a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#2d6b2a'; g.textAlign = 'center'; g.font = '900 64px MB'; g.fillText('$20', w / 2, 88); });
function makeBill() { return new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshStandardMaterial({ map: billTex, side: THREE.DoubleSide, roughness: 0.9 })); }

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
  const up = sleeveTex(c, false), fo = sleeveTex(c, true), lg = legTex(c);
  const armF = limb(torso, 0.24, 0.62, 0.03, up, fo, 0.3, 0.36, 0.13), armB = limb(torso, -0.24, 0.62, -0.03, up, fo, 0.3, 0.36, 0.13);
  const legF = limb(hips, 0.13, 0.05, 0.005, lg, null, 0.84, 0, 0.27), legB = limb(hips, -0.13, 0.05, -0.005, lg, null, 0.84, 0, 0.27);
  const held = {};
  for (const [side, arm] of [['F', armF], ['B', armB]]) {
    const bk = makeBook(coverTom, 0.9); bk.position.set(0.02, -0.02, 0.06); bk.visible = false; arm.end.add(bk);
    const bj = makeBook(coverJake, 0.9); bj.position.copy(bk.position); bj.visible = false; arm.end.add(bj);
    const ph = makePhone(); ph.position.set(0, 0.02, 0.04); ph.visible = false; arm.end.add(ph);
    const bill = makeBill(); bill.position.set(0.05, -0.02, 0.05); bill.rotation.z = 0.3; bill.visible = false; arm.end.add(bill);
    held[side] = { book: bk, jbook: bj, phone: ph, bill };
  }
  return { c, root, flip, hips, torso, headPivot, headM, armF, armB, legF, legB, held };
}
// pose: {x,z,gy, face(+1 right / -1 left), y, lean, ht, aF:[shoulder,elbow], aB, lF, lB, liftF, liftB, sit, ex:{face}, hold:{F,B}}
function pose(ch, p) {
  ch.root.position.set(p.x ?? 0, p.gy ?? 0, p.z ?? 0); ch.root.visible = p.visible ?? true; ch.root.scale.setScalar(p.scale ?? 1);
  ch.flip.scale.x = p.face ?? 1;
  ch.hips.position.y = 0.78 + (p.y ?? 0) - (p.sit ? 0.42 : 0);
  ch.torso.rotation.z = -(p.lean ?? 0);
  ch.headPivot.rotation.z = -(p.ht ?? 0);
  const arm = (a, v, s) => { v = v || [0.12, 0.1]; a.a.rotation.z = s * v[0]; a.b.rotation.z = s * v[1]; };
  arm(ch.armF, p.aF, 1); arm(ch.armB, p.aB, -1);
  ch.legF.a.rotation.z = p.lF ?? 0; ch.legB.a.rotation.z = -(p.lB ?? 0);
  ch.legF.a.position.y = 0.05 + (p.liftF ?? 0); ch.legB.a.position.y = 0.05 + (p.liftB ?? 0);
  ch.legF.a.scale.y = ch.legB.a.scale.y = p.sit ? 0.55 : 1;
  const e = { hat: ch.c.hat, hatColor: ch.c.hatColor, stache: !!ch.c.stache, look: 0.5, ...(p.ex || {}) };
  const t = headTex(e); ch.headM.material.map = ch.headM.material.emissiveMap = t; ch.headM.customDepthMaterial.map = t;
  for (const s of ['F', 'B']) for (const k in ch.held[s]) ch.held[s][k].visible = p.hold?.[s] === k;
}
const blinkE = (t, s = 0) => ((t + s * 1.7) % 3.3) < 0.1;
const IDLE = (t, s = 0) => ({ y: Math.sin(t * 2.6 + s) * 0.01, aF: [0.14 + Math.sin(t * 2 + s) * 0.03, 0.12], aB: [0.14 + Math.sin(t * 2 + s + 1) * 0.03, 0.12], ht: Math.sin(t * 1.7 + s) * 0.03 });
function WALK(t, f = 1.7, amp = 1) { const ph = t * f * Math.PI * 2, s = Math.sin(ph); return { y: Math.abs(Math.cos(ph)) * 0.04 * amp, lF: s * 0.18 * amp, lB: s * 0.18 * amp, liftF: Math.max(0, s) * 0.08 * amp, liftB: Math.max(0, -s) * 0.08 * amp, aF: [0.15 + s * 0.35 * amp, 0.3], aB: [0.15 - s * 0.35 * amp, 0.3], ht: Math.sin(ph) * 0.03, lean: 0.05 * amp }; }
function RUN(t) { const p = WALK(t, 2.9, 1.8); p.lean = 0.22; p.aF = [0.6 + Math.sin(t * 18) * 0.6, 1.4]; p.aB = [0.6 - Math.sin(t * 18) * 0.6, 1.4]; return p; }
const ex = (o) => ({ ex: o });

const TOM = { hat: 'cap', hatColor: '#2f6fd0', shirt: '#3e8edb', pants: '#c9b48a', shoe: '#7a4a2a', style: 'hoodie' };
const JAKE = { hat: 'cap', hatColor: '#d8402f', shirt: '#c7372b', pants: '#3b4a66', shoe: '#2a2a2a', style: 'jacket' };
const VIL = { hat: 'top', hatColor: '#3a2752', shirt: '#4b3470', pants: '#2c2140', shoe: '#1a1a1a', style: 'suit', stache: true };
const tom = makeToon(TOM), jake = makeToon(JAKE), villain = makeToon(VIL);
const chars = [tom, jake, villain]; scene.add(tom.root, jake.root, villain.root);
const fans = []; { const cols = [['#2ec4b6', 'beanie'], ['#ff9f1c', 'cap'], ['#9b5de5', 'none'], ['#f15bb5', 'beanie'], ['#00a6e0', 'cap'], ['#6a994e', 'none'], ['#e0a400', 'beanie']];
  cols.forEach(([col, hat], i) => { const f = makeToon({ hat, hatColor: col, shirt: col, pants: ['#3b4a66', '#5a4a3a', '#2a2a2a'][i % 3], shoe: '#333', style: i % 2 ? 'tee' : 'hoodie' }); fans.push(f); chars.push(f); scene.add(f.root); }); }

// ---------- worlds ----------
const worlds = {};
function world(name, x) { const g = new THREE.Group(); g.position.x = x; scene.add(g); worlds[name] = g; return g; }
const grassMat = std(0xffffff, { map: T.grass, rough: 1, unique: true });
const foliageMat = std(0x4f9a45, { rough: 0.9, unique: true });
function tree(g, x, z, s = 1) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
  const tr = mesh(new THREE.CylinderGeometry(0.16, 0.26, 2.2, 10), std(0x7a5232, { rough: 1 })); tr.position.y = 1.1; t.add(tr);
  const r = rng(Math.floor(Math.abs(x * 13 + z * 7) + 99));
  for (let i = 0; i < 6; i++) { const f = mesh(new THREE.SphereGeometry(0.75 + r() * 0.4, 14, 10), foliageMat); f.position.set((r() - 0.5) * 1.4, 2.6 + r() * 1.2, (r() - 0.5) * 1.4); t.add(f); }
  g.add(t); return t;
}
function bush(g, x, z, s = 1, col = 0x4f9a45) { const r = rng(Math.floor(Math.abs(x * 31 + z * 3) + 7)); for (let i = 0; i < 4; i++) { const b = mesh(new THREE.SphereGeometry(0.35 * s * (0.8 + r() * 0.5), 12, 8), std(col, { rough: 0.9 })); b.position.set(x + (r() - 0.5) * s, 0.25 * s, z + (r() - 0.5) * 0.5 * s); g.add(b); } }
function lamp(g, x, z, h = 4.2) { const p = mesh(new THREE.CylinderGeometry(0.07, 0.1, h, 10), std(0x2a2d33, { rough: 0.4, metal: 0.6 })); p.position.set(x, h / 2, z); g.add(p); const hd = rbox(0.5, 0.3, 0.5, 0.06, std(0x2a2d33, { rough: 0.4, metal: 0.6 })); hd.position.set(x, h + 0.1, z); g.add(hd); const b = mesh(new THREE.SphereGeometry(0.14, 12, 8), std(0xffe2a0, { emissive: 0xffd27a, ei: 2.5 }), { cast: false }); b.position.set(x, h - 0.08, z); g.add(b); }
function house(g, x, z, wallTex, roofTex, trim = 0xffffff) {
  const h = new THREE.Group(); h.position.set(x, 0, z); g.add(h);
  const b = box(7, 4, 6, std(0xffffff, { map: wallTex, rough: 0.85 })); b.position.y = 2; h.add(b);
  const base = box(7.2, 0.4, 6.2, std(0x8f8a80, { rough: 1 })); base.position.y = 0.2; h.add(base);
  const r = mesh(new THREE.ConeGeometry(5.6, 2.6, 4, 1), std(0xffffff, { map: roofTex, rough: 0.9 })); r.rotation.y = Math.PI / 4; r.scale.z = 0.8; r.position.y = 5.3; h.add(r);
  const ch = box(0.7, 1.6, 0.7, std(0xffffff, { map: T.brick, rough: 1 })); ch.position.set(2, 6, -1); h.add(ch);
  const d = rbox(1.2, 2.2, 0.14, 0.04, std(0x6b3f24, { rough: 0.5 })); d.position.set(0, 1.5, 3.04); h.add(d);
  for (let k = 0; k < 2; k++) { const pn = rbox(0.4, 0.7, 0.05, 0.02, std(0x5a331c, { rough: 0.5 })); pn.position.set(0, 1.0 + k * 0.95, 3.12); h.add(pn); }
  const knob = mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xe0b040, { rough: 0.2, metal: 1 })); knob.position.set(0.42, 1.45, 3.16); h.add(knob);
  const glass = std(0x9fc8e8, { rough: 0.05, metal: 0.4 });
  for (const sx of [-2.3, 2.3]) { const w = box(1.4, 1.2, 0.1, glass); w.position.set(sx, 2.4, 3.03); h.add(w); const fr = rbox(1.65, 1.45, 0.12, 0.03, std(trim, { rough: 0.6 })); fr.position.set(sx, 2.4, 2.99); h.add(fr); const bar = box(0.06, 1.2, 0.04, std(trim)); bar.position.set(sx, 2.4, 3.09); h.add(bar); const sill = box(1.8, 0.1, 0.25, std(trim)); sill.position.set(sx, 1.72, 3.12); h.add(sill); }
  const porch = box(4, 0.3, 1.6, std(0xffffff, { map: T.planks, rough: 0.8 })); porch.position.set(0, 0.55, 3.8); h.add(porch);
  for (const px of [-1.9, 1.9]) { const post = box(0.14, 2.9, 0.14, std(trim)); post.position.set(px, 2.0, 4.5); h.add(post); }
  const awn = box(4.3, 0.12, 1.9, std(0xffffff, { map: roofTex })); awn.position.set(0, 3.45, 3.9); awn.rotation.x = 0.12; h.add(awn);
  const step = box(1.4, 0.2, 0.5, std(0x9a948a)); step.position.set(0, 0.1, 4.8); h.add(step);
  bush(h, -2.8, 3.4, 1.1, 0x4a8f3f); bush(h, 2.8, 3.4, 1.1, 0x4a8f3f);
  return h;
}
// STREET (x = 0)
const street = world('street', 0);
{ const gr = mesh(new THREE.PlaneGeometry(400, 400), grassMat, { cast: false }); gr.rotation.x = -Math.PI / 2; street.add(gr);
  const road = box(400, 0.04, 5, std(0xffffff, { map: T.asphalt, rough: 0.95 }), { cast: false }); road.position.set(0, 0.02, 7); street.add(road);
  for (let i = -40; i < 40; i++) { const l = box(1.4, 0.05, 0.16, std(0xf4f0e0), { cast: false }); l.position.set(i * 3, 0.045, 7); street.add(l); }
  const curb = box(400, 0.16, 0.2, std(0xb4ada0), { cast: false }); curb.position.set(0, 0.08, 4.5); street.add(curb);
  const walk = box(400, 0.1, 1.6, std(0xffffff, { map: T.walk, rough: 0.9 }), { cast: false }); walk.position.set(0, 0.05, 3.6); street.add(walk);
  house(street, 0, -4, siding('#9cc7ea', '#6d93b5'), shingles('#3c4f74', '#33445f'));
  house(street, 14, -4, siding('#f0b2a0', '#c08070'), shingles('#7a3030', '#682828'));
  house(street, -14, -4, siding('#f3e3a0', '#c8b670'), shingles('#4d6a3a', '#425b32'));
  house(street, 28, -4, siding('#c9e0c4', '#93b28c'), shingles('#5b5040', '#4b4234'));
  house(street, -28, -4, siding('#e6d0f0', '#b49cc2'), shingles('#40384f', '#352e42'));
  const r = rng(7); for (let i = 0; i < 16; i++) { const x = -60 + i * 8 + r() * 3; if ([0, 14, -14, 28, -28].some(h => Math.abs(x - h) < 4.6)) continue; tree(street, x, -3 - r() * 4, 0.9 + r() * 0.4); }
  for (let i = 0; i < 12; i++) tree(street, -50 + i * 9 + r() * 4, 12 + r() * 6, 1 + r() * 0.5);
  for (let i = -30; i < 30; i++) { const xx = i * 0.7; if ([0, 14, -14].some(h => Math.abs(xx - h) < 0.9)) continue; const p = rbox(0.12, 0.85, 0.06, 0.02, std(0xfafafa, { rough: 0.6 })); p.position.set(xx, 0.42, 2.6); street.add(p); }
  const rail = box(42, 0.08, 0.05, std(0xfafafa)); rail.position.set(0, 0.62, 2.6); street.add(rail); const rail2 = rail.clone(); rail2.position.y = 0.3; street.add(rail2);
  lamp(street, -7, 4.7); lamp(street, 7, 4.7); lamp(street, 21, 4.7);
  const mb = rbox(0.35, 0.3, 0.55, 0.08, std(0x2b5aa0, { rough: 0.4, metal: 0.3 })); mb.position.set(1.7, 1.1, 3.0); street.add(mb); const mp = box(0.08, 0.95, 0.08, std(0x6b4a2a)); mp.position.set(1.7, 0.48, 3.0); street.add(mp);
}
const chair = new THREE.Group(); { const wood = std(0x8a5530, { rough: 0.6 }); const s = rbox(0.7, 0.1, 0.7, 0.03, wood); s.position.y = 0.55; chair.add(s); const bk = rbox(0.7, 0.8, 0.08, 0.03, wood); bk.position.set(0, 0.95, -0.32); chair.add(bk); for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) { const l = box(0.07, 0.55, 0.07, wood); l.position.set(a, 0.27, b); chair.add(l); } chair.position.set(1.4, 0.7, -0.4); street.add(chair); }
const calTex = (day, col, num) => canvasTex(512, 600, (g, w, h) => { g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ['#000'], 2, 51); g.fillStyle = col; g.fillRect(0, 0, w, 150); g.fillStyle = '#fff'; g.textAlign = 'center'; fitText(g, day, w / 2, 108, w - 40, 92); g.fillStyle = '#2a2a2a'; g.font = '900 300px MB'; g.fillText(num, w / 2, 460); for (let i = 0; i < 8; i++) { g.fillStyle = '#666'; g.beginPath(); g.arc(60 + i * 56, 20, 9, 0, 7); g.fill(); } });
const calA = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.17), new THREE.MeshStandardMaterial({ map: calTex('MONDAY', '#d0402f', '13'), side: THREE.DoubleSide, roughness: 0.9 }));
const calB = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.17), new THREE.MeshStandardMaterial({ map: calTex('TUESDAY', '#2f6fd0', '14'), roughness: 0.9 }));
const calPivot = new THREE.Group(); calPivot.add(calA); calA.position.y = -0.585; const calGrp = new THREE.Group(); const calBoard = rbox(1.15, 1.35, 0.05, 0.02, std(0x6b4a2a)); calBoard.position.set(0, -0.6, -0.04); calGrp.add(calBoard, calPivot, calB); calB.position.set(0, -0.585, -0.005); scene.add(calGrp);
const phoneW = makePhone(); phoneW.scale.setScalar(1); scene.add(phoneW);
const tumble = new THREE.Group(); { const r = rng(5); for (let i = 0; i < 18; i++) { const t = mesh(new THREE.TorusGeometry(0.42 + r() * 0.14, 0.022, 5, 20), std(0x9a6a34, { rough: 1 })); t.rotation.set(r() * 6, r() * 6, r() * 6); tumble.add(t); } } scene.add(tumble);
// CITY (x = 200)
const city = world('city', 200);
const billboardTex = canvasTex(1600, 800, (g, w, h) => {
  g.fillStyle = '#ffcf3a'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 18; k++) { g.fillStyle = k % 2 ? '#ffbf1a' : '#ffcf3a'; g.beginPath(); g.moveTo(1180, 420); const a = k / 18 * Math.PI * 2; g.lineTo(1180 + Math.cos(a) * 1400, 420 + Math.sin(a) * 1400); g.lineTo(1180 + Math.cos(a + 0.35) * 1400, 420 + Math.sin(a + 0.35) * 1400); g.fill(); }
  g.save(); g.translate(130, 90); g.rotate(-0.06); g.drawImage(coverJake.userData.c, 0, 0, 440, 612); g.lineWidth = 10; g.strokeRect(0, 0, 440, 612); g.restore();
  const hc = document.createElement('canvas'); hc.width = 512; hc.height = 800; drawHead(hc.getContext('2d'), 512, 800, { hat: 'cap', hatColor: '#d8402f', look: -0.4, eyes: 'half', mouth: 'smirk', brow: 0.3 });
  g.fillStyle = '#c7372b'; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(1040, 560, 300, 300, 60); g.fill(); g.stroke();
  g.drawImage(hc, 1000, 30, 380, 594);
  g.textAlign = 'left'; g.fillStyle = '#1c1a1a'; fitText(g, 'JAKE', 630, 250, 380, 230);
  g.fillStyle = '#c9382a'; fitText(g, '#1 BESTSELLING', 640, 360, 380, 64); fitText(g, 'AUTHOR', 640, 435, 380, 64);
  g.fillStyle = '#1c1a1a'; fitText(g, '"A TOTAL ORIGINAL!"', 640, 560, 380, 40); g.font = '800 28px MX'; g.fillText('— Jake', 640, 606);
  speckle(g, w, h, 600, ['#000', '#fff'], 2, 61);
});
{ const gr = mesh(new THREE.PlaneGeometry(400, 400), std(0xffffff, { map: T.concrete, rough: 0.95 }), { cast: false }); gr.rotation.x = -Math.PI / 2; city.add(gr);
  const road = box(400, 0.04, 7, std(0xffffff, { map: T.asphalt, rough: 0.95 }), { cast: false }); road.position.set(0, 0.03, 7); city.add(road);
  for (let i = -40; i < 40; i++) { const l = box(1.6, 0.05, 0.18, std(0xf2c230), { cast: false }); l.position.set(i * 3.5, 0.06, 7); city.add(l); }
  const curb = box(400, 0.18, 0.25, std(0xb4ada0), { cast: false }); curb.position.set(0, 0.09, 3.4); city.add(curb);
  const r = rng(11); const cols = [['#e8d6b8', '#5b8bd6'], ['#c9d7e8', '#2b3b55'], ['#f2b8a0', '#5b6fa8'], ['#bfe3c8', '#365a75'], ['#e0c6f0', '#4a4a7a']];
  for (let i = 0; i < 24; i++) { const [c1, c2] = cols[i % 5]; const hgt = 9 + r() * 16, wd = 6 + r() * 3; const x = -70 + i * 8 + r() * 2; if (Math.abs(x) < 9.5) continue; const t = windowsTex(c1, c2, 0.15); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(wd / 3, hgt / 3);
    const b = box(wd, hgt, 6, std(0xffffff, { map: t, rough: 0.8 })); const bz = -8 - r() * 4; b.position.set(x, hgt / 2, bz); city.add(b);
    const cap = box(wd + 0.3, 0.4, 6.3, std(0x7a756c)); cap.position.set(x, hgt, bz); city.add(cap);
    const awn = box(wd * 0.8, 0.1, 1.4, std([0xc0392b, 0x2e86c1, 0x27ae60, 0xd68910][i % 4], { rough: 0.7 })); awn.position.set(x, 3.1, bz + 3.6); awn.rotation.x = 0.25; city.add(awn); }
  for (let i = -6; i < 7; i++) lamp(city, i * 9 + 4, 3.0);
  for (let i = -5; i < 6; i++) tree(city, i * 11 + 5.5, 1.0, 0.7);
  const bb = new THREE.Group(); bb.position.set(0, 0, -9); city.add(bb);
  for (const x of [-4, 4]) { const p = box(0.5, 8, 0.5, std(0x5a5f66, { rough: 0.5, metal: 0.6 })); p.position.set(x, 4, -0.3); bb.add(p); }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshStandardMaterial({ map: billboardTex, roughness: 0.85 })); board.position.set(0, 12, 0); board.receiveShadow = true; bb.add(board);
  const frame = rbox(16.6, 8.6, 0.4, 0.08, std(0x22252b, { rough: 0.5, metal: 0.4 })); frame.position.set(0, 12, -0.25); bb.add(frame);
  const catwalk = box(16, 0.15, 1.2, std(0x5a5f66, { metal: 0.6, rough: 0.5 })); catwalk.position.set(0, 7.8, 0.4); bb.add(catwalk);
  for (let i = -3; i <= 3; i++) { const l = rbox(0.6, 0.25, 0.4, 0.05, std(0x2a2d33)); l.position.set(i * 2.3, 7.95, 0.9); bb.add(l); }
}
// STORE exterior (x = 400)
const storeX = world('storeX', 400);
const doorL = new THREE.Group(), doorR = new THREE.Group();
{ const gr = mesh(new THREE.PlaneGeometry(400, 400), std(0xffffff, { map: T.tiles, rough: 0.95 }), { cast: false }); gr.rotation.x = -Math.PI / 2; storeX.add(gr);
  const f = box(16, 9, 1, std(0xffffff, { map: T.brick, rough: 1 })); f.position.set(0, 4.5, -3); storeX.add(f);
  const fr = rbox(15, 4.2, 0.3, 0.06, std(0x234a3c, { rough: 0.5 })); fr.position.set(0, 2.4, -2.45); storeX.add(fr);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.8), new THREE.MeshStandardMaterial({ map: signTex('BOOKS', '#e7c25a', '#6e2a16'), roughness: 0.6 })); sign.position.set(0, 7.1, -2.45); storeX.add(sign);
  const glass = std(0xb8d6ea, { rough: 0.05, metal: 0.5 });
  for (const x of [-4.8, 4.8]) { const w = box(4, 3.2, 0.1, glass); w.position.set(x, 2.5, -2.28); storeX.add(w); const r = rng(x + 50); for (let i = 0; i < 9; i++) { const bk = box(0.35, 0.5 + r() * 0.2, 0.1, [0xc0392b, 0x2e86c1, 0xe0b040, 0x27ae60][i % 4]); bk.position.set(x - 1.6 + i * 0.4, 1.3, -2.36); storeX.add(bk); } }
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.2), std(0xffffff, { map: canvasTex(512, 128, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f3efe4' : '#2f6b52'; g.fillRect(i * 32, 0, 32, h); } }), rough: 0.8 })); awn.material.side = THREE.DoubleSide; awn.rotation.x = -1.0; awn.position.set(0, 5.0, -1.6); awn.castShadow = true; storeX.add(awn);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.0), new THREE.MeshStandardMaterial({ map: signTex('SIGNING TODAY: JAKE', '#c0392b', '#fff'), roughness: 0.7 })); banner.position.set(0, 4.05, -2.27); storeX.add(banner);
  for (const [d, s] of [[doorL, 1], [doorR, -1]]) { d.position.set(-1.2 * s, 0, -2.25); const p = rbox(1.2, 3, 0.12, 0.03, std(0x6b3f24, { rough: 0.5 })); p.position.set(0.6 * s, 1.5, 0); d.add(p); const gl = box(0.75, 1.7, 0.14, glass); gl.position.set(0.6 * s, 1.75, 0); d.add(gl); storeX.add(d); }
  const r = rng(3); for (let i = 0; i < 6; i++) tree(storeX, -26 + i * 10 + r() * 2, -6, 1);
  lamp(storeX, -7.5, 1.5); lamp(storeX, 7.5, 1.5);
}
// STORE interior (x = 600)
const storeI = world('storeI', 600);
const tableBook = makeBook(coverLive, 2.2); tableBook.rotation.x = -Math.PI / 2; tableBook.position.set(0, 1.12, -2.7); storeI.add(tableBook);
const priceTag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshStandardMaterial({ map: canvasTex(320, 200, (g, w, h) => { g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2018'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#2a2018'; g.textAlign = 'center'; g.font = '800 30px MX'; g.fillText('SIGNED COPY', w / 2, 60); g.fillStyle = '#c0392b'; g.font = '900 96px MB'; g.fillText('$20', w / 2, 160); }), roughness: 0.8 }));
priceTag.position.set(0.9, 1.33, -2.25); priceTag.rotation.x = -0.35; storeI.add(priceTag);
{ const fl = mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, { map: T.planks, rough: 0.55 }), { cast: false }); fl.rotation.x = -Math.PI / 2; storeI.add(fl);
  const back = box(30, 8, 0.4, std(0xffffff, { map: T.plaster, rough: 0.95 })); back.position.set(0, 4, -7); storeI.add(back);
  const side = box(0.4, 8, 30, std(0xffffff, { map: T.plaster, rough: 0.95 })); side.position.set(-8, 4, 3); storeI.add(side);
  const wain = box(30, 1.2, 0.1, std(0xffffff, { map: T.wainscot, rough: 0.6 })); wain.position.set(0, 0.6, -6.75); storeI.add(wain);
  const ceil = box(30, 0.3, 30, std(0x5a3a22, { rough: 0.8 })); ceil.position.set(0, 7.6, 3); storeI.add(ceil);
  for (let i = -3; i <= 3; i++) { const beam = box(0.35, 0.45, 30, std(0x4a2e1a)); beam.position.set(i * 3, 7.3, 3); storeI.add(beam); }
  const r = rng(21); const bc = [0xb83227, 0x2a6fb0, 0xd6a73a, 0x2e8b57, 0x7d4fa8, 0xd9772a, 0x2b2b2b, 0xe8dcc0];
  const shelfWood = std(0x6b4226, { rough: 0.6 });
  for (let s = 0; s < 4; s++) { const shelf = box(12, 0.12, 0.9, shelfWood); shelf.position.set(0, 1 + s * 1.4, -6.4); storeI.add(shelf);
    let x = -5.8; while (x < 5.8) { const w = 0.12 + r() * 0.12, h = 0.7 + r() * 0.45; const b = box(w, h, 0.6, std(bc[Math.floor(r() * 8)], { rough: 0.55 })); b.position.set(x + w / 2, 1.06 + s * 1.4 + h / 2, -6.4); if (r() < 0.06) b.rotation.z = 0.25; storeI.add(b); x += w + 0.015; } }
  for (const sx of [-6.05, 6.05]) { const up = box(0.15, 5.8, 0.95, shelfWood); up.position.set(sx, 2.9, -6.4); storeI.add(up); }
  for (let s = 0; s < 4; s++) { const shelf = box(0.9, 0.12, 12, shelfWood); shelf.position.set(-7.4, 1 + s * 1.4, 2); storeI.add(shelf); let z = -3.8; while (z < 7.8) { const w = 0.12 + r() * 0.12, h = 0.7 + r() * 0.45; const b = box(0.6, h, w, std(bc[Math.floor(r() * 8)], { rough: 0.6 })); b.position.set(-7.4, 1.06 + s * 1.4 + h / 2, z + w / 2); storeI.add(b); z += w + 0.015; } }
  const table = rbox(3.4, 0.1, 1.5, 0.03, std(0x7a4a2a, { rough: 0.4 })); table.position.set(0, 1.03, -2.9); storeI.add(table);
  const cloth = box(3.45, 0.98, 1.55, std(0xa82a22, { rough: 0.95 })); cloth.position.set(0, 0.5, -2.9); storeI.add(cloth);
  for (let i = 0; i < 6; i++) { const sb = makeBook(coverJake, 1.4); sb.rotation.x = -Math.PI / 2; sb.rotation.z = (i % 2 - 0.5) * 0.12; sb.position.set(-1.15, 1.12 + i * 0.1, -2.9); storeI.add(sb); }
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.3), new THREE.MeshStandardMaterial({ map: signTex('MEET JAKE — #1 AUTHOR', '#e7c25a', '#2a2018'), roughness: 0.7 })); ban.position.set(0, 5.95, -6.7); storeI.add(ban);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: billboardTex, roughness: 0.7 })); poster.position.set(-7.15, 3.6, -1.5); poster.rotation.y = Math.PI / 2; storeI.add(poster);
  const rug = mesh(new THREE.PlaneGeometry(3.2, 9), std(0x8a2f3a, { rough: 1 }), { cast: false }); rug.rotation.x = -Math.PI / 2; rug.position.set(0.5, 0.01, 2.2); storeI.add(rug);
  for (const [lx, lz] of [[-2.5, -3.2], [2.5, -3.2], [0, 1.5], [0, 5.5]]) {
    const cord = box(0.03, 1.6, 0.03, std(0x111111)); cord.position.set(lx, 6.65, lz); storeI.add(cord);
    const shadeM = new THREE.MeshStandardMaterial({ color: 0x2f5d50, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
    const sh = mesh(new THREE.ConeGeometry(0.42, 0.38, 20, 1, true), shadeM); sh.position.set(lx, 5.75, lz); storeI.add(sh);
    const bulb = mesh(new THREE.SphereGeometry(0.13, 12, 8), std(0xfff0c0, { emissive: 0xffd590, ei: 4 }), { cast: false }); bulb.position.set(lx, 5.58, lz); storeI.add(bulb);
    const pl = new THREE.PointLight(0xffc27a, 9, 9, 1.6); pl.position.set(lx, 5.4, lz); storeI.add(pl);
  }
}
const pen = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 10), std(0x1446d8, { rough: 0.3, metal: 0.4 })); scene.add(pen);
// STUDIO (x = 800)
const studio = world('studio', 800);
const bookA = makeBook(coverTom, 5), bookB = makeBook(coverJake, 5);
const spot = new THREE.SpotLight(0xfff0d8, 220, 40, 0.5, 0.6, 1.6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024);
{ const fl = mesh(new THREE.CircleGeometry(14, 48), std(0x2a2232, { rough: 0.45 }), { cast: false }); fl.rotation.x = -Math.PI / 2; studio.add(fl);
  for (const x of [-1.6, 1.6]) { const p = mesh(new THREE.CylinderGeometry(0.9, 1.0, 1.0, 32), std(0x3a3044, { rough: 0.3, metal: 0.2 })); p.position.set(x, 0.5, 0); studio.add(p); }
  studio.add(bookA, bookB); spot.position.set(0, 9, 6); spot.target.position.set(0, 2, 0); studio.add(spot, spot.target);
  const shaft = mesh(new THREE.ConeGeometry(3.6, 9.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe7c0, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), { cast: false, recv: false }); shaft.position.set(0, 4.6, 2.8); shaft.rotation.x = -0.55; studio.add(shaft);
}
const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute((() => { const r = rng(91), a = []; for (let i = 0; i < 400; i++) a.push((r() - 0.5) * 10, r() * 7, (r() - 0.5) * 8); return a; })(), 3)), new THREE.PointsMaterial({ color: 0xfff0d0, size: 0.03, transparent: true, opacity: 0.7, depthWrite: false })); scene.add(dust);
const heartTex = canvasTex(128, 128, (g) => { g.translate(64, 70); g.scale(2.2, 2.2); g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-30, -10, -12, -32, 0, -16); g.bezierCurveTo(12, -32, 30, -10, 0, 12); g.fillStyle = '#ff5470'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); });
const hearts = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, depthWrite: false, transparent: true })); s.scale.set(0.28, 0.28, 1); scene.add(s); hearts.push(s); }

function showWorld(name) {
  for (const k in worlds) worlds[k].visible = k === name;
  calGrp.visible = phoneW.visible = tumble.visible = pen.visible = dust.visible = false; hearts.forEach(h => h.visible = false);
  for (const c of chars) c.root.visible = false;
  chair.visible = name === 'street'; clouds.visible = name === 'street' || name === 'city' || name === 'storeX';
  focusPoint = null; apert = 0.0016;
}
function setSeason(u) {
  const k = [[0xffffff, 0x4f9a45], [0xe6c88a, 0xd9822b], [0xf6f8fb, 0xe9eef5], [0xffffff, 0x4f9a45]];
  const x = clamp(u) * 3, i = Math.min(2, Math.floor(x)), f = ease(x - i);
  grassMat.color.set(k[i][0]).lerp(new THREE.Color(k[i + 1][0]), f); foliageMat.color.set(k[i][1]).lerp(new THREE.Color(k[i + 1][1]), f);
}
function daylight() { setSky(0x4a90e2, 0xd9eefa); hemi.intensity = 0.9; hemi.color.set(0xdcefff); sun.intensity = 3.2; sun.color.set(0xffe9c8); setSeason(0); scene.fog.near = 45; scene.fog.far = 300; scene.environmentIntensity = 0.45; }
function indoor() { setSky(0x2a1a10, 0x3a2a1c); hemi.intensity = 0.45; hemi.color.set(0xffe2c0); sun.intensity = 1.2; sun.color.set(0xffd9a8); scene.fog.near = 60; scene.fog.far = 300; scene.environmentIntensity = 0.3; }

// ---------- camera ----------
function cam(p, l, fov = 45, r = 0) { camera.position.copy(p); camera.fov = fov; camera.up.set(0, 1, 0); camera.lookAt(l); if (r) camera.rotateZ(r); camera.updateProjectionMatrix(); camera.userData.look = l.clone(); }
function camLerp(t, p0, p1, l0, l1, f0 = 45, f1 = f0, e = ease) { const u = e(t); cam(p0.clone().lerp(p1, u), l0.clone().lerp(l1, u), lerp(f0, f1, u)); }

// ---------- cues / shots ----------
const cues = []; const cue = (t, name, gain = 1) => cues.push({ t: +t.toFixed(3), name, gain });
const shots = [];
function shot(t0, fn, sfx = 'whoosh') { shots.push({ t0, fn }); if (sfx) cue(t0, sfx, 0.5); }
const HC = 1.84; // head-centre height of a standing character

// 0a — the hand-over
shot(0, (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 1);
  const grab = clamp((lt - 1.0) / 0.25);
  pose(tom, M(IDLE(lt), { x: -0.75, z: 1.0, face: 1, aF: [lerp(1.35, 0.2, grab), 0.15], hold: { F: grab < 1 ? 'book' : null }, ...ex({ mouth: 'smile', look: 0.7, eyes: blinkE(lt) ? 'closed' : 'open' }) }));
  pose(jake, M(IDLE(lt, 2), { x: 0.75, z: 1.0, face: -1, aF: [grab ? 1.0 : 0.3 + lt * 0.5, grab ? 0.9 : 0.2], hold: { F: grab ? 'book' : null }, ...ex({ mouth: grab ? 'grin' : 'smile', brow: grab * 0.4, look: 0.7, eyes: grab ? 'half' : 'open' }) }));
  camLerp(lt / 2.0, V(0.4, 1.45, 6.0), V(0.15, 1.45, 4.6), V(0, 1.3, 1), V(0, 1.35, 1), 42, 40);
  focusOn(V(0, 1.3, 1));
}, null);
cue(1.0, 'grab', 0.7);
// 0b — Jake's grin
shot(wt(0, 6) - 0.05, (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 1);
  pose(tom, M(IDLE(lt), { x: -0.75, z: 1.0, face: 1 }));
  pose(jake, M(IDLE(lt, 2), { x: 0.75, z: 1.0, face: -1, aF: [0.5, 1.6], aB: [0.5, 1.7], hold: { F: 'book' }, ht: 0.06, ...ex({ mouth: 'grin', brow: 0.6, eyes: 'half', look: -0.6 }) }));
  setSky(0x5a6a9a, 0xe8c8a8); sun.color.set(0xffb070);
  camLerp(lt / 1.4, V(0.9, 1.95, 3.6), V(0.85, 1.92, 3.05), V(0.75, 1.72, 1), V(0.75, 1.75, 1), 36, 32);
  focusOn(V(0.75, 1.8, 1), 0.003);
}, 'boom');
// 1 — "Bring it back Monday"
shot(st(1), (lt) => {
  showWorld('street'); daylight(); aimSun(2, 0, 2);
  pose(tom, M(IDLE(lt), { x: -1.2, z: 2.3, face: -1, aF: [0.9, 2.3 + Math.sin(lt * 6) * 0.08], ...ex({ mouth: lt > 1.3 ? 'grin' : 'smile', look: -0.2, eyes: lt > 1.3 ? 'closed' : 'open' }) }));
  const jw = clamp((lt - 0.2) / 2.4);
  pose(jake, M(WALK(lt, 1.5), { x: 0.6 + jw * 5.2, z: 1.7, face: 1, aB: [2.6 + Math.sin(lt * 9) * 0.3, 0.3], hold: { F: 'book' }, ...ex({ mouth: 'smirk', look: -0.8 }) }));
  camLerp(lt / 2.6, V(-3.9, 1.7, 4.6), V(-3.6, 1.7, 4.3), V(-0.4, 1.4, 1.8), V(0.2, 1.4, 1.7), 42, 40);
  focusOn(V(-1.2, 1.5, 2.3));
});
// 2a — the calendar on the porch
shot(st(2), (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0); calGrp.visible = true;
  calGrp.position.set(-1.9, 2.6, -0.48); calGrp.rotation.y = 0;
  const flip = ease((lt - 0.5) / 0.45); calPivot.rotation.x = -flip * Math.PI * 0.95;
  pose(tom, M(IDLE(lt), { x: -0.3, z: 0.35, gy: 0.7, face: -1, aB: [0.6, 2.0], ...ex({ mouth: 'flat', look: -0.9, eyes: 'half' }) }));
  camLerp(lt / 1.3, V(-0.9, 2.15, 2.6), V(-1.0, 2.12, 2.2), V(-1.6, 1.95, -0.48), V(-1.6, 1.95, -0.48), 40, 38);
  focusOn(V(-1.9, 2.05, -0.48), 0.004);
});
cue(st(2) + 0.5, 'flip', 0.8);
// 2b — empty street, tumbleweed
shot(wt(2, 4) - 0.05, (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 3); tumble.visible = true;
  tumble.position.set(-3.6 + lt * 5.5, 0.5 + Math.abs(Math.sin(lt * 5)) * 0.35, 5.6); tumble.rotation.set(0, 0, -lt * 6);
  pose(tom, M(IDLE(lt), { x: 0, z: 3.4, face: 1, ...ex({ mouth: 'frown', brow: -0.6, look: Math.sin(lt * 3), sweat: true }) }));
  camLerp(lt / 1.2, V(0, 0.9, 11.5), V(0, 0.95, 10.9), V(0, 1.3, 3), V(0, 1.3, 3), 40, 40);
  focusOn(V(0, 1.2, 4.5), 0.0012);
}, 'wind');
// 3 — 47 calls: medium / phone macro / close-up
{ let t = st(3) + 0.15, d = 0.55; while (t < st(4) - 0.2) { cue(t, 'ring', 0.45); t += d; d = Math.max(0.16, d * 0.86); } }
cue(st(4) - 0.05, 'scratch', 0.8);
const nCalls = (gt) => Math.max(1, Math.min(47, Math.round(1 + 46 * Math.pow(clamp((gt - st(3)) / (st(4) - st(3) - 0.4)), 1.6))));
shot(st(3), (lt, gt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0); redraw(phoneLive, 0);
  pose(tom, M(IDLE(gt), { x: 0, z: 1.5, face: 1, aF: [0.45, 2.75], hold: { F: 'phone' }, ...ex({ mouth: 'flat', look: 0.2, brow: 0.1 }) }));
  camLerp(lt / 0.9, V(0.4, 1.6, 4.6), V(0.35, 1.6, 4.2), V(0, 1.45, 1.5), V(0, 1.47, 1.5), 38, 36);
  focusOn(V(0, 1.5, 1.5));
});
shot(wt(3, 3) - 0.04, (lt, gt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0); redraw(phoneLive, nCalls(gt));
  pose(tom, M(IDLE(gt), { x: 0, z: 1.5, face: 1, aF: [0.45, 2.75], ...ex({ mouth: 'frown', brow: 0.5, look: 0.1 }) }));
  phoneW.visible = true; phoneW.position.set(0.12, 1.5 + noise1(gt, 2) * 0.004, 2.15); phoneW.rotation.set(-0.05, -0.12, 0.06 + noise1(gt, 4) * 0.01);
  cam(V(0.2, 1.52, 2.75 - lt * 0.05), V(0.12, 1.5, 2.15), 30);
  focusOn(V(0.12, 1.5, 2.15), 0.006);
}, 'swish');
shot(wt(3, 6) - 0.04, (lt, gt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0);
  pose(tom, M(IDLE(gt), { x: 0, z: 1.5, face: 1, aF: [0.45, 2.75], hold: { F: 'phone' }, ht: noise1(gt, 3) * 0.06, ...ex({ mouth: 'open', brow: 0.8, red: 0.8, look: 0.1 }) }));
  cam(V(0.1 + noise1(lt, 1) * 0.02, HC + 0.05, 3.2), V(0, HC, 1.5), 30 - lt * 2);
  focusOn(V(0, HC, 1.5), 0.003);
}, 'boom');
// 4 — a year passes (time-lapse)
shot(st(4), (lt) => {
  showWorld('street'); aimSun(0, 0, -1);
  const u = clamp(lt / (st(5) - st(4) - 0.2)); setSeason(u);
  const day = (u * 4) % 1, light = Math.max(0, Math.sin(day * Math.PI * 2 + 0.6));
  setSky(new THREE.Color(0x0b1030).lerp(new THREE.Color(0x4a90e2), light), new THREE.Color(0x2a2a55).lerp(new THREE.Color(0xd9eefa), light));
  hemi.intensity = 0.25 + light * 0.7; sun.intensity = 0.15 + light * 3.0; scene.environmentIntensity = 0.15 + light * 0.3;
  aimSun(1, 0, -1, V(Math.cos(day * Math.PI * 2) * 1.2, 1, 0.6));
  pose(tom, M({ x: 1.4, z: -0.25, gy: 0.7, face: -1, sit: 1, aF: [0.25, 0.4], aB: [0.25, 0.4], ht: 0.1 * u, ...ex({ mouth: 'flat', eyes: u > 0.5 ? 'half' : 'open', beard: u, look: -0.2 }) }));
  camLerp(lt / 2.6, V(2.6, 1.9, 4.6), V(2.2, 1.8, 3.6), V(1.3, 1.4, -0.3), V(1.3, 1.4, -0.3), 42, 38);
  focusOn(V(1.4, 1.3, -0.25));
}, 'whoosh');
for (let k = 0; k < 10; k++) cue(st(4) + 0.15 + k * 0.24, 'tick', 0.4);
// 5a — city walk
shot(st(5), (lt) => {
  showWorld('city'); daylight(); const x = 200 - 10 + lt * 2.2; aimSun(x, 0, 2);
  pose(tom, M(WALK(lt, 1.6), { x, z: 2.0, face: 1, ...ex({ mouth: 'smile', look: 0.6 }) }));
  cam(V(x + 1.4, 1.5, 7.0), V(x + 0.5, 1.4, 2), 40);
  focusOn(V(x, 1.3, 2.0));
});
// 5b — tilt up to the billboard
shot(wt(5, 5) - 0.05, (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, 0);
  pose(tom, M(IDLE(lt), { x: 200.2, z: 1.5, face: 1, ...ex({ mouth: 'open', eyes: 'wide', look: 0, browUp: 1 }) }));
  const tilt = ease(lt / 1.0);
  cam(V(200.6, 1.0, 4.8), V(200.2, lerp(1.7, 10.5, tilt), lerp(1.5, -9, tilt)), 48);
  focusOn(tilt < 0.4 ? V(200.2, 1.6, 1.5) : V(200, 11, -9), 0.0012);
}, 'riser');
// 6 — the billboard
shot(st(6), (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, -6);
  camLerp(lt / 1.2, V(200.5, 10.2, 9), V(200.2, 11.4, 3.8), V(200, 11.6, -9), V(200, 12, -9), 52, 48, easeOut);
  focusOn(V(200, 12, -9), 0.001);
}, 'boom');
// 6b — Tom shocked
shot(wt(6, 5) - 0.05, (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, 0);
  pose(tom, M(IDLE(lt), { x: 200.2, z: 1.5, face: 1, aF: [2.6, 0.5], aB: [2.6, 0.5], ...ex({ mouth: 'open', eyes: 'wide', browUp: 1, look: 0 }) }));
  cam(V(200.2, HC + 0.05, 3.6 - lt * 0.3), V(200.2, HC - 0.05, 1.5), 34);
  focusOn(V(200.2, HC, 1.5), 0.003);
}, 'shock');
// 7a — squint
shot(st(7), (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, 0);
  pose(tom, M(IDLE(lt), { x: 200.2, z: 1.5, face: 1, aF: [0.5, 2.6], ht: 0.12, ...ex({ mouth: 'flat', eyes: 'squint', brow: 0.4, look: 0.2 }) }));
  camLerp(lt / 1.2, V(200.35, HC, 3.3), V(200.35, HC, 2.8), V(200.3, HC - 0.03, 1.5), V(200.2, HC - 0.03, 1.5), 34, 30);
  focusOn(V(200.2, HC, 1.5), 0.003);
});
// 7b/7c — snap-ins on the cover
[wt(7, 4) - 0.04, wt(7, 5) - 0.04].forEach((c, k) => shot(c, (lt) => {
  showWorld('city'); daylight(); aimSun(200, 0, -6);
  const cx = 200 - 8 + (130 + 220) / 1600 * 16, cy = 12 + 4 - (90 + 306) / 800 * 8;
  cam(V(cx + 0.3, cy - 0.3, -9 + [7, 4.4][k] - lt * 0.3), V(cx, cy, -9), [40, 34][k]);
  focusOn(V(cx, cy, -9), 0.0015);
}, 'boom'));
// 8 — same story / same dragon / same ending
[wt(8, 0) - 0.05, wt(8, 2) - 0.05, wt(8, 4) - 0.05].forEach((c, k) => shot(c, (lt, gt) => {
  showWorld('studio'); setSky(0x0e0b14, 0x16121c); hemi.intensity = 0.12; sun.intensity = 0.25; scene.environmentIntensity = 0.12; aimSun(800, 0, 0, V(0.3, 1, 0.8)); dust.visible = true; dust.position.set(800, 0, 0); dust.rotation.y = gt * 0.05;
  const tt = gt - st(8);
  bookA.position.set(-1.6, 2.4 + Math.sin(tt * 2) * 0.06, 0); bookB.position.set(1.6, 2.4 + Math.sin(tt * 2 + 1) * 0.06, 0);
  bookA.rotation.set(0, 0.22 + Math.sin(tt) * 0.06, 0.03); bookB.rotation.set(0, -0.22 - Math.sin(tt) * 0.06, -0.03);
  const P = [[V(800, 2.8, 8.2), V(800, 2.5, 0), 40, V(800, 2.4, 0)], [V(797.7, 2.7, 3.6), V(798.4, 2.2, 0), 36, V(798.4, 2.4, 0)], [V(802.3, 2.7, 3.6), V(801.6, 2.2, 0), 36, V(801.6, 2.4, 0)]][k];
  cam(P[0].clone().add(V(0, 0, -lt * 0.25)), P[1], P[2]); focusOn(P[3], k ? 0.004 : 0.002);
}, k ? 'swish' : 'whoosh'));
[0, 2, 4].forEach(k => cue(wt(8, k) + 0.15, 'ding', 0.5));
// 9 — the crossed-out name (top-down macro)
shot(st(9), (lt) => {
  showWorld('storeI'); indoor(); aimSun(600, 0, -2, V(0.3, 1, 0.5));
  const strike = clamp((lt - 0.55) / 0.5), jk = clamp((lt - 1.15) / 0.45);
  redraw(coverLive, { strike, jake: jk });
  const bx = 600, bz = -2.7, by = 1.13;
  camera.position.set(bx + 0.12, by + lerp(1.45, 1.15, ease(lt / 2)), bz + 0.42); camera.up.set(0, 0, -1); camera.fov = 40; camera.lookAt(bx, by, bz + 0.3); camera.updateProjectionMatrix(); camera.userData.look = V(bx, by, bz + 0.3);
  pen.visible = lt > 0.45 && lt < 1.7; const pu = lt < 1.1 ? strike : jk; pen.position.set(bx - 0.25 + pu * 0.6, by + 0.25, bz + 0.62 + (lt < 1.1 ? 0.02 : -0.22)); pen.rotation.set(0.5, 0, -0.5);
  focusOn(V(bx, by, bz + 0.45), 0.005);
});
cue(st(9) + 0.55, 'scribble', 0.8); cue(st(9) + 1.15, 'scribble', 0.8);
// 10a — storming to the shop
shot(st(10), (lt) => {
  showWorld('storeX'); daylight(); aimSun(400, 0, 0);
  const x = 400 - 9 + lt * 6.4;
  pose(tom, M(RUN(lt), { x: Math.min(x, 400), z: x > 400 ? -1.2 : 0.8, face: 1, ...ex({ mouth: 'frown', brow: 0.9, red: 0.8, look: 0.8 }) }));
  const op = easeOut((lt - 1.15) / 0.2); doorL.rotation.y = -op * 1.7; doorR.rotation.y = op * 1.7;
  camLerp(lt / 1.6, V(400 - 6, 1.5, 8), V(400 - 1.2, 1.9, 8.5), V(400 - 5, 1.3, 0.5), V(400, 1.9, -1), 44);
  focusOn(V(Math.min(x, 400), 1.3, 0.8), 0.001);
});
cue(st(10) + 1.15, 'bang', 0.9);
for (let k = 0; k < 6; k++) cue(st(10) + 0.12 + k * 0.18, 'step', 0.45);
// 10b — inside: Tom bursts in
shot(wt(10, 4) - 0.05, (lt) => {
  showWorld('storeI'); indoor(); aimSun(600, 0, 0); redraw(coverLive, {});
  pose(jake, M(IDLE(lt), { x: 600, z: -4.0, face: 1, aF: [0.4, 1.2], ...ex({ mouth: 'smile', look: 0.5 }) }));
  fans.forEach((f, i) => pose(f, M(IDLE(lt, i), { x: 600.9 + 0.12 * Math.sin(i * 2), z: -1.6 + i * 1.0, face: lt > 0.35 ? 1 : -1, ...ex({ mouth: lt > 0.35 ? 'open' : 'smile', eyes: lt > 0.35 ? 'wide' : 'open', look: lt > 0.35 ? 0.8 : -0.5 }) })));
  const x = clamp(lt / 0.6);
  pose(tom, M(RUN(lt), { x: 602.3, z: lerp(8, 2.2, x), face: -1, ...ex({ mouth: 'frown', brow: 0.9, red: 0.8, look: -0.6 }) }));
  cam(V(606.2, 3.0, 5.6), V(600.8, 1.4, 0.6), 46);
  focusOn(V(602.3, 1.4, lerp(8, 2.2, x)), 0.001);
}, 'boom');
// 11 — "Where is my book?!"
shot(st(11), (lt) => {
  showWorld('storeI'); indoor(); aimSun(600, 0, -2); redraw(coverLive, {});
  pose(tom, M(IDLE(lt), { x: 600, z: -1.4, face: -1, aF: [2.7, 0.4 + Math.sin(lt * 20) * 0.2], aB: [2.7, 0.4 + Math.cos(lt * 20) * 0.2], ht: Math.sin(lt * 25) * 0.05, ...ex({ mouth: 'open', brow: 1, red: 1, look: 0 }) }));
  pose(jake, M(IDLE(lt), { x: 600, z: -4.0, face: 1, ...ex({ mouth: 'smile' }) }));
  cam(V(600.15 + noise1(lt, 1) * 0.04, HC + 0.05 + noise1(lt, 2) * 0.04, 1.6), V(600, HC - 0.05, -1.4), 34, noise1(lt, 5) * 0.03);
  focusOn(V(600, HC, -1.4), 0.003);
}, 'boom');
// 11b — wide: the room recoils
shot(wt(11, 5) - 0.05, (lt) => {
  showWorld('storeI'); indoor(); aimSun(600, 0, -2);
  pose(tom, M(IDLE(lt), { x: 600, z: -1.4, face: -1, aF: [2.9, 0.3], aB: [2.9, 0.3], ht: Math.sin(lt * 25) * 0.06, ...ex({ mouth: 'open', brow: 1, red: 1 }) }));
  pose(jake, M(IDLE(lt), { x: 600, z: -4.0, face: 1, ...ex({ mouth: 'smile', eyes: 'closed' }) }));
  fans.forEach((f, i) => pose(f, M(IDLE(lt, i), { x: 601.5 + (i % 2) * 0.5, z: 0.2 + i * 1.0, face: -1, lean: 0.15, aF: [1.4, 1.2], aB: [1.4, 1.2], ...ex({ mouth: 'open', eyes: 'wide', brow: -0.6, look: -0.8, sweat: i % 2 === 0 }) })));
  cam(V(605 + noise1(lt, 3) * 0.06, 3.3, 4.2), V(600.6, 1.3, -1.6), 48);
  focusOn(V(600, 1.4, -1.4), 0.001);
}, 'crowd');
// 12a — Jake smiles
shot(st(12), (lt) => {
  showWorld('storeI'); indoor(); aimSun(600, 0, -2);
  pose(jake, M(IDLE(lt), { x: 600, z: -4.0, face: 1, ht: -0.06, aF: [0.4, 1.4], ...ex({ mouth: 'grin', eyes: 'closed', browUp: 0.6, look: 0 }) }));
  pose(tom, M(IDLE(lt), { x: 600, z: -1.4, face: -1, ...ex({ mouth: 'open', red: 0.4 }) }));
  camLerp(lt / 1.1, V(600.15, HC + 0.02, -1.9), V(600.1, HC + 0.02, -2.25), V(600, HC - 0.04, -4.0), V(600, HC - 0.04, -4.0), 34, 32);
  focusOn(V(600, HC, -4.0), 0.004);
}, 'sparkle');
// 12b — signing (macro)
shot(wt(12, 4) - 0.05, (lt) => {
  showWorld('storeI'); indoor(); aimSun(600, 0, -2, V(0.3, 1, 0.5));
  const sp = clamp(lt / 0.9); redraw(coverLive, { strike: 1, jake: 1, sticker: 1, sign: sp });
  const bx = 600, bz = -2.7, by = 1.13;
  cam(V(bx + 0.35, by + 1.25, bz + 1.05), V(bx, by, bz + 0.2), 38);
  pen.visible = true; pen.position.set(bx - 0.4 + sp * 0.8, by + 0.27, bz + 0.6 - sp * 0.06 + Math.sin(sp * 40) * 0.02); pen.rotation.set(0.5, 0, -0.5);
  pose(jake, M(IDLE(lt), { x: 600, z: -4.0, face: 1, lean: -0.08, ...ex({ mouth: 'smile', eyes: 'half' }) }));
  focusOn(V(bx, by, bz + 0.4), 0.005);
});
cue(wt(12, 4), 'scribble', 0.8);
// 13 — twenty dollars (price tag)
shot(st(13), (lt) => {
  showWorld('storeI'); indoor(); aimSun(600, 0, -2);
  const tw = lt > (wt(13, 4) - st(13));
  pose(jake, M(IDLE(lt), { x: 600, z: -4.0, face: 1, aF: [1.45, 0.1], aB: [0.7, 1.5], hold: { B: 'jbook' }, ...ex({ mouth: 'grin', brow: 0.3, eyes: 'half', look: 0.6 }) }));
  pose(tom, M(IDLE(lt), { x: 600.6, z: -1.6, face: -1, ...ex({ mouth: tw ? 'frown' : 'flat', eyes: tw ? 'squint' : 'open', red: 0.2, look: -0.6, sweat: tw }) }));
  camLerp(lt / 2.2, V(603.2, 2.1, -0.3), V(602.9, 2.05, -0.6), V(600.4, 1.5, -2.6), V(600.4, 1.5, -2.6), 42, 40);
  focusOn(tw ? V(600.9, 1.33, -2.25) : V(600.3, 1.6, -2.8), 0.0025);
});
cue(wt(13, 4) + 0.05, 'kaching', 0.9);
// 14a — Tom pays
shot(st(14), (lt) => {
  showWorld('storeI'); indoor(); aimSun(600, 0, -2);
  const give = easeOut(lt / 0.5);
  pose(tom, M(IDLE(lt), { x: 600, z: -1.6, face: -1, aF: [lerp(0.3, 1.5, give), 0.1], hold: { F: 'bill' }, ...ex({ mouth: 'flat', eyes: 'half', look: -0.5 }) }));
  pose(jake, M(IDLE(lt), { x: 600, z: -4.0, face: 1, aF: [1.4, 0.1], hold: { B: 'jbook' }, aB: [0.6, 1.5], ...ex({ mouth: 'grin', look: 0.6 }) }));
  cam(V(605.6, 2.3, -1.1), V(600, 1.6, -2.7), 40);
  focusOn(V(600, 1.5, -2.6), 0.0015);
});
// 14b — happily reading
shot(wt(14, 3) - 0.05, (lt) => {
  showWorld('street'); daylight(); aimSun(lt, 0, 3);
  const x = -3 + lt * 1.0;
  pose(tom, M(WALK(lt, 1.1, 0.5), { x, z: 3.6, face: 1, aF: [0.9, 1.9], aB: [0.9, 1.9], hold: { F: 'jbook' }, ht: 0.08, ...ex({ mouth: 'grin', eyes: 'closed', look: 0.5 }) }));
  hearts.forEach((h, i) => { const u = (lt * 0.6 + i * 0.2) % 1; h.visible = true; h.position.set(x + Math.sin(u * 8 + i) * 0.35, 2.1 + u * 0.9, 3.7); h.material.opacity = 1 - u; });
  cam(V(x + 2.2, 1.7, 7.4), V(x + 0.3, 1.5, 3.6), 40);
  focusOn(V(x, 1.5, 3.6));
}, 'pop');
// 15 — lesson learned
shot(st(15), (lt) => {
  showWorld('street'); daylight(); aimSun(0, 0, 0);
  const g = clamp((lt - 1.0) / 0.25), leave = clamp((lt - 1.35) / 1.6);
  pose(villain, M(leave ? WALK(lt, 1.6) : IDLE(lt), { x: 0.85 + leave * 4, z: 1.3, face: leave ? 1 : -1, aF: g && !leave ? [1.0, 0.6] : undefined, hold: { F: g ? 'book' : null }, ...ex({ mouth: g ? 'grin' : 'frown', brow: 0.7, eyes: 'half', look: leave ? 0.8 : 0.6 }) }));
  const wink = lt > 2.0;
  pose(tom, M(IDLE(lt), { x: -0.7, z: 1.3, face: wink ? -1 : 1, aF: wink ? [0.9, 2.2] : [g ? 0.2 : 1.35, 0.15], hold: { F: g || wink ? null : 'book' }, ...ex({ mouth: wink ? 'smirk' : 'smile', brow: wink ? 0.3 : 0, eyes: wink ? 'wink' : 'open', look: wink ? -0.1 : 0.6 }) }));
  if (!wink) { camLerp(lt / 2, V(0.1, 1.5, 6.2), V(0.05, 1.5, 5.2), V(0, 1.3, 1.3), V(0, 1.32, 1.3), 42, 40); focusOn(V(0, 1.3, 1.3)); }
  else { cam(V(-0.6, HC + 0.05, 3.7 - ease((lt - 2) / 2) * 0.5), V(-0.7, HC - 0.05, 1.3), 32); focusOn(V(-0.7, HC, 1.3), 0.003); }
});
cue(st(15) + 2.0, 'ding', 0.7);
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
