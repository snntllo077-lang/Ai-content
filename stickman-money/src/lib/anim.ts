import { Easing, interpolate } from 'remotion';
import timeline from '../generated/timeline.json';

export const FPS = 30;
export const TL = timeline as Timeline;
export type Line = { text: string; t0: number; t1: number };
export type SceneT = { id: string; chapter: string; t0: number; t1: number; lines: Line[]; title_t0?: number };
export type Timeline = { fps: number; duration: number; scenes: SceneT[] };

export const ease = Easing.bezier(0.45, 0, 0.25, 1);
export const easeOut = Easing.bezier(0.2, 0.7, 0.3, 1);
export const easeIn = Easing.bezier(0.6, 0, 0.9, 0.4);
export const back = Easing.bezier(0.3, 1.5, 0.5, 1);

/** Clamped eased tween of a number between two frames. */
export const tw = (f: number, f0: number, f1: number, v0: number, v1: number, e = ease) =>
  f1 <= f0 ? (f >= f1 ? v1 : v0) : interpolate(f, [f0, f1], [v0, v1], { easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

/** Piecewise eased keyframes: [[frame, value], ...]. */
export const keys = (f: number, k: [number, number][], e = ease) => {
  if (f <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (f <= k[i][0]) return tw(f, k[i - 1][0], k[i][0], k[i - 1][1], k[i][1], e);
  return k[k.length - 1][1];
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Deterministic noise in [-1, 1]. */
export const noise = (x: number, seed = 0) => {
  const s = (n: number) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  const i = Math.floor(x), fr = x - i, u = fr * fr * (3 - 2 * fr);
  return s(i) * (1 - u) + s(i + 1) * u;
};
export const rand = (n: number, seed = 0) => { const v = Math.sin(n * 91.7 + seed * 47.3) * 15731.743; return v - Math.floor(v); };

/** Scene helper: frame times of narration lines, relative to the scene start. */
export const sceneClock = (sc: SceneT) => {
  const L = (i: number) => Math.round((sc.lines[Math.min(i, sc.lines.length - 1)].t0 - sc.t0) * FPS);
  const E = (i: number) => Math.round((sc.lines[Math.min(i, sc.lines.length - 1)].t1 - sc.t0) * FPS);
  const D = Math.round((sc.t1 - sc.t0) * FPS);
  return { L, E, D };
};

/** Pick the active shot: list of [startFrame, render(localFrame, shotLength)]. */
export const shot = (f: number, list: [number, (lf: number, len: number) => JSX.Element][], end: number) => {
  let idx = 0;
  for (let i = 0; i < list.length; i++) if (f >= list[i][0]) idx = i;
  const s = list[idx][0];
  const e = idx + 1 < list.length ? list[idx + 1][0] : end;
  return list[idx][1](f - s, e - s);
};
