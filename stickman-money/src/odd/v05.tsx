import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v05.json';
import SPEC from '../../script/odd/v05.json';
import { POSE, idle, poseKeys, walker } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  W, H, INK, MUSTARD, tw, ease, easeOut, easeIn, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow, pop,
  Sky, Ground, Haze, Ridge, Motes, Smoke, Toon, TopText, Chip, Short, TLData, Spec, Flash,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V05_FRAMES = C.FR;

const MIL: Look = { hair: 'slick', hairColor: '#cfcfcf', shades: true, suit: true, suitColor: '#f1eee6', tie: '#e8a0b0', chain: false };
const CIT1: Look = { hair: 'tuft', body: '#c0392b' };
const CIT2: Look = { hair: 'ponytail', body: '#2a7a9a' };
const CIT3: Look = { hair: 'slick', glasses: true, suit: true, tie: '#2d2f36' };
const REP: Look = { hair: 'bun', body: '#8a4a9a' };

// ------------------------------------------------------------------ props
const Car: React.FC<{ x: number; y: number; s?: number; rot?: number; f?: number; spin?: number }> = ({ x, y, s = 1, rot = 0, f = 0, spin = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-330,-40 Q-330,-110 -250,-118 L-160,-125 Q-100,-205 20,-205 Q130,-205 190,-125 L290,-110 Q340,-100 340,-40 L340,0 L-330,0Z" fill="#1f4a3a" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <path d="M-130,-128 Q-80,-190 10,-190 L10,-128Z M30,-128 L30,-190 Q120,-188 165,-128Z" fill="#9fc4d8" stroke={INK} strokeWidth={6} />
    <path d="M-320,-60 L330,-60" stroke="#c9d6dc" strokeWidth={6} />
    <rect x={300} y={-80} width={36} height={22} rx={6} fill="#fff6c8" stroke={INK} strokeWidth={4} />
    <rect x={-334} y={-76} width={20} height={20} rx={4} fill="#d0302a" stroke={INK} strokeWidth={4} />
    {[-200, 200].map((wx) => <g key={wx} transform={`translate(${wx},0) rotate(${spin})`}><circle r={62} fill="#1a1a1e" stroke={INK} strokeWidth={6} /><circle r={36} fill="#c9ccd2" stroke={INK} strokeWidth={4} />{[0, 60, 120].map((a) => <line key={a} x1={-30} y1={0} x2={30} y2={0} stroke="#888" strokeWidth={5} transform={`rotate(${a})`} />)}</g>)}
    <path d="M-60,-120 Q20,-150 120,-120" stroke="#fff" strokeWidth={5} fill="none" opacity={0.35} />
  </g>
);
const Garden: React.FC<{ f: number; hz?: number; mood?: 'sun' | 'over' | 'gold' | 'sunset' }> = ({ f, hz = 1000, mood = 'sun' }) => {
  const sk = { sun: ['#5fa8e8', '#e6f4ff'], over: ['#7a8a9c', '#d6dce2'], gold: ['#e9a25a', '#ffe0a8'], sunset: ['#4a3a6e', '#ff9a6a'] }[mood];
  return (
    <g>
      <Sky id={`gd${mood}${hz}`} top={sk[0]} bot={sk[1]} hz={hz} sun={mood === 'over' ? undefined : mood === 'sun' ? [850, 280, 70] : [250, hz - 100, 90]} />
      <Ridge y={hz} amp={60} color="#3f7a3a" seed={3} />
      {[[-40, hz + 20], [1100, hz + 10]].map(([x, y], i) => <g key={i} transform={`translate(${x},${y})`}><path d="M0,0 Q10,-200 -10,-400" stroke="#6b4a2c" strokeWidth={22} fill="none" />{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M-10,-400 q${-160 + k * 80},${-40 + Math.abs(k - 2) * 30 + noise(f / 30, k) * 10} ${-220 + k * 110},${60 + Math.abs(k - 2) * 40}`} stroke="#2f7a3a" strokeWidth={26} fill="none" strokeLinecap="round" />)}</g>)}
      <Ground id={`gdg${mood}${hz}`} hz={hz + 20} far={mood === 'over' ? '#5f8a4a' : '#6fae4a'} near={mood === 'over' ? '#3f6a32' : '#3f7a2a'} />
    </g>
  );
};
const Grave: React.FC<{ x: number; y: number; w?: number; fill?: number }> = ({ x, y, w = 700, fill = 0 }) => (
  <g transform={`translate(${x},${y})`}>
    <path d={`M${-w / 2},0 L${w / 2},0 L${w / 2 - 40},120 L${-w / 2 + 40},120Z`} fill={fill > 0.95 ? '#6a4a2c' : '#2a1a10'} stroke={INK} strokeWidth={7} />
    <path d={`M${-w / 2},0 L${w / 2},0 L${w / 2 - 40},40 L${-w / 2 + 40},40Z`} fill="#4a3020" opacity={0.6} />
    <ellipse cx={w / 2 + 60} cy={20} rx={110} ry={40} fill="#7a5434" stroke={INK} strokeWidth={6} />
  </g>
);
const Crane: React.FC<{ x: number; y: number; hook: [number, number] }> = ({ x, y, hook }) => (
  <g>
    <rect x={x - 40} y={y - 700} width={80} height={700} fill="#e8b520" stroke={INK} strokeWidth={6} />
    {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={x - 40} y1={y - 700 + i * 78} x2={x + 40} y2={y - 700 + i * 78 + 78} stroke={INK} strokeWidth={4} />)}
    <line x1={x} y1={y - 700} x2={hook[0]} y2={y - 760} stroke="#e8b520" strokeWidth={40} />
    <line x1={x} y1={y - 700} x2={hook[0]} y2={y - 760} stroke={INK} strokeWidth={4} />
    <line x1={hook[0]} y1={y - 760} x2={hook[0]} y2={hook[1]} stroke="#333" strokeWidth={6} />
  </g>
);
const Mansion: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-420} y={-360} width={840} height={360} fill="#f4f2ec" stroke={INK} strokeWidth={7} />
    <rect x={-480} y={-390} width={960} height={40} fill="#e0dcd0" stroke={INK} strokeWidth={7} />
    <rect x={-200} y={-560} width={560} height={180} fill="#f4f2ec" stroke={INK} strokeWidth={7} />
    {[-360, -220, 120, 260].map((wx) => <rect key={wx} x={wx} y={-300} width={100} height={200} fill="#8ab8d8" stroke={INK} strokeWidth={6} />)}
    {[-140, 0, 140].map((wx) => <rect key={wx} x={wx} y={-520} width={100} height={110} fill="#8ab8d8" stroke={INK} strokeWidth={6} />)}
    <rect x={-70} y={-220} width={140} height={220} fill="#5a4030" stroke={INK} strokeWidth={6} />
    {[0, 1, 2].map((k) => <rect key={k} x={-140 - k * 20} y={k * 22} width={280 + k * 40} height={22} fill="#d8d4ca" stroke={INK} strokeWidth={4} />)}
  </g>
);
const Phone: React.FC<{ x: number; y: number; s?: number; f: number; seed?: number; heart?: boolean }> = ({ x, y, s = 1, f, seed = 1, heart }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-80} y={-150} width={160} height={300} rx={22} fill="#1a1a1e" stroke={INK} strokeWidth={6} />
    <rect x={-68} y={-130} width={136} height={250} rx={8} fill={heart ? '#fff' : '#e8eef4'} />
    {heart ? <path d="M0,40 C-70,-10 -50,-80 0,-50 C50,-80 70,-10 0,40Z" fill="#e0303a" stroke={INK} strokeWidth={5} />
      : Array.from({ length: 4 }).map((_, i) => {
        const t = ((f * 0.04 + i * 0.25 + rand(seed, 2)) % 1);
        return <g key={i} transform={`translate(${-20 + (i % 2) * 30},${100 - t * 230})`} opacity={1 - t}><rect x={-40} y={-18} width={80} height={36} rx={12} fill="#fff" stroke="#999" strokeWidth={3} /><g transform="translate(-22,0)"><circle r={14} fill={['#e0303a', '#f07a2a', '#e0303a', '#c0202a'][(i + seed) % 4]} stroke={INK} strokeWidth={2} /><path d="M-8,-6 l5,3 M8,-6 l-5,3 M-6,7 q6,-5 12,0" stroke={INK} strokeWidth={2.5} fill="none" /></g><rect x={-2} y={-6} width={34} height={4} rx={2} fill="#bbb" /><rect x={-2} y={3} width={24} height={4} rx={2} fill="#ccc" /></g>;
      })}
  </g>
);
const Heart: React.FC<{ x: number; y: number; s?: number; col?: string }> = ({ x, y, s = 1, col = '#e0303a' }) => (
  <path transform={`translate(${x},${y}) scale(${s})`} d="M0,50 C-90,-10 -60,-100 0,-60 C60,-100 90,-10 0,50Z" fill={col} stroke={INK} strokeWidth={6 / s} />
);
const Kidney: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path transform={`translate(${x},${y}) scale(${s})`} d="M-10,-60 C-70,-60 -70,60 -10,60 C20,60 20,20 0,10 C-10,0 -10,-10 0,-20 C20,-30 20,-60 -10,-60Z" fill="#c0505a" stroke={INK} strokeWidth={6 / s} />
);
const Lungs: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}><path d="M-10,-50 L-10,10 M10,-50 L10,10" stroke={INK} strokeWidth={8} />{[-1, 1].map((k) => <path key={k} d={`M${k * 14},-30 C${k * 70},-40 ${k * 70},60 ${k * 40},60 C${k * 20},60 ${k * 14},40 ${k * 14},-30Z`} fill="#e88a9a" stroke={INK} strokeWidth={6} />)}</g>
);

// ------------------------------------------------------------------ shots
const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => [
  // 0  low angle from inside the grave: the car hangs from crane straps
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.0, 1.1)} y={tw(lf, 0, len, 900, 960)} f={lf}>
      <Sky id="g0" top="#4a98e0" bot="#d6ecff" hz={1500} sun={[880, 240, 70]} />
      {[[-80, 0], [1160, 0]].map(([x], i) => <g key={i}>{[0, 1, 2, 3].map((k) => <path key={k} d={`M${x},1500 Q${x + (i ? -80 : 80)},${900} ${x + (i ? -1 : 1) * (60 + k * 60)},${600 + k * 40}`} stroke="#2f7a3a" strokeWidth={30} fill="none" strokeLinecap="round" />)}</g>)}
      <g transform={`translate(540,${700 + Math.sin(lf / 12) * 10}) rotate(${Math.sin(lf / 15) * 2})`}>
        <line x1={-200} y1={-80} x2={0} y2={-500} stroke="#333" strokeWidth={8} /><line x1={200} y1={-80} x2={0} y2={-500} stroke="#333" strokeWidth={8} />
        <Car x={0} y={0} s={1.1} />
      </g>
      <rect x={-300} y={1500} width={1700} height={900} fill="#2a1a10" />
      <path d="M-300,1500 L1400,1500 L1400,1580 L-300,1580Z" fill="#4a3020" />
      <Toon f={f} x={780} y={1500} s={2.0} pose={idle(P({ fs: 150, fe: 60 }), f)} face={{ smile: 0.8 }} look={MIL} facing={-1}
        front={<g transform="rotate(-20)"><circle r={12} fill="#f4f2ec" stroke={INK} strokeWidth={4} /><rect x={-4} y={-30} width={10} height={24} rx={4} fill="#f4f2ec" stroke={INK} strokeWidth={4} /></g>} />
    </Cam>
    <Grade kind="day" />
  </Svg>,
  // 1  so he could drive it... in the afterlife: steering mime, pyramid ghost
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.8, 2.0)} y={1000} r={-4} f={lf}>
      <Garden f={f} mood="gold" hz={1150} />
      <g opacity={tw(lf, 8, 24, 0, 0.6)}><Glow x={540} y={700} r={500} o={0.5} color="#ffd36a" /><polygon points="540,420 820,960 260,960" fill="#ffd98a" stroke="#c9a040" strokeWidth={6} />{[1, 2, 3, 4].map((k) => <line key={k} x1={540 - k * 56} y1={420 + k * 108} x2={540 + k * 56} y2={420 + k * 108} stroke="#c9a040" strokeWidth={4} />)}</g>
      <Toon f={f} x={540} y={1300} s={2.6} pose={P({ fs: 80 + Math.sin(lf / 4) * 20, fe: 70, bs: 80 - Math.sin(lf / 4) * 20, be: 70, head: Math.sin(lf / 8) * 5 })} face={{ smile: 0.9, eyes: 'happy' }} look={MIL}
        front={<g><circle r={46} fill="none" stroke={INK} strokeWidth={10} transform={`rotate(${Math.sin(lf / 4) * 30})`} /></g>} />
    </Cam>
    <Grade kind="gold" />
  </Svg>,
  // 2  paparazzi on the mansion steps
  (lf, len) => {
    const flashes = [C.Wd(2, 0), C.Wd(2, 3), C.Wd(2, 6)].map((t) => t - C.at([2, 0]));
    return <Svg>
      <Cam z={1.05} y={1080} f={lf}>
        <Garden f={f} mood="sun" hz={1100} />
        <Mansion x={540} y={1250} s={1.0} />
        <Toon f={f} x={540} y={1330} s={2.4} pose={idle(P({ fs: 60 + Math.sin(lf / 3) * 20, fe: 40, bs: -30, be: -60 }), f)} face={{ smile: 0.8 }} look={MIL}
          front={<g transform={`rotate(${lf * 14})`}><line x1={0} y1={-60} x2={0} y2={60} stroke="#d9a72b" strokeWidth={8} /><circle cy={-60} r={10} fill="#d9a72b" /></g>} />
        {[[180, 1700, 0], [880, 1720, 1], [360, 1820, 2], [720, 1840, 3]].map(([x, y, k]) => (
          <Toon key={k} f={f} x={x} y={y} s={2.0} seed={k} facing={x < 540 ? 1 : -1} pose={idle(P({ fs: 90, fe: 80, bs: 80, be: 80 }), f, k)} face={{ eyes: 'squint' }} look={[CIT1, CIT2, CIT3, REP][k]}
            front={<rect x={-30} y={-24} width={60} height={44} rx={6} fill="#2a2a2a" stroke={INK} strokeWidth={4} />} />
        ))}
      </Cam>
      {flashes.map((t, i) => <Flash key={i} f={lf} at={t} len={4} />)}
      <Grade kind="day" />
    </Svg>;
  },
  // 3  like the pharaohs: tomb dissolves into garage
  (lf, len) => {
    const d = tw(lf, len * 0.35, len * 0.7, 0, 1);
    return <Svg bg="#120c06">
      <Cam z={1.0} x={tw(lf, 0, len, 440, 640)} y={1000} f={lf}>
        <g opacity={1 - d}>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#5a3e1e" />
          {Array.from({ length: 12 }).map((_, r) => <line key={r} x1={-300} y1={200 + r * 140} x2={1400} y2={200 + r * 140} stroke="#3e2a12" strokeWidth={6} />)}
          <path d="M240,1400 L240,700 Q540,460 840,700 L840,1400Z" fill="#2a1a08" stroke={INK} strokeWidth={10} />
          {Array.from({ length: 14 }).map((_, i) => <ellipse key={i} cx={300 + (i % 7) * 80} cy={1340 - Math.floor(i / 7) * 50} rx={44} ry={22} fill="#f2c445" stroke="#8a6a1a" strokeWidth={4} />)}
          <Glow x={540} y={1100} r={500} o={0.6} color="#ffb347" />
          {[180, 900].map((x) => <g key={x}><rect x={x - 8} y={700} width={16} height={120} fill="#6b4a2c" /><Glow x={x} y={680} r={120} o={0.8} color="#ff8a2a" /><ellipse cx={x} cy={680} rx={16} ry={30} fill="#ffcf6a" /></g>)}
        </g>
        <g opacity={d}>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#2a2e36" />
          <rect x={-300} y={1400} width={1700} height={900} fill="#5a5e66" />
          <path d="M240,1400 L240,700 Q540,460 840,700 L840,1400Z" fill="#3a3e48" stroke={INK} strokeWidth={10} />
          <Glow x={540} y={900} r={500} o={0.5} color="#e8f0ff" />
          <Car x={540} y={1400} s={0.75} />
        </g>
        <Toon f={f} x={940} y={1650} s={2.5} pose={idle(POSE.handsHips, f)} face={{ smile: 0.6 }} look={MIL} facing={-1} />
      </Cam>
      <Grade kind={d > 0.5 ? 'cold' : 'warm'} v={0.5} />
    </Svg>;
  },
  // 4  the internet exploded: grid of phones flooding with angry bubbles
  (lf, len) => <Svg bg="#101522">
    <Cam z={tw(lf, 0, len, 1.25, 1.0)} f={lf}>
      <rect x={-300} y={-300} width={1700} height={2600} fill="#141a2a" />
      {Array.from({ length: 6 }).map((_, i) => <Phone key={i} x={300 + (i % 2) * 480} y={560 + Math.floor(i / 2) * 470} s={1.35} f={f} seed={i} />)}
      <Glow x={540} y={960} r={800} o={0.3} color="#5a8aff" />
    </Cam>
  </Svg>,
  // 5-7 obscene / selfish / insane: three reaction close-ups
  ...[0, 1, 2].map((k) => (lf: number, len: number) => <Svg>
    <Cam z={tw(lf, 0, len, 2.0, 2.2)} y={1000} sh={lf < 5 ? 12 : 0} f={lf}>
      {k === 0 && <><rect x={-300} y={-300} width={1700} height={2600} fill="#e8d8b8" />{[0, 1, 2].map((i) => <rect key={i} x={-100 + i * 420} y={600} width={300} height={260} fill="#9fc4e0" stroke={INK} strokeWidth={8} />)}</>}
      {k === 1 && <><rect x={-300} y={-300} width={1700} height={2600} fill="#c9a07a" /><rect x={-300} y={1200} width={1700} height={100} fill="#6a4a2c" /></>}
      {k === 2 && <><rect x={-300} y={-300} width={1700} height={2600} fill="#d6dce2" />{Array.from({ length: 4 }).map((_, i) => <rect key={i} x={-100 + i * 320} y={500} width={220} height={400} fill="#aab8c8" stroke={INK} strokeWidth={6} />)}</>}
      <Toon f={f} x={540} y={1300} s={2.6} pose={k === 0 ? P({ fs: 60, fe: 40, bs: 40, be: 30, lean: 8 }) : k === 1 ? P({ fs: 90, fe: 100, head: -8 }) : P({ fs: 150, fe: 120, bs: 150, be: 120 })}
        face={k === 0 ? { brow: 1, open: 0.6, eyes: 'squint' } : k === 1 ? { eyes: 'wide', open: 0.9, browUp: 1 } : { eyes: 'wide', open: 1, browUp: 1, sweat: true }} look={[CIT1, CIT2, CIT3][k]}
        front={k === 1 ? <rect x={-20} y={-30} width={40} height={50} rx={6} fill="#f4f2ec" stroke={INK} strokeWidth={4} /> : null} />
      {k === 1 && lf < 14 && Array.from({ length: 8 }).map((_, i) => <circle key={i} cx={600 + (lf) * (4 + i * 2)} cy={980 + Math.sin(i) * 20 + lf * lf * 0.4} r={8} fill="#7a4a2a" />)}
    </Cam>
    <Grade kind="warm" v={0.5} />
  </Svg>),
  // 8  the big day: drone over the lawn, press behind ropes, a giant grave
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 0.9, 1.05)} y={tw(lf, 0, len, 900, 1050)} f={lf}>
      <Garden f={f} mood="over" hz={760} />
      <Mansion x={540} y={900} s={0.55} />
      <Grave x={540} y={1250} w={760} />
      <line x1={-100} y1={1520} x2={1200} y2={1520} stroke="#d0302a" strokeWidth={8} />
      {Array.from({ length: 9 }).map((_, i) => <Toon key={i} f={f} x={40 + i * 125} y={1650 + (i % 2) * 40} s={1.5} seed={i} pose={idle(P({ fs: 90, fe: 80 }), f, i)} face={{ eyes: (f + i * 7) % 40 < 3 ? 'closed' : 'open' }} look={[CIT1, CIT2, CIT3, REP][i % 4]} front={<rect x={-26} y={-22} width={52} height={40} rx={6} fill="#2a2a2a" stroke={INK} strokeWidth={4} />} />)}
      {[[200, 500], [880, 560]].map(([x, y], i) => <g key={i} transform={`translate(${x + Math.sin(f / 20 + i) * 20},${y + Math.sin(f / 13 + i) * 10})`}><rect x={-40} y={-14} width={80} height={28} rx={8} fill="#2a2a2e" stroke={INK} strokeWidth={4} />{[-60, 60].map((px) => <ellipse key={px} cx={px} cy={-20} rx={34} ry={6} fill="#bbb" opacity={0.6} />)}</g>)}
    </Cam>
    <Grade kind="day" v={0.4} />
  </Svg>,
  // 9  the grave was dug (crane positions the car over the edge)
  (lf, len) => <Svg>
    <Cam z={1.0} y={1000} f={lf}>
      <Garden f={f} mood="over" hz={900} />
      <Grave x={540} y={1350} w={800} />
      <Crane x={1000} y={1300} hook={[tw(lf, 0, len, 900, 640), 700]} />
      <g transform={`translate(${tw(lf, 0, len, 900, 640)},${1000})`}><line x1={-150} y1={-60} x2={0} y2={-300} stroke="#333" strokeWidth={6} /><line x1={150} y1={-60} x2={0} y2={-300} stroke="#333" strokeWidth={6} /><Car x={0} y={0} s={0.7} /></g>
      <Toon f={f} x={180} y={1650} s={2.3} pose={idle(POSE.proud, f)} face={{ smile: 0.4 }} look={MIL} />
    </Cam>
    <Grade kind="day" v={0.4} />
  </Svg>,
  // 10 the car rolled toward the edge (tire level, slow motion; reporter gasps)
  (lf, len) => {
    const roll = tw(lf, 0, len, 0, 70);
    return <Svg>
      <Cam z={1.0} y={1000} f={lf}>
        <Garden f={f} mood="over" hz={1100} />
        <rect x={-300} y={1300} width={1700} height={900} fill="#3f6a32" />
        <path d="M700,1300 L1400,1300 L1400,2300 L760,2300Z" fill="#1a1008" />
        <path d="M700,1300 L760,2300" stroke="#5a3a20" strokeWidth={30} />
        <Car x={250 + roll} y={1310} s={1.25} spin={roll * 2} />
        {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={720 + rand(i, 2) * 30} cy={1310 + ((lf * 4 + i * 30) % 200)} r={8} fill="#5a3a20" />)}
        <Toon f={f} x={1000} y={1060} s={1.4} pose={idle(P({ fs: 140, fe: 140, bs: 140, be: 140 }), f)} face={{ eyes: 'wide', open: 0.5, browUp: 1 }} look={REP} facing={-1} opacity={0.85} />
      </Cam>
      <Grade kind="desat" v={0.3} />
    </Svg>;
  },
  // 11 STOP: hand up, world frozen and desaturated except the car
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, 6, 1.0, 1.35, easeOut)} x={420} y={1080} f={lf}>
      <Garden f={f} mood="over" hz={950} />
      <Grave x={700} y={1350} w={700} />
      <Car x={700} y={1330} s={0.8} rot={8} />
      <Toon f={f} x={300} y={1600} s={2.6} pose={P({ fs: 165, fe: 0, lean: -4 })} face={{ brow: 0.4, smile: 0, eyes: 'open' }} look={MIL} />
      {Array.from({ length: 5 }).map((_, i) => <Toon key={i} f={0} x={560 + i * 120} y={1750} s={1.4} seed={i} pose={P({ fs: 140, fe: 140, bs: 140, be: 140 })} face={{ eyes: 'wide', open: 0.6 }} look={[CIT1, CIT2, CIT3, REP][i % 4]} />)}
    </Cam>
    <Grade kind="desat" v={tw(lf, 0, 6, 0, 1)} />
  </Svg>,
  // 12 it was never about the car: curtain reveals the heart banner
  (lf, len) => {
    const open = tw(lf, 4, 16, 0, 1, easeOut);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.12)} y={1000} f={lf}>
        <Garden f={f} mood="sun" hz={1100} />
        <rect x={120} y={500} width={840} height={620} fill="#fff" stroke={INK} strokeWidth={8} />
        <Heart x={540} y={800} s={2.6} />
        <path d="M480,760 l40,0 l0,-40 l40,0 l0,40 l40,0 l0,40 l-40,0 l0,40 l-40,0 l0,-40 l-40,0Z" fill="#fff" />
        <rect x={120 - open * 460} y={480} width={440} height={660} fill="#8a1a2a" stroke={INK} strokeWidth={8} />
        <rect x={520 + open * 460} y={480} width={440} height={660} fill="#8a1a2a" stroke={INK} strokeWidth={8} />
        <rect x={100} y={1120} width={880} height={40} fill="#6a4a2c" stroke={INK} strokeWidth={6} />
        <Toon f={f} x={880} y={1640} s={2.4} pose={idle(POSE.point, f)} face={{ smile: 0.4 }} look={MIL} facing={-1} />
        {Array.from({ length: 4 }).map((_, i) => <Toon key={i} f={f} x={120 + i * 170} y={1760} s={1.8} seed={i} pose={idle(POSE.stand, f, i)} face={{ eyes: open > 0.8 ? 'open' : 'squint', browUp: open, brow: open > 0.8 ? -0.3 : 0.8, look: [0, -2] }} look={[CIT1, CIT2, CIT3, REP][i]} />)}
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 13 people bury hearts, kidneys, lungs: icons glow in the soil then dim
  (lf, len) => {
    const sh = (w: number) => C.Wd(12, w) - C.at([12, 0]);
    const g = (w: number) => (lf < sh(w) ? 0 : Math.max(0.25, tw(lf, sh(w), sh(w) + 6, 0, 1) * tw(lf, sh(w) + 16, len, 1, 0.3)));
    return <Svg bg="#120a04">
      <Cam z={1.0} y={tw(lf, sh(9), sh(12), 760, 1260, ease)} f={lf}>
        <Garden f={f} mood="over" hz={300} />
        <rect x={-300} y={420} width={1700} height={2200} fill="#3a2414" />
        {Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={rand(i, 1) * 1080} cy={850 + rand(i, 2) * 1300} r={4 + rand(i, 3) * 10} fill="#2a180c" />)}
        <path d="M180,420 L900,420 L860,800 L220,800Z" fill="#1a0e06" stroke={INK} strokeWidth={6} />
        <Car x={540} y={790} s={0.85} />
        <g opacity={g(12)}><Glow x={260} y={1300} r={220} o={0.8} color="#ff6a6a" /><Heart x={260} y={1300} s={1.2} /></g>
        <g opacity={g(13)}><Glow x={540} y={1300} r={220} o={0.8} color="#ff8a8a" /><Kidney x={540} y={1300} s={1.3} /></g>
        <g opacity={g(15)}><Glow x={820} y={1300} r={220} o={0.8} color="#ffaaaa" /><Lungs x={820} y={1300} s={1.6} /></g>
      </Cam>
    </Svg>;
  },
  // 14 match cut: the same icons light up in a waiting patient (hospital)
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.15, 1.0)} y={1050} f={lf}>
      <rect x={-300} y={-300} width={1700} height={2600} fill="#cfe2ee" />
      <rect x={-300} y={1300} width={1700} height={1000} fill="#9fb8c8" />
      <rect x={640} y={400} width={360} height={420} fill="#e8f4ff" stroke={INK} strokeWidth={8} />
      <rect x={120} y={1180} width={760} height={60} fill="#f4f6f8" stroke={INK} strokeWidth={6} />
      <rect x={140} y={1240} width={20} height={200} fill="#9aa" /><rect x={840} y={1240} width={20} height={200} fill="#9aa" />
      <Toon f={f} x={500} y={1160} s={2.4} rot={-90} pose={P({ fs: 10, fe: 0, bs: 10, be: 0 })} face={{ eyes: tw(lf, 10, 20, 0, 1) > 0.5 ? 'open' : 'closed', smile: tw(lf, 10, 30, 0, 0.6) }} look={{ hair: 'tuft', body: '#9fc4e0' }} />
      <rect x={160} y={1100} width={560} height={90} rx={20} fill="#f4f6f8" stroke={INK} strokeWidth={6} />
      <g opacity={tw(lf, 4, 14, 0, 1)}><Glow x={420} y={1120} r={200} o={0.8} color="#ff6a6a" /><Heart x={420} y={1110} s={0.6} /></g>
      <g transform="translate(860,820)"><rect x={-90} y={-70} width={180} height={140} rx={12} fill="#1a2a2a" stroke={INK} strokeWidth={6} /><polyline points={Array.from({ length: 20 }).map((_, i) => `${-80 + i * 8},${(i + Math.floor(lf / 2)) % 10 === 5 ? -40 : (i + Math.floor(lf / 2)) % 10 === 6 ? 30 : 0}`).join(' ')} stroke="#4aff8a" strokeWidth={5} fill="none" /></g>
    </Cam>
    <Grade kind="cold" v={0.3} />
  </Svg>,
  // 15 the car went home; phones show hearts
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.1, 0.95)} y={1000} f={lf}>
      <Garden f={f} mood="gold" hz={950} />
      <Grave x={540} y={1350} w={760} />
      <Crane x={1000} y={1300} hook={[640, tw(lf, 0, len, 1000, 700)]} />
      <g transform={`translate(640,${tw(lf, 0, len, 1300, 1000)})`}><line x1={-150} y1={-60} x2={0} y2={-300} stroke="#333" strokeWidth={6} /><line x1={150} y1={-60} x2={0} y2={-300} stroke="#333" strokeWidth={6} /><Car x={0} y={0} s={0.7} /></g>
      {Array.from({ length: 6 }).map((_, i) => {
        const up = tw(lf, 8 + i * 5, 16 + i * 5, 0, 1, back);
        return <g key={i}><Toon f={f} x={80 + i * 180} y={1760} s={1.6} seed={i} pose={idle(P({ fs: 60 + up * 100, fe: 10 }), f, i)} face={{ smile: 0.5 }} look={[CIT1, CIT2, CIT3, REP][i % 4]} />
          {up > 0 && <Phone x={80 + i * 180 + 40} y={1760 - 330 - up * 60} s={0.45} f={f} heart />}</g>;
      })}
    </Cam>
    <Grade kind="gold" />
  </Svg>,
  // 16 filled grave, single flower, donor card
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.0, 1.12)} y={1000} f={lf}>
      <Garden f={f} mood="sunset" hz={900} />
      <path d="M140,1260 L940,1260 L900,1400 L180,1400Z" fill="#6a4a2c" stroke={INK} strokeWidth={6} />
      <g transform={`translate(540,1280) rotate(${Math.sin(f / 20) * 4})`}><path d="M0,0 Q-10,-90 0,-180" stroke="#2f7a3a" strokeWidth={8} fill="none" />{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-205} rx={16} ry={30} fill="#fff" stroke={INK} strokeWidth={4} transform={`rotate(${a},0,-180)`} />)}<circle cy={-180} r={12} fill={MUSTARD} stroke={INK} strokeWidth={4} /></g>
      <g transform="translate(540,1620)" opacity={tw(lf, 20, 34, 0, 1)}><rect x={-200} y={-80} width={400} height={160} rx={18} fill="#fff" stroke={INK} strokeWidth={6} /><Heart x={-120} y={0} s={0.6} /><text x={40} y={-10} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill={INK}>ORGAN</text><text x={40} y={40} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill={INK}>DONOR</text></g>
    </Cam>
    <Grade kind="dusk" />
  </Svg>,
];

export const V05: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v05" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 9)} f1={s(1)} text={'HE\'S BURYING **THIS**?'} />
      <TopText f={f} f0={C.Wd(1, 5)} f1={s(2)} text={'…IN THE **AFTERLIFE**'} />
      <TopText f={f} f0={s(2) + 4} f1={s(3)} text={'CHIQUINHO SCARPA'} sub="São Paulo · 2013" />
      <Chip f={f} f0={s(1)} f1={s(13)} text="Stylized depiction" />
      <TopText f={f} f0={C.Wd(3, 6)} f1={s(4)} text={'LIKE THE **PHARAOHS**'} />
      <TopText f={f} f0={s(5)} f1={s(6)} text={'**OBSCENE**'} />
      <TopText f={f} f0={s(6)} f1={s(7)} text={'**SELFISH**'} />
      <TopText f={f} f0={s(7)} f1={s(8)} text={'**INSANE**'} />
      <TopText f={f} f0={s(8) + 4} f1={s(9)} text={'THE **BIG DAY**'} />
      <TopText f={f} f0={s(11) + 4} f1={s(12)} text={'**STOP.**'} size={110} />
      <TopText f={f} f0={C.Wd(11, 3)} f1={s(13)} text={'AN **ORGAN DONATION** CAMPAIGN'} />
      <TopText f={f} f0={C.Wd(12, 12)} f1={C.Wd(12, 13)} text={'**HEARTS**'} />
      <TopText f={f} f0={C.Wd(12, 13)} f1={C.Wd(12, 15)} text={'**KIDNEYS**'} />
      <TopText f={f} f0={C.Wd(12, 15)} f1={s(14)} text={'**LUNGS**'} />
      <TopText f={f} f0={C.Wd(12, 20)} f1={s(15)} text={'COULD **SAVE A LIFE**'} />
      <TopText f={f} f0={C.Wd(14, 4)} text={'THE MOST VALUABLE THING YOU\'LL BURY… IS **YOU**'} size={66} />
    </Short>
  );
};
