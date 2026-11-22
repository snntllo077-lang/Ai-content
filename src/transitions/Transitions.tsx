import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, H, INK_W, W } from '../lib/brand';
import { clamp, lerp, noise1, rnd } from '../lib/motion';

export type TransKind = 'match' | 'gust' | 'page' | 'ripple' | 'block' | 'stamp' | 'burn';
export type TransProps = { p: number; out: React.ReactNode; inc: React.ReactNode; seed: string; at?: [number, number] };

const poly = (pts: [number, number][]) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;
const Clip: React.FC<{ clip: string; children: React.ReactNode }> = ({ clip, children }) => (
  <AbsoluteFill style={{ clipPath: clip }}>{children}</AbsoluteFill>
);

/** Straight cut at the midpoint: the scenes themselves carry the match (flame -> sun). */
export const MatchCut: React.FC<TransProps> = ({ p, out, inc }) => <>{p < 0.5 ? out : inc}</>;

/** Sand gust wipe: a wall of blown sand sweeps left -> right; the new scene is behind it. */
export const SandGust: React.FC<TransProps> = ({ p, out, inc, seed }) => {
  const front = lerp(-420, W + 420, p);
  const edge: [number, number][] = [];
  for (let y = -40; y <= H + 40; y += 45) edge.push([front + noise1(y / 140, seed) * 70 - 60, y]);
  const incClip = poly([[-10, -40], ...edge, [-10, H + 40]]);
  const puffs = Array.from({ length: 34 }, (_, i) => {
    const y = (i / 33) * (H + 160) - 80;
    const r = 70 + rnd(`${seed}r${i}`) * 90;
    const lag = rnd(`${seed}l${i}`) * 260;
    const x = front - lag + noise1(i + p * 3, seed + 'x') * 40;
    const col = [C.sand, C.sandShade, C.limestone][i % 3];
    return <circle key={i} cx={x} cy={y} r={r} fill={col} />;
  });
  const streaks = Array.from({ length: 16 }, (_, i) => {
    const y = rnd(`${seed}sy${i}`) * H;
    const len = 160 + rnd(`${seed}sl${i}`) * 260;
    const x = front + 40 + rnd(`${seed}sx${i}`) * 220;
    return <line key={i} x1={x - len} y1={y} x2={x} y2={y + 6} stroke={C.limestone} strokeWidth={5} strokeLinecap="round" opacity={0.8} />;
  });
  return (
    <>
      {out}
      <Clip clip={incClip}>{inc}</Clip>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <g opacity={clamp(Math.min(p, 1 - p) * 8)}>
          {puffs}
          {streaks}
        </g>
      </svg>
    </>
  );
};

/** Page turn (papyrus): the old sheet lifts at its right edge and folds over to the left. */
export const PageTurn: React.FC<TransProps> = ({ p, out, inc }) => {
  const e = lerp(W + 60, -80, p);
  const back = Math.min(Math.max(e, 0), W - e) * 0.55 + 40 * Math.sin(p * Math.PI);
  const curve = 70 * Math.sin(p * Math.PI);
  const outClip = poly([[-10, -10], [e - curve, -10], [e, H / 2], [e - curve, H + 10], [-10, H + 10]]);
  return (
    <>
      {inc}
      <Clip clip={outClip}>{out}</Clip>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="pageShadow" x1="0" x2="1">
            <stop offset="0" stopColor={C.ink} stopOpacity={0.35} />
            <stop offset="1" stopColor={C.ink} stopOpacity={0} />
          </linearGradient>
        </defs>
        <rect x={e} y={0} width={140} height={H} fill="url(#pageShadow)" />
        <path
          d={`M${e - curve} -10 Q${e + 10} ${H / 2} ${e - curve} ${H + 10} L${e - curve - back} ${H + 10} Q${e - back - curve * 2.2} ${H / 2} ${e - curve - back} -10 Z`}
          fill={C.papyrus}
          stroke={C.ink}
          strokeWidth={INK_W}
        />
        <path d={`M${e - curve} -10 Q${e + 10} ${H / 2} ${e - curve} ${H + 10} L${e - curve - back * 0.25} ${H + 10} Q${e - back * 0.25 - curve * 1.4} ${H / 2} ${e - curve - back * 0.25} -10 Z`} fill={C.papyrusShade} />
      </svg>
    </>
  );
};

/** Water ripple: rings spread from a drop; the new scene is inside the ring. */
export const WaterRipple: React.FC<TransProps> = ({ p, out, inc, at = [W / 2, H * 0.62] }) => {
  const r = lerp(0, 2300, p);
  const [cx, cy] = at;
  const pts: [number, number][] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const rr = r * (1 + 0.025 * Math.sin(a * 7 + p * 12));
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92]);
  }
  return (
    <>
      {out}
      <Clip clip={poly(pts)}>{inc}</Clip>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {[0, 70, 150].map((d, i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={Math.max(0, r - d)} ry={Math.max(0, (r - d) * 0.92)} fill="none" stroke={i === 0 ? C.nile : C.casing} strokeWidth={i === 0 ? 16 : 6} opacity={(1 - i * 0.3) * clamp((1 - p) * 4)} />
        ))}
      </svg>
    </>
  );
};

/** Sliding block: a limestone block wider than the frame slides right -> left across the cut. */
export const SlidingBlock: React.FC<TransProps> = ({ p, out, inc }) => {
  const bw = 2240;
  const x = lerp(W + 20, -bw - 20, p);
  const outClip = poly([[-10, -10], [x + 1, -10], [x + 1, H + 10], [-10, H + 10]]);
  const incClip = poly([[x + bw - 1, -10], [W + 10, -10], [W + 10, H + 10], [x + bw - 1, H + 10]]);
  return (
    <>
      <Clip clip={outClip}>{out}</Clip>
      <Clip clip={incClip}>{inc}</Clip>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <rect x={x} y={-20} width={bw} height={H + 40} fill={C.limestone} stroke={C.ink} strokeWidth={INK_W * 2} />
        <rect x={x} y={-20} width={bw * 0.18} height={H + 40} fill={C.limestoneShade} />
        {[0.22, 0.48, 0.71].map((k, i) => (
          <line key={i} x1={x + bw * (0.25 + i * 0.22)} y1={H * k} x2={x + bw * (0.25 + i * 0.22) + 300} y2={H * k + 4} stroke={C.ink} strokeWidth={3} opacity={0.25} />
        ))}
        <rect x={x - 26} y={-20} width={26} height={H + 40} fill={C.ink} opacity={0.25} />
      </svg>
    </>
  );
};

/** Stamp: a round seal slams the frame; the new scene opens from its impression. */
export const Stamp: React.FC<TransProps> = ({ p, out, inc }) => {
  const hit = 0.42;
  const cx = W / 2;
  const cy = H / 2 - 40;
  if (p < hit) {
    const k = p / hit;
    const s = lerp(1.9, 1, k * k);
    const wind = k < 0.25 ? 1 + 0.08 * Math.sin((k / 0.25) * Math.PI) : 1;
    return (
      <>
        {out}
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
          <ellipse cx={cx} cy={cy + 180} rx={170 / s} ry={36 / s} fill={C.ink} opacity={0.3 * k} />
          <g transform={`translate(${cx} ${cy}) scale(${s * wind})`}>
            <circle r={170} fill={C.ink} />
            <circle r={140} fill="none" stroke={C.accent} strokeWidth={10} />
            <rect x={-46} y={-330} width={92} height={170} rx={20} fill={C.wood} stroke={C.ink} strokeWidth={INK_W} />
          </g>
        </svg>
      </>
    );
  }
  const k = (p - hit) / (1 - hit);
  const r = lerp(150, 1350, k * k * (3 - 2 * k));
  const sq = k < 0.15 ? [1.2, 0.8] : [1, 1];
  return (
    <>
      {out}
      <AbsoluteFill style={{ clipPath: `ellipse(${r * sq[0]}px ${r * sq[1]}px at ${cx}px ${cy}px)` }}>{inc}</AbsoluteFill>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <ellipse cx={cx} cy={cy} rx={r * sq[0]} ry={r * sq[1]} fill="none" stroke={C.ink} strokeWidth={28} />
        <ellipse cx={cx} cy={cy} rx={r * sq[0] - 26} ry={r * sq[1] - 26} fill="none" stroke={C.accent} strokeWidth={8} opacity={1 - k} />
      </svg>
    </>
  );
};

/** Film burn: an irregular hole eats the film from its centre, ember-edged (flat, no glow). */
export const FilmBurn: React.FC<TransProps> = ({ p, out, inc, seed, at = [W * 0.55, H * 0.45] }) => {
  const r = lerp(0, 1500, p * p * (3 - 2 * p));
  const [cx, cy] = at;
  const ring = (dr: number): [number, number][] =>
    Array.from({ length: 72 }, (_, i) => {
      const a = (i / 72) * Math.PI * 2;
      const rr = Math.max(0, (r + dr) * (1 + 0.16 * noise1(i / 5 + p * 2, seed)));
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    });
  const inner = ring(0);
  const d = (pts: [number, number][]) => `M${pts.map((q) => q.join(' ')).join(' L')} Z`;
  return (
    <>
      {out}
      <Clip clip={poly(inner)}>{inc}</Clip>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <path d={d(ring(34))} fill="none" stroke={C.ink} strokeWidth={46} opacity={0.75} />
        <path d={d(ring(8))} fill="none" stroke={C.duskLow} strokeWidth={10} />
      </svg>
    </>
  );
};

export const TRANSITIONS: Record<TransKind, React.FC<TransProps>> = {
  match: MatchCut,
  gust: SandGust,
  page: PageTurn,
  ripple: WaterRipple,
  block: SlidingBlock,
  stamp: Stamp,
  burn: FilmBurn,
};
