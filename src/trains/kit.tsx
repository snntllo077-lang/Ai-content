import React from 'react';
import { random } from 'remotion';

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const inv = (a: number, b: number, v: number) => clamp((v - a) / (b - a));
export const easeIO = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const rnd = (s: string | number) => random(`trains-${s}`);
export const mixHex = (a: string, b: string, p: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(p))).toString(16).padStart(2, '0')).join('');
};
/** smooth pseudo-noise in [-1,1] */
export const wob = (t: number, seed: number) =>
  Math.sin(t * 1.7 + seed) * 0.5 + Math.sin(t * 3.1 + seed * 2.3) * 0.3 + Math.sin(t * 5.3 + seed * 0.7) * 0.2;

export const INK = '#1d1a1f';
export const C = {
  skyTop: '#2f7fdc',
  skyBot: '#a9dcff',
  rock1: '#b8401c',
  rock2: '#de6a2c',
  rock3: '#f2a04f',
  rockDark: '#7d2412',
  sand: '#e5975a',
  ballast: '#a69486',
  tie: '#7b4a2b',
  rail: '#5b6068',
  railHi: '#d9dde2',
  green: '#1f8f6a',
  greenDark: '#145f47',
  red: '#d2302c',
  redDark: '#8e1b1a',
  brass: '#f0c04a',
  brick: '#b5523a',
};

// ---------- backgrounds ----------
export const Sky: React.FC<{ t: number; warm?: number }> = ({ t, warm = 0 }) => (
  <g>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={mixHex(C.skyTop, '#e7784a', warm)} />
        <stop offset="1" stopColor={mixHex(C.skyBot, '#ffd59a', warm)} />
      </linearGradient>
    </defs>
    <rect x={-400} y={-400} width={W + 800} height={H + 800} fill="url(#sky)" />
    {[0, 1, 2, 3].map((i) => {
      const x = ((rnd(`cx${i}`) * 1600 + t * (12 + i * 5)) % 1700) - 300;
      const y = 120 + i * 140 + rnd(`cy${i}`) * 60;
      const s = 0.7 + rnd(`cs${i}`) * 0.6;
      return (
        <g key={i} transform={`translate(${x},${y}) scale(${s})`} opacity={0.95}>
          <ellipse cx={0} cy={0} rx={110} ry={38} fill="#fff" />
          <ellipse cx={-60} cy={10} rx={70} ry={30} fill="#fff" />
          <ellipse cx={50} cy={-18} rx={70} ry={44} fill="#fff" />
          <ellipse cx={10} cy={20} rx={120} ry={20} fill="#e3f0fb" />
        </g>
      );
    })}
  </g>
);

/** layered canyon mesas */
export const Mesas: React.FC<{ y: number; t?: number; par?: number }> = ({ y, t = 0, par = 0 }) => {
  const layer = (seed: number, base: number, amp: number, fill: string, stripe: string, shift: number) => {
    const pts: string[] = [`-400,${H + 400}`];
    for (let i = 0; i <= 24; i++) {
      const x = -400 + i * 80 + shift;
      const step = rnd(`m${seed}-${Math.floor(i / 3)}`);
      const h = base - (step > 0.5 ? amp * (0.6 + step * 0.5) : amp * 0.15 * step);
      pts.push(`${x},${h}`);
    }
    pts.push(`${W + 400 + shift},${H + 400}`);
    return (
      <g>
        <polygon points={pts.join(' ')} fill={fill} />
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={-400 + shift} y={base - amp * 0.4 + k * 40} width={W + 800} height={7} fill={stripe} opacity={0.35} />
        ))}
      </g>
    );
  };
  return (
    <g transform={`translate(0,${y})`}>
      {layer(1, 0, 260, C.rock3, '#ffcf8a', -t * 4 * par)}
      {layer(2, 140, 300, C.rock2, '#f7b26a', -t * 9 * par)}
      {layer(3, 300, 260, C.rock1, '#e46a35', -t * 16 * par)}
    </g>
  );
};

/** Rails seen from the side: ties + rail, top of rail at y=0 */
export const SideTrack: React.FC<{ x0?: number; x1?: number; offset?: number; s?: number }> = ({ x0 = -500, x1 = W + 500, offset = 0, s = 1 }) => {
  const ties = [];
  const gap = 70 * s;
  const start = Math.floor((x0 - offset) / gap) * gap + (offset % gap);
  for (let x = start; x < x1; x += gap) ties.push(x);
  return (
    <g>
      <rect x={x0} y={18 * s} width={x1 - x0} height={60 * s} fill={C.ballast} />
      {ties.map((x, i) => (
        <rect key={i} x={x} y={10 * s} width={40 * s} height={18 * s} rx={3} fill={C.tie} stroke={INK} strokeWidth={2} />
      ))}
      <rect x={x0} y={0} width={x1 - x0} height={14 * s} fill={C.rail} stroke={INK} strokeWidth={3} />
      <rect x={x0} y={2 * s} width={x1 - x0} height={3 * s} fill={C.railHi} />
    </g>
  );
};

// ---------- people ----------
export type Expr = 'smirk' | 'angry' | 'shock' | 'grin' | 'squint' | 'happy' | 'yell';
export const Person: React.FC<{
  x: number;
  y: number;
  s?: number;
  hat?: 'cap' | 'top';
  vest?: string;
  face?: string;
  expr?: Expr;
  arms?: 'down' | 'crossed' | 'point' | 'up' | 'hips';
  look?: number; // -1..1 pupils
  step?: number; // walk phase (radians) or undefined
  flip?: boolean;
  mustache?: boolean;
  bob?: number;
}> = ({ x, y, s = 1, hat = 'cap', vest = '#d07a2a', face = '#fbfbfb', expr = 'smirk', arms = 'down', look = 0, step, flip, mustache, bob = 0 }) => {
  const walking = step !== undefined;
  const lA = walking ? Math.sin(step!) * 16 : 0;
  const headY = -250 + bob;
  const eyeY = headY - 6;
  const px = look * 6;
  const brow = (dx: number, tilt: number) => (
    <line x1={dx - 16} y1={eyeY - 26 - tilt} x2={dx + 16} y2={eyeY - 26 + tilt} stroke={INK} strokeWidth={6} strokeLinecap="round" />
  );
  let eyes: React.ReactNode;
  let mouth: React.ReactNode;
  switch (expr) {
    case 'angry':
    case 'yell':
      eyes = (
        <g>
          <circle cx={-20 + px} cy={eyeY} r={7} fill={INK} />
          <circle cx={20 + px} cy={eyeY} r={7} fill={INK} />
          {brow(-22, -9)}
          {brow(22, 9)}
        </g>
      );
      mouth =
        expr === 'yell' ? (
          <g>
            <ellipse cx={0} cy={headY + 30} rx={24} ry={20} fill="#5b1020" stroke={INK} strokeWidth={4} />
            <ellipse cx={0} cy={headY + 40} rx={13} ry={7} fill="#e0506a" />
          </g>
        ) : (
          <path d={`M -18 ${headY + 34} Q 0 ${headY + 22} 18 ${headY + 34}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
        );
      break;
    case 'shock':
      eyes = (
        <g>
          <circle cx={-22} cy={eyeY} r={14} fill="#fff" stroke={INK} strokeWidth={4} />
          <circle cx={22} cy={eyeY} r={14} fill="#fff" stroke={INK} strokeWidth={4} />
          <circle cx={-22 + px} cy={eyeY} r={5} fill={INK} />
          <circle cx={22 + px} cy={eyeY} r={5} fill={INK} />
        </g>
      );
      mouth = <ellipse cx={0} cy={headY + 32} rx={10} ry={14} fill="#5b1020" stroke={INK} strokeWidth={4} />;
      break;
    case 'grin':
    case 'happy':
      eyes =
        expr === 'grin' ? (
          <g>
            <circle cx={-22} cy={eyeY} r={13} fill="#fff" stroke={INK} strokeWidth={4} />
            <circle cx={22} cy={eyeY} r={13} fill="#fff" stroke={INK} strokeWidth={4} />
            <circle cx={-22 + px} cy={eyeY} r={6} fill={INK} />
            <circle cx={22 + px} cy={eyeY} r={6} fill={INK} />
          </g>
        ) : (
          <g>
            <path d={`M -32 ${eyeY + 4} Q -20 ${eyeY - 10} -8 ${eyeY + 4}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d={`M 8 ${eyeY + 4} Q 20 ${eyeY - 10} 32 ${eyeY + 4}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
          </g>
        );
      mouth = (
        <path d={`M -28 ${headY + 22} Q 0 ${headY + 56} 28 ${headY + 22} Z`} fill="#fff" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      );
      break;
    case 'squint':
      eyes = (
        <g>
          <line x1={-32} y1={eyeY} x2={-10} y2={eyeY} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <line x1={10} y1={eyeY} x2={32} y2={eyeY} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          {brow(-22, -5)}
          {brow(22, 5)}
        </g>
      );
      mouth = <line x1={-14} y1={headY + 32} x2={14} y2={headY + 30} stroke={INK} strokeWidth={5} strokeLinecap="round" />;
      break;
    default:
      eyes = (
        <g>
          <circle cx={-20 + px} cy={eyeY} r={7} fill={INK} />
          <circle cx={20 + px} cy={eyeY} r={7} fill={INK} />
          {brow(-22, 3)}
          {brow(22, -6)}
        </g>
      );
      mouth = <path d={`M -16 ${headY + 30} Q 4 ${headY + 40} 20 ${headY + 24}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />;
  }
  const sh = -180;
  const armPath = (side: number) => {
    const sx = side * 34;
    switch (arms) {
      case 'crossed':
        return `M ${sx} ${sh + 10} L ${side * 26} ${sh + 55} L ${-side * 30} ${sh + 45}`;
      case 'point':
        return side > 0 ? `M ${sx} ${sh + 10} L ${sx + 70} ${sh - 30} L ${sx + 125} ${sh - 60}` : `M ${sx} ${sh + 10} L ${sx - 10} ${sh + 70} L ${sx - 6} ${sh + 115}`;
      case 'up':
        return `M ${sx} ${sh + 10} L ${sx + side * 45} ${sh - 50} L ${sx + side * 60} ${sh - 115}`;
      case 'hips':
        return `M ${sx} ${sh + 10} L ${sx + side * 45} ${sh + 55} L ${sx + side * 8} ${sh + 95}`;
      default: {
        const sw = walking ? side * Math.sin(step!) * 14 : 0;
        return `M ${sx} ${sh + 10} L ${sx + side * 10 + sw} ${sh + 70} L ${sx + side * 8 + sw * 1.6} ${sh + 120}`;
      }
    }
  };
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      <ellipse cx={0} cy={4} rx={70} ry={14} fill="#000" opacity={0.18} />
      {/* legs */}
      <path d={`M -14 -92 L ${-16 + lA} -8`} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={`M 14 -92 L ${16 - lA} -8`} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <ellipse cx={-22 + lA} cy={-6} rx={18} ry={9} fill={INK} />
      <ellipse cx={22 - lA} cy={-6} rx={18} ry={9} fill={INK} />
      {/* body */}
      <rect x={-40} y={-196 + bob * 0.5} width={80} height={112} rx={22} fill="#f4f1ea" stroke={INK} strokeWidth={5} />
      <path d={`M -40 ${-170 + bob * 0.5} L -40 -96 Q -40 -84 -28 -84 L -6 -84 L -6 ${-150 + bob * 0.5} Z`} fill={vest} stroke={INK} strokeWidth={4} />
      <path d={`M 40 ${-170 + bob * 0.5} L 40 -96 Q 40 -84 28 -84 L 6 -84 L 6 ${-150 + bob * 0.5} Z`} fill={vest} stroke={INK} strokeWidth={4} />
      <circle cx={-14} cy={-120} r={4} fill={C.brass} stroke={INK} strokeWidth={2} />
      <circle cx={14} cy={-120} r={4} fill={C.brass} stroke={INK} strokeWidth={2} />
      <path d={armPath(-1)} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={armPath(1)} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* head */}
      <defs>
        <radialGradient id={`hd${face}`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.7" stopColor={face} />
          <stop offset="1" stopColor={mixHex(face, '#000000', 0.18)} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={headY} r={66} fill={`url(#hd${face})`} stroke={INK} strokeWidth={5} />
      {eyes}
      {mustache && (
        <path d={`M -34 ${headY + 22} Q -16 ${headY + 6} 0 ${headY + 18} Q 16 ${headY + 6} 34 ${headY + 22} Q 16 ${headY + 22} 0 ${headY + 26} Q -16 ${headY + 22} -34 ${headY + 22} Z`} fill="#3a2a22" stroke={INK} strokeWidth={3} />
      )}
      {mouth}
      {hat === 'cap' ? (
        <g>
          <path d={`M -64 ${headY - 26} Q -60 ${headY - 92} 0 ${headY - 92} Q 62 ${headY - 92} 66 ${headY - 26} Z`} fill="#3c5f99" stroke={INK} strokeWidth={5} />
          {[-40, -20, 0, 20, 40].map((sx) => (
            <path key={sx} d={`M ${sx} ${headY - 30} Q ${sx * 0.9} ${headY - 70} ${sx * 0.6} ${headY - 90}`} stroke="#e8eef8" strokeWidth={6} fill="none" />
          ))}
          <path d={`M -10 ${headY - 30} Q 50 ${headY - 40} 92 ${headY - 20} Q 50 ${headY - 16} -10 ${headY - 22} Z`} fill="#2a4370" stroke={INK} strokeWidth={4} />
          {/* goggles */}
          <rect x={-58} y={headY - 52} width={116} height={10} fill="#5a3b22" />
          <circle cx={-22} cy={headY - 48} r={16} fill="#9fd3e8" stroke={INK} strokeWidth={4} />
          <circle cx={22} cy={headY - 48} r={16} fill="#9fd3e8" stroke={INK} strokeWidth={4} />
        </g>
      ) : (
        <g>
          <rect x={-46} y={headY - 150} width={92} height={96} rx={6} fill="#2a2630" stroke={INK} strokeWidth={5} />
          <rect x={-46} y={headY - 78} width={92} height={14} fill="#9b2e2e" />
          <ellipse cx={0} cy={headY - 54} rx={78} ry={14} fill="#2a2630" stroke={INK} strokeWidth={5} />
        </g>
      )}
    </g>
  );
};

// ---------- locomotives ----------
export const Wheel: React.FC<{ x: number; y: number; r: number; rot: number; tire?: string }> = ({ x, y, r, rot, tire = '#3a3d44' }) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={r} fill={tire} stroke={INK} strokeWidth={5} />
    <circle r={r * 0.82} fill="#c9a54a" stroke={INK} strokeWidth={3} />
    <g transform={`rotate(${rot})`}>
      {Array.from({ length: 10 }, (_, i) => (
        <line key={i} x1={0} y1={0} x2={Math.cos((i * Math.PI) / 5) * r * 0.8} y2={Math.sin((i * Math.PI) / 5) * r * 0.8} stroke="#7a5a1c" strokeWidth={r * 0.09} />
      ))}
      <circle cx={r * 0.5} cy={0} r={r * 0.12} fill="#555" stroke={INK} strokeWidth={2} />
    </g>
    <circle r={r * 0.18} fill="#555" stroke={INK} strokeWidth={3} />
  </g>
);

/** Side-view steam locomotive, facing left. Origin = rail top under middle driver. */
export const Loco: React.FC<{ x: number; y: number; s?: number; body?: string; dark?: string; dist: number; t: number; smoke?: number; flip?: boolean; tilt?: number }> = ({
  x, y, s = 1, body = C.green, dark = C.greenDark, dist, t, smoke = 1, flip, tilt = 0,
}) => {
  const rot = (dist / (2 * Math.PI * 52)) * 360;
  const crank = (rot * Math.PI) / 180;
  const cx = Math.cos(crank) * 26;
  const cy = Math.sin(crank) * 26;
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt}) scale(${flip ? -s : s},${s})`}>
      {/* smoke */}
      {smoke > 0 &&
        Array.from({ length: 7 }, (_, i) => {
          const life = ((t * 1.2 + i / 7) % 1 + 1) % 1;
          const px = -175 + life * 260 + Math.sin(i * 3 + t) * 10;
          const py = -300 - life * 260;
          const r = 26 + life * 80;
          return <circle key={i} cx={px} cy={py} r={r} fill={mixHex('#f4f4f4', '#9a9aa2', life)} opacity={(1 - life) * 0.9 * smoke} />;
        })}
      <rect x={-260} y={-78} width={540} height={26} fill="#2a2a30" stroke={INK} strokeWidth={4} />
      {/* cowcatcher */}
      <path d="M -260 -60 L -330 -6 L -250 -6 Z" fill={C.red} stroke={INK} strokeWidth={4} />
      {/* boiler */}
      <rect x={-250} y={-210} width={380} height={130} rx={60} fill={body} stroke={INK} strokeWidth={5} />
      <rect x={-230} y={-196} width={340} height={22} rx={11} fill="#fff" opacity={0.22} />
      {[-150, -50, 50].map((bx) => (
        <rect key={bx} x={bx} y={-210} width={14} height={130} fill={C.brass} stroke={INK} strokeWidth={3} />
      ))}
      <rect x={-260} y={-206} width={50} height={122} rx={20} fill="#2a2a30" stroke={INK} strokeWidth={4} />
      {/* stack, dome */}
      <path d="M -200 -206 L -214 -300 L -146 -300 L -160 -206 Z" fill="#2a2a30" stroke={INK} strokeWidth={5} />
      <rect x={-222} y={-318} width={84} height={22} rx={6} fill="#2a2a30" stroke={INK} strokeWidth={4} />
      <path d="M -70 -206 Q -70 -254 -40 -254 Q -10 -254 -10 -206 Z" fill={C.brass} stroke={INK} strokeWidth={4} />
      {/* headlight */}
      <rect x={-262} y={-268} width={50} height={46} rx={8} fill={C.brass} stroke={INK} strokeWidth={4} />
      <circle cx={-262} cy={-245} r={16} fill="#fff7c2" stroke={INK} strokeWidth={3} />
      {/* cab */}
      <rect x={120} y={-300} width={150} height={240} rx={8} fill={dark} stroke={INK} strokeWidth={5} />
      <rect x={150} y={-270} width={90} height={70} rx={8} fill="#cfe9f6" stroke={INK} strokeWidth={4} />
      <path d="M 104 -300 L 290 -300 L 280 -330 L 114 -330 Z" fill="#2a2a30" stroke={INK} strokeWidth={5} />
      {/* wheels */}
      <Wheel x={-200} y={-30} r={30} rot={rot * 1.7} />
      <Wheel x={-90} y={-52} r={52} rot={rot} />
      <Wheel x={30} y={-52} r={52} rot={rot} />
      <Wheel x={150} y={-52} r={52} rot={rot} />
      {/* rods */}
      <line x1={-90 + cx} y1={-52 + cy} x2={150 + cx} y2={-52 + cy} stroke="#b9bcc4" strokeWidth={11} strokeLinecap="round" />
      <line x1={-90 + cx} y1={-52 + cy} x2={-230} y2={-96} stroke="#9a9ea8" strokeWidth={9} strokeLinecap="round" />
      <rect x={-262} y={-112} width={60} height={34} rx={6} fill="#4a4d55" stroke={INK} strokeWidth={4} />
    </g>
  );
};

/** Front view of a locomotive. Origin = centre between rails at rail top. */
export const LocoFront: React.FC<{ x: number; y: number; s?: number; body?: string; roll?: number; t: number; dx?: number }> = ({ x, y, s = 1, body = C.green, roll = 0, t, dx = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <g transform={`translate(${dx},0) rotate(${roll},0,-40)`}>
      {/* smoke */}
      {Array.from({ length: 6 }, (_, i) => {
        const life = ((t * 1.1 + i / 6) % 1 + 1) % 1;
        return <circle key={i} cx={Math.sin(i * 2.1) * 30 * life} cy={-560 - life * 300} r={30 + life * 90} fill={mixHex('#f4f4f4', '#9a9aa2', life)} opacity={(1 - life) * 0.85} />;
      })}
      {/* cab behind */}
      <rect x={-210} y={-520} width={420} height={300} rx={14} fill={mixHex(body, '#000000', 0.35)} stroke={INK} strokeWidth={6} />
      <path d="M -235 -520 L 235 -520 L 215 -560 L -215 -560 Z" fill="#2a2a30" stroke={INK} strokeWidth={6} />
      {/* stack */}
      <path d="M -45 -380 L -60 -540 L 60 -540 L 45 -380 Z" fill="#2a2a30" stroke={INK} strokeWidth={6} />
      {/* boiler face */}
      <circle cx={0} cy={-300} r={165} fill={body} stroke={INK} strokeWidth={7} />
      <circle cx={0} cy={-300} r={128} fill="#2a2a30" stroke={INK} strokeWidth={6} />
      <circle cx={0} cy={-300} r={128} fill="url(#shine)" opacity={0.4} />
      <defs>
        <radialGradient id="shine" cx="0.35" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={-300} r={34} fill={C.brass} stroke={INK} strokeWidth={4} />
      {/* headlight */}
      <rect x={-50} y={-505} width={100} height={80} rx={14} fill={C.brass} stroke={INK} strokeWidth={5} />
      <circle cx={0} cy={-465} r={30} fill="#fff7c2" stroke={INK} strokeWidth={4} />
      {/* buffer beam */}
      <rect x={-240} y={-140} width={480} height={56} rx={6} fill={C.red} stroke={INK} strokeWidth={6} />
      <path d="M -200 -84 L -120 -10 L 120 -10 L 200 -84 Z" fill={C.redDark} stroke={INK} strokeWidth={5} />
      {/* axle + conical wheels */}
      <rect x={-235} y={-72} width={470} height={18} fill="#555" stroke={INK} strokeWidth={4} />
    </g>
    {/* wheels drawn upright on rails (they follow dx, not roll) */}
    <g transform={`translate(${dx},0)`}>
      <path d="M -250 -110 L -215 -110 L -205 0 L -260 0 Z" fill="#3a3d44" stroke={INK} strokeWidth={5} />
      <path d="M 250 -110 L 215 -110 L 205 0 L 260 0 Z" fill="#3a3d44" stroke={INK} strokeWidth={5} />
    </g>
  </g>
);

/** rails seen head-on (two rail heads + ballast). Origin centre at rail top. */
export const FrontRails: React.FC<{ x: number; y: number; s?: number; gauge?: number }> = ({ x, y, s = 1, gauge = 232 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-420} y={36} width={840} height={60} fill={C.tie} stroke={INK} strokeWidth={4} />
    {[-1, 1].map((sd) => (
      <g key={sd} transform={`translate(${sd * gauge},0)`}>
        <rect x={-20} y={0} width={40} height={14} rx={4} fill={C.rail} stroke={INK} strokeWidth={4} />
        <rect x={-7} y={12} width={14} height={20} fill={C.rail} stroke={INK} strokeWidth={3} />
        <rect x={-26} y={30} width={52} height={8} fill={C.rail} stroke={INK} strokeWidth={3} />
      </g>
    ))}
  </g>
);

/** star burst of sparks */
export const Sparks: React.FC<{ x: number; y: number; t: number; n?: number; spread?: number; dir?: number; len?: number }> = ({ x, y, t, n = 16, spread = 70, dir = -90, len = 220 }) => (
  <g transform={`translate(${x},${y})`}>
    {Array.from({ length: n }, (_, i) => {
      const life = ((t * 3 + rnd(`sp${i}`)) % 1 + 1) % 1;
      const a = ((dir + (rnd(`sa${i}`) - 0.5) * spread) * Math.PI) / 180;
      const d = life * len * (0.6 + rnd(`sl${i}`) * 0.6);
      const gx = Math.cos(a) * d;
      const gy = Math.sin(a) * d + life * life * 120;
      return (
        <line key={i} x1={gx} y1={gy} x2={gx - Math.cos(a) * 26} y2={gy - Math.sin(a) * 26} stroke={i % 3 ? '#ffd45a' : '#fff6c8'} strokeWidth={6} strokeLinecap="round" opacity={1 - life} />
      );
    })}
  </g>
);

export const SpeedLines: React.FC<{ t: number; dir?: number; n?: number; opacity?: number }> = ({ t, dir = 1, n = 14, opacity = 0.6 }) => (
  <g opacity={opacity}>
    {Array.from({ length: n }, (_, i) => {
      const y = 200 + rnd(`sl-y${i}`) * 1500;
      const len = 200 + rnd(`sl-l${i}`) * 300;
      const x = ((rnd(`sl-x${i}`) * 2000 - t * 2400 * dir) % 2000 + 2000) % 2000 - 500;
      return <rect key={i} x={x} y={y} width={len} height={6} rx={3} fill="#fff" />;
    })}
  </g>
);
