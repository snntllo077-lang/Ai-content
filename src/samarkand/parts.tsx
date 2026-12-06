import React from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { FONT } from '../lib/brand';

export const S_W = 1920;
export const S_H = 1080;
export const S_FPS = 30;
export const OFF = 1.0; // narration starts 1 s in
export const S_FRAMES = 147 * S_FPS; // 1 s lead-in + 136.9 s narration + 2.5 s title hold + tail
export const GROUND = 860;

export const C = {
  night: '#0A1430',
  lapis: '#1D3F8E',
  lapisDeep: '#122a63',
  turq: '#2FB8B0',
  turqLight: '#86E3D6',
  gold: '#E8B04B',
  sand: '#E2C695',
  sandDark: '#C9A46A',
  brick: '#B8784C',
  brickDark: '#8A5536',
  mud: '#9C7A55',
  mudDark: '#6F5439',
  ink: '#F7F0E3',
  dim: '#BFB4A0',
  ember: '#E5553A',
  sea: '#21486F',
  green: '#4E9A62',
};

export const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const rise = (t: number, a: number, d = 0.6) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: ease });
export const fall = (t: number, a: number, d = 0.4) => 1 - interpolate(t, [a, a + d], [0, 1], { ...cl, easing: Easing.in(Easing.quad) });
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const pop = (t: number, a: number, dy = 30) => {
  const p = rise(t, a, 0.6);
  return { opacity: p, transform: `translateY(${(1 - p) * dy}px)` };
};
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// A scene with a crossfade in and out and a slow push-in (Ken Burns).
export const Scene: React.FC<{ t: number; from: number; to: number; push?: number; children: React.ReactNode }> = ({ t, from, to, push = 0.04, children }) => {
  if (t < from - 0.8 || t > to + 0.9) return null;
  const o = rise(t, from - 0.8, 0.9) * fall(t, to, 0.9);
  const z = 1 + push * interpolate(t, [from - 0.8, to + 0.9], [0, 1], cl);
  return <AbsoluteFill style={{ opacity: o, transform: `scale(${z})` }}>{children}</AbsoluteFill>;
};

export const Txt: React.FC<{ size: number; color?: string; weight?: number; font?: 'serif' | 'body' | 'sans'; style?: React.CSSProperties; children: React.ReactNode }> = ({ size, color = C.ink, weight = 900, font = 'serif', style, children }) => (
  <div
    style={{
      fontFamily: font === 'serif' ? 'Cinzel' : font === 'body' ? 'Cormorant Garamond' : FONT,
      fontWeight: font === 'serif' ? (weight >= 900 ? 700 : 500) : font === 'body' ? 600 : weight,
      fontSize: size,
      color,
      lineHeight: 1.1,
      letterSpacing: font === 'serif' ? 2 : 0.5,
      ...style,
    }}
  >
    {children}
  </div>
);

// Name/info card: thin gold rule, title, sub-line.
export const Card: React.FC<{ t: number; at: number; until?: number; x: number; y: number; title: string; sub?: string; align?: 'left' | 'center'; size?: number }> = ({ t, at, until = 999, x, y, title, sub, align = 'left', size = 44 }) => {
  const p = rise(t, at, 0.9) * fall(t, until, 0.5);
  if (p <= 0) return null;
  y = Math.max(y, 168);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(${align === 'center' ? '-50%' : '0'}, ${(1 - p) * 20}px)`, opacity: p, textAlign: align }}>
      <div style={{ display: 'inline-block', padding: '14px 30px 16px', background: align === 'left' ? 'linear-gradient(90deg, rgba(0,0,0,0.55), rgba(0,0,0,0))' : 'radial-gradient(ellipse at center, rgba(0,0,0,0.5), rgba(0,0,0,0) 75%)', textShadow: '0 2px 14px rgba(0,0,0,0.7)' }}>
        <Txt size={size * 0.92}>{title}</Txt>
        <div style={{ height: 2, width: `${p * 100}%`, maxWidth: 360, margin: align === 'center' ? '10px auto 0' : '10px 0 0', background: `linear-gradient(90deg, ${C.gold}, rgba(232,176,75,0))` }} />
        {sub && (
          <Txt size={size * 0.44} font="sans" weight={800} color={C.gold} style={{ marginTop: 10, letterSpacing: 5 }}>
            {sub}
          </Txt>
        )}
      </div>
    </div>
  );
};

export const Stars: React.FC<{ t: number; n?: number; o?: number; maxY?: number }> = ({ t, n = 140, o = 1, maxY = 800 }) => (
  <svg width={S_W} height={S_H} style={{ position: 'absolute', opacity: o }}>
    {Array.from({ length: n }, (_, i) => (
      <circle key={i} cx={rnd(i) * S_W} cy={rnd(i + 700) * maxY} r={0.8 + rnd(i + 1400) * 2} fill="#fff" opacity={0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.1 + i))} />
    ))}
  </svg>
);

export const Sky: React.FC<{ top: string; mid: string; low: string }> = ({ top, mid, low }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top} 0%, ${mid} 55%, ${low} 80%)` }} />
);

export const Ground: React.FC<{ color: string; edge?: string }> = ({ color, edge }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: GROUND, bottom: 0, background: color, borderTop: edge ? `3px solid ${edge}` : undefined }} />
);

// ---------- architecture ----------
export type Mode = 'ancient' | 'timurid' | 'silhouette';
type Pal = { body: string; shade: string; dome: string; trim: string; niche: string };
const PAL: Record<Mode, Pal> = {
  ancient: { body: C.mud, shade: C.mudDark, dome: C.mud, trim: C.sandDark, niche: C.mudDark },
  timurid: { body: C.sand, shade: C.brick, dome: C.turq, trim: C.turq, niche: C.lapis },
  silhouette: { body: '#20182a', shade: '#20182a', dome: '#20182a', trim: '#20182a', niche: '#20182a' },
};

export const Dome: React.FC<{ cx: number; y0: number; w: number; h: number; drum?: number; mode: Mode; ribbed?: boolean }> = ({ cx, y0, w, h, drum = 0, mode, ribbed }) => {
  const p = PAL[mode];
  const b = y0 - drum;
  const top = b - h;
  return (
    <g>
      {drum > 0 && <rect x={cx - w * 0.42} y={b} width={w * 0.84} height={drum} fill={p.body} />}
      {drum > 0 && mode === 'timurid' && <rect x={cx - w * 0.42} y={b + drum * 0.12} width={w * 0.84} height={drum * 0.22} fill={C.lapis} />}
      <path d={`M${cx - w / 2} ${b} C${cx - w * 0.62} ${b - h * 0.62} ${cx - w * 0.2} ${top + h * 0.05} ${cx} ${top} C${cx + w * 0.2} ${top + h * 0.05} ${cx + w * 0.62} ${b - h * 0.62} ${cx + w / 2} ${b} Z`} fill={p.dome} />
      {ribbed && mode !== 'silhouette' &&
        [-0.3, -0.15, 0, 0.15, 0.3].map((k, i) => (
          <path key={i} d={`M${cx + k * w} ${b} Q${cx + k * w * 1.25} ${b - h * 0.6} ${cx} ${top + 4}`} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth={3} />
        ))}
      <line x1={cx} y1={top} x2={cx} y2={top - h * 0.18} stroke={mode === 'silhouette' ? p.body : C.gold} strokeWidth={4} />
    </g>
  );
};

export const Minaret: React.FC<{ cx: number; y0: number; w: number; h: number; mode: Mode }> = ({ cx, y0, w, h, mode }) => {
  const p = PAL[mode];
  const top = y0 - h;
  return (
    <g>
      <path d={`M${cx - w / 2} ${y0} L${cx - w * 0.36} ${top} L${cx + w * 0.36} ${top} L${cx + w / 2} ${y0} Z`} fill={p.body} />
      {mode === 'timurid' && [0.35, 0.62, 0.86].map((k, i) => <rect key={i} x={cx - w * mix(0.5, 0.36, k)} y={y0 - h * k} width={w * mix(1, 0.72, k)} height={h * 0.05} fill={i === 1 ? C.lapis : C.turq} />)}
      <rect x={cx - w * 0.48} y={top - h * 0.08} width={w * 0.96} height={h * 0.08} fill={p.shade} />
      <path d={`M${cx - w * 0.34} ${top - h * 0.08} Q${cx} ${top - h * 0.2} ${cx + w * 0.34} ${top - h * 0.08} Z`} fill={p.dome} />
    </g>
  );
};

export const Portal: React.FC<{ x: number; y0: number; w: number; h: number; mode: Mode; minarets?: boolean }> = ({ x, y0, w, h, mode, minarets = true }) => {
  const p = PAL[mode];
  const cx = x + w / 2;
  const top = y0 - h;
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={p.body} />
      {mode === 'timurid' && <rect x={x} y={top} width={w} height={h * 0.07} fill={C.turq} />}
      {mode !== 'silhouette' && <rect x={x + w * 0.12} y={top + h * 0.11} width={w * 0.76} height={h * 0.89} fill="none" stroke={p.trim} strokeWidth={6} />}
      <path d={`M${x + w * 0.22} ${y0} V${top + h * 0.48} Q${x + w * 0.22} ${top + h * 0.22} ${cx} ${top + h * 0.17} Q${x + w * 0.78} ${top + h * 0.22} ${x + w * 0.78} ${top + h * 0.48} V${y0} Z`} fill={p.niche} />
      {mode === 'timurid' && (
        <g opacity={0.55}>
          {Array.from({ length: 5 }, (_, i) => (
            <circle key={i} cx={cx} cy={top + h * 0.45} r={w * (0.06 + i * 0.05)} fill="none" stroke={C.turqLight} strokeWidth={2} />
          ))}
        </g>
      )}
      {minarets && <Minaret cx={x + w * 0.03} y0={top + h * 0.02} w={w * 0.1} h={h * 0.16} mode={mode} />}
      {minarets && <Minaret cx={x + w * 0.97} y0={top + h * 0.02} w={w * 0.1} h={h * 0.16} mode={mode} />}
    </g>
  );
};

export const Wall: React.FC<{ x: number; y0: number; w: number; h: number; mode: Mode; arches?: number }> = ({ x, y0, w, h, mode, arches = 0 }) => {
  const p = PAL[mode];
  return (
    <g>
      <rect x={x} y={y0 - h} width={w} height={h} fill={p.shade} />
      {Array.from({ length: arches }, (_, i) => {
        const aw = w / arches;
        const ax = x + i * aw;
        return <path key={i} d={`M${ax + aw * 0.25} ${y0 - h * 0.12} V${y0 - h * 0.55} Q${ax + aw * 0.5} ${y0 - h * 0.85} ${ax + aw * 0.75} ${y0 - h * 0.55} V${y0 - h * 0.12} Z`} fill={mode === 'timurid' ? C.lapisDeep : 'rgba(0,0,0,0.25)'} />;
      })}
    </g>
  );
};
