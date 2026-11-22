import React from 'react';
import { C, INK_W } from '../lib/brand';
import { noise1 } from '../lib/motion';

/** Flat banded sky (cel bands, no gradients). bands: [color, fromY] top -> bottom. */
export const Sky: React.FC<{ bands: [string, number][]; w?: number; x0?: number }> = ({ bands, w = 5200, x0 = -1600 }) => (
  <g>
    {bands.map(([col, y], i) => {
      const yEnd = i < bands.length - 1 ? bands[i + 1][1] : 1400;
      return <rect key={i} x={x0} y={y - (i === 0 ? 1600 : 0)} width={w} height={yEnd - y + (i === 0 ? 1600 : 0) + 1} fill={col} />;
    })}
  </g>
);

export const DUSK: [string, number][] = [
  [C.duskTop, -400],
  [C.duskMid, 330],
  [C.duskLow, 520],
];
export const DAY: [string, number][] = [
  [C.haze, -400],
  [C.limestone, 600],
];

/**
 * The Great Pyramid in a 3/4 view: lit left face + shaded right face, course lines.
 * built 0..1 truncates it (flat working platform on top).
 */
export const Pyramid: React.FC<{
  cx: number;
  gy: number;
  half: number;
  h?: number;
  built?: number;
  lit?: string;
  shade?: string;
  courses?: number;
  ridge?: number; // x offset of the front corner (0.0..0.5 of half)
  outline?: boolean;
  courseOpacity?: number;
  ink?: number;
}> = ({ cx, gy, half, h = half * 1.272, built = 1, lit = C.limestone, shade = C.limestoneShade, courses = 26, ridge = 0.22, outline = true, courseOpacity = 0.28, ink = INK_W }) => {
  const L = [cx - half, gy];
  const R = [cx + half, gy];
  const Fc = [cx + half * ridge, gy];
  const A = [cx + half * ridge * 0.35, gy - h];
  const f = Math.max(0.0001, Math.min(1, built));
  const at = (P: number[], k: number) => [P[0] + (A[0] - P[0]) * k, P[1] + (A[1] - P[1]) * k];
  const Lt = at(L, f);
  const Rt = at(R, f);
  const Ft = at(Fc, f);
  const pts = (a: number[][]) => a.map((p) => p.join(',')).join(' ');
  const lines: React.ReactNode[] = [];
  const n = Math.round(courses * f);
  for (let i = 1; i <= n; i++) {
    const k = i / courses;
    if (k >= f - 1e-6) break;
    const l = at(L, k);
    const fr = at(Fc, k);
    const r = at(R, k);
    lines.push(<polyline key={i} points={pts([l, fr, r])} fill="none" stroke={C.ink} strokeWidth={1.6} opacity={courseOpacity} />);
  }
  return (
    <g>
      <polygon points={pts([L, Fc, Ft, Lt])} fill={lit} />
      <polygon points={pts([Fc, R, Rt, Ft])} fill={shade} />
      {lines}
      {f < 0.999 && <polygon points={pts([Lt, Ft, Rt, [Rt[0] - (Rt[0] - Lt[0]) * 0.5, Lt[1] - (Ft[1] - Lt[1]) * 0.0 - 6]])} fill={C.casing} opacity={0.9} />}
      {outline && <polygon points={f < 0.999 ? pts([L, Fc, R, Rt, Ft, Lt]) : pts([L, Fc, R, A])} fill="none" stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />}
      {outline && <polyline points={pts([Fc, Ft])} fill="none" stroke={C.ink} strokeWidth={ink * 0.75} />}
    </g>
  );
};

/** Pyramid geometry helpers (shared by scenes that place things on its faces). */
export const pyrGeom = (cx: number, gy: number, half: number, h = half * 1.272, ridge = 0.22) => {
  const A = [cx + half * ridge * 0.35, gy - h];
  return {
    A,
    L: [cx - half, gy],
    R: [cx + half, gy],
    F: [cx + half * ridge, gy],
    h,
  };
};

/** Sun disc with its glow (glow allowed only on the sun and the torch). */
export const Sun: React.FC<{ x: number; y: number; r: number; color?: string; glow?: number }> = ({ x, y, r, color = C.duskLow, glow = 1 }) => (
  <g>
    <defs>
      <radialGradient id="sunGlow">
        <stop offset="0%" stopColor={color} stopOpacity={0.55 * glow} />
        <stop offset="45%" stopColor={color} stopOpacity={0.22 * glow} />
        <stop offset="100%" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r * 3.2} fill="url(#sunGlow)" />
    <circle cx={x} cy={y} r={r} fill={color} />
    <circle cx={x - r * 0.18} cy={y - r * 0.18} r={r * 0.72} fill="#FAC77E" opacity={0.6} />
  </g>
);

/** Flame: three nested tongues, seeded flicker. Glow included. */
export const Flame: React.FC<{ x: number; y: number; s?: number; t: number; glow?: number }> = ({ x, y, s = 1, t, glow = 1 }) => {
  const k = (i: number, a: number) => noise1(t * 7.3 + i * 3.1, `fl${i}`) * a;
  const tongue = (hgt: number, wid: number, i: number) => {
    const sw = k(i, 9);
    const tip = k(i + 10, 12);
    const hh = hgt * (1 + k(i + 20, 0.12));
    return `M${-wid} 0 C${-wid * 1.1} ${-hgt * 0.45} ${-wid * 0.3 + sw} ${-hh * 0.7} ${tip} ${-hh} C${wid * 0.3 + sw} ${-hh * 0.7} ${wid * 1.1} ${-hgt * 0.45} ${wid} 0 Q0 ${wid * 0.55} ${-wid} 0 Z`;
  };
  const gl = 0.85 + 0.15 * noise1(t * 9, 'glow');
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        <radialGradient id="torchGlow">
          <stop offset="0%" stopColor={C.duskLow} stopOpacity={0.5 * glow * gl} />
          <stop offset="40%" stopColor={C.accent} stopOpacity={0.18 * glow * gl} />
          <stop offset="100%" stopColor={C.accent} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={-40} r={420} fill="url(#torchGlow)" />
      <path d={tongue(120, 34, 1)} fill={C.accent} stroke={C.ink} strokeWidth={INK_W / s} strokeLinejoin="round" />
      <path d={tongue(86, 22, 2)} fill={C.duskLow} />
      <path d={tongue(48, 12, 3)} fill={C.casing} />
    </g>
  );
};

/** Torch on a pole: bowl at (x, y), pole down to ground gy. */
export const Torch: React.FC<{ x: number; y: number; gy: number; t: number }> = ({ x, y, gy, t }) => (
  <g>
    <ellipse cx={x} cy={gy} rx={40} ry={8} fill={C.ink} opacity={0.35} />
    <rect x={x - 9} y={y} width={18} height={gy - y} fill={C.wood} stroke={C.ink} strokeWidth={INK_W} />
    <rect x={x - 9} y={y} width={7} height={gy - y} fill={C.woodShade} />
    <path d={`M${x - 46} ${y - 30} L${x + 46} ${y - 30} L${x + 30} ${y + 8} L${x - 30} ${y + 8} Z`} fill={C.woodShade} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
    <Flame x={x} y={y - 30} t={t} />
  </g>
);

/** Ground plane from y to below the frame, with a soft horizon line. */
export const Ground: React.FC<{ y: number; color?: string; shade?: string; x0?: number; w?: number }> = ({ y, color = C.sand, shade, x0 = -2000, w = 7000 }) => (
  <g>
    <rect x={x0} y={y} width={w} height={1600} fill={color} />
    {shade && <rect x={x0} y={y} width={w} height={10} fill={shade} />}
  </g>
);

/** A dune ridge silhouette (deterministic). */
export const Dunes: React.FC<{ y: number; amp: number; color: string; seed: string; x0?: number; w?: number }> = ({ y, amp, color, seed, x0 = -1600, w = 5600 }) => {
  const pts: string[] = [];
  for (let x = x0; x <= x0 + w; x += 80) {
    const v = noise1(x / 520, seed) * amp + noise1(x / 190, seed + 'b') * amp * 0.25;
    pts.push(`${x},${(y + v).toFixed(1)}`);
  }
  return <polygon points={`${x0},1500 ${pts.join(' ')} ${x0 + w},1500`} fill={color} />;
};

/** Stone block (front + top + side faces), origin bottom-left. */
export const Block: React.FC<{ x: number; y: number; w: number; h: number; d?: number; color?: string; top?: string; side?: string; ink?: number }> = ({ x, y, w, h, d = 0.28, color = C.limestone, top = C.casing, side = C.limestoneShade, ink = INK_W }) => {
  const dx = w * d * 0.6;
  const dy = h * d;
  return (
    <g>
      <polygon points={`${x},${y - h} ${x + dx},${y - h - dy} ${x + w + dx},${y - h - dy} ${x + w},${y - h}`} fill={top} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
      <polygon points={`${x + w},${y} ${x + w},${y - h} ${x + w + dx},${y - h - dy} ${x + w + dx},${y - dy}`} fill={side} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
      <rect x={x} y={y - h} width={w} height={h} fill={color} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
    </g>
  );
};

/** Soft contact shadow. */
export const Shadow: React.FC<{ x: number; y: number; rx: number; ry?: number; o?: number }> = ({ x, y, rx, ry = rx * 0.18, o = 0.22 }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={C.ink} opacity={o} />;
