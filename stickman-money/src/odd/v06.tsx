import React from 'react';
import { useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v06.json';
import SPEC from '../../script/odd/v06.json';
import { POSE, idle } from '../rig/motion';
import { P, Look } from '../rig/Stickman';
import {
  INK, MUSTARD, tw, ease, easeOut, back, noise, rand, clock, runShots, Svg, Cam, Grade, Glow,
  Sky, Ground, Haze, Ridge, Motes, RainFx, Toon, TopText, Chip, Short, TLData, Spec,
} from './kit';

const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V06_FRAMES = C.FR;

const SKIN = '#8a5a3a';
const YAC: Look = { hat: 'kufi', capColor: '#f4f2ec', robe: '#f4f2ec', beard: '#3a2a20', skin: SKIN };
const YAC_OLD: Look = { ...YAC, beard: '#e8e8e8' };
const V1: Look = { hair: 'none', hat: 'kufi', capColor: '#c98a2a', robe: '#c98a2a', skin: '#6a4028' };
const V2: Look = { hair: 'none', robe: '#3a4a8a', skin: '#7a4a2e', moustache: '#2a1a10' };
const V3: Look = { hair: 'bun', robe: '#3f7a4a', skin: '#8a5634' };
const KID: Look = { hair: 'ponytail', body: '#c0504a', skin: '#7a4a2e' };

// ---------------------------------------------------------------- sets
const Desert: React.FC<{ f: number; hz?: number; id: string; green?: number; dusk?: boolean }> = ({ f, hz = 1000, id, green = 0, dusk }) => (
  <g>
    <Sky id={`ds${id}`} top={dusk ? '#5a3a6e' : '#f6efd8'} bot={dusk ? '#ff9a5a' : '#fff8e6'} hz={hz} sun={dusk ? [300, hz - 80, 100] : [800, 260, 90]} sunColor={dusk ? '#ffd27a' : '#ffffff'} />
    <Ridge y={hz} amp={30} color={dusk ? '#8a4a3a' : '#d9a066'} seed={7} />
    <Ground id={`dg${id}`} hz={hz} far={green > 0.5 ? '#9a9a4a' : '#e0a060'} near={green > 0.5 ? '#6a8a3a' : '#c47a3a'} />
    {green < 0.5 && Array.from({ length: 22 }).map((_, i) => {
      const y = hz + 40 + rand(i, 3) * 1000, x = rand(i, 4) * 1080, sc = 0.4 + (y - hz) / 900;
      return <path key={i} d={`M${x},${y} l${30 * sc},${8 * sc} l${20 * sc},${-10 * sc} l${40 * sc},${6 * sc} M${x + 30 * sc},${y + 8 * sc} l${-6 * sc},${22 * sc}`} stroke="#8a4a22" strokeWidth={3 + sc * 2} fill="none" opacity={0.7} />;
    })}
    {!dusk && green < 0.5 && <Haze y={hz - 60} h={160} color="#fff" o={0.35 + Math.sin(f / 9) * 0.05} />}
  </g>
);
const Hoe: React.FC<{ a?: number }> = ({ a = 0 }) => (
  <g transform={`rotate(${a})`}><line x1={0} y1={0} x2={0} y2={-120} stroke="#6b4a2c" strokeWidth={10} strokeLinecap="round" /><path d="M-6,-120 L50,-110 L46,-90 Z" fill="#9aa0a8" stroke={INK} strokeWidth={4} /></g>
);
const Dust: React.FC<{ x: number; y: number; lf: number; at: number; s?: number }> = ({ x, y, lf, at, s = 1 }) => {
  const t = (lf - at) / 14; if (t < 0 || t > 1) return null;
  return <g opacity={1 - t}>{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={x + (k - 2) * 30 * t * s * 2} cy={y - t * 50 * s - (k % 2) * 20 * s} r={(18 + k * 4) * s * (0.6 + t)} fill="#e8c090" />)}</g>;
};
const Tree: React.FC<{ x: number; y: number; s?: number; g?: number; seed?: number; f?: number }> = ({ x, y, s = 1, g = 1, seed = 0, f = 0 }) => g <= 0 ? null : (
  <g transform={`translate(${x},${y}) scale(${s * g})`}>
    <path d="M0,0 Q-6,-80 4,-170" stroke="#6b4a2c" strokeWidth={22} fill="none" strokeLinecap="round" />
    {[0, 1, 2, 3].map((k) => <circle key={k} cx={(k - 1.5) * 50 + noise(f / 40, k + seed) * 6} cy={-190 - (k % 2) * 40} r={70 + rand(seed, k) * 20} fill={['#3f8a3a', '#4f9a3a', '#2f7a32', '#5aa040'][(k + seed) % 4]} stroke={INK} strokeWidth={5} />)}
  </g>
);
// perspective grid of pits (rows recede to the horizon)
const PITS = (() => {
  const out: { x: number; y: number; s: number; i: number }[] = [];
  let i = 0;
  for (let r = 0; r < 5; r++) {
    const y = 1080 + r * r * 34 + r * 110, s = 0.45 + r * 0.25, n = 5 - (r > 2 ? 1 : 0);
    for (let c = 0; c < n; c++) out.push({ x: 540 + (c - (n - 1) / 2) * 260 * s * 1.15, y, s, i: i++ });
  }
  return out;
})();
const Pit: React.FC<{ x: number; y: number; s: number; p?: number; manure?: number; water?: number; f?: number }> = ({ x, y, s, p = 1, manure = 0, water = 0, f = 0 }) => p <= 0 ? null : (
  <g transform={`translate(${x},${y}) scale(${s * p})`}>
    <ellipse rx={110} ry={44} fill="#7a3e1a" stroke={INK} strokeWidth={6 / s} />
    <ellipse cy={6} rx={92} ry={34} fill="#4a2410" />
    {manure > 0 && <ellipse cy={10} rx={70 * manure} ry={22 * manure} fill="#3a2a14" />}
    {water > 0 && <><ellipse cy={6} rx={92 * water} ry={34 * water} fill="#5ab0e0" opacity={0.9} /><ellipse cx={-30} cy={-4} rx={30 * water} ry={6 * water} fill="#fff" opacity={0.5 + Math.sin(f / 5 + x) * 0.3} /></>}
    <path d="M-120,-10 Q-60,-60 0,-58 Q60,-60 120,-10" stroke="#b06a34" strokeWidth={10} fill="none" />
  </g>
);
const Termite: React.FC<{ x: number; y: number; a: number; f: number }> = ({ x, y, a, f }) => (
  <g transform={`translate(${x},${y}) rotate(${a}) scale(2)`}>
    {[-1, 0, 1].map((k) => <line key={k} x1={k * 14} y1={0} x2={k * 14 + Math.sin(f / 2 + k) * 4} y2={16} stroke={INK} strokeWidth={3} />)}
    {[-1, 0, 1].map((k) => <line key={'b' + k} x1={k * 14} y1={0} x2={k * 14 - Math.sin(f / 2 + k) * 4} y2={-16} stroke={INK} strokeWidth={3} />)}
    <ellipse cx={-14} rx={20} ry={11} fill="#f4e4c0" stroke={INK} strokeWidth={3} />
    <ellipse cx={10} rx={14} ry={10} fill="#f4e4c0" stroke={INK} strokeWidth={3} />
    <circle cx={28} r={10} fill="#d08a3a" stroke={INK} strokeWidth={3} />
    <circle cx={32} cy={-3} r={2.5} fill={INK} />
  </g>
);
const Cart: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-120} y={-110} width={240} height={70} fill="#8a5a30" stroke={INK} strokeWidth={6} />
    <path d="M-100,-110 Q-60,-170 0,-150 Q50,-180 100,-110" fill="#c9a070" stroke={INK} strokeWidth={5} />
    <line x1={120} y1={-70} x2={230} y2={-60} stroke="#6b4a2c" strokeWidth={10} />
    <g transform={`translate(0,-30) rotate(${f * 3})`}><circle r={40} fill="none" stroke={INK} strokeWidth={8} />{[0, 60, 120].map((a) => <line key={a} x1={-40} x2={40} stroke={INK} strokeWidth={5} transform={`rotate(${a})`} />)}</g>
  </g>
);

const shots = (f: number): ((lf: number, len: number) => JSX.Element)[] => {
  const st = (i: number) => C.cutF[i];
  return [
    // 0  wide plain → snap to medium on "holes": hoe bounces off the crust
    (lf, len) => {
      const snap = C.Wd(0, 9) - st(0);
      const z = lf < snap ? tw(lf, 0, snap, 0.75, 0.85) : tw(lf, snap, snap + 6, 1.7, 1.85, easeOut) + tw(lf, snap + 6, len, 0, 0.1);
      const hits = [9, 13, 16].map((w) => C.Wd(0, w) - st(0));
      const last = hits.filter((h) => lf >= h).pop() ?? -100;
      const sw = lf - last < 8 ? tw(lf - last, 0, 8, -10, -110, easeOut) : -110 + Math.min(1, (lf - last - 8) / 10) * 100;
      return <Svg>
        <Cam z={z} y={lf < snap ? 1100 : 1180} x={540} f={lf}>
          <Desert f={f} id="0" hz={1000} />
          <Toon f={f} x={540} y={1420} s={2.2} pose={P({ fs: -sw, fe: 20, bs: -sw - 10, be: 30, lean: sw > -60 ? 10 : 0 })} face={{ smile: 0.6 }} look={YAC}
            front={<Hoe a={180} />} />
          {hits.map((h, i) => <Dust key={i} x={680} y={1420} lf={lf} at={h} />)}
          {hits.filter((h) => lf >= h).map((_, i) => <ellipse key={i} cx={640 + i * 50} cy={1430} rx={34} ry={10} fill="#7a3e1a" />)}
        </Cam>
        <Grade kind="warm" v={0.6} />
      </Svg>;
    },
    // 1  neighbors under a dead tree: finger twirl
    (lf) => <Svg>
      <Cam z={1.25} y={1050} f={lf}>
        <Desert f={f} id="1" hz={1050} />
        {[0, 1, 2].map((k) => <rect key={k} x={-80 + k * 200} y={850} width={170} height={200} fill="#b07a4a" stroke={INK} strokeWidth={6} />)}
        <path d="M820,1250 Q800,1000 840,820 M830,950 Q900,880 960,880 M825,1020 Q760,960 700,970" stroke="#5a3a20" strokeWidth={22} fill="none" strokeLinecap="round" />
        <Toon f={f} x={420} y={1150} s={0.8} pose={P({ fs: 130 + Math.sin(f / 3) * 40, fe: 20 })} look={YAC} front={<Hoe a={180} />} opacity={0.75} />
        <Toon f={f} x={300} y={1500} s={2.3} pose={idle(P({ fs: 170, fe: 150 + Math.sin(lf / 2) * 25 }), f)} face={{ eyes: 'half', smile: 0.4, look: [-2, 0] }} look={V1} facing={-1} />
        <Toon f={f} x={720} y={1520} s={2.3} pose={idle(POSE.crossed, f, 2)} rot={Math.sin(lf / 4) * 3} face={{ brow: 0.3, smile: -0.4 }} look={V2} facing={-1} />
      </Cam>
      <Grade kind="warm" v={0.6} />
    </Svg>,
    // 2  hand on the crust; land drains from green to brown
    (lf, len) => {
      const g = 1 - tw(lf, 0, len * 0.6, 0, 1);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.6, 1.1, ease)} y={1150} f={lf}>
          <Desert f={f} id="2" hz={950} green={g} />
          {g > 0.05 && Array.from({ length: 30 }).map((_, i) => <path key={i} d={`M${rand(i, 1) * 1080},${1000 + rand(i, 2) * 800} q6,-40 0,-70`} stroke="#4f9a3a" strokeWidth={8} fill="none" opacity={g} />)}
          <Toon f={f} x={540} y={1500} s={2.4} pose={P({ y: 120, lean: 25, fs: 40, fe: 30, bs: 20, be: 40, head: 15 })} face={{ brow: -0.7, eyes: 'half', smile: -0.3, look: [0, 2] }} look={YAC} />
        </Cam>
        <Grade kind="warm" v={0.7} />
      </Svg>;
    },
    // 3  rain sheets across the crust and runs off
    (lf) => <Svg>
      <Cam z={1.1} x={tw(lf, 0, 70, 480, 640)} y={1100} f={lf}>
        <Sky id="r3" top="#6a7484" bot="#b8bec6" hz={1000} />
        <Ridge y={1000} amp={30} color="#8a6a50" seed={7} />
        <Ground id="r3g" hz={1000} far="#b07a4a" near="#9a5a2a" />
        {Array.from({ length: 9 }).map((_, i) => {
          const y = 1100 + i * 90, ph = (lf * (8 + i) + i * 140) % 1500;
          return <path key={i} d={`M${ph - 400},${y} q100,-10 200,0 t200,0`} stroke="#9ac0d8" strokeWidth={10 + i} fill="none" opacity={0.8} strokeLinecap="round" />;
        })}
        <Toon f={f} x={240} y={1300} s={1.9} pose={idle(POSE.stand, f)} face={{ brow: -0.6, smile: -0.3, look: [3, 1] }} look={YAC} />
      </Cam>
      <RainFx f={f} n={150} o={0.5} ang={14} />
      <Grade kind="cold" v={0.4} />
    </Svg>,
    // 4  a family leaves with a cart; the child looks back
    (lf) => <Svg>
      <Cam z={1.0} y={1000} f={lf}>
        <Desert f={f} id="4" hz={1000} dusk />
        {[0, 1].map((k) => <rect key={k} x={-40 + k * 220} y={820} width={170} height={180} fill="#8a5a3a" stroke={INK} strokeWidth={6} />)}
        <Cart x={620 + lf * 1.6} y={1360} s={1.0} f={lf} />
        <Toon f={f} x={880 + lf * 1.6} y={1360} s={1.5} pose={idle(P({ fs: -60, fe: 10, lean: 8 }), f)} look={V2} />
        <Toon f={f} x={420 + lf * 1.6} y={1380} s={1.4} pose={idle(POSE.stand, f, 1)} look={V3} />
        <Toon f={f} x={300 + lf * 1.4} y={1400} s={1.0} pose={idle(POSE.stand, f, 2)} face={{ eyes: 'open', smile: -0.3, brow: -0.5 }} look={KID} facing={lf > 25 ? -1 : 1} />
        <Motes f={f} n={30} color="#ffd0a0" />
      </Cam>
      <Grade kind="dusk" v={0.6} />
    </Svg>,
    // 5  zaï pits pop in one by one; manure goes in (lines 5–6)
    (lf, len) => {
      const t0 = C.Wd(5, 7) - st(5), t1 = C.Wd(6, 6) - st(5), t2 = C.Wd(6, 8) - st(5);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.0, 1.1)} y={1150} f={lf}>
          <Desert f={f} id="5" hz={880} />
          {PITS.map((p) => {
            const at = t0 + p.i * 2;
            const big = lf > t1 ? tw(lf, t1, t1 + 8, 1, 1.3, back) : 1;
            return <Pit key={p.i} x={p.x} y={p.y} s={p.s * big} p={tw(lf, at, at + 6, 0, 1, back)} manure={tw(lf, t2 + p.i, t2 + p.i + 5, 0, 1, back)} />;
          })}
          <Toon f={f} x={tw(lf, 0, len, 160, 260)} y={1820} s={2.1} pose={idle(lf > t2 ? P({ fs: 70, fe: 20 }) : POSE.proud, f)} face={{ smile: 0.7, eyes: lf > t2 ? 'happy' : 'open' }} look={YAC} />
        </Cam>
        <Grade kind="warm" v={0.4} />
      </Svg>;
    },
    // 6  match cut into the cross-section: termites tunnel (lines 7–8)
    (lf, len) => {
      const tun = tw(lf, 6, len * 0.8, 0, 1);
      const paths = ['M540,620 C500,800 380,860 300,1100 S260,1400 220,1600', 'M560,620 C600,820 760,880 780,1100 S900,1350 860,1600', 'M540,640 C540,900 520,1100 560,1400', 'M300,1100 C200,1200 120,1260 60,1300', 'M780,1100 C880,1150 960,1200 1040,1180'];
      return <Svg bg="#2a1608">
        <Cam z={1.0} y={tw(lf, 0, len, 820, 1150, ease)} f={lf}>
          <Sky id="x6" top="#f6efd8" bot="#fff8e6" hz={520} />
          <rect x={-300} y={520} width={1700} height={1800} fill="#a0582a" />
          {Array.from({ length: 50 }).map((_, i) => <circle key={i} cx={rand(i, 1) * 1080} cy={560 + rand(i, 2) * 1500} r={4 + rand(i, 3) * 12} fill="#7a3e1a" />)}
          <path d="M360,520 Q540,700 720,520Z" fill="#4a2410" stroke={INK} strokeWidth={6} />
          <path d="M410,540 Q540,660 670,540Z" fill="#3a2a14" />
          <Glow x={540} y={900} r={600} o={0.35} color="#ffb060" />
          {paths.map((d, i) => <path key={i} d={d} stroke="#2a1006" strokeWidth={40} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, tun * 1.6 - i * 0.15)} />)}
          {Array.from({ length: 7 }).map((_, i) => {
            const t = ((lf * 0.012 + i * 0.14) % 1);
            const x = 540 + Math.sin(t * 6 + i) * (120 + i * 30), y = 600 + t * 900;
            return <Termite key={i} x={x} y={y} a={70 + Math.cos(t * 6 + i) * 40} f={f + i * 3} />;
          })}
        </Cam>
        <Grade kind="warm" v={0.4} />
      </Svg>;
    },
    // 7  the rain comes: every pit fills; arms open, laughing
    (lf, len) => {
      const fill = (i: number) => tw(lf, C.Wd(9, 6) - st(7) + i * 2, C.Wd(9, 6) - st(7) + i * 2 + 10, 0, 1, easeOut);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.1, 0.95)} y={1150} f={lf}>
          <Sky id="r7" top="#6a7a8c" bot="#c8ced4" hz={880} />
          <Ridge y={880} amp={30} color="#8a6a50" seed={7} />
          <Ground id="r7g" hz={880} far="#b07a4a" near="#9a5a2a" />
          {PITS.map((p) => <Pit key={p.i} x={p.x} y={p.y} s={p.s * 1.3} manure={1} water={fill(p.i)} f={f} />)}
          <Toon f={f} x={540} y={1800} s={2.2} pose={P({ fs: 150 + Math.sin(lf / 5) * 8, fe: 10, bs: 150 - Math.sin(lf / 5) * 8, be: 10, head: -12 })} face={{ eyes: 'happy', smile: 1, open: 0.5 }} look={YAC} />
        </Cam>
        <RainFx f={f} n={170} o={0.55} ang={8} />
        <Grade kind="cold" v={0.25} />
      </Svg>;
    },
    // 8  timelapse: seeds sprout, then trees
    (lf, len) => {
      const tr = C.Wd(10, 2) - st(8);
      return <Svg>
        <Cam z={tw(lf, 0, len, 1.0, 1.12)} y={1150} f={lf}>
          <Desert f={f} id="8" hz={880} green={tw(lf, tr, len, 0, 1)} />
          {PITS.map((p) => <g key={p.i}><Pit x={p.x} y={p.y} s={p.s * 1.3} manure={1} />
            <g transform={`translate(${p.x},${p.y}) scale(${p.s * tw(lf, p.i, p.i + 10, 0, 1, back)})`}><path d="M0,0 q-4,-30 0,-50" stroke="#3f8a3a" strokeWidth={8} fill="none" /><ellipse cx={-14} cy={-50} rx={16} ry={8} fill="#5aa040" /><ellipse cx={14} cy={-56} rx={16} ry={8} fill="#5aa040" /></g>
          </g>)}
          {PITS.slice().reverse().map((p) => <Tree key={'t' + p.i} x={p.x} y={p.y} s={p.s * 1.2} g={tw(lf, tr + p.i * 1.5, tr + p.i * 1.5 + 14, 0, 1, back)} seed={p.i} f={f} />)}
        </Cam>
        <Grade kind="day" v={0.4} />
      </Svg>;
    },
    // 9  year after year: he walks under his canopy, beard turning grey
    (lf, len) => {
      const age = tw(lf, 0, len, 0, 1);
      return <Svg>
        <Cam z={1.2} y={1050} f={lf}>
          <Sky id="f9" top="#8ac0e8" bot="#e8f4d0" hz={1150} />
          <Ground id="f9g" hz={1150} far="#7a9a3a" near="#4a7a2a" />
          {[[-40, 1260, 2.2], [260, 1200, 1.6], [700, 1190, 1.5], [1080, 1280, 2.4], [480, 1170, 1.1]].map(([x, y, s], i) => <Tree key={i} x={x} y={y} s={s} seed={i + 3} f={f} />)}
          <Motes f={f} n={25} color="#fff6c8" />
          <Toon f={f} x={tw(lf, 0, len, 320, 720)} y={1560 + Math.abs(Math.sin(lf / 5)) * -8} s={2.2} pose={P({ fs: Math.sin(lf / 5) * 30, bs: -Math.sin(lf / 5) * 30, fh: Math.sin(lf / 5) * 25, bh: -Math.sin(lf / 5) * 25 })} face={{ smile: 0.6 }}
            look={age > 0.5 ? YAC_OLD : YAC} front={<Hoe a={160} />} />
          {[0, 1, 2].map((k) => <path key={k} transform={`translate(${200 + k * 300 + Math.sin(f / 10 + k) * 40},${500 + k * 60})`} d={`M-20,0 q10,${-10 + Math.sin(f / 2 + k) * 8} 20,0 q10,${-10 + Math.sin(f / 2 + k) * 8} 20,0`} stroke={INK} strokeWidth={5} fill="none" />)}
        </Cam>
        <Grade kind="warm" v={0.4} />
      </Svg>;
    },
    // 10 drone pull-up: the forest island in the barren plain
    (lf, len) => {
      const z = tw(lf, 0, len, 1.8, 0.85, ease);
      return <Svg>
        <Cam z={z} y={1100} f={lf}>
          <Desert f={f} id="10" hz={620} />
          <ellipse cx={540} cy={1200} rx={560} ry={300} fill="#3f7a2a" stroke="#2a5a1a" strokeWidth={10} />
          {Array.from({ length: 60 }).map((_, i) => {
            const a = rand(i, 1) * Math.PI * 2, r = Math.sqrt(rand(i, 2));
            const x = 540 + Math.cos(a) * r * 500, y = 1200 + Math.sin(a) * r * 260;
            return { x, y, i };
          }).sort((a, b) => a.y - b.y).map(({ x, y, i }) => <Tree key={i} x={x} y={y + 60} s={0.45 + (y - 900) / 2000} seed={i} f={f} />)}
        </Cam>
        <Grade kind="gold" v={0.5} />
      </Svg>;
    },
    // 11 workshop: he demonstrates a pit; the two skeptics take notes
    (lf) => <Svg>
      <Cam z={1.08} x={540 + Math.sin(lf / 40) * 30} y={1080} f={lf}>
        <Sky id="w11" top="#8ac0e8" bot="#e8f4d0" hz={1000} />
        <Ground id="w11g" hz={1000} far="#8a9a4a" near="#6a7a3a" />
        {[[-60, 1100, 2.4], [1140, 1100, 2.6]].map(([x, y, s], i) => <Tree key={i} x={x} y={y} s={s} seed={i + 8} f={f} />)}
        <Pit x={540} y={1380} s={1.4} manure={1} />
        <Toon f={f} x={540} y={1240} s={1.9} pose={idle(P({ fs: 60 + Math.sin(lf / 6) * 20, fe: 30, bs: -20 }), f)} face={{ smile: 0.6, talk: true }} look={YAC_OLD} />
        {[[160, 1520, V1, 1, true], [920, 1520, V2, -1, true], [330, 1700, V3, 1, false], [760, 1720, KID, -1, false]].map(([x, y, lk, fc, notes], i) => (
          <Toon key={i} f={f} x={x as number} y={y as number} s={2.0} seed={i} facing={fc as number} pose={idle(notes ? P({ fs: 70, fe: 80 + Math.sin(lf / 2 + i) * 15, bs: 60, be: 70 }) : POSE.stand, f, i)}
            rot={Math.sin(lf / 8 + i) * 2} face={{ smile: 0.4, look: [(fc as number) * 2, 1] }} look={lk as Look}
            front={notes ? <rect x={-24} y={-18} width={48} height={36} rx={4} fill="#fff" stroke={INK} strokeWidth={4} /> : null} />
        ))}
      </Cam>
      <Grade kind="warm" v={0.3} />
    </Svg>,
    // 12 a single drop falls into a pit; pull back to the forest at sunset
    (lf, len) => {
      const drop = C.Wd(14, 7) - st(12);
      const z = tw(lf, drop + 8, len, 2.4, 1.0, ease);
      return <Svg>
        <Cam z={lf < drop + 8 ? 2.4 : z} y={tw(lf, drop + 8, len, 1300, 1050, ease)} f={lf}>
          <Desert f={f} id="12" hz={900} dusk green={1} />
          {[[100, 1150, 1.4], [320, 1080, 1.0], [800, 1100, 1.2], [1000, 1180, 1.6]].map(([x, y, s], i) => <Tree key={i} x={x} y={y} s={s} seed={i + 2} f={f} />)}
          <Pit x={540} y={1300} s={1.2} manure={1} water={1} f={f} />
          <Tree x={680} y={1290} s={1.0} seed={9} f={f} />
          {lf < drop && <ellipse cx={520} cy={tw(lf, drop - 18, drop, 700, 1300, (t) => t * t)} rx={8} ry={14} fill="#bfe4ff" stroke={INK} strokeWidth={2} />}
          {lf >= drop && [0, 1, 2].map((k) => { const t = (lf - drop - k * 5) / 25; return t > 0 && t < 1 ? <ellipse key={k} cx={520} cy={1306} rx={10 + t * 80} ry={3 + t * 28} fill="none" stroke="#fff" strokeWidth={3} opacity={1 - t} /> : null; })}
          <Motes f={f} n={20} color="#ffe0a0" />
        </Cam>
        <Grade kind="dusk" v={0.6} />
      </Svg>;
    },
  ];
};

export const V06: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  return (
    <Short f={f} vid="v06" tl={tl} spec={spec}>
      {runShots(f, C.cutF, shots(f), C.FR)}
      <TopText f={f} f0={C.Wd(0, 3)} f1={s(1)} text={'BURKINA FASO · **1980s**'} />
      <TopText f={f} f0={s(1) + 4} f1={s(2)} text={'"HE\'S **CRAZY**"'} />
      <TopText f={f} f0={s(2) + 4} f1={s(3)} text={'YACOUBA SAWADOGO'} />
      <Chip f={f} f0={s(0)} f1={s(5)} text="Stylized depiction" />
      <TopText f={f} f0={C.Wd(3, 6)} f1={s(4)} text={'THE RAIN **RAN AWAY**'} />
      <TopText f={f} f0={C.Wd(5, 7)} f1={C.Wd(6, 6)} text={'**ZAÏ** PITS'} />
      <TopText f={f} f0={C.Wd(6, 6)} f1={s(6)} text={'BIGGER + **MANURE**'} />
      <TopText f={f} f0={C.Wd(8, 1)} f1={s(7)} text={'**TERMITES** = TINY PLOWS'} />
      <TopText f={f} f0={C.Wd(9, 6)} f1={s(8)} text={'EVERY PIT = A **CUP**'} />
      <TopText f={f} f0={C.Wd(12, 5)} f1={s(11)} text={'≈ **40 HECTARES** OF FOREST'} />
      <TopText f={f} f0={C.Wd(13, 6)} f1={s(12)} text={'TAUGHT ACROSS THE **SAHEL**'} />
      <TopText f={f} f0={C.Wd(14, 7)} text={'HE GAVE THE RAIN **SOMEWHERE TO STAY**'} size={66} />
      <TopText f={f} f0={C.FR - 75} y={1600} size={40} text={'YACOUBA SAWADOGO · 1946–2023'} />
    </Short>
  );
};
