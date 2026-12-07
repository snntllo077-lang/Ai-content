import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v02.json';
import SPEC from '../../script/odd/v02.json';
import { POSE, idle, poseKeys, walker } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  W, H, INK, MUSTARD, tw, ease, easeOut, easeIn, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow, pop,
  Sky, Ground, Haze, Ridge, Motes, Smoke, Toon, TopText, Chip, Short, TLData, Spec,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V02_FRAMES = C.FR;

const FARMER: Look = { hat: 'wide', capColor: '#9a7448', beard: '#7a4a2a', body: '#a8392e', hair: 'none' };

// ------------------------------------------------------------------ props
const Stone: React.FC<{ x: number; y: number; s?: number; seed?: number; snow?: boolean }> = ({ x, y, s = 1, seed = 1, snow }) => {
  const pts = Array.from({ length: 9 }).map((_, i) => {
    const a = (i / 9) * Math.PI * 2, r = 1 + (rand(i, seed) - 0.5) * 0.35;
    return `${(Math.cos(a) * 60 * r).toFixed(1)},${(Math.sin(a) * 40 * r).toFixed(1)}`;
  }).join(' ');
  const tone = ['#8e9299', '#9a9590', '#7f858c', '#a3a19c'][seed % 4];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <polygon points={pts} fill={tone} stroke={INK} strokeWidth={5 / s} strokeLinejoin="round" />
      <path d="M-30,-18 Q-10,-30 14,-24" stroke="#c9cbd0" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.7} />
      {snow && <path d="M-50,-14 Q0,-50 50,-14 Q0,-30 -50,-14Z" fill="#fff" />}
    </g>
  );
};
const StoneWall: React.FC<{ x0: number; x1: number; y: number; s?: number; build?: number; snow?: boolean; seed?: number }> = ({ x0, x1, y, s = 1, build = 1, snow, seed = 3 }) => {
  const n = Math.floor((x1 - x0) / (90 * s)); const out: JSX.Element[] = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < n - row; i++) {
    const k = (row * n + i) / (n * 3); if (k > build) continue;
    out.push(<Stone key={`${row}_${i}`} x={x0 + (i + row * 0.5) * 90 * s + 45 * s} y={y - row * 52 * s} s={s * (0.85 + rand(i + row * 30, seed) * 0.3)} seed={i + row * 7} snow={snow && row === 2} />);
  }
  return <g>{out}</g>;
};
const Ox: React.FC<{ x: number; y: number; s?: number; f: number; walk?: number; facing?: number }> = ({ x, y, s = 1, f, walk = 0, facing = 1 }) => {
  const ph = f * 0.3 * walk;
  return (
    <g transform={`translate(${x},${y}) scale(${s * facing},${s})`}>
      {[[-90, 0], [-50, Math.PI], [60, Math.PI], [100, 0]].map(([lx, o], i) => (
        <line key={i} x1={lx} y1={-60} x2={lx + Math.sin(ph + o) * 14} y2={0} stroke={i % 2 ? '#3a2a1e' : '#4a3426'} strokeWidth={18} strokeLinecap="round" />
      ))}
      <rect x={-130} y={-170} width={260} height={120} rx={55} fill="#8a5a36" stroke={INK} strokeWidth={6} />
      <ellipse cx={-30} cy={-140} rx={60} ry={22} fill="#a7764c" opacity={0.6} />
      <path d={`M-130,-130 Q-160,-110 -150,${-80 + Math.sin(f / 6) * 10}`} stroke={INK} strokeWidth={6} fill="none" />
      <g transform={`translate(150,${-150 + Math.sin(ph) * 3})`}>
        <ellipse cx={0} cy={0} rx={50} ry={42} fill="#8a5a36" stroke={INK} strokeWidth={6} />
        <ellipse cx={30} cy={16} rx={24} ry={18} fill="#d8b49a" stroke={INK} strokeWidth={5} />
        <path d="M-20,-34 Q-50,-70 -20,-80 M20,-36 Q46,-70 20,-82" stroke="#efe6d0" strokeWidth={10} fill="none" strokeLinecap="round" />
        <circle cx={12} cy={-8} r={6} fill={INK} />
      </g>
      <rect x={110} y={-205} width={22} height={60} rx={6} fill="#6b4a2c" stroke={INK} strokeWidth={4} />
    </g>
  );
};
const Barn: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-160} y={-220} width={320} height={220} fill="#f1ece0" stroke={INK} strokeWidth={6} />
    <polygon points="-185,-215 0,-340 185,-215" fill="#7a3b2e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <rect x={-40} y={-120} width={80} height={120} fill="#7a3b2e" stroke={INK} strokeWidth={5} />
    <rect x={-130} y={-180} width={60} height={60} fill="#9fc4e0" stroke={INK} strokeWidth={5} /><rect x={70} y={-180} width={60} height={60} fill="#9fc4e0" stroke={INK} strokeWidth={5} />
    <rect x={90} y={-330} width={34} height={80} fill="#7a6a5a" stroke={INK} strokeWidth={5} />
  </g>
);
const Tree: React.FC<{ x: number; y: number; s?: number; fall?: number; f?: number; col?: string }> = ({ x, y, s = 1, fall = 0, f = 0, col = '#4f7a3a' }) => (
  <g transform={`translate(${x},${y}) rotate(${fall * 88 + noise(f / 50, x) * (1 - fall)}) scale(${s})`}>
    <rect x={-14} y={-200} width={28} height={200} fill="#5a4331" stroke={INK} strokeWidth={5} />
    <circle cx={0} cy={-240} r={90} fill={col} stroke={INK} strokeWidth={5} />
    <circle cx={-60} cy={-190} r={60} fill={col} stroke={INK} strokeWidth={5} /><circle cx={60} cy={-195} r={60} fill={col} stroke={INK} strokeWidth={5} />
  </g>
);
const Stump: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}><rect x={-20} y={-30} width={40} height={30} fill="#5a4331" stroke={INK} strokeWidth={5} /><ellipse cx={0} cy={-30} rx={20} ry={7} fill="#c9a06a" stroke={INK} strokeWidth={4} /></g>
);
const Plow: React.FC = () => (
  <g><path d="M0,0 L-60,-120 M-20,-30 L-90,-110" stroke="#6b4a2c" strokeWidth={14} strokeLinecap="round" /><path d="M-10,-10 L60,10 L10,20Z" fill="#7a7f86" stroke={INK} strokeWidth={5} /></g>
);
const Cow: React.FC<{ x: number; y: number; s?: number; f: number; step?: number }> = ({ x, y, s = 1, f, step = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {[-80, -40, 60, 95].map((lx, i) => <line key={i} x1={lx} y1={-60} x2={lx + Math.sin(f * 0.25 + i * 2) * 10 * step} y2={i < 2 ? -step * 30 : 0} stroke={INK} strokeWidth={14} strokeLinecap="round" />)}
    <rect x={-120} y={-170} width={250} height={115} rx={50} fill="#f4f2ec" stroke={INK} strokeWidth={6} />
    <ellipse cx={-40} cy={-130} rx={40} ry={26} fill={INK} /><ellipse cx={60} cy={-100} rx={30} ry={20} fill={INK} />
    <g transform="translate(-150,-150)"><ellipse rx={46} ry={40} fill="#f4f2ec" stroke={INK} strokeWidth={6} /><ellipse cx={-22} cy={14} rx={22} ry={16} fill="#f2b6b6" stroke={INK} strokeWidth={4} /><circle cx={-8} cy={-10} r={6} fill={INK} /><path d="M10,-36 l14,-18" stroke={INK} strokeWidth={6} /></g>
  </g>
);

// ------------------------------------------------------------------ sets
const Valley: React.FC<{ f: number; hz?: number; season?: 'spring' | 'dusk' | 'winter' | 'summer'; forest?: number }> = ({ f, hz = 1000, season = 'spring', forest = 0 }) => {
  const sk = { spring: ['#8cbde6', '#eef3e6'], dusk: ['#3a4470', '#e9a07a'], winter: ['#a9bccf', '#eef2f6'], summer: ['#6fb0e8', '#e6f2e0'] }[season];
  const g = { spring: ['#8a7a4a', '#6e7a3e'], dusk: ['#4e4a3a', '#2e2c26'], winter: ['#e8eef4', '#cfd8e2'], summer: ['#7fae4a', '#4f8a32'] }[season];
  return (
    <g>
      <Sky id={`v${season}${hz}`} top={sk[0]} bot={sk[1]} hz={hz} sun={season === 'dusk' ? [820, hz - 60, 80] : [880, 300, 60]} sunColor={season === 'dusk' ? '#ffb07a' : '#fff6d0'} />
      <Ridge y={hz - 30} amp={200} color={season === 'winter' ? '#b9c6d4' : '#7f9a86'} seed={5} />
      <Haze y={hz - 50} h={220} color="#fff" o={season === 'dusk' ? 0.15 : 0.45} />
      <Ridge y={hz + 10} amp={90} color={season === 'winter' ? '#dfe6ee' : season === 'dusk' ? '#3e4030' : '#6f8f4a'} seed={9} freq={1.4} />
      {forest > 0 && Array.from({ length: 16 }).map((_, i) => <Tree key={i} x={-60 + i * 80} y={hz + 30 + (i % 3) * 14} s={0.5} f={f} col={season === 'winter' ? '#8a9a8a' : '#3f6b33'} fall={Math.max(0, Math.min(1, (1 - forest) * 16 - i))} />)}
      <Ground id={`vg${season}${hz}`} hz={hz + 20} far={g[0]} near={g[1]} />
    </g>
  );
};
const Rows: React.FC<{ hz: number; season?: string }> = ({ hz }) => (
  <g opacity={0.45}>{Array.from({ length: 14 }).map((_, i) => <line key={i} x1={540 + (i - 7) * 20} y1={hz + 30} x2={540 + (i - 7) * 260} y2={H + 100} stroke="#4a3a20" strokeWidth={8} />)}</g>
);

// ------------------------------------------------------------------ shots
const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => [
  // 0  a crop... of rocks
  (lf, len) => {
    const popAt = C.Wd(0, 7);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.18, easeIn)} y={tw(lf, 0, len, 1050, 1150)} f={lf}>
        <Valley f={f} hz={950} />
        <Barn x={880} y={1010} s={0.7} />
        <Rows hz={950} />
        {Array.from({ length: 12 }).map((_, i) => {
          const x = 120 + (i % 4) * 260 + (Math.floor(i / 4) % 2) * 90, y = 1250 + Math.floor(i / 4) * 170;
          const t = lf - popAt - i * 2;
          return t < 0 ? <g key={i} transform={`translate(${x},${y})`}><path d="M0,0 q-14,-30 -4,-50 M0,0 q16,-26 10,-44" stroke="#5f9a3a" strokeWidth={7} fill="none" /></g>
            : <Stone key={i} x={x} y={y - tw(t, 0, 8, 0, 20, back)} s={tw(t, 0, 8, 0.2, 0.9 + rand(i, 2) * 0.4, back)} seed={i} />;
        })}
        <Toon f={f} x={300} y={1700} s={2.8} pose={idle(POSE.proud, f)} face={lf < popAt + 6 ? { smile: 0.7, eyes: 'happy' } : { smile: -0.2, eyes: 'wide', browUp: 0.6 }} look={FARMER} />
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 1  New England 1800s: the forests come down (drone pull back)
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.3, 1.0, easeOut)} y={tw(lf, 0, len, 1050, 980)} f={lf}>
      <Valley f={f} hz={1000} forest={tw(lf, 10, len - 20, 1, 0.02)} />
      {Array.from({ length: 10 }).map((_, i) => <Stump key={i} x={80 + i * 100} y={1150 + (i % 3) * 60} s={tw(lf, 20 + i * 8, 30 + i * 8, 0, 1)} />)}
      <Barn x={760} y={1160} s={0.55} />
      <Toon f={f} x={320} y={1560} s={2.2} pose={poseKeys(lf % 24, [[0, P({ fs: 160, fe: 10, bs: 150, be: 10 })], [8, P({ fs: 60, fe: 10, bs: 50, be: 10, lean: 14 })], [24, P({ fs: 160, fe: 10, bs: 150, be: 10 })]])}
        face={{ eyes: 'squint', sweat: lf > 40 }} look={FARMER} front={<g transform="rotate(170)"><rect x={-5} y={0} width={10} height={90} fill="#6b4a2c" /><path d="M-5,80 L-40,90 L-40,110 L5,100Z" fill="#8a8f96" stroke={INK} strokeWidth={4} /></g>} />
      <Tree x={470} y={1560} s={0.9} fall={tw(lf, 6, 20, 0, 1, easeIn)} f={f} />
    </Cam>
    <Grade kind="day" />
  </Svg>,
  // 2  plowing: CLANK
  (lf, len) => {
    const hit = C.Wd(3, 9) - C.at([3, 0]);
    const x = lf < hit ? tw(lf, 0, hit, 200, 560) : 560;
    const flip = lf >= hit ? tw(lf, hit, hit + 12, 0, 1, easeOut) : 0;
    return <Svg>
      <Cam z={1.1} x={x + 80} y={1150} sh={lf >= hit && lf < hit + 8 ? 18 : 0} f={lf}>
        <Valley f={f} hz={1000} />
        <Ox x={x + 260} y={1450} s={1.0} f={f} walk={lf < hit ? 1 : 0} />
        <line x1={x + 120} y1={1300} x2={x + 400} y2={1300} stroke={INK} strokeWidth={6} />
        <g transform={`translate(${x + 60},1460)`}><Plow /></g>
        <Stone x={x + 130} y={1470} s={0.9} seed={2} />
        <Toon f={f} x={x - 60 + flip * 160} y={1460 - Math.sin(flip * Math.PI) * 200} s={2.4} rot={flip * 200}
          pose={lf < hit ? idle(P({ fs: 70, fe: 20, bs: 60, be: 20, lean: 10 }), f) : P({ fs: 150, fe: 20, bs: 150, be: 20 })} face={lf < hit ? { eyes: 'squint' } : { eyes: 'wide', open: 0.8 }} look={FARMER} />
        {lf >= hit && lf < hit + 10 && <g transform={`translate(${x + 130},1440) scale(${tw(lf, hit, hit + 6, 0.5, 1.4)})`}><polygon points="0,-60 14,-14 60,-20 20,8 40,50 0,22 -40,50 -20,8 -60,-20 -14,-14" fill="#fff6a0" stroke={INK} strokeWidth={5} /></g>}
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 3  pry, sled, oxen drag to the edge (whip pan in)
  (lf, len) => {
    const pry = lf < 25;
    const sx = tw(lf, 25, len, 380, 900);
    return <Svg>
      <Cam z={1.05} x={tw(lf, 0, 8, 100, 540, easeOut) + (lf > 25 ? (sx - 380) * 0.5 : 0)} y={1150} f={lf}>
        <Valley f={f} hz={1000} />
        <StoneWall x0={1100} x1={1700} y={1300} s={0.7} />
        {pry ? <g>
          <Stone x={460} y={1440 - tw(lf, 4, 18, 0, 40)} s={1.1} seed={4} />
          <line x1={400} y1={1460} x2={tw(lf, 4, 18, 220, 260)} y2={tw(lf, 4, 18, 1240, 1320)} stroke="#555" strokeWidth={14} strokeLinecap="round" />
          <Toon f={f} x={210} y={1600} s={2.5} pose={P({ fs: 60 + tw(lf, 4, 18, 0, 40), fe: 30, bs: 50 + tw(lf, 4, 18, 0, 40), be: 30, lean: 20 })} face={{ eyes: 'squint', brow: 0.6, sweat: true }} look={FARMER} />
        </g> : <g>
          <Ox x={sx + 330} y={1450} s={1.0} f={f} walk={1} />
          <line x1={sx + 120} y1={1420} x2={sx + 200} y2={1330} stroke={INK} strokeWidth={6} />
          <g transform={`translate(${sx},1450)`}>
            <path d="M-130,0 L130,0 Q170,0 170,-30" stroke="#6b4a2c" strokeWidth={14} fill="none" strokeLinecap="round" />
            <rect x={-120} y={-30} width={250} height={26} fill="#8a6a44" stroke={INK} strokeWidth={5} />
            <Stone x={-50} y={-60} s={0.8} seed={4} /><Stone x={50} y={-60} s={0.7} seed={5} /><Stone x={0} y={-110} s={0.6} seed={6} />
          </g>
          <Toon f={f} x={sx - 230} y={1600} s={2.4} pose={walker(lf, 25, len, sx - 230, sx - 230, 2.4).pose} face={{ eyes: 'squint', open: 0.4, sweat: true }} look={FARMER} />
        </g>}
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 4  next spring? more stones (match of shot 0, fresh green)
  (lf, len) => <Svg>
    <Cam z={1.1} y={1120} f={lf}>
      <Valley f={f} hz={950} season="spring" />
      <Barn x={880} y={1010} s={0.7} />
      <Rows hz={950} />
      {Array.from({ length: 12 }).map((_, i) => {
        const x = 120 + (i % 4) * 260 + (Math.floor(i / 4) % 2) * 90, y = 1250 + Math.floor(i / 4) * 170;
        const t = lf - C.Wd(5, 1 + (i % 3)) + C.at([5, 0]) - Math.floor(i / 3) * 2;
        return t < 0 ? null : <Stone key={i} x={x} y={y} s={tw(t, 0, 8, 0.2, 0.9 + rand(i, 3) * 0.4, back)} seed={i + 3} />;
      })}
      <Toon f={f} x={300} y={1700} s={2.8} pose={idle(POSE.slump, f)} face={{ eyes: 'half', smile: -0.3 }} look={FARMER} />
    </Cam>
    <Grade kind="day" />
  </Svg>,
  // 5  pile -> line -> wall, crane up to aerial
  (lf, len) => {
    const b = tw(lf, 0, len - 10, 0.05, 1);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.2, 0.85)} y={tw(lf, 0, len, 1250, 1000)} f={lf}>
        <Valley f={f} hz={760} season="summer" />
        <Barn x={880} y={830} s={0.45} />
        <g transform="translate(0,0)">
          {[0, 1, 2].map((r) => <path key={r} d={`M${-200},${1250 + r * 18} C200,${1150 + r * 18} 600,${1350 + r * 18} 1300,${1200 + r * 18}`} stroke="none" fill="none" />)}
          {Array.from({ length: 34 }).map((_, i) => {
            const t = i / 33; if (t > b) return null;
            const x = -200 + t * 1500, y = 1250 + Math.sin(t * 5) * 70;
            return <g key={i}><Stone x={x} y={y} s={0.55} seed={i} /><Stone x={x + 25} y={y - 30} s={0.45} seed={i + 2} />{i % 2 === 0 && <Stone x={x + 10} y={y - 55} s={0.4} seed={i + 5} />}</g>;
          })}
        </g>
        <Toon f={f} x={540} y={1500} s={2.0} pose={idle(POSE.handsHips, f)} face={{ smile: 0.4 }} look={FARMER} />
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 6  here's what was happening: ear to the ground, dusk
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.1, 1.2)} x={560} y={1250} f={lf}>
      <Valley f={f} hz={1050} season="dusk" />
      <StoneWall x0={-200} x1={1300} y={1250} s={0.8} />
      <Toon f={f} x={640} y={1470} s={2.2} rot={-70} pose={P({ fs: 100, fe: 20, bs: 90, be: 30, bh: 60, bk: 90, fh: 60, fk: 90 })} face={{ eyes: 'closed', brow: -0.4, smile: 0 }} look={FARMER} />
      <Motes f={f} n={20} color="#dfe8ff" rise={0.3} drift={0.6} r={[2, 4]} o={0.5} />
    </Cam>
    <Grade kind="night" v={0.6} />
  </Svg>,
  // 7  cross-section: frost creeps down, ice expands, stone rises in steps
  (lf, len) => {
    const rel = (l: number, w: number) => C.Wd(l, w) - C.at([8, 0]);
    const frost = tw(lf, rel(8, 3), rel(8, 9), 0, 1);
    const steps = [rel(9, 9), rel(9, 13), rel(9, 17)].filter((t) => lf >= t).length;
    const sy = 1250 - steps * 110 - (lf >= rel(9, 9) ? Math.sin(Math.min(1, (lf - rel(9, 9)) / 10) * Math.PI) * 6 : 0);
    const ice = tw(lf, rel(9, 4), rel(9, 7), 0, 1, back);
    return <Svg>
      <Cam z={1.0} y={tw(lf, 0, 30, 760, 960, ease)} f={lf}>
        <Valley f={f} hz={520} season="winter" />
        <rect x={-200} y={640} width={1500} height={1500} fill="#6b4e32" />
        <rect x={-200} y={640} width={1500} height={1500} fill="#4a3624" opacity={0.4} />
        <rect x={-200} y={600} width={1500} height={50} fill="#f4f8fc" />
        <rect x={-200} y={650} width={1500} height={1000 * frost} fill="#7fb4e8" opacity={0.45} />
        {frost > 0 && <line x1={-200} y1={650 + 1000 * frost} x2={1300} y2={650 + 1000 * frost} stroke="#cfe6ff" strokeWidth={6} strokeDasharray="20 14" />}
        <text x={980} y={660 + 1000 * frost - 14} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#e8f4ff" stroke="#000" strokeWidth={7} paintOrder="stroke" opacity={frost > 0.1 ? 1 : 0}>FROST LINE</text>
        {Array.from({ length: 26 }).map((_, i) => {
          const x = rand(i, 4) * 1080, y = 680 + rand(i, 6) * 900 * frost;
          return <g key={i} transform={`translate(${x},${y}) scale(${0.5 + ice * 0.7}) rotate(${i * 20})`} opacity={frost > 0.05 ? 0.9 : 0}>
            <path d="M-18,0 L18,0 M0,-18 L0,18 M-12,-12 L12,12 M-12,12 L12,-12" stroke="#e8f6ff" strokeWidth={5} strokeLinecap="round" />
          </g>;
        })}
        <Stone x={540} y={sy} s={1.6} seed={1} />
        {ice > 0 && <g transform={`translate(540,${sy + 80})`}>{[-1, 1].map((k) => <path key={k} d={`M${k * 30},0 l${k * 20},40 l${-k * 40},10 Z`} fill="#bfe2ff" stroke="#2a5a8a" strokeWidth={4} transform={`scale(${0.6 + ice * 0.8})`} />)}</g>}
        <path d={`M540,${sy - 90} l0,-60 m-24,24 l24,-24 l24,24`} stroke={MUSTARD} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={steps > 0 ? 1 : 0} />
        {[1, 2, 3].map((k) => <circle key={k} cx={760} cy={1230 - k * 110} r={16} fill={steps >= k ? MUSTARD : '#555'} stroke="#000" strokeWidth={4} />)}
      </Cam>
      <Grade kind="cold" v={0.6} />
    </Svg>;
  },
  // 8  frost heave: the stone pops up through the snow
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.15, 1.25)} y={1250} f={lf}>
      <Valley f={f} hz={1050} season="winter" />
      <StoneWall x0={-200} x1={1300} y={1150} s={0.6} snow />
      <Stone x={540} y={1440 - tw(lf, 2, 9, 0, 70, back)} s={1.4} seed={3} snow />
      {lf > 2 && lf < 14 && Array.from({ length: 10 }).map((_, i) => { const a = Math.PI + rand(i, 3) * Math.PI, d = (lf - 2) * 14; return <circle key={i} cx={540 + Math.cos(a) * d} cy={1440 + Math.sin(a) * d} r={9} fill="#fff" />; })}
      <Toon f={f} x={840} y={1600} s={2.4} pose={idle(P({ fs: 30, fe: 100, head: 10 }), f)} face={{ eyes: 'wide', browUp: 0.6, open: 0.3, look: [-3, 2] }} look={FARMER} facing={-1} />
      <Motes f={f} n={50} color="#fff" rise={-1.5} drift={0.4} r={[3, 7]} o={0.8} />
    </Cam>
    <Grade kind="cold" v={0.4} />
  </Svg>,
  // 9  not fences: a cow steps over; farmer tosses one more on top
  (lf, len) => {
    const toss = C.Wd(12, 4) - C.at([11, 0]);
    return <Svg>
      <Cam z={1.0} x={tw(lf, 0, len, 500, 580)} y={1120} f={lf}>
        <Valley f={f} hz={1000} season="summer" />
        <StoneWall x0={-300} x1={380} y={1420} s={0.85} />
        <StoneWall x0={720} x1={1500} y={1420} s={0.85} />
        <Cow x={tw(lf, 0, toss, 260, 820)} y={1480} s={1.1} f={f} step={lf < toss ? 1 : 0} />
        <Toon f={f} x={930} y={1640} s={2.3} pose={lf < toss ? idle(POSE.hold, f) : poseKeys(lf - toss, [[0, 'hold'], [6, P({ fs: 140, fe: 10 })], [14, 'shrug']])} face={{ smile: 0.3 }} look={FARMER} facing={-1}
          front={lf < toss + 6 ? <Stone x={0} y={-10} s={0.4} seed={7} /> : null} />
        {lf >= toss + 6 && <Stone x={tw(lf, toss + 6, toss + 18, 1000, 900)} y={tw(lf, toss + 6, toss + 18, 1300, 1290) - Math.sin(tw(lf, toss + 6, toss + 18, 0, 1) * Math.PI) * 160} s={0.5} seed={7} />}
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 10 240,000 miles: rise to space, walls wrap the Earth ~10 times
  (lf, len) => {
    const sp = tw(lf, 0, 40, 0, 1, ease);
    const wraps = tw(lf, C.Wd(13, 5) - C.at([13, 0]), len - 20, 0, 10);
    return <Svg bg="#05070f">
      {sp < 1 && <g opacity={1 - sp}><Cam z={1 + sp * 0.2} y={1000 + sp * 200} f={lf}><Valley f={f} hz={900} season="summer" /><StoneWall x0={-200} x1={1300} y={1300} s={0.6} /></Cam></g>}
      <g opacity={sp}>
        {Array.from({ length: 120 }).map((_, i) => <circle key={i} cx={rand(i, 1) * W} cy={rand(i, 2) * H} r={1 + rand(i, 3) * 2.5} fill="#fff" opacity={0.4 + 0.5 * Math.abs(Math.sin(f / 20 + i))} />)}
        <g transform={`translate(540,860) scale(${tw(lf, 0, len, 0.8, 1.0)})`}>
          <Glow x={0} y={0} r={520} o={0.5} color="#6fb4ff" />
          <circle r={340} fill="#2d6ab0" stroke="#000" strokeWidth={8} />
          <path d="M-200,-180 Q-120,-240 -40,-200 Q0,-120 -80,-60 Q-160,-40 -220,-90Z M60,-40 Q160,-80 240,0 Q260,120 160,160 Q90,120 80,40Z M-120,120 Q-40,100 0,180 Q-60,260 -140,220Z" fill="#5aa04a" stroke="#000" strokeWidth={5} />
          <clipPath id="globe"><circle r={340} /></clipPath>
          <g clipPath="url(#globe)">
            {Array.from({ length: 10 }).map((_, k) => {
              const p = Math.max(0, Math.min(1, wraps - k)); if (p <= 0) return null;
              const tilt = -60 + k * 13;
              return <ellipse key={k} rx={340} ry={70 + k * 12} fill="none" stroke="#d8dde4" strokeWidth={9} strokeDasharray={`${p * 1500} 3000`} transform={`rotate(${tilt})`} opacity={0.95} />;
            })}
          </g>
          <circle r={340} fill="none" stroke="#000" strokeWidth={8} />
        </g>
        <text x={540} y={1620} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={120} fill={MUSTARD} stroke="#000" strokeWidth={14} paintOrder="stroke">×{Math.min(10, Math.ceil(wraps))}</text>
      </g>
    </Svg>;
  },
];

export const V02: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v02" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 9)} f1={s(1)} text={'A CROP… OF **ROCKS**'} />
      <TopText f={f} f0={s(1) + 4} f1={s(2)} text={'NEW ENGLAND · **1800s**'} />
      <Chip f={f} f0={s(1)} f1={s(5)} text="Illustration" />
      <TopText f={f} f0={C.Wd(3, 10)} f1={s(3)} text={'NOT THERE **LAST YEAR**'} />
      <TopText f={f} f0={s(4)} f1={s(5)} text={'NEXT **SPRING**?'} />
      <TopText f={f} f0={C.Wd(6, 9)} f1={s(6)} text={'A **WALL**'} />
      <TopText f={f} f0={C.Wd(8, 5)} f1={C.Wd(9, 4)} text={'FROZEN **DEEPER**'} />
      <TopText f={f} f0={C.Wd(9, 4)} f1={C.Wd(9, 9)} text={'ICE **EXPANDS**'} />
      <TopText f={f} f0={C.Wd(9, 9)} f1={s(8)} text={'STONES **RISE**'} />
      <TopText f={f} f0={s(8) + 6} f1={s(9)} text={'**FROST HEAVE**'} sub="Geologist Robert Thorson, UConn" />
      <TopText f={f} f0={s(9) + 6} f1={C.Wd(12, 4)} text={'NOT **FENCES**'} />
      <TopText f={f} f0={C.Wd(12, 4)} f1={s(10)} text={'**DUMPS**'} />
      <TopText f={f} f0={C.Wd(13, 5)} f1={C.L(14)} text={'**240,000 MILES**'} sub="(1871 estimate)" />
      <TopText f={f} f0={C.L(14)} text={'≈ **10×** AROUND EARTH'} />
    </Short>
  );
};
