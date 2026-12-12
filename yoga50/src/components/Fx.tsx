import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { rnd } from '../lib/motion';

export const Grain: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const f = useCurrentFrame();
  const i = Math.floor(rnd(`g-${f}`) * 8);
  return (
    <AbsoluteFill style={{ backgroundImage: `url(${staticFile(`grain/g${i}.png`)})`, backgroundPosition: `${-Math.floor(rnd(`x${f}`) * 512)}px ${-Math.floor(rnd(`y${f}`) * 512)}px`, mixBlendMode: 'overlay', opacity: 0.07 * strength }}>
      <div style={{ display: 'none' }}>{Array.from({ length: 8 }, (_, k) => <Img key={k} src={staticFile(`grain/g${k}.png`)} />)}</div>
    </AbsoluteFill>
  );
};

export const Vignette: React.FC<{ k?: number }> = ({ k = 1 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,${0.42 * k}) 100%)` }} />
);

/** Soft light shafts, like the sun rays in the reference's underwater shots. */
export const Rays: React.FC<{ t: number; color?: string; opacity?: number; from?: [number, number]; n?: number }> = ({ t, color = '#fff7d6', opacity = 0.22, from = [900, -200], n = 6 }) => (
  <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
    <defs>
      <linearGradient id="rayg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="1" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient>
      <filter id="rayblur"><feGaussianBlur stdDeviation="14" /></filter>
    </defs>
    {Array.from({ length: n }, (_, i) => {
      const a = -0.9 + i * 0.22 + Math.sin(t * 0.6 + i) * 0.02;
      const w = 40 + rnd(`ray${i}`) * 70;
      const L = 2600;
      const o = opacity * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.7)) ;
      const [x0, y0] = from;
      const x1 = x0 + Math.sin(a) * L, y1 = y0 + Math.cos(a) * L;
      const nx = Math.cos(a) * w, ny = -Math.sin(a) * w;
      return <polygon key={i} points={`${x0},${y0} ${x1 - nx},${y1 - ny} ${x1 + nx},${y1 + ny}`} fill="url(#rayg)" opacity={o} filter="url(#rayblur)" />;
    })}
  </svg>
);

/** Diagonal hatch pattern for cut surfaces in cross-sections. */
export const HatchDefs: React.FC<{ id?: string; bg?: string; line?: string }> = ({ id = 'hatch', bg = '#d9d6cf', line = '#8f8a82' }) => (
  <defs>
    <pattern id={id} patternUnits="userSpaceOnUse" width="22" height="22" patternTransform="rotate(45)">
      <rect width="22" height="22" fill={bg} />
      <line x1="0" y1="0" x2="0" y2="22" stroke={line} strokeWidth="5" />
    </pattern>
  </defs>
);

export const Glow: React.FC<{ id: string; color: string }> = ({ id, color }) => (
  <defs>
    <radialGradient id={id}><stop offset="0" stopColor={color} stopOpacity="1" /><stop offset="0.35" stopColor={color} stopOpacity="0.55" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
  </defs>
);

export const Stars: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const a = t * 5 + (i * Math.PI * 2) / 3;
      return <path key={i} transform={`translate(${x + Math.cos(a) * 110},${y + Math.sin(a) * 30}) scale(0.9)`} d="M0,-26 L7,-8 L26,-8 L11,4 L17,24 L0,12 L-17,24 L-11,4 L-26,-8 L-7,-8 Z" fill="#ffd93b" stroke="#1d1612" strokeWidth={5} strokeLinejoin="round" />;
    })}
  </g>
);
