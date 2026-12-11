import { Easing, random } from 'remotion';
import { FPS } from './brand';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export const ease = {
  outExpo: Easing.bezier(0.16, 1, 0.3, 1),
  outQuint: Easing.bezier(0.22, 1, 0.36, 1),
  outCubic: Easing.bezier(0.33, 1, 0.68, 1),
  inOutQuart: Easing.bezier(0.76, 0, 0.24, 1),
  inOutSine: (x: number) => -(Math.cos(Math.PI * x) - 1) / 2,
  in: Easing.bezier(0.55, 0, 1, 0.45),
};

/** 0..1 progress of a move starting at t0 (s) lasting dur (s). */
export const prog = (t: number, t0: number, dur: number, curve: (x: number) => number = ease.inOutQuart) =>
  curve(clamp((t - t0) / dur));

/** Text envelope: in 0.4 s (ease-out-expo), out 0.25 s. Text never moves while read. */
export const textEnv = (t: number, tIn: number, tOut: number) =>
  Math.min(ease.outExpo(clamp((t - tIn) / 0.4)), 1 - ease.in(clamp((t - (tOut - 0.25)) / 0.25)));

export const sec = (frame: number) => frame / FPS;

/** Seeded random in [0,1). */
export const rnd = (seed: string | number) => random(`mirrowl-${seed}`);

/** Smooth 1D value noise, about -1..1. */
export const noise1 = (x: number, seed: string | number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = rnd(`${seed}:${i}`) * 2 - 1;
  const b = rnd(`${seed}:${i + 1}`) * 2 - 1;
  return a + (b - a) * u;
};
