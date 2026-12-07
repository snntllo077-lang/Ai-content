import { blendPose, P, Pose } from './Stickman';
import { ease, keys, noise, tw } from '../lib/anim';

const S = Math.sin, C = Math.cos;
const pos = (x: number) => Math.max(0, x);

export const POSE = {
  stand: P(),
  sit: P({ sit: 54, bh: 84, bk: 88, fh: 90, fk: 92, bs: 8, be: 30, fs: 14, fe: 34 }),
  sitType: P({ sit: 54, bh: 84, bk: 88, fh: 90, fk: 92, lean: 8, head: 6, bs: 40, be: 52, fs: 46, fe: 50 }),
  sitSlump: P({ sit: 54, bh: 80, bk: 86, fh: 86, fk: 92, lean: 20, head: 26, bs: 38, be: 18, fs: 44, fe: 16 }),
  sitLean: P({ sit: 54, bh: 84, bk: 88, fh: 90, fk: 92, lean: -6, head: -6, bs: -30, be: 10, fs: 20, fe: 40 }),
  phoneEar: P({ fs: 95, fe: 100, head: 4 }),
  phoneLook: P({ fs: 26, fe: 86, head: 16 }),
  wave: P({ fs: 150, fe: 20 }),
  cheer: P({ bs: 160, be: 10, fs: 165, fe: 10, head: -12 }),
  point: P({ fs: 88, fe: 4 }),
  despair: P({ bs: 150, be: 135, fs: 150, fe: 135, head: 22, lean: 8 }),
  crossed: P({ bs: 14, be: 118, fs: 16, fe: 116, head: -4 }),
  hold: P({ bs: 44, be: 56, fs: 48, fe: 52 }),
  holdLow: P({ bs: 22, be: 40, fs: 26, fe: 38 }),
  hug: P({ bs: 84, be: 38, fs: 82, fe: 44, lean: 6 }),
  shrug: P({ bs: -40, be: 110, fs: 40, fe: 70, head: -6 }),
  handsHips: P({ bs: -26, be: -70, fs: 26, fe: -70 }),
  slump: P({ lean: 10, head: 28, bs: 2, be: 4, fs: 4, fe: 4 }),
  proud: P({ lean: -5, head: -10, bs: -24, be: -60, fs: 24, fe: -60 }),
  reach: P({ fs: 70, fe: 10, lean: 8 }),
  facepalm: P({ fs: 120, fe: 120, head: 18, lean: 6 }),
  carry: P({ bs: 70, be: 80, fs: 74, fe: 76, lean: 4 }),
};
export type PoseName = keyof typeof POSE;

/** Walk cycle: phase in radians. */
export const walk = (ph: number, amp = 1, base: Partial<Pose> = {}): Pose => P({
  lean: 3, head: 2 + S(ph * 2) * 1.5,
  fh: 24 * S(ph) * amp, fk: 6 + 42 * Math.pow(pos(C(ph)), 1.3) * amp,
  bh: -24 * S(ph) * amp, bk: 6 + 42 * Math.pow(pos(-C(ph)), 1.3) * amp,
  fs: -20 * S(ph) * amp, fe: 16 + 10 * pos(-S(ph)),
  bs: 20 * S(ph) * amp, be: 16 + 10 * pos(S(ph)),
  ...base,
});

export const run = (ph: number, amp = 1): Pose => P({
  lean: 15, head: -6,
  fh: 42 * S(ph) * amp, fk: 16 + 88 * Math.pow(pos(C(ph)), 1.1) * amp,
  bh: -42 * S(ph) * amp, bk: 16 + 88 * Math.pow(pos(-C(ph)), 1.1) * amp,
  fs: -48 * S(ph) * amp, fe: 88, bs: 48 * S(ph) * amp, be: 88,
  y: -8 * Math.abs(C(ph)),
});

/** Sad slow trudge. */
export const trudge = (ph: number) => walk(ph, 0.6, { lean: 10, head: 22 });

/** Subtle breathing and weight shift on top of any pose. */
export const idle = (p: Pose, f: number, seed = 0, k = 1): Pose => ({
  ...p,
  lean: p.lean + noise(f / 70, seed) * 1.6 * k,
  head: p.head + noise(f / 55, seed + 9) * 3 * k,
  bs: p.bs + S(f / 22 + seed) * 1.8 * k,
  fs: p.fs + S(f / 24 + seed + 1) * 1.8 * k,
  y: p.y + S(f / 26 + seed) * 0.9 * k,
});

/** Keyframed poses: [[frame, pose], ...] with eased blends. */
export const poseKeys = (f: number, k: [number, Pose | PoseName][]): Pose => {
  const get = (v: Pose | PoseName) => (typeof v === 'string' ? POSE[v] : v);
  if (f <= k[0][0]) return get(k[0][1]);
  for (let i = 1; i < k.length; i++) {
    if (f <= k[i][0]) {
      const t = tw(f, k[i - 1][0], k[i][0], 0, 1, ease);
      return blendPose(get(k[i - 1][1]), get(k[i][1]), t);
    }
  }
  return get(k[k.length - 1][1]);
};

/** Walk from x0 to x1 between frames f0..f1 (stands before/after). Feet don't slide. */
export const walker = (f: number, f0: number, f1: number, x0: number, x1: number, s = 1, opts: { stand?: Pose; style?: 'walk' | 'run' | 'trudge'; blend?: number } = {}) => {
  const stride = (opts.style === 'run' ? 260 : opts.style === 'trudge' ? 110 : 160) * s;
  const x = tw(f, f0, f1, x0, x1, (t) => t);
  const dist = Math.abs(x - x0);
  const ph = (dist / stride) * Math.PI * 2;
  const facing: 1 | -1 = x1 >= x0 ? 1 : -1;
  const cyc = opts.style === 'run' ? run(ph) : opts.style === 'trudge' ? trudge(ph) : walk(ph);
  const stand = opts.stand ?? POSE.stand;
  const bl = opts.blend ?? 6;
  const moving = Math.min(tw(f, f0 - 1, f0 + bl, 0, 1), tw(f, f1 - bl, f1 + 1, 1, 0));
  return { x, facing, pose: blendPose(idle(stand, f), cyc, moving), moving: moving > 0.5 };
};

/** Gesture while talking: a small hand movement loop. */
export const talkGesture = (p: Pose, f: number, seed = 0): Pose => ({
  ...p,
  fs: p.fs + 18 + noise(f / 12, seed) * 16,
  fe: p.fe + 30 + noise(f / 10, seed + 2) * 20,
  head: p.head + noise(f / 15, seed + 4) * 4,
});

export { keys };
