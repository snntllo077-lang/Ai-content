import React from 'react';
import { AbsoluteFill } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';
import { Grain } from '../components/Grain';
import { GROUND, rnd, S_H, S_W } from './parts';

// ---------- type ----------
export const SERIF = 'Cinzel';
export const BODY = 'Cormorant Garamond';
let loaded = false;
export const ensureCineFonts = () => {
  if (loaded) return;
  loaded = true;
  for (const w of ['500', '700']) loadFont({ family: SERIF, url: staticFile(`fonts/cine/cinzel-latin-${w}-normal.woff2`), weight: w, format: 'woff2' });
  for (const w of ['500', '600'])
    for (const s of ['normal', 'italic'] as const) loadFont({ family: BODY, url: staticFile(`fonts/cine/cormorant-garamond-latin-${w}-${s}.woff2`), weight: w, style: s, format: 'woff2' });
};

// ---------- frame ----------
export const BAR = 138; // 2.39:1 inside 16:9
export const Letterbox: React.FC = () => (
  <>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: BAR, background: '#000' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR, background: '#000' }} />
  </>
);

export const Post: React.FC = () => (
  <>
    {/* warm highlights / cool shadows */}
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,60,80,0.10), rgba(255,170,90,0.10))', mixBlendMode: 'soft-light' }} />
    {/* vignette */}
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)' }} />
    <Grain strength={2.2} />
  </>
);

export const GRADE = 'contrast(1.08) saturate(0.88) sepia(0.10)';

// ---------- atmosphere ----------
const ridge = (seed: number, y: number, amp: number, step = 60) => {
  let d = `M-200 ${S_H} L-200 ${y}`;
  for (let x = -200; x <= S_W + 400; x += step) {
    const h = Math.sin(x * 0.004 + seed) * amp * 0.6 + Math.sin(x * 0.011 + seed * 3) * amp * 0.3 + (rnd(seed * 100 + x) - 0.5) * amp * 0.25;
    d += ` L${x} ${(y - h).toFixed(1)}`;
  }
  return d + ` L${S_W + 400} ${S_H} Z`;
};

// Distant ranges (the Zarafshan mountains), atmospheric perspective + slow parallax.
export const Mountains: React.FC<{ t: number; far: string; near: string; y?: number; drift?: number }> = ({ t, far, near, y = GROUND - 120, drift = 3 }) => (
  <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
    <path d={ridge(1.7, y - 90, 130)} fill={far} transform={`translate(${-t * drift * 0.4} 0)`} />
    <path d={ridge(4.2, y - 10, 90)} fill={near} transform={`translate(${-t * drift} 0)`} />
  </svg>
);

export const GodRays: React.FC<{ x: number; y: number; t: number; color?: string; o?: number }> = ({ x, y, t, color = '255,226,170', o = 0.5 }) => (
  <AbsoluteFill style={{ opacity: o, mixBlendMode: 'screen' }}>
    <div
      style={{
        position: 'absolute',
        left: x - 1600,
        top: y - 1600,
        width: 3200,
        height: 3200,
        background: `repeating-conic-gradient(from ${t * 1.2}deg at 50% 50%, rgba(${color},0.22) 0deg 3deg, rgba(${color},0) 6deg 14deg)`,
        maskImage: 'radial-gradient(circle at 50% 50%, black 0%, transparent 45%)',
        WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 0%, transparent 45%)',
      }}
    />
    <div style={{ position: 'absolute', left: x - 420, top: y - 420, width: 840, height: 840, borderRadius: '50%', background: `radial-gradient(circle, rgba(${color},0.55) 0%, rgba(${color},0) 65%)` }} />
  </AbsoluteFill>
);

export const Haze: React.FC<{ color: string; y?: number; h?: number; o?: number }> = ({ color, y = GROUND - 200, h = 320, o = 0.6 }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: y, height: h, background: `linear-gradient(180deg, transparent, ${color} 55%, transparent)`, opacity: o }} />
);

export const Clouds: React.FC<{ t: number; color?: string; o?: number }> = ({ t, color = '255,255,255', o = 0.5 }) => (
  <AbsoluteFill style={{ opacity: o }}>
    {[0, 1, 2, 3].map((i) => (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: ((rnd(i + 50) * 2400 + t * (6 + i * 2)) % 2600) - 500,
          top: 160 + i * 70 + rnd(i) * 40,
          width: 520 + rnd(i + 9) * 300,
          height: 70 + rnd(i + 4) * 40,
          borderRadius: '50%',
          background: `rgba(${color},0.55)`,
          filter: 'blur(28px)',
        }}
      />
    ))}
  </AbsoluteFill>
);

// Foreground poplars, out of focus, moving faster than the city (parallax).
export const Poplars: React.FC<{ t: number; color?: string; drift?: number; blur?: number; xs?: number[] }> = ({ t, color = '#0c0a10', drift = 14, blur = 3, xs = [-120, -40, 30, 1820, 1890, 1960, 2480, 2560, 3700, 3780] }) => (
  <svg width={S_W} height={S_H} style={{ position: 'absolute', filter: `blur(${blur}px)` }}>
    <g transform={`translate(${-t * drift % 2600} 0)`}>
      {xs.map((x, i) => {
        const h = 520 + rnd(i + 30) * 200;
        const w = 70 + rnd(i + 60) * 40;
        return <ellipse key={i} cx={x} cy={S_H - 40 - h / 2} rx={w / 2} ry={h / 2} fill={color} />;
      })}
    </g>
  </svg>
);

export const Embers: React.FC<{ t: number; o?: number }> = ({ t, o = 1 }) => (
  <svg width={S_W} height={S_H} style={{ position: 'absolute', opacity: o, mixBlendMode: 'screen' }}>
    {Array.from({ length: 60 }, (_, i) => {
      const life = (t * (0.25 + rnd(i) * 0.3) + rnd(i + 7)) % 1;
      const x = rnd(i + 20) * S_W + Math.sin(t * 2 + i) * 30;
      const y = GROUND + 40 - life * 700;
      return <circle key={i} cx={x} cy={y} r={1.5 + rnd(i + 3) * 2.5} fill="#ffb15a" opacity={Math.sin(life * Math.PI) * 0.9} />;
    })}
  </svg>
);

export const MilkyWay: React.FC<{ o?: number }> = ({ o = 1 }) => (
  <div style={{ position: 'absolute', left: -300, top: 120, width: 2600, height: 260, transform: 'rotate(-14deg)', background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(190,200,255,0.20), rgba(190,200,255,0) 70%)', filter: 'blur(12px)', opacity: o }} />
);
