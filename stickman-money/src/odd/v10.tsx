import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v10.json';
import SPEC from '../../script/odd/v10.json';
import { POSE, idle } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  INK, MUSTARD, tw, ease, easeOut, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow,
  Sky, Ground, Haze, Ridge, Motes, Flames, Smoke, Toon, TopText, Chip, Short, TLData, Spec,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V10_FRAMES = C.FR;

const FIRE: Look = { hat: 'helmet', capColor: '#d0302a', coat: '#2a2a30', moustache: '#6a4a30' };
const PHYS: Look = { hair: 'slick', hairColor: '#c8b8a0', glasses: true, coat: '#5a6a7a', tie: '#2a3a5a' };
const OFF1: Look = { hair: 'slick', suit: true, suitColor: '#3a3a44', tie: '#8a2a2a' };
const OFF2: Look = { hair: 'bun', coat: '#6a4a3a' };
const DAD: Look = { hat: 'band', capColor: '#e0b030', coat: '#2a5a8a', beard: '#c08a5a' };
const MUM: Look = { hair: 'ponytail', hairColor: '#e0c070', coat: '#a03a3a' };
const KID: Look = { hat: 'band', capColor: '#3a9ad0', coat: '#e0b030' };
const WORK: Look = { hat: 'helmet', capColor: '#f2b632', coat: '#e06a2a' };

// ---------------------------------------------------------------- sets
const HOUSE_COLS = ['#d0302a', '#f2b632', '#3a8ad0', '#f4f2ec', '#5aa05a', '#e07a3a'];
const Houses: React.FC<{ y: number; n?: number; s?: number; seed?: number; x0?: number; dx?: number; buried?: number }> = ({ y, n = 7, s = 1, seed = 0, x0 = 60, dx = 160, buried = 0 }) => (
  <g>{Array.from({ length: n }).map((_, i) => {
    const x = x0 + i * dx, h = (90 + rand(i + seed, 1) * 60) * s, w = 120 * s;
    return <g key={i}>
      <rect x={x - w / 2} y={y - h} width={w} height={h} fill={HOUSE_COLS[(i + seed) % 6]} stroke={INK} strokeWidth={5} />
      <path d={`M${x - w / 2 - 8},${y - h} L${x},${y - h - 60 * s} L${x + w / 2 + 8},${y - h}Z`} fill="#3a3a44" stroke={INK} strokeWidth={5} />
      <rect x={x - 18 * s} y={y - h + 26 * s} width={36 * s} height={36 * s} fill="#ffe08a" stroke={INK} strokeWidth={3} />
      {buried > 0 && <rect x={x - w / 2 - 10} y={y - h * buried} width={w + 20} height={h * buried + 10} fill="#2a2a2e" />}
    </g>;
  })}</g>
);
const Boat: React.FC<{ x: number; y: number; s?: number; f: number; col?: string; seed?: number }> = ({ x, y, s = 1, f, col = '#d0302a', seed = 0 }) => (
  <g transform={`translate(${x},${y + Math.sin(f / 10 + seed) * 6}) rotate(${Math.sin(f / 14 + seed) * 2}) scale(${s})`}>
    <path d="M-170,-40 L170,-40 L130,30 L-140,30Z" fill={col} stroke={INK} strokeWidth={6} />
    <rect x={-60} y={-110} width={120} height={70} fill="#f4f2ec" stroke={INK} strokeWidth={5} />
    <rect x={-40} y={-95} width={30} height={26} fill="#ffe08a" /><rect x={10} y={-95} width={30} height={26} fill="#ffe08a" />
    <line x1={90} y1={-40} x2={90} y2={-190} stroke={INK} strokeWidth={6} />
  </g>
);
const Sea: React.FC<{ y: number; f: number; col?: string; id: string }> = ({ y, f, col = '#1a3a5a', id }) => (
  <g><rect x={-400} y={y} width={1900} height={1400} fill={col} />{Array.from({ length: 18 }).map((_, i) => <path key={i} d={`M${(rand(i, 1) * 1300 - 100 + f * 0.6) % 1300 - 100},${y + 30 + rand(i, 2) * 500} q20,-8 40,0`} stroke="#fff" strokeWidth={4} fill="none" opacity={0.4} />)}</g>
);
const Steam: React.FC<{ x: number; y: number; f: number; s?: number; o?: number }> = ({ x, y, f, s = 1, o = 0.8 }) => (
  <g opacity={o}>{Array.from({ length: 7 }).map((_, i) => {
    const t = ((f * 0.02 + i / 7) % 1);
    return <circle key={i} cx={x + Math.sin(i * 2 + f / 20) * 40 * s * t} cy={y - t * 600 * s} r={(60 + t * 160) * s} fill="#eef2f4" opacity={(1 - t) * 0.8} />;
  })}</g>
);
const LavaField: React.FC<{ f: number; y: number; glow?: number }> = ({ f, y, glow = 1 }) => (
  <g>
    <rect x={-400} y={y} width={1900} height={1500} fill="#2a2426" />
    {Array.from({ length: 26 }).map((_, i) => {
      const x = rand(i, 1) * 1100, yy = y + 30 + rand(i, 2) * 900;
      return <path key={i} d={`M${x},${yy} l${40 + rand(i, 3) * 60},${10} l${30},${-14} l${50},${8}`} stroke="#ff7a2a" strokeWidth={6 + rand(i, 4) * 4} fill="none" opacity={glow * (0.6 + Math.sin(f / 8 + i) * 0.3)} />;
    })}
  </g>
);

const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => {
  const st = (i: number) => C.cutF[i];
  return [
    // 0  night: a fissure rips open behind the town, seen from the harbor
    (lf, len) => {
      const sp = C.Wd(0, 4) - st(0);
      const g = tw(lf, sp, sp + 10, 0, 1, easeOut);
      return <Svg bg="#0a0a18">
        <Cam z={tw(lf, 0, len, 1.0, 1.12)} y={1000} sh={lf > sp && lf < sp + 10 ? 10 : 0} f={lf}>
          <Sky id="n0" top="#0a0a1e" bot={g > 0 ? '#6a2a1a' : '#1a2440'} hz={1000} />
          <path d="M-300,1000 Q200,620 540,640 Q880,660 1400,1000Z" fill="#e8eef4" stroke={INK} strokeWidth={6} />
          <path d={`M${300 - g * 160},${720} L${780 + g * 120},${700}`} stroke="#ff8a2a" strokeWidth={10 + g * 20} strokeLinecap="round" />
          {g > 0 && <><Glow x={540} y={680} r={600} o={0.7 * g} color="#ff5a1a" /><Flames x={540} y={720} w={500 * g} h={360 * g} f={f} n={14} /></>}
          <Houses y={1100} n={7} s={0.9} />
          <Sea y={1100} f={f} id="0" />
          <Boat x={260} y={1300} s={0.7} f={f} /><Boat x={760} y={1340} s={0.8} f={f} col="#3a8ad0" seed={2} />
          {g > 0 && <rect x={-400} y={1100} width={1900} height={1400} fill="#ff6a2a" opacity={0.12 * g} />}
        </Cam>
        <Grade kind="night" v={0.4} />
      </Svg>;
    },
    // 1  low hero angle: a firefighter points a hose at the lava wall → steam
    (lf, len) => {
      const on = C.Wd(1, 7) - st(1);
      return <Svg bg="#1a1010">
        <Cam z={1.05} y={1080} f={lf}>
          <Sky id="h1" top="#2a1010" bot="#8a3a1a" hz={1300} />
          <path d="M600,1500 Q700,700 1400,500 L1400,1800Z" fill="#1a1416" stroke={INK} strokeWidth={8} />
          {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M${700 + i * 50},${1400 - i * 80} l40,20 l30,-30`} stroke="#ff7a2a" strokeWidth={8} fill="none" opacity={0.6 + Math.sin(f / 6 + i) * 0.3} />)}
          <Glow x={900} y={1000} r={600} o={0.5} color="#ff5a1a" />
          <rect x={-300} y={1500} width={1700} height={800} fill="#3a3436" />
          {lf > on && <path d={`M330,1180 Q560,${1000 - tw(lf, on, on + 8, 0, 60)} ${tw(lf, on, on + 8, 360, 780)},1150`} stroke="#9ad0ff" strokeWidth={22} fill="none" strokeLinecap="round" />}
          {lf > on + 6 && <Steam x={780} y={1150} f={lf} s={1.1} />}
          <Toon f={f} x={260} y={1680} s={2.6} pose={P({ fs: 70, fe: 10, bs: 60, be: 30, lean: 12 })} face={{ eyes: 'squint', brow: 0.6, smile: -0.1 }} look={FIRE}
            front={<rect x={-10} y={-20} width={90} height={30} rx={8} fill="#c9a040" stroke={INK} strokeWidth={4} />} />
        </Cam>
        <Grade kind="fire" v={0.3} />
      </Svg>;
    },
    // 2  overnight evacuation: families board fishing boats (lines 2–3)
    (lf, len) => <Svg bg="#0a0a18">
      <Cam z={tw(lf, 0, len, 0.95, 1.15)} y={1080} f={lf}>
        <Sky id="e2" top="#1a0a1e" bot="#c0501a" hz={900} />
        <Glow x={300} y={800} r={600} o={0.5} color="#ff5a1a" />
        <Houses y={900} n={7} s={0.6} x0={60} dx={160} seed={2} />
        <Sea y={900} f={f} id="2" col="#1a2a44" />
        <Boat x={300} y={1160} s={1.2} f={f} /><Boat x={860} y={1110} s={0.9} f={f} col="#3a8ad0" seed={1} />
        <rect x={-300} y={1300} width={1700} height={900} fill="#5a4a3a" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={-300 + i * 220} y1={1300} x2={-300 + i * 220} y2={2200} stroke={INK} strokeWidth={4} />)}
        <Toon f={f} x={tw(lf, 0, len, 520, 400)} y={1640} s={2.0} pose={idle(P({ fs: -20, bs: 60, be: 40 }), f)} face={{ brow: -0.5, smile: -0.2 }} look={DAD}
          front={<rect x={-30} y={-10} width={60} height={70} rx={8} fill="#8a5a30" stroke={INK} strokeWidth={4} />} />
        <Toon f={f} x={tw(lf, 0, len, 760, 640)} y={1660} s={1.9} pose={idle(POSE.stand, f, 1)} face={{ brow: -0.5 }} look={MUM} />
        <Toon f={f} x={tw(lf, 0, len, 900, 800)} y={1700} s={1.3} pose={idle(P({ fs: 70, fe: 60, bs: 70, be: 60 }), f, 2)} face={{ eyes: 'wide' }} look={KID}
          front={<g><ellipse rx={30} ry={22} fill="#e8a050" stroke={INK} strokeWidth={4} /><path d="M18,-14 l8,-16 l6,14 M-6,-18 l4,-14" stroke={INK} strokeWidth={4} fill="#e8a050" /></g>} />
      </Cam>
      <Grade kind="night" v={0.3} />
    </Svg>,
    // 3  top-down island: the lava tongue creeps toward the harbor mouth
    (lf, len) => {
      const t = tw(lf, 0, len, 0.2, 0.9, ease);
      return <Svg bg="#2a5a8a">
        <Cam z={1.0} y={980} f={lf}>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#2a5a8a" />
          <path d="M100,300 Q500,140 900,360 Q1060,700 980,1100 Q900,1500 600,1640 Q300,1700 160,1400 Q20,1000 100,300Z" fill="#7a9a6a" stroke={INK} strokeWidth={8} />
          <path d="M600,1640 Q560,1400 700,1300 Q860,1240 980,1100 L1100,1200 L1100,1800 L600,1800Z" fill="#2a5a8a" stroke={INK} strokeWidth={6} />
          <text x={760} y={1500} fontFamily={FONT} fontWeight={900} fontSize={44} fill="#fff">HARBOR</text>
          {[[720, 1420], [800, 1380], [860, 1460]].map(([x, y], i) => <rect key={i} x={x} y={y + Math.sin(f / 10 + i) * 4} width={40} height={18} rx={6} fill={HOUSE_COLS[i]} stroke={INK} strokeWidth={3} />)}
          {Array.from({ length: 20 }).map((_, i) => <rect key={i} x={260 + (i % 5) * 70} y={1000 + Math.floor(i / 5) * 70} width={44} height={44} fill={HOUSE_COLS[i % 6]} stroke={INK} strokeWidth={3} />)}
          <circle cx={700} cy={620} r={110} fill="#5a3a30" stroke={INK} strokeWidth={6} /><circle cx={700} cy={620} r={40} fill="#ff5a1a" />
          <path d={`M700,620 Q${820 + t * 60},${800 + t * 200} ${780 + t * 140},${760 + t * 600}`} stroke="#ff5a1a" strokeWidth={120} fill="none" strokeLinecap="round" opacity={0.95} />
          <path d={`M700,620 Q${820 + t * 60},${800 + t * 200} ${780 + t * 140},${760 + t * 600}`} stroke="#ffc04a" strokeWidth={40} fill="none" strokeLinecap="round" />
          <Glow x={780 + t * 140} y={760 + t * 600} r={200} o={0.7} color="#ff5a1a" />
        </Cam>
      </Svg>;
    },
    // 4  the physicist's chalkboard: water → lava → wall (lines 5–6)
    (lf, len) => {
      const d1 = C.Wd(5, 8) - st(4), d2 = C.Wd(6, 3) - st(4);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.0, 1.2)} y={tw(lf, 0, len, 1080, 940)} f={lf}>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#a89880" />
          <rect x={-300} y={1450} width={1700} height={900} fill="#6a5040" />
          <rect x={120} y={480} width={840} height={560} fill="#2a3a30" stroke="#8a6038" strokeWidth={20} />
          <g stroke="#f4f2ec" strokeWidth={8} fill="none" strokeLinecap="round">
            <path d="M200,840 Q400,700 600,840 L900,840" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tw(lf, 4, d1, 0, 1)} />
            <path d="M180,640 L420,640" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tw(lf, d1, d1 + 12, 0, 1)} stroke="#7ac8ff" />
            <path d="M400,620 L430,640 L400,660" opacity={tw(lf, d1 + 10, d1 + 12, 0, 1)} stroke="#7ac8ff" />
            <path d="M620,600 L620,840" strokeWidth={26} opacity={tw(lf, d2, d2 + 6, 0, 1)} stroke={MUSTARD} />
          </g>
          <text x={220} y={620} fontFamily={FONT} fontWeight={800} fontSize={40} fill="#7ac8ff" opacity={tw(lf, d1, d1 + 6, 0, 1)}>SEA</text>
          <text x={700} y={810} fontFamily={FONT} fontWeight={800} fontSize={40} fill="#ff8a4a" opacity={tw(lf, 4, 10, 0, 1)}>LAVA</text>
          <text x={560} y={580} fontFamily={FONT} fontWeight={800} fontSize={40} fill={MUSTARD} opacity={tw(lf, d2, d2 + 6, 0, 1)}>WALL</text>
          <Toon f={f} x={860} y={1640} s={2.3} pose={idle(P({ fs: 140 + Math.sin(lf / 3) * 6, fe: 20 }), f)} face={{ smile: 0.6, brow: 0.3 }} look={PHYS} facing={-1} />
        </Cam>
        <Grade kind="interior" v={0.3} />
      </Svg>;
    },
    // 5  doubt: two officials, a giant glow out the window
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.1, 1.2)} y={1050} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#a89880" />
        <rect x={340} y={420} width={420} height={520} fill="#2a0a0a" stroke={INK} strokeWidth={12} />
        <Glow x={550} y={720} r={260} o={0.9} color="#ff5a1a" />
        <path d="M340,940 L440,780 L520,860 L620,720 L760,880 L760,940Z" fill="#1a1416" />
        <line x1={550} y1={420} x2={550} y2={940} stroke={INK} strokeWidth={10} />
        <rect x={-300} y={1450} width={1700} height={900} fill="#6a5040" />
        <Toon f={f} x={240} y={1680} s={2.3} pose={idle(P({ fs: 120, fe: 20 }), f)} face={{ eyes: 'half', brow: -0.4, smile: -0.4, look: [2, 0] }} look={OFF1} />
        <Toon f={f} x={840} y={1700} s={2.2} pose={idle(POSE.shrug, f, 1)} face={{ browUp: 0.8, smile: -0.3, look: [-2, 0] }} look={OFF2} facing={-1} />
      </Cam>
      <Grade kind="interior" v={0.3} />
    </Svg>,
    // 6  they tried anyway: a pumping ship arcs water onto the lava (line 8 + "Pumps on ships")
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.15, 1.0)} y={1000} f={lf}>
        <Sky id="p6" top="#7a8494" bot="#c8ccd2" hz={1000} />
        <path d="M-300,1000 Q200,700 700,760 L700,1100 L-300,1100Z" fill="#2a2426" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M${-100 + i * 90},${900 + (i % 3) * 40} l30,10 l20,-12`} stroke="#ff7a2a" strokeWidth={8} fill="none" opacity={0.6} />)}
        <Steam x={260} y={880} f={f} s={1.2} />
        <Sea y={1080} f={f} id="6" col="#3a5a7a" />
        <Boat x={780} y={1260} s={1.5} f={f} col="#5a6a7a" />
        <path d={`M700,1060 Q${500},${700 + Math.sin(lf / 4) * 20} 280,920`} stroke="#bfe4ff" strokeWidth={26} fill="none" strokeLinecap="round" />
      </Cam>
      <Grade kind="cold" v={0.3} />
    </Svg>,
    // 7  pipes laid across steaming black crust; workers
    (lf, len) => <Svg>
      <Cam z={1.0} x={tw(lf, 0, len, 480, 600)} y={1050} f={lf}>
        <Sky id="w7" top="#7a8494" bot="#c8ccd2" hz={900} />
        <LavaField f={f} y={900} glow={0.7} />
        {[0, 1, 2].map((k) => <path key={k} d={`M-300,${1200 + k * 160} Q300,${1150 + k * 160} 1500,${1220 + k * 150}`} stroke="#8a929a" strokeWidth={30 - k * 4} fill="none" />)}
        {[200, 600, 1000].map((x, i) => <Steam key={i} x={x} y={1150 + i * 40} f={f + i * 20} s={0.8} o={0.7} />)}
        {[[300, 1500], [700, 1560]].map(([x, y], i) => <Toon key={i} f={f} x={x} y={y} s={1.9} seed={i} pose={idle(P({ fs: 60, fe: 50, bs: 50, be: 60, lean: 15 }), f, i)} face={{ brow: 0.5, sweat: true }} look={WORK} />)}
      </Cam>
      <Grade kind="desat" v={0.3} />
    </Svg>,
    // 8  month after month: calendar pages tear FEB → JUL
    (lf, len) => {
      const M = ['FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL'];
      const k = Math.min(5, Math.floor(lf / (len / 6)));
      const tr = (lf % (len / 6)) / (len / 6);
      return <Svg bg="#3a3436">
        <rect x={0} y={0} width={1080} height={1920} fill="#3a3436" />
        <Steam x={540} y={1800} f={f} s={1.5} o={0.4} />
        <g transform="translate(540,960)">
          <rect x={-300} y={-360} width={600} height={720} rx={20} fill="#f4f2ec" stroke={INK} strokeWidth={10} />
          <rect x={-300} y={-360} width={600} height={140} rx={20} fill="#c0302a" stroke={INK} strokeWidth={10} />
          <text y={-260} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={70} fill="#fff">1973</text>
          <text y={80} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={160} fill={INK}>{M[k]}</text>
          {k < 5 && tr > 0.6 && <g transform={`translate(${(tr - 0.6) * 1200},${-(tr - 0.6) * 600}) rotate(${(tr - 0.6) * 90})`}><rect x={-300} y={-220} width={600} height={580} fill="#f4f2ec" stroke={INK} strokeWidth={8} /><text y={80} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={160} fill={INK}>{M[k]}</text></g>}
        </g>
      </Svg>;
    },
    // 9  steam columns + counter to ~6,000,000 tonnes
    (lf, len) => {
      const v = tw(lf, 4, len - 10, 0, 6, ease);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.1, 0.85)} y={1000} f={lf}>
          <Sky id="s9" top="#8a94a4" bot="#d8dce2" hz={1100} />
          <LavaField f={f} y={1100} glow={0.5} />
          {Array.from({ length: 6 }).map((_, i) => <Steam key={i} x={80 + i * 190} y={1200 + (i % 2) * 60} f={f + i * 17} s={1.2} o={0.7} />)}
          <Sea y={1650} f={f} id="9" col="#3a5a7a" />
        </Cam>
        <g transform="translate(540,1600)">
          <rect x={-360} y={-90} width={720} height={180} rx={30} fill={INK} opacity={0.85} />
          <text y={20} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={96} fill="#fff">≈{v.toFixed(1)} MILLION</text>
          <text y={70} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill="#7ac8ff">TONNES OF SEAWATER</text>
        </g>
      </Svg>;
    },
    // 10 the flow front: orange cracks dim to black; it stops short of the water
    (lf, len) => {
      const cool = tw(lf, 0, len - 10, 0, 1, ease);
      const front = tw(lf, 0, len * 0.6, 400, 560, easeOut);
      return <Svg>
        <Cam z={1.15} x={tw(lf, 0, len, 480, 600)} y={1100} f={lf}>
          <Sky id="f10" top="#8a94a4" bot="#d8dce2" hz={900} />
          <Houses y={950} n={6} s={0.6} x0={500} dx={150} seed={1} />
          <Sea y={950} f={f} id="10" col="#3a5a7a" />
          <path d={`M-400,900 L${front},900 Q${front + 120},1200 ${front},1500 L-400,1500Z`} fill="#2a2426" stroke={INK} strokeWidth={8} />
          {Array.from({ length: 20 }).map((_, i) => <path key={i} d={`M${-300 + rand(i, 1) * (front + 250)},${950 + rand(i, 2) * 500} l40,10 l30,-14 l50,8`} stroke="#ff7a2a" strokeWidth={10} fill="none" opacity={(1 - cool) * (0.7 + Math.sin(f / 5 + i) * 0.3)} />)}
          <Glow x={front} y={1200} r={300} o={0.6 * (1 - cool)} color="#ff5a1a" />
          <Steam x={front + 60} y={1100} f={f} s={0.9} o={0.6 * (1 - cool * 0.5)} />
        </Cam>
        <Grade kind="desat" v={0.2} />
      </Svg>;
    },
    // 11 dawn: boats return; a fisherman hugs his kid on the dock
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.12)} y={1080} f={lf}>
        <Sky id="d11" top="#6a8ac8" bot="#ffc89a" hz={950} sun={[300, 930, 90]} sunColor="#ffe0a0" />
        <path d="M-300,950 Q200,800 500,860 L500,950Z" fill="#2a2426" />
        <Houses y={950} n={4} s={0.6} x0={620} dx={140} seed={3} />
        <Sea y={950} f={f} id="11" col="#4a7aa0" />
        <Boat x={tw(lf, 0, len, 1200, 820)} y={1120} s={1.0} f={f} />
        <Boat x={tw(lf, 0, len, 1400, 1060)} y={1060} s={0.7} f={f} col="#3a8ad0" seed={2} />
        <rect x={-300} y={1320} width={1700} height={900} fill="#6a5040" stroke={INK} strokeWidth={6} />
        <Toon f={f} x={420} y={1680} s={2.3} pose={idle(POSE.hug, f)} face={{ eyes: 'happy', smile: 1 }} look={DAD} />
        <Toon f={f} x={540} y={1700} s={1.4} pose={idle(POSE.hug, f, 1)} face={{ eyes: 'happy', smile: 1 }} look={KID} facing={-1} />
        <Motes f={f} n={14} color="#ffe0a0" />
      </Cam>
      <Grade kind="warm" v={0.4} />
    </Svg>,
    // 12 hundreds of homes lost: roofs poke out of black ash; a family shovels
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.1)} y={1050} f={lf}>
        <Sky id="a12" top="#a8b0b8" bot="#e0e2e4" hz={1000} />
        <Houses y={1250} n={7} s={1.0} buried={0.8} seed={4} />
        <path d="M-300,1150 Q300,1080 700,1140 T1400,1120 L1400,2300 L-300,2300Z" fill="#2a2a2e" />
        <Toon f={f} x={300} y={1640} s={2.1} pose={P({ fs: 60 + Math.sin(lf / 5) * 30, fe: 40, bs: 50 + Math.sin(lf / 5) * 30, be: 50, lean: 15 + Math.sin(lf / 5) * 8 })} face={{ brow: -0.3, smile: 0.2 }} look={DAD}
          front={<g transform="rotate(30)"><line x1={0} y1={0} x2={0} y2={120} stroke="#6b4a2c" strokeWidth={8} /><rect x={-24} y={110} width={48} height={50} fill="#9aa0a8" stroke={INK} strokeWidth={4} /></g>} />
        <Toon f={f} x={720} y={1660} s={2.0} pose={P({ fs: 60 + Math.sin(lf / 5 + 2) * 30, fe: 40, bs: 50 + Math.sin(lf / 5 + 2) * 30, be: 50, lean: 15 })} face={{ brow: -0.3, smile: 0.3 }} look={MUM} facing={-1}
          front={<g transform="rotate(30)"><line x1={0} y1={0} x2={0} y2={120} stroke="#6b4a2c" strokeWidth={8} /><rect x={-24} y={110} width={48} height={50} fill="#9aa0a8" stroke={INK} strokeWidth={4} /></g>} />
        <Motes f={f} n={20} color="#555" o={0.5} />
      </Cam>
      <Grade kind="desat" v={0.6} />
    </Svg>,
    // 13 today: a mossy black lava wall curves around the sheltered harbor
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.1, 0.95)} x={tw(lf, 0, len, 460, 600)} y={1050} f={lf}>
        <Sky id="t13" top="#5aa8e8" bot="#e6f4ff" hz={900} sun={[850, 280, 70]} />
        <path d="M-300,900 Q100,760 400,820 L400,900Z" fill="#5a8a4a" />
        <Houses y={900} n={5} s={0.55} x0={480} dx={130} seed={5} />
        <Sea y={900} f={f} id="13" col="#3a8ab0" />
        <path d="M-300,1200 Q300,980 800,1060 Q1100,1100 1400,1300 L1400,1420 Q1100,1200 800,1170 Q300,1110 -300,1330Z" fill="#2a2426" stroke={INK} strokeWidth={6} />
        <path d="M-300,1200 Q300,980 800,1060 Q1100,1100 1400,1300" stroke="#6aa04a" strokeWidth={30} fill="none" />
        <Boat x={300} y={1040} s={0.6} f={f} /><Boat x={620} y={1010} s={0.5} f={f} col="#3a8ad0" seed={1} />
        <Sea y={1330} f={f} id="13b" col="#2a6a90" />
        {[0, 1, 2].map((k) => <path key={k} transform={`translate(${200 + k * 300 + Math.sin(f / 10 + k) * 40},${500 + k * 60})`} d={`M-20,0 q10,${-10 + Math.sin(f / 2 + k) * 8} 20,0 q10,${-10 + Math.sin(f / 2 + k) * 8} 20,0`} stroke={INK} strokeWidth={5} fill="none" />)}
      </Cam>
      <Grade kind="day" v={0.3} />
    </Svg>,
  ];
};

export const V10: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v10" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 1)} f1={s(1)} text={'ICELAND · **1973**'} />
      <TopText f={f} f0={C.Wd(1, 7)} f1={s(2)} text={'VS. **FIRE HOSES**'} />
      <TopText f={f} f0={C.Wd(2, 3)} f1={s(3)} text={'HEIMAEY · **~5,000** EVACUATED'} />
      <Chip f={f} f0={s(1)} f1={s(11)} text="Illustration" />
      <TopText f={f} f0={C.Wd(4, 8)} f1={s(4)} text={'THE **HARBOR** = THE TOWN\'S LIFE'} />
      <TopText f={f} f0={C.Wd(5, 2)} f1={C.Wd(5, 8)} text={'ÞORBJÖRN SIGURGEIRSSON'} sub="Physicist" />
      <TopText f={f} f0={C.Wd(5, 8)} f1={s(5)} text={'SPRAY THE **SEA**'} />
      <TopText f={f} f0={C.Wd(7, 3)} f1={s(6)} text={'**IMPOSSIBLE?**'} />
      <TopText f={f} f0={C.Wd(9, 0)} f1={s(7)} text={'**PUMPS**'} />
      <TopText f={f} f0={s(7)} f1={s(8)} text={'**PIPES**'} />
      <TopText f={f} f0={s(8)} f1={s(9)} text={'**MONTHS**'} />
      <TopText f={f} f0={C.Wd(10, 6)} f1={s(10)} text={'≈ **6 MILLION TONNES** OF SEAWATER'} size={64} />
      <TopText f={f} f0={C.Wd(11, 5)} f1={s(11)} text={'THE FLOW **STOPPED**'} />
      <TopText f={f} f0={C.Wd(12, 1)} f1={s(12)} text={'THE HARBOR **SURVIVED**'} />
      <TopText f={f} f0={s(12) + 3} f1={s(13)} text={'**HUNDREDS** OF HOMES LOST'} />
      <TopText f={f} f0={C.Wd(14, 4)} text={'THE WALL **STILL STANDS**'} />
    </Short>
  );
};
