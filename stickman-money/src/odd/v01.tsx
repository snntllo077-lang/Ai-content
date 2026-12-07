import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v01.json';
import SPEC from '../../script/odd/v01.json';
import { POSE, idle, poseKeys, walker } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  W, H, INK, MUSTARD, tw, ease, easeOut, easeIn, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow, pop,
  Sky, Ground, Haze, Ridge, Motes, Flames, Smoke, Toon, TopText, Chip, Short, TLData, Spec, Flash,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V01_FRAMES = C.FR;

// ------------------------------------------------------------------ cast
const CARP: Look = { hat: 'band', capColor: '#f4f2ec', body: '#2d4a7a', hair: 'none' };
const NEIGH: Look = { hair: 'bun', body: '#7d8a4a', hairColor: '#555' };
const SCI: Look = { hair: 'slick', coat: '#f4f6f8', glasses: true, body: '#9fb4c8' };
const SCI2: Look = { hair: 'ponytail', coat: '#f4f6f8', body: '#c9a2b4' };

// ------------------------------------------------------------------ props
const CEDAR = '#d9b07a', CEDAR_D = '#b98b55', CHAR = '#1c1a1a';
const Defs: React.FC = () => (
  <defs>
    <pattern id="gator" width="46" height="34" patternUnits="userSpaceOnUse">
      <rect width="46" height="34" fill="#141212" />
      <rect x="3" y="3" width="40" height="28" rx="9" fill="#2a2624" />
      <rect x="8" y="6" width="20" height="6" rx="3" fill="#4a423c" opacity="0.6" />
    </pattern>
    <pattern id="gatorHot" width="46" height="34" patternUnits="userSpaceOnUse">
      <rect width="46" height="34" fill="#ff6a1a" />
      <rect x="3" y="3" width="40" height="28" rx="9" fill="#2a2624" />
    </pattern>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.18" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
  </defs>
);
const Plank: React.FC<{ x: number; y: number; w: number; h: number; burn?: number; rot?: number; hot?: number }> = ({ x, y, w, h, burn = 0, rot = 0, hot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill={CEDAR} stroke={INK} strokeWidth={5} />
    {Array.from({ length: Math.max(2, Math.floor(w / 22)) }).map((_, i) => (
      <path key={i} d={`M${-w / 2 + 10 + i * 22},${-h / 2 + 6} q6,${h * 0.3} 0,${h * 0.5} t0,${h * 0.45}`} stroke={CEDAR_D} strokeWidth={3} fill="none" opacity={0.7} />
    ))}
    {burn > 0 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill="url(#gator)" opacity={burn} stroke={INK} strokeWidth={5} />}
    {hot > 0 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill="url(#gatorHot)" opacity={hot} />}
  </g>
);
/** Traditional house: x = center, y = ground. char 0..1 blends cedar -> charred. */
const House: React.FC<{ x: number; y: number; s?: number; char?: number; lit?: number; sheen?: number }> = ({ x, y, s = 1, char = 0, lit = 0, sheen = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-420} y={-30} width={840} height={30} fill="#6b6259" stroke={INK} strokeWidth={5} />
    <rect x={-380} y={-400} width={760} height={372} fill={CEDAR} stroke={INK} strokeWidth={6} />
    {Array.from({ length: 19 }).map((_, i) => <line key={i} x1={-380 + i * 40} y1={-400} x2={-380 + i * 40} y2={-30} stroke={CEDAR_D} strokeWidth={3} />)}
    <g opacity={char}>
      <rect x={-380} y={-400} width={760} height={372} fill="url(#gator)" />
      {Array.from({ length: 19 }).map((_, i) => <line key={i} x1={-380 + i * 40} y1={-400} x2={-380 + i * 40} y2={-30} stroke="#000" strokeWidth={4} />)}
      <rect x={-380 + sheen * 900 - 300} y={-400} width={300} height={372} fill="url(#sheen)" />
    </g>
    {/* shoji windows */}
    {[-230, 150].map((wx, k) => (
      <g key={k}>
        <rect x={wx} y={-310} width={150} height={170} fill={lit ? '#ffd98a' : '#efe6cf'} stroke={INK} strokeWidth={6} />
        {lit > 0 && <Glow x={wx + 75} y={-225} r={220} o={lit * 0.6} color="#ffb347" />}
        {[1, 2].map((i) => <line key={i} x1={wx + i * 50} y1={-310} x2={wx + i * 50} y2={-140} stroke="#6b5a44" strokeWidth={4} />)}
        {[1, 2, 3].map((i) => <line key={i} x1={wx} y1={-310 + i * 42} x2={wx + 150} y2={-310 + i * 42} stroke="#6b5a44" strokeWidth={4} />)}
      </g>
    ))}
    <rect x={-50} y={-250} width={110} height={220} fill="#3b2f26" stroke={INK} strokeWidth={6} />
    {/* roof */}
    <path d="M-500,-390 Q-430,-400 -360,-470 L-200,-600 L200,-600 L360,-470 Q430,-400 500,-390 Q420,-410 330,-400 L-330,-400 Q-420,-410 -500,-390Z" fill="#3a3d44" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    {Array.from({ length: 10 }).map((_, i) => <line key={i} x1={-330 + i * 73} y1={-400} x2={-190 + i * 42} y2={-596} stroke="#2a2c31" strokeWidth={4} />)}
    <rect x={-210} y={-622} width={420} height={26} rx={8} fill="#2a2c31" stroke={INK} strokeWidth={6} />
    {lit > 0 && [-460, 460].map((lx, i) => (
      <g key={i}>
        <line x1={lx} y1={-392} x2={lx} y2={-360} stroke={INK} strokeWidth={4} />
        <Glow x={lx} y={-320} r={120} o={lit} color="#ff9a3a" />
        <ellipse cx={lx} cy={-322} rx={26} ry={36} fill="#ffcf6a" stroke={INK} strokeWidth={5} />
      </g>
    ))}
  </g>
);
const Pine: React.FC<{ x: number; y: number; s?: number; f?: number; col?: string }> = ({ x, y, s = 1, f = 0, col = '#3f6b3a' }) => (
  <g transform={`translate(${x},${y}) scale(${s}) rotate(${noise(f / 60, x) * 1.5})`}>
    <path d="M-12,0 Q-20,-120 6,-260 Q14,-140 14,0Z" fill="#5a4331" stroke={INK} strokeWidth={5} />
    {[[-90, -230, 120], [70, -280, 110], [-20, -340, 120], [-110, -150, 90], [100, -180, 90]].map(([px, py, r], i) => (
      <ellipse key={i} cx={px} cy={py} rx={r} ry={r * 0.42} fill={col} stroke={INK} strokeWidth={5} />
    ))}
  </g>
);
const Torch: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect x={-6} y={-10} width={12} height={90} rx={4} fill="#6b4a2c" stroke={INK} strokeWidth={4} />
    <rect x={-12} y={-24} width={24} height={20} rx={4} fill="#5a5a5a" stroke={INK} strokeWidth={4} />
    <Flames x={0} y={-22} w={50} h={90} f={f} seed={4} n={5} />
  </g>
);
const WateringCan: React.FC = () => (
  <g><path d="M-30,-30 L30,-30 L26,20 L-26,20Z" fill="#4f8fb0" stroke={INK} strokeWidth={5} /><path d="M26,-10 L70,-40" stroke={INK} strokeWidth={8} /><path d="M-30,-20 Q-55,-5 -30,10" fill="none" stroke={INK} strokeWidth={6} /></g>
);
const Bucket: React.FC = () => (
  <g><path d="M-40,-50 L40,-50 L32,30 L-32,30Z" fill="#8a8f96" stroke={INK} strokeWidth={5} /><path d="M-40,-50 Q0,-100 40,-50" fill="none" stroke={INK} strokeWidth={4} /></g>
);

// ------------------------------------------------------------------ sets
const Lane: React.FC<{ f: number; hz?: number; time?: 'day' | 'gold' | 'sunset' }> = ({ f, hz = 1180, time = 'day' }) => {
  const sk = { day: ['#7fb6e8', '#f3e6c8'], gold: ['#e9a25a', '#ffe0a8'], sunset: ['#3a3c6e', '#ff9a5a'] }[time];
  return (
    <g>
      <Sky id={`l${time}`} top={sk[0]} bot={sk[1]} hz={hz} sun={time === 'day' ? [820, 360, 70] : [300, hz - 120, 90]} sunColor={time === 'sunset' ? '#ffcf8a' : '#fff3c4'} />
      <Ridge y={hz - 40} amp={260} color={time === 'sunset' ? '#5a4a6a' : '#8fa6a8'} seed={3} />
      <Haze y={hz - 80} h={260} color={time === 'day' ? '#fff' : '#ffd6a0'} o={0.5} />
      <Ridge y={hz} amp={120} color={time === 'sunset' ? '#3e3a48' : '#6e8f5a'} seed={8} freq={1.6} />
      <Ground id={`lg${time}`} hz={hz} far={time === 'sunset' ? '#5a4a40' : '#9a8a64'} near={time === 'sunset' ? '#2e2620' : '#6e5e44'} />
    </g>
  );
};

// ------------------------------------------------------------------ shots
const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => [
  // 0  torch to the wall; neighbor drops the watering can
  (lf, len) => {
    const drop = C.Wd(0, 8) - 4;
    return <Svg><Defs />
      <Cam z={tw(lf, 0, len, 1.0, 1.25, easeIn)} x={tw(lf, 0, len, 540, 420)} y={tw(lf, 0, len, 1050, 1020)} f={lf}>
        <Lane f={f} time="day" />
        <Pine x={980} y={1240} s={1.3} f={f} />
        <House x={360} y={1260} s={1.05} char={tw(lf, 20, len, 0, 0.25)} />
        <Flames x={170} y={1235} w={tw(lf, 0, 40, 40, 160)} h={tw(lf, 0, 40, 60, 320)} f={f} seed={2} />
        <Smoke x={170} y={950} f={f} o={0.35} color="#7a7470" />
        <Toon f={f} x={330} y={1520} s={2.6} pose={idle(P({ fs: 70, fe: 10, lean: 6 }), f)} face={{ smile: 0.3, look: [3, -1] }} look={CARP} facing={-1} front={<g transform="rotate(-60)"><Torch f={f} /></g>} />
        <Toon f={f} x={830} y={1430} s={1.6} pose={lf < drop ? idle(P({ fs: 30, fe: 40 }), f) : poseKeys(lf - drop, [[0, P({ fs: 30, fe: 40 })], [6, P({ fs: 120, fe: 30, bs: 120, be: 30 })]])}
          face={lf < drop ? { smile: 0.2 } : { eyes: 'wide', open: 0.7, browUp: 1 }} look={NEIGH} facing={-1}
          front={lf < drop ? <WateringCan /> : null} />
        {lf >= drop && <g transform={`translate(${790 - (lf - drop) * 2},${tw(lf, drop, drop + 10, 1330, 1420, easeIn)}) rotate(${(lf - drop) * 9})`}><WateringCan /></g>}
        <Glow x={170} y={1100} r={500} o={0.45} color="#ff8a3a" />
      </Cam>
      <Grade kind="warm" />
    </Svg>;
  },
  // 1  "On purpose." close on the calm carpenter
  (lf, len) => <Svg><Defs />
    <Cam z={tw(lf, 0, len, 1.9, 2.05)} x={520} y={930} f={lf}>
      <Lane f={f} />
      <House x={360} y={1260} s={1.05} char={0.25} />
      <Flames x={170} y={1235} w={160} h={320} f={f} seed={2} />
      <Toon f={f} x={560} y={1290} s={2.6} pose={idle(P({ fs: 70, fe: 10, head: -4 }), f)} face={{ smile: 0.7, eyes: 'happy' }} look={CARP} facing={-1} front={<g transform="rotate(-60)"><Torch f={f} /></g>} />
      <Glow x={300} y={1000} r={400} o={0.5} color="#ff8a3a" />
    </Cam>
    <Grade kind="warm" />
  </Svg>,
  // 2  yakisugi = burned cedar; cedar stack in the workshop yard
  (lf, len) => <Svg><Defs />
    <Cam z={tw(lf, 0, len, 1.08, 1.15)} x={tw(lf, 0, len, 500, 580)} y={1080} f={lf}>
      <Lane f={f} time="gold" hz={1100} />
      <rect x={-300} y={520} width={1700} height={600} fill="#7a5a3a" stroke={INK} strokeWidth={6} />
      <rect x={-300} y={480} width={1700} height={60} fill="#4a3a30" stroke={INK} strokeWidth={6} />
      {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={-300 + i * 300} y={540} width={14} height={580} fill="#5a4230" />)}
      {Array.from({ length: 7 }).map((_, i) => <Plank key={i} x={720} y={1390 - i * 42} w={560} h={40} />)}
      <Toon f={f} x={330} y={1560} s={2.9} pose={lf < 18 ? idle(POSE.stand, f) : poseKeys(lf - 18, [[0, 'stand'], [6, P({ fs: 80, fe: 30 })], [12, P({ fs: 70, fe: 50 })], [18, P({ fs: 80, fe: 30 })]])} face={{ smile: 0.6, talk: lf < len - 10 }} look={CARP} facing={1} />
      <Glow x={900} y={500} r={600} o={0.5} color="#ffd38a" />
      <g opacity={0.6}>{Array.from({ length: 6 }).map((_, i) => <polygon key={i} points={`${600 + i * 90},300 ${640 + i * 90},300 ${300 + i * 120},1700 ${200 + i * 120},1700`} fill="#fff3c8" opacity={0.08} />)}</g>
      <Motes f={f} n={35} color="#fff1c8" rise={0.4} />
    </Cam>
    <Grade kind="gold" />
  </Svg>,
  // 3  three planks tied with rope (close insert)
  (lf, len) => {
    const wrap = tw(lf, 4, len - 4, 0, 1);
    return <Svg bg="#6e5038"><Defs />
      <Cam z={tw(lf, 0, len, 1.0, 1.08)} y={960} f={lf}>
        <rect x={-200} y={-200} width={1500} height={2400} fill="#7a5a3e" />
        <Glow x={540} y={700} r={900} o={0.35} color="#ffd38a" />
        {[-170, 0, 170].map((dx, i) => <Plank key={i} x={540 + dx * tw(lf, 0, 12, 1.6, 1, back)} y={960} w={150} h={1300} />)}
        {[560, 960, 1360].map((ry, k) => (
          <g key={k} opacity={wrap > k / 3 ? 1 : 0}>
            <path d={`M290,${ry} Q540,${ry - 40} 790,${ry}`} stroke="#c9b07a" strokeWidth={18} fill="none" strokeLinecap="round" strokeDasharray={`${Math.min(1, (wrap - k / 3) * 3) * 520} 900`} />
            <path d={`M290,${ry} Q540,${ry - 40} 790,${ry}`} stroke="#8a7044" strokeWidth={5} fill="none" strokeDasharray="10 14" opacity={0.7} />
          </g>
        ))}
        <Toon f={f} x={1060} y={1700} s={5} pose={idle(P({ fs: 110, fe: 40, bs: 100, be: 50, lean: 12 }), f)} face={{ smile: 0.3, look: [-3, 2] }} look={CARP} facing={-1} />
      </Cam>
      <Grade kind="gold" />
    </Svg>;
  },
  // 4  paper stuffed inside (top-down into the tube)
  (lf, len) => <Svg bg="#2a1e16"><Defs />
    <Cam z={tw(lf, 0, len, 1.15, 1.0)} f={lf}>
      <rect x={-200} y={-200} width={1500} height={2400} fill="#6e5038" />
      <polygon points="540,560 860,1180 220,1180" fill="#2a1e16" stroke={CEDAR} strokeWidth={70} strokeLinejoin="round" />
      <polygon points="540,560 860,1180 220,1180" fill="none" stroke={INK} strokeWidth={8} />
      {Array.from({ length: 9 }).map((_, i) => {
        const t = tw(lf, i * 2, i * 2 + 10, 0, 1, easeOut);
        const px = 540 + (rand(i, 2) - 0.5) * 260, py = 960 + (rand(i, 3) - 0.3) * 200;
        return <g key={i} transform={`translate(${px + (1 - t) * 500},${py - (1 - t) * 700}) rotate(${rand(i, 4) * 360}) scale(${0.6 + t * 0.4})`}>
          <path d="M-50,-40 L20,-55 L55,-10 L40,45 L-20,50 L-55,10Z" fill="#f4efe2" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-30,-20 L10,0 L-10,30 M20,-30 L30,20" stroke="#b8b0a0" strokeWidth={3} fill="none" />
        </g>;
      })}
    </Cam>
    <Grade kind="interior" />
  </Svg>,
  // 5  match strike
  (lf, len) => {
    const lit = lf > 8;
    return <Svg bg="#1a120c"><Defs />
      <Cam z={tw(lf, 0, len, 1.0, 1.15)} f={lf}>
        <rect x={-200} y={-200} width={1500} height={2400} fill="#2a1d14" />
        <Plank x={540} y={1400} w={900} h={160} />
        <g transform={`translate(${tw(lf, 0, 8, 900, 560, easeOut)},${tw(lf, 0, 8, 820, 960, easeOut)}) rotate(-35)`}>
          <rect x={-8} y={0} width={16} height={330} rx={4} fill="#e8d4a8" stroke={INK} strokeWidth={4} />
          <ellipse cx={0} cy={-6} rx={16} ry={22} fill="#b8322a" stroke={INK} strokeWidth={4} />
          {lit && <Flames x={0} y={-10} w={46} h={tw(lf, 8, 14, 20, 120, back)} f={f} seed={7} n={5} />}
        </g>
        {lit && <Glow x={540} y={930} r={tw(lf, 8, 14, 100, 700)} o={0.7} color="#ffb04a" />}
        {lf > 6 && lf < 14 && Array.from({ length: 10 }).map((_, i) => {
          const a = rand(i, 3) * Math.PI * 2, d = (lf - 6) * 22;
          return <circle key={i} cx={560 + Math.cos(a) * d} cy={950 + Math.sin(a) * d} r={4} fill="#ffd36a" />;
        })}
      </Cam>
      <Flash f={lf} at={8} len={5} color="#ffd9a0" />
      <Grade kind="fire" />
    </Svg>;
  },
  // 6  the triangle becomes a chimney: flames roar up (tilt up)
  (lf, len) => {
    const roar = tw(lf, 4, 24, 0.3, 1, easeOut);
    return <Svg><Defs />
      <Cam z={1.0} y={tw(lf, 0, len, 1300, 760, ease)} sh={6 * roar} f={lf}>
        <Lane f={f} time="sunset" hz={1350} />
        <g transform="translate(540,1500)">
          <rect x={-90} y={-900} width={180} height={900} fill={CEDAR} stroke={INK} strokeWidth={7} />
          <rect x={-90} y={-900} width={180} height={900} fill="url(#gator)" opacity={tw(lf, 10, len, 0, 0.9)} />
          <rect x={-90} y={-900} width={180} height={900} fill="url(#gatorHot)" opacity={tw(lf, 10, len, 0, 0.35) * (0.6 + 0.4 * Math.sin(lf / 3))} />
          <line x1={0} y1={-900} x2={0} y2={0} stroke={INK} strokeWidth={5} />
          {[-700, -400, -120].map((ry, k) => <rect key={k} x={-96} y={ry} width={192} height={16} fill="#c9b07a" stroke={INK} strokeWidth={3} />)}
          <Flames x={0} y={-890} w={220} h={700 * roar} f={f} seed={9} n={7} />
          <Flames x={0} y={-10} w={260} h={160 * roar} f={f} seed={12} n={6} />
          <Smoke x={0} y={-1500} f={f} n={12} color="#4a4442" o={0.5} spread={160} size={90} />
        </g>
        <Toon f={f} x={tw(lf, 0, 14, 760, 860, easeOut)} y={1600} s={2.4} pose={lf < 6 ? idle(POSE.stand, f) : idle(P({ fs: 120, fe: 100, lean: -10, head: -14 }), f)} face={{ eyes: 'wide', browUp: 1, open: 0.3 }} look={CARP} facing={-1} />
        <Glow x={540} y={700} r={900} o={0.55 * roar} color="#ff7a2a" />
        <Motes f={f} n={50} color="#ffb04a" rise={5} drift={0.5} r={[2, 6]} area={[300, 0, 500, 1500]} />
      </Cam>
      <Grade kind="fire" />
    </Svg>;
  },
  // 7  macro: alligator skin char, embers
  (lf, len) => {
    const b = tw(lf, 0, len * 0.7, 0, 1);
    return <Svg bg="#120d0b"><Defs />
      <Cam z={tw(lf, 0, len, 1.0, 1.2)} x={540} y={900} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill={CEDAR} />
        {Array.from({ length: 30 }).map((_, i) => <path key={i} d={`M${-300 + i * 60},-300 q30,800 0,1300 t0,1300`} stroke={CEDAR_D} strokeWidth={6} fill="none" />)}
        <g>
          {Array.from({ length: 14 }).map((_, r) => Array.from({ length: 10 }).map((__, c) => {
            const k = Math.min(1, Math.max(0, b * 2.2 - (r / 14) * 1.2 - rand(r * 10 + c, 4) * 0.3));
            if (k <= 0) return null;
            const x = -200 + c * 150 + (r % 2) * 70, y = -200 + r * 150;
            return <g key={`${r}_${c}`} opacity={k}>
              <rect x={x - 6} y={y - 6} width={152} height={152} fill="#ff5a14" opacity={Math.max(0, 1 - b * 1.3) * 0.9} />
              <rect x={x} y={y} width={140 * (0.8 + k * 0.2)} height={140 * (0.8 + k * 0.2)} rx={34} fill="#221e1c" stroke="#0d0b0a" strokeWidth={8} />
              <path d={`M${x + 24},${y + 30} q30,-12 60,0`} stroke="#5c524a" strokeWidth={8} fill="none" strokeLinecap="round" />
            </g>;
          }))}
        </g>
        <Motes f={f} n={40} color="#ffa040" rise={3} r={[3, 8]} o={0.9} />
      </Cam>
      <Grade kind="fire" v={0.7} />
    </Svg>;
  },
  // 8  pull them apart
  (lf, len) => <Svg><Defs />
    <Cam z={1.05} y={1060} f={lf}>
      <Lane f={f} time="gold" hz={1150} />
      {[-1, 0, 1].map((k) => <Plank key={k} x={540 + k * tw(lf, 2, 14, 90, 300, back)} y={1250} w={140} h={760} burn={1} rot={k * tw(lf, 2, 14, 0, 12, back)} />)}
      <Smoke x={540} y={900} f={f} n={8} o={0.4} color="#6a6462" />
      <Toon f={f} x={tw(lf, 0, len, 900, 880)} y={1640} s={2.6} pose={poseKeys(lf, [[0, P({ fs: 90, fe: 10, bs: 80, be: 10 })], [10, P({ fs: 60, fe: 20, lean: -8 })]])} face={{ smile: 0.3, eyes: 'squint' }} look={CARP} facing={-1} />
    </Cam>
    <Grade kind="gold" />
  </Svg>,
  // 9  douse with water: splash + steam
  (lf, len) => <Svg><Defs />
    <Cam z={tw(lf, 0, len, 1.2, 1.1)} y={1100} f={lf}>
      <Lane f={f} time="gold" hz={1050} />
      <Plank x={540} y={1300} w={900} h={180} burn={1} hot={tw(lf, 0, 10, 0.5, 0)} />
      <g transform={`translate(${tw(lf, 0, 6, 900, 760)},${tw(lf, 0, 6, 700, 820)}) rotate(${tw(lf, 0, 6, 0, 120)})`}><Bucket /></g>
      {lf > 4 && Array.from({ length: 26 }).map((_, i) => {
        const t = (lf - 4) / 10, a = rand(i, 2) * 1.2 + 1.6;
        return <ellipse key={i} cx={700 - t * 300 * rand(i, 5) + Math.cos(a) * t * 90} cy={860 + t * 420 * rand(i, 6) + t * t * 80} rx={10} ry={18} fill="#9cd0ff" stroke="#3a6a9a" strokeWidth={3} opacity={Math.max(0, 1 - t * 0.7)} />;
      })}
      <Smoke x={540} y={1240} f={f + 30} n={16} color="#f0f0f0" o={tw(lf, 6, 14, 0, 0.75)} spread={420} rise={4} size={80} />
    </Cam>
    <Grade kind="gold" />
  </Svg>,
  // 10 brush off the soot: glossy grain revealed
  (lf, len) => {
    const bx = tw(lf, 2, len - 4, 100, 980);
    return <Svg><Defs />
      <Cam z={1.3} y={1150} f={lf}>
        <rect x={-200} y={-200} width={1500} height={2400} fill="#6e5038" />
        <Plank x={540} y={1200} w={1100} h={300} burn={1} />
        <clipPath id="brushed"><rect x={-100} y={1040} width={bx} height={320} /></clipPath>
        <g clipPath="url(#brushed)">
          <rect x={-10} y={1050} width={1100} height={300} fill="#141212" />
          {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M0,${1065 + i * 24} q300,-14 600,0 t500,0`} stroke="#3a3430" strokeWidth={6} fill="none" />)}
          <rect x={bx - 400} y={1050} width={300} height={300} fill="url(#sheen)" />
        </g>
        <Motes f={f} n={30} color="#2a2422" rise={-1.2} drift={-2} r={[3, 7]} area={[bx - 100, 1000, 200, 300]} o={0.8} />
        <g transform={`translate(${bx},${1110 + Math.sin(lf / 2) * 14}) rotate(-10)`}>
          <rect x={-70} y={-40} width={140} height={50} rx={10} fill="#9a6a3a" stroke={INK} strokeWidth={5} />
          {Array.from({ length: 10 }).map((_, i) => <line key={i} x1={-60 + i * 13} y1={10} x2={-60 + i * 13} y2={44} stroke="#c9a86a" strokeWidth={5} />)}
        </g>
      </Cam>
      <Grade kind="interior" />
    </Svg>;
  },
  // 11 nail them to the house
  (lf, len) => {
    const h1 = C.Wd(7, 13) - C.at([7, 12]);
    const swing = (t: number) => (t >= 0 && t < 9 ? Math.sin((t / 9) * Math.PI) : 0);
    const sw = Math.max(swing(lf - h1 + 4), swing(lf - h1 - 5));
    return <Svg><Defs />
      <Cam z={tw(lf, 0, len, 1.35, 1.45)} x={540} y={1000} sh={lf >= h1 && lf < h1 + 5 ? 10 : 0} f={lf}>
        <Lane f={f} time="gold" hz={900} />
        <House x={540} y={1300} s={1.3} char={0.55} />
        <Plank x={620} y={900} w={60} h={480} burn={1} />
        <Toon f={f} x={330} y={1500} s={3.2} pose={P({ fs: 140 - sw * 90, fe: 20 + sw * 30, bs: 80, be: 60, lean: 6 })} face={{ eyes: 'squint', smile: 0.2 }} look={CARP} facing={1} frontRot={-30 + sw * 60}
          front={<g><rect x={-6} y={-70} width={12} height={80} fill="#6b4a2c" stroke={INK} strokeWidth={4} /><rect x={-26} y={-90} width={52} height={24} rx={5} fill="#5a5a5a" stroke={INK} strokeWidth={4} /></g>} />
      </Cam>
      <Grade kind="gold" />
    </Svg>;
  },
  // 12 wide finished black house, golden hour; Why-tag flips
  (lf, len) => <Svg><Defs />
    <Cam z={tw(lf, 0, len, 1.0, 1.08)} x={tw(lf, 0, len, 500, 580)} y={1080} f={lf}>
      <Lane f={f} time="gold" hz={1150} />
      <Pine x={60} y={1260} s={1.2} f={f} /><Pine x={1020} y={1240} s={1.4} f={f} col="#355f33" />
      <House x={540} y={1280} s={1.05} char={1} sheen={tw(lf, 0, len, 0, 1)} />
      <Toon f={f} x={820} y={1560} s={2.4} pose={idle(POSE.crossed, f)} face={{ smile: 0.6, eyes: 'happy' }} look={CARP} facing={-1} />
      <Glow x={200} y={900} r={700} o={0.4} color="#ffcf8a" />
    </Cam>
    <Grade kind="gold" />
  </Svg>,
  // 13 cross-section: char = shell; sun, rain, bug bounce off
  (lf, len) => {
    const b = (w: number) => C.Wd(9, w) - C.at([9, 0]);
    const bounce = (t0: number, x: number, kind: number) => {
      const t = lf - t0; if (t < -12) return null;
      const y = t < 0 ? 760 + (t + 12) * 25 : 1060 - Math.sin(Math.min(1, t / 14) * Math.PI) * 160;
      const xx = x + (t > 0 ? t * 6 : 0);
      return <g transform={`translate(${xx},${y})`} opacity={t > 26 ? 0 : 1}>
        {kind === 0 && <g><circle r={40} fill="#ffd34a" stroke={INK} strokeWidth={5} />{Array.from({ length: 8 }).map((_, i) => <line key={i} x1={Math.cos(i * 0.785) * 50} y1={Math.sin(i * 0.785) * 50} x2={Math.cos(i * 0.785) * 66} y2={Math.sin(i * 0.785) * 66} stroke="#ffb31a" strokeWidth={8} strokeLinecap="round" />)}</g>}
        {kind === 1 && <path d="M0,-50 Q30,0 0,30 Q-30,0 0,-50Z" fill="#7fc0f0" stroke={INK} strokeWidth={5} />}
        {kind === 2 && <g><ellipse rx={44} ry={30} fill="#3a7a3a" stroke={INK} strokeWidth={5} /><circle cx={44} cy={-6} r={16} fill="#2a5a2a" stroke={INK} strokeWidth={5} /><path d="M-20,-28 L-30,-50 M10,-30 L4,-52" stroke={INK} strokeWidth={4} /><circle cx={48} cy={-10} r={3} fill="#fff" /></g>}
      </g>;
    };
    return <Svg><Defs />
      <Cam z={tw(lf, 0, 20, 0.9, 1.0, easeOut)} y={1000} f={lf}>
        <Lane f={f} time="gold" hz={1300} />
        <rect x={-300} y={-300} width={1700} height={2600} fill="#1a2430" opacity={0.55} />
        <g transform="translate(540,1240) skewY(-6)">
          <rect x={-420} y={-120} width={840} height={360} fill={CEDAR} stroke={INK} strokeWidth={7} />
          {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M-420,${-70 + i * 40} q200,-12 420,0 t420,0`} stroke={CEDAR_D} strokeWidth={5} fill="none" />)}
          <rect x={-420} y={-160} width={840} height={tw(lf, 4, 16, 0, 60)} fill="url(#gator)" stroke={INK} strokeWidth={7} />
          <text x={0} y={140} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44} fill="#5a3e20" opacity={pop(lf, 14)}>WOOD</text>
          <text x={470} y={-118} fontFamily={FONT} fontWeight={900} fontSize={42} fill={MUSTARD} stroke="#000" strokeWidth={8} paintOrder="stroke" opacity={pop(lf, 10)}>← CHAR</text>
        </g>
        {bounce(b(17) - 2, 260, 0)}{bounce(b(18) - 2, 540, 1)}{bounce(b(20) - 2, 800, 2)}
      </Cam>
      <Grade kind="gold" />
    </Svg>;
  },
  // 14 the lab, cool blue: heat cone test
  (lf, len) => <Svg bg="#0f1c2a"><Defs />
    <Cam z={tw(lf, 0, len, 1.0, 1.1)} y={1000} f={lf}>
      <rect x={-200} y={-200} width={1500} height={1500} fill="#cfdde8" />
      <rect x={-200} y={1300} width={1500} height={900} fill="#8fa3b4" />
      {Array.from({ length: 5 }).map((_, i) => <rect key={i} x={-100 + i * 260} y={300} width={180} height={300} fill="#e8f0f6" stroke="#9fb0c0" strokeWidth={5} />)}
      <rect x={140} y={1050} width={800} height={60} fill="#e8eef2" stroke={INK} strokeWidth={6} />
      <rect x={180} y={1110} width={40} height={300} fill="#9fb0c0" /><rect x={860} y={1110} width={40} height={300} fill="#9fb0c0" />
      {/* heat cone */}
      <g transform="translate(540,1040)">
        <rect x={-160} y={-420} width={320} height={60} fill="#5a6a78" stroke={INK} strokeWidth={6} />
        <path d="M-120,-360 L120,-360 L80,-220 L-80,-220Z" fill="#3e4a56" stroke={INK} strokeWidth={6} />
        <path d="M-70,-226 L70,-226" stroke="#ff6a2a" strokeWidth={10} opacity={0.6 + 0.4 * Math.sin(lf / 4)} />
        <Glow x={0} y={-150} r={220} o={0.6} color="#ff7a3a" />
        <Plank x={0} y={-20} w={260} h={40} burn={1} />
        <Plank x={-300} y={-20} w={160} h={40} />
      </g>
      <Toon f={f} x={230} y={1600} s={2.4} pose={idle(P({ fs: 70, fe: 60 }), f)} face={{ look: [3, -2] }} look={SCI} facing={1} front={<rect x={-30} y={-50} width={60} height={80} rx={6} fill="#fff" stroke={INK} strokeWidth={4} />} />
      <Toon f={f} x={850} y={1600} s={2.4} pose={idle(P({ fs: 20, fe: 30 }), f, 3)} face={{ look: [-3, -2], smile: 0 }} look={SCI2} facing={-1} />
    </Cam>
    <Grade kind="cold" />
  </Svg>,
  // 15 the result: a shrug at the chart; carpenter at the window raises an eyebrow
  (lf, len) => {
    const bars = tw(lf, 4, 18, 0, 1, back);
    return <Svg bg="#0f1c2a"><Defs />
      <Cam z={tw(lf, 0, len, 1.0, 1.06)} y={980} f={lf}>
        <rect x={-200} y={-200} width={1500} height={2400} fill="#cfdde8" />
        <rect x={60} y={380} width={560} height={600} rx={20} fill="#fff" stroke={INK} strokeWidth={7} />
        <line x1={120} y1={900} x2={580} y2={900} stroke={INK} strokeWidth={6} />
        {[[180, 0.62, '#d9b07a', 'PLAIN'], [380, 0.6, '#2a2624', 'CHARRED']].map(([x, h, c, t], i) => (
          <g key={i}>
            <rect x={x as number} y={900 - 420 * (h as number) * bars} width={140} height={420 * (h as number) * bars} fill={c as string} stroke={INK} strokeWidth={5} />
            <text x={(x as number) + 70} y={950} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={INK}>{t as string}</text>
          </g>
        ))}
        <text x={340} y={450} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill={INK}>FIRE TEST</text>
        <text x={445} y={900 - 420 * 0.6 * bars - 20} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={56} fill="#c0392b" opacity={pop(lf, 22)}>≈</text>
        {/* window with the carpenter */}
        <rect x={700} y={320} width={330} height={440} fill="#e9a25a" stroke={INK} strokeWidth={8} />
        <Glow x={865} y={540} r={200} o={0.4} color="#ffcf8a" />
        <Toon f={f} x={865} y={980} s={2.5} pose={idle(POSE.stand, f)} face={{ brow: lf > 18 ? 0.6 : 0, browUp: 0, smile: -0.1, look: [-3, 0] }} look={CARP} facing={-1} />
        <rect x={680} y={760} width={370} height={40} fill="#cfdde8" stroke={INK} strokeWidth={6} />
        <rect x={680} y={800} width={370} height={300} fill="#cfdde8" />
        <Toon f={f} x={560} y={1640} s={3.1} pose={lf < 10 ? idle(POSE.stand, f) : idle(POSE.shrug, f)} face={{ smile: -0.2, eyes: lf > 10 ? 'half' : 'open', browUp: 0.5 }} look={SCI} facing={1} />
      </Cam>
      <Grade kind="cold" />
    </Svg>;
  },
  // 16 so why is it still everywhere? modern black facades
  (lf, len) => <Svg><Defs />
    <Cam z={1.0} x={tw(lf, 0, len, 420, 680)} y={960} f={lf}>
      <Sky id="city" top="#7aa8d8" bot="#e9eef2" hz={1400} sun={[900, 300, 60]} />
      {[[-200, 600, 400], [230, 300, 380], [640, 520, 420], [1080, 380, 400]].map(([x, top, w], i) => (
        <g key={i}>
          <rect x={x} y={top} width={w} height={1500} fill="url(#gator)" stroke={INK} strokeWidth={7} />
          {Array.from({ length: Math.floor(w / 40) }).map((_, k) => <line key={k} x1={x + k * 40} y1={top} x2={x + k * 40} y2={1900} stroke="#000" strokeWidth={4} />)}
          {Array.from({ length: 4 }).map((_, k) => <rect key={k} x={x + 60} y={top + 120 + k * 260} width={w - 120} height={120} fill="#9fc4e0" stroke={INK} strokeWidth={6} />)}
        </g>
      ))}
      <rect x={-300} y={1700} width={1800} height={400} fill="#8a8a8a" />
    </Cam>
    <Grade kind="day" />
  </Svg>,
  // 17 craft: hand along the texture
  (lf, len) => <Svg><Defs />
    <Cam z={tw(lf, 0, len, 1.6, 1.7)} x={tw(lf, 0, len, 520, 600)} y={1060} f={lf}>
      <Lane f={f} time="gold" hz={800} />
      <House x={540} y={1400} s={1.5} char={1} sheen={tw(lf, 0, len, 0.2, 0.8)} />
      <Toon f={f} x={tw(lf, 0, len, 300, 420)} y={1450} s={3.2} pose={idle(P({ fs: 92, fe: 6, head: 6 }), f)} face={{ smile: 0.5, eyes: 'half', look: [3, 0] }} look={CARP} facing={1} />
      <Glow x={200} y={800} r={700} o={0.45} color="#ffcf8a" />
    </Cam>
    <Grade kind="gold" />
  </Svg>,
  // 18 sunset: it looks incredible; lanterns on, pull back
  (lf, len) => <Svg><Defs />
    <Cam z={tw(lf, 0, len, 1.25, 1.0, easeOut)} y={tw(lf, 0, len, 1120, 1020)} f={lf}>
      <Lane f={f} time="sunset" hz={1180} />
      <Pine x={60} y={1260} s={1.2} f={f} col="#2a3a2a" /><Pine x={1020} y={1240} s={1.4} f={f} col="#24321f" />
      <House x={540} y={1280} s={1.05} char={1} lit={tw(lf, 6, 30, 0, 1)} sheen={0.55} />
      <Toon f={f} x={tw(lf, 0, 30, 640, 720)} y={1560} s={2.3} pose={lf < 30 ? walker(lf, 0, 30, 640, 720, 2.3).pose : idle(POSE.proud, f)} face={{ smile: 0.7, eyes: 'happy' }} look={CARP} facing={1} />
      <Motes f={f} n={20} color="#ffe08a" rise={0.3} r={[2, 4]} o={0.6} />
    </Cam>
    <Grade kind="dusk" />
  </Svg>,
];

const STARTS = C.cutF;
export const V01: React.FC = () => {
  const f = useCurrentFrame();
  const sh = shots(f);
  const s = (i: number) => STARTS[i];
  return (
    <Short f={f} vid="v01" tl={tl} spec={spec}>
      {runShots(f, STARTS, sh, C.FR)}
      <TopText f={f} f0={s(1)} f1={s(2)} text={'ON **PURPOSE**?'} />
      <TopText f={f} f0={s(2) + 4} f1={s(3)} text={'**YAKISUGI**'} sub="“burned cedar”" />
      <Chip f={f} f0={s(2)} f1={s(6)} text="Illustration" />
      <TopText f={f} f0={s(3) + 4} f1={s(4)} text={'**3** PLANKS'} />
      <TopText f={f} f0={s(6) + 8} f1={s(7)} text={'A **CHIMNEY**'} />
      <TopText f={f} f0={s(7) + 6} f1={s(8)} text={'**ALLIGATOR** SKIN'} />
      <TopText f={f} f0={s(13) + 6} f1={s(14)} text={'CHAR = **SHELL**'} />
      <TopText f={f} f0={s(14) + 6} f1={s(15)} text={'**2021** TEST'} sub="Hasburgh et al., USDA Forest Products Lab" />
      <TopText f={f} f0={s(15) + 20} f1={s(16)} text={'**NOT** CONSISTENT'} />
      <TopText f={f} f0={s(17) + 8} f1={s(18)} text={'IT SURVIVES AS **CRAFT**'} />
      <TopText f={f} f0={C.FR - 60} text={'BURNED TO LOOK **GOOD**'} />
    </Short>
  );
};
