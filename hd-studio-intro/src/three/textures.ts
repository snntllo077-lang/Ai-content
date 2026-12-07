import * as THREE from 'three';
import { hash } from '../lib/anim';

const cache = new Map<string, THREE.Texture>();
const make = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
};

// Yumshoq dumaloq nur (glow sprite)
export const glowTex = () => make('glow', 256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.15, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
});

// Fresnel linzasining konsentrik halqalari
export const fresnelTex = () => make('fresnel', 512, 512, (c) => {
  const g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
  g.addColorStop(0, '#fff6e6'); g.addColorStop(0.7, '#ffd9a8'); g.addColorStop(1, '#a8743c');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  for (let r = 18; r < 256; r += 17) {
    c.strokeStyle = 'rgba(80,45,10,0.35)'; c.lineWidth = 3;
    c.beginPath(); c.arc(256, 256, r, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(256, 256, r + 4, 0, Math.PI * 2); c.stroke();
  }
});

// Obyektiv shkalasi: masofa raqamlari
export const lensScaleTex = () => make('lensScale', 2048, 128, (c) => {
  c.fillStyle = '#050505'; c.fillRect(0, 0, 2048, 128);
  c.fillStyle = '#dcdcdc'; c.font = '600 44px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const marks = ['∞', '10', '5', '3', '2', '1.5', '1.2', '1', '0.8', '0.6', '0.45'];
  marks.forEach((m, i) => {
    const x = 120 + i * 175;
    c.fillText(m, x, 72);
    c.fillRect(x - 2, 8, 4, 26);
  });
  for (let x = 0; x < 2048; x += 35) c.fillRect(x, 8, 2, 12);
  c.fillStyle = '#e8b43a'; c.fillRect(0, 118, 2048, 4);
});

// Diafragma halqasi: f-raqamlar
export const fStopTex = () => make('fstop', 2048, 128, (c) => {
  c.fillStyle = '#060608'; c.fillRect(0, 0, 2048, 128);
  c.fillStyle = '#e6e6e6'; c.font = '600 46px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const f = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16', '22'];
  for (let k = 0; k < 2; k++) f.forEach((m, i) => {
    const x = 60 + (i + k * f.length) * 113;
    c.fillText(m, x, 74); c.fillRect(x - 2, 10, 4, 24);
  });
});

// Kinoplyonka: perforatsiya + kadrlar (alpha teshiklar bilan)
export const filmTex = () => make('film', 256, 2048, (c) => {
  c.fillStyle = '#14100c'; c.fillRect(0, 0, 256, 2048);
  const frames = 8, fh = 2048 / frames;
  for (let i = 0; i < frames; i++) {
    const y = i * fh;
    const x0 = 40, w = 176, h = fh - 26;
    const g = c.createLinearGradient(0, y, 0, y + h);
    const hue = 250 + hash(i * 3) * 40;
    g.addColorStop(0, `hsl(${hue},25%,${18 + hash(i) * 20}%)`);
    g.addColorStop(1, `hsl(${hue - 20},30%,${6 + hash(i + 9) * 10}%)`);
    c.fillStyle = g; c.fillRect(x0, y + 13, w, h);
    // abstrakt siluetlar: tog', ufq, odam
    c.fillStyle = 'rgba(0,0,0,0.75)';
    c.beginPath(); c.moveTo(x0, y + 13 + h);
    for (let k = 0; k <= 8; k++) c.lineTo(x0 + (w * k) / 8, y + 13 + h * (0.55 + 0.3 * hash(i * 10 + k)));
    c.lineTo(x0 + w, y + 13 + h); c.fill();
    if (i % 2 === 0) {
      c.fillStyle = 'rgba(255,240,220,0.35)';
      c.beginPath(); c.arc(x0 + w * (0.3 + 0.4 * hash(i + 4)), y + 13 + h * 0.3, 14, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = 'rgba(255,220,180,0.15)'; c.lineWidth = 2; c.strokeRect(x0, y + 13, w, h);
  }
  // perforatsiya teshiklari — shaffof
  c.globalCompositeOperation = 'destination-out';
  for (let y = 10; y < 2048; y += 32) {
    c.fillRect(10, y, 18, 18); c.fillRect(228, y, 18, 18);
  }
  c.globalCompositeOperation = 'source-over';
});

// Xlopushka chiziqlari
export const stripesTex = () => make('stripes', 1024, 128, (c) => {
  c.fillStyle = '#0c0c0c'; c.fillRect(0, 0, 1024, 128);
  c.fillStyle = '#efefef';
  for (let x = -128; x < 1100; x += 128) {
    c.beginPath(); c.moveTo(x, 128); c.lineTo(x + 64, 128); c.lineTo(x + 128, 0); c.lineTo(x + 64, 0); c.fill();
  }
});

// Xlopushka taxtasi: bo'r yozuvlari
export const slateTex = (prod: string, director: string, cam: string) => make('slate' + prod + director + cam, 1024, 768, (c) => {
  c.fillStyle = '#121214'; c.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 4000; i++) { // bo'r changi
    c.fillStyle = `rgba(255,255,255,${hash(i) * 0.05})`;
    c.fillRect(hash(i * 2) * 1024, hash(i * 3) * 768, 2 + hash(i * 5) * 4, 1 + hash(i * 7) * 3);
  }
  c.strokeStyle = 'rgba(235,235,235,0.85)'; c.lineWidth = 5;
  const line = (x1: number, y1: number, x2: number, y2: number) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  line(30, 190, 994, 190); line(30, 400, 994, 400); line(30, 590, 994, 590);
  line(350, 190, 350, 400); line(672, 190, 672, 400); line(512, 590, 512, 740);
  c.fillStyle = 'rgba(235,235,235,0.8)'; c.font = '600 30px Arial'; c.textBaseline = 'top';
  c.fillText('PROD.', 40, 30); c.fillText('ROLL', 40, 205); c.fillText('SCENE', 365, 205); c.fillText('TAKE', 687, 205);
  c.fillText('OPERATOR', 40, 415); c.fillText('CAMERA', 40, 605); c.fillText('DATE', 527, 605);
  c.fillStyle = 'rgba(250,250,250,0.95)';
  c.font = '700 110px Georgia'; c.fillText(prod, 190, 50);
  c.font = '700 120px Georgia'; c.fillText('01', 120, 260); c.fillText('01', 440, 260); c.fillText('01', 770, 260);
  let fs = 92; c.font = `700 ${fs}px Georgia`; while (c.measureText(director).width > 900 && fs > 30) { fs -= 4; c.font = `700 ${fs}px Georgia`; } c.fillText(director, 60, 465 + (92 - fs) / 2);
  c.font = '700 76px Georgia'; c.fillText(cam, 60, 650); c.fillText('2026', 640, 650);
});

// Kamera korpusidagi logotip
export const logoTex = (txt: string) => make('logo' + txt, 512, 128, (c) => {
  c.clearRect(0, 0, 512, 128);
  c.fillStyle = 'rgba(235,235,240,0.9)'; c.font = '700 64px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(txt, 256, 68);
});
