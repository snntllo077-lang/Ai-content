import React from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { FONT } from '../lib/brand';
import WORDS from './words.json';

export const P_W = 1080;
export const P_H = 1920;
export const P_FPS = 60;
export const OFF = 0.3; // narration starts 0.3 s in
export const P_FRAMES = Math.round(70.6 * P_FPS);

export const C = {
  ink: '#FFFFFF',
  hot: '#FFE14D', // signal yellow
  red: '#FF3B5C',
  cyan: '#3DF2FF',
  lime: '#B6FF3D',
  dark: '#07080C',
};

export const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const back = Easing.bezier(0.34, 1.56, 0.64, 1);
export const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const rise = (t: number, a: number, d = 0.35, e = ease) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: e });
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// Pop-in with overshoot.
export const pop = (t: number, a: number, d = 0.32) => {
  const p = rise(t, a, d, back);
  return { opacity: Math.min(1, rise(t, a, 0.12)), transform: `scale(${mix(0.4, 1, p)})` };
};
// Decaying shake after an impact.
export const shake = (t: number, at: number, amp = 18) => {
  const k = t - at;
  if (k < 0 || k > 0.4) return { x: 0, y: 0 };
  const a = amp * Math.exp(-k * 12);
  return { x: Math.sin(k * 95) * a, y: Math.cos(k * 77) * a * 0.7 };
};

export const Txt: React.FC<{ size: number; color?: string; weight?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ size, color = C.ink, weight = 900, style, children }) => (
  <div style={{ fontFamily: FONT, fontWeight: weight, fontSize: size, color, lineHeight: 0.98, textAlign: 'center', letterSpacing: -1, textTransform: 'uppercase', ...style }}>{children}</div>
);

export const Center: React.FC<{ top: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ top, style, children }) => (
  <div style={{ position: 'absolute', top, left: 0, width: P_W, display: 'flex', justifyContent: 'center', ...style }}>{children}</div>
);

// ---------- backgrounds ----------
export type Era = { a: string; b: string; ray: string };
export const Bg: React.FC<{ t: number; era: Era; spin?: number }> = ({ t, era, spin = 6 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${era.a} 0%, ${era.b} 72%)`, overflow: 'hidden' }}>
    <div
      style={{
        position: 'absolute',
        left: P_W / 2 - 1500,
        top: 800 - 1500,
        width: 3000,
        height: 3000,
        background: `repeating-conic-gradient(from ${t * spin}deg, ${era.ray} 0deg 7deg, rgba(0,0,0,0) 7deg 18deg)`,
        maskImage: 'radial-gradient(circle, black 0%, transparent 55%)',
        WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 55%)',
      }}
    />
    <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.10) 1.6px, transparent 2px)', backgroundSize: '34px 34px', backgroundPosition: `0 ${(t * 40) % 34}px` }} />
  </AbsoluteFill>
);

// A shot: hard cut in with a whip or a punch-in, a constant push while on screen.
export type Enter = 'whipL' | 'whipR' | 'whipU' | 'punch' | 'cut';
export const Shot: React.FC<{ t: number; from: number; to: number; enter?: Enter; push?: number; children: React.ReactNode }> = ({ t, from, to, enter = 'punch', push = 0.07, children }) => {
  if (t < from || t >= to) return null;
  const p = rise(t, from, 0.24);
  const z = 1 + push * ((t - from) / Math.max(0.5, to - from));
  let tf = '';
  let blur = 0;
  if (enter === 'whipL' || enter === 'whipR') {
    const s = enter === 'whipL' ? 1 : -1;
    tf = `translateX(${(1 - p) * s * 900}px)`;
    blur = (1 - p) * 40;
  } else if (enter === 'whipU') {
    tf = `translateY(${(1 - p) * 1400}px)`;
    blur = (1 - p) * 40;
  } else if (enter === 'punch') {
    tf = `scale(${mix(1.35, 1, p)})`;
    blur = (1 - p) * 14;
  }
  return (
    <AbsoluteFill style={{ transform: `${tf} scale(${z})`, filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined }}>{children}</AbsoluteFill>
  );
};

export const Flash: React.FC<{ t: number; at: number[] }> = ({ t, at }) => {
  let o = 0;
  for (const a of at) if (t >= a && t < a + 0.2) o = Math.max(o, 0.75 * Math.exp(-(t - a) * 22));
  return o > 0.01 ? <AbsoluteFill style={{ background: '#fff', opacity: o, mixBlendMode: 'screen' }} /> : null;
};

// ---------- odometer ----------
const DIG_H = 1.0; // in em
const Digit: React.FC<{ from: number; to: number; p: number; spins: number }> = ({ from, to, p, spins }) => {
  const roll = ((to - from + 10) % 10) + spins * 10;
  const pos = (from + roll * p) % 10;
  return (
    <span style={{ display: 'inline-block', height: `${DIG_H}em`, overflow: 'hidden', verticalAlign: 'top' }}>
      <span style={{ display: 'block', transform: `translateY(${-pos * DIG_H}em)` }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => (
          <span key={i} style={{ display: 'block', height: `${DIG_H}em`, lineHeight: `${DIG_H}em` }}>
            {d}
          </span>
        ))}
      </span>
    </span>
  );
};
export const Odometer: React.FC<{ from: number; to: number; p: number; style?: React.CSSProperties }> = ({ from, to, p, style }) => {
  const a = String(from).padStart(4, '0');
  const b = String(to).padStart(4, '0');
  return (
    <div style={{ fontFamily: FONT, fontWeight: 900, fontVariantNumeric: 'tabular-nums', display: 'flex', justifyContent: 'center', ...style }}>
      {b.split('').map((d, i) => (
        <Digit key={i} from={+a[i]} to={+d} p={p} spins={a[i] === d ? 0 : 3 - i > 0 ? 1 : 1} />
      ))}
    </div>
  );
};

// ---------- captions ----------
export type W = { w: string; s: number; e: number };
export const words = WORDS as W[];
const chunkCache = new Map<W[], W[][]>();
const chunksOf = (ws: W[]): W[][] => {
  const hit = chunkCache.get(ws);
  if (hit) return hit;
  const out: W[][] = [];
  let cur: W[] = [];
  ws.forEach((w, i) => {
    cur.push(w);
    const next = ws[i + 1];
    const brk = /[.,?!…:”]$/.test(w.w) || cur.length >= 3 || !next || next.s - w.e > 0.25;
    if (brk) {
      out.push(cur);
      cur = [];
    }
  });
  chunkCache.set(ws, out);
  return out;
};
const isYear = (s: string) => /^\d{4}[.!]?$/.test(s);

export const Captions: React.FC<{ t: number; hideAt?: [number, number][]; ws?: W[]; hot?: string }> = ({ t, hideAt = [], ws = words, hot = C.hot }) => {
  const CHUNKS = chunksOf(ws);
  if (hideAt.some(([a, b]) => t >= a && t < b)) return null;
  const idx = CHUNKS.findIndex((c, i) => {
    const end = CHUNKS[i + 1] ? CHUNKS[i + 1][0].s : c[c.length - 1].e + 0.5;
    return t >= c[0].s - 0.04 && t < end - 0.04;
  });
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  if (chunk.length === 1 && isYear(chunk[0].w)) return null; // the year slam already says it
  return (
    <div style={{ position: 'absolute', top: 1440, left: 50, right: 50, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '4px 24px' }}>
      {chunk.map((w, i) => {
        const on = t >= w.s - 0.03;
        const p = rise(t, w.s - 0.05, 0.16, back);
        const txt = w.w.replace(/\.\.\.$/, '…').replace(/[“”]/g, '');
        return (
          <span
            key={i}
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 84,
              lineHeight: 1.05,
              color: on ? hot : C.ink,
              transform: `scale(${on ? mix(1.18, 1, p) : 1}) rotate(${on ? mix(-3, 0, p) : 0}deg)`,
              display: 'inline-block',
              textShadow: '0 7px 0 rgba(0,0,0,0.85), 0 0 30px rgba(0,0,0,0.7)',
              WebkitTextStroke: '4px rgba(0,0,0,0.85)',
              paintOrder: 'stroke fill',
              textTransform: 'uppercase',
            }}
          >
            {txt}
          </span>
        );
      })}
    </div>
  );
};

export const Vignette: React.FC = () => <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)' }} />;
