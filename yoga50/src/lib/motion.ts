import { Easing, interpolate } from 'remotion';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const ease = Easing.bezier(0.33, 0, 0.2, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeIn = Easing.bezier(0.5, 0, 0.9, 0.4);
/** 0→1 between t0 and t1 (seconds), eased. */
export const prog = (t: number, t0: number, t1: number, e = ease) => interpolate(t, [t0, t1], [0, 1], { ...clamp, easing: e });
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const spring1 = (t: number, t0: number, d = 0.45) => {
  const k = Math.max(0, (t - t0) / d);
  if (k <= 0) return 0;
  return 1 - Math.exp(-5 * k) * Math.cos(9 * k);
};
/** Overshoot pop: 0→1 with a little bounce. */
export const pop = (t: number, t0: number, d = 0.45) => spring1(t, t0, d);
let seedCache = new Map<string, number>();
export const rnd = (key: string) => {
  const c = seedCache.get(key);
  if (c !== undefined) return c;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  const v = ((h >>> 0) % 100000) / 100000;
  if (seedCache.size > 50000) seedCache = new Map();
  seedCache.set(key, v);
  return v;
};
/** Smooth deterministic noise in [-1, 1]. */
export const wobble = (t: number, speed = 1, seed = 0) =>
  Math.sin(t * 2.1 * speed + seed) * 0.6 + Math.sin(t * 3.7 * speed + seed * 1.7) * 0.4;
/** Directional blur right after a hard cut inside a scene (reads as a fast whip). */
export const cutBlur = (t: number, tc: number) => (t >= tc ? 18 * (1 - Math.min(1, (t - tc) / 0.14)) : 0);
/** Fast attack, smooth decay: used for word-synced camera punches. */
export const bump = (x: number) => (x < 0 ? 0 : x < 0.07 ? x / 0.07 : Math.exp(-(x - 0.07) * 6));
