import React from 'react';
import { talkAt } from './chars';
import { Shot } from './timing';

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeInOut = (x: number) => {
  const k = clamp(x);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

/** 0 → overshoot → 1 pop (scale), starting at t0. */
export const pop = (t: number, t0: number, d = 0.32) => {
  const x = (t - t0) / d;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 + Math.sin(x * Math.PI * 1.25) * 0.3 * (1 - x) - Math.pow(1 - x, 3);
};

/** Damped oscillation after t0, for shakes and wobbles. */
export const wob = (t: number, t0: number, freq = 18, decay = 5) => (t < t0 ? 0 : Math.sin((t - t0) * freq) * Math.exp(-(t - t0) * decay));

/** Small jump (px, negative = up) at t0. */
export const hop = (t: number, t0: number, h = 60, d = 0.32) => {
  const x = (t - t0) / d;
  return x <= 0 || x >= 1 ? 0 : -h * Math.sin(x * Math.PI);
};

export type Ctx = {
  t: number;
  dur: number;
  shot: Shot;
  cue: (id: string) => number;
  w: (word: string) => number; // start time of a word
  talk: number; // mouth openness for the shot's speaker
};

export const makeCtx = (shot: Shot, t: number): Ctx => ({
  t,
  dur: shot.dur,
  shot,
  cue: (id) => {
    const v = shot.cues[id];
    if (v === undefined) throw new Error(`${shot.id}: no cue ${id}`);
    return v;
  },
  w: (word) => {
    const hit = shot.words.find((x) => x.w.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase());
    if (!hit) throw new Error(`${shot.id}: no word ${word}`);
    return hit.t0;
  },
  talk: talkAt(t, shot.words),
});

/** Camera: zoom around a focus point, plus pan/rotation/shake. */
export const Cam: React.FC<{ z?: number; fx?: number; fy?: number; x?: number; y?: number; rot?: number; children: React.ReactNode }> = ({ z = 1, fx = 540, fy = 960, x = 0, y = 0, rot = 0, children }) => (
  <g transform={`translate(${540 + x},${960 + y}) rotate(${rot}) scale(${z}) translate(${-fx},${-fy})`}>{children}</g>
);

export const Wash: React.FC<{ o?: number; color?: string }> = ({ o = 0.3, color = '#FFFFFF' }) => <rect x={-2000} y={-2000} width={5080} height={5920} fill={color} opacity={o} />;
