import React from 'react';
import { FONT } from '../lib/brand';
import { C, mix, rise, rnd } from './kit';

// All devices are drawn generically (no logos, no trade dress).

export const Smartphone: React.FC<{ w?: number; glow?: number; grid?: number; t?: number; screen?: string }> = ({ w = 380, glow = 1, grid = 0, t = 0, screen }) => {
  const h = w * 2.05;
  const cols = ['#FF5E5E', '#FFB13D', '#FFE14D', '#5EE07A', '#3DD6FF', '#5E7BFF', '#B45EFF', '#FF5EC8'];
  return (
    <div style={{ position: 'relative', width: w, height: h }}>
      <div style={{ position: 'absolute', inset: -60, borderRadius: w * 0.3, background: `radial-gradient(ellipse, rgba(61,242,255,${0.45 * glow}) 0%, rgba(61,242,255,0) 70%)` }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: w * 0.16, background: 'linear-gradient(145deg, #3a3f4a, #0d0f14 40%, #1d2029)', boxShadow: '0 40px 80px rgba(0,0,0,0.6), inset 0 0 0 3px rgba(255,255,255,0.18)' }} />
      <div
        style={{
          position: 'absolute',
          inset: w * 0.04,
          borderRadius: w * 0.125,
          overflow: 'hidden',
          background: screen ?? 'linear-gradient(160deg, #3b2cff 0%, #ff2d8a 55%, #ffb13d 100%)',
        }}
      >
        <div style={{ position: 'absolute', left: '50%', top: w * 0.035, width: w * 0.3, height: w * 0.075, marginLeft: -w * 0.15, borderRadius: 40, background: '#000' }} />
        {grid > 0 && (
          <div style={{ position: 'absolute', left: w * 0.08, right: w * 0.08, top: w * 0.22, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: w * 0.055 }}>
            {Array.from({ length: 20 }, (_, i) => {
              const p = rise(grid, i * 0.025, 0.25);
              return <div key={i} style={{ aspectRatio: '1', borderRadius: w * 0.04, background: cols[i % 8], opacity: p, transform: `scale(${mix(0.3, 1, p)})` }} />;
            })}
          </div>
        )}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${115 + Math.sin(t) * 6}deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 38%)` }} />
      </div>
    </div>
  );
};

// Bell-era "gallows" transmitter: wooden base, frame, a horn mouthpiece and a membrane.
export const Transmitter: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <svg width={620 * s} height={520 * s} viewBox="0 0 620 520">
    <defs>
      <linearGradient id="wood" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#B87842" />
        <stop offset="1" stopColor="#6E3F1C" />
      </linearGradient>
      <linearGradient id="brass" x1="0" x2="1">
        <stop offset="0" stopColor="#8A6420" />
        <stop offset="0.45" stopColor="#F4D27A" />
        <stop offset="1" stopColor="#9E7424" />
      </linearGradient>
    </defs>
    <rect x={40} y={440} width={540} height={60} rx={10} fill="url(#wood)" />
    <rect x={100} y={150} width={36} height={300} fill="url(#wood)" />
    <rect x={460} y={150} width={36} height={300} fill="url(#wood)" />
    <rect x={90} y={130} width={420} height={40} rx={8} fill="url(#wood)" />
    {/* membrane drum */}
    <rect x={300} y={210} width={70} height={170} rx={14} fill="url(#brass)" />
    {/* horn */}
    <path d="M300 250 L120 190 L120 400 L300 340 Z" fill="url(#brass)" />
    <ellipse cx={120} cy={295} rx={26} ry={105} fill="#3a2a10" />
    <ellipse cx={120} cy={295} rx={16} ry={92} fill="#1a1206" />
    {/* wire terminals */}
    <circle cx={420} cy={420} r={14} fill="url(#brass)" />
    <circle cx={500} cy={420} r={14} fill="url(#brass)" />
    <path d="M370 300 C420 300 410 420 420 420" stroke="#E8C062" strokeWidth={6} fill="none" />
  </svg>
);

export const Paper: React.FC<{ w: number; h: number; title: string; lines?: string[]; stamp?: string; stampP?: number; tilt?: number }> = ({ w, h, title, lines = [], stamp, stampP = 0, tilt = 0 }) => (
  <div style={{ position: 'relative', width: w, height: h, transform: `rotate(${tilt}deg)`, background: 'linear-gradient(170deg, #F6EBCF, #E4D2A6)', boxShadow: '0 30px 60px rgba(0,0,0,0.55)', borderRadius: 6, padding: 36, boxSizing: 'border-box' }}>
    <div style={{ fontFamily: 'serif', fontWeight: 700, fontSize: w * 0.07, color: '#2a1c0c', textAlign: 'center', letterSpacing: 2 }}>{title}</div>
    <div style={{ height: 3, background: '#2a1c0c', margin: '14px 0 22px' }} />
    {lines.map((l, i) => (
      <div key={i} style={{ fontFamily: FONT, fontWeight: 800, fontSize: w * 0.05, color: '#3a2a14', textAlign: 'center', marginBottom: 12 }}>
        {l}
      </div>
    ))}
    {Array.from({ length: 9 }, (_, i) => (
      <div key={i} style={{ height: 10, borderRadius: 5, background: 'rgba(42,28,12,0.18)', margin: '16px 0', width: `${60 + rnd(i + w) * 40}%` }} />
    ))}
    {stamp && stampP > 0 && (
      <div
        style={{
          position: 'absolute',
          right: 20,
          bottom: 50,
          padding: '10px 26px',
          border: `8px solid ${C.red}`,
          color: C.red,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: w * 0.085,
          transform: `rotate(-14deg) scale(${mix(2.6, 1, stampP)})`,
          opacity: Math.min(1, stampP * 3),
          borderRadius: 10,
          background: 'rgba(255,59,92,0.06)',
        }}
      >
        {stamp}
      </div>
    )}
  </div>
);

// Brick-style handheld (1973/1983 era), generic.
export const Brick: React.FC<{ h?: number; lcd?: string; lit?: number }> = ({ h = 720, lcd = '', lit = 1 }) => {
  const w = h * 0.3;
  return (
    <div style={{ position: 'relative', width: w, height: h * 1.22 }}>
      <div style={{ position: 'absolute', left: w * 0.62, top: 0, width: w * 0.16, height: h * 0.3, borderRadius: 14, background: 'linear-gradient(90deg,#222,#555,#222)' }} />
      <div style={{ position: 'absolute', left: 0, top: h * 0.22, width: w, height: h, borderRadius: w * 0.14, background: 'linear-gradient(90deg, #2b2b2e, #5a5a60 45%, #2a2a2d)', boxShadow: '0 40px 80px rgba(0,0,0,0.6)' }}>
        <div style={{ position: 'absolute', left: w * 0.2, right: w * 0.2, top: h * 0.05, height: h * 0.05, borderRadius: 8, background: 'repeating-linear-gradient(90deg, #111 0 6px, #333 6px 12px)' }} />
        <div style={{ position: 'absolute', left: w * 0.1, right: w * 0.1, top: h * 0.14, height: h * 0.07, borderRadius: 6, background: '#140405', boxShadow: `0 0 ${24 * lit}px rgba(255,40,40,${0.5 * lit})`, fontFamily: 'monospace', fontWeight: 700, fontSize: h * 0.045, color: `rgba(255,70,70,${lit})`, display: 'flex', alignItems: 'center', justifyContent: 'center', letterSpacing: 2, overflow: 'hidden', whiteSpace: 'nowrap' }}>
          {lcd}
        </div>
        <div style={{ position: 'absolute', left: w * 0.12, right: w * 0.12, top: h * 0.28, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: w * 0.07 }}>
          {Array.from({ length: 15 }, (_, i) => (
            <div key={i} style={{ height: h * 0.065, borderRadius: 8, background: i < 3 ? '#C9C9CF' : '#E8E8EC', boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.25)' }} />
          ))}
        </div>
        <div style={{ position: 'absolute', left: w * 0.25, right: w * 0.25, bottom: h * 0.05, height: h * 0.04, borderRadius: 8, background: 'repeating-linear-gradient(90deg, #111 0 6px, #333 6px 12px)' }} />
      </div>
    </div>
  );
};

// Early touchscreen device (1994 era): long body, monochrome-green screen, stylus.
export const Simon: React.FC<{ h?: number; icons?: number }> = ({ h = 820, icons = 1 }) => {
  const w = h * 0.36;
  const labels = ['✉', '☎', '✎', '▦', '⌚', '✓'];
  return (
    <div style={{ position: 'relative', width: w, height: h }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: w * 0.12, background: 'linear-gradient(90deg, #1b1c1f, #3c3e44 50%, #1b1c1f)', boxShadow: '0 40px 80px rgba(0,0,0,0.6)' }} />
      <div style={{ position: 'absolute', left: w * 0.3, right: w * 0.3, top: h * 0.035, height: h * 0.018, borderRadius: 6, background: '#0c0c0e' }} />
      <div style={{ position: 'absolute', left: w * 0.1, right: w * 0.1, top: h * 0.09, height: h * 0.62, borderRadius: 10, background: 'linear-gradient(160deg,#9DB98A,#7E9A6C)', boxShadow: 'inset 0 0 0 4px #2a2c2f', padding: w * 0.07, boxSizing: 'border-box', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: w * 0.06, alignContent: 'start' }}>
        {labels.map((l, i) => {
          const p = rise(icons, i * 0.12, 0.2);
          return (
            <div key={i} style={{ aspectRatio: '1', border: '4px solid #24301c', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: w * 0.18, color: '#24301c', opacity: p, transform: `scale(${mix(0.4, 1, p)})` }}>
              {l}
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: w * 0.3, right: w * 0.3, bottom: h * 0.06, height: h * 0.04, borderRadius: 10, background: 'repeating-linear-gradient(90deg, #0c0c0e 0 5px, #2a2b30 5px 10px)' }} />
      <div style={{ position: 'absolute', right: -w * 0.14, top: h * 0.2, width: w * 0.05, height: h * 0.55, borderRadius: 6, background: 'linear-gradient(90deg,#777,#ddd,#777)', transform: 'rotate(4deg)' }} />
    </div>
  );
};

// 1940s car with a long whip antenna.
export const Car: React.FC<{ w?: number; t?: number }> = ({ w = 900, t = 0 }) => {
  const h = w * 0.45;
  const spin = t * 600;
  return (
    <svg width={w} height={h + 200} viewBox={`0 -200 900 ${405 + 200}`}>
      <path d="M690 120 L705 -190" stroke="#d8d8d8" strokeWidth={6} strokeLinecap="round" transform={`rotate(${Math.sin(t * 9) * 3} 690 120)`} />
      <path d="M40 300 C40 230 90 200 170 190 C220 110 300 70 420 70 C560 70 620 120 680 190 C790 200 860 230 860 300 L860 330 L40 330 Z" fill="#2CB5A0" />
      <path d="M250 185 C290 120 340 100 420 100 L430 185 Z M460 185 L455 100 C540 100 590 130 630 185 Z" fill="#9EF1E6" opacity={0.85} />
      <rect x={30} y={300} width={840} height={26} rx={12} fill="#cfd8dc" />
      <circle cx={845} cy={250} r={18} fill="#FFE14D" />
      {[210, 690].map((cx) => (
        <g key={cx} transform={`rotate(${spin} ${cx} 330)`}>
          <circle cx={cx} cy={330} r={66} fill="#15171c" />
          <circle cx={cx} cy={330} r={34} fill="#d7dde2" />
          <rect x={cx - 4} y={300} width={8} height={60} fill="#7b8590" />
        </g>
      ))}
    </svg>
  );
};

export const Switchboard: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const cols = 7;
  const rows = 6;
  const gx = 120;
  const gy = 110;
  const x0 = 90;
  const y0 = 80;
  const jack = (i: number) => ({ x: x0 + (i % cols) * gx, y: y0 + Math.floor(i / cols) * gy });
  const plugs = Array.from({ length: 9 }, (_, k) => ({ a: Math.floor(rnd(k + 3) * 42), b: Math.floor(rnd(k + 33) * 42), t0: at + k * 0.32 }));
  return (
    <svg width={900} height={900} viewBox="0 0 900 900">
      <rect x={20} y={10} width={860} height={720} rx={24} fill="#4A2A14" stroke="#B7864D" strokeWidth={8} />
      {Array.from({ length: cols * rows }, (_, i) => {
        const { x, y } = jack(i);
        const lit = plugs.some((p) => (p.a === i || p.b === i) && t > p.t0 + 0.25);
        return (
          <g key={i}>
            <circle cx={x} cy={y - 30} r={11} fill={lit ? '#FFE14D' : '#3a2a1a'} opacity={lit ? 0.6 + 0.4 * Math.sin(t * 20 + i) : 1} />
            <circle cx={x} cy={y + 8} r={22} fill="#E4C27E" />
            <circle cx={x} cy={y + 8} r={11} fill="#120a04" />
          </g>
        );
      })}
      <rect x={20} y={730} width={860} height={150} rx={18} fill="#6B3D1D" />
      {plugs.map((p, k) => {
        const q = rise(t, p.t0, 0.3);
        if (q <= 0) return null;
        const A = jack(p.a);
        const B = jack(p.b);
        const bx = mix(B.x, A.x, 1 - q);
        const by = mix(B.y + 8, 820, 1 - q);
        const sag = 160 + rnd(k) * 120;
        const col = ['#FF3B5C', '#FFE14D', '#3DF2FF', '#B6FF3D'][k % 4];
        return (
          <g key={k}>
            <path d={`M${A.x} ${A.y + 8} C${A.x} ${A.y + sag} ${bx} ${by + sag} ${bx} ${by}`} stroke={col} strokeWidth={9} fill="none" strokeLinecap="round" />
            <circle cx={A.x} cy={A.y + 8} r={14} fill={col} />
            <circle cx={bx} cy={by} r={14} fill={col} />
          </g>
        );
      })}
    </svg>
  );
};

export const Clock: React.FC<{ t: number; at: number; size?: number }> = ({ t, at, size = 420 }) => {
  const k = Math.max(0, t - at);
  const spin = 1440 * (1 - Math.exp(-k * 2.2));
  return (
    <svg width={size} height={size} viewBox="0 0 200 200">
      <circle cx={100} cy={100} r={92} fill="#fff" stroke="#111" strokeWidth={10} />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={97} y={16} width={6} height={18} fill="#111" transform={`rotate(${i * 30} 100 100)`} />
      ))}
      <rect x={96} y={50} width={8} height={56} rx={4} fill="#111" transform={`rotate(${spin / 12} 100 100)`} />
      <rect x={97.5} y={28} width={5} height={78} rx={3} fill={C.red} transform={`rotate(${spin} 100 100)`} />
      <circle cx={100} cy={100} r={8} fill="#111" />
    </svg>
  );
};
