import React from 'react';
import { INK } from './Person';

/** PIP — the mascot bird that watches every scene and reacts (puffs up into a feather ball when shocked). */
export const Bird: React.FC<{ x: number; y: number; s?: number; t: number; puff?: number; expr?: 'look' | 'shock' | 'laugh' | 'happy' | 'worried'; flip?: boolean; look?: [number, number] }> = ({
  x, y, s = 1, t, puff = 0, expr = 'look', flip = false, look = [0.4, 0],
}) => {
  const r = 58 * (1 + puff * 0.45);
  const flap = Math.sin(t * 28) * (expr === 'shock' ? 30 : expr === 'laugh' ? 18 : 6);
  const bob = expr === 'laugh' ? Math.abs(Math.sin(t * 14)) * -10 : Math.sin(t * 3) * 3;
  const spikes = puff > 0.05
    ? Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r1 = r - 4, r2 = r + 16 * puff;
        const a1 = a - 0.12, a2 = a + 0.12;
        return `M${Math.cos(a1) * r1},${Math.sin(a1) * r1} L${Math.cos(a) * r2},${Math.sin(a) * r2} L${Math.cos(a2) * r1},${Math.sin(a2) * r1}`;
      }).join(' ')
    : '';
  const eye = (ex: number) => {
    if (expr === 'laugh' || expr === 'happy') return <path d={`M${ex - 12},-8 Q${ex},-22 ${ex + 12},-8`} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />;
    const big = expr === 'shock' ? 1.35 : 1;
    return (
      <g>
        <ellipse cx={ex} cy={-12} rx={17 * big} ry={20 * big} fill="#fff" stroke={INK} strokeWidth={5} />
        <circle cx={ex + look[0] * 7} cy={-12 + look[1] * 7} r={expr === 'shock' ? 5 : 8} fill={INK} />
        {expr === 'worried' && <path d={`M${ex - 14},-38 L${ex + 12},-30`} stroke={INK} strokeWidth={5} strokeLinecap="round" transform={ex < 20 ? '' : `scale(-1,1) translate(${-2 * ex},0)`} />}
      </g>
    );
  };
  return (
    <g transform={`translate(${x},${y + bob}) scale(${flip ? -s : s},${s})`}>
      <ellipse cx={0} cy={r + 8 - bob} rx={r * 0.8} ry={12} fill="rgba(0,0,0,0.22)" />
      <path d={`M-8,${r - 6} l-6,22 M8,${r - 6} l6,22`} stroke="#e8902a" strokeWidth={7} strokeLinecap="round" />
      <path d={`M${-r + 6},6 q-40,-6 -46,-30 q26,6 50,10 z`} fill="#f2b12b" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {spikes && <path d={spikes} fill="#f7c843" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
      <defs>
        <radialGradient id="birdg" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#ffe680" /><stop offset="0.6" stopColor="#f7c843" /><stop offset="1" stopColor="#d99a1c" /></radialGradient>
      </defs>
      <circle cx={0} cy={0} r={r} fill="url(#birdg)" stroke={INK} strokeWidth={6} />
      <ellipse cx={8} cy={r * 0.38} rx={r * 0.55} ry={r * 0.42} fill="#fff4d6" />
      <path d={`M-30,-${r - 4} q6,-26 18,-6 q4,-22 14,-2`} fill="#f7c843" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <g transform={`rotate(${-flap},${-r * 0.55},6)`}>
        <ellipse cx={-r * 0.62} cy={14} rx={22} ry={34} fill="#efb52f" stroke={INK} strokeWidth={5} transform={`rotate(25,${-r * 0.62},14)`} />
      </g>
      {eye(4)}{eye(36)}
      {expr === 'laugh' || expr === 'shock'
        ? <path d="M40,6 L74,14 L40,26 Z" fill="#f08a24" stroke={INK} strokeWidth={5} strokeLinejoin="round" transform={expr === 'shock' ? 'rotate(-8,40,16)' : ''} />
        : <path d="M42,4 L74,14 L42,22 Z" fill="#f08a24" stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
      {(expr === 'laugh' || expr === 'shock') && <path d="M42,16 L70,16 L42,30 Z" fill="#c8601a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
    </g>
  );
};

/** The brain character: receives signals, checks its watch. */
export const Brain: React.FC<{ x: number; y: number; s?: number; t: number; expr?: 'calm' | 'alert' | 'late' | 'happy'; watch?: number; glow?: number }> = ({
  x, y, s = 1, t, expr = 'calm', watch = 0, glow = 0,
}) => {
  const lobe = 'M-190,30 C-230,-40 -190,-150 -110,-170 C-80,-230 30,-240 70,-190 C150,-220 230,-140 210,-60 C260,0 220,100 150,110 C120,160 30,170 -10,130 C-70,170 -170,140 -170,80 C-210,70 -210,50 -190,30 Z';
  const folds = [
    'M-150,-60 q40,-30 70,0 q30,30 60,-10', 'M-40,-170 q-10,40 30,60 q40,20 20,70', 'M80,-150 q-30,40 0,70 q40,30 90,10',
    'M-160,40 q50,-20 80,20 q30,40 80,10', 'M40,30 q30,-40 80,-20 q30,20 60,0', 'M-60,-110 q20,30 -10,60',
  ];
  const bob = Math.sin(t * 3) * 6;
  const eyeY = -10;
  const wr = (watch * Math.PI) / 1.4;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${s})`}>
      {glow > 0 && <circle cx={0} cy={-30} r={290} fill="url(#brainGlow)" opacity={glow} />}
      <defs>
        <radialGradient id="brainGlow"><stop offset="0" stopColor="#ffd86b" stopOpacity="0.8" /><stop offset="1" stopColor="#ffd86b" stopOpacity="0" /></radialGradient>
        <radialGradient id="brainFill" cx="0.35" cy="0.3" r="0.85"><stop offset="0" stopColor="#ffc9d3" /><stop offset="0.6" stopColor="#f59bb0" /><stop offset="1" stopColor="#c9607c" /></radialGradient>
      </defs>
      {/* stubby arm with watch */}
      <g transform={`rotate(${-wr * 50},150,60)`}>
        <path d="M150,60 Q230,120 210,180" stroke={INK} strokeWidth={36} fill="none" strokeLinecap="round" />
        <path d="M150,60 Q230,120 210,180" stroke="#f59bb0" strokeWidth={24} fill="none" strokeLinecap="round" />
        <rect x={192} y={140} width={42} height={36} rx={8} fill="#e9e9e9" stroke={INK} strokeWidth={5} transform="rotate(-20,213,158)" />
        <circle cx={213} cy={158} r={11} fill="#fff" stroke={INK} strokeWidth={3} />
        <line x1={213} y1={158} x2={213 + Math.sin(t * 6) * 8} y2={158 - Math.cos(t * 6) * 8} stroke="#d33" strokeWidth={3} />
      </g>
      <path d="M-150,80 Q-220,140 -200,190" stroke={INK} strokeWidth={36} fill="none" strokeLinecap="round" />
      <path d="M-150,80 Q-220,140 -200,190" stroke="#f59bb0" strokeWidth={24} fill="none" strokeLinecap="round" />
      <path d="M-20,130 L-30,220 M40,130 L50,220" stroke={INK} strokeWidth={30} strokeLinecap="round" />
      <path d={lobe} fill="url(#brainFill)" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
      {folds.map((d, i) => <path key={i} d={d} stroke="#b4506c" strokeWidth={8} fill="none" strokeLinecap="round" />)}
      <ellipse cx={-70} cy={-130} rx={50} ry={18} fill="rgba(255,255,255,0.45)" transform="rotate(-20,-70,-130)" />
      {[-45, 45].map((ex) => (
        <g key={ex}>
          <ellipse cx={ex} cy={eyeY} rx={30} ry={expr === 'alert' ? 40 : 34} fill="#fff" stroke={INK} strokeWidth={6} />
          <circle cx={ex + (expr === 'late' ? 12 : 0)} cy={eyeY + (expr === 'late' ? 14 : 0)} r={12} fill={INK} />
          {expr === 'late' && <rect x={ex - 32} y={eyeY - 42} width={64} height={30} fill="#f59bb0" />}
          {expr === 'late' && <line x1={ex - 32} y1={eyeY - 12} x2={ex + 32} y2={eyeY - 12} stroke={INK} strokeWidth={6} />}
        </g>
      ))}
      {expr === 'happy' || expr === 'alert'
        ? <path d="M-30,50 Q0,85 30,50 Z" fill="#5a1d1d" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        : <path d={expr === 'late' ? 'M-24,62 Q0,50 24,62' : 'M-22,55 Q0,68 22,55'} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />}
      {expr === 'late' && <path d="M120,-120 q14,22 0,34 q-14,-12 0,-34 z" fill="#8fd3ff" stroke={INK} strokeWidth={4} />}
    </g>
  );
};
