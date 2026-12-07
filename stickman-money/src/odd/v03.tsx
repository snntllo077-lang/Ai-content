import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v03.json';
import SPEC from '../../script/odd/v03.json';
import { POSE, idle, poseKeys, walker } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  W, H, INK, MUSTARD, tw, ease, easeOut, easeIn, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow, pop,
  Sky, Ground, Haze, Ridge, Motes, Smoke, Toon, TopText, Chip, Short, TLData, Spec,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V03_FRAMES = C.FR;

const YANG: Look = { hat: 'cap', capColor: '#4a6a3a', body: '#3a5a7a', hair: 'none' };
const NB1: Look = { hair: 'bun', body: '#9a5a4a' };
const NB2: Look = { hair: 'tuft', body: '#5a7a5a' };
const NB3: Look = { hair: 'slick', body: '#7a6a9a' };

// ------------------------------------------------------------------ props
/** Friendly cartoon snake: x,y = head. len px, col, wiggle phase. */
const Snake: React.FC<{ x: number; y: number; s?: number; f: number; col?: string; seed?: number; up?: number; facing?: number }> = ({ x, y, s = 1, f, col = '#6aa84f', seed = 1, up = 0, facing = 1 }) => {
  const pts: string[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(`${(-t * 220).toFixed(1)},${(Math.sin(t * 6 + f / 6 + seed) * 22 * t + t * 10 - (1 - t) * up * 60).toFixed(1)}`);
  }
  return (
    <g transform={`translate(${x},${y}) scale(${s * facing},${s})`}>
      <polyline points={pts.join(' ')} fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={pts.join(' ')} fill="none" stroke={col} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={pts.join(' ')} fill="none" stroke="#f4e6a0" strokeWidth={6} strokeDasharray="8 18" strokeLinecap="round" opacity={0.7} />
      <g transform={`translate(0,${-up * 60}) rotate(${noise(f / 20, seed) * 10})`}>
        <ellipse cx={14} cy={0} rx={30} ry={22} fill={col} stroke={INK} strokeWidth={5} />
        <circle cx={18} cy={-8} r={7} fill="#fff" stroke={INK} strokeWidth={2} /><circle cx={20} cy={-8} r={3.5} fill={INK} />
        {(f + seed * 13) % 50 < 12 && <path d="M42,4 l16,0 l6,-5 M58,4 l6,5" stroke="#d23a3a" strokeWidth={3} fill="none" strokeLinecap="round" />}
      </g>
    </g>
  );
};
const Crate: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-80} y={-60} width={160} height={120} fill="#c9a06a" stroke={INK} strokeWidth={5} />
    <line x1={-80} y1={-20} x2={80} y2={-20} stroke="#8a6a44" strokeWidth={5} /><line x1={-80} y1={20} x2={80} y2={20} stroke="#8a6a44" strokeWidth={5} />
    {[-50, -20, 10, 40].map((hx) => <circle key={hx} cx={hx} cy={-40} r={5} fill="#3a2a1a" />)}
  </g>
);
const Shed: React.FC<{ x: number; y: number; s?: number; lit?: number }> = ({ x, y, s = 1, lit = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-110} y={-140} width={220} height={140} fill="#9a7a56" stroke={INK} strokeWidth={6} />
    {Array.from({ length: 6 }).map((_, i) => <line key={i} x1={-110 + i * 44} y1={-140} x2={-110 + i * 44} y2={0} stroke="#7a5a3a" strokeWidth={4} />)}
    <polygon points="-130,-135 0,-210 130,-135" fill="#4a4e56" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <rect x={-34} y={-90} width={68} height={90} fill={lit ? '#ffd98a' : '#4a3a2a'} stroke={INK} strokeWidth={5} />
    {lit > 0 && <Glow x={0} y={-50} r={140} o={lit * 0.7} color="#ffb347" />}
  </g>
);
/** Jiangnan house: white walls, dark grey tiled roof. */
const WhiteHouse: React.FC<{ x: number; y: number; s?: number; lit?: number }> = ({ x, y, s = 1, lit = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-160} y={-220} width={320} height={220} fill="#f1efe8" stroke={INK} strokeWidth={6} />
    <path d="M-190,-215 Q-160,-235 -140,-260 L140,-260 Q160,-235 190,-215Z" fill="#3e4148" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-120,-260 L-120,-300 L-60,-300 L-60,-260 M60,-260 L60,-300 L120,-300 L120,-260" fill="#f1efe8" stroke={INK} strokeWidth={5} />
    <path d="M-130,-300 L-50,-300 M50,-300 L130,-300" stroke="#3e4148" strokeWidth={14} strokeLinecap="round" />
    <rect x={-110} y={-170} width={70} height={70} fill={lit ? '#ffd98a' : '#5a6a74'} stroke={INK} strokeWidth={5} /><rect x={40} y={-170} width={70} height={70} fill={lit ? '#ffd98a' : '#5a6a74'} stroke={INK} strokeWidth={5} />
    <rect x={-30} y={-110} width={60} height={110} fill="#5a4030" stroke={INK} strokeWidth={5} />
  </g>
);
const Motorbike: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {[-70, 70].map((wx) => <g key={wx} transform={`translate(${wx},0) rotate(${f * 20})`}><circle r={36} fill="#222" stroke={INK} strokeWidth={5} /><circle r={12} fill="#aaa" /><line x1={-30} y1={0} x2={30} y2={0} stroke="#888" strokeWidth={4} /></g>)}
    <path d="M-70,0 L-20,-50 L50,-50 L70,0" fill="none" stroke="#c0392b" strokeWidth={14} strokeLinejoin="round" />
    <rect x={-40} y={-80} width={80} height={30} rx={12} fill="#c0392b" stroke={INK} strokeWidth={5} />
    <path d="M50,-50 L60,-100 L80,-100" stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />
  </g>
);

// ------------------------------------------------------------------ sets
const Village: React.FC<{ f: number; hz?: number; time?: 'morning' | 'gold' | 'blue' }> = ({ f, hz = 900, time = 'morning' }) => {
  const sk = { morning: ['#9cc4e4', '#f2efe2'], gold: ['#e9a25a', '#ffe2b0'], blue: ['#1e2a4e', '#7a6a8e'] }[time];
  return (
    <g>
      <Sky id={`vl${time}${hz}`} top={sk[0]} bot={sk[1]} hz={hz} sun={time === 'blue' ? undefined : time === 'gold' ? [260, hz - 100, 90] : [800, 320, 60]} />
      <Ridge y={hz - 20} amp={160} color={time === 'blue' ? '#3a3a5a' : '#9aaab0'} seed={4} />
      <Haze y={hz - 30} h={240} color={time === 'blue' ? '#8a8ab0' : '#fff'} o={0.45} />
      <Ground id={`vlg${time}${hz}`} hz={hz} far={time === 'blue' ? '#3a4a3a' : '#9ab06a'} near={time === 'blue' ? '#1e2a1e' : '#6a8a4a'} />
    </g>
  );
};
const Canal: React.FC<{ f: number; y: number; h?: number; dark?: boolean }> = ({ f, y, h = 260, dark }) => (
  <g>
    <rect x={-400} y={y} width={1900} height={h} fill={dark ? '#1e3a4a' : '#5a8aa0'} stroke={INK} strokeWidth={6} />
    {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${((i * 140 + f * 1.5) % 1700) - 300},${y + 30 + (i % 4) * (h / 4.5)} q30,-8 60,0`} stroke="#bfe0ee" strokeWidth={5} fill="none" opacity={0.6} />)}
  </g>
);

// ------------------------------------------------------------------ shots
const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => [
  // 0  shed door opens: hundreds of snakes lift their heads
  (lf, len) => {
    const open = tw(lf, 2, 14, 0, 1, easeOut);
    const up = tw(lf, C.Wd(0, 7) - 6, C.Wd(0, 7) + 6, 0, 1, back);
    return <Svg bg="#1a120c">
      <Cam z={tw(lf, 0, len, 1.0, 1.25)} y={tw(lf, 0, len, 1000, 1080)} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#3a2a1e" />
        {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={-300 + i * 200} y={-300} width={14} height={2600} fill="#2a1e14" />)}
        {Array.from({ length: 6 }).map((_, i) => <polygon key={i} points={`${100 + i * 180},0 ${130 + i * 180},0 ${360 + i * 160},1900 ${300 + i * 160},1900`} fill="#ffd38a" opacity={0.12} />)}
        <rect x={-300} y={1150} width={1700} height={1200} fill="#5a4030" />
        {Array.from({ length: 28 }).map((_, i) => (
          <Snake key={i} x={80 + (i % 7) * 160 + (Math.floor(i / 7) % 2) * 70} y={1220 + Math.floor(i / 7) * 150} s={0.55 + Math.floor(i / 7) * 0.12} f={f} seed={i} col={['#6aa84f', '#8ab04a', '#5a9a6a', '#a0a04a'][i % 4]} up={up * (0.6 + rand(i, 3) * 0.4)} facing={i % 2 ? 1 : -1} />
        ))}
        <Glow x={540} y={900} r={700} o={0.3} color="#ffcf8a" />
        <Toon f={f} x={230} y={1760} s={2.7} pose={idle(P({ fs: 150 - up * 30, fe: 20 + Math.sin(lf / 3) * 20 * up }), f)} face={{ smile: 0.6, eyes: 'happy' }} look={YANG} />
        <g transform={`translate(-60,0) scale(${1 - open * 0.9},1)`}><rect x={0} y={-300} width={1200} height={2600} fill="#4a3424" stroke={INK} strokeWidth={10} /></g>
      </Cam>
      <Grade kind="interior" />
    </Svg>;
  },
  // 1  Zisiqiao, eastern China: canal village (drone glide)
  (lf, len) => <Svg>
    <Cam z={1.0} x={tw(lf, 0, len, 440, 640)} y={1000} f={lf}>
      <Village f={f} hz={900} />
      {[[-150, 1150], [220, 1120], [600, 1140], [980, 1120], [1300, 1150]].map(([x, y], i) => <WhiteHouse key={i} x={x} y={y} s={0.85} />)}
      <Canal f={f} y={1170} />
      <path d="M380,1170 Q540,1020 700,1170" fill="none" stroke="#e8e2d6" strokeWidth={40} />
      <path d="M380,1170 Q540,1020 700,1170" fill="none" stroke={INK} strokeWidth={6} />
      <rect x={-400} y={1430} width={1900} height={600} fill="#7a9a4a" />
      {Array.from({ length: 30 }).map((_, i) => <path key={i} d={`M${-300 + i * 60},${1500 + (i % 4) * 90} q8,-30 2,-50`} stroke="#5a8a3a" strokeWidth={6} fill="none" />)}
      <Motes f={f} n={20} color="#fff" rise={0.2} r={[2, 4]} o={0.5} />
    </Cam>
    <Grade kind="day" />
  </Svg>,
  // 2  1980s square: Yang holds a calm snake like a scarf; villagers lean back
  (lf, len) => {
    const gasp = C.Wd(2, 14) - C.at([2, 0]);
    const g = lf >= gasp;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.3)} x={tw(lf, 0, len, 540, 420)} y={tw(lf, 0, len, 1080, 1020)} f={lf}>
        <Village f={f} hz={950} />
        <WhiteHouse x={180} y={1050} s={0.9} /><WhiteHouse x={880} y={1060} s={0.9} />
        {[[620, 1180], [720, 1190]].map(([bx, by], i) => <g key={i} transform={`translate(${bx},${by}) scale(0.5)`}><circle cx={-60} r={40} fill="none" stroke={INK} strokeWidth={8} /><circle cx={60} r={40} fill="none" stroke={INK} strokeWidth={8} /><path d="M-60,0 L-10,-50 L40,-50 L60,0 M-10,-50 L0,0" stroke={INK} strokeWidth={8} fill="none" /></g>)}
        <Toon f={f} x={420} y={1600} s={2.8} pose={idle(P({ fs: 60, fe: 70, bs: 60, be: 70 }), f)} face={{ smile: 0.8, eyes: 'happy', talk: !g }} look={YANG} />
        <Snake x={510} y={1235} s={0.7} f={f} seed={3} facing={1} />
        {[[720, NB1, 0], [850, NB2, 1], [970, NB3, 2]].map(([x, lk, k]) => (
          <Toon key={k as number} f={f} x={x as number} y={1580} s={2.1} facing={-1} seed={k as number}
            pose={g ? idle(P({ lean: -16, head: -10, fs: 120, fe: 20, bs: 100, be: 30 }), f, k as number) : idle(POSE.stand, f, k as number)}
            face={g ? { eyes: 'wide', open: 0.7, browUp: 1 } : { smile: 0 }} look={lk as Look}
            front={k === 0 && !g ? <ellipse cx={0} cy={-10} rx={30} ry={14} fill="#f4f2ec" stroke={INK} strokeWidth={4} /> : null} />
        ))}
        {g && <ellipse cx={tw(lf, gasp, gasp + 10, 700, 690)} cy={tw(lf, gasp, gasp + 10, 1380, 1590, easeIn)} rx={30} ry={14} fill="#f4f2ec" stroke={INK} strokeWidth={4} />}
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 3  neighbors keep their distance (top-down)
  (lf, len) => <Svg bg="#9a8a6a">
    <Cam z={1.0} f={lf}>
      <rect x={-200} y={-200} width={1500} height={2400} fill="#b8a888" />
      <rect x={340} y={700} width={400} height={420} fill="#3e4148" stroke={INK} strokeWidth={8} />
      <line x1={340} y1={910} x2={740} y2={910} stroke="#2a2c30" strokeWidth={6} />
      {Array.from({ length: 6 }).map((_, i) => <Snake key={i} x={380 + (i % 3) * 140} y={1200 + Math.floor(i / 3) * 70} s={0.4} f={f} seed={i + 5} />)}
      {[0, 1, 2].map((k) => {
        const t = ((lf / len) * 1.2 + k * 0.25) % 1.2;
        const a = Math.PI * (1.05 + t * 0.9);
        return <g key={k} transform={`translate(${540 + Math.cos(a) * 470},${910 - Math.sin(a) * 640})`}>
          <circle r={44} fill="#f4f2ec" stroke={INK} strokeWidth={6} /><circle cx={0} cy={-6} r={20} fill={[NB1.body, NB2.body, NB3.body][k]} opacity={0.5} />
          <circle cx={-14} cy={6} r={5} fill={INK} /><circle cx={14} cy={6} r={5} fill={INK} />
        </g>;
      })}
      <path d="M540,910 m-470,0 a470,640 0 0 1 940,0" fill="none" stroke="#fff" strokeWidth={6} strokeDasharray="20 20" opacity={0.6} />
    </Cam>
    <Grade kind="day" />
  </Svg>,
  // 4  breeding: boxes
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.2, 1.3)} y={1100} f={lf}>
      <rect x={-200} y={-200} width={1500} height={2400} fill="#c9b08a" />
      {[[300, 1250], [560, 1250], [820, 1250], [430, 1110], [690, 1110]].map(([x, y], i) => <Crate key={i} x={x} y={y} s={1.4} />)}
      <Snake x={560} y={1040} s={0.6} f={f} seed={2} up={0.5} />
      <Toon f={f} x={170} y={1500} s={2.6} pose={idle(P({ fs: 90, fe: 30 }), f)} face={{ smile: 0.6 }} look={YANG} />
    </Cam>
    <Grade kind="interior" />
  </Svg>,
  // 5  sheds with shelves
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.15, 1.05)} y={1000} f={lf}>
      <rect x={-200} y={-200} width={1500} height={2400} fill="#5a4030" />
      {[700, 1000, 1300].map((y) => <g key={y}><rect x={60} y={y} width={960} height={24} fill="#8a6a44" stroke={INK} strokeWidth={5} />{[160, 400, 640, 880].map((x) => <Crate key={x} x={x} y={y - 60} s={0.9} />)}</g>)}
      <Glow x={540} y={500} r={600} o={0.35} color="#ffcf8a" />
    </Cam>
    <Grade kind="interior" />
  </Svg>,
  // 6  behind his house: Yang feeding, gentle smile
  (lf, len) => <Svg>
    <Cam z={1.15} y={1150} f={lf}>
      <Village f={f} hz={950} time="gold" />
      <WhiteHouse x={540} y={1150} s={1.1} />
      <Shed x={200} y={1350} s={1.0} /><Shed x={880} y={1350} s={1.0} />
      <Snake x={620} y={1560} s={0.8} f={f} seed={8} up={tw(lf, 4, 14, 0, 0.6)} facing={-1} />
      <Toon f={f} x={420} y={1650} s={2.6} pose={idle(P({ fs: 70, fe: 20, lean: 12, head: 10 }), f)} face={{ smile: 0.7, eyes: 'happy' }} look={YANG} front={<ellipse cx={0} cy={0} rx={26} ry={10} fill="#c9c2b0" stroke={INK} strokeWidth={4} />} />
    </Cam>
    <Grade kind="gold" />
  </Svg>,
  // 7  Yang rides a new motorbike; neighbors' eyes follow
  (lf, len) => {
    const mx = tw(lf, C.Wd(6, 0) - C.at([5, 0]), len, -200, 1300);
    const look = mx < 540 ? -3 : 3;
    return <Svg>
      <Cam z={1.0} y={1080} f={lf}>
        <Village f={f} hz={950} />
        <WhiteHouse x={180} y={1100} s={0.95} /><WhiteHouse x={900} y={1100} s={0.95} />
        <rect x={-300} y={1300} width={1700} height={220} fill="#a8a090" />
        <g transform={`translate(${mx},1440)`}><Motorbike f={f} /></g>
        <Toon f={f} x={mx - 10} y={1400} s={1.9} pose={P({ sit: 40, bh: 70, bk: 90, fh: 70, fk: 90, fs: 70, fe: 10, bs: 60, be: 10, lean: 6 })} face={{ smile: 0.9, eyes: 'happy' }} look={YANG} />
        {[[200, NB1], [360, NB2], [800, NB3]].map(([x, lk], k) => (
          <Toon key={k} f={f} x={x as number} y={1690} s={2.0} seed={k} facing={(x as number) < mx ? 1 : -1} pose={idle(POSE.crossed, f, k)} face={{ look: [Math.abs(look), 0], eyes: k === 1 ? 'squint' : 'open', brow: 0.4 }} look={lk as Look} />
        ))}
        <Smoke x={mx - 120} y={1440} f={f} n={6} o={0.4} spread={40} rise={0.5} size={30} color="#bbb" />
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 8  sheds pop up across the village; counter to 100+
  (lf, len) => {
    const n = Math.floor(tw(lf, 4, len - 10, 0, 24));
    const cnt = Math.round(tw(lf, 4, len - 10, 0, 100));
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.1, 0.95)} y={tw(lf, 0, len, 1150, 1050)} f={lf}>
        <Village f={f} hz={760} />
        <Canal f={f} y={1080} h={120} />
        {Array.from({ length: 24 }).map((_, i) => i < n && (
          <Shed key={i} x={60 + (i % 6) * 190 + (Math.floor(i / 6) % 2) * 80} y={900 + Math.floor(i / 6) * 260 + (Math.floor(i / 6) > 0 ? 160 : 0)} s={0.55 + Math.floor(i / 6) * 0.1} />
        ))}
      </Cam>
      <text x={540} y={1650} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={150} fill={MUSTARD} stroke="#000" strokeWidth={16} paintOrder="stroke">{cnt}{cnt >= 100 ? '+' : ''}</text>
      <Grade kind="day" />
    </Svg>;
  },
  // 9  And why? villager leans in, finger up
  (lf, len) => <Svg>
    <Cam z={1.6} y={1060} x={560} f={lf}>
      <Village f={f} hz={1000} />
      <rect x={200} y={980} width={700} height={60} fill="#c0392b" stroke={INK} strokeWidth={6} />
      <Toon f={f} x={560} y={1290} s={2.6} pose={idle(P({ fs: 160, fe: 10, lean: 8 }), f)} face={{ browUp: 0.8, smile: 0.4, look: [0, 0] }} look={NB2} />
    </Cam>
    <Grade kind="day" />
  </Svg>,
  // 10 the market: food (steam) and medicine (jars)
  (lf, len) => {
    const split = C.Wd(10, 12) - C.at([10, 0]);
    return <Svg>
      <Cam z={1.0} x={tw(lf, 0, len, 380, 700)} y={1000} f={lf}>
        <rect x={-300} y={-300} width={1900} height={2600} fill="#e8d8b8" />
        {/* restaurant */}
        <rect x={-200} y={700} width={700} height={700} fill="#8a3a2a" stroke={INK} strokeWidth={6} />
        <rect x={-150} y={780} width={600} height={60} fill="#f2c45a" stroke={INK} strokeWidth={5} />
        <rect x={-100} y={1120} width={500} height={60} fill="#5a5a5a" stroke={INK} strokeWidth={5} />
        <ellipse cx={150} cy={1110} rx={110} ry={28} fill="#2a2a2a" stroke={INK} strokeWidth={5} />
        <Smoke x={150} y={1080} f={f} n={10} color="#fff" o={0.7} spread={80} rise={2.5} size={50} />
        <Toon f={f} x={330} y={1400} s={2.2} pose={idle(P({ fs: 70, fe: 40 }), f)} face={{ smile: 0.5 }} look={{ hat: 'kufi', capColor: '#fff', body: '#f4f2ec', hair: 'none' }} />
        {/* herbal shop */}
        <rect x={650} y={700} width={800} height={700} fill="#6a4a2a" stroke={INK} strokeWidth={6} />
        {[800, 950, 1100].map((y) => <g key={y}><rect x={700} y={y} width={700} height={16} fill="#3a2a1a" />{Array.from({ length: 6 }).map((_, i) => <g key={i}><rect x={720 + i * 110} y={y - 90} width={70} height={90} rx={14} fill="#c9e0d0" stroke={INK} strokeWidth={4} opacity={0.9} /><rect x={728 + i * 110} y={y - 100} width={54} height={16} rx={4} fill="#8a3a2a" stroke={INK} strokeWidth={3} /></g>)}</g>)}
        <Toon f={f} x={1000} y={1400} s={2.2} pose={idle(P({ fs: 90, fe: 60 }), f, 2)} face={{ smile: 0.3, glasses: true } as any} look={{ hair: 'slick', hairColor: '#999', glasses: true, body: '#3a4a3a' }} facing={-1} />
        <rect x={-300} y={1400} width={1900} height={700} fill="#a8a090" />
        <Motes f={f} n={20} color="#fff" rise={0.3} o={0.4} />
      </Cam>
      <Grade kind="warm" v={0.6} />
    </Svg>;
  },
  // 11 3,000,000 / year, ≈ $12M: crate mountain, Yang on top
  (lf, len) => {
    const n = Math.floor(tw(lf, 0, len * 0.7, 0, 28));
    const rows = [7, 6, 5, 4, 3, 2, 1];
    let idx = 0; const crates: JSX.Element[] = [];
    rows.forEach((cnt, r) => { for (let i = 0; i < cnt; i++) { if (idx < n) crates.push(<Crate key={idx} x={540 + (i - (cnt - 1) / 2) * 150} y={1500 - r * 115} s={0.92} />); idx++; } });
    const top = 1500 - (n >= 28 ? 6 : Math.max(0, rows.findIndex((_, r) => rows.slice(0, r + 1).reduce((a, b) => a + b, 0) >= n))) * 115;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.25, 0.9)} y={tw(lf, 0, len, 1250, 900)} f={lf}>
        <Village f={f} hz={1100} time="gold" />
        {[[-100, 1200], [1180, 1200]].map(([x, y], i) => <WhiteHouse key={i} x={x} y={y} s={0.8} />)}
        {crates}
        <Toon f={f} x={540} y={top - 60} s={2.0} pose={idle(POSE.crossed, f)} face={{ smile: 0.6, eyes: 'happy' }} look={YANG} />
      </Cam>
      <Grade kind="gold" />
    </Svg>;
  },
  // 12 blue hour: snake on his shoulder, every shed lights up
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.35, 1.0, ease)} y={tw(lf, 0, len, 1250, 1080)} f={lf}>
      <Village f={f} hz={950} time="blue" />
      {Array.from({ length: 12 }).map((_, i) => <Shed key={i} x={-40 + (i % 6) * 230} y={1050 + Math.floor(i / 6) * 160} s={0.6} lit={tw(lf, 20 + i * 5, 30 + i * 5, 0, 1)} />)}
      <Canal f={f} y={1360} h={160} dark />
      <Toon f={f} x={540} y={1720} s={2.6} pose={idle(POSE.stand, f)} face={{ smile: 0.5, eyes: 'half' }} look={YANG} />
      <Snake x={600} y={1360} s={0.55} f={f} seed={4} facing={1} col="#6aa84f" />
      <Motes f={f} n={25} color="#ffe08a" rise={0.3} r={[2, 4]} o={0.6} />
    </Cam>
    <Grade kind="night" v={0.5} />
  </Svg>,
];

export const V03: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v03" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 10)} f1={s(1)} text={'**5,000** SNAKES PER PERSON'} />
      <TopText f={f} f0={s(1) + 4} f1={s(2)} text={'**ZISIQIAO**, CHINA'} />
      <TopText f={f} f0={s(2) + 4} f1={s(3)} text={'**1980s** · YANG HONGCHANG'} />
      <Chip f={f} f0={s(2)} f1={s(8)} text="Illustration" />
      <TopText f={f} f0={s(3) + 4} f1={s(4)} text={'KEEP YOUR **DISTANCE**'} />
      <TopText f={f} f0={C.Wd(6, 3)} f1={s(8)} text={'MORE **MONEY**?'} />
      <TopText f={f} f0={C.Wd(8, 5)} f1={s(9)} text={'**100+** FARMS'} />
      <TopText f={f} f0={C.Wd(10, 9)} f1={C.Wd(10, 12)} text={'**FOOD**'} />
      <TopText f={f} f0={C.Wd(10, 12)} f1={s(11)} text={'TRADITIONAL **MEDICINE**'} />
      <TopText f={f} f0={C.Wd(11, 4)} f1={C.Wd(11, 10)} text={'**3,000,000** / YEAR'} />
      <TopText f={f} f0={C.Wd(11, 10)} f1={s(12)} text={'≈ **$12M**'} sub="SCMP, China Daily" />
      <TopText f={f} f0={C.Wd(13, 10)} text={'A **SNAKE** HARVEST'} />
    </Short>
  );
};
