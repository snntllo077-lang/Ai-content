import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v04.json';
import SPEC from '../../script/odd/v04.json';
import { POSE, idle, poseKeys, walker } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  W, H, INK, MUSTARD, tw, ease, easeOut, easeIn, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow, pop,
  Sky, Ground, Haze, Ridge, Motes, Smoke, Toon, TopText, Chip, Short, TLData, Spec, Flash,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V04_FRAMES = C.FR;

const CARL: Look = { hair: 'slick', glasses: true, suit: true, suitColor: '#5a5e66', tie: '#8a2a2a' };
const KORN: Look = { hair: 'slick', hairColor: '#6a5a4a', moustache: '#4a3a2a', body: '#7a5a3a' };
const EXEC: Look = { hair: 'slick', suit: true, tie: '#2d2f36' };

// ------------------------------------------------------------------ props
const Desk: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-260} y={-20} width={520} height={34} fill="#6a4a2c" stroke={INK} strokeWidth={6} />
    <rect x={-240} y={14} width={150} height={190} fill="#5a3e24" stroke={INK} strokeWidth={6} />
    <rect x={200} y={14} width={30} height={190} fill="#5a3e24" stroke={INK} strokeWidth={5} />
  </g>
);
const PaperStack: React.FC<{ x: number; y: number; n: number; s?: number; seed?: number }> = ({ x, y, n, s = 1, seed = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {Array.from({ length: n }).map((_, i) => <rect key={i} x={-60 + noise(i, seed) * 10} y={-i * 11 - 11} width={120} height={11} fill={i % 2 ? '#f4f2ec' : '#e6e2d6'} stroke={INK} strokeWidth={2.5} />)}
  </g>
);
const Blinds: React.FC<{ o?: number }> = ({ o = 0.18 }) => (
  <g opacity={o} style={{ mixBlendMode: 'screen' as any }}>{Array.from({ length: 14 }).map((_, i) => <polygon key={i} points={`-200,${200 + i * 90} 1400,${700 + i * 90} 1400,${740 + i * 90} -200,${240 + i * 90}`} fill="#fff3c8" />)}</g>
);
const Skyline: React.FC<{ y: number; night?: boolean }> = ({ y, night }) => (
  <g>{[[-60, 380, 120], [80, 520, 140], [240, 300, 100], [360, 640, 150], [540, 420, 120], [680, 560, 110], [820, 340, 140], [980, 480, 130]].map(([x, h, w], i) => (
    <g key={i}><rect x={x} y={y - h} width={w} height={h} fill={night ? '#2a3046' : '#8a9aac'} stroke={INK} strokeWidth={4} />
      {i === 3 && <polygon points={`${x + w / 2 - 20},${y - h} ${x + w / 2},${y - h - 140} ${x + w / 2 + 20},${y - h}`} fill={night ? '#2a3046' : '#8a9aac'} stroke={INK} strokeWidth={4} />}
      {Array.from({ length: Math.floor(h / 60) }).map((_, k) => <rect key={k} x={x + 20} y={y - h + 20 + k * 60} width={w - 40} height={14} fill={night ? '#ffd98a' : '#c9d6e2'} opacity={night ? (rand(i * 9 + k, 2) > 0.4 ? 0.8 : 0.1) : 0.7} />)}
    </g>))}</g>
);
const Stamp: React.FC<{ t: number }> = ({ t }) => (
  <g transform={`scale(${tw(t, 0, 5, 2.2, 1, easeIn)}) rotate(-12)`} opacity={tw(t, 0, 3, 0, 1)}>
    <rect x={-120} y={-60} width={240} height={120} rx={14} fill="none" stroke="#d0302a" strokeWidth={14} />
    <text y={36} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={100} fill="#d0302a">NO</text>
  </g>
);
const Copier: React.FC<{ x: number; y: number; s?: number; f: number; flash?: number }> = ({ x, y, s = 1, f, flash = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-300} y={-360} width={600} height={360} rx={14} fill="#e6dcc2" stroke={INK} strokeWidth={7} />
    <rect x={-320} y={-400} width={640} height={50} rx={10} fill="#d4c8a8" stroke={INK} strokeWidth={7} />
    <rect x={-260} y={-300} width={300} height={40} rx={6} fill="#c8bc9c" stroke={INK} strokeWidth={5} />
    {[0, 1, 2].map((i) => <circle key={i} cx={120 + i * 50} cy={-280} r={14} fill={i === 0 ? '#3aa04a' : '#b8ac8c'} stroke={INK} strokeWidth={4} />)}
    <rect x={-280} y={-200} width={560} height={160} rx={8} fill="#d8ccb0" stroke={INK} strokeWidth={5} />
    <text x={0} y={-100} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={40} fill="#6a5e44" letterSpacing={6}>914</text>
    {flash > 0 && <Glow x={0} y={-380} r={500} o={flash} color="#bfe0ff" />}
    {flash > 0 && <rect x={-300} y={-404} width={600} height={10} fill="#e8f6ff" opacity={flash} />}
  </g>
);
const Door: React.FC<{ x: number; y: number; open?: number; s?: number; warm?: boolean }> = ({ x, y, open = 0, s = 1, warm }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-130} y={-440} width={260} height={440} fill={warm ? '#ffe2a8' : '#1a1a1e'} stroke={INK} strokeWidth={8} />
    {warm && open > 0 && <Glow x={0} y={-220} r={500} o={open * 0.8} color="#ffcf7a" />}
    <g transform={`translate(-130,0) scale(${1 - open * 0.85},1)`}>
      <rect x={0} y={-440} width={260} height={440} fill="#6a3a24" stroke={INK} strokeWidth={8} />
      <rect x={30} y={-400} width={200} height={160} fill="#7a4a30" stroke={INK} strokeWidth={4} /><rect x={30} y={-210} width={200} height={170} fill="#7a4a30" stroke={INK} strokeWidth={4} />
      <circle cx={222} cy={-220} r={12} fill="#d9a72b" stroke={INK} strokeWidth={4} />
    </g>
  </g>
);
const Office: React.FC<{ f: number; dim?: number }> = ({ f, dim = 0 }) => (
  <g>
    <rect x={-300} y={-300} width={1700} height={2600} fill="#c9b494" />
    <rect x={560} y={260} width={500} height={720} fill="#aac4dc" stroke={INK} strokeWidth={10} />
    <g transform="translate(0,0)"><clipPath id="win"><rect x={560} y={260} width={500} height={720} /></clipPath><g clipPath="url(#win)"><Skyline y={980} /></g></g>
    {Array.from({ length: 10 }).map((_, i) => <line key={i} x1={560} y1={290 + i * 70} x2={1060} y2={290 + i * 70} stroke="#e8dcc0" strokeWidth={14} />)}
    <rect x={-300} y={1320} width={1700} height={1200} fill="#7a5a3e" />
    <Blinds o={0.14 * (1 - dim)} />
    {dim > 0 && <rect x={-300} y={-300} width={1700} height={2600} fill="#0a0a14" opacity={dim * 0.75} />}
  </g>
);

// ------------------------------------------------------------------ shots
const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => [
  // 0  20+ companies said NO: row of desks stamping toward camera
  (lf, len) => {
    const hits = [12, 27, 42, 57, C.Wd(0, 10) - 4, C.Wd(1, 1) - 3];
    return <Svg bg="#0c0d12">
      <Cam z={tw(lf, 0, len, 1.0, 1.15)} y={980} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#14161e" />
        <polygon points="540,820 -400,2000 1480,2000" fill="#22252f" />
        {Array.from({ length: 6 }).map((_, k) => {
          const i = 5 - k; const sc = 0.35 + i * 0.16, y = 860 + i * 150, x = i % 2 ? 330 : 750;
          const hit = hits[5 - i] ?? 999; const t = lf - hit;
          return <g key={i}>
            <Desk x={x} y={y} s={sc} />
            <Toon f={f} x={x + (i % 2 ? -60 : 60) * sc} y={y + 10 * sc} s={2.4 * sc} seed={i} pose={t >= 0 && t < 6 ? P({ fs: 60, fe: 40, lean: 10 }) : P({ fs: 110, fe: 80 })} face={{ brow: 0.8, smile: -0.4 }} look={EXEC} facing={i % 2 ? 1 : -1} />
            {t >= 0 && <g transform={`translate(${x},${y - 260 * sc}) scale(${sc * 1.4})`}><Stamp t={t} /></g>}
            <Glow x={x} y={y - 300 * sc} r={300 * sc} o={0.25} color="#ffe6a0" />
          </g>;
        })}
        <Toon f={f} x={540} y={1900} s={3.2} pose={idle(P({ fs: 110, fe: 60 }), f)} face={{ smile: -0.1, brow: -0.5 }} look={CARL}
          front={<g><rect x={-40} y={-30} width={80} height={56} rx={4} fill="#cfe6f2" stroke={INK} strokeWidth={4} opacity={0.9} /><Glow x={0} y={0} r={80} o={0.4} color="#bfe0ff" /></g>} />
      </Cam>
      <Grade kind="night" v={0.5} />
    </Svg>;
  },
  // 1  New York 1930s: buried under paper towers
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.15, 1.3)} x={500} y={1100} f={lf}>
      <Office f={f} />
      <Desk x={420} y={1420} s={1.3} />
      {[[140, 22], [270, 34], [600, 28], [720, 40]].map(([x, n], i) => <PaperStack key={i} x={x} y={1394} n={n} s={1} seed={i} />)}
      <Toon f={f} x={430} y={1600} s={2.7} pose={P({ sit: 54, bh: 84, bk: 88, fh: 90, fk: 92, fs: 150, fe: 150, head: -4 })} face={{ eyes: 'half', smile: -0.2 }} look={CARL} />
    </Cam>
    <Grade kind="warm" v={0.6} />
  </Svg>,
  // 2  copied by hand: pen scratch (and "slow")
  (lf, len) => {
    const n = Math.floor(lf / 3);
    return <Svg>
      <Cam z={1.0} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#6a4a2c" />
        <rect x={150} y={400} width={780} height={1000} fill="#f4f2ec" stroke={INK} strokeWidth={8} transform="rotate(-4,540,900)" />
        {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M220,${500 + i * 62} ${Array.from({ length: 18 }).map((__, k) => `q12,${(rand(i * 20 + k, 2) - 0.5) * 30} 34,0`).join(' ')}`} stroke="#2a3a6a" strokeWidth={5} fill="none" strokeDasharray={`${Math.max(0, Math.min(620, (n - i * 3) * 60))} 900`} transform="rotate(-4,540,900)" />)}
        <g transform={`translate(${220 + ((lf * 26) % 600)},${500 + Math.floor(lf / 8) * 62 % 860}) rotate(30)`}>
          <rect x={-10} y={-180} width={20} height={180} fill="#2a2a2a" stroke={INK} strokeWidth={4} /><polygon points="-10,0 10,0 0,30" fill="#d9a72b" stroke={INK} strokeWidth={4} />
        </g>
      </Cam>
      <Grade kind="warm" v={0.5} />
    </Svg>;
  },
  // 3  expensive
  (lf, len) => <Svg>
    <Cam z={1.0} f={lf}>
      <rect x={-300} y={-300} width={1700} height={2600} fill="#6a4a2c" />
      {Array.from({ length: 12 }).map((_, i) => {
        const t = tw(lf, i * 1.5, i * 1.5 + 8, 0, 1, easeIn);
        return <g key={i} transform={`translate(${300 + (i % 4) * 160},${-200 + t * (900 + Math.floor(i / 4) * 40)})`}><ellipse rx={60} ry={60} fill="#e0b84a" stroke={INK} strokeWidth={6} /><text y={22} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={60} fill="#8a6a1a">$</text></g>;
      })}
    </Cam>
    <Grade kind="warm" v={0.5} />
  </Svg>,
  // 4  mistakes everywhere: ink blot, he rubs his eyes
  (lf, len) => <Svg>
    <Cam z={1.1} y={1000} f={lf}>
      <Office f={f} />
      <rect x={120} y={1180} width={520} height={300} fill="#f4f2ec" stroke={INK} strokeWidth={6} />
      <path d={`M380,1330 m-${tw(lf, 0, 10, 10, 120)},0 a${tw(lf, 0, 10, 10, 120)},${tw(lf, 0, 10, 8, 90)} 0 1 0 ${tw(lf, 0, 10, 20, 240)},0 a${tw(lf, 0, 10, 10, 120)},${tw(lf, 0, 10, 8, 90)} 0 1 0 -${tw(lf, 0, 10, 20, 240)},0`} fill="#1a2a5a" />
      {[[-140, -40], [150, 30], [60, -110]].map(([dx, dy], i) => <circle key={i} cx={380 + dx * tw(lf, 2, 10, 0, 1)} cy={1330 + dy * tw(lf, 2, 10, 0, 1)} r={18} fill="#1a2a5a" />)}
      <Toon f={f} x={800} y={1620} s={2.8} pose={idle(P({ fs: 150, fe: 140, bs: 150, be: 140, head: 10 }), f)} face={{ eyes: 'closed', smile: -0.5, brow: -0.6 }} look={CARL} facing={-1} />
    </Cam>
    <Grade kind="warm" v={0.6} />
  </Svg>,
  // 5  light + static: bulb on, sparks between fingers
  (lf, len) => {
    const on = lf > 6;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.4, 1.6)} x={540} y={940} f={lf}>
        <Office f={f} dim={tw(lf, 0, 6, 0, 1)} />
        <Glow x={540} y={560} r={500} o={on ? 0.6 : 0} color="#ffe6a0" />
        <Toon f={f} x={540} y={1300} s={2.6} pose={idle(P({ fs: 80, fe: 80, bs: 70, be: 80 }), f)} face={{ eyes: on ? 'wide' : 'open', browUp: on ? 1 : 0, smile: on ? 0.5 : 0 }} look={CARL} />
        <g transform="translate(540,560)" opacity={on ? 1 : 0.3}>
          <circle r={50} fill={on ? '#fff3a0' : '#ccc'} stroke={INK} strokeWidth={6} /><rect x={-22} y={44} width={44} height={30} fill="#999" stroke={INK} strokeWidth={5} />
          {on && Array.from({ length: 8 }).map((_, i) => <line key={i} x1={Math.cos(i * 0.785) * 70} y1={Math.sin(i * 0.785) * 70} x2={Math.cos(i * 0.785) * 100} y2={Math.sin(i * 0.785) * 100} stroke="#ffd34a" strokeWidth={8} strokeLinecap="round" />)}
        </g>
        {lf > 14 && Array.from({ length: 3 }).map((_, i) => (f + i * 5) % 9 < 4 && <polyline key={i} points={`${470 + i * 10},1060 ${490 + i * 12},${1040 + i * 6} ${500 + i * 10},1070 ${520 + i * 12},1050 ${610 - i * 10},1062`} stroke="#9fd4ff" strokeWidth={5} fill="none" />)}
      </Cam>
      <Grade kind="interior" />
    </Svg>;
  },
  // 6  rents a tiny room in Astoria: climbs narrow stairs
  (lf, len) => {
    const p = tw(lf, 0, len, 0, 1);
    return <Svg>
      <Cam z={1.0} y={tw(lf, 0, len, 1150, 950)} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#8a6a5a" />
        <rect x={700} y={300} width={300} height={400} fill="#1e2a46" stroke={INK} strokeWidth={8} />
        <clipPath id="w6"><rect x={700} y={300} width={300} height={400} /></clipPath><g clipPath="url(#w6)" transform="translate(500,-280) scale(0.9)"><Skyline y={1100} night /></g>
        {Array.from({ length: 10 }).map((_, i) => <rect key={i} x={100 + i * 60} y={1700 - i * 70} width={200} height={70} fill="#6a4a34" stroke={INK} strokeWidth={5} />)}
        <Toon f={f} x={180 + p * 520} y={1700 - p * 600} s={2.3} pose={walker(lf, 0, len, 0, 300, 2.3, { style: 'walk' }).pose} face={{ smile: 0.3 }} look={CARL}
          front={<g><rect x={-40} y={-50} width={80} height={60} fill="#c9a06a" stroke={INK} strokeWidth={4} /><circle cx={-15} cy={-55} r={10} fill="#bfe0ee" stroke={INK} strokeWidth={3} /><circle cx={12} cy={-58} r={12} fill="#bfe0ee" stroke={INK} strokeWidth={3} /></g>} />
        <Glow x={850} y={480} r={260} o={0.3} color="#ffd98a" />
      </Cam>
      <Grade kind="night" v={0.4} />
    </Svg>;
  },
  // 7  Oct 22 1938: Kornei rubs the plate (static hair gag)
  (lf, len) => <Svg>
    <Cam z={1.25} y={1080} f={lf}>
      <rect x={-300} y={-300} width={1700} height={2600} fill="#5a4636" />
      <rect x={-300} y={1300} width={1700} height={80} fill="#8a6a44" stroke={INK} strokeWidth={6} />
      {[[150, '#bfe0ee'], [230, '#d8f0c8'], [880, '#f0d8b8']].map(([x, c], i) => <g key={i}><rect x={(x as number) - 30} y={1180} width={60} height={120} rx={10} fill={c as string} stroke={INK} strokeWidth={5} opacity={0.9} /></g>)}
      <Glow x={540} y={800} r={600} o={0.5} color="#ffcf8a" />
      <rect x={380} y={1240} width={320} height={60} fill="#e8d24a" stroke={INK} strokeWidth={6} />
      <Toon f={f} x={330} y={1640} s={2.8} pose={idle(P({ fs: 80 + Math.sin(lf / 2) * 15, fe: 40 }), f)} face={{ smile: 0.4, eyes: 'happy' }} look={KORN} front={<rect x={-25} y={-15} width={50} height={30} fill="#f4f2ec" stroke={INK} strokeWidth={4} />} />
      <Toon f={f} x={790} y={1640} s={2.8} pose={idle(POSE.hold, f, 2)} face={{ look: [-3, 2], smile: 0.2 }} look={CARL} facing={-1} />
      {(f % 8) < 4 && <polyline points="420,1220 450,1190 470,1225 500,1195" stroke="#9fd4ff" strokeWidth={5} fill="none" />}
    </Cam>
    <Grade kind="interior" />
  </Svg>,
  // 8  slide placed + lamp flash
  (lf, len) => {
    const fl = 6;
    return <Svg bg="#1a120c">
      <Cam z={1.0} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#2a2018" />
        <rect x={200} y={1100} width={680} height={120} fill="#e8d24a" stroke={INK} strokeWidth={6} />
        <g transform={`translate(540,${tw(lf, 0, 10, 700, 1060, easeOut)})`}>
          <rect x={-200} y={-30} width={400} height={60} rx={6} fill="#cfe6f2" stroke={INK} strokeWidth={5} opacity={0.9} />
          <text y={14} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill="#1a2a3a">10-22-38 ASTORIA</text>
        </g>
        <g transform="translate(540,420)"><path d="M-120,0 L120,0 L60,-120 L-60,-120Z" fill="#3a3e46" stroke={INK} strokeWidth={6} /><circle cy={10} r={36} fill="#fff6c8" stroke={INK} strokeWidth={5} /></g>
        <Glow x={540} y={700} r={700} o={lf >= fl ? tw(lf, fl, fl + 10, 1, 0.3) : 0.1} color="#fff2c0" />
      </Cam>
      <Flash f={lf} at={fl} len={6} />
      <Grade kind="interior" />
    </Svg>;
  },
  // 9  dust with powder (held breath)
  (lf, len) => <Svg bg="#1a120c">
    <Cam z={1.1} f={lf}>
      <rect x={-300} y={-300} width={1700} height={2600} fill="#2a2018" />
      <rect x={200} y={1100} width={680} height={120} fill="#e8d24a" stroke={INK} strokeWidth={6} />
      <Motes f={f} n={80} color="#3a3a3a" rise={-4} drift={0} r={[3, 7]} o={0.9} area={[220, 700, 640, 400]} />
      <g transform={`translate(540,${620 + Math.sin(lf / 3) * 20}) rotate(${Math.sin(lf / 3) * 15})`}><ellipse rx={110} ry={46} fill="#7a5a3a" stroke={INK} strokeWidth={6} /><rect x={-20} y={-120} width={40} height={90} fill="#5a3e24" stroke={INK} strokeWidth={5} /></g>
      <Glow x={540} y={900} r={500} o={0.4} color="#ffcf8a" />
    </Cam>
    <Grade kind="interior" />
  </Svg>,
  // 10 and there it is: first copy, faces lit
  (lf, len) => {
    const rev = tw(lf, 0, 14, 0, 1);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.5, 1.2)} y={1080} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#3a2c22" />
        <rect x={-300} y={1300} width={1700} height={80} fill="#8a6a44" stroke={INK} strokeWidth={6} />
        <rect x={290} y={1160} width={500} height={150} fill="#f4f0e0" stroke={INK} strokeWidth={5} />
        <text x={540} y={1255} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={46} fill="#2a2a2a" opacity={rev} style={{ filter: 'blur(1px)' }}>10-22-38 ASTORIA</text>
        <rect x={290 + rev * 500} y={1150} width={500 * (1 - rev)} height={170} fill="#efe2b8" stroke={INK} strokeWidth={4} opacity={0.9} />
        <Glow x={540} y={1150} r={500} o={0.6} color="#ffe2a0" />
        <Toon f={f} x={280} y={1640} s={2.6} pose={idle(P({ lean: 14, head: 10, fs: 40, fe: 30 }), f)} face={{ smile: rev, eyes: rev > 0.8 ? 'happy' : 'wide' }} look={KORN} />
        <Toon f={f} x={800} y={1640} s={2.6} pose={idle(P({ lean: 14, head: 10, fs: 40, fe: 30 }), f, 2)} face={{ smile: rev, eyes: rev > 0.8 ? 'happy' : 'wide' }} look={CARL} facing={-1} />
      </Cam>
      <Grade kind="interior" />
    </Svg>;
  },
  // 11 four doors slam; he gets smaller
  (lf, len) => {
    const hits = [4, 6, 7, 8].map((w) => C.Wd(10, w) - C.at([10, 0]));
    const k = hits.filter((h) => lf >= h).length;
    const names = ['IBM', 'GE', 'KODAK', 'RCA'];
    return <Svg>
      <Cam z={1.0} y={1000} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#3a3e4a" />
        <rect x={-300} y={1250} width={1700} height={1000} fill="#5a3e34" />
        {names.map((n, i) => (
          <g key={n}>
            <Door x={150 + i * 260} y={1250} s={0.85} open={lf >= hits[i] - 10 && lf < hits[i] ? 0.6 : 0} />
            <text x={150 + i * 260} y={790} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={46} fill="#fff" stroke="#000" strokeWidth={8} paintOrder="stroke">{n}</text>
            {lf >= hits[i] && <text x={150 + i * 260} y={1080} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={140} fill="#d0302a" stroke="#000" strokeWidth={10} paintOrder="stroke" transform={`scale(1)`} opacity={pop(lf, hits[i], 6)}>✗</text>}
          </g>
        ))}
        <Toon f={f} x={150 + Math.min(3, k) * 260} y={1500} s={2.6 - k * 0.3} pose={idle(k >= 4 ? POSE.slump : POSE.stand, f)} face={{ smile: -0.2 * k, eyes: k >= 3 ? 'half' : 'open' }} look={CARL} />
      </Cam>
      <Grade kind="cold" v={0.5} />
    </Svg>;
  },
  // 12 1944, Battelle: a door opens, warm light, researcher waves him in
  (lf, len) => <Svg>
    <Cam z={tw(lf, 0, len, 1.0, 1.4, easeIn)} y={tw(lf, 0, len, 1000, 900)} f={lf}>
      <rect x={-300} y={-300} width={1700} height={2600} fill="#3a3e4a" />
      <rect x={-300} y={1250} width={1700} height={1000} fill="#5a3e34" />
      <Door x={540} y={1250} s={1.3} open={tw(lf, 4, 20, 0, 1, easeOut)} warm />
      <Toon f={f} x={540} y={1240} s={2.2} pose={idle(POSE.wave, f)} face={{ smile: 0.7, eyes: 'happy' }} look={{ hair: 'tuft', coat: '#f4f6f8', body: '#9fb4c8' }} opacity={tw(lf, 10, 18, 0, 1)} />
      <Toon f={f} x={300} y={1600} s={2.6} pose={idle(POSE.stand, f)} face={{ smile: 0.4, browUp: 0.6 }} look={CARL} />
    </Cam>
    <Grade kind="warm" v={0.6} />
  </Svg>,
  // 13 Haloid buys in -> 1959 Xerox 914: hero shot, perfect copy slides out
  (lf, len) => {
    const press = C.Wd(14, 5) - C.at([13, 0]);
    const out = tw(lf, press + 4, press + 16, 0, 1, easeOut);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.15, 1.0)} y={1100} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#d6c6a0" />
        <rect x={-300} y={1320} width={1700} height={1000} fill="#4a7a7a" />
        <rect x={60} y={300} width={300} height={200} fill="#e8a040" stroke={INK} strokeWidth={6} /><rect x={720} y={300} width={300} height={200} fill="#4a8aa0" stroke={INK} strokeWidth={6} />
        <Copier x={540} y={1330} s={1.0} f={f} flash={lf >= press ? tw(lf, press, press + 14, 1, 0) : 0} />
        <rect x={720 + out * 180} y={1160} width={200} height={130} fill="#fff" stroke={INK} strokeWidth={4} opacity={out > 0 ? 1 : 0} />
        <Toon f={f} x={170} y={1620} s={2.5} pose={lf < press ? idle(POSE.stand, f) : idle(P({ fs: 90, fe: 10, lean: 8 }), f)} face={{ smile: 0.4 }} look={{ hair: 'bun', dress: '#3a6a8a' }} />
        {[[880, 0], [1000, 1]].map(([x, k]) => <Toon key={k} f={f} x={x} y={1640} s={2.2} seed={k} facing={-1} pose={idle(out > 0.5 ? POSE.cheer : POSE.stand, f, k)} face={out > 0.5 ? { eyes: 'wide', open: 0.6, browUp: 1 } : { smile: 0 }} look={k ? EXEC : { hair: 'ponytail', dress: '#8a4a5a' }} />)}
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 14 Haloid renamed itself Xerox: letters swap on the sign
  (lf, len) => {
    const sw = tw(lf, 6, len - 8, 0, 1);
    const a = 'HALOID', b = 'XEROX';
    return <Svg>
      <Cam z={1.0} y={tw(lf, 0, len, 1100, 950)} f={lf}>
        <Sky id="hx" top="#7aa8d8" bot="#e9eef2" hz={1400} sun={[880, 300, 60]} />
        <rect x={140} y={760} width={800} height={1400} fill="#c9c2b4" stroke={INK} strokeWidth={8} />
        {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 4 }).map((__, c) => <rect key={`${r}${c}`} x={190 + c * 190} y={1000 + r * 200} width={130} height={130} fill="#8ab0cc" stroke={INK} strokeWidth={5} />))}
        <rect x={180} y={800} width={720} height={150} fill="#2a2c34" stroke={INK} strokeWidth={6} />
        {(() => { const n = Math.floor(sw * 6); const txt = n >= 5 ? b : b.slice(0, n) + a.slice(n); return <text x={540} y={910} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={110} letterSpacing={18} fill="#f4f2ec">{txt}</text>; })()}
        <line x1={1000} y1={1500} x2={900} y2={850} stroke="#8a6a44" strokeWidth={14} />
        <line x1={1060} y1={1500} x2={960} y2={850} stroke="#8a6a44" strokeWidth={14} />
        <Toon f={f} x={950} y={1100} s={2.0} pose={idle(P({ fs: 150, fe: 40 }), f)} face={{ smile: 0.4 }} look={{ hat: 'cap', capColor: '#3a5a8a', body: '#6a7a8a' }} facing={-1} />
      </Cam>
      <Grade kind="day" />
    </Svg>;
  },
  // 15 became a verb: copier flashes, Carlson (older) smiles with the slide
  (lf, len) => {
    const fl = Math.floor(lf / 22);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.3, 1.0)} y={tw(lf, 0, len, 1100, 1000)} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#2a3446" />
        <rect x={-300} y={1320} width={1700} height={1000} fill="#3a4456" />
        <Copier x={540} y={1330} s={0.9} f={f} flash={(lf % 22) < 8 ? 1 - (lf % 22) / 8 : 0} />
        <Glow x={540} y={1000} r={700} o={0.25} color="#9fd4ff" />
        <Toon f={f} x={200} y={1650} s={2.6} pose={idle(P({ fs: 70, fe: 70 }), f)} face={{ smile: 0.7, eyes: 'happy' }} look={{ ...CARL, hairColor: '#b8b8b8' }}
          front={<rect x={-36} y={-26} width={72} height={48} rx={4} fill="#cfe6f2" stroke={INK} strokeWidth={4} opacity={0.9} />} />
      </Cam>
      <Grade kind="cold" v={0.4} />
    </Svg>;
  },
];

export const V04: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v04" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 8)} f1={s(1)} text={'**20+** COMPANIES SAID **NO**'} />
      <TopText f={f} f0={s(1) + 4} f1={s(2)} text={'NEW YORK · **1930s**'} sub="Chester Carlson" />
      <Chip f={f} f0={s(1)} f1={s(12)} text="Stylized depiction" />
      <TopText f={f} f0={s(2)} f1={s(3)} text={'**SLOW**'} />
      <TopText f={f} f0={s(3)} f1={s(4)} text={'**EXPENSIVE**'} />
      <TopText f={f} f0={s(4)} f1={s(5)} text={'**MISTAKES**'} />
      <TopText f={f} f0={C.Wd(5, 6)} f1={s(6)} text={'LIGHT + **STATIC**'} />
      <TopText f={f} f0={s(6) + 4} f1={s(7)} text={'ASTORIA, **QUEENS**'} />
      <TopText f={f} f0={s(7) + 4} f1={s(10)} text={'**OCT 22, 1938**'} sub="with Otto Kornei" />
      <TopText f={f} f0={C.Wd(9, 2)} f1={s(11)} text={'THE **FIRST** COPY'} />
      <TopText f={f} f0={s(12) + 6} f1={s(13)} text={'**1944** · BATTELLE'} />
      <TopText f={f} f0={C.Wd(14, 1)} f1={s(14)} text={'**1959** · XEROX 914'} />
      <TopText f={f} f0={C.Wd(16, 7)} text={'TO **XEROX** (verb)'} />
    </Short>
  );
};
