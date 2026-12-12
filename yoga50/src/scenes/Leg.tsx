import React from 'react';
import { INK } from '../components/Person';
import { HatchDefs } from '../components/Fx';

/** Cross-section of the lower leg (tall canvas coords: 1080 wide). Sensors glow lime, the nerve glows orange — the reference's acid/wire palette. */
export const SENSORS: [number, number][] = [
  [405, 2380], [612, 2352], [470, 2470], [566, 2418], [392, 2560], [660, 2522], [760, 2560], [850, 2592], [520, 2600],
];
const HUB: [number, number] = [505, 2290];
export const NERVE: [number, number][] = [HUB, [512, 1950], [530, 1600], [522, 1300], [540, 1050], [540, 760]];

export const along = (pts: [number, number][], k: number): [number, number] => {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const tot = seg.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, k)) * tot;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) { const f = d / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; }
    d -= seg[i];
  }
  return pts[pts.length - 1];
};

const OUTLINE = 'M330,1240 C318,1700 360,2100 382,2340 C350,2420 318,2500 330,2580 Q342,2656 424,2660 L884,2660 Q956,2654 944,2590 Q932,2538 860,2518 C760,2478 684,2418 642,2352 C640,2100 690,1700 662,1240 Z';

export const LegCutaway: React.FC<{
  t: number; reveal?: number; sensorsOn?: number; glow?: number; pulses?: number[]; pulseBright?: number; showNerve?: number;
}> = ({ t, reveal = 1, sensorsOn = 9, glow = 1, pulses = [], pulseBright = 1, showNerve = 1 }) => {
  const nerveD = 'M' + NERVE.map((p) => p.join(',')).join(' L');
  return (
    <g>
      <HatchDefs id="hatchLeg" bg="#dcd7cf" line="#9a948b" />
      <defs>
        <linearGradient id="muscle" x1="0" x2="1"><stop offset="0" stopColor="#7a2c39" /><stop offset="0.5" stopColor="#a8414f" /><stop offset="1" stopColor="#6c2532" /></linearGradient>
        <linearGradient id="bone" x1="0" x2="1"><stop offset="0" stopColor="#fff6df" /><stop offset="1" stopColor="#d9c9a3" /></linearGradient>
        <radialGradient id="sglow"><stop offset="0" stopColor="#d7ff4a" stopOpacity="0.95" /><stop offset="0.4" stopColor="#b8f02a" stopOpacity="0.45" /><stop offset="1" stopColor="#b8f02a" stopOpacity="0" /></radialGradient>
        <radialGradient id="pglow"><stop offset="0" stopColor="#fff2b0" stopOpacity="1" /><stop offset="0.3" stopColor="#ff9a2e" stopOpacity="0.8" /><stop offset="1" stopColor="#ff7a1a" stopOpacity="0" /></radialGradient>
        <clipPath id="legClip"><path d={OUTLINE} /></clipPath>
        <clipPath id="revealClip"><rect x={1080 - 1300 * reveal} y={0} width={1400} height={4000} /></clipPath>
        <filter id="nb"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      {/* skin (before reveal) */}
      <path d={OUTLINE} fill="#f0c29d" stroke={INK} strokeWidth={10} />
      <g clipPath="url(#revealClip)">
        <g clipPath="url(#legClip)">
          <rect x={0} y={1200} width={1080} height={1600} fill="url(#muscle)" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${360 + i * 26},1240 C${350 + i * 26},1700 ${380 + i * 22},2100 ${400 + i * 20},2330`} stroke="rgba(255,190,200,0.16)" strokeWidth={6} fill="none" />)}
          {/* bones */}
          <rect x={440} y={1200} width={124} height={1130} rx={50} fill="url(#bone)" stroke={INK} strokeWidth={7} />
          <rect x={590} y={1200} width={46} height={1100} rx={22} fill="url(#bone)" stroke={INK} strokeWidth={6} />
          <ellipse cx={510} cy={2400} rx={92} ry={62} fill="url(#bone)" stroke={INK} strokeWidth={7} />
          <ellipse cx={428} cy={2560} rx={80} ry={66} fill="url(#bone)" stroke={INK} strokeWidth={7} />
          {[0, 1, 2].map((i) => <rect key={i} x={580} y={2452 + i * 46} width={300} height={34} rx={17} fill="url(#bone)" stroke={INK} strokeWidth={6} transform={`rotate(${14 - i * 4},580,${2470 + i * 46})`} />)}
        </g>
        {/* cut shell, hatched like the reference's cross-sections */}
        <path d={OUTLINE} fill="none" stroke="url(#hatchLeg)" strokeWidth={44} clipPath="url(#legClip)" />
        <path d={OUTLINE} fill="none" stroke={INK} strokeWidth={10} />
        <path d={OUTLINE} fill="none" stroke={INK} strokeWidth={5} transform="translate(0,0)" clipPath="url(#legClip)" strokeDasharray="0" opacity={0} />
        {/* nerve */}
        {showNerve > 0 && (
          <g opacity={showNerve}>
            {SENSORS.map((s, i) => <path key={i} d={`M${s[0]},${s[1]} Q${(s[0] + HUB[0]) / 2 + 20},${(s[1] + HUB[1]) / 2} ${HUB[0]},${HUB[1]}`} stroke="#ff8a2a" strokeWidth={7} fill="none" opacity={0.85} />)}
            <path d={nerveD} stroke="#ff7a1a" strokeWidth={30} fill="none" filter="url(#nb)" opacity={0.35 * glow + 0.1} strokeLinejoin="round" />
            <path d={nerveD} stroke={INK} strokeWidth={20} fill="none" strokeLinejoin="round" />
            <path d={nerveD} stroke="#ff9a3a" strokeWidth={11} fill="none" strokeLinejoin="round" />
          </g>
        )}
        {/* sensors */}
        {SENSORS.map((s, i) => {
          const on = Math.max(0, Math.min(1, sensorsOn - i));
          if (on <= 0) return null;
          const fl = glow * (0.85 + 0.15 * Math.sin(t * 9 + i * 1.3));
          return (
            <g key={i} transform={`translate(${s[0]},${s[1]}) scale(${on})`}>
              <circle r={70} fill="url(#sglow)" opacity={fl} />
              <circle r={17} fill={glow > 0.5 ? '#e4ff6a' : '#8f9a5a'} stroke={INK} strokeWidth={5} />
              <circle r={6} cx={-4} cy={-5} fill="#fff" opacity={0.4 + 0.6 * glow} />
            </g>
          );
        })}
        {pulses.map((k, i) => {
          if (k <= 0 || k >= 1) return null;
          const [x, y] = along(NERVE, k);
          return <g key={i}><circle cx={x} cy={y} r={60} fill="url(#pglow)" opacity={pulseBright} /><circle cx={x} cy={y} r={13} fill="#fff8d8" opacity={pulseBright} /></g>;
        })}
      </g>
    </g>
  );
};

export const DarkBG: React.FC<{ h?: number }> = ({ h = 3000 }) => (
  <svg width={1080} height={h + 1600} viewBox={`0 -800 1080 ${h + 1600}`} style={{ position: 'absolute', left: 0, top: -800 }}>
    <defs>
      <linearGradient id="dbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1d2c" /><stop offset="0.5" stopColor="#123346" /><stop offset="1" stopColor="#0c2232" /></linearGradient>
      <pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80,0 L0,0 0,80" stroke="#1d4760" strokeWidth={2} fill="none" /></pattern>
    </defs>
    <rect y={-800} width={1080} height={h + 1600} fill="url(#dbg)" />
    <rect y={-800} width={1080} height={h + 1600} fill="url(#grid)" opacity={0.5} />
  </svg>
);
