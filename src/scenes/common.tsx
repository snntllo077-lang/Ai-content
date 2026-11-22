import React from 'react';
import { C } from '../lib/brand';
import { clamp, rnd } from '../lib/motion';

/** Fixed stars (static, no drift, no twinkle). */
export const Stars: React.FC<{ n?: number; seed: string; yMax?: number; x0?: number; w?: number }> = ({ n = 60, seed, yMax = 520, x0 = -400, w = 2800 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => (
      <circle key={i} cx={x0 + rnd(`${seed}x${i}`) * w} cy={-200 + rnd(`${seed}y${i}`) * (yMax + 200)} r={1.2 + rnd(`${seed}r${i}`) * 1.8} fill={C.casing} opacity={0.35 + rnd(`${seed}o${i}`) * 0.5} />
    ))}
  </g>
);

/** Monotone cubic interpolation through (t, v) keys — continuous velocity, no overshoot. */
export const monotone = (keys: [number, number][]) => {
  const n = keys.length;
  const xs = keys.map((k) => k[0]);
  const ys = keys.map((k) => k[1]);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  const m: number[] = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const tau = 3 / Math.sqrt(s);
      m[i] = tau * a * d[i];
      m[i + 1] = tau * b * d[i];
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0] + m[0] * (x - xs[0]);
    if (x >= xs[n - 1]) return ys[n - 1] + m[n - 1] * (x - xs[n - 1]);
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const tt = (x - xs[i]) / h;
    const t2 = tt * tt;
    const t3 = t2 * tt;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + tt) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
};

export const mix = (a: string, b: string, p: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const q = clamp(p);
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * q).toString(16).padStart(2, '0')).join('')}`;
};

/** Iso projection (30°): world x right-back, y left-back, z up -> screen. */
export const iso = (ox: number, oy: number, k = 1) => (x: number, y: number, z: number): [number, number] => [ox + (x - y) * 0.866 * k, oy + (x + y) * 0.5 * k - z * k];

export const ptsStr = (pts: [number, number][]) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

/** Iso box: returns 3 visible faces (top, left-front, right-front). */
export const IsoBox: React.FC<{
  P: (x: number, y: number, z: number) => [number, number];
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  top?: string;
  left?: string;
  right?: string;
  ink?: number;
}> = ({ P, x, y, z, w, d, h, top = C.casing, left = C.limestone, right = C.limestoneShade, ink = 3 }) => {
  const t = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
  const l = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
  const r = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
  return (
    <g stroke={C.ink} strokeWidth={ink} strokeLinejoin="round">
      <polygon points={ptsStr(l)} fill={left} />
      <polygon points={ptsStr(r)} fill={right} />
      <polygon points={ptsStr(t)} fill={top} />
    </g>
  );
};

/** Sample a polyline by fraction of its length. */
export const polyAt = (pts: [number, number][], f: number): { p: [number, number]; ang: number } => {
  const seg: number[] = [];
  let tot = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    seg.push(l);
    tot += l;
  }
  let target = clamp(f) * tot;
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? target / seg[i] : 0;
      const a = pts[i];
      const b = pts[i + 1];
      return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    target -= seg[i];
  }
  return { p: pts[pts.length - 1], ang: 0 };
};

/** Catmull-Rom spline through control points, sampled. */
export const spline = (ctrl: [number, number][], per = 12): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
};
