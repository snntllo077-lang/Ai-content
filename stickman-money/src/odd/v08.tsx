import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v08.json';
import SPEC from '../../script/odd/v08.json';
import { POSE, idle } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  INK, MUSTARD, tw, ease, easeOut, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow,
  Sky, Ground, Haze, Ridge, Motes, Smoke, Toon, TopText, Chip, Short, TLData, Spec,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V08_FRAMES = C.FR;

const RES: Look = { hat: 'wide', capColor: '#8a6a3a', body: '#c06a3a', beard: '#8a6a4a' };
const BOY: Look = { hat: 'wide', capColor: '#c9a46a', body: '#e8e0d0' };
const MIN1: Look = { hat: 'wide', capColor: '#6a5030', body: '#5a7a9a', moustache: '#4a3020' };
const MIN2: Look = { hat: 'helmet', capColor: '#d0a040', body: '#9a5a3a' };
const KID: Look = { hair: 'ponytail', body: '#e05a7a' };
const MUM: Look = { hair: 'bun', dress: '#4a8a7a' };

// ---------------------------------------------------------------- sets
const Outback: React.FC<{ f: number; hz?: number; id: string; dusk?: boolean; heaps?: number; hot?: boolean }> = ({ f, hz = 1050, id, dusk, heaps = 6, hot }) => (
  <g>
    <Sky id={`ob${id}`} top={dusk ? '#4a3a7a' : hot ? '#fff6e0' : '#9ad0f0'} bot={dusk ? '#ff8a4a' : hot ? '#ffffff' : '#f6ecd8'} hz={hz} sun={dusk ? [820, hz - 60, 90] : [820, 260, hot ? 130 : 80]} sunColor={dusk ? '#ffd27a' : '#ffffff'} />
    <Ground id={`obg${id}`} hz={hz} far="#d88a4a" near="#b4582a" />
    {Array.from({ length: heaps }).map((_, i) => {
      const x = rand(i, 1) * 1200 - 60, y = hz + 10 + rand(i, 2) * 80, s = 0.5 + rand(i, 3) * 0.8;
      return <path key={i} d={`M${x - 140 * s},${y} Q${x},${y - 170 * s} ${x + 140 * s},${y}Z`} fill={['#e8dcc8', '#f0e6d4', '#dccbb0'][i % 3]} stroke={INK} strokeWidth={4} />;
    })}
    {Array.from({ length: 30 }).map((_, i) => <ellipse key={'g' + i} cx={rand(i, 5) * 1080} cy={hz + 120 + rand(i, 6) * 900} rx={8 + rand(i, 7) * 10} ry={5} fill="#7a3a1a" />)}
    {hot && <Haze y={hz - 80} h={200} color="#fff" o={0.45 + Math.sin(f / 7) * 0.08} />}
  </g>
);
// carved sandstone room
const Rock: React.FC<{ id: string; tone?: 'warm' | 'cool' }> = ({ id, tone = 'warm' }) => (
  <g>
    <rect x={-400} y={-400} width={1900} height={2800} fill={tone === 'warm' ? '#d8a070' : '#9ab0c8'} />
    {Array.from({ length: 22 }).map((_, i) => <path key={i} d={`M-400,${-300 + i * 120 + Math.sin(i) * 20} Q540,${-260 + i * 120 + Math.cos(i * 2) * 50} 1500,${-300 + i * 120}`} stroke={tone === 'warm' ? ['#c88a5a', '#e8b888', '#b87a4a'][i % 3] : ['#8aa0b8', '#b0c4d8'][i % 2]} strokeWidth={30 + (i % 3) * 10} fill="none" opacity={0.7} />)}
    <rect x={-400} y={1450} width={1900} height={900} fill={tone === 'warm' ? '#b47a4a' : '#7a90a8'} />
  </g>
);
const Lamp: React.FC<{ x: number; y: number }> = ({ x, y }) => (<g><Glow x={x} y={y} r={260} o={0.7} color="#ffd07a" /><line x1={x} y1={y - 200} x2={x} y2={y - 30} stroke={INK} strokeWidth={4} /><path d={`M${x - 40},${y} L${x + 40},${y} L${x + 24},${y - 40} L${x - 24},${y - 40}Z`} fill="#f2c445" stroke={INK} strokeWidth={5} /></g>);
const Tent: React.FC<{ x: number; y: number; s?: number; c?: string }> = ({ x, y, s = 1, c = '#efe4cc' }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}><path d="M-140,0 L0,-170 L140,0Z" fill={c} stroke={INK} strokeWidth={6} strokeLinejoin="round" /><path d="M0,-170 L-30,0 L30,0Z" fill="#8a6a4a" /></g>
);
const Camel: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {[-70, -40, 40, 70].map((lx, i) => <line key={i} x1={lx} y1={-90} x2={lx + Math.sin(f / 6 + i) * 4} y2={0} stroke="#b4824a" strokeWidth={14} strokeLinecap="round" />)}
    <path d="M-110,-90 Q-100,-170 -40,-150 Q0,-210 40,-150 Q90,-160 100,-100 L100,-80 L-110,-80Z" fill="#c9965a" stroke={INK} strokeWidth={6} />
    <path d="M95,-100 Q140,-150 150,-210 L185,-205 Q190,-180 160,-180 Q150,-120 110,-80" fill="#c9965a" stroke={INK} strokeWidth={6} />
    <circle cx={172} cy={-196} r={4} fill={INK} />
  </g>
);
const Opal: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <Glow x={0} y={0} r={140} o={0.8} color={['#7af0ff', '#ff7ae8', '#a8ff7a', '#ffd27a'][Math.floor(f / 6) % 4]} />
    <path d="M-50,10 Q-60,-30 -10,-40 Q40,-50 55,-5 Q60,35 10,40 Q-40,45 -50,10Z" fill="#4a7ad0" stroke={INK} strokeWidth={5} />
    {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={-30 + k * 15} cy={-10 + Math.sin(f / 4 + k) * 12} r={10} fill={['#7af0ff', '#ff7ae8', '#a8ff7a', '#ffd27a', '#ff6a6a'][(k + Math.floor(f / 5)) % 5]} opacity={0.85} />)}
  </g>
);
const Thermo: React.FC<{ x: number; y: number; s?: number; lvl: number; burst?: number; col?: string }> = ({ x, y, s = 1, lvl, burst = 0, col = '#e0303a' }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-30} y={-420} width={60} height={420} rx={30} fill="#fff" stroke={INK} strokeWidth={7} />
    <rect x={-14} y={-400 * lvl} width={28} height={400 * lvl} fill={col} />
    <circle cy={30} r={56} fill={col} stroke={INK} strokeWidth={7} />
    {burst > 0 && [0, 1, 2, 3, 4, 5].map((k) => <line key={k} x1={0} y1={-430} x2={Math.cos(k) * 120 * burst} y2={-430 - Math.abs(Math.sin(k)) * 120 * burst} stroke={col} strokeWidth={10} strokeLinecap="round" opacity={1 - burst * 0.6} />)}
  </g>
);
const Shack: React.FC<{ x: number; y: number; s?: number; open?: number }> = ({ x, y, s = 1, open = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-260} y={-330} width={520} height={330} fill="#a8b0b8" stroke={INK} strokeWidth={7} />
    {Array.from({ length: 13 }).map((_, i) => <line key={i} x1={-260 + i * 40} y1={-330} x2={-260 + i * 40} y2={0} stroke="#8a929a" strokeWidth={4} />)}
    <path d="M-300,-330 L300,-330 L260,-400 L-260,-400Z" fill="#c0c8d0" stroke={INK} strokeWidth={7} />
    <rect x={-80} y={-240} width={160} height={240} fill="#2a1a10" stroke={INK} strokeWidth={6} />
    <rect x={-80} y={-240} width={160 * (1 - open)} height={240} fill="#8a929a" stroke={INK} strokeWidth={6} />
  </g>
);

const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => {
  const st = (i: number) => C.cutF[i];
  return [
    // 0  door in a hillside → step inside to a carved-rock living room
    (lf, len) => {
      const inT = C.Wd(0, 10) - st(0);
      const open = tw(lf, inT - 40, inT - 25, 0, 1, easeOut);
      if (lf < inT) {
        return <Svg>
          <Cam z={tw(lf, 0, inT, 1.0, 1.6, ease)} y={tw(lf, 0, inT, 1050, 1180)} f={lf}>
            <Outback f={f} id="0" hz={1000} hot />
            <path d="M-200,1500 Q200,900 540,880 Q900,880 1300,1500Z" fill="#e2c8a0" stroke={INK} strokeWidth={8} />
            <path d="M440,1300 L440,1130 Q540,1060 640,1130 L640,1300Z" fill="#3a2010" stroke={INK} strokeWidth={8} />
            <path d={`M440,1300 L440,1130 Q540,1060 640,1130 L640,1300Z`} fill="#7a4a2a" stroke={INK} strokeWidth={6} transform={`translate(440,0) scale(${1 - open},1) translate(-440,0)`} />
            {[[300, 960], [780, 950]].map(([x, y], i) => <g key={i}><rect x={x - 16} y={y - 70} width={32} height={70} fill="#c0c8d0" stroke={INK} strokeWidth={4} /><rect x={x - 22} y={y - 82} width={44} height={14} fill="#8a929a" /></g>)}
            <Toon f={f} x={tw(lf, inT - 30, inT, 760, 560)} y={1320} s={1.5} pose={idle(lf < inT - 40 ? P({ fs: 60, fe: 20 }) : POSE.stand, f)} face={{ smile: 0.6 }} look={RES} facing={-1} />
          </Cam>
          <Grade kind="warm" v={0.5} />
        </Svg>;
      }
      return <Svg>
        <Cam z={tw(lf, inT, len, 1.15, 1.0, easeOut)} y={1050} f={lf}>
          <Rock id="0" />
          <rect x={120} y={1240} width={400} height={180} rx={30} fill="#3a6a8a" stroke={INK} strokeWidth={6} />
          <rect x={700} y={620} width={220} height={160} fill="#f4f2ec" stroke={INK} strokeWidth={6} /><path d="M720,760 L780,690 L830,740 L870,700 L900,760Z" fill="#6aa04a" />
          <Lamp x={540} y={480} />
          <Toon f={f} x={760} y={1560} s={2.2} pose={idle(POSE.proud, f)} face={{ smile: 0.9, eyes: 'happy' }} look={RES} facing={-1} />
        </Cam>
        <Grade kind="warm" v={0.4} />
      </Svg>;
    },
    // 1  1915: the boy leaves the camp with a water bag
    (lf, len) => <Svg>
      <Cam z={1.0} x={tw(lf, 0, len, 420, 660)} y={1050} f={lf}>
        <Outback f={f} id="1" hz={1050} heaps={0} />
        <Tent x={200} y={1150} s={1.0} /><Tent x={420} y={1120} s={0.8} c="#e8dcc0" />
        <Camel x={-40} y={1180} s={0.9} f={f} />
        <Toon f={f} x={300} y={1260} s={1.2} pose={idle(P({ fs: 60, fe: 30 }), f, 3)} look={MIN1} />
        <Toon f={f} x={tw(lf, 0, len, 480, 900)} y={1520} s={2.0} pose={P({ fs: Math.sin(lf / 4) * 30, bs: -Math.sin(lf / 4) * 30, fh: Math.sin(lf / 4) * 28, bh: -Math.sin(lf / 4) * 28 })} face={{ smile: 0.5, look: [2, 0] }} look={BOY}
          front={<ellipse rx={30} ry={40} fill="#a07a4a" stroke={INK} strokeWidth={4} />} />
      </Cam>
      <Grade kind="warm" v={0.6} />
    </Svg>,
    // 2  he kneels: opal flashes in his palm
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.4, 2.0, ease)} y={tw(lf, 0, len, 1250, 1200)} x={560} f={lf}>
        <Outback f={f} id="2" hz={900} heaps={0} dusk />
        <Toon f={f} x={540} y={1500} s={2.2} pose={P({ y: 110, lean: 15, fs: 70, fe: 40, bs: 30, be: 40, head: 10 })} face={{ eyes: 'wide', open: 0.5, browUp: 1, smile: 0.4 }} look={BOY} />
        <Opal x={660} y={1300} s={tw(lf, 4, 14, 0, 0.8, back)} f={f} />
      </Cam>
      <Grade kind="dusk" v={0.4} />
    </Svg>,
    // 3  miners rush in: tents and heaps multiply
    (lf, len) => {
      const t = tw(lf, 0, len, 0, 1);
      return <Svg>
        <Cam z={0.95} y={1000} f={lf}>
          <Outback f={f} id="3" hz={850} heaps={Math.floor(4 + t * 16)} />
          {Array.from({ length: Math.floor(2 + t * 10) }).map((_, i) => <Tent key={i} x={80 + rand(i, 8) * 920} y={900 + rand(i, 9) * 200} s={0.4 + rand(i, 9) * 0.3} />)}
          {Array.from({ length: 8 }).map((_, i) => {
            const x = -200 + ((lf * (10 + i)) + i * 160) % 1500;
            return <Toon key={i} f={f} x={x} y={1350 + (i % 3) * 140} s={1.3 + (i % 3) * 0.2} seed={i} pose={P({ fs: Math.sin(lf / 3 + i) * 40, bs: -Math.sin(lf / 3 + i) * 40, fh: Math.sin(lf / 3 + i) * 30, bh: -Math.sin(lf / 3 + i) * 30, lean: 10 })} face={{ smile: 0.8, eyes: 'happy' }} look={[MIN1, MIN2][i % 2]}
              front={<g transform="rotate(-30)"><line x1={0} y1={0} x2={0} y2={-80} stroke="#6b4a2c" strokeWidth={8} /><path d="M-40,-80 Q0,-100 40,-80" stroke="#9aa0a8" strokeWidth={10} fill="none" /></g>} />;
          })}
          <Smoke x={540} y={1300} f={f} n={8} color="#e8c8a0" o={0.4} spread={400} />
        </Cam>
        <Grade kind="warm" v={0.5} />
      </Svg>;
    },
    // 4  the thermometer bursts; a miner fans himself
    (lf, len) => {
      const b = C.Wd(4, 6) - st(4);
      return <Svg>
        <Cam z={1.0} y={1050} sh={lf > b && lf < b + 6 ? 10 : 0} f={lf}>
          <Outback f={f} id="4" hz={1100} hot heaps={3} />
          <Thermo x={300} y={1300} s={1.4} lvl={Math.min(1, tw(lf, 0, b, 0.4, 1, (t) => t * t))} burst={tw(lf, b, b + 12, 0, 1, easeOut)} />
          <Toon f={f} x={740} y={1620} s={2.3} pose={P({ fs: 130 + Math.sin(lf / 1.5) * 25, fe: 60, bs: -10, head: -8 })} face={{ eyes: 'half', open: 0.5, sweat: true, brow: -0.6 }} look={{ ...MIN1, hat: undefined, hair: 'tuft' }}
            front={<ellipse rx={50} ry={16} fill="#6a5030" stroke={INK} strokeWidth={5} />} />
        </Cam>
        <Grade kind="fire" v={0.25} />
      </Svg>;
    },
    // 5  tin shack = oven: heat blast out the door; egg fries on the roof
    (lf, len) => {
      const op = C.Wd(5, 12) - st(5);
      const blast = tw(lf, op, op + 10, 0, 1, easeOut);
      return <Svg>
        <Cam z={1.1} y={1100} f={lf}>
          <Outback f={f} id="5" hz={1050} hot heaps={2} />
          <Shack x={460} y={1400} s={1.1} open={tw(lf, op - 4, op + 2, 0, 1)} />
          <g transform="translate(320,972)"><ellipse rx={56} ry={20} fill="#fff" stroke={INK} strokeWidth={4} /><circle cx={6} cy={-2} r={18} fill="#f2b632" stroke={INK} strokeWidth={3} />{[0, 1, 2].map((k) => <path key={k} d={`M${-30 + k * 30},-26 q-8,${-20 - Math.sin(f / 3 + k) * 6} 0,-40`} stroke="#fff" strokeWidth={5} fill="none" opacity={0.7} />)}</g>
          {blast > 0 && [0, 1, 2, 3].map((k) => <path key={k} d={`M${560},${1220 + k * 40} q${100 + blast * 200},-20 ${200 + blast * 400},0`} stroke="#ffb060" strokeWidth={14} fill="none" opacity={0.7 * (1 - blast * 0.4)} strokeLinecap="round" />)}
          <Toon f={f} x={tw(lf, op, op + 10, 700, 800, easeOut)} y={1560} s={2.0} rot={blast * 8} pose={P({ fs: 120 * blast, fe: 30, bs: 140 * blast, lean: blast * 15 })} face={{ eyes: blast > 0 ? 'squint' : 'open', open: blast * 0.8, sweat: true }} look={{ ...MIN2, hat: blast > 0.3 ? undefined : 'helmet', hair: 'slick' }} facing={-1} />
        </Cam>
        <Grade kind="fire" v={0.3} />
      </Svg>;
    },
    // 6  down the mine shaft ladder: hot top → cool blue bottom, relief (line 6 + line 7 start)
    (lf, len) => {
      const down = tw(lf, 0, C.Wd(6, 9) - st(6), 0, 1, ease);
      const my = 300 + down * 1700;
      return <Svg bg="#1a2a3a">
        <Cam z={1.0} y={tw(lf, 0, C.Wd(6, 9) - st(6), 600, 1900, ease)} f={lf}>
          <defs><linearGradient id="shaft6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8a060" /><stop offset="0.45" stopColor="#a8784a" /><stop offset="1" stopColor="#3a5a7a" /></linearGradient></defs>
          <rect x={-300} y={-300} width={1700} height={3000} fill="url(#shaft6)" />
          <rect x={300} y={-300} width={480} height={2600} fill="#2a1a10" opacity={0.35} />
          <line x1={420} y1={-300} x2={420} y2={2400} stroke="#8a6a3a" strokeWidth={14} /><line x1={660} y1={-300} x2={660} y2={2400} stroke="#8a6a3a" strokeWidth={14} />
          {Array.from({ length: 30 }).map((_, i) => <line key={i} x1={420} y1={-200 + i * 90} x2={660} y2={-200 + i * 90} stroke="#8a6a3a" strokeWidth={10} />)}
          <Glow x={540} y={2200} r={700} o={0.5} color="#7ac0ff" />
          {lf < C.Wd(6, 9) - st(6)
            ? <Toon f={f} x={540} y={my} s={1.8} pose={P({ fs: 160 + Math.sin(lf / 3) * 15, fe: 10, bs: 160 - Math.sin(lf / 3) * 15, be: 10 })} face={{ sweat: down < 0.6, brow: -0.4 + down }} look={MIN1} />
            : <Toon f={f} x={540} y={2120} s={2.0} pose={idle(P({ y: 70, fs: -20, bs: 20 }), f)} face={{ eyes: 'closed', smile: 1 }} look={MIN1} />}
        </Cam>
        <Grade kind="cold" v={0.3 * down} />
      </Svg>;
    },
    // 7  made the hole the home: picture, rug, proud pat
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.15)} y={1060} f={lf}>
        <Rock id="7" />
        <g transform={`translate(320,${tw(lf, 0, 10, 520, 700, back)})`}><rect x={-110} y={-80} width={220} height={160} fill="#f4f2ec" stroke="#8a5a2a" strokeWidth={14} /><path d="M-90,60 L-30,-10 L20,40 L50,10 L90,60Z" fill="#6aa04a" /><circle cx={50} cy={-40} r={18} fill={MUSTARD} /></g>
        <ellipse cx={540} cy={1480} rx={360 * tw(lf, C.Wd(7, 9) - st(7), C.Wd(7, 9) - st(7) + 8, 0, 1, back)} ry={70} fill="#c0503a" stroke={INK} strokeWidth={6} />
        <Lamp x={760} y={460} />
        <Toon f={f} x={640} y={1500} s={2.3} pose={idle(P({ fs: 90 + Math.sin(lf / 3) * 10, fe: 20 }), f)} face={{ smile: 0.9, eyes: 'happy' }} look={MIN1} facing={-1} />
      </Cam>
      <Grade kind="warm" v={0.4} />
    </Svg>,
    // 8  cross-section: blazing surface vs cool dugout; steady thermometer
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.08)} y={1000} f={lf}>
        <Sky id="x8" top="#ff8a4a" bot="#ffd27a" hz={560} sun={[880, 230, 110]} sunColor="#fff2c8" />
        <Glow x={880} y={230} r={420} o={0.6} color="#ff6a2a" />
        {[0, 1, 2].map((k) => <path key={k} d={`M${100 + k * 300},${480 + Math.sin(f / 6 + k) * 8} q30,-30 60,0 t60,0`} stroke="#fff" strokeWidth={6} fill="none" opacity={0.6} />)}
        <path d="M-300,560 Q540,420 1400,560 L1400,2300 L-300,2300Z" fill="#c47a3a" stroke={INK} strokeWidth={8} />
        {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M-300,${640 + i * 120} Q540,${600 + i * 120} 1400,${640 + i * 120}`} stroke={['#b46a2a', '#d48a4a'][i % 2]} strokeWidth={24} fill="none" />)}
        <path d="M140,860 L940,860 Q960,860 960,900 L960,1260 L120,1260 L120,900 Q120,860 140,860Z" fill="#a8c8e8" stroke={INK} strokeWidth={8} />
        <Glow x={540} y={1060} r={420} o={0.4} color="#d8f0ff" />
        <rect x={500} y={540} width={60} height={320} fill="#2a1a10" opacity={0.7} />
        <rect x={180} y={1130} width={380} height={110} rx={24} fill="#3a6a8a" stroke={INK} strokeWidth={6} />
        <Toon f={f} x={290} y={1230} s={1.4} pose={idle(P({ y: 60, fs: 40, bs: -30 }), f)} face={{ smile: 0.9, eyes: 'happy' }} look={MUM} />
        <Toon f={f} x={450} y={1240} s={1.1} pose={idle(P({ y: 50, fs: 120, fe: 30 }), f, 2)} face={{ smile: 1 }} look={KID} />
        <Thermo x={820} y={1180} s={0.6} lvl={0.55 + Math.sin(lf / 10) * 0.01} col="#3a8ad0" />
        <Thermo x={1000} y={520} s={0.45} lvl={0.95} />
      </Cam>
      <Grade kind="day" v={0.2} />
    </Svg>,
    // 9  underground homes
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.2, 1.0)} x={tw(lf, 0, len, 600, 480)} y={1000} f={lf}>
        <Rock id="9" />
        <rect x={160} y={1180} width={340} height={260} fill="#8a5a3a" stroke={INK} strokeWidth={6} /><rect x={180} y={1100} width={300} height={90} fill="#c0503a" stroke={INK} strokeWidth={6} />
        <rect x={640} y={700} width={260} height={360} fill="#f4f2ec" stroke={INK} strokeWidth={6} />{[0, 1, 2, 3].map((k) => <rect key={k} x={660} y={720 + k * 85} width={220} height={60} fill={['#c0503a', '#3a6a8a', '#f2b632', '#6aa04a'][k]} />)}
        <Lamp x={420} y={500} />
      </Cam>
      <Grade kind="warm" v={0.4} />
    </Svg>,
    // 10 the carved church
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.12)} y={1000} f={lf}>
        <Rock id="10" />
        <path d="M340,1450 L340,700 Q540,420 740,700 L740,1450Z" fill="#c88a5a" stroke={INK} strokeWidth={8} />
        <line x1={540} y1={640} x2={540} y2={900} stroke="#f2d8a0" strokeWidth={22} /><line x1={460} y1={720} x2={620} y2={720} stroke="#f2d8a0" strokeWidth={22} />
        <Glow x={540} y={760} r={300} o={0.6} color="#fff0c0" />
        {[0, 1, 2, 3].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={c ? 600 + r * 30 : 160 - r * 30} y={1500 + r * 110} width={340} height={46} fill="#8a5a3a" stroke={INK} strokeWidth={5} />))}
      </Cam>
      <Grade kind="warm" v={0.5} />
    </Svg>,
    // 11 the rock hotel corridor + bell
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.2)} y={1000} f={lf}>
        <Rock id="11" />
        <path d="M-100,300 L380,800 L700,800 L1180,300 L1180,1800 L700,1300 L380,1300 L-100,1800Z" fill="#b87a4a" opacity={0.6} />
        <rect x={380} y={800} width={320} height={500} fill="#5a3a20" stroke={INK} strokeWidth={6} />
        {[0, 1].map((k) => <g key={k}><rect x={60 + k * 140} y={560 + k * 110} width={110 - k * 20} height={420 - k * 100} fill="#7a4a2a" stroke={INK} strokeWidth={6} transform={`skewY(${20 - k * 4})`} /></g>)}
        {[0, 1, 2].map((k) => <Lamp key={k} x={540} y={420 + k * 160} />)}
        <g transform="translate(760,1520)"><rect x={-180} y={-20} width={360} height={200} fill="#8a5a3a" stroke={INK} strokeWidth={6} /><path d="M-40,-20 Q0,-90 40,-20Z" fill={MUSTARD} stroke={INK} strokeWidth={5} /><circle cy={-60} r={8} fill={INK} /></g>
        <text x={540} y={760} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={60} fill="#f4e4c0" stroke={INK} strokeWidth={4} paintOrder="stroke">HOTEL</text>
      </Cam>
      <Grade kind="warm" v={0.5} />
    </Svg>,
    // 12 sunset: the resident pops out of a vent shaft and winks
    (lf, len) => {
      const up = tw(lf, C.Wd(10, 9) - st(12), C.Wd(10, 9) - st(12) + 8, 0, 1, back);
      const wink = lf > C.Wd(11, 2) - st(12);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.0, 1.25)} y={1200} f={lf}>
          <Outback f={f} id="12" hz={1050} dusk heaps={8} />
          {[[180, 1180], [880, 1150], [400, 1100]].map(([x, y], i) => <g key={i}><rect x={x - 16} y={y - 70} width={32} height={70} fill="#c0c8d0" stroke={INK} strokeWidth={4} /><rect x={x - 22} y={y - 82} width={44} height={14} fill="#8a929a" /></g>)}
          <g>
            <Toon f={f} x={560} y={2300 - up * 500} s={2.3} pose={idle(P({ fs: 30, bs: -30 }), f)} face={{ smile: 0.9, eyes: wink ? 'happy' : 'open' }} look={RES} />
            <rect x={-300} y={1640} width={1700} height={700} fill="#b4582a" />
            <ellipse cx={560} cy={1640} rx={190} ry={44} fill="#2a1408" stroke={INK} strokeWidth={8} />
            <path d="M370,1640 Q560,1720 750,1640 L750,1700 L370,1700Z" fill="#b4582a" />
          </g>
        </Cam>
        <Grade kind="dusk" v={0.5} />
      </Svg>;
    },
  ];
};

export const V08: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v08" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 11)} f1={s(1)} text={'THEY LIVE **UNDERGROUND**'} />
      <TopText f={f} f0={C.Wd(1, 1)} f1={s(2)} text={'**1915** · WILLIE HUTCHISON, **14**'} />
      <Chip f={f} f0={s(1)} f1={s(4)} text="Illustration" />
      <TopText f={f} f0={C.Wd(2, 2)} f1={s(3)} text={'**OPAL**'} size={110} />
      <TopText f={f} f0={C.Wd(4, 6)} f1={s(5)} text={'THE **HEAT**'} />
      <TopText f={f} f0={C.Wd(5, 5)} f1={s(6)} text={'**45°C+** · 113°F+'} />
      <TopText f={f} f0={C.Wd(6, 11)} f1={s(7)} text={'IT WAS **COOL** DOWN HERE'} />
      <TopText f={f} f0={s(7) + 4} f1={s(8)} text={'THE HOLE **= HOME**'} />
      <TopText f={f} f0={C.Wd(8, 7)} f1={C.Wd(8, 13)} text={'≈ **75°F** (24°C) ALL YEAR'} />
      <TopText f={f} f0={C.Wd(8, 13)} f1={s(9)} text={'NO **A/C**'} />
      <TopText f={f} f0={s(9)} f1={s(10)} text={'**HOMES**'} />
      <TopText f={f} f0={s(10)} f1={s(11)} text={'**CHURCHES**'} />
      <TopText f={f} f0={s(11)} f1={s(12)} text={'**HOTELS**'} />
      <TopText f={f} f0={C.Wd(10, 6)} text={'"WHITE MAN IN A **HOLE**"'} />
    </Short>
  );
};
