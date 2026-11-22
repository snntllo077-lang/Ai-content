import { Easing, random, spring } from 'remotion';
import { FPS } from './brand';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const inv = (a: number, b: number, v: number) => clamp((v - a) / (b - a));

// Named curves (cubic-bezier).
export const ease = {
  outExpo: Easing.bezier(0.16, 1, 0.3, 1),
  outQuint: Easing.bezier(0.22, 1, 0.36, 1),
  inOutQuart: Easing.bezier(0.76, 0, 0.24, 1),
  inExpo: Easing.bezier(0.7, 0, 0.84, 0),
  in: Easing.bezier(0.55, 0, 1, 0.45),
  outBack: Easing.bezier(0.34, 1.56, 0.64, 1),
  inOutSine: (x: number) => -(Math.cos(Math.PI * x) - 1) / 2,
};

export const F = (frames: number) => frames / FPS; // frames -> seconds

/** Progress 0..1 of a move that starts at t0 and lasts dur seconds. */
export const prog = (t: number, t0: number, dur: number, curve: (x: number) => number = ease.inOutQuart) =>
  curve(clamp((t - t0) / dur));

/** Entrance (ease-out-expo, 18 frames) and exit (ease-in, 10 frames) envelope. */
export const inOut = (t: number, tIn: number, tOut: number) => {
  const a = ease.outExpo(clamp((t - tIn) / F(18)));
  const b = 1 - ease.in(clamp((t - tOut) / F(10)));
  return Math.min(a, b);
};

// Springs: damping ratio z = damping / (2 sqrt(k m)).  k = 170, m = 1.
const K = 170;
const dampingFor = (z: number) => z * 2 * Math.sqrt(K);
export const SPRING_OBJECT = { stiffness: K, mass: 1, damping: dampingFor(0.6), overshootClamping: false };
export const SPRING_TEXT = { stiffness: K, mass: 1, damping: dampingFor(1.0), overshootClamping: true };

/** Spring value 0 -> 1 (may overshoot) starting at time t0 (seconds). */
export const springAt = (t: number, t0: number, kind: 'object' | 'text' = 'object') => {
  const frame = Math.round((t - t0) * FPS);
  if (frame <= 0) return 0;
  return spring({ frame, fps: FPS, config: kind === 'object' ? SPRING_OBJECT : SPRING_TEXT });
};

/** Seeded random in [0,1). */
export const rnd = (seed: string | number) => random(`giza-${seed}`);
export const rndRange = (seed: string | number, a: number, b: number) => a + (b - a) * rnd(seed);

/** Smooth 1D value noise (seeded), roughly -1..1. */
export const noise1 = (x: number, seed: string | number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = rnd(`${seed}:${i}`) * 2 - 1;
  const b = rnd(`${seed}:${i + 1}`) * 2 - 1;
  return a + (b - a) * u;
};

/** Squash & stretch for a landing at tLand: returns [sx, sy]. 1.2 x 0.8 then spring back. */
export const squash = (t: number, tLand: number): [number, number] => {
  const d = t - tLand;
  if (d < 0) return [1, 1];
  if (d < F(3)) return [1.2, 0.8];
  const s = springAt(t, tLand + F(3));
  return [1.2 - 0.2 * s, 0.8 + 0.2 * s];
};

/** Anticipation: small opposite wind-up over 5 frames before t. Returns 0..1..0 bump. */
export const anticip = (t: number, tHit: number) => {
  const d = (t - (tHit - F(6))) / F(6);
  if (d < 0 || d > 1) return 0;
  return Math.sin(d * Math.PI * 0.5);
};
