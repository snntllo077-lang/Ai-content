import { Easing, interpolate } from 'remotion';
export const ease = (f: number, r: [number, number], o: [number, number], e: (t: number) => number = Easing.inOut(Easing.cubic)) =>
  interpolate(f, r, o, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e });
export const lin = (f: number, r: number[], o: number[]) =>
  interpolate(f, r, o, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
export const mix3 = (a: number[], b: number[], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
];
export const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// blink: 1 = closed, around given frames
export const blink = (f: number, at: number[]) => Math.max(0, ...at.map((a) => 1 - Math.abs(f - a) / 3));
