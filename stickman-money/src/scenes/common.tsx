import React from 'react';
import { useCurrentFrame } from 'remotion';
import { back, FPS, rand, SceneT, sceneClock, tw } from '../lib/anim';
import { C, FONT, Moon, Skyline, Spot, Stars, Win, Couch, Room, Table, Chair, Bed } from '../world/World';

export const useScene = (sc: SceneT) => {
  const f = useCurrentFrame();
  const { L, E, D } = sceneClock(sc);
  /** frame at a fraction through line i */
  const at = (i: number, frac = 0) => Math.round(L(i) + (E(i) - L(i)) * frac);
  return { f, L, E, D, at, sec: (s: number) => Math.round(s * FPS) };
};

/** 0 -> 1 with overshoot, starting at f0. */
export const pop = (f: number, f0: number, len = 12) => tw(f, f0, f0 + len, 0, 1, back);
export const fadeIn = (f: number, f0: number, len = 10) => tw(f, f0, f0 + len, 0, 1);

export const Label: React.FC<{ x: number; y: number; text: string; size?: number; color?: string; o?: number; weight?: number; anchor?: 'start' | 'middle' | 'end'; spacing?: number; italic?: boolean }> = ({ x, y, text, size = 40, color = C.ink, o = 1, weight = 800, anchor = 'middle', spacing = 1, italic }) => (
  <text x={x} y={y} fontSize={size} fontFamily={FONT} fontWeight={weight} fill={color} opacity={o} textAnchor={anchor} letterSpacing={spacing} fontStyle={italic ? 'italic' : undefined}>{text}</text>
);

/** Penthouse at night: dark interior, glass wall over a glowing city far below. */
export const Penthouse: React.FC<{ f: number; cage?: number; dim?: number; couch?: boolean }> = ({ f, cage = 0, dim = 0, couch = true }) => (
  <g>
    <rect x={-800} y={-600} width={3600} height={2400} fill="#20232b" />
    <Win id="pw" x={200} y={110} w={1520} h={690} sky="#151a27" frame="#0e0f13">
      <Stars f={f} n={60} y1={500} />
      <Moon x={1450} y={230} r={38} />
      <Skyline y={1000} seed={7} n={30} x0={180} w={1600} color="#2b3142" lit={0.45} hMin={80} hMax={300} f={f} />
      <Skyline y={1060} seed={9} n={22} x0={150} w={1650} color="#22283a" lit={0.5} hMin={60} hMax={240} f={f} />
      <rect x={200} y={700} width={1520} height={100} fill="#f2c96b" opacity={0.08} />
    </Win>
    {cage > 0 && Array.from({ length: 13 }).map((_, i) => (
      <rect key={i} x={230 + i * 118} y={110 + (1 - cage) * -700} width={16} height={690} fill={C.gold} opacity={0.9} stroke={C.goldDark} strokeWidth={3} />
    ))}
    <rect x={-800} y={860} width={3600} height={800} fill="#15171d" />
    <line x1={-800} y1={860} x2={2800} y2={860} stroke="#0a0b0e" strokeWidth={5} />
    <rect x={200} y={866} width={1520} height={60} fill="#f2c96b" opacity={0.05} />
    {couch && <Couch x={560} y={860} w={460} color="#3a3e48" />}
    <g>
      <line x1={1820} y1={860} x2={1820} y2={560} stroke={C.gold} strokeWidth={6} />
      <path d="M1770,560 L1870,560 L1850,500 L1790,500Z" fill={C.gold} opacity={0.9} />
      <Spot id="plamp" x={1820} y={600} rx={200} ry={260} color={C.warm} o={0.18} />
    </g>
    {dim > 0 && <rect x={-800} y={-600} width={3600} height={2400} fill="#000" opacity={dim} />}
  </g>
);

/** Sam's tiny old apartment. */
export const Apartment: React.FC<{ f: number; night?: boolean; dawn?: number }> = ({ f, night, dawn = 0 }) => {
  const sky = night ? '#2c3446' : dawn ? `rgb(${Math.round(110 + dawn * 120)},${Math.round(110 + dawn * 80)},${Math.round(140 + dawn * 30)})` : '#a9bccc';
  return (
    <g>
      <Room wall={night ? '#8c8578' : '#d6cdbd'} floor={night ? '#6e604f' : '#a68d70'} floorY={860} />
      {/* wallpaper stripes */}
      {Array.from({ length: 30 }).map((_, i) => <rect key={i} x={-400 + i * 100} y={-600} width={4} height={1460} fill="#000" opacity={0.04} />)}
      <Win id="aw" x={1080} y={250} w={300} h={260} sky={sky}>
        {night && <Stars f={f} n={20} y1={520} />}
        <Skyline y={560} seed={3} n={6} x0={1070} w={330} color={night ? '#1e2330' : '#7d8797'} lit={night ? 0.5 : 0} hMin={60} hMax={180} />
      </Win>
      {/* kitchenette */}
      <rect x={1500} y={700} width={360} height={160} fill="#8f8473" stroke={C.ink} strokeWidth={6} />
      <rect x={1490} y={690} width={380} height={18} fill="#c9c2b4" stroke={C.ink} strokeWidth={5} />
      <path d="M1640,690 L1640,640 Q1640,620 1670,620 L1690,620 L1690,632" stroke={C.ink} strokeWidth={7} fill="none" />
      {[0, 1].map((k) => { const t = ((f + k * 22) % 44) / 44; return <path key={k} d="M1690,640 q-5,9 0,13 q5,-4 0,-13Z" fill="#8fc1e0" transform={`translate(0,${t * 46})`} opacity={1 - t * 0.6} />; })}
      {/* poster */}
      <rect x={640} y={300} width={150} height={200} fill="#c4b49a" stroke={C.ink} strokeWidth={5} />
      <circle cx={715} cy={380} r={40} fill="#b3342b" opacity={0.6} />
      <rect x={-200} y={-600} width={2400} height={1460} fill={night ? '#0b0d16' : '#000'} opacity={night ? 0.25 : 0} />
    </g>
  );
};

/** Rooftop at night with the city behind. */
export const Rooftop: React.FC<{ f: number; lights?: boolean }> = ({ f, lights = true }) => (
  <g>
    <rect x={-1000} y={-800} width={4000} height={2600} fill="#28304a" />
    <rect x={-1000} y={300} width={4000} height={600} fill="#3a3f5c" opacity={0.6} />
    <Stars f={f} n={90} y1={500} />
    <Moon x={1500} y={190} r={52} />
    <Skyline y={760} seed={21} n={22} x0={-700} w={3400} color="#353b52" lit={0.25} hMin={160} hMax={420} f={f} />
    <Skyline y={820} seed={23} n={18} x0={-800} w={3600} color="#262b3d" lit={0.4} hMin={80} hMax={300} f={f} />
    <rect x={-1000} y={800} width={4000} height={900} fill="#1c1f29" />
    <rect x={-1000} y={780} width={4000} height={28} fill="#30343f" stroke={C.ink} strokeWidth={4} />
    {/* water tower */}
    <g transform="translate(250,780)" stroke={C.ink} strokeWidth={6}>
      <line x1={-50} y1={0} x2={-40} y2={-150} /><line x1={50} y1={0} x2={40} y2={-150} />
      <rect x={-70} y={-280} width={140} height={130} fill="#4a4036" />
      <path d="M-78,-280 L0,-330 L78,-280Z" fill="#3b332b" />
    </g>
    {lights && (
      <g>
        <path d="M-200,420 Q700,520 1600,400 Q2100,360 2400,430" stroke={C.ink} strokeWidth={2} fill="none" />
        {Array.from({ length: 24 }).map((_, i) => {
          const t = i / 23, x = -200 + t * 2600;
          const y = t < 0.69 ? 420 + Math.sin(t / 0.69 * Math.PI) * 70 - t * 20 : 400 + Math.sin((t - 0.69) / 0.31 * Math.PI) * 30;
          return <g key={i}><circle cx={x} cy={y + 10} r={14} fill={C.warm} opacity={0.18 + 0.08 * Math.sin(f / 20 + i)} /><circle cx={x} cy={y + 10} r={6} fill="#ffe7a6" /></g>;
        })}
      </g>
    )}
  </g>
);

/** Mom's kitchen. */
export const MomKitchen: React.FC<{ f: number; lonely?: boolean }> = ({ f, lonely }) => (
  <g>
    <Room wall={lonely ? '#9c9384' : '#e3cfae'} floor={lonely ? '#6d6253' : '#9c7f5f'} floorY={860} />
    <Win id="mkw" x={760} y={240} w={260} h={240} sky={lonely ? '#56607a' : '#bcd0dd'} />
    <rect x={1150} y={690} width={320} height={170} fill="#b9a487" stroke={C.ink} strokeWidth={6} />
    <rect x={1190} y={640} width={110} height={50} rx={6} fill="#555" stroke={C.ink} strokeWidth={5} />
    {!lonely && [0, 1, 2].map((k) => { const t = ((f + k * 20) % 60) / 60; return <path key={k} d={`M${1220 + k * 25},630 q-10,-20 0,-40`} stroke="#fff" strokeWidth={4} fill="none" opacity={(1 - t) * 0.5} transform={`translate(0,${-t * 40})`} />; })}
    <g transform="translate(560,300)">
      <circle r={52} fill="#f4f1e8" stroke={C.ink} strokeWidth={6} />
      <line x1={0} y1={0} x2={0} y2={-34} stroke={C.ink} strokeWidth={5} transform={`rotate(${f * 0.5})`} />
      <line x1={0} y1={0} x2={24} y2={0} stroke={C.ink} strokeWidth={6} transform={`rotate(${f * 0.04})`} />
    </g>
    {lonely && <rect x={-1000} y={-600} width={4000} height={2400} fill="#101320" opacity={0.25} />}
  </g>
);

export { C, FONT, rand, Table, Chair, Bed, Spot };
