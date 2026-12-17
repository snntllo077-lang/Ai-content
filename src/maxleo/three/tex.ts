// Procedural, seeded canvas textures (no image assets): planks, concrete, brick, grass…
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();
const rand = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const make = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, repeat: [number, number] = [1, 1], color = true) => {
  const k = `${key}:${repeat.join('x')}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c, rand(key.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 2147483647 || 1));
  const t = new THREE.CanvasTexture(cv);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  cache.set(k, t);
  return t;
};

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

export const planks = (base = '#B07A4A', rep: [number, number] = [1, 1], vertical = false) =>
  make(`planks${base}${vertical}`, 512, 512, (c, r) => {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const f = 0.82 + r() * 0.3;
      c.fillStyle = shade(base, f);
      if (vertical) c.fillRect((i * 512) / n, 0, 512 / n, 512);
      else c.fillRect(0, (i * 512) / n, 512, 512 / n);
      // grain
      c.strokeStyle = shade(base, f * 0.86);
      c.lineWidth = 2;
      for (let g = 0; g < 9; g++) {
        c.beginPath();
        const o = (i * 512) / n + r() * (512 / n);
        if (vertical) {
          c.moveTo(o, 0);
          c.bezierCurveTo(o + r() * 10 - 5, 170, o + r() * 10 - 5, 340, o, 512);
        } else {
          c.moveTo(0, o);
          c.bezierCurveTo(170, o + r() * 10 - 5, 340, o + r() * 10 - 5, 512, o);
        }
        c.stroke();
      }
      c.fillStyle = shade(base, 0.45);
      if (vertical) c.fillRect((i * 512) / n, 0, 4, 512);
      else c.fillRect(0, (i * 512) / n, 512, 4);
      // nails
      c.fillStyle = '#3a3030';
      for (const p of [0.12, 0.88]) {
        if (vertical) c.fillRect((i * 512) / n + 512 / n / 2 - 3, p * 512, 6, 6);
        else c.fillRect(p * 512, (i * 512) / n + 512 / n / 2 - 3, 6, 6);
      }
    }
  }, rep);

export const concrete = (rep: [number, number] = [1, 1]) =>
  make('concrete', 512, 512, (c, r) => {
    c.fillStyle = '#9EA4AE';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${r() > 0.5 ? 255 : 40},${r() > 0.5 ? 255 : 40},${r() > 0.5 ? 255 : 50},${r() * 0.06})`;
      const s = 2 + r() * 10;
      c.fillRect(r() * 512, r() * 512, s, s);
    }
    for (let i = 0; i < 6; i++) {
      const g = c.createRadialGradient(r() * 512, r() * 512, 0, r() * 512, r() * 512, 40 + r() * 80);
      g.addColorStop(0, 'rgba(60,55,60,0.18)');
      g.addColorStop(1, 'rgba(60,55,60,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
    }
    c.strokeStyle = 'rgba(70,72,80,0.5)';
    c.lineWidth = 3;
    c.strokeRect(0, 0, 512, 512);
  }, rep);

export const brick = (rep: [number, number] = [1, 1], base = '#B5543C') =>
  make(`brick${base}`, 512, 512, (c, r) => {
    c.fillStyle = '#CDBBA7';
    c.fillRect(0, 0, 512, 512);
    const bh = 512 / 8;
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? 64 : 0;
      for (let col = -1; col < 4; col++) {
        c.fillStyle = shade(base, 0.8 + r() * 0.35);
        c.fillRect(col * 128 + off + 4, row * bh + 4, 120, bh - 8);
        c.fillStyle = 'rgba(255,255,255,0.08)';
        c.fillRect(col * 128 + off + 4, row * bh + 4, 120, 8);
      }
    }
  }, rep);

export const grass = (rep: [number, number] = [1, 1]) =>
  make('grass', 512, 512, (c, r) => {
    c.fillStyle = '#6FBF4E';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) {
      c.strokeStyle = r() > 0.5 ? 'rgba(60,140,40,0.5)' : 'rgba(150,220,100,0.45)';
      c.lineWidth = 2;
      const x = r() * 512;
      const y = r() * 512;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + r() * 4 - 2, y - 6 - r() * 8);
      c.stroke();
    }
  }, rep);

export const dirt = (rep: [number, number] = [1, 1]) =>
  make('dirt', 512, 512, (c, r) => {
    c.fillStyle = '#C9A06A';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = `rgba(${r() > 0.5 ? 120 : 230},${r() > 0.5 ? 90 : 200},60,${r() * 0.25})`;
      c.beginPath();
      c.arc(r() * 512, r() * 512, 1 + r() * 4, 0, Math.PI * 2);
      c.fill();
    }
  }, rep);

export const pegboard = () =>
  make('peg', 256, 256, (c) => {
    c.fillStyle = '#C59A62';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#7E5D35';
    for (let x = 8; x < 256; x += 16) for (let y = 8; y < 256; y += 16) c.fillRect(x - 2, y - 2, 4, 4);
  }, [2, 1]);

export const label = (text: string, bg = '#FFF8E6', fg = '#E84A3F', w = 512, h = 128) =>
  make(`label:${text}:${bg}:${fg}`, w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1C1A2E';
    c.lineWidth = 10;
    c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = fg;
    c.font = `900 ${Math.round(h * 0.55)}px Montserrat, Arial Black, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 4);
  });

export const skyGrad = (top: string, mid: string, low: string) =>
  make(`sky${top}${mid}${low}`, 16, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, top);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, low);
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 512);
  });

export const blueprint = (kind: 'rocket' | 'tank') =>
  make(`bp${kind}`, 512, 640, (c) => {
    c.fillStyle = '#2E63B8';
    c.fillRect(0, 0, 512, 640);
    c.strokeStyle = 'rgba(160,200,255,0.35)';
    c.lineWidth = 2;
    for (let x = 0; x < 512; x += 32) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 640); c.stroke();
    }
    for (let y = 0; y < 640; y += 32) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke();
    }
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 8;
    c.lineJoin = 'round';
    c.beginPath();
    if (kind === 'rocket') {
      c.moveTo(256, 80); c.quadraticCurveTo(350, 180, 330, 430); c.lineTo(182, 430); c.quadraticCurveTo(162, 180, 256, 80);
      c.moveTo(182, 380); c.lineTo(120, 480); c.lineTo(182, 450);
      c.moveTo(330, 380); c.lineTo(392, 480); c.lineTo(330, 450);
      c.moveTo(220, 440); c.lineTo(256, 520); c.lineTo(292, 440);
      c.stroke();
      c.beginPath(); c.arc(256, 250, 34, 0, Math.PI * 2); c.stroke();
    } else {
      c.moveTo(80, 360); c.lineTo(432, 360); c.lineTo(400, 450); c.lineTo(112, 450); c.closePath();
      c.moveTo(140, 360); c.lineTo(170, 270); c.lineTo(340, 270); c.lineTo(370, 360);
      c.moveTo(320, 300); c.lineTo(480, 270);
      c.stroke();
      for (const x of [150, 220, 290, 360]) { c.beginPath(); c.arc(x, 410, 22, 0, Math.PI * 2); c.stroke(); }
    }
    c.fillStyle = '#FFFFFF';
    c.font = '900 64px Montserrat, Arial Black, sans-serif';
    c.textAlign = 'center';
    c.fillText(kind.toUpperCase(), 256, 600);
  });
