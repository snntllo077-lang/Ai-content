import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v09.json';
import SPEC from '../../script/odd/v09.json';
import { POSE, idle } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  INK, MUSTARD, tw, ease, easeOut, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow,
  Sky, Ground, Haze, Ridge, Motes, Smoke, Toon, TopText, Chip, Short, TLData, Spec,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V09_FRAMES = C.FR;

const GOR: Look = { hair: 'slick', hairColor: '#8a6a4a', suit: true, suitColor: '#3a3030', tie: '#f4f2ec', moustache: '#5a3a2a' };
const T1: Look = { hair: 'none', hat: 'fedora', suit: true, suitColor: '#6a5a48', moustache: '#3a2a20' };
const T2: Look = { hair: 'bun', dress: '#7a4a6a' };
const PAT: Look = { hair: 'tuft', body: '#f4f2ec' };
const MOD: Look = { hair: 'ponytail', body: '#e05a5a' };

// ---------------------------------------------------------------- sets
const Room: React.FC<{ f: number; id: string; night?: boolean; dim?: boolean }> = ({ f, id, night, dim }) => (
  <g>
    <rect x={-400} y={-400} width={1900} height={2800} fill={night ? '#3a2a20' : dim ? '#6a5a4a' : '#c8a070'} />
    {Array.from({ length: 16 }).map((_, i) => <rect key={i} x={-400 + i * 120} y={-400} width={8} height={2800} fill={night ? '#2a1a10' : '#a88050'} />)}
    <rect x={-400} y={-300} width={1900} height={120} fill={night ? '#2a1a10' : '#8a6038'} stroke={INK} strokeWidth={6} />
    <rect x={-400} y={1450} width={1900} height={900} fill={night ? '#2a1a12' : dim ? '#4a3a2a' : '#8a5a30'} />
    {Array.from({ length: 10 }).map((_, i) => <line key={i} x1={-400} y1={1450 + i * 60} x2={1500} y2={1450 + i * 60} stroke={INK} strokeWidth={2} opacity={0.3} />)}
  </g>
);
const IceBasin: React.FC<{ x: number; y: number; s?: number; f: number; drip?: boolean }> = ({ x, y, s = 1, f, drip = true }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <line x1={-60} y1={-40} x2={0} y2={-200} stroke="#555" strokeWidth={5} /><line x1={60} y1={-40} x2={0} y2={-200} stroke="#555" strokeWidth={5} />
    <rect x={-60} y={-90} width={120} height={70} rx={10} fill="#d8f0ff" stroke={INK} strokeWidth={5} />
    <rect x={-44} y={-80} width={40} height={30} fill="#fff" opacity={0.6} />
    <path d="M-80,-40 L80,-40 L60,20 L-60,20Z" fill="#8a929a" stroke={INK} strokeWidth={6} />
    {drip && <ellipse cx={10} cy={30 + ((f * 6) % 220)} rx={6} ry={10} fill="#bfe4ff" stroke={INK} strokeWidth={2} opacity={1 - ((f * 6) % 220) / 220} />}
  </g>
);
const Cot: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-200} y={-30} width={400} height={40} fill="#f4f2ec" stroke={INK} strokeWidth={6} />
    <line x1={-180} y1={10} x2={-180} y2={110} stroke="#6b4a2c" strokeWidth={10} /><line x1={180} y1={10} x2={180} y2={110} stroke="#6b4a2c" strokeWidth={10} />
  </g>
);
const AirFlow: React.FC<{ x: number; y0: number; y1: number; f: number; o?: number; w?: number }> = ({ x, y0, y1, f, o = 0.7, w = 220 }) => (
  <g opacity={o}>{[0, 1, 2, 3, 4].map((k) => {
    const dx = (k - 2) * w / 4;
    const ph = ((f * 0.03 + k * 0.2) % 1);
    return <path key={k} d={`M${x + dx},${y0} C${x + dx + 40},${y0 + (y1 - y0) * 0.33} ${x + dx - 40},${y0 + (y1 - y0) * 0.66} ${x + dx * 1.6},${y1}`} stroke="#7ac8ff" strokeWidth={12} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="0.3 0.7" strokeDashoffset={-ph} />;
  })}</g>
);
const Window: React.FC<{ x: number; y: number; w?: number; h?: number; night?: boolean; harbor?: boolean }> = ({ x, y, w = 300, h = 360, night, harbor }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={night ? '#1a2440' : '#bfe0f0'} stroke={INK} strokeWidth={10} />
    {harbor && !night && <><rect x={-w / 2} y={h * 0.1} width={w} height={h * 0.4} fill="#4a8ab0" /><path d={`M${-40},${h * 0.1} L-40,-60 L20,${h * 0.05}Z`} fill="#fff" stroke={INK} strokeWidth={4} /></>}
    {night && <circle cx={w * 0.2} cy={-h * 0.2} r={26} fill="#f4f2d0" />}
    <line x1={0} y1={-h / 2} x2={0} y2={h / 2} stroke={INK} strokeWidth={8} /><line x1={-w / 2} y1={0} x2={w / 2} y2={0} stroke={INK} strokeWidth={8} />
  </g>
);
const Lantern: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g><Glow x={x} y={y} r={380 + Math.sin(f / 3) * 20} o={0.8} color="#ffb04a" /><rect x={x - 30} y={y - 50} width={60} height={90} rx={10} fill="#ffe08a" stroke={INK} strokeWidth={5} /><path d={`M${x - 10},${y + 10} Q${x},${y - 30 + Math.sin(f / 2) * 6} ${x + 10},${y + 10}Z`} fill="#ff8a2a" /></g>
);

const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => {
  const st = (i: number) => C.cutF[i];
  return [
    // 0  low angle: Gorrie on a ladder hangs an ice basin from the ceiling beam
    (lf, len) => {
      const hook = C.Wd(0, 9) - st(0);
      const by = lf < hook ? tw(lf, 0, hook, 900, 520, ease) : 520;
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.0, 1.1)} y={1000} f={lf}>
          <Room f={f} id="0" />
          <rect x={-400} y={250} width={1900} height={60} fill="#6a4a28" stroke={INK} strokeWidth={6} />
          <Window x={880} y={820} harbor />
          <g transform="translate(300,1500)"><line x1={-80} y1={0} x2={-10} y2={-700} stroke="#8a6038" strokeWidth={14} /><line x1={80} y1={0} x2={10} y2={-700} stroke="#8a6038" strokeWidth={14} />{Array.from({ length: 6 }).map((_, i) => <line key={i} x1={-70 + i * 11} y1={-100 - i * 110} x2={70 - i * 11} y2={-100 - i * 110} stroke="#8a6038" strokeWidth={10} />)}</g>
          <IceBasin x={540} y={by + 200} s={1.4} f={lf > hook ? lf : 0} drip={lf > hook} />
          <Toon f={f} x={lf > hook + 20 ? tw(lf, hook + 20, hook + 34, 330, 180) : 330} y={lf > hook + 20 ? tw(lf, hook + 20, hook + 34, 1080, 1560) : 1080} s={2.0}
            pose={lf < hook ? P({ fs: 160, fe: 20, bs: 140, be: 20 }) : idle(POSE.proud, f)} face={{ smile: lf > hook ? 0.9 : 0.3, eyes: lf > hook ? 'happy' : 'open', look: [1, -2] }} look={GOR} />
        </Cam>
        <Grade kind="warm" v={0.5} />
      </Svg>;
    },
    // 1  two townsfolk peer in the window: snort and eye-roll
    (lf) => <Svg>
      <Cam z={1.15} y={1050} f={lf}>
        <Sky id="t1" top="#8ac0e8" bot="#f0f4e0" hz={1400} />
        <rect x={-300} y={500} width={1700} height={1000} fill="#d8c8a8" stroke={INK} strokeWidth={8} />
        {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={-300} y1={540 + i * 80} x2={1400} y2={540 + i * 80} stroke="#b8a888" strokeWidth={5} />)}
        <Window x={540} y={900} w={460} h={420} />
        <g transform="translate(540,830)" opacity={0.6}><IceBasin x={0} y={0} s={0.6} f={f} /></g>
        {[[-80, 0], [1160, 0]].map(([x], i) => <g key={i}><path d={`M${x},1500 L${x + (i ? -20 : 20)},900`} stroke="#8a6a3a" strokeWidth={26} />{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${x + (i ? -20 : 20)},900 q${(k - 2) * 90},-60 ${(k - 2) * 160},${40}`} stroke="#3f8a3a" strokeWidth={22} fill="none" strokeLinecap="round" />)}</g>)}
        <Toon f={f} x={330} y={1700} s={2.4} pose={idle(P({ fs: 70, fe: 90 }), f)} face={{ eyes: 'half', smile: 0.5, browUp: 0.4, look: [2, -1] }} look={T1} />
        <Toon f={f} x={760} y={1720} s={2.3} pose={idle(POSE.crossed, f, 1)} face={{ eyes: lf % 30 < 15 ? 'half' : 'squint', smile: 0.3, look: [-2, -3] }} look={T2} facing={-1} />
      </Cam>
      <Grade kind="day" v={0.4} />
    </Svg>,
    // 2  the sickroom: pulse, brow wipe, heat haze, harbor view
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.15)} y={1080} f={lf}>
        <Room f={f} id="2" />
        <Window x={780} y={760} harbor />
        <Cot x={480} y={1360} s={1.3} />
        <Toon f={f} x={420} y={1330} s={1.7} rot={-90} pose={P({ fs: 20, bs: 20 })} face={{ eyes: 'half', sweat: true, brow: -0.6 }} look={PAT} />
        <path d="M150,1000 Q480,940 810,1000 L810,1330 L150,1330Z" fill="#fff" opacity={0.25} />
        <Toon f={f} x={800} y={1620} s={2.3} pose={idle(lf % 60 < 30 ? P({ fs: 60, fe: 40 }) : P({ fs: 150, fe: 140 }), f)} face={{ sweat: true, brow: -0.3 }} look={GOR} facing={-1} />
        <Haze y={600} h={600} color="#fff2d0" o={0.2 + Math.sin(f / 9) * 0.05} />
      </Cam>
      <Grade kind="warm" v={0.7} />
    </Svg>,
    // 3  cold air sinks from the ice onto the patients (lines 3–4)
    (lf, len) => {
      const fl = C.Wd(4, 7) - st(3);
      return <Svg>
        <Cam z={1.0} y={1050} f={lf}>
          <Room f={f} id="3" />
          {[260, 820].map((x, i) => <g key={i}>
            <IceBasin x={x} y={560} s={1.1} f={f + i * 13} />
            <Cot x={x} y={1380} s={1.1} />
            <Toon f={f} x={x - 60} y={1360} s={1.4} rot={-90} pose={P({ fs: 20, bs: 20 })} face={{ eyes: lf > fl + 20 ? 'closed' : 'half', smile: lf > fl + 20 ? 0.6 : -0.2, sweat: lf < fl + 20 }} look={PAT} seed={i} />
            <AirFlow x={x} y0={600} y1={1280} f={lf} o={tw(lf, fl - 6, fl + 6, 0, 0.85)} />
          </g>)}
          <text x={540} y={1640} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={60} fill="#7ac8ff" stroke={INK} strokeWidth={6} paintOrder="stroke" opacity={tw(lf, fl, fl + 8, 0, 1)}>↓ COLD AIR ↓</text>
        </Cam>
        <Grade kind={lf > fl ? 'cold' : 'warm'} v={0.35} />
      </Svg>;
    },
    // 4  map: a sailing ship of ice crosses from the North to Florida
    (lf, len) => {
      const t = tw(lf, 4, len - 4, 0, 1, ease);
      const sx = 560 + Math.sin(t * Math.PI) * 140, sy = 420 + t * 1060;
      return <Svg bg="#4a8ab0">
        <Cam z={1.0} y={980} f={lf}>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#5a9ac0" />
          {Array.from({ length: 30 }).map((_, i) => <path key={i} d={`M${rand(i, 1) * 1080},${rand(i, 2) * 1900} q20,-10 40,0`} stroke="#8ac0e0" strokeWidth={4} fill="none" />)}
          <path d="M-300,-300 L560,-300 Q520,100 420,260 Q300,420 380,640 Q420,820 300,1000 Q240,1180 300,1300 Q380,1440 500,1560 Q540,1700 480,1820 L420,1820 Q360,1660 260,1560 Q100,1480 -300,1500Z" fill="#e8dcb8" stroke={INK} strokeWidth={8} />
          <text x={150} y={330} fontFamily={FONT} fontWeight={900} fontSize={44} fill={INK}>NEW ENGLAND</text>
          <text x={90} y={1440} fontFamily={FONT} fontWeight={900} fontSize={44} fill={INK}>FLORIDA</text>
          <circle cx={330} cy={1470} r={14} fill="#d0302a" stroke={INK} strokeWidth={4} />
          <path d={`M560,420 ${Array.from({ length: 20 }).map((_, i) => { const u = i / 19 * t; return `L${560 + Math.sin(u * Math.PI) * 140},${420 + u * 1060}`; }).join(' ')}`} stroke="#fff" strokeWidth={6} strokeDasharray="14 12" fill="none" />
          <g transform={`translate(${sx},${sy}) rotate(${Math.sin(lf / 6) * 4})`}>
            <path d="M-80,0 L80,0 L60,40 L-60,40Z" fill="#8a5a30" stroke={INK} strokeWidth={5} />
            {[-40, -10, 20].map((bx) => <rect key={bx} x={bx} y={-20} width={26} height={20} fill="#d8f0ff" stroke={INK} strokeWidth={3} />)}
            <line x1={0} y1={0} x2={0} y2={-130} stroke={INK} strokeWidth={6} />
            <path d="M4,-125 Q60,-80 4,-30Z" fill="#fff" stroke={INK} strokeWidth={4} />
          </g>
        </Cam>
      </Svg>;
    },
    // 5  the crate is empty; one melting cube; price tags
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.3, 1.5)} y={1150} f={lf}>
        <Room f={f} id="5" dim />
        <g transform="translate(540,1400)">
          <path d="M-300,-260 L300,-260 L300,60 L-300,60Z" fill="#a07040" stroke={INK} strokeWidth={8} />
          <path d="M-280,-240 L280,-240 L280,40 L-280,40Z" fill="#5a3a1a" />
          {Array.from({ length: 30 }).map((_, i) => <ellipse key={i} cx={-260 + rand(i, 1) * 520} cy={20 - rand(i, 2) * 40} rx={10} ry={4} fill="#c9a070" />)}
          <g transform={`translate(0,0) scale(${tw(lf, 0, len, 1, 0.6)})`}><rect x={-40} y={-70} width={80} height={70} rx={8} fill="#d8f0ff" stroke={INK} strokeWidth={5} /></g>
          <ellipse cx={0} cy={14} rx={tw(lf, 0, len, 50, 120)} ry={12} fill="#9ad0f0" opacity={0.7} />
          <path d={`M-300,-260 L300,-260 L${300 - tw(lf, 0, 10, 0, 40)},${-420} L${-300 + tw(lf, 0, 10, 0, 40)},${-420}Z`} fill="#b88050" stroke={INK} strokeWidth={6} />
        </g>
        {[0, 1, 2].map((k) => { const y = tw(lf, C.Wd(6, 2) - st(5) + k * 4, len, 500, 1000 + k * 80); return <g key={k} transform={`translate(${260 + k * 260 + Math.sin(lf / 6 + k) * 30},${y}) rotate(${Math.sin(lf / 5 + k) * 20})`}><path d="M-50,-30 L40,-30 L60,0 L40,30 L-50,30Z" fill="#f4e4b0" stroke={INK} strokeWidth={4} /><text x={-4} y={12} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#3a8a3a">$</text></g>; })}
      </Cam>
      <Grade kind="desat" v={0.3} />
    </Svg>,
    // 6  night workshop: the idea arrives (eyes, eyebrows, lantern)
    (lf, len) => {
      const idea = C.Wd(7, 6) - st(6);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.6, 2.4, ease)} y={tw(lf, 0, len, 1100, 960)} f={lf}>
          <Room f={f} id="6" night />
          <Window x={850} y={700} night />
          <Lantern x={300} y={1180} f={f} />
          <rect x={100} y={1250} width={880} height={50} fill="#5a3a20" stroke={INK} strokeWidth={6} />
          <g transform="translate(720,1190)"><rect x={-20} y={-120} width={40} height={120} fill="#b08040" stroke={INK} strokeWidth={4} /><rect x={-50} y={-10} width={100} height={20} fill="#8a6038" /><line x1={0} y1={-120} x2={0} y2={-170} stroke={INK} strokeWidth={6} /><rect x={-40} y={-180} width={80} height={14} rx={6} fill="#6b4a2c" /></g>
          <Toon f={f} x={520} y={1400} s={2.3} pose={idle(lf > idea ? P({ fs: 60, fe: 30 }) : POSE.facepalm, f)} face={{ eyes: lf > idea ? 'wide' : 'half', browUp: lf > idea ? 1 : 0, smile: lf > idea ? 0.6 : -0.2, look: lf > idea ? [2, 0] : [0, 2] }} look={GOR} />
          {lf > idea && <g opacity={tw(lf, idea, idea + 4, 0, 1)}><circle cx={600} cy={820} r={10} fill="#fff" /><Glow x={600} y={820} r={60} o={0.9} color="#fff" /></g>}
        </Cam>
        <Grade kind="interior" v={0.4} />
      </Svg>;
    },
    // 7  the machine: compress (red) → expand (blue) → frost → ice block
    (lf, len) => {
      const ph = Math.sin(lf / 5);
      const exp = tw(lf, C.Wd(8, 7) - st(7), C.Wd(8, 10) - st(7), 0, 1);
      const frost = tw(lf, C.Wd(8, 11) - st(7), len - 6, 0, 1);
      return <Svg bg="#2a1a10">
        <Cam z={1.0} y={1000} f={lf}>
          <Room f={f} id="7" night />
          <Lantern x={900} y={500} f={f} />
          <rect x={140} y={720} width={300} height={500} rx={20} fill="#c9a050" stroke={INK} strokeWidth={8} />
          <rect x={170} y={760 + (1 + ph) * 120} width={240} height={30} fill="#8a6038" stroke={INK} strokeWidth={5} />
          <line x1={290} y1={760 + (1 + ph) * 120} x2={290} y2={600} stroke={INK} strokeWidth={14} />
          <rect x={170} y={790 + (1 + ph) * 120} width={240} height={410 - (1 + ph) * 120} fill="#e0503a" opacity={0.7 * (1 - exp * 0.5)} />
          <path d="M440,1100 L620,1100" stroke="#9aa0a8" strokeWidth={30} />
          <rect x={620} y={840} width={320} height={420} rx={20} fill="#b0b8c0" stroke={INK} strokeWidth={8} />
          <rect x={650} y={870} width={260} height={360} rx={12} fill="#5ab0ff" opacity={exp * 0.75} />
          {exp > 0 && Array.from({ length: 10 }).map((_, i) => { const t = (lf * 0.04 + i * 0.1) % 1; return <circle key={i} cx={700 + rand(i, 1) * 180 + t * 30} cy={1200 - t * 300} r={8 + t * 16} fill="#d8f0ff" opacity={(1 - t) * exp} />; })}
          <rect x={600} y={1300} width={360} height={30} fill="#c0c8d0" stroke={INK} strokeWidth={5} />
          {frost > 0 && <path d={`M600,1300 ${Array.from({ length: 12 }).map((_, i) => `l${30 * frost},${i % 2 ? -14 : 14}`).join(' ')}`} stroke="#fff" strokeWidth={5} fill="none" />}
          <g transform={`translate(780,1290) scale(${tw(lf, len - 30, len - 10, 0, 1, back)})`}><rect x={-80} y={-110} width={160} height={110} rx={10} fill="#e0f4ff" stroke={INK} strokeWidth={6} /><rect x={-60} y={-95} width={50} height={30} fill="#fff" opacity={0.7} /></g>
          <Toon f={f} x={330} y={1620} s={2.0} pose={idle(P({ fs: 100 + ph * 30, fe: 60, bs: 90 + ph * 30, be: 60 }), f)} face={{ smile: 0.4 + frost * 0.6, eyes: frost > 0.6 ? 'happy' : 'open', sweat: frost < 0.3 }} look={GOR} />
        </Cam>
        <Grade kind="interior" v={0.3} />
      </Svg>;
    },
    // 8  1851: the patent, held high
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.15, 1.25)} y={1080} f={lf}>
        <Room f={f} id="8" />
        <Window x={860} y={700} />
        <Glow x={860} y={700} r={500} o={0.5} color="#fff2c0" />
        <Toon f={f} x={480} y={1640} s={2.4} pose={idle(P({ fs: 120, fe: 30, bs: 110, be: 30 }), f)} face={{ smile: 1, eyes: "happy", open: 0.4 }} look={GOR} />
        <g transform={`translate(480,${760 + Math.sin(lf / 6) * 8}) rotate(${Math.sin(lf / 9) * 3})`}>
          <rect x={-200} y={-140} width={400} height={280} fill="#f6efd8" stroke={INK} strokeWidth={7} />
          <text y={-60} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={38} fill={INK}>PATENT</text>
          <text y={0} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={52} fill="#8a2a2a">No. 8080</text>
          {[40, 70, 100].map((y) => <line key={y} x1={-150} y1={y} x2={150} y2={y} stroke="#b8a888" strokeWidth={5} />)}
          <circle cx={150} cy={110} r={34} fill="#c0302a" stroke={INK} strokeWidth={5} /><path d="M140,140 L130,190 L150,175 L170,190 L160,140" fill="#c0302a" stroke={INK} strokeWidth={4} />
        </g>
      </Cam>
      <Grade kind="warm" v={0.5} />
    </Svg>,
    // 9  investor died: a door with a black ribbon
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.1, 1.3)} y={1050} f={lf}>
        <Room f={f} id="9" dim />
        <rect x={340} y={600} width={400} height={850} fill="#4a3020" stroke={INK} strokeWidth={10} />
        <circle cx={680} cy={1060} r={16} fill="#c9a050" stroke={INK} strokeWidth={4} />
        <g transform="translate(540,760)"><path d="M0,0 L-70,-50 L-70,50Z M0,0 L70,-50 L70,50Z" fill="#111" stroke="#333" strokeWidth={3} /><path d="M-10,0 L-50,160 M10,0 L50,160" stroke="#111" strokeWidth={22} /><circle r={18} fill="#111" /></g>
      </Cam>
      <Grade kind="desat" v={0.8} />
    </Svg>,
    // 10 the press mocked him: newspapers flap
    (lf) => <Svg bg="#2a2a2e">
      <Cam z={1.0} y={980} sh={3} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#3a3a40" />
        {Array.from({ length: 6 }).map((_, i) => {
          const x = 200 + (i % 2) * 520 + Math.sin(lf / 5 + i) * 20, y = 460 + Math.floor(i / 2) * 470;
          return <g key={i} transform={`translate(${x},${y}) rotate(${Math.sin(lf / 4 + i * 2) * 8 + (i % 2 ? 6 : -6)})`}>
            <rect x={-230} y={-180} width={460} height={360} fill="#eee8d8" stroke={INK} strokeWidth={6} />
            <rect x={-200} y={-160} width={400} height={44} fill="#2a2a2e" />
            {[0, 1, 2, 3].map((k) => <rect key={k} x={-200} y={-90 + k * 36} width={180} height={14} fill="#aaa" />)}
            <g transform="translate(90,0)"><circle r={60} fill="#fff" stroke={INK} strokeWidth={5} /><circle cx={-20} cy={-10} r={8} fill={INK} /><circle cx={20} cy={-10} r={8} fill={INK} /><path d="M-30,25 Q0,50 30,25" stroke={INK} strokeWidth={5} fill="none" /><path d="M-80,-90 L-40,-50 M80,-90 L40,-50" stroke={INK} strokeWidth={6} /><text y={110} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#c0302a">?!</text></g>
          </g>;
        })}
      </Cam>
      <Grade kind="desat" v={0.6} />
    </Svg>,
    // 11 died broke: alone by a dim window; machine under a dusty sheet
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.15)} y={1050} f={lf}>
        <Room f={f} id="11" dim />
        <Window x={300} y={760} night />
        <path d="M600,1450 L600,1050 Q760,900 920,1050 L940,1450Z" fill="#cfc8b8" stroke={INK} strokeWidth={7} />
        <Motes f={f} n={20} color="#d8d0c0" o={0.4} />
        <Toon f={f} x={330} y={1600} s={2.2} pose={idle(P({ y: 80, fs: 20, fe: 40, bs: -10, head: 12, lean: 8 }), f)} face={{ eyes: 'half', brow: -0.8, smile: -0.4 }} look={GOR} />
      </Cam>
      <Grade kind="desat" v={1} />
    </Svg>,
    // 12 the statue in the Capitol hall; visitors look up
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.15)} y={tw(lf, 0, len, 1200, 950, ease)} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#e8e2d6" />
        {[0, 1, 2, 3].map((k) => <rect key={k} x={-60 + k * 360} y={-300} width={120} height={1800} fill="#f4f0e8" stroke="#c8c0b0" strokeWidth={6} />)}
        <rect x={-300} y={1500} width={1700} height={800} fill="#b8a890" />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={-300 + i * 220} y={1500} width={220} height={800} fill={i % 2 ? '#c8b8a0' : '#a8987e'} />)}
        <path d="M700,-300 L1000,-300 L620,1500 L420,1500Z" fill="#fff8e0" opacity={0.35} />
        <rect x={380} y={1200} width={320} height={300} fill="#f4f0e8" stroke={INK} strokeWidth={7} />
        <Toon f={0} x={540} y={1200} s={2.2} pose={P({ fs: 40, fe: 60, bs: -10 })} face={{ eyes: 'closed', smile: 0.2 }} look={{ ...GOR, suitColor: '#f0ece4', hairColor: '#e8e4dc', moustache: '#e8e4dc', tie: '#e8e4dc', ink: '#8a8478', skin: '#f4f0e8' }} />
        {[[180, 1800], [880, 1820]].map(([x, y], i) => <Toon key={i} f={f} x={x} y={y} s={1.8} seed={i} facing={i ? -1 : 1} pose={idle(POSE.stand, f, i)} face={{ look: [i ? -1 : 1, -3], smile: 0.4 }} look={[T2, MOD][i]} />)}
      </Cam>
      <Grade kind="gold" v={0.3} />
    </Svg>,
    // 13 today: press the A/C remote → the same cool air ribbons
    (lf, len) => {
      const on = C.Wd(14, 4) - st(13);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.25, 1.0)} y={1050} f={lf}>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#f0d8c0" />
          <rect x={-300} y={1450} width={1700} height={900} fill="#b8906a" />
          <rect x={560} y={500} width={420} height={140} rx={20} fill="#f4f6f8" stroke={INK} strokeWidth={7} />
          <rect x={600} y={600} width={340} height={14} fill="#c8d0d8" />
          {lf > on && <circle cx={940} cy={540} r={10} fill="#4aff8a" />}
          <AirFlow x={770} y0={640} y1={1300} f={lf} o={tw(lf, on, on + 8, 0, 0.85)} w={380} />
          <rect x={120} y={1240} width={620} height={220} rx={40} fill="#4a7a9a" stroke={INK} strokeWidth={7} />
          <Toon f={f} x={420} y={1450} s={2.2} pose={idle(P({ y: 60, fs: 120, fe: 20, bs: -20 }), f)} face={{ sweat: lf < on + 10, eyes: lf > on + 10 ? 'closed' : 'half', smile: lf > on + 10 ? 1 : -0.3 }} look={MOD}
            front={<rect x={-14} y={-30} width={28} height={60} rx={6} fill="#2a2a2e" stroke={INK} strokeWidth={3} />} />
        </Cam>
        <Grade kind={lf > on + 10 ? 'cold' : 'warm'} v={0.3} />
      </Svg>;
    },
  ];
};

export const V09: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v09" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 1)} f1={s(1)} text={'FLORIDA · **1840s**'} />
      <TopText f={f} f0={s(1) + 3} f1={s(2)} text={'**RIDICULOUS**'} />
      <TopText f={f} f0={s(2) + 4} f1={s(3)} text={'DR. JOHN GORRIE'} sub="Apalachicola, Florida" />
      <Chip f={f} f0={s(0)} f1={s(12)} text="Illustration" />
      <TopText f={f} f0={C.Wd(4, 9)} f1={s(4)} text={'**COLD AIR SINKS**'} />
      <TopText f={f} f0={C.Wd(5, 8)} f1={s(5)} text={'SHIPPED FROM THE **NORTH**'} />
      <TopText f={f} f0={C.Wd(6, 2)} f1={s(6)} text={'**EXPENSIVE** · OFTEN **GONE**'} />
      <TopText f={f} f0={C.Wd(7, 6)} f1={s(7)} text={'WHAT IF I **MAKE MY OWN**?'} />
      <TopText f={f} f0={C.Wd(8, 5)} f1={s(8)} text={'COMPRESS → **EXPAND** → **COLD**'} />
      <TopText f={f} f0={C.Wd(9, 7)} f1={s(9)} text={'US PATENT **No. 8080** · 1851'} />
      <TopText f={f} f0={s(9) + 3} f1={s(10)} text={'INVESTOR **DIED**'} />
      <TopText f={f} f0={s(10) + 3} f1={s(11)} text={'**MOCKED**'} />
      <TopText f={f} f0={s(11) + 3} f1={s(12)} text={'DIED **BROKE**, 1855'} />
      <TopText f={f} f0={C.Wd(13, 2)} f1={s(13)} text={'HIS STATUE: **US CAPITOL**'} />
      <TopText f={f} f0={C.Wd(14, 7)} text={'YOU\'RE LIVING **HIS IDEA**'} />
    </Short>
  );
};
