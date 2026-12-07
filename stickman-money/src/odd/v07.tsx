import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v07.json';
import SPEC from '../../script/odd/v07.json';
import { POSE, idle } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  INK, MUSTARD, tw, ease, easeOut, back, noise, rand, FONT, clock, runShots, Svg, Cam, Grade, Glow,
  Sky, Ground, Haze, Ridge, Motes, Smoke, Toon, TopText, Short, TLData, Spec,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V07_FRAMES = C.FR;

const ENG: Look = { hair: 'slick', glasses: true, suit: true, suitColor: '#5a5048', tie: '#8a2a2a', hat: 'fedora' };
const RES1: Look = { hair: 'slick', suit: true, suitColor: '#3a3a44', tie: '#2a4a8a', moustache: '#3a2a20' };
const RES2: Look = { hair: 'bun', dress: '#6a4a7a' };
const PED: Look = { hair: 'none', hat: 'fedora', suit: true, suitColor: '#6a5a48', tie: '#3a2a20' };
const TOUR1: Look = { hair: 'ponytail', body: '#e05a7a', shades: true };
const TOUR2: Look = { hair: 'tuft', body: '#3a9ad0', hat: 'cap', capColor: '#f2b632' };
const LOCAL: Look = { hair: 'tuft', hoodie: '#5a7a4a' };

// ---------------------------------------------------------------- road geometry (top-down)
const Y0 = 260, Y1 = 1700, NB = 8;
const zig = (b: number): [number, number][] => {
  const pts: [number, number][] = [[540, Y0 - 200]];
  for (let k = 0; k <= NB; k++) {
    const y = Y0 + (k / NB) * (Y1 - Y0);
    const x = k === 0 || k === NB ? 540 : (k % 2 ? 260 : 820);
    pts.push([540 + (x - 540) * b, y]);
  }
  pts.push([540, Y1 + 260]);
  return pts;
};
const smooth = (pts: [number, number][]) => {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [nx, ny] = pts[i + 1];
    d += ` Q${x},${y} ${(x + nx) / 2},${(y + ny) / 2}`;
  }
  const l = pts[pts.length - 1]; return d + ` L${l[0]},${l[1]}`;
};
const along = (pts: [number, number][], t: number): [number, number, number] => {
  const seg: number[] = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  let d = Math.max(0, Math.min(1, t)) * L;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) { const a = pts[i], b = pts[i + 1], u = d / seg[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI]; }
    d -= seg[i];
  }
  const l = pts[pts.length - 1]; return [l[0], l[1], 90];
};
const TopTown: React.FC<{ f: number; b: number; bloom?: number; brick?: boolean; seed?: number }> = ({ f, b, bloom = 0, brick = true, seed = 0 }) => {
  const pts = zig(b);
  return (
    <g>
      <rect x={-400} y={-400} width={1900} height={2800} fill="#8aa868" />
      {Array.from({ length: 9 }).map((_, i) => [0, 1].map((side) => {
        const y = Y0 - 120 + i * 190, x = side ? 960 : -60;
        return <g key={`${i}${side}`} transform={`translate(${x},${y})`}><rect x={-120} y={-80} width={240} height={160} fill={['#e8d8c0', '#d8c0a8', '#c8d0d8', '#f0e0d0'][(i + side + seed) % 4]} stroke={INK} strokeWidth={6} /><path d="M-120,0 L120,0" stroke="#a06a5a" strokeWidth={8} /><rect x={-130} y={-90} width={260} height={180} fill="none" stroke="#7a5a4a" strokeWidth={4} /></g>;
      }))}
      <rect x={110} y={-400} width={20} height={2800} fill="#cfc6b8" /><rect x={950} y={-400} width={20} height={2800} fill="#cfc6b8" />
      {bloom > 0 && Array.from({ length: 70 }).map((_, i) => {
        const x = 170 + rand(i + seed, 1) * 740, y = Y0 - 100 + rand(i + seed, 2) * 1600;
        return <circle key={i} cx={x} cy={y} r={14 * Math.min(1, bloom * 2 - rand(i, 3))} fill={['#7a8ae8', '#e88ab8', '#c07ae8', '#5aa05a'][i % 4]} opacity={0.95} />;
      })}
      <path d={smooth(pts)} stroke={INK} strokeWidth={112} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={smooth(pts)} stroke={brick ? '#b4553e' : '#8a8a8a'} strokeWidth={96} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {brick && <path d={smooth(pts)} stroke="#9a4232" strokeWidth={96} fill="none" strokeDasharray="6 22" />}
    </g>
  );
};
const TopCar: React.FC<{ x: number; y: number; a: number; col?: string; s?: number }> = ({ x, y, a, col = '#2a2a2e', s = 1 }) => (
  <g transform={`translate(${x},${y}) rotate(${a}) scale(${s})`}>
    <rect x={-46} y={-24} width={92} height={48} rx={12} fill={col} stroke={INK} strokeWidth={5} />
    <rect x={-14} y={-18} width={34} height={36} rx={6} fill="#9fc4d8" stroke={INK} strokeWidth={3} />
  </g>
);
const OldCar: React.FC<{ x: number; y: number; s?: number; rot?: number; spin?: number; col?: string; driver?: React.ReactNode }> = ({ x, y, s = 1, rot = 0, spin = 0, col = '#2a2a30', driver }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    {driver}
    <path d="M-190,-60 L-190,-120 L-60,-120 L-60,-220 L70,-220 L80,-120 L200,-110 L210,-60Z" fill={col} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <rect x={-40} y={-200} width={90} height={70} fill="#9fc4d8" stroke={INK} strokeWidth={5} />
    <path d="M-210,-40 Q-160,-110 -110,-40 M110,-40 Q160,-110 210,-40" stroke={INK} strokeWidth={8} fill={col} />
    <rect x={190} y={-100} width={22} height={26} rx={6} fill="#fff6c8" stroke={INK} strokeWidth={4} />
    {[-150, 150].map((wx) => <g key={wx} transform={`translate(${wx},-30) rotate(${spin})`}><circle r={46} fill="#1a1a1e" stroke={INK} strokeWidth={6} /><circle r={20} fill="#c9a040" />{[0, 45, 90, 135].map((a) => <line key={a} x1={-40} x2={40} stroke="#888" strokeWidth={4} transform={`rotate(${a})`} />)}</g>)}
  </g>
);
const Hand: React.FC<{ x: number; y: number; s?: number; grip?: number }> = ({ x, y, s = 1, grip = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-70} y={40} width={140} height={400} fill="#5a5048" stroke={INK} strokeWidth={8} />
    <rect x={-80} y={30} width={160} height={40} fill="#f4f2ec" stroke={INK} strokeWidth={6} />
    <ellipse cx={0} cy={-20} rx={95} ry={85} fill="#f0c8a0" stroke={INK} strokeWidth={8} />
    {[-60, -20, 20, 60].map((fx, i) => <rect key={i} x={fx - 18} y={-150 + grip * 60} width={36} height={110 - grip * 50} rx={18} fill="#f0c8a0" stroke={INK} strokeWidth={7} />)}
    <rect x={-130} y={-60} width={36} height={90} rx={18} fill="#f0c8a0" stroke={INK} strokeWidth={7} transform={`rotate(${-30 + grip * 30},-112,30)`} />
  </g>
);
const SideHill: React.FC<{ ang: number; id: string; era?: number }> = ({ ang, id }) => (
  <g>
    <Sky id={`sh${id}`} top="#b8c8d0" bot="#efe6d0" hz={1400} />
    <path d="M-200,1500 Q300,1420 600,1460 T1300,1440 L1300,2200 L-200,2200Z" fill="#7a9aa8" opacity={0.6} />
    <g transform={`translate(540,1300) rotate(${-ang})`}>
      {Array.from({ length: 6 }).map((_, i) => <g key={i} transform={`translate(${-900 + i * 340},0) rotate(${ang})`}><rect x={-120} y={-420} width={240} height={420} fill={['#e8d8c0', '#d0b8a0', '#c8d0d8'][i % 3]} stroke={INK} strokeWidth={6} />{[0, 1].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={-90 + c * 110} y={-380 + r * 150} width={70} height={100} fill="#8ab0c8" stroke={INK} strokeWidth={4} />))}<path d="M-140,-420 L0,-500 L140,-420Z" fill="#8a4a3a" stroke={INK} strokeWidth={6} /></g>)}
      <rect x={-1400} y={0} width={2800} height={1400} fill="#6a6058" stroke={INK} strokeWidth={8} />
      {Array.from({ length: 40 }).map((_, i) => <rect key={i} x={-1400 + i * 70} y={6} width={60} height={24} rx={6} fill="#7a7068" />)}
    </g>
  </g>
);

const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => {
  const st = (i: number) => C.cutF[i];
  return [
    // 0  top-down: a giant hand bends the straight street into zigzags
    (lf, len) => {
      const g0 = C.Wd(0, 9) - st(0), g1 = C.Wd(0, 14) - st(0);
      const b = tw(lf, g0 + 4, g1 + 4, 0, 1, back);
      const hy = lf < g0 ? tw(lf, g0 - 20, g0, 2300, 1100, easeOut) : 1100 + tw(lf, g1 + 6, g1 + 20, 0, 1200, ease);
      return <Svg>
        <Cam z={tw(lf, 0, len, 0.95, 1.05)} y={980} f={lf}>
          <TopTown f={f} b={b} brick={false} />
          <TopCar x={540 + (zig(b)[3][0] - 540) * 0.2} y={600} a={90} />
          <Hand x={540 + (zig(b)[5][0] - 540)} y={hy} s={1.2} grip={lf >= g0 ? 1 : 0} />
          <Haze y={0} h={400} color="#fff" o={0.4} />
        </Cam>
        <Grade kind="warm" v={0.8} />
      </Svg>;
    },
    // 1  side profile: the 27% slope; a pedestrian loses his hat (lines 1–2)
    (lf, len) => {
      const hatT = C.Wd(2, 2) - st(1);
      const ang = 15.1;
      const k = tw(lf, C.Wd(2, 5) - st(1), C.Wd(2, 5) - st(1) + 12, 0, 1, easeOut);
      return <Svg>
        <Cam z={1.0} y={1050} f={lf}>
          <SideHill ang={ang} id="1" />
          <Toon f={f} x={tw(lf, 0, len, 480, 560)} y={1300 - (tw(lf, 0, len, 480, 560) - 540) * Math.tan(ang * Math.PI / 180)} s={2.2} rot={-12} pose={P({ lean: 22, fs: -40 + Math.sin(lf / 4) * 30, bs: 40 - Math.sin(lf / 4) * 30, fh: 30, bh: -20 })} face={{ brow: -0.5, sweat: true, open: 0.3 }} look={lf < hatT ? PED : { ...PED, hat: undefined }} />
          {lf >= hatT && <g transform={`translate(${520 - (lf - hatT) * 14},${1000 + (lf - hatT) * (lf - hatT) * 0.6 - (lf - hatT) * 8}) rotate(${(lf - hatT) * -25})`}><ellipse rx={50} ry={12} fill="#6a5a48" stroke={INK} strokeWidth={5} /><rect x={-28} y={-40} width={56} height={40} rx={8} fill="#6a5a48" stroke={INK} strokeWidth={5} /></g>}
          <g opacity={k}>
            <line x1={160} y1={1300 + 380 * Math.tan(ang * Math.PI / 180)} x2={1000} y2={1300 + 380 * Math.tan(ang * Math.PI / 180)} stroke="#fff" strokeWidth={6} strokeDasharray="20 14" />
            <path d={`M${160 + 260},${1300 + 380 * Math.tan(ang * Math.PI / 180)} A260,260 0 0 0 ${160 + 260 * Math.cos(ang * Math.PI / 180)},${1300 + 380 * Math.tan(ang * Math.PI / 180) - 260 * Math.sin(ang * Math.PI / 180)}`} stroke={MUSTARD} strokeWidth={10} fill="none" />
            <text x={480} y={1330} fontFamily={FONT} fontWeight={900} fontSize={70} fill={MUSTARD} stroke={INK} strokeWidth={8} paintOrder="stroke">27%</text>
          </g>
        </Cam>
        <Grade kind="warm" v={0.7} />
      </Svg>;
    },
    // 2  an old car chugs up, smokes, stalls
    (lf, len) => {
      const stall = C.Wd(3, 9) - st(2);
      const x = lf < stall ? tw(lf, 0, stall, 760, 560) : 560 + Math.sin(lf) * 2;
      const ang = 15.1, y = 1300 - (x - 540) * Math.tan(ang * Math.PI / 180);
      return <Svg>
        <Cam z={1.25} x={x - 40} y={y - 260} sh={lf > stall && lf < stall + 8 ? 8 : 0} f={lf}>
          <SideHill ang={ang} id="2" />
          <OldCar x={x} y={y} s={0.9} rot={-ang} spin={-x * 0.8}
            driver={<Toon f={f} x={0} y={-130} s={1.1} pose={P({ fs: 80, fe: 70 })} face={{ brow: 0.6, sweat: true, smile: -0.3 }} look={RES1} />} />
          <Smoke x={x - 200} y={y - 50} f={f} n={lf > stall ? 10 : 5} color={lf > stall ? '#4a4a4a' : '#9a9a9a'} o={0.7} />
        </Cam>
        <Grade kind="warm" v={0.7} />
      </Svg>;
    },
    // 3  downhill: rolling, brake yanked, eyes wide
    (lf, len) => {
      const x = tw(lf, 0, len, 380, 760, (t) => t * t);
      const ang = 15.1, y = 1300 - (x - 540) * Math.tan(ang * Math.PI / 180);
      return <Svg>
        <Cam z={1.5} x={x} y={y - 280} r={4} sh={6} f={lf}>
          <SideHill ang={ang} id="3" />
          <OldCar x={x} y={y} s={0.9} rot={-ang} spin={x * 0.8} col="#3a2a4a"
            driver={<Toon f={f} x={0} y={-130} s={1.1} pose={P({ fs: 150, fe: 20, bs: 160, be: 10, lean: -10 })} face={{ eyes: 'wide', open: 1, browUp: 1, sweat: true }} look={RES2} />} />
          {[0, 1, 2].map((k) => <line key={k} x1={x - 260 - k * 40} y1={y - 80 - k * 50} x2={x - 420 - k * 40} y2={y - 40 - k * 50} stroke="#fff" strokeWidth={8} opacity={0.6} />)}
        </Cam>
        <Grade kind="warm" v={0.7} />
      </Svg>;
    },
    // 4  1920s office: residents + engineer around a drafting table
    (lf, len) => {
      const idea = C.Wd(4, 10) - st(4);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.0, 1.15)} y={1080} f={lf}>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#c9b08a" />
          <rect x={-300} y={1400} width={1700} height={900} fill="#7a5a3a" />
          <g transform="translate(540,620)"><rect x={-260} y={-200} width={520} height={360} fill="#cfe0ea" stroke={INK} strokeWidth={10} /><path d="M-260,160 L-260,0 L260,-150 L260,160Z" fill="#9aa88a" /><path d="M-60,160 L-40,40 L60,10 L20,160Z" fill="#c9c0b0" /><line x1={0} y1={-200} x2={0} y2={160} stroke={INK} strokeWidth={8} /></g>
          <path d="M240,1300 L840,1300 L800,1360 L280,1360Z" fill="#a0783a" stroke={INK} strokeWidth={6} /><rect x={330} y={1240} width={420} height={60} fill="#4a7ab0" stroke={INK} strokeWidth={5} />
          <Toon f={f} x={540} y={1620} s={2.0} pose={idle(lf > idea ? POSE.point : POSE.stand, f)} face={{ eyes: lf > idea ? 'wide' : 'open', browUp: lf > idea ? 1 : 0, smile: lf > idea ? 0.7 : 0 }} look={ENG} />
          <Toon f={f} x={180} y={1680} s={1.9} pose={idle(POSE.crossed, f, 1)} face={{ brow: 0.2 }} look={RES1} />
          <Toon f={f} x={900} y={1680} s={1.9} pose={idle(POSE.handsHips, f, 2)} face={{ brow: -0.2 }} look={RES2} facing={-1} />
          {lf > idea && <g transform={`translate(540,${820}) scale(${tw(lf, idea, idea + 8, 0, 1, back)})`}><Glow x={0} y={0} r={140} o={0.8} color="#fff2a0" /><circle r={46} fill="#fff6a8" stroke={INK} strokeWidth={6} /><rect x={-20} y={40} width={40} height={30} fill="#aaa" stroke={INK} strokeWidth={5} /></g>}
        </Cam>
        <Grade kind="warm" v={0.6} />
      </Svg>;
    },
    // 5  blueprint: a zigzag drawn with a flourish
    (lf, len) => {
      const d0 = C.Wd(5, 5) - st(5);
      const p = tw(lf, d0, len - 4, 0, 1, ease);
      const pts = zig(1);
      const pen = along(pts, p);
      return <Svg bg="#1d4a7a">
        <Cam z={1.0} y={980} f={lf}>
          <rect x={-300} y={-300} width={1700} height={2600} fill="#1d4a7a" />
          {Array.from({ length: 40 }).map((_, i) => <line key={i} x1={-300 + i * 60} y1={-300} x2={-300 + i * 60} y2={2300} stroke="#3a6a9a" strokeWidth={2} />)}
          {Array.from({ length: 40 }).map((_, i) => <line key={'h' + i} x1={-300} y1={-300 + i * 60} x2={1400} y2={-300 + i * 60} stroke="#3a6a9a" strokeWidth={2} />)}
          <line x1={540} y1={60} x2={540} y2={1960} stroke="#cfe0f0" strokeWidth={8} strokeDasharray="30 20" opacity={tw(lf, d0, d0 + 10, 1, 0.3)} />
          {lf < d0 && <line x1={420} y1={900} x2={660} y2={1100} stroke="#ff7a7a" strokeWidth={12} opacity={tw(lf, 4, 10, 0, 1)} />}
          {lf < d0 && <line x1={660} y1={900} x2={420} y2={1100} stroke="#ff7a7a" strokeWidth={12} opacity={tw(lf, 4, 10, 0, 1)} />}
          <path d={smooth(pts)} stroke="#ffffff" strokeWidth={14} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
          <g transform={`translate(${pen[0]},${pen[1]}) rotate(30)`}><rect x={-12} y={-180} width={24} height={170} fill={MUSTARD} stroke={INK} strokeWidth={5} /><path d="M-12,-10 L12,-10 L0,10Z" fill="#333" /></g>
          <text x={900} y={1880} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={36} fill="#cfe0f0">LOMBARD ST. · 1922</text>
        </Cam>
      </Svg>;
    },
    // 6  blueprint → real street: drone follows the 8 switchbacks, counter 1→8
    (lf, len) => {
      const blue = tw(lf, 0, 10, 1, 0);
      const ticks = [7, 8, 9, 10, 12, 14, 16, 18].map((w) => C.Wd(6, w) - st(6));
      const n = ticks.filter((t) => lf >= t).length;
      const last = ticks[Math.max(0, n - 1)];
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.0, 1.35, ease)} y={tw(lf, 8, len, 980, 1500, ease)} f={lf}>
          <TopTown f={f} b={1} bloom={0} />
          {[0.2, 0.55].map((o, i) => { const [x, y, a] = along(zig(1), (lf / len) * 0.6 + o); return <TopCar key={i} x={x} y={y} a={a} col={['#2a2a30', '#5a2a2a'][i]} />; })}
          <rect x={-400} y={-400} width={1900} height={2800} fill="#1d4a7a" opacity={blue} />
          {blue > 0 && <path d={smooth(zig(1))} stroke="#fff" strokeWidth={14} fill="none" opacity={blue} />}
        </Cam>
        {n > 0 && <g transform={`translate(150,1600) scale(${tw(lf, last, last + 6, 1.4, 1, back)})`}><circle r={90} fill={MUSTARD} stroke={INK} strokeWidth={8} /><text y={36} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={110} fill={INK}>{n}</text></g>}
        <Grade kind="warm" v={0.5} />
      </Svg>;
    },
    // 7  diagram: same height, longer path → gentler slope
    (lf, len) => {
      const k = tw(lf, 6, len - 6, 0, 1, ease);
      const run = 300 + k * 260;
      return <Svg bg="#f4efe4">
        <rect x={0} y={0} width={1080} height={1920} fill="#f4efe4" />
        {Array.from({ length: 30 }).map((_, i) => <line key={i} x1={0} y1={i * 70} x2={1080} y2={i * 70} stroke="#e0d8c8" strokeWidth={2} />)}
        <g transform="translate(150,1060) scale(1.45)">
          <path d={`M0,0 L${run},0 L0,-260Z`} fill={k > 0.5 ? '#b8e0a8' : '#f0b0a0'} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          <line x1={-30} y1={0} x2={-30} y2={-260} stroke={INK} strokeWidth={5} strokeDasharray="12 8" />
          <text x={-50} y={-110} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={40} fill={INK} transform="rotate(-90,-50,-110)">SAME HEIGHT</text>
          <text x={run / 2} y={70} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={48} fill={INK}>{k > 0.5 ? 'LONGER ROAD' : 'STRAIGHT ROAD'}</text>
          <circle cx={run * 0.45} cy={-260 + 260 * 0.45} r={26} fill={k > 0.5 ? '#3a9a4a' : '#d0302a'} stroke={INK} strokeWidth={5} />
        </g>
        <text x={540} y={1640} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={120} fill={k > 0.5 ? '#3a8a3a' : '#c0302a'} stroke={INK} strokeWidth={4} paintOrder="stroke">{k > 0.5 ? '≈16%' : '≈27%'}</text>
      </Svg>;
    },
    // 8  the same old car now cruises the bends; driver relaxed, waving (line 7 end + "It worked.")
    (lf, len) => {
      const [x, y, a] = along(zig(1), tw(lf, 0, len, 0.25, 0.62));
      return <Svg>
        <Cam z={1.7} x={x} y={y + 80} f={lf}>
          <TopTown f={f} b={1} bloom={0.6} />
          <TopCar x={x} y={y} a={a} s={1.2} />
          <g transform={`translate(${x + 30},${y - 60})`}><circle r={18} fill="#f4f2ec" stroke={INK} strokeWidth={4} /><path d={`M0,0 l${16 + Math.sin(lf / 3) * 10},-30`} stroke={INK} strokeWidth={6} /></g>
        </Cam>
        <g transform="translate(540,1600)" opacity={tw(lf, C.Wd(7, 7) - st(8), C.Wd(7, 7) - st(8) + 6, 0, 1)}>
          <rect x={-300} y={-70} width={600} height={140} rx={30} fill="#fff" stroke={INK} strokeWidth={8} />
          <text y={30} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={84} fill={INK}>27% → <tspan fill="#3a9a4a">16%</tspan></text>
        </g>
        <Grade kind="day" v={0.4} />
      </Svg>;
    },
    // 9  timelapse 1920s → today: blooms, tourists, cars modernise
    (lf, len) => {
      const t = tw(lf, 0, len, 0, 1);
      const year = Math.round(1922 + t * 102);
      return <Svg>
        <Cam z={0.95} y={980} f={lf}>
          <TopTown f={f} b={1} bloom={t} />
          {Array.from({ length: 5 }).map((_, i) => { const [x, y, a] = along(zig(1), ((lf * 0.02 + i * 0.2) % 1)); return <TopCar key={i} x={x} y={y} a={a} col={t > 0.5 ? ['#e0303a', '#3a8ad0', '#f2f2f2', '#f2b632', '#2a2a30'][i] : '#2a2a30'} />; })}
          {Array.from({ length: Math.floor(t * 30) }).map((_, i) => <circle key={i} cx={130 + (i % 2) * 820 + rand(i, 1) * 30} cy={200 + rand(i, 2) * 1500} r={16} fill={['#e05a7a', '#3a9ad0', '#f2b632', '#5aa05a'][i % 4]} stroke={INK} strokeWidth={4} />)}
        </Cam>
        <g transform="translate(540,1600)"><rect x={-170} y={-60} width={340} height={120} rx={24} fill={INK} opacity={0.8} /><text y={30} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={86} fill="#fff">{year}</text></g>
        <Grade kind="warm" v={0.6 * (1 - t)} />
      </Svg>;
    },
    // 10 today: tourists at the top take selfies; cars snake down below
    (lf, len) => <Svg>
      <Cam z={tw(lf, 0, len, 1.05, 1.0)} y={1000} f={lf}>
        <g transform="translate(0,-200) scale(1)"><TopTown f={f} b={1} bloom={1} seed={2} />
          {Array.from({ length: 6 }).map((_, i) => { const [x, y, a] = along(zig(1), 0.15 + i * 0.12 + lf * 0.002); return <TopCar key={i} x={x} y={y} a={a} col={['#e0303a', '#3a8ad0', '#f2f2f2', '#f2b632', '#2a2a30', '#5aa05a'][i]} />; })}
        </g>
        <rect x={-300} y={1380} width={1700} height={900} fill="#cfc6b8" />
        <rect x={-300} y={1380} width={1700} height={20} fill="#a0988a" />
        {[[200, TOUR1, 1], [560, TOUR2, -1], [880, LOCAL, -1]].map(([x, lk, fc], i) => (
          <Toon key={i} f={f} x={x as number} y={1820} s={2.0} seed={i} facing={fc as number} pose={idle(P({ fs: 100, fe: 15 }), f, i)} face={{ smile: 1, eyes: 'happy' }} look={lk as Look}
            front={<rect x={-22} y={-36} width={44} height={72} rx={8} fill="#1a1a1e" stroke={INK} strokeWidth={4} />} />
        ))}
      </Cam>
      <Grade kind="day" v={0.4} />
    </Svg>,
    // 11 whip pan to the rival: Vermont St., a quiet local shrugs
    (lf, len) => {
      const wp = tw(lf, 0, 8, 1, 0, easeOut);
      const pts: [number, number][] = [[540, -200], [540, 200], [300, 420], [800, 640], [280, 860], [800, 1080], [300, 1300], [540, 1500], [540, 2200]];
      const [x, y, a] = along(pts, tw(lf, 8, len, 0.2, 0.6));
      return <Svg>
        <Cam z={1.0} x={540 + wp * 900} y={980} f={lf}>
          <rect x={-400} y={-400} width={2800} height={2800} fill="#a0b070" />
          {Array.from({ length: 8 }).map((_, i) => [0, 1].map((sd) => <rect key={`${i}${sd}`} x={sd ? 920 : -120} y={-100 + i * 280} width={280} height={180} fill={['#e8dcc8', '#c8c8b8', '#d8c8d0'][(i + sd) % 3]} stroke={INK} strokeWidth={6} />))}
          <path d={smooth(pts)} stroke={INK} strokeWidth={112} fill="none" strokeLinejoin="round" />
          <path d={smooth(pts)} stroke="#8a8a8a" strokeWidth={96} fill="none" strokeLinejoin="round" />
          <TopCar x={x} y={y} a={a} col="#5aa05a" />
          <rect x={-400} y={1400} width={2800} height={900} fill="#d0c8b8" />
          <Toon f={f} x={540} y={1840} s={2.3} pose={idle(POSE.shrug, f)} face={{ smile: 0.4, eyes: 'half', browUp: 0.6 }} look={LOCAL} />
        </Cam>
        <Grade kind="day" v={0.4} />
      </Svg>;
    },
  ];
};

export const V07: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v07" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 1)} f1={s(1)} text={'SAN FRANCISCO · **1922**'} />
      <TopText f={f} f0={C.Wd(1, 3)} f1={C.Wd(2, 0)} text={'**LOMBARD** STREET'} />
      <TopText f={f} f0={C.Wd(2, 5)} f1={s(2)} text={'**27%** SLOPE'} />
      <TopText f={f} f0={s(3)} f1={s(4)} text={'TOO **STEEP**'} />
      <TopText f={f} f0={C.Wd(5, 5)} f1={s(6)} text={'MAKE THE ROAD **LONGER**'} />
      <TopText f={f} f0={C.Wd(6, 10)} f1={s(7)} text={'**8** SWITCHBACKS'} />
      <TopText f={f} f0={s(7) + 4} f1={s(8)} text={'LONGER = **GENTLER**'} />
      <TopText f={f} f0={C.Wd(8, 0)} f1={s(9)} text={'IT **WORKED**'} />
      <TopText f={f} f0={C.Wd(9, 5)} f1={s(10)} text={'ONE OF THE MOST **FAMOUS** STREETS ON EARTH'} size={62} />
      <TopText f={f} f0={C.Wd(10, 1)} f1={s(11)} text={'**MILLIONS** OF VISITORS'} />
      <TopText f={f} f0={C.Wd(11, 3)} text={'THE RIVAL: **VERMONT ST.**'} />
    </Short>
  );
};
