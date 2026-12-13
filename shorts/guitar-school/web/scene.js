// "He went to music school to be the best guitarist ever..." — same look as lent-book v2: 2D cut-out cartoon characters in lit, detailed 3D sets,
// depth of field, warm practical lights, small sentence-case captions. 1080x1920 @30fps.
// Every frame is a pure function of its frame number (seeded randomness only).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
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
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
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
// Ink pass: cartoon outlines on every solid 3D object (Sobel on view normals + linear depth).
// Solid meshes are tagged with layer 1; cut-out characters / sprites / FX keep their own drawn ink.
const INK_LAYER = 1;
class InkPass extends Pass {
  constructor() {
    super();
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
    this.rt.depthTexture = new THREE.DepthTexture(W, H); this.rt.depthTexture.type = THREE.FloatType;
    // writes view-normal.xy, an object-id hash and alpha-tested cut-outs (so characters occlude lines behind them)
    this.idm = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
      uniforms: { map: { value: null }, useMap: { value: 0 }, oid: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform float useMap, oid; varying vec3 vN; varying vec2 vUv; void main(){ if (useMap > 0.5 && texture2D(map, vUv).a < 0.5) discard; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n.xy*0.5+0.5, oid, 1.0); }' });
    this.strength = 1;
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tN: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, near: { value: 0.05 }, far: { value: 900 }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, strength: { value: 1 }, dbg: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse, tN, tD; uniform float near, far, strength, dbg; uniform vec2 px; varying vec2 vUv;
        float lin(vec2 uv){ float z = texture2D(tD, uv).x; return (2.0*near*far)/(far+near-(z*2.0-1.0)*(far-near)); }
        void main(){
          vec4 col = texture2D(tDiffuse, vUv);
          vec4 c0 = texture2D(tN, vUv); float d0 = lin(vUv); float e = 0.0; float dmin = d0;
          for (int i = 0; i < 8; i++) {
            float a = float(i) * 0.7853982; vec2 o = vec2(cos(a), sin(a)) * 2.8 * px;
            vec4 c = texture2D(tN, vUv + o); float d = lin(vUv + o); dmin = min(dmin, d);
            e = max(e, step(0.004, abs(c.b - c0.b)));
            e = max(e, smoothstep(0.012, 0.03, abs(d - d0) / max(d0, 0.1)));
            e = max(e, smoothstep(0.25, 0.45, length(c.xy - c0.xy)));
          }
          e *= (1.0 - smoothstep(22.0, 60.0, dmin)) * strength;
          col.rgb = mix(col.rgb, vec3(0.07, 0.055, 0.05), e * 0.92);
          gl_FragColor = dbg > 1.5 ? vec4(texture2D(tN, vUv).rgb, 1.0) : dbg > 0.5 ? vec4(vec3(1.0 - e), 1.0) : col;
        }`
    }));
  }
  render(renderer, writeBuffer, readBuffer) {
    const bg = scene.background, ov = scene.overrideMaterial, cl = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    camera.layers.set(INK_LAYER); scene.overrideMaterial = this.idm; scene.background = null;
    renderer.setRenderTarget(this.rt); renderer.setClearColor(0x808000, 1); renderer.clear(); renderer.render(scene, camera);
    camera.layers.set(0); scene.overrideMaterial = ov; scene.background = bg; renderer.setClearColor(cl, ca);
    const u = this.q.material.uniforms; u.tDiffuse.value = readBuffer.texture; u.near.value = camera.near; u.far.value = camera.far; u.strength.value = this.strength; u.dbg.value = window.INKDBG || 0;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q.render(renderer);
  }
}
const ink = new InkPass(); composer.addPass(ink);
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
function inkLine(g, path, lw) { g.save(); g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = lw; path(); g.stroke(); g.globalAlpha = 0.45; g.lineWidth = lw * 0.32; g.translate(lw * 0.22, -lw * 0.12); path(); g.stroke(); g.restore(); }
function grime(g, x0, y0, w, h, seed, n = 26, col = 'rgba(120,85,50,0.16)') { const r = rng(seed); g.fillStyle = col; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(x0 + r() * w, y0 + r() * h, 3 + r() * 10, 2 + r() * 6, r() * 3, 0, 7); g.fill(); } }
const headCache = new Map();
function drawHead(g, w, h, o) {
  const cx = w / 2, top = 190, bot = 590, hw = 150;
  const look = o.look ?? 0, fx = cx + look * 34;
  const shape = () => { g.beginPath(); g.moveTo(cx - hw + 34, bot - 40); g.bezierCurveTo(cx - hw - 4, bot - 150, cx - hw - 26, top + 90, cx - hw + 30, top + 18); g.bezierCurveTo(cx - 60, top - 22, cx + 60, top - 22, cx + hw - 30, top + 18); g.bezierCurveTo(cx + hw + 26, top + 90, cx + hw + 4, bot - 150, cx + hw - 34, bot - 40); g.bezierCurveTo(cx + hw - 70, bot + 22, cx - hw + 70, bot + 22, cx - hw + 34, bot - 40); g.closePath(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  if ((o.beard ?? 0) > 0.02) { const L = o.beard * 170; g.fillStyle = '#5b4632'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 120, bot - 90); g.quadraticCurveTo(cx - 90, bot + L, cx, bot + L + 20); g.quadraticCurveTo(cx + 90, bot + L, cx + 120, bot - 90); g.closePath(); g.fill(); g.stroke(); }
  shape(); g.fillStyle = SKIN; g.fill();
  g.save(); shape(); g.clip();
  g.fillStyle = 'rgba(170,120,70,0.30)'; g.beginPath(); g.moveTo(cx + hw * 0.62, top - 30); g.bezierCurveTo(cx + hw * 0.95, top + 150, cx + hw * 0.92, bot - 140, cx + hw * 0.45, bot + 40); g.lineTo(w, bot + 60); g.lineTo(w, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(cx - hw * 0.45, top + 70, 34, 16, -0.5, 0, 7); g.fill();
  g.fillStyle = 'rgba(180,130,80,0.22)'; g.beginPath(); g.ellipse(cx - 92, 440, 30, 16, 0, 0, 7); g.ellipse(cx + 92, 440, 30, 16, 0, 0, 7); g.fill();
  if (o.red) { g.fillStyle = `rgba(225,55,35,${o.red * 0.5})`; g.fillRect(0, 0, w, h); }
  g.fillStyle = 'rgba(160,120,70,0.10)'; const r = rng(5); for (let i = 0; i < 40; i++) g.fillRect(cx - hw + r() * hw * 2, top + r() * 400, 4, 4);
  if ((o.beard ?? 0) > 0.02) { g.fillStyle = 'rgba(91,70,50,0.55)'; g.beginPath(); g.ellipse(cx, bot - 40, 140, 30 + o.beard * 70, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
  inkLine(g, shape, 13);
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
  if (o.shades) { g.fillStyle = '#111'; g.strokeStyle = INK; g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(fx + s * ex - 56, ey - 36, 112, 76, 22); g.fill(); g.stroke(); } g.beginPath(); g.moveTo(fx - ex + 56, ey - 14); g.lineTo(fx + ex - 56, ey - 14); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.55)'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(fx + s * ex - 40, ey - 24); g.lineTo(fx + s * ex - 18, ey - 24); g.lineTo(fx + s * ex - 40, ey + 6); g.fill(); } }
  if (o.muffs) { g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = '#d23a4a'; g.beginPath(); g.moveTo(cx - hw - 6, 360); g.bezierCurveTo(cx - hw - 20, 70, cx + hw + 20, 70, cx + hw + 6, 360); g.lineTo(cx + hw - 14, 360); g.bezierCurveTo(cx + hw - 4, 100, cx - hw + 4, 100, cx - hw + 14, 360); g.closePath(); g.fill(); g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = '#f4ead8'; g.beginPath(); for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI * 2, r = (k % 2 ? 62 : 72); g.lineTo(cx + s * (hw + 4) + Math.cos(a) * r * 0.75, 390 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#d23a4a'; g.beginPath(); g.ellipse(cx + s * (hw + 4), 390, 30, 42, 0, 0, 7); g.fill(); g.stroke(); } }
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
    const path = () => { g.beginPath(); g.moveTo(110, 22); g.quadraticCurveTo(160, 10, 210, 22); g.quadraticCurveTo(244, 34, 248, 110); g.quadraticCurveTo(254, 250, 250, 378); g.quadraticCurveTo(160, 394, 70, 378); g.quadraticCurveTo(66, 250, 72, 110); g.quadraticCurveTo(76, 34, 110, 22); g.closePath(); };
    path(); g.fillStyle = c.shirt; g.fill(); g.save(); path(); g.clip();
    g.fillStyle = c.pants; g.fillRect(0, 300, w, 100); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 296, w, 10);
    if (c.style === 'hoodie') { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 6; g.beginPath(); g.roundRect(108, 200, 104, 70, 14); g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = 5; g.beginPath(); g.moveTo(142, 34); g.lineTo(138, 110); g.moveTo(178, 34); g.lineTo(182, 110); g.stroke(); }
    if (c.style === 'jacket') { g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 6; g.beginPath(); g.moveTo(160, 30); g.lineTo(160, 300); g.stroke(); g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(120, 28); g.lineTo(160, 110); g.lineTo(200, 28); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(60, 220, 60, 8); g.fillRect(200, 220, 60, 8); }
    if (c.style === 'suit') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(125, 28); g.lineTo(160, 160); g.lineTo(195, 28); g.fill(); g.fillStyle = c.tie || '#c0392b'; g.beginPath(); g.moveTo(160, 40); g.lineTo(148, 60); g.lineTo(160, 150); g.lineTo(172, 60); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(110, 30); g.lineTo(160, 200); g.lineTo(210, 30); g.stroke(); }
    if (c.style === 'vest') { g.fillStyle = c.vest; g.fillRect(0, 0, w, 300); g.fillStyle = c.shirt; g.beginPath(); g.moveTo(108, 20); g.lineTo(160, 190); g.lineTo(212, 20); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(108, 24); g.lineTo(160, 190); g.lineTo(212, 24); g.moveTo(160, 190); g.lineTo(160, 300); g.stroke(); g.fillStyle = '#e8d8a0'; for (const y of [220, 255]) { g.beginPath(); g.arc(150, y, 8, 0, 7); g.fill(); } g.fillStyle = c.tie || '#c0392b'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(160, 52); g.lineTo(118, 30); g.lineTo(118, 76); g.closePath(); g.moveTo(160, 52); g.lineTo(202, 30); g.lineTo(202, 76); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(160, 52, 11, 0, 7); g.fill(); g.stroke(); }
    if (c.style === 'coat') { g.fillStyle = c.shirt; g.fillRect(0, 290, w, 110); g.fillStyle = c.inner || '#8fb8e0'; g.beginPath(); g.moveTo(118, 22); g.lineTo(160, 170); g.lineTo(202, 22); g.fill(); g.fillStyle = '#5a3a6a'; g.beginPath(); g.moveTo(160, 36); g.lineTo(150, 56); g.lineTo(160, 150); g.lineTo(170, 56); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 6; g.beginPath(); g.moveTo(104, 26); g.lineTo(160, 190); g.lineTo(216, 26); g.moveTo(160, 190); g.lineTo(160, 400); g.stroke(); g.strokeRect(190, 140, 60, 50); g.lineWidth = 7; for (const [x, col] of [[204, '#c0392b'], [220, '#1446d8'], [236, '#222']]) { g.strokeStyle = col; g.beginPath(); g.moveTo(x, 118); g.lineTo(x, 150); g.stroke(); } }
    if (c.style === 'tee') { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.beginPath(); g.arc(160, 20, 46, 0.2, Math.PI - 0.2); g.stroke(); }
    grime(g, 70, 20, 180, 360, c.shirt.length * 7 + 3, 22, 'rgba(60,40,20,0.13)');
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(206, 0); g.quadraticCurveTo(236, 180, 214, 400); g.lineTo(w, 400); g.lineTo(w, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(160, 14, 70, 22, 0, 0, 7); g.fill();
    g.restore(); inkLine(g, path, 11);
    g.save(); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(72, 300); g.quadraticCurveTo(160, 312, 250, 300); g.stroke(); g.restore();
  });
}
const sleeveTex = (c, hand) => partTex(96, 260, (g, w, h) => {
  const len = hand ? 190 : 250;
  const arm = () => { g.beginPath(); g.roundRect(30, 6, 36, len - 6, 18); };
  g.fillStyle = c.sleeve || c.shirt; arm(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(52, 6, 14, len - 6); inkLine(g, arm, 8);
  if (hand) { const hp = () => { g.beginPath(); g.ellipse(48, 214, 24, 28, 0, 0, 7); }; g.fillStyle = '#f4f1ea'; hp(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(56, 220, 14, 22, 0, 0, 7); g.fill(); inkLine(g, hp, 8); g.save(); g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(26, 200); g.quadraticCurveTo(16, 214, 28, 226); g.stroke(); g.restore(); }
});
const LEG_W = 380, LEG_PW = 0.27 * LEG_W / 140, SIT_K = 0.44;
const legCache = new Map();
function legTex(c, sh, sit) {
  sh = sh || { k: 'sneaker', col: c.shoe, s: 1 };
  const key = c.pants + '|' + JSON.stringify(sh) + '|' + !!sit; if (legCache.has(key)) return legCache.get(key);
  const t = partTex(LEG_W, 420, (g, w, h) => {
    const cx = LEG_W / 2, s = sh.s ?? 1, k = sh.k || 'sneaker', col = sh.col || c.shoe;
    const lp = () => { g.beginPath(); g.roundRect(cx - 25, 4, 50, 340, 20); };
    g.fillStyle = c.pants; lp(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(cx + 6, 4, 19, 336);
    inkLine(g, lp, 9);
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
  const armF = limb(torso, 0.15, 0.6, 0.03, up, fo, 0.3, 0.36, 0.13), armB = limb(torso, -0.15, 0.6, -0.03, up, fo, 0.3, 0.36, 0.13);
  const legF = limb(hips, 0.075, 0.05, 0.005, legTex(c, c.feet?.[0]), null, 0.84, 0, LEG_PW), legB = limb(hips, -0.075, 0.05, -0.005, legTex(c, c.feet?.[1]), null, 0.84, 0, LEG_PW);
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
  const e = { hat: ch.c.hat, hatColor: ch.c.hatColor, stache: !!ch.c.stache, hair: ch.c.hair, glasses: ch.c.glasses, goggles: ch.c.goggles, muffs: ch.c.muffs, shades: ch.c.shades, look: 0.5, ...(p.ex || {}) };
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

// ---------- guitar ----------
const GUITAR_G = (() => {
  const body = new THREE.Shape(); body.absarc(0, 0, 0.17, Math.PI * 0.32, Math.PI * 1.68, false); body.absarc(0.2, 0, 0.13, Math.PI * 1.3, Math.PI * 0.7, false); body.closePath();
  const ex = (sh, d, b) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 24 }); g.translate(0, 0, -d / 2); return g; };
  const guard = new THREE.Shape(); guard.moveTo(-0.02, -0.1); guard.quadraticCurveTo(0.16, -0.12, 0.2, -0.04); guard.lineTo(0.22, 0.05); guard.quadraticCurveTo(0.1, 0.02, 0.02, 0.06); guard.closePath();
  return { body: ex(body, 0.04, 0.012), guard: new THREE.ShapeGeometry(guard) };
})();
function makeGuitar(col = 0xd8352a) {
  const g = new THREE.Group();
  const b = mesh(GUITAR_G.body, std(col, { rough: 0.25, metal: 0.15 })); g.add(b);
  const gd = mesh(GUITAR_G.guard, std(0x1c1a1a, { rough: 0.35 }), { cast: false }); gd.position.z = 0.033; g.add(gd);
  const neck = box(0.6, 0.05, 0.03, std(0x7a4a2a, { rough: 0.5 })); neck.position.set(0.55, 0, 0.012); g.add(neck);
  const fb = box(0.6, 0.046, 0.006, std(0x2a1a10, { rough: 0.6 })); fb.position.set(0.55, 0, 0.03); g.add(fb);
  for (let i = 1; i < 10; i++) { const f = box(0.004, 0.046, 0.008, std(0xd8d8d8, { metal: 1, rough: 0.3 }), { cast: false }); f.position.set(0.27 + i * 0.055, 0, 0.031); g.add(f); }
  const head = rbox(0.15, 0.085, 0.03, 0.012, std(0x1c1a1a, { rough: 0.3 })); head.position.set(0.91, 0.01, 0.012); g.add(head);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const p = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8), std(0xd8d8d8, { metal: 1, rough: 0.3 })); p.position.set(0.87 + i * 0.035, 0.01 + s * 0.055, 0.012); g.add(p); }
  for (const x of [0.06, 0.14]) { const pu = box(0.035, 0.09, 0.012, std(0xf4ead8, { rough: 0.5 }), { cast: false }); pu.position.set(x, 0, 0.04); g.add(pu); }
  const br = box(0.03, 0.1, 0.014, std(0xd8d8d8, { metal: 1, rough: 0.3 }), { cast: false }); br.position.set(-0.04, 0, 0.04); g.add(br);
  const strings = new THREE.Group(); g.add(strings);
  for (let i = 0; i < 6; i++) { const s = box(0.9, 0.0025, 0.0025, std(0xf4f4f4, { metal: 1, rough: 0.2 }), { cast: false }); s.position.set(0.41, -0.02 + i * 0.008, 0.045); strings.add(s); }
  const knob = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 12), std(0x1c1a1a)); knob.rotation.x = Math.PI / 2; knob.position.set(-0.08, -0.09, 0.04); g.add(knob);
  g.userData.strings = strings; return g;
}

// ---------- cast ----------
const TOM = { hat: 'cap', hatColor: '#2f6fd0', shirt: '#3e8edb', pants: '#c9b48a', shoe: '#7a4a2a', style: 'hoodie' };
const TEACH = { hat: 'bald', hair: '#d8d8d8', glasses: true, stache: true, shirt: '#f4f1ea', vest: '#6b7a4a', tie: '#7a2a3a', pants: '#5a4a3a', shoe: '#3a2416', style: 'vest', sleeve: '#6b7a4a' };
const PROD = { hat: 'none', hair: '#1a1a1a', shades: true, shirt: '#5b2a86', sleeve: '#5b2a86', tie: '#f0c020', pants: '#2a1a3a', shoe: '#111', style: 'suit' };
const tom = makeToon(TOM), teach = makeToon(TEACH), prod = makeToon(PROD);
const chars = [tom, teach, prod]; chars.forEach(c => scene.add(c.root));
const fans = []; { const cols = ['#2ec4b6', '#ff9f1c', '#9b5de5', '#f15bb5', '#00a6e0', '#6a994e', '#e0a400', '#e63946', '#457b9d']; const hats = ['beanie', 'cap', 'none', 'beanie', 'cap', 'none', 'cap', 'beanie', 'none'];
  cols.forEach((col, i) => { const f = makeToon({ hat: hats[i], hatColor: col, hair: ['#3a2a1e', '#b5651d', '#1a1a1a'][i % 3], shirt: col, pants: ['#3b4a66', '#5a4a3a', '#2a2a2a'][i % 3], shoe: '#333', style: i % 2 ? 'tee' : 'hoodie' }); fans.push(f); chars.push(f); scene.add(f.root); }); }
const guitar = makeGuitar(0xd8352a); tom.torso.add(guitar);
const GUITAR_OK = 0.55, GUITAR_UPSIDE = 0.55 + Math.PI;
function strum(ch, p, lt, { up = false, flip = null, speed = 9, amp = 0.25 } = {}) {
  // front arm strums the body, back arm frets the neck (sticks out past the torso)
  const r = flip ?? (up ? GUITAR_UPSIDE : GUITAR_OK), u = (r - GUITAR_OK) / Math.PI;
  guitar.visible = true; guitar.position.set(lerp(0.02, -0.04, u), lerp(0.24, 0.3, u), 0.02); guitar.rotation.set(0, 0, r);
  const s = Math.sin(lt * speed) * amp;
  return M(p, { aF: [-0.9 + s * 0.5, 1.1 - s * 0.3], aB: up ? [0.4, 0.05] : [-1.4, 0.05] });
}

// ---------- light shafts & dust (the example's warm god-rays) ----------
const shaftTex = canvasTex(128, 512, (g, w, h) => { const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gx; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const gy = g.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(0,0,0,0.9)'); gy.addColorStop(0.7, 'rgba(0,0,0,0.35)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gy; g.fillRect(0, 0, w, h); });
function shaft(parent, from, to, width, color = 0xffe2a8, op = 0.16) {
  const len = from.distanceTo(to), grp = new THREE.Group();
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(width, len), new THREE.MeshBasicMaterial({ map: shaftTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.geometry.translate(0, -len / 2, 0); m.rotation.y = k * Math.PI / 3; m.userData.noInk = true; grp.add(m); }
  grp.position.copy(from); grp.quaternion.setFromUnitVectors(V(0, -1, 0), to.clone().sub(from).normalize()); parent.add(grp); return grp;
}
const dustTex = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Array(260 * 3).fill(0), 3)), new THREE.PointsMaterial({ size: 0.035, map: dustTex, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); dust.frustumCulled = false; scene.add(dust);
function dustAt(t, cx, cy, cz, sx, sy, sz) { const r = rng(41), a = dust.geometry.attributes.position; for (let i = 0; i < 260; i++) { const x = cx + (r() - 0.5) * sx, y = cy + (r() - 0.5) * sy, z = cz + (r() - 0.5) * sz, ph = r() * 6.28; a.setXYZ(i, x + Math.sin(t * 0.3 + ph) * 0.25, y + Math.sin(t * 0.21 + ph * 2) * 0.2, z + Math.cos(t * 0.25 + ph) * 0.2); } a.needsUpdate = true; dust.visible = true; }

// ---------- worlds ----------
const worlds = {};
function world(name, x) { const g = new THREE.Group(); g.position.x = x; scene.add(g); worlds[name] = g; return g; }
const foliageMat = std(0x4f9a45, { rough: 0.9, unique: true });
function tree(g, x, z, s = 1) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
  const tr = mesh(new THREE.CylinderGeometry(0.16, 0.26, 2.2, 10), std(0x7a5232, { rough: 1 })); tr.position.y = 1.1; t.add(tr);
  const r = rng(Math.floor(Math.abs(x * 13 + z * 7) + 99));
  for (let i = 0; i < 6; i++) { const f = mesh(new THREE.SphereGeometry(0.75 + r() * 0.4, 14, 10), foliageMat); f.position.set((r() - 0.5) * 1.4, 2.6 + r() * 1.2, (r() - 0.5) * 1.4); t.add(f); }
  g.add(t); return t;
}
function lamp(g, x, z, h = 4.2) { const p = mesh(new THREE.CylinderGeometry(0.07, 0.1, h, 10), std(0x2a2d33, { rough: 0.4, metal: 0.6 })); p.position.set(x, h / 2, z); g.add(p); const hd = rbox(0.5, 0.3, 0.5, 0.06, std(0x2a2d33, { rough: 0.4, metal: 0.6 })); hd.position.set(x, h + 0.1, z); g.add(hd); const b = mesh(new THREE.SphereGeometry(0.14, 12, 8), std(0xffe2a0, { emissive: 0xffd27a, ei: 2.5 }), { cast: false }); b.position.set(x, h - 0.08, z); g.add(b); }
function pendant(g, x, y, z, col = 0x2f5d50, light = 0xffc27a, power = 9) {
  const cord = box(0.03, 1.6, 0.03, std(0x111111)); cord.position.set(x, y + 0.9, z); g.add(cord);
  const sh = mesh(new THREE.ConeGeometry(0.42, 0.38, 20, 1, true), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide })); sh.position.set(x, y, z); g.add(sh);
  const bulb = mesh(new THREE.SphereGeometry(0.13, 12, 8), std(0xfff0c0, { emissive: 0xffd590, ei: 4 }), { cast: false }); bulb.position.set(x, y - 0.17, z); g.add(bulb);
  const pl = new THREE.PointLight(light, power, 9, 1.6); pl.position.set(x, y - 0.35, z); g.add(pl); return pl;
}
const posterTex = (title, sub, bg, fg, seed) => canvasTex(400, 560, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`; g.beginPath(); g.moveTo(w / 2, h * 0.55); const a = i / 14 * Math.PI * 2; g.lineTo(w / 2 + Math.cos(a) * 600, h * 0.55 + Math.sin(a) * 600); g.lineTo(w / 2 + Math.cos(a + 0.2) * 600, h * 0.55 + Math.sin(a + 0.2) * 600); g.fill(); }
  g.fillStyle = INK; g.beginPath(); g.arc(w / 2, h * 0.45, 46, 0, 7); g.fill(); g.fillRect(w / 2 - 50, h * 0.5, 100, 140); g.save(); g.translate(w / 2, h * 0.6); g.rotate(-0.6); g.fillRect(-120, -14, 240, 28); g.beginPath(); g.ellipse(-80, 0, 50, 40, 0, 0, 7); g.fill(); g.restore();
  g.fillStyle = fg; g.textAlign = 'center'; fitText(g, title, w / 2, 90, w - 40, 76); g.font = '800 30px MX'; g.fillText(sub, w / 2, h - 40); speckle(g, w, h, 400, ['#000', '#fff'], 2, seed); });

// SCHOOL exterior (x = 200)
const EX = 200;
const schoolX = world('schoolX', EX);
const winPanes = [], shardSrc = [];
const doorXL = new THREE.Group(), doorXR = new THREE.Group();
{ const gr = mesh(new THREE.PlaneGeometry(400, 400), std(0xffffff, { map: T.grass, rough: 1 }), { cast: false }); gr.rotation.x = -Math.PI / 2; schoolX.add(gr);
  const path = box(3, 0.04, 14, std(0xffffff, { map: T.walk, rough: 0.9 }), { cast: false }); path.position.set(0, 0.02, 3); schoolX.add(path);
  const road = box(400, 0.04, 6, std(0xffffff, { map: T.asphalt, rough: 0.95 }), { cast: false }); road.position.set(0, 0.03, 12); schoolX.add(road);
  const b = box(22, 11, 8, std(0xffffff, { map: T.brick, rough: 1 })); b.position.set(0, 5.5, -5); schoolX.add(b);
  const roof = box(23, 0.6, 9, std(0x3a3f4a, { rough: 0.7 })); roof.position.set(0, 11.2, -5); schoolX.add(roof);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.8), new THREE.MeshStandardMaterial({ map: signTex('ROCK ACADEMY', '#1c1a1a', '#ffd54a'), roughness: 0.6 })); sign.position.set(0, 8.9, -0.97); schoolX.add(sign);
  const glass = new THREE.MeshStandardMaterial({ color: 0xa8cce6, roughness: 0.05, metalness: 0.5 });
  for (const row of [0, 1]) for (let i = 0; i < 6; i++) { const x = -8.5 + i * 3.4; if (row === 0 && Math.abs(x) < 2) continue; const y = 2.6 + row * 3.4; const fr = rbox(1.9, 2.2, 0.15, 0.03, std(0xf4f1ea)); fr.position.set(x, y, -1.0); schoolX.add(fr); const dk = box(1.62, 1.92, 0.02, std(0x14161c, { rough: 1 })); dk.position.set(x, y, -0.885); schoolX.add(dk); const p = box(1.6, 1.9, 0.08, glass); p.position.set(x, y, -0.9); schoolX.add(p); winPanes.push(p); shardSrc.push(V(EX + x, y, -0.9)); }
  // doorway: painted lit hallway behind the doors (the building box is solid) + frame
  const hallTex = canvasTex(440, 560, (g, w, h) => {
    const vx = w / 2, vy = h * 0.46, bw = 150, bh = 200; const bx = vx - bw / 2, by = vy - bh / 2;
    g.fillStyle = '#e9d6ad'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8c094'; g.beginPath(); g.moveTo(0, 0); g.lineTo(bx, by); g.lineTo(bx, by + bh); g.lineTo(0, h); g.fill();
    g.fillStyle = '#cfb688'; g.beginPath(); g.moveTo(w, 0); g.lineTo(bx + bw, by); g.lineTo(bx + bw, by + bh); g.lineTo(w, h); g.fill();
    g.fillStyle = '#f4ead0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(bx + bw, by); g.lineTo(bx, by); g.fill();
    g.fillStyle = '#9a6a3e'; g.beginPath(); g.moveTo(0, h); g.lineTo(bx, by + bh); g.lineTo(bx + bw, by + bh); g.lineTo(w, h); g.fill();
    g.strokeStyle = 'rgba(70,40,20,0.35)'; g.lineWidth = 2; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(vx + k * 18, by + bh); g.lineTo(vx + k * 80, h); g.stroke(); }
    const lockers = (side) => { for (let i = 0; i < 5; i++) { const u0 = i / 5, u1 = (i + 0.85) / 5; const xA = side < 0 ? lerp(8, bx, u0) : lerp(w - 8, bx + bw, u0), xB = side < 0 ? lerp(8, bx, u1) : lerp(w - 8, bx + bw, u1); const tA = lerp(80, by + 30, u0), tB = lerp(80, by + 30, u1), bA = lerp(h - 70, by + bh - 10, u0), bB = lerp(h - 70, by + bh - 10, u1); g.fillStyle = i % 2 ? '#3f7fb8' : '#3a74a8'; g.beginPath(); g.moveTo(xA, tA); g.lineTo(xB, tB); g.lineTo(xB, bB); g.lineTo(xA, bA); g.closePath(); g.fill(); g.strokeStyle = '#1c1a1a'; g.lineWidth = 3; g.stroke(); } };
    lockers(-1); lockers(1);
    g.fillStyle = '#fff6dc'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#ffe9b0'; g.fillRect(bx + 40, by + 30, 70, 120); g.strokeStyle = '#1c1a1a'; g.lineWidth = 3; g.strokeRect(bx + 40, by + 30, 70, 120); g.strokeRect(bx, by, bw, bh);
    g.fillStyle = '#c0392b'; g.fillRect(bx + 8, by + 40, 26, 36); g.fillStyle = '#ffd54a'; g.fillRect(bx + 116, by + 50, 26, 34);
    for (const k of [0.3, 0.62]) { const y = lerp(0, by, k); g.fillStyle = 'rgba(255,250,220,0.95)'; g.beginPath(); g.ellipse(vx, y + 8, lerp(110, 50, k), 8, 0, 0, 7); g.fill(); }
    const gl = g.createRadialGradient(vx, vy, 20, vx, vy, 330); gl.addColorStop(0, 'rgba(255,235,180,0.45)'); gl.addColorStop(1, 'rgba(255,235,180,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(40,25,10,0.35)'); sh.addColorStop(0.25, 'rgba(40,25,10,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  });
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.8), new THREE.MeshBasicMaterial({ map: hallTex, toneMapped: false, color: 0xe8e0d0 })); hall.position.set(0, 1.4 + 0.3, -0.985); schoolX.add(hall);
  const frm = std(0xf4f1ea); for (const x of [-1.2, 1.2]) { const j = box(0.2, 3.1, 0.2, frm); j.position.set(x, 1.55 + 0.3, -0.98); schoolX.add(j); } { const l = box(2.6, 0.24, 0.22, frm); l.position.set(0, 3.2 + 0.3, -0.98); schoolX.add(l); }
  for (const [d, s] of [[doorXL, 1], [doorXR, -1]]) { d.position.set(-1.1 * s, 0, -0.95); const p = rbox(1.1, 2.8, 0.12, 0.03, std(0x7a1f2a, { rough: 0.5 })); p.position.set(0.55 * s, 1.7, 0); d.add(p); schoolX.add(d); }
  const steps = box(4, 0.3, 1.2, std(0xb4ada0)); steps.position.set(0, 0.15, -0.4); schoolX.add(steps);
  const big = makeGuitar(0xffd54a); big.scale.setScalar(5); big.position.set(-7.5, 12.3, -4); big.rotation.z = 0.5; schoolX.add(big);
  for (let i = -5; i <= 5; i++) if (Math.abs(i) > 1) tree(schoolX, i * 4.5, 4 + (i % 2) * 1.5, 0.8);
  lamp(schoolX, -2.2, 2); lamp(schoolX, 2.2, 2);
}
const shards = []; { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.22, 0.05); sh.lineTo(0.06, 0.26); sh.closePath(); const geo = new THREE.ShapeGeometry(sh); const m = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0.6, side: THREE.DoubleSide, emissive: 0x6080a0, emissiveIntensity: 0.3 });
  for (let i = 0; i < 160; i++) { const s = new THREE.Mesh(geo, m); s.visible = false; scene.add(s); shards.push(s); } }
function shatter(srcs, lt, seed = 4, scale = 1) { const r = rng(seed); shards.forEach((s, i) => { const o = srcs[i % srcs.length]; const v = V((r() - 0.5) * 6, 1 + r() * 4, 3 + r() * 6).multiplyScalar(scale); const t = Math.max(0, lt); s.visible = true; s.position.set(o.x + (r() - 0.5) * 1.4 * scale + v.x * t, o.y + (r() - 0.5) * 1.6 * scale + v.y * t - 4.9 * t * t, o.z + v.z * t); s.rotation.set(r() * 6 + t * 9, r() * 6 + t * 7, r() * 6); s.scale.setScalar(scale * (0.6 + r() * 0.8)); }); }

// CLASSROOM (x = 400)
const CX = 400;
const classR = world('classR', CX);
const calLive = canvasTex(512, 600, (g, w, h, top = 'MONTH', num = '1', col = '#d0402f') => { g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ['#000'], 2, 51); g.fillStyle = col; g.fillRect(0, 0, w, 150); g.fillStyle = '#fff'; g.textAlign = 'center'; fitText(g, top, w / 2, 108, w - 40, 92); g.fillStyle = '#2a2a2a'; fitText(g, num, w / 2, 450, w - 60, 300); for (let i = 0; i < 8; i++) { g.fillStyle = '#666'; g.beginPath(); g.arc(60 + i * 56, 20, 9, 0, 7); g.fill(); } });
const classWins = [], classShardSrc = [];
const classDoor = new THREE.Group();
let calMesh, catMesh;
{ const fl = mesh(new THREE.PlaneGeometry(60, 60), std(0xffffff, { map: T.planks, rough: 0.55 }), { cast: false }); fl.rotation.x = -Math.PI / 2; classR.add(fl);
  const foam = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const gr = g.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64); const a = (x + y) % 2; gr.addColorStop(0, a ? '#55606e' : '#46505e'); gr.addColorStop(1, a ? '#3c4552' : '#525c6a'); g.fillStyle = gr; g.fillRect(x * 64, y * 64, 64, 64); g.strokeStyle = '#2a303a'; g.lineWidth = 3; g.strokeRect(x * 64, y * 64, 64, 64); } }, [10, 3]);
  const wall = std(0xffffff, { map: T.plaster, rough: 0.95 });
  const back = box(30, 8, 0.4, std(0xffffff, { map: foam, rough: 1 })); back.position.set(0, 4, -6); classR.add(back);
  const side = box(0.4, 8, 30, wall); side.position.set(-7, 4, 3); classR.add(side);
  const right = box(0.4, 8, 30, wall); right.position.set(7.5, 4, 3); classR.add(right);
  const ceil = box(30, 0.3, 30, std(0x2a2232)); ceil.position.set(0, 7.6, 3); classR.add(ceil);
  // windows in the back wall (they explode)
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0ff, roughness: 0.05, metalness: 0.3, emissive: 0x9fd0ff, emissiveIntensity: 0.55 });
  for (const x of [-4.2, 4.2]) { const fr = rbox(2.4, 2.4, 0.2, 0.04, std(0xf4f1ea)); fr.position.set(x, 3.4, -5.75); classR.add(fr); const p = box(2.1, 2.1, 0.06, glass); p.position.set(x, 3.4, -5.6); classR.add(p); classWins.push(p); classShardSrc.push(V(CX + x, 3.4, -5.6)); const bar = box(0.06, 2.1, 0.08, std(0xf4f1ea)); bar.position.set(x, 3.4, -5.55); classR.add(bar); }
  // chalkboard
  const cb = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.9), new THREE.MeshStandardMaterial({ map: canvasTex(840, 380, (g, w, h) => { g.fillStyle = '#2b3a33'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1600, ['#fff'], 2, 61); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(40, 120 + i * 22); g.lineTo(w - 40, 120 + i * 22); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.85)'; const r = rng(3); for (let i = 0; i < 12; i++) { const x = 90 + i * 60, y = 130 + Math.floor(r() * 5) * 11; g.beginPath(); g.ellipse(x, y + 66, 12, 9, -0.4, 0, 7); g.fill(); g.fillRect(x + 9, y + 10, 4, 56); } g.font = '800 46px MX'; g.textAlign = 'center'; g.fillText('LESSON 1: HOLD THE GUITAR', w / 2, 70); g.font = '800 34px MX'; g.fillText('DO  RE  MI  FA  SO', w / 2, 330); }), roughness: 0.9 })); cb.position.set(0, 3.0, -5.78); classR.add(cb);
  const cbf = rbox(4.4, 2.1, 0.08, 0.03, std(0x8a5a30)); cbf.position.set(0, 3.0, -5.84); classR.add(cbf);
  // posters
  [['ROCK GODS', 'WORLD TOUR', '#c0392b', '#ffd54a', 3, -6.75, 3.4, 0.5], ['SHRED!', 'LIVE', '#1446d8', '#fff', 5, -6.75, 3.4, 3.0]].forEach(([t, s, bg, fg, sd, x, y, z]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.96), new THREE.MeshStandardMaterial({ map: posterTex(t, s, bg, fg, sd), roughness: 0.8 })); p.position.set(x, y, z); p.rotation.y = Math.PI / 2; classR.add(p); });
  // amps
  const grille = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#444'; g.lineWidth = 3; for (let i = -h; i < w; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } g.fillStyle = '#d8b13a'; g.font = '900 30px MB'; g.textAlign = 'center'; g.fillText('LOUD', w / 2, 40); });
  for (const [x, z, s] of [[-5.2, -4.8, 1.3], [5.4, -4.8, 1.0], [-3.0, -4.9, 0.8]]) { const a = rbox(1.2 * s, 1.4 * s, 0.7 * s, 0.05, std(0x1c1a1a, { rough: 0.6 })); a.position.set(x, 0.7 * s, z); classR.add(a); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0 * s, 1.1 * s), new THREE.MeshStandardMaterial({ map: grille, roughness: 0.9 })); f.position.set(x, 0.65 * s, z + 0.36 * s); classR.add(f); }
  // teacher desk + chair
  const desk = rbox(2.2, 0.1, 1.0, 0.03, std(0x8a5a30, { rough: 0.5 })); desk.position.set(4.6, 1.0, -2.2); classR.add(desk);
  for (const [x, z] of [[3.6, -1.8], [5.6, -1.8], [3.6, -2.6], [5.6, -2.6]]) { const l = box(0.08, 1.0, 0.08, std(0x5a3a20)); l.position.set(x, 0.5, z); classR.add(l); }
  const metro = new THREE.Group(); { const m = mesh(new THREE.ConeGeometry(0.15, 0.4, 4), std(0x7a4a2a)); m.position.y = 0.2; metro.add(m); } metro.position.set(5.2, 1.05, -2.3); classR.add(metro);
  const stand = new THREE.Group(); { const p = box(0.03, 1.2, 0.03, std(0x2a2a2a, { metal: 0.6 })); p.position.y = 0.6; stand.add(p); const t = box(0.5, 0.35, 0.02, std(0x2a2a2a, { metal: 0.6 })); t.position.set(0, 1.25, 0.05); t.rotation.x = -0.4; stand.add(t); } stand.position.set(-1.0, 0, -1.4); classR.add(stand);
  // door on the right wall
  classDoor.position.set(7.28, 0, 0.2); const dp = rbox(1.3, 2.8, 0.12, 0.03, std(0x7a1f2a, { rough: 0.5 })); dp.position.set(0, 1.4, -0.65); dp.rotation.y = Math.PI / 2; classDoor.add(dp); const kn = mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xe0b040, { metal: 1, rough: 0.2 })); kn.position.set(-0.1, 1.3, -1.1); classDoor.add(kn); classR.add(classDoor);
  const dfr = box(0.1, 3.0, 1.5, std(0xf4f1ea)); dfr.position.set(7.32, 1.5, -0.45); classR.add(dfr);
  calMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.05), new THREE.MeshStandardMaterial({ map: calLive, roughness: 0.9 })); calMesh.position.set(-2.2, 3.7, -5.74); classR.add(calMesh);
  const rug = mesh(new THREE.CircleGeometry(2.6, 40), std(0x8a2f3a, { rough: 1 }), { cast: false }); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, -1.4); classR.add(rug);
  for (const [lx, lz] of [[-2.5, -2.5], [2.5, -2.5], [0, 1.5]]) pendant(classR, lx, 5.8, lz, 0x2f5d50);
  for (const x of [-4.2, 4.2]) shaft(classR, V(x, 3.6, -5.5), V(x * 0.55, 0, 1.5), 1.9, 0xffdca0, 0.13);
  { const k = new THREE.PointLight(0xffd6a0, 14, 14, 1.4); k.position.set(0, 4.2, -4.6); classR.add(k); }
}
const catTex = canvasTex(320, 240, (g, w, h) => { g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 7; g.fillStyle = '#f08a24';
  g.beginPath(); g.moveTo(70, 120); g.quadraticCurveTo(10, 90, 30, 30); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = '#f08a24'; g.stroke(); g.strokeStyle = INK; g.lineWidth = 7;
  for (const x of [85, 110, 175, 200]) { g.beginPath(); g.roundRect(x, 140, 18, 70, 8); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(140, 130, 80, 40, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(200, 70); g.lineTo(208, 30); g.lineTo(228, 62); g.lineTo(250, 30); g.lineTo(258, 72); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.arc(230, 92, 40, 0, 7); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.moveTo(232, 88); g.lineTo(252, 84); g.stroke(); g.beginPath(); g.moveTo(208, 86); g.lineTo(222, 90); g.stroke(); g.beginPath(); g.arc(262, 104, 5, 0, 7); g.fill();
  g.fillStyle = '#7a4a2a'; g.beginPath(); g.roundRect(250, 150, 62, 48, 6); g.fill(); g.stroke(); g.beginPath(); g.moveTo(268, 150); g.lineTo(268, 136); g.lineTo(294, 136); g.lineTo(294, 150); g.stroke(); g.fillStyle = '#d8b13a'; g.fillRect(250, 168, 62, 8); });
catMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.48), new THREE.MeshStandardMaterial({ map: catTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 })); catMesh.castShadow = true; catMesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: catTex, alphaTest: 0.5 }); scene.add(catMesh);

// BEDROOM (x = 600), night
const RX = 600;
const bedroom = world('bedroom', RX);
let policeR, policeB, winGlow;
{ const fl = mesh(new THREE.PlaneGeometry(40, 40), std(0xffffff, { map: T.planks, rough: 0.6 }), { cast: false }); fl.rotation.x = -Math.PI / 2; bedroom.add(fl);
  const wp = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a4a7a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h); speckle(g, w, h, 600, ['#fff'], 2, 71); }, [8, 3]);
  const back = box(20, 7, 0.4, std(0xffffff, { map: wp, rough: 0.95 })); back.position.set(0, 3.5, -4); bedroom.add(back);
  const side = box(0.4, 7, 20, std(0xffffff, { map: wp, rough: 0.95 })); side.position.set(-5, 3.5, 2); bedroom.add(side);
  const sky = canvasTex(400, 400, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1030'); gr.addColorStop(1, '#22306a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(5); g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) g.fillRect(r() * w, r() * h * 0.7, 2, 2); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(300, 90, 46, 0, 7); g.fill(); g.fillStyle = '#0d1436'; g.beginPath(); g.arc(282, 80, 40, 0, 7); g.fill(); g.fillStyle = '#121a3c'; for (let i = 0; i < 6; i++) { const bw = 50 + r() * 40, bh = 80 + r() * 120; g.fillRect(i * 70, h - bh, bw, bh); g.fillStyle = '#ffd56a'; for (let k = 0; k < 6; k++) if (r() < 0.4) g.fillRect(i * 70 + 8 + (k % 2) * 22, h - bh + 14 + Math.floor(k / 2) * 26, 10, 14); g.fillStyle = '#121a3c'; } });
  winGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false, color: 0xffffff })); winGlow.position.set(1.8, 3.3, -3.78); bedroom.add(winGlow);
  const fr = rbox(2.3, 2.3, 0.12, 0.03, std(0xf4f1ea)); fr.position.set(1.8, 3.3, -3.84); bedroom.add(fr); const b1 = box(0.06, 2.0, 0.05, std(0xf4f1ea)); b1.position.set(1.8, 3.3, -3.74); bedroom.add(b1); const b2 = box(2.0, 0.06, 0.05, std(0xf4f1ea)); b2.position.set(1.8, 3.3, -3.74); bedroom.add(b2);
  const bed = rbox(2.4, 0.5, 1.4, 0.08, std(0x6b4a2a)); bed.position.set(-1.2, 0.25, -2.9); bedroom.add(bed);
  const mat = rbox(2.3, 0.22, 1.3, 0.08, std(0xe8e0d0, { rough: 0.9 })); mat.position.set(-1.2, 0.6, -2.9); bedroom.add(mat);
  const blanket = rbox(1.5, 0.1, 1.36, 0.04, std(0x2f6fd0, { rough: 0.9 })); blanket.position.set(-0.8, 0.72, -2.9); bedroom.add(blanket);
  const pil = rbox(0.6, 0.18, 0.9, 0.08, std(0xffffff, { rough: 0.9 })); pil.position.set(-2.1, 0.8, -2.9); bedroom.add(pil);
  const hb = rbox(0.1, 1.2, 1.4, 0.04, std(0x6b4a2a)); hb.position.set(-2.4, 0.6, -2.9); bedroom.add(hb);
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.68), new THREE.MeshStandardMaterial({ map: posterTex('LEGEND', 'BE THE BEST', '#c0392b', '#ffd54a', 9), roughness: 0.8 })); p1.position.set(-1.0, 3.4, -3.78); bedroom.add(p1);
  const tbl = rbox(0.6, 0.6, 0.5, 0.04, std(0x6b4a2a)); tbl.position.set(0.5, 0.3, -3.3); bedroom.add(tbl);
  const lmpB = mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.4, 12), std(0x2a2a2a)); lmpB.position.set(0.5, 0.8, -3.3); bedroom.add(lmpB);
  const lmpS = mesh(new THREE.ConeGeometry(0.22, 0.25, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb050, emissiveIntensity: 1.2, side: THREE.DoubleSide })); lmpS.position.set(0.5, 1.1, -3.3); bedroom.add(lmpS);
  const pl = new THREE.PointLight(0xffb060, 6, 7, 1.6); pl.position.set(0.5, 1.3, -3.0); bedroom.add(pl);
  shaft(bedroom, V(1.8, 3.4, -3.7), V(0.6, 0, -0.2), 1.6, 0x9fb6ff, 0.10);
  policeR = new THREE.PointLight(0xff2020, 0, 14, 1.2); policeR.position.set(1.8, 3.2, -2.6); bedroom.add(policeR);
  policeB = new THREE.PointLight(0x2050ff, 0, 14, 1.2); policeB.position.set(1.8, 3.2, -2.6); bedroom.add(policeB);
}

// STADIUM (x = 800)
const SX = 800;
const stadium = world('stadium', SX);
const lasers = [], crowd = [];
let ledMesh;
{ const fl = mesh(new THREE.PlaneGeometry(200, 200), std(0x15121c, { rough: 0.8 }), { cast: false }); fl.rotation.x = -Math.PI / 2; stadium.add(fl);
  const stage = box(14, 1.2, 6, std(0x1c1a22, { rough: 0.4, metal: 0.3 })); stage.position.set(0, 0.6, -4); stadium.add(stage);
  const edge = box(14, 0.08, 0.1, std(0xffd54a, { emissive: 0xffb020, ei: 2 }), { cast: false }); edge.position.set(0, 1.18, -0.98); stadium.add(edge);
  ledMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 5.4), new THREE.MeshBasicMaterial({ map: canvasTex(1200, 540, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a0a3a'); gr.addColorStop(1, '#c0392b'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,${120 + i * 3},40,0.25)`; g.beginPath(); g.moveTo(i * 30, h); g.quadraticCurveTo(i * 30 + 15, h - 100 - (i * 37 % 120), i * 30 + 30, h); g.fill(); } g.fillStyle = '#ffd54a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff8a00'; g.shadowBlur = 40; fitText(g, 'TOM', w / 2, h / 2 - 20, w - 200, 300); g.font = '800 48px MX'; g.fillText('WORLD TOUR', w / 2, h - 60); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2); }), toneMapped: false })); ledMesh.position.set(0, 5.6, -6.9); stadium.add(ledMesh);
  const truss = std(0x8a8f99, { metal: 0.8, rough: 0.35 });
  for (const x of [-7, 7]) { const t = box(0.3, 10, 0.3, truss); t.position.set(x, 5, -6); stadium.add(t); }
  const top = box(14.6, 0.3, 0.3, truss); top.position.set(0, 9.8, -6); stadium.add(top);
  const top2 = box(14.6, 0.3, 0.3, truss); top2.position.set(0, 9.8, -1.5); stadium.add(top2);
  for (let i = 0; i < 8; i++) { const c = mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.4, 12), std(0x1c1a1a, { metal: 0.6 })); c.position.set(-6 + i * 1.7, 9.4, -1.5); stadium.add(c); const b = mesh(new THREE.CircleGeometry(0.17, 12), std(0xffffff, { emissive: [0xff3080, 0x30a0ff, 0xffd54a, 0x50ff90][i % 4], ei: 3 }), { cast: false }); b.rotation.x = Math.PI / 2; b.position.set(-6 + i * 1.7, 9.19, -1.5); stadium.add(b); }
  for (let i = 0; i < 6; i++) { const l = mesh(new THREE.CylinderGeometry(0.02, 0.02, 40, 6), new THREE.MeshBasicMaterial({ color: [0x30ff90, 0xff3080, 0x30a0ff][i % 3], transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), { cast: false, recv: false }); l.geometry.translate(0, 20, 0); l.position.set(-5 + i * 2, 1.2, -6); stadium.add(l); lasers.push(l); }
  for (const x of [-5.5, 5.5]) { const a = rbox(1.6, 2.2, 1.0, 0.05, std(0x1c1a1a)); a.position.set(x, 2.3, -5); stadium.add(a); }
  const hold = std(0x101018, { rough: 0.9 }); const stand = box(80, 12, 4, hold); stand.position.set(0, 6, 26); stadium.add(stand);
  const r = rng(13); const silTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#0c0a12'; g.beginPath(); g.arc(64, 60, 34, 0, 7); g.fill(); g.beginPath(); g.roundRect(22, 96, 84, 170, 30); g.fill(); g.fillRect(4, 10, 18, 110); g.fillRect(106, 10, 18, 110); });
  for (let i = 0; i < 120; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.2), new THREE.MeshBasicMaterial({ map: silTex, transparent: true, alphaTest: 0.5, color: new THREE.Color().setHSL(r(), 0.6, 0.12 + r() * 0.1) })); const z = 3.5 + Math.floor(i / 24) * 0.8 + r() * 0.3, x = -11 + (i % 24) * 0.95 + r() * 0.3; s.position.set(x, 0.6, z); s.userData = { y: 0.6 + (z - 3.5) * 0.12, ph: r() * 6 }; stadium.add(s); crowd.push(s); }
}
const confetti = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Array(500 * 3).fill(0), 3)).setAttribute('color', new THREE.Float32BufferAttribute((() => { const r = rng(17), a = []; const cs = [[1, 0.3, 0.5], [0.2, 0.7, 1], [1, 0.85, 0.3], [0.4, 1, 0.6]]; for (let i = 0; i < 500; i++) a.push(...cs[Math.floor(r() * 4)]); return a; })(), 3)), new THREE.PointsMaterial({ size: 0.07, vertexColors: true, toneMapped: false })); confetti.frustumCulled = false; scene.add(confetti);
function confettiAt(t) { const r = rng(23), a = confetti.geometry.attributes.position; for (let i = 0; i < 500; i++) { const x = SX + (r() - 0.5) * 16, z = -3 + r() * 9, sp = 0.6 + r() * 0.8, y = 10 - ((t * sp + r() * 10) % 10); a.setXYZ(i, x + Math.sin(t * 2 + i) * 0.2, y, z); } a.needsUpdate = true; confetti.visible = true; }
const spotS = new THREE.SpotLight(0xfff0d8, 260, 40, 0.35, 0.5, 1.4); spotS.castShadow = true; spotS.shadow.mapSize.set(1024, 1024); scene.add(spotS, spotS.target);

// ---------- FX sprites ----------
const noteTex = (col, bad) => canvasTex(128, 160, (g) => { g.save(); g.translate(64, 80); if (bad) g.rotate(0.35); g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.ellipse(-14, 40, 26, 19, -0.4, 0, 7); g.fill(); g.stroke(); g.fillRect(6, -60, 10, 100); g.strokeRect(6, -60, 10, 100); g.beginPath(); g.moveTo(16, -60); g.quadraticCurveTo(50, -40, 40, 0); g.quadraticCurveTo(44, -30, 16, -34); g.fill(); g.stroke(); if (bad) { g.strokeStyle = '#1c1a1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-30, 30); g.lineTo(-14, 44); g.lineTo(-20, 52); g.lineTo(0, 60); g.stroke(); } g.restore(); });
const badNote = noteTex('#8a8f99', true), goodNote = noteTex('#ffd54a', false);
const notes = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: badNote, transparent: true, depthWrite: false })); s.scale.set(0.24, 0.3, 1); scene.add(s); return s; });
function noteFx(o, lt, good = false, spread = 0.8, size = 0.26, seed = 3) { const r = rng(seed); notes.forEach((n, i) => { const u = (lt * (good ? 0.9 : 0.6) + i / notes.length) % 1; n.visible = true; n.material.map = good ? goodNote : badNote; n.position.set(o.x + (r() - 0.3) * spread + Math.sin(u * 6 + i) * 0.15, o.y + u * (good ? 1.6 : 0.9) - (good ? 0 : u * u * 0.6), o.z + 0.2); n.scale.set(size * 0.8, size, 1); n.material.opacity = Math.sin(u * Math.PI); n.material.rotation = good ? Math.sin(u * 8) * 0.3 : -u * 1.2; }); }
const curlTex = canvasTex(128, 128, (g) => { g.strokeStyle = '#e8e8e8'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 60; k++) { const a = k * 0.35, r = 8 + k * 0.8; k ? g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r * 0.6 + k * 0.4) : g.moveTo(64, 64); } g.stroke(); });
const curls = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: curlTex, transparent: true, depthWrite: false })); s.scale.set(0.3, 0.3, 1); scene.add(s); return s; });
function snapFx(o, lt, period = 0.24) { const k = Math.floor(lt / period), u = (lt % period) / period; const r = rng(k + 11); curls.forEach((c, i) => { c.visible = i < 3; const a = r() * 6.28, d = 0.15 + u * 0.6; c.position.set(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * 0.7 + 0.1, o.z + 0.15); c.material.opacity = 1 - u; c.material.rotation = u * 6 + i; c.scale.setScalar(0.18 + u * 0.2); }); }
const ringM = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scene.add(ringM);
function shock(o, u) { ringM.visible = u > 0 && u < 1; ringM.position.copy(o); ringM.rotation.set(0, 0, 0); ringM.scale.setScalar(0.2 + easeOut(u) * 6); ringM.material.opacity = (1 - u) * 0.9; }
const starTex = canvasTex(128, 128, (g) => { g.translate(64, 64); g.fillStyle = '#fff6c0'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r = k % 2 ? 14 : 60; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
const stars = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(s); return s; });
function twinkle(c, lt, spread = 0.5, size = 0.18, seed = 7) { const r = rng(seed); stars.forEach((s) => { const ph = (lt * 1.4 + r()) % 1; s.visible = true; s.position.set(c.x + (r() - 0.5) * spread * 2, c.y + (r() - 0.3) * spread, c.z + (r() - 0.5) * spread * 0.6 + 0.2); s.scale.setScalar(size * Math.sin(ph * Math.PI)); s.material.rotation = ph * 2; }); }
const puffTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(240,240,240,0.95)'); gr.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const puffs = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
function puff(o, u, seed = 3, size = 0.5) { const r = rng(seed); puffs.forEach((p) => { p.visible = true; const a = r() * 6.28, d = (0.15 + r() * 0.5) * easeOut(u * 1.5); p.position.set(o.x + Math.cos(a) * d * 0.4, o.y + Math.sin(a) * d, o.z + Math.sin(a) * d); p.scale.setScalar(size * (0.6 + r() * 0.6) * (0.5 + u)); p.material.opacity = clamp(1 - u) * 0.8; }); }

function showWorld(name) {
  for (const k in worlds) worlds[k].visible = k === name;
  for (const o of [dust, catMesh, ringM, confetti, spotS, ...notes, ...curls, ...stars, ...puffs, ...shards]) o.visible = false;
  for (const c of chars) c.root.visible = false;
  guitar.visible = false;
  winPanes.forEach(p => p.visible = true); classWins.forEach(p => p.visible = true);
  clouds.visible = name === 'schoolX';
  focusPoint = null; apert = 0.0016; renderer.toneMappingExposure = 0.92; shake = V(0, 0, 0);
  policeR.intensity = policeB.intensity = 0; winGlow.material.color.set(0xffffff); lasers.forEach(l => l.rotation.set(0.3, 0, 0)); crowd.forEach(c => c.position.y = c.userData.y); classDoor.rotation.y = 0; doorXL.rotation.y = doorXR.rotation.y = 0;
}
function daylight() { setSky(0x4a90e2, 0xd9eefa); hemi.intensity = 0.9; hemi.color.set(0xdcefff); sun.intensity = 3.2; sun.color.set(0xffe9c8); scene.fog.near = 45; scene.fog.far = 300; scene.environmentIntensity = 0.45; }
function indoor() { setSky(0x2a1a10, 0x3a2a1c); hemi.intensity = 0.8; hemi.color.set(0xffe2c0); sun.intensity = 1.2; sun.color.set(0xffd9a8); scene.fog.near = 60; scene.fog.far = 300; scene.environmentIntensity = 0.42; }
function night() { setSky(0x0a1030, 0x0a1030); hemi.intensity = 0.25; hemi.color.set(0x8090ff); sun.intensity = 0.5; sun.color.set(0x9fb0ff); scene.fog.near = 60; scene.fog.far = 300; scene.environmentIntensity = 0.2; }
function concert() { spotS.intensity = 260; setSky(0x05030a, 0x05030a); hemi.intensity = 0.3; hemi.color.set(0xff90d0); sun.intensity = 0.6; sun.color.set(0xb0a0ff); scene.fog.near = 30; scene.fog.far = 120; scene.fog.color.set(0x05030a); scene.environmentIntensity = 0.2; spotS.visible = true; }
const cal = (top, num, col) => { const k = top + num + col; if (calMesh.userData.k !== k) { redraw(calLive, top, num, col); calMesh.userData.k = k; } };

// ---------- ink tagging ----------
function inkOBR(r, sc, cam, geo, mat) { if (mat !== ink.idm) return; const m = this.material; const u = mat.uniforms; u.oid.value = ((this.id * 0.6180339) % 1) * 0.9 + 0.05; u.useMap.value = m.alphaTest > 0 && m.map ? 1 : 0; u.map.value = m.map; mat.uniformsNeedUpdate = true; }
function tagInk(root) { root.traverse(o => { if (!o.isMesh || o === sky) return; const m = o.material; if (!m || Array.isArray(m) || m.blending === THREE.AdditiveBlending || o.userData.noInk) return; if (m.transparent && !(m.alphaTest > 0)) return; o.layers.enable(INK_LAYER); o.onBeforeRender = inkOBR; }); }
tagInk(scene);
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
const TCX = CX - 0.6, TCZ = -1.2; // Tom's practice spot in class
let curT = 0;
function classScene() { showWorld('classR'); indoor(); aimSun(CX, 0, -2); dustAt(curT, CX, 2.4, -2.2, 9, 4, 6); if (curT >= st(8)) cal('MONTH', '12', '#2f6fd0'); else cal('MONTH', '3', '#d0402f'); }

// 0a — the dream: Tom stares at the legend poster
shot(0, (lt) => {
  showWorld('bedroom'); indoor(); aimSun(RX, 0, -2); hemi.intensity = 0.5;
  pose(tom, M(IDLE(lt), { x: RX - 0.6, z: -2.2, face: -1, ht: -0.08, aF: [0.4, 1.8], ...ex({ mouth: 'open', eyes: 'wide', browUp: 1, look: -0.9 }) }));
  twinkle(V(RX - 0.6, HC + 0.1, -2.2), lt, 0.45, 0.16);
  camLerp(lt / 1.2, V(RX + 0.6, HC + 0.2, 1.5), V(RX + 0.4, HC + 0.1, 0.9), V(RX - 0.7, HC + 0.1, -3), V(RX - 0.75, HC + 0.05, -3), 46, 44);
  focusOn(V(RX - 0.6, HC, -2.2), 0.0018);
}, null);
cue(0.3, 'sparkle', 0.5);
// 0b — air guitar jump
shot(wt(0, 5) - 0.05, (lt) => {
  showWorld('bedroom'); indoor(); aimSun(RX, 0, -2); hemi.intensity = 0.5;
  const j = Math.max(0, Math.sin(clamp(lt / 0.6) * Math.PI)) * 0.45;
  pose(tom, M(IDLE(lt), { x: RX - 0.3, z: -1.8, face: 1, lift: j, lF: j * 0.8, lB: j * 0.8, liftF: j * 0.3, aF: [1.0 + Math.sin(lt * 18) * 0.3, 1.2], aB: [-1.2, -0.3], lean: -0.1, ...ex({ mouth: 'grin', eyes: 'closed', brow: -0.3 }) }));
  twinkle(V(RX - 0.3, 1.5, -1.8), lt, 0.9, 0.25, 9);
  camLerp(lt / 1.1, V(RX + 0.2, 1.1, 1.6), V(RX + 0.1, 1.2, 1.1), V(RX - 0.3, 1.6, -1.8), V(RX - 0.3, 1.65, -1.8), 44, 40);
  focusOn(V(RX - 0.3, 1.5, -1.8));
}, 'chord');
// 1 — joins the music school
shot(st(1), (lt) => {
  showWorld('schoolX'); daylight(); aimSun(EX, 0, 0);
  const u = clamp(lt / 1.6), z = 3.4 - u * 3.3, gy = 0.3 * clamp((0.35 - z) / 0.25);
  pose(tom, M(strum(tom, WALK(lt, 1.6), 0, { up: true, amp: 0 }), { x: EX + 0.3, z, gy, face: 1, aF: WALK(lt, 1.6).aF, ...ex({ mouth: 'grin', look: 0.3, eyes: blinkE(lt) ? 'closed' : 'open' }) }));
  const op = clamp((lt - 0.6) / 0.4); doorXL.rotation.y = -op * 1.2; doorXR.rotation.y = op * 1.2;
  camLerp(lt / 1.3, V(EX + 1.8, 1.3, 13.5), V(EX + 1.4, 1.4, 12.0), V(EX, 5.4, -1), V(EX, 5.2, -1), 54, 54);
  focusOn(V(EX + 0.3, 1.4, z), 0.0008);
});
cue(wt(1, 5), 'pop', 0.5);
// 2a — calendar: months 1, 2, 3
shot(st(2), (lt) => {
  classScene();
  const m = Math.min(3, 1 + Math.floor(lt / 0.45)); cal('MONTH', String(m), '#d0402f');
  pose(tom, M(strum(tom, IDLE(lt), lt, { up: true }), { x: TCX, z: TCZ, face: 1, ...ex({ mouth: 'frown', eyes: 'squint', red: 0.3, look: 0.4 }) }));
  camLerp(lt / 1.3, V(CX - 2.2, 3.7, -4.2), V(CX - 2.2, 3.7, -4.5), V(CX - 2.2, 3.7, -5.74), V(CX - 2.2, 3.7, -5.74), 40, 38);
  focusOn(V(CX - 2.2, 3.7, -5.74), 0.003);
}, 'swish');
cue(st(2) + 0.45, 'flip', 0.6); cue(st(2) + 0.9, 'flip', 0.6);
// 2b — pure pain
shot(wt(2, 5) - 0.1, (lt) => {
  classScene(); cal('MONTH', '3', '#d0402f');
  pose(tom, M(strum(tom, IDLE(lt), lt, { up: true, speed: 14 }), { x: TCX, z: TCZ, face: 1, ht: noise1(lt, 2) * 0.06, ...ex({ mouth: 'grin', eyes: 'squint', red: 0.7, sweat: true, brow: 0.8, look: 0.3 }) }));
  noteFx(V(TCX + 0.2, 1.5, TCZ), lt, false, 0.9, 0.26);
  camLerp(lt / 1.0, V(TCX + 0.9, 1.7, TCZ + 3.8), V(TCX + 0.7, 1.65, TCZ + 3.3), V(TCX + 0.3, 1.35, TCZ), V(TCX + 0.3, 1.35, TCZ), 44, 42);
  focusOn(V(TCX, 1.5, TCZ));
}, 'scratch');
// 3 — forty strings in one week
shot(st(3), (lt) => {
  classScene(); cal('MONTH', '3', '#d0402f');
  pose(tom, M(strum(tom, IDLE(lt), lt, { up: true, speed: 16, amp: 0.3 }), { x: TCX, z: TCZ, face: 1, ...ex({ mouth: 'open', eyes: lt % 0.48 < 0.24 ? 'wide' : 'squint', red: 0.4, look: 0.3 }) }));
  snapFx(V(TCX + 0.0, 1.05, TCZ), lt, 0.24);
  camLerp(lt / 1.7, V(TCX + 0.3, 1.5, TCZ + 3.0), V(TCX + 0.25, 1.45, TCZ + 2.6), V(TCX + 0.05, 1.3, TCZ), V(TCX + 0.05, 1.3, TCZ), 42, 40);
  focusOn(V(TCX, 1.15, TCZ), 0.0025);
});
for (let t = st(3) + 0.1; t < st(4) - 0.1; t += 0.24) cue(t, 'snap', 0.5);
// 4 — teacher puts on earmuffs
shot(st(4), (lt, t) => {
  classScene();
  const on = t > wt(4, 4);
  pose(teach, M(IDLE(lt), { x: CX + 3.6, z: -1.3, face: -1, aF: on ? [0.4, 0.2] : [2.4, 2.4], aB: on ? [0.3, 0.2] : [2.4, 2.4], ...ex({ mouth: on ? 'smile' : 'frown', eyes: on ? 'closed' : 'squint', red: on ? 0 : 0.5, brow: on ? -0.3 : 0.8, muffs: on, look: -0.6 }) }));
  pose(tom, M(strum(tom, IDLE(lt), lt, { up: true, speed: 14 }), { x: TCX, z: TCZ, face: 1, ...ex({ mouth: 'grin', eyes: 'squint', red: 0.4, look: 0.3 }) }));
  noteFx(V(TCX + 0.3, 1.6, TCZ), lt, false, 1.2, 0.22, 5);
  if (!on) camLerp(lt / 1.3, V(CX + 2.9, 1.8, 2.3), V(CX + 3.0, 1.8, 1.8), V(CX + 3.4, 1.55, -1.3), V(CX + 3.5, 1.6, -1.3), 44, 42);
  else cam(V(CX + 3.1, HC - 0.1, 1.6), V(CX + 3.55, HC - 0.35, -1.3), 40);
  focusOn(on ? V(CX + 3.6, HC, -1.3) : V(CX + 2.5, 1.5, -1.3), 0.0018);
});
cue(wt(4, 4), 'pop', 0.8); cue(wt(4, 4) + 0.15, 'ding', 0.4);
// 5 — even the cat moved out
shot(st(5), (lt) => {
  classScene();
  const u = clamp(lt / 1.6), cx = CX + 4.2 + u * 2.6;
  catMesh.visible = true; catMesh.position.set(cx, 0.26 + Math.abs(Math.sin(lt * 9)) * 0.03, 0.5); catMesh.rotation.set(0, 0, Math.sin(lt * 9) * 0.04);
  classDoor.rotation.y = -1.1 * clamp(lt / 0.3);
  pose(tom, M(strum(tom, IDLE(lt), lt, { up: true, speed: 14 }), { x: TCX, z: TCZ, face: 1, ...ex({ mouth: 'grin', eyes: 'squint', red: 0.4 }) }));
  noteFx(V(TCX + 0.3, 1.6, TCZ), lt, false, 1.2, 0.22, 7);
  camLerp(lt / 1.6, V(CX + 4.6, 0.6, 3.4), V(CX + 5.4, 0.6, 3.2), V(CX + 4.6, 0.4, 0.5), V(CX + 6.2, 0.4, 0.3), 42, 42);
  catMesh.rotation.y = Math.atan2(camera.position.x - cx, camera.position.z - 0.5);
  focusOn(V(cx, 0.3, 0.5), 0.002);
});
cue(st(5) + 0.1, 'step', 0.3); cue(st(5) + 0.5, 'step', 0.3); cue(st(5) + 0.9, 'step', 0.3);
// 6 — practising every night
shot(st(6), (lt) => {
  showWorld('bedroom'); night(); aimSun(RX, 0, -2);
  pose(tom, M(strum(tom, IDLE(lt), lt, { up: true, speed: 11 }), { x: RX - 0.7, z: -2.2, face: 1, sit: true, y: 0.32, ...ex({ mouth: 'flat', eyes: 'half', look: 0.3, red: 0.1 }) }));
  noteFx(V(RX - 0.5, 1.9, -2.2), lt, false, 0.8, 0.22, 9);
  camLerp(lt / 1.8, V(RX + 0.8, 1.7, 1.4), V(RX + 0.5, 1.65, 0.9), V(RX - 0.2, 1.6, -2.4), V(RX - 0.3, 1.6, -2.4), 44, 42);
  focusOn(V(RX - 0.7, 1.5, -2.2));
}, 'swish');
// 7 — the neighbours called the police. twice.
shot(st(7), (lt, t) => {
  showWorld('bedroom'); night(); aimSun(RX, 0, -2);
  const p1 = t > wt(7, 4) - 0.05, p2 = t > wt(7, 5) - 0.05;
  const fl = p1 ? Math.sin(t * 22) : 0;
  policeR.intensity = p1 ? Math.max(0, fl) * (p2 ? 40 : 25) : 0; policeB.intensity = p1 ? Math.max(0, -fl) * (p2 ? 40 : 25) : 0;
  winGlow.material.color.set(p1 ? (fl > 0 ? 0xff8080 : 0x8090ff) : 0xffffff);
  pose(tom, M(strum(tom, IDLE(lt), p1 ? 0 : lt, { up: true, speed: 11, amp: p1 ? 0 : 0.25 }), { x: RX - 0.7, z: -2.2, face: 1, sit: true, y: 0.32, ...ex({ mouth: p1 ? 'open' : 'flat', eyes: p1 ? 'wide' : 'half', look: 0.8, sweat: p1, browUp: p1 ? 1 : 0 }) }));
  if (p2) shakeAt(t - wt(7, 5), 0.03, 3, 3);
  camLerp(lt / 1.8, V(RX + 0.2, SIT_HC + 0.35, 0.3), V(RX - 0.1, SIT_HC + 0.3, -0.3), V(RX - 0.6, SIT_HC + 0.3, -2.2), V(RX - 0.65, SIT_HC + 0.3, -2.2), 40, 38);
  focusOn(V(RX - 0.7, SIT_HC + 0.3, -2.2), 0.002);
});
cue(wt(7, 4) - 0.05, 'siren', 0.45); cue(wt(7, 5) - 0.05, 'siren', 0.6);
// 8a — one year later
shot(st(8), (lt) => {
  classScene(); cal('MONTH', '12', '#2f6fd0');
  pose(tom, M(strum(tom, IDLE(lt), lt, { up: true, speed: 12 }), { x: TCX, z: TCZ, face: 1, ...ex({ mouth: 'grin', eyes: 'squint', beard: 0.6, look: 0.3 }) }));
  camLerp(lt / 0.9, V(CX - 2.2, 3.7, -4.1), V(CX - 2.0, 3.0, -2.0), V(CX - 2.2, 3.7, -5.74), V(CX - 1.2, 2.2, -4), 40, 46);
  focusOn(V(CX - 2.2, 3.7, -5.74), 0.002);
}, 'swish');
// 8b — the teacher notices
shot(wt(8, 4) - 0.05, (lt) => {
  classScene();
  pose(teach, M(IDLE(lt), { x: CX + 0.9, z: TCZ + 0.2, face: -1, lean: 0.12, ht: 0.12, ...ex({ mouth: 'flat', eyes: lt > 0.8 ? 'wide' : 'squint', brow: 0.6, look: 0.8, muffs: true }) }));
  pose(tom, M(strum(tom, IDLE(lt), lt, { up: true, speed: 12 }), { x: TCX, z: TCZ, face: 1, ...ex({ mouth: 'grin', eyes: 'squint', beard: 0.6, look: 0.3 }) }));
  camLerp(lt / 1.4, V(CX + 0.5, HC + 0.2, 2.6), V(CX + 0.8, HC, 1.5), V(CX + 0.4, 1.5, TCZ), V(CX + 0.8, HC - 0.3, TCZ + 0.2), 44, 40);
  focusOn(V(CX + 0.9, HC, TCZ + 0.2), 0.0015);
}, null);
cue(wt(8, 6), 'riser', 0.4);
// 9 — "you're holding it upside down"
shot(st(9), (lt, t) => {
  classScene();
  const sp = t < S[9].t1 - 0.05, roll = ease((t - wt(9, 4)) / 0.45) * Math.PI;
  pose(teach, M(IDLE(lt), { x: CX + 0.9, z: TCZ + 0.2, face: -1, aF: [1.5, 0.1], ...ex({ mouth: sp ? talk(lt) : 'flat', eyes: 'half', brow: 0.4, look: 0.8, muffs: true }) }));
  pose(tom, M(strum(tom, IDLE(lt), 0, { up: true, amp: 0 }), { x: TCX, z: TCZ, face: 1, ...ex({ mouth: 'open', eyes: 'open', beard: 0.6, look: 0.8, browUp: 0.5 }) }));
  if (t < wt(9, 4)) { camLerp(lt / 1.4, V(TCX + 0.8, 1.6, TCZ + 3.1), V(TCX + 0.78, 1.55, TCZ + 2.8), V(TCX + 0.78, 1.4, TCZ), V(TCX + 0.78, 1.4, TCZ), 44, 42); focusOn(V(TCX + 0.6, 1.5, TCZ)); }
  else { cam(V(TCX + 0.05, 1.15, TCZ + 1.7), V(TCX - 0.05, 1.05, TCZ), 40, roll); focusOn(V(TCX, 1.1, TCZ), 0.002); }
});
cue(wt(9, 4), 'shock', 0.7);
// 10a — flip the guitar
shot(st(10), (lt, t) => {
  classScene();
  const f = ease((t - wt(10, 1)) / 0.4), ch = t > wt(10, 7) - 0.05;
  pose(tom, M(strum(tom, IDLE(lt), 0, { flip: lerp(GUITAR_UPSIDE, GUITAR_OK + Math.PI * 2, f), amp: 0 }), { x: TCX, z: TCZ, face: 1, ...ex({ mouth: ch ? 'grin' : 'flat', eyes: ch ? 'closed' : 'half', beard: 0.6, look: 0.3, brow: ch ? -0.3 : 0.3 }) }));
  pose(teach, M(IDLE(lt), { x: CX + 0.9, z: TCZ + 0.2, face: -1, ...ex({ mouth: 'flat', eyes: 'half', look: 0.8, muffs: true }) }));
  camLerp(lt / 1.8, V(TCX + 0.3, 1.5, TCZ + 2.4), V(TCX + 0.25, 1.45, TCZ + 2.0), V(TCX + 0.15, 1.35, TCZ), V(TCX + 0.15, 1.35, TCZ), 42, 40);
  focusOn(V(TCX, 1.4, TCZ));
}, null);
cue(wt(10, 1), 'whoosh', 0.7); cue(wt(10, 1) + 0.4, 'grab', 0.6);
// 10b — ONE CHORD
shot(wt(10, 7) - 0.05, (lt) => {
  classScene();
  renderer.toneMappingExposure = 0.92 + Math.max(0, 0.35 - lt) * 2.0;
  pose(tom, M(strum(tom, IDLE(lt), 0, { amp: 0 }), { x: TCX, z: TCZ, face: 1, lean: -0.12, aF: [1.6, 0.6], ...ex({ mouth: 'grin', eyes: 'closed', beard: 0.6, brow: -0.4 }) }));
  pose(teach, M(IDLE(lt), { x: CX + 0.9 + easeOut(lt / 0.3) * 0.5, z: TCZ + 0.2, face: -1, tilt: -0.3 * easeOut(lt / 0.3), aF: [2.6, 0.4], aB: [2.6, 0.4], ...ex({ mouth: 'open', eyes: 'wide', look: 0.8, muffs: lt < 0.25 }) }));
  shock(V(TCX + 0.05, 1.1, TCZ + 0.1), clamp(lt / 0.5)); noteFx(V(TCX + 0.2, 1.4, TCZ), lt, true, 1.6, 0.32, 4);
  if (lt < 0.6) classWins.forEach(p => p.visible = true); else { classWins.forEach(p => p.visible = false); shatter(classShardSrc, lt - 0.6, 6, 0.8); }
  shakeAt(lt, 0.08, 5, 3);
  cam(V(TCX + 1.2, 1.7, TCZ + 3.4), V(TCX + 0.4, 1.8, TCZ - 1.0), 50);
  focusOn(V(TCX + 0.2, 1.4, TCZ), 0.0012);
}, 'chord');
cue(wt(10, 7) + 0.05, 'boom', 0.8);
// 11 — every window explodes (outside)
shot(st(11), (lt) => {
  showWorld('schoolX'); daylight(); aimSun(EX, 0, 0);
  const b = wt(11, 5) - st(11);
  if (lt < b) winPanes.forEach(p => p.visible = true); else { winPanes.forEach(p => p.visible = false); shatter(shardSrc, lt - b, 8, 2.4); }
  shock(V(EX, 4.5, -0.5), clamp((lt - b + 0.1) / 0.6));
  if (lt > b) shakeAt(lt - b, 0.12, 7, 3);
  camLerp(lt / 1.6, V(EX + 2.5, 2.0, 16), V(EX + 2.0, 2.4, 18), V(EX, 5.2, -1), V(EX, 5.4, -1), 54, 56);
  focusOn(V(EX, 5, -1), 0.0006);
}, 'swish');
cue(wt(11, 5), 'glass', 1.0); cue(wt(11, 5), 'boom', 0.6);
// 12 — the producer kicks the door open
shot(st(12), (lt, t) => {
  classScene(); classWins.forEach(p => p.visible = false);
  const k = t > wt(12, 3) - 0.05, kt = t - (wt(12, 3) - 0.05);
  classDoor.rotation.y = k ? -1.6 * easeOut(kt / 0.15) : 0;
  pose(prod, M(k ? IDLE(lt) : IDLE(lt), { x: CX + 6.4 - (k ? easeOut(kt / 0.4) * 0.8 : 0), z: -0.4, face: -1, lB: k && kt < 0.35 ? 0.9 : 0, liftB: k && kt < 0.35 ? 0.25 : 0, aF: k && kt > 0.35 ? [1.6, 0.1] : [0.3, 0.2], visible: k, ...ex({ mouth: 'grin', look: -0.6, brow: 0.3 }) }));
  if (k) { puff(V(CX + 7.0, 1.0, -0.4), clamp(kt / 0.8), 4, 0.8); shakeAt(kt, 0.05, 2, 5); }
  pose(tom, M(strum(tom, IDLE(lt), 0, { amp: 0 }), { x: CX + 4.0, z: -1.4, face: 1, ...ex({ mouth: k ? 'open' : 'smile', eyes: k ? 'wide' : 'open', beard: 0.6, look: 0.8 }) }));
  camLerp(lt / 1.8, V(CX + 4.4, 1.7, 4.4), V(CX + 4.6, 1.65, 3.9), V(CX + 4.9, 1.4, -0.6), V(CX + 5.0, 1.4, -0.6), 50, 48);
  focusOn(V(CX + 5.8, 1.5, -0.4), 0.0012);
}, null);
cue(wt(12, 3), 'bang', 0.8);
// 13a — sold-out stadiums
shot(st(13), (lt, t) => {
  showWorld('stadium'); concert(); aimSun(SX, 0, -3); confettiAt(t);
  spotS.position.set(SX, 12, 4); spotS.target.position.set(SX, 1.2, -3.5);
  lasers.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.5 + i) * 0.7; l.rotation.x = 0.3 + Math.sin(t + i * 2) * 0.2; });
  crowd.forEach((c) => { c.position.y = c.userData.y + Math.abs(Math.sin(t * 7 + c.userData.ph)) * 0.25; });
  const j = Math.abs(Math.sin(lt * 4.5)) * 0.25;
  pose(tom, M(strum(tom, IDLE(lt), lt, { speed: 14 }), { x: SX, z: -3.5, gy: 1.2, face: 1, lift: j, lean: -0.1, ...ex({ mouth: 'grin', eyes: 'closed', brow: -0.3 }) }));
  noteFx(V(SX + 0.2, 2.8, -3.5), lt, true, 2.0, 0.34, 8);
  fans.forEach((f, i) => { pose(f, M(IDLE(t, i), { x: SX - 4 + i * 1.0, z: 2.3 + (i % 2) * 0.4, face: 1, lift: Math.abs(Math.sin(t * 7 + i)) * 0.2, aF: [2.7, 0.3], aB: [2.7, 0.3], ...ex({ mouth: 'grin', eyes: i % 3 ? 'closed' : 'wide' }) })); });
  camLerp(lt / 2.2, V(SX + 1.5, 1.8, 9.5), V(SX + 0.5, 4.5, 11.5), V(SX, 3.0, -3), V(SX, 3.6, -3), 52, 56);
  focusOn(V(SX, 2.5, -3.5), 0.0006);
}, 'crowd');
cue(st(13) + 0.05, 'chord', 0.6);
// 14 — teacher in the front row, still wearing earmuffs
shot(st(14), (lt, t) => {
  showWorld('stadium'); concert(); aimSun(SX, 0, -3); confettiAt(t);
  spotS.position.set(SX, 12, 4); spotS.target.position.set(SX, 1.2, -3.5);
  lasers.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.5 + i) * 0.7; });
  crowd.forEach((c) => { c.position.y = c.userData.y + Math.abs(Math.sin(t * 7 + c.userData.ph)) * 0.25; });
  pose(tom, M(strum(tom, IDLE(lt), lt, { speed: 14 }), { x: SX, z: -3.5, gy: 1.2, face: 1, ...ex({ mouth: 'grin', eyes: 'closed' }) }));
  const ty = t > wt(14, 2);
  pose(teach, M(IDLE(lt), { x: SX + 0.3, z: 1.4, face: -1, aF: ty ? [1.8, 1.6] : [1.2, 2.0], aB: [1.2, 2.0], ...ex({ mouth: ty ? 'smile' : 'flat', eyes: ty ? 'closed' : 'half', look: -0.3, muffs: true, brow: ty ? -0.3 : 0.4 }) }));
  fans.forEach((f, i) => { pose(f, M(IDLE(t, i), { x: SX - 1.6 + (i % 5) * 0.8 + (i > 4 ? 0.4 : 0), z: 1.6 + (i > 4 ? 0.8 : 0), face: -1, lift: Math.abs(Math.sin(t * 7 + i)) * 0.18, aF: [2.7, 0.3], aB: [2.7, 0.3], ...ex({ mouth: 'grin', eyes: 'closed' }) })); });
  fans.forEach((f, i) => { if (Math.abs(f.root.position.x - (SX + 0.3)) < 0.5 && f.root.position.z < 2) f.root.visible = false; });
  camLerp(lt / 2.2, V(SX + 0.7, HC + 0.5, -1.6), V(SX + 0.5, HC + 0.35, -1.2), V(SX + 0.3, HC - 0.35, 1.4), V(SX + 0.3, HC - 0.3, 1.4), 44, 42);
  focusOn(V(SX + 0.3, HC, 1.4), 0.0018);
}, 'swish');
cue(wt(14, 2), 'pop', 0.5);
// 15 — lesson learned (wink, then the camera checks which way is up)
shot(st(15), (lt, t) => {
  showWorld('stadium'); concert(); aimSun(SX, 0, -3); confettiAt(t);
  spotS.position.set(SX, 12, 4); spotS.target.position.set(SX, 1.2, -3.5);
  lasers.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.5 + i) * 0.7; });
  crowd.forEach((c) => { c.position.y = c.userData.y + Math.abs(Math.sin(t * 7 + c.userData.ph)) * 0.25; });
  const w = t > wt(15, 2), flipU = ease((t - wt(15, 7)) / 0.35) * Math.PI;
  pose(tom, M(strum(tom, IDLE(lt), w ? 0 : lt, { speed: 14, amp: w ? 0 : 0.25 }), { x: SX, z: -3.5, gy: 1.2, face: -1, ...ex({ mouth: w ? 'smirk' : 'grin', eyes: w ? 'wink' : 'closed', brow: w ? 0.3 : -0.3, look: -0.1 }) }));
  if (w) twinkle(V(SX - 0.15, 1.2 + HC + 0.02, -3.4), t - wt(15, 2), 0.06, 0.1, 31);
  spotS.intensity = 130; cam(V(SX - 0.35, 1.2 + HC - 0.05, -0.4 - ease(lt / 2.5) * 0.5), V(SX, 1.2 + HC - 0.3, -3.5), 36, t > wt(15, 7) ? flipU : 0);
  focusOn(V(SX, 1.2 + HC, -3.5), 0.003);
}, 'whoosh');
cue(wt(15, 2) + 0.05, 'ding', 0.7); cue(wt(15, 7), 'whoosh', 0.6); cue(wt(15, 7) + 0.4, 'chord', 0.6);
shots.sort((a, b) => a.t0 - b.t0);
// ---------- captions: small, sentence case, 1–2 words ----------
const chunks = [];
S.forEach((s) => { let cur = []; s.words.forEach((w, k) => { cur.push(w); const end = /[.,!?:]["”]?$/.test(w.w) || k === s.words.length - 1; const len = cur.reduce((a, x) => a + x.w.length, 0); const nx = s.words[k + 1]; if (end || cur.length === 2 || (nx && len + nx.w.length > 11)) { chunks.push({ words: cur }); cur = []; } }); });
chunks.forEach((c, i) => { c.t0 = c.words[0].t0 - 0.04; const nx = chunks[i + 1]; c.t1 = nx ? Math.min(nx.words[0].t0 - 0.04, c.words.at(-1).t1 + 0.35) : c.words.at(-1).t1 + 0.9; });
function drawCaption(g, t) {
  const c = chunks.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const txt = c.words.map(w => w.w.replace(/["“”]/g, '')).join(' ');
  g.save(); g.font = '800 76px MX'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 14; g.shadowOffsetY = 3;
  g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(txt, W / 2, 1325);
  g.shadowBlur = 0; g.shadowOffsetY = 0; g.fillStyle = '#fff'; g.fillText(txt, W / 2, 1325);
  g.restore();
}
const grains = Array.from({ length: 6 }, (_, k) => { const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d'); const d = g.createImageData(540, 960); const r = rng(k + 1); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return c; });
function finish(g, f) {
  const r = g.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H / 2, H * 0.78); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(10,5,0,0.42)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.05; g.globalCompositeOperation = 'overlay'; g.drawImage(grains[f % 6], 0, 0, W, H); g.restore();
}

// ---------- frame ----------
function renderAt(t, f) {
  curT = t; let i = 0; while (i + 1 < shots.length && shots[i + 1].t0 <= t) i++;
  const s = shots[i]; s.fn(t - s.t0, t);
  for (const c of chars) if (c.root.visible) c.root.rotation.y = Math.atan2(camera.position.x - c.root.position.x, camera.position.z - c.root.position.z);
  const fp = focusPoint || camera.userData.look || V(0, 0, 0);
  bokeh.uniforms.focus.value = camera.position.distanceTo(fp); bokeh.uniforms.aperture.value = apert; bokeh.uniforms.maxblur.value = 0.0045;
  renderer.shadowMap.needsUpdate = true; composer.render();
  octx.drawImage(renderer.domElement, 0, 0);
  finish(octx, f); drawCaption(octx, t);
  if (t < 0.15) { octx.fillStyle = `rgba(0,0,0,${1 - t / 0.15})`; octx.fillRect(0, 0, W, H); }
}
// ---------- film bookends: opening title + closing credits (rendered as separate clips) ----------
function spaced(g, txt, x, y, sp) { const ws = [...txt].map(ch => g.measureText(ch).width); const tw = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let cx = x - tw / 2; g.textAlign = 'left'; [...txt].forEach((ch, i) => { g.fillText(ch, cx, y); cx += ws[i] + sp; }); }
const EXTRA = {
  title: { frames: 90, fn(t) {
    showWorld('schoolX'); daylight(); setSky(0x3a5fa0, 0xffc890); sun.color.set(0xffc27a); sun.intensity = 3.6; hemi.color.set(0xffd8b0); aimSun(EX, 0, 0, V(0.9, 0.45, 0.6));
    camLerp(t / 3.0, V(EX - 2.0, 0.8, 24), V(EX + 1.0, 2.6, 21), V(EX, 6.0, -1), V(EX, 8.0, -1), 54, 52, x => 1 - Math.pow(1 - clamp(x), 2));
    focusOn(V(EX, 5, -1), 0.0005);
  }, overlay(g, t) {
    const a1 = clamp((t - 0.25) / 0.5) * (1 - clamp((t - 1.35) / 0.35)), a2 = clamp((t - 1.45) / 0.45);
    { const sc = g.createLinearGradient(0, 60, 0, 800); sc.addColorStop(0, 'rgba(0,0,0,0)'); sc.addColorStop(0.3, 'rgba(8,4,0,0.62)'); sc.addColorStop(0.7, 'rgba(8,4,0,0.62)'); sc.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sc; g.globalAlpha = Math.max(clamp((t - 0.2) / 0.5) * (1 - clamp((t - 1.35) / 0.35)) * 0.7, clamp((t - 1.3) / 0.5)); g.fillRect(0, 60, W, 740); g.globalAlpha = 1; }
    g.save(); g.textBaseline = 'middle'; g.fillStyle = '#f4ead8'; g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 18;
    g.globalAlpha = a1; g.font = '800 34px MX'; spaced(g, 'A ROCK ACADEMY PICTURE', W / 2, 440, 9);
    g.globalAlpha = a2; const s = 1.06 - 0.06 * easeOut((t - 1.45) / 1.2); g.translate(W / 2, 430); g.scale(s, s);
    g.font = '800 40px MX'; g.fillStyle = '#f4ead8'; spaced(g, 'THE', 0, -120, 14);
    g.shadowColor = 'rgba(255,150,40,0.75)'; g.shadowBlur = 40; g.fillStyle = '#ffd54a'; g.font = '900 150px MB'; spaced(g, 'UPSIDE', 0, -10, 6); spaced(g, 'DOWN', 0, 135, 10);
    g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 16; g.fillStyle = '#f4ead8'; g.font = '800 46px MX'; spaced(g, 'LEGEND', 0, 245, 22);
    g.restore();
    const fi = 1 - clamp(t / 0.6), fo = clamp((t - 2.6) / 0.4); if (fi > 0 || fo > 0) { g.fillStyle = `rgba(0,0,0,${Math.max(fi, fo)})`; g.fillRect(0, 0, W, H); }
  } },
  end: { frames: 165, fn(t) {
    showWorld('stadium'); concert(); aimSun(SX, 0, -3); confettiAt(t + 40);
    spotS.position.set(SX, 12, 4); spotS.target.position.set(SX, 1.2, -3.5);
    lasers.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.2 + i) * 0.6; l.rotation.x = 0.3; });
    crowd.forEach((c) => { c.position.y = c.userData.y + Math.abs(Math.sin(t * 6 + c.userData.ph)) * 0.25; });
    pose(tom, M(strum(tom, IDLE(t), 0, { amp: 0 }), { x: SX, z: -3.5, gy: 1.2, face: 1, aF: [2.6, 0.3], ...ex({ mouth: 'grin', eyes: 'closed', brow: -0.3 }) }));
    camLerp(t / 2.2, V(SX, 3.5, 6), V(SX, 6.5, 13), V(SX, 2.6, -3.5), V(SX, 3.2, -3.5), 46, 52);
    focusOn(V(SX, 2.5, -3.5), 0.0005);
  }, overlay(g, t) {
    const blk = clamp((t - 1.4) / 0.6); g.fillStyle = `rgba(0,0,0,${blk})`; g.fillRect(0, 0, W, H);
    g.save(); g.textBaseline = 'middle'; g.fillStyle = '#f4ead8';
    const a = clamp((t - 2.0) / 0.5) * (1 - clamp((t - 3.4) / 0.35)); g.globalAlpha = a; g.font = '900 120px MB'; g.fillStyle = '#ffd54a'; g.shadowColor = 'rgba(255,150,40,0.6)'; g.shadowBlur = 36; spaced(g, 'THE END', W / 2, 900, 12);
    g.shadowBlur = 0; g.fillStyle = '#f4ead8'; g.font = '800 30px MX'; g.globalAlpha = a * 0.8; spaced(g, '(OR IS IT THE BEGINNING?)', W / 2, 1010, 4);
    const b = clamp((t - 3.7) / 0.4) * (1 - clamp((t - 5.1) / 0.4)); g.globalAlpha = b;
    [['STARRING', 'TOM'], ['HIS TEACHER', 'MR. EARMUFFS'], ['THE SCHOOL CAT', 'AS HERSELF'], ['', 'NO WINDOWS WERE HARMED'], ['', '(ALL OF THEM WERE)']].forEach(([k, v], i) => { const y = 740 + i * 115; g.font = '800 26px MX'; g.fillStyle = '#b8ae9c'; if (k) spaced(g, k, W / 2, y - 26, 6); g.font = '900 44px MB'; g.fillStyle = '#f4ead8'; spaced(g, v, W / 2, y + 16, 3); });
    g.restore();
  } },
};
window.EXTRA_FRAMES = { title: EXTRA.title.frames, end: EXTRA.end.frames };
window.renderExtra = (kind, f) => {
  const X = EXTRA[kind], t = f / FPS; curT = 0; X.fn(t);
  for (const c of chars) if (c.root.visible) c.root.rotation.y = Math.atan2(camera.position.x - c.root.position.x, camera.position.z - c.root.position.z);
  const fp = focusPoint || camera.userData.look || V(0, 0, 0);
  bokeh.uniforms.focus.value = camera.position.distanceTo(fp); bokeh.uniforms.aperture.value = apert; bokeh.uniforms.maxblur.value = 0.0045;
  renderer.shadowMap.needsUpdate = true; composer.render();
  octx.drawImage(renderer.domElement, 0, 0); finish(octx, f); X.overlay(octx, t);
  return out.toDataURL('image/jpeg', 0.93);
};
window.TOTAL_FRAMES = Math.ceil(DUR * FPS);
window.CUES = cues;
window.renderFrame = (f) => { renderAt(f / FPS, f); return out.toDataURL('image/jpeg', 0.93); };
window.READY = true;
