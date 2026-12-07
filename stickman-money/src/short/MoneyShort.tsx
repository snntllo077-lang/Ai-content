import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { tw, keys, ease, easeOut, easeIn, back, noise, rand, shot } from '../lib/anim';
import { Stickman, P, Look, Face } from '../rig/Stickman';
import { POSE, walker, idle, run, poseKeys, talkGesture } from '../rig/motion';
import { FONT } from '../world/World';
import STL from '../generated/short_timeline.json';
import meta from '../generated/short_meta.json';
import {
  W, H, INK, PAL, Sky, Clouds, GodRays, Road, Hills, BigTree, Fence, GrassTufts, HappySign, HighwaySign, Marquee,
  Mansion, Yacht, Sea, Store, SportsCar, LawnChair, CreditCard, Scissors, MoneyRain, Confetti, Rain, Boxes,
} from './Sets';

// ------------------------------------------------------------------ timing (all keyed to the narration)
type Word = { w: string; t0: number; t1: number };
type Ln = { text: string; t0: number; t1: number; words: Word[] };
const TLS = STL as { duration: number; lines: Ln[] };
export const SHORT_FRAMES = Math.round(TLS.duration * 30);
const L = (i: number) => Math.round(TLS.lines[i].t0 * 30);
const E = (i: number) => Math.round(TLS.lines[i].t1 * 30);
const Wd = (i: number, k: number) => Math.round(TLS.lines[i].words[Math.min(k, TLS.lines[i].words.length - 1)].t0 * 30);

// ------------------------------------------------------------------ characters (toon look: big white heads, colored oval bodies)
const SAM: Look = { hair: 'tuft', body: '#277c66', headScale: 1.4 };
const SAM_RICH: Look = { ...SAM, shades: true, chain: true };
const LEO: Look = { hat: 'trucker', capColor: '#d23a3a', body: '#e08a2e', headScale: 1.4 };
const LEO_RICH: Look = { ...LEO, shades: true, chain: true };
const MIA: Look = { hair: 'ponytail', body: '#7d4f9e', headScale: 1.4 };

// ------------------------------------------------------------------ camera
const Cam: React.FC<{ z?: number; x?: number; y?: number; r?: number; sh?: number; f?: number; children: React.ReactNode }> = ({ z = 1, x = 540, y = 960, r = 0, sh = 0, f = 0, children }) => (
  <g transform={`translate(${540 + noise(f * 0.8, 1) * sh},${960 + noise(f * 0.8, 7) * sh}) rotate(${r}) scale(${z}) translate(${-x},${-y})`}>{children}</g>
);
const Svg: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = '#000' }) => (
  <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: 'absolute', inset: 0, background: bg }}>{children}</svg>
);
const Grade: React.FC<{ kind: 'day' | 'warm' | 'dusk' | 'night' | 'rage' | 'blown' | 'interior' }> = ({ kind }) => {
  const g = {
    day: ['#fff5d6', 0.06, 0.35], warm: ['#ffb54a', 0.12, 0.4], dusk: ['#ff7a4a', 0.14, 0.55], night: ['#0a1430', 0.25, 0.8],
    rage: ['#ff1a1a', 0.22, 0.6], blown: ['#ffffff', 0.18, 0.2], interior: ['#a9c4ff', 0.08, 0.5],
  }[kind] as [string, number, number];
  return (
    <g pointerEvents="none">
      <defs><radialGradient id={`vig${kind}`} cx="50%" cy="48%" r="75%"><stop offset="0.55" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={g[2]} /></radialGradient></defs>
      <rect width={W} height={H} fill={g[0]} opacity={g[1]} style={{ mixBlendMode: 'soft-light' as any }} />
      <rect width={W} height={H} fill={`url(#vig${kind})`} />
    </g>
  );
};
const pop = (f: number, f0: number, len = 10) => tw(f, f0, f0 + len, 0, 1, back);

// ------------------------------------------------------------------ reusable environments
const DayRoad: React.FC<{ f: number; hz?: number; travel?: number; tree?: [number, number, number]; sun?: [number, number]; fields?: 'wheat' | 'grass' }> = ({ f, hz = 820, travel = 0, tree, sun = [820, 260], fields = 'wheat' }) => (
  <g>
    <Sky id="d" hz={hz} sun={sun} />
    <Clouds f={f} y={hz - 520} n={6} />
    <Hills hz={hz} />
    <Road hz={hz} travel={travel} fields={fields} />
    {tree && <BigTree x={tree[0]} y={tree[1]} s={tree[2]} f={f} />}
  </g>
);

const Sam: React.FC<{ f: number; x: number; y: number; s?: number; pose: any; face?: Face; look?: Look; facing?: number; items?: any; rot?: number }> = ({ f, x, y, s = 2.6, pose, face = {}, look = SAM, facing = 1, items = {}, rot = 0 }) => (
  <Stickman x={x} y={y} s={s} pose={pose} face={face} look={look} facing={facing} frame={f} seed={1} rot={rot} {...items} />
);

// ------------------------------------------------------------------ shots
const shots = (f: number): [number, (lf: number, len: number) => JSX.Element][] => [
  // ---------- L0  "If you give a man a million dollars..."  (aerial establishing, drone push)
  [0, (lf) => {
    const wk = walker(lf, 0, 70, 470, 560, 0.9);
    return <Svg>
      <Cam z={tw(lf, 0, 60, 1.0, 1.12)} y={tw(lf, 0, 60, 980, 1060)} f={lf}>
        <DayRoad f={f} hz={700} travel={lf * 0.02} tree={[820, 1080, 0.9]} />
        <Fence y={1180} x0={-40} x1={360} s={0.8} />
        <Sam f={f} x={wk.x} y={1320} s={1.15} pose={wk.pose} facing={wk.facing} face={{ smile: 0.2 }} />
      </Cam>
      <Grade kind="day" />
    </Svg>;
  }],
  [Wd(0, 5), (lf, len) => {
    // the bag of money drops from the sky into Sam's arms
    const drop = tw(lf, 0, 12, -900, 0, easeIn);
    const caught = lf > 12;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.08)} y={1060} sh={caught ? tw(lf, 12, 24, 14, 0) : 0} f={lf}>
        <DayRoad f={f} hz={760} tree={[900, 1300, 1.1]} sun={[300, 240]} fields="grass" />
        <GrassTufts y={1500} />
        <Sam f={f} x={480} y={1600} s={3.0} pose={caught ? idle(POSE.carry, f) : poseKeys(lf, [[0, 'stand'], [8, 'reach']])} face={{ eyes: caught ? 'wide' : 'open', browUp: caught ? 1 : 0, open: caught ? 0.5 : 0 }}
          items={{ frontItem: caught ? <g transform="translate(20,-40)"><MoneyBag s={0.9} /></g> : null }} />
        {!caught && <g transform={`translate(560,${1250 + drop})`}><MoneyBag s={2.4} /></g>}
        {lf > 12 && lf < 40 && Array.from({ length: 10 }).map((_, i) => {
          const t = lf - 12, a = -Math.PI / 2 + (i - 4.5) * 0.28;
          return <g key={i} transform={`translate(${560 + Math.cos(a) * t * 16},${1250 + Math.sin(a) * t * 16 + t * t * 0.6}) rotate(${t * 20 + i * 30})`}><rect x={-34} y={-16} width={68} height={32} rx={4} fill="#9bc48a" stroke="#4d6340" strokeWidth={3} /></g>;
        })}
        <text x={540} y={420} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={110} fill="#2f8a3a" stroke="#fff" strokeWidth={10} paintOrder="stroke" opacity={pop(lf, 6, 10)} transform={`rotate(-4,540,420)`}>$1,000,000</text>
      </Cam>
      <Grade kind="day" />
    </Svg>;
  }],
  // ---------- L1 "Meet Sam. Happiness level: five."
  [L(1) - 6, (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.05, 1.12)} y={1100} f={lf}>
        <DayRoad f={f} hz={900} tree={[180, 1350, 0.9]} sun={[880, 300]} fields="grass" />
        <Fence y={1340} s={0.9} />
        <GrassTufts y={1560} />
        <Sam f={f} x={560} y={1640} s={3.2} pose={lf < 16 ? idle(POSE.wave, f) : idle(POSE.stand, f)} face={{ smile: 0.6, eyes: 'happy' }} />
        <g transform={`translate(760,820) scale(${pop(lf, 8)})`}>
          <rect x={-110} y={-56} width={220} height={92} rx={18} fill="#fff" stroke={INK} strokeWidth={7} />
          <text y={18} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={60} fill={INK}>SAM</text>
          <polygon points="-40,34 -10,34 -60,90" fill="#fff" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        </g>
      </Cam>
      <Grade kind="day" />
    </Svg>
  )],
  [Wd(1, 2), (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.1)} y={950} f={lf}>
        <DayRoad f={f} hz={1180} sun={[200, 300]} fields="grass" />
        <BigTree x={850} y={1500} s={1.2} f={f} />
        <HappySign x={540} y={1250} s={1.9} val={5} flip={tw(lf, Wd(1, 4) - Wd(1, 2), Wd(1, 4) - Wd(1, 2) + 8, 0.05, 1, back)} />
      </Cam>
      <Grade kind="day" />
    </Svg>
  )],
  // ---------- L2 "Sam wins the lottery. Happiness: ten!"
  [L(2), (lf, len) => {
    const win = Wd(2, 3) - L(2);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.08, 1.2)} y={1000} sh={lf > win ? tw(lf, win, win + 15, 18, 0) : 0} f={lf}>
        <DayRoad f={f} hz={950} sun={[540, 700]} fields="grass" />
        {lf > win && <GodRays x={540} y={760} f={f} o={tw(lf, win, win + 8, 0, 0.5)} />}
        <Sam f={f} x={500} y={1700} s={3.6} pose={lf < win ? idle(P({ fs: 40, fe: 20, bs: -10, be: 20 }), f) : poseKeys(lf - win, [[0, 'hold'], [6, P({ ...POSE.cheer, y: -60 })], [14, 'cheer']])}
          face={lf < win ? { eyes: 'squint', smile: 0, look: [3, 3] } : { eyes: 'wide', open: 0.8, browUp: 1 }}
          items={{ frontItem: <g transform="translate(46,10) rotate(-20)"><rect x={-50} y={-70} width={100} height={130} rx={8} fill={lf > win ? '#fff3b0' : '#f6f4ee'} stroke={INK} strokeWidth={5} /><text y={-28} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={20} fill="#d23a3a">LOTTO</text><text y={14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={INK}>{lf > win ? 'WIN' : '???'}</text></g> }} />
        <Confetti f={lf} f0={win} />
        {lf > win && <MoneyRain f={lf} o={tw(lf, win, win + 10, 0, 1)} />}
      </Cam>
      <Grade kind="warm" />
    </Svg>;
  }],
  [Wd(2, 4) - 4, (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.15)} y={900} sh={tw(lf, 14, 26, 10, 0)} f={lf}>
        <DayRoad f={f} hz={1180} sun={[540, 500]} fields="grass" />
        <GodRays x={540} y={700} f={f} o={0.35} />
        <HappySign x={540} y={1250} s={1.9} val={lf < 12 ? 5 : 10} flip={lf < 12 ? tw(lf, 4, 12, 1, 0.05) : tw(lf, 12, 20, 0.05, 1, back)} glow={tw(lf, 12, 18, 0, 1)} />
        <Confetti f={lf} f0={12} n={50} />
      </Cam>
      <Grade kind="warm" />
    </Svg>
  )],
  // ---------- L3 "He buys a sports car. Ten... for about three weeks."
  [L(3) - 4, (lf, len) => {
    const cx = tw(lf, 0, len, 250, 800, (t) => t);
    return <Svg>
      <Cam z={1.0} y={960} f={lf}>
        <Sky id="c" hz={1150} sun={[200, 300]} />
        <Clouds f={f * 3} y={600} n={5} />
        <Hills hz={1150} />
        <rect x={-100} y={1150} width={1300} height={160} fill={PAL.wheat} />
        <rect x={-100} y={1300} width={1300} height={300} fill={PAL.road} />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={((i * 300 - lf * 40) % 2400 + 2400) % 2400 - 300} y={1440} width={160} height={16} fill={PAL.lane} />)}
        <rect x={-100} y={1600} width={1300} height={400} fill={PAL.grass} />
        {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={((i * 260 - lf * 60) % 1560 + 1560) % 1560 - 200} y={1570} width={10} height={120} fill="#6b5a45" />)}
        <g transform={`translate(${cx},1560)`}>
          <Stickman x={10} y={-92} s={1.9} pose={P({ ...POSE.cheer, sit: 30, bh: 80, fh: 80, bk: 80, fk: 80 })} face={{ eyes: 'happy', open: 0.6 }} look={SAM_RICH} frame={f} shadow={false} />
          <SportsCar x={0} y={0} s={1.8} f={lf} speed={1} convertible />
        </g>
      </Cam>
      <Grade kind="day" />
    </Svg>;
  }],
  [Wd(3, 5) - 2, (lf, len) => {
    const v = keys(lf, [[0, 10], [len * 0.35, 10], [len, 6]]);
    const wk = Math.min(3, 1 + Math.floor(lf / (len / 3)));
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.05, 1.12)} y={1000} f={lf}>
        <DayRoad f={f} hz={900} sun={[850, 280]} fields="grass" />
        <Stickman x={560} y={1473} s={2.2} pose={P({ ...POSE.sit, sit: 30, fs: 120, fe: 20 })} face={{ eyes: 'happy', smile: tw(lf, 0, len, 0.9, 0.1) }} look={SAM_RICH} frame={f} shadow={false} />
        <SportsCar x={540} y={1560} s={1.7} f={lf} convertible />
        <HappySign x={850} y={950} s={1.05} val={Math.round(v)} />
        <g transform="translate(250,560)">
          <rect x={-150} y={-90} width={300} height={170} rx={16} fill="#fff" stroke={INK} strokeWidth={7} />
          <rect x={-150} y={-90} width={300} height={54} rx={14} fill="#d23a3a" />
          <text y={-50} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#fff">WEEK</text>
          <text y={58} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={96} fill={INK}>{wk}</text>
        </g>
      </Cam>
      <Grade kind="day" />
    </Svg>;
  }],
  // ---------- L4 "Then it's just a car. Back to five."
  [L(4), (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.25, 1.32)} x={560} y={1300} f={lf}>
        <DayRoad f={f} hz={900} sun={[850, 280]} fields="grass" />
        <Stickman x={560} y={1473} s={2.2} pose={idle(P({ ...POSE.sitSlump, sit: 30 }), f)} face={{ eyes: 'half', smile: -0.2 }} look={SAM_RICH} frame={f} shadow={false} />
        <SportsCar x={540} y={1560} s={1.7} f={0} color="#a8444a" convertible />
        <g transform="translate(400,1060)" opacity={tw(lf, 10, 18, 0, 1)}><text fontFamily={FONT} fontWeight={800} fontSize={60} fill="#fff" stroke={INK} strokeWidth={8} paintOrder="stroke">meh.</text></g>
      </Cam>
      <Grade kind="day" />
    </Svg>
  )],
  [Wd(4, 5) - 2, (lf) => (
    <Svg>
      <Cam z={tw(lf, 0, 30, 1.1, 1.0)} y={950} sh={tw(lf, 8, 18, 12, 0)} f={lf}>
        <DayRoad f={f} hz={1180} sun={[200, 300]} fields="grass" />
        <BigTree x={850} y={1500} s={1.2} f={f} />
        <HappySign x={540} y={1250} s={1.9} val={lf < 8 ? 10 : 5} flip={lf < 8 ? tw(lf, 0, 8, 1, 0.05) : tw(lf, 8, 14, 0.05, 1, back)} />
      </Cam>
      <Grade kind="day" />
    </Svg>
  )],
  // ---------- L5 "So he buys a mansion. Ten! Two weeks. Five."
  [L(5), (lf, len) => {
    const ten = Wd(5, 5) - L(5);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.06)} y={1000} f={lf}>
        <Sky id="m" hz={1200} sun={[850, 300]} />
        <Clouds f={f} y={500} n={5} />
        <rect x={-100} y={1150} width={1300} height={900} fill={PAL.grass} />
        <Mansion x={540} y={1250} s={1.0} build={tw(lf, 4, 22, 0, 1, back)} />
        <rect x={-100} y={1250} width={1300} height={700} fill={PAL.grassHi} opacity={0.5} />
        <path d="M480,1250 L600,1250 L760,1920 L320,1920Z" fill="#d8d2c4" />
        <Sam f={f} x={540} y={1750} s={2.8} look={SAM_RICH} pose={lf > ten ? idle(POSE.cheer, f) : idle(POSE.proud, f)} face={lf > ten ? { eyes: 'happy', open: 0.7 } : { smile: 0.8 }} />
        {lf > ten && <Confetti f={lf} f0={ten} n={40} />}
      </Cam>
      <Grade kind="warm" />
    </Svg>;
  }],
  [Wd(5, 6) - 2, (lf, len) => {
    const five = Wd(5, 8) - Wd(5, 6) + 2;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.2, 1.28)} x={540} y={1450} f={lf}>
        <Sky id="m2" hz={1200} sun={[850, 300]} />
        <rect x={-100} y={1150} width={1300} height={1400} fill={PAL.grass} />
        <Mansion x={540} y={1250} s={1.0} />
        <path d="M480,1250 L600,1250 L900,2500 L180,2500Z" fill="#d8d2c4" />
        <Stickman x={470} y={1640} s={2.3} pose={idle(P({ ...POSE.sitSlump, sit: 60 }), f)} face={{ eyes: 'half', smile: -0.3 }} look={SAM_RICH} frame={f} />
        <HappySign x={830} y={1500} s={0.9} val={lf < five ? 10 : 5} flip={lf < five ? 1 : tw(lf, five, five + 7, 0.05, 1, back)} />
        <g transform="translate(250,1080)">
          <rect x={-130} y={-80} width={260} height={150} rx={14} fill="#fff" stroke={INK} strokeWidth={6} />
          <rect x={-130} y={-80} width={260} height={46} rx={12} fill="#d23a3a" />
          <text y={-46} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill="#fff">WEEK</text>
          <text y={50} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={80} fill={INK}>{Math.min(2, 1 + Math.floor(lf / 10))}</text>
        </g>
      </Cam>
      <Grade kind="day" />
    </Svg>;
  }],
  // ---------- L6 "A yacht. Ten. Five days. Five."
  [L(6) - 2, (lf, len) => {
    const five = Wd(6, 5) - L(6) + 2;
    const v = lf < Wd(6, 2) - L(6) ? 5 : lf < five ? 10 : 5;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.12)} y={1050} f={lf}>
        <Sky id="y" hz={1050} sun={[300, 420]} top="#4f9be0" />
        <Clouds f={f} y={500} n={4} />
        <Sea hz={1050} f={f} />
        <Yacht x={560} y={1360} s={1.1} f={f} />
        <Sam f={f} x={500} y={1290} s={1.9} look={SAM_RICH} pose={v === 10 ? idle(POSE.cheer, f) : idle(POSE.slump, f)} face={v === 10 ? { eyes: 'happy', open: 0.6 } : { eyes: 'half', smile: -0.3 }} />
        <HappySign x={880} y={760} s={0.85} val={v} flip={tw(lf, Wd(6, 2) - L(6), Wd(6, 2) - L(6) + 6, 0.05, 1, back) * (lf < five ? 1 : tw(lf, five, five + 6, 0.05, 1, back))} />
        <g transform="translate(200,700)">
          <rect x={-120} y={-70} width={240} height={140} rx={14} fill="#fff" stroke={INK} strokeWidth={6} />
          <rect x={-120} y={-70} width={240} height={42} rx={12} fill="#3f8fc6" />
          <text y={-38} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={28} fill="#fff">DAY</text>
          <text y={50} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={74} fill={INK}>{Math.min(5, 1 + Math.floor(Math.max(0, lf - (Wd(6, 3) - L(6))) / 4))}</text>
        </g>
      </Cam>
      <Grade kind="day" />
    </Svg>;
  }],
  // ---------- L7 "Next door, a guy named Leo opens a store called The Next Thing."
  [L(7) - 4, (lf, len) => {
    const openF = Wd(7, 6) - L(7);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.06)} y={1000} f={lf}>
        <Sky id="s" hz={1250} sun={[900, 260]} />
        <Clouds f={f} y={450} n={5} />
        <rect x={-100} y={1240} width={1300} height={900} fill={PAL.road} />
        <rect x={-100} y={1240} width={1300} height={60} fill="#b9b3a7" />
        <Store x={540} y={1260} s={1.15} open={tw(lf, openF, openF + 10, 0, 1)} />
        <Stickman x={tw(lf, openF, openF + 16, 540, 700)} y={1560} s={2.6} pose={lf < openF ? idle(POSE.stand, f) : idle(POSE.wave, f)} face={{ smile: 0.8, talk: lf > openF }} look={LEO} frame={f} seed={4} facing={-1} />
        <g transform={`translate(800,${tw(lf, 0, 14, -200, 0, back) + 380})`}>
          <rect x={-110} y={-56} width={220} height={92} rx={18} fill="#fff" stroke={INK} strokeWidth={7} />
          <text y={18} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={60} fill={INK}>LEO</text>
        </g>
      </Cam>
      <Grade kind="day" />
    </Svg>;
  }],
  [Wd(7, 9) - 4, (lf, len) => {
    const wk = walker(lf, 4, len, -100, 450, 2.2);
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.08)} y={950} f={lf}>
        <Sky id="s2" hz={1300} sun={[200, 260]} />
        <BigTree x={-60} y={1300} s={1.4} f={f} />
        <Store x={760} y={1300} s={1.0} open={1} />
        <Marquee x={470} y={720} s={1.0} f={f} text={['THE', 'NEXT', 'THING']} />
        <rect x={-100} y={1290} width={1300} height={700} fill={PAL.road} />
        <Stickman x={wk.x} y={1660} s={2.3} pose={wk.pose} facing={wk.facing} face={{ smile: 0.8, eyes: 'happy' }} look={SAM_RICH} frame={f} frontItem={<MoneyBag s={0.6} />} />
      </Cam>
      <Grade kind="warm" />
    </Svg>;
  }],
  // ---------- L8 "Leo gets very, very rich."
  [L(8) - 2, (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.1, 1.2)} y={1150} f={lf}>
        <Sky id="l" hz={1200} sun={[540, 300]} />
        <rect x={-100} y={1150} width={1300} height={900} fill={PAL.grass} />
        <Store x={760} y={1200} s={0.9} open={1} />
        <GrassTufts y={1500} />
        <LawnChair x={460} y={1660} s={2.0} />
        <Stickman x={440} y={1580} s={2.5} pose={idle(P({ sit: 70, lean: -24, head: -8, bh: 70, bk: 30, fh: 76, fk: 24, bs: -150, be: 100, fs: 150, fe: 110 }), f)} face={{ eyes: 'happy', smile: 1 }} look={LEO_RICH} frame={f} />
        <MoneyRain f={lf + 40} n={34} />
        <g transform="translate(540,600)" opacity={tw(lf, 6, 12, 0, 1)}>
          <text textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={120} fill="#2f8a3a" stroke="#fff" strokeWidth={12} paintOrder="stroke">${Math.round(tw(lf, 6, len, 1, 9) * 100) / 1}K</text>
        </g>
      </Cam>
      <Grade kind="warm" />
    </Svg>
  )],
  // ---------- L9 "Then Sam's sister Mia steps in."
  [L(9) - 6, (lf, len) => {
    const wk = walker(lf, 0, Math.min(len, 36), 1250, 760, 2.8);
    return <Svg>
      <Cam z={1.08} y={1060} r={tw(lf, 0, len, -3, 0)} f={lf}>
        <Sky id="mi" hz={1250} sun={[900, 360]} />
        <Clouds f={f} y={600} n={4} />
        <rect x={-100} y={1240} width={1300} height={800} fill={PAL.grass} />
        <Boxes x={260} y={1700} n={3} f={f} labels={['TV', 'SHOES', 'WATCH']} />
        <Stickman x={300} y={1700} s={2.3} pose={idle(POSE.phoneLook, f)} face={{ eyes: 'happy' }} look={SAM_RICH} frame={f} facing={1} />
        <Stickman x={wk.x} y={1760} s={3.0} pose={wk.moving ? wk.pose : idle(POSE.handsHips, f)} facing={-1} face={{ brow: 1, smile: -0.6, eyes: 'squint' }} look={MIA} frame={f} seed={6} hairSwing={noise(f / 6, 2)} />
        <g transform={`translate(820,${tw(lf, 26, 38, -200, 0, back) + 640})`}>
          <rect x={-110} y={-56} width={220} height={92} rx={18} fill="#fff" stroke={INK} strokeWidth={7} />
          <text y={18} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={60} fill="#7d4f9e">MIA</text>
        </g>
      </Cam>
      <Grade kind="day" />
    </Svg>;
  }],
  // ---------- L10 "She grabs his credit cards, and cuts them in half."
  [L(10), (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.15, 1.28)} y={1150} sh={6} f={lf}>
        <Sky id="r" hz={1250} top="#c9584a" bot="#f0b48a" />
        <rect x={-100} y={1240} width={1300} height={800} fill="#5d7a3e" />
        <Stickman x={380} y={1900} s={4.6} pose={idle(P({ fs: 70, fe: 30, bs: -20, be: 60, lean: 4 }), f)} face={{ glow: '#ff2a2a', brow: 1, smile: -0.8 }} look={MIA} frame={f} hairSwing={noise(f / 4, 2) * 2}
          frontItem={<g transform="rotate(-30)">{[0, 1, 2].map((i) => <g key={i} transform={`translate(${i * 26 - 20},${-i * 18}) rotate(${i * 12})`}><CreditCard s={0.4} color={['#c9a640', '#2a2a30', '#5a7fb8'][i]} /></g>)}</g>} />
        {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={rand(i, 3) * 1080} cy={((rand(i, 4) * 1900 - lf * (6 + rand(i, 5) * 8)) % 1900 + 1900) % 1900} r={4 + rand(i, 6) * 6} fill="#ff6a3a" opacity={0.6} />)}
      </Cam>
      <Grade kind="rage" />
    </Svg>
  )],
  [Wd(10, 5) - 2, (lf, len) => {
    const cut = Wd(10, 6) - Wd(10, 5) + 2;
    const sep = tw(lf, cut, cut + 10, 0, 1, easeOut);
    return <Svg>
      <Cam z={1.0} y={960} sh={lf > cut ? tw(lf, cut, cut + 14, 26, 0) : 0} f={lf}>
        <rect width={W} height={H} fill="#2a1414" />
        <GodRays x={540} y={960} f={f} o={0.2} color="#ff6a3a" />
        <g transform={`translate(540,960) rotate(-8)`}>
          <g transform={`translate(${-sep * 160},${sep * 90}) rotate(${-sep * 25})`}><CreditCard s={3.4} half={1} /></g>
          <g transform={`translate(${sep * 160},${sep * 140}) rotate(${sep * 30})`}><CreditCard s={3.4} half={2} /></g>
        </g>
        <g transform={`translate(${tw(lf, 0, cut, 1200, 640)},${tw(lf, 0, cut, 300, 760)}) rotate(118)`}><Scissors s={2.6} open={lf < cut ? 0.5 + 0.5 * Math.sin(lf / 2) : 0} /></g>
        {lf > cut - 2 && lf < cut + 8 && <path d={`M120,1300 Q540,${960 - 40} 980,600`} stroke="#ffffff" strokeWidth={tw(lf, cut - 2, cut + 8, 40, 0)} fill="none" strokeLinecap="round" />}
      </Cam>
      <Grade kind="rage" />
    </Svg>;
  }],
  // ---------- L11 "Sam is finally free."  (shockwave transition into a blown-out sky)
  [L(11) - 14, (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.06)} y={1000} f={lf}>
        <Sky id="fr" hz={1300} top="#7ec0f5" bot="#ffffff" sun={[540, 640]} />
        <GodRays x={540} y={640} f={f} o={0.55} n={18} />
        <Clouds f={f} y={900} n={4} o={0.7} />
        <rect x={-100} y={1300} width={1300} height={700} fill={PAL.grassHi} />
        <GrassTufts y={1450} n={50} />
        <Fence y={1440} x0={700} x1={1150} s={0.8} />
        <Stickman x={500} y={1680} s={2.6} pose={idle(P({ sit: 40, bh: 70, bk: 100, fh: 80, fk: 110, bs: -120, be: 20, fs: -110, fe: 30, lean: -10, head: -14 }), f)} face={{ eyes: 'closed', smile: 0.9 }} look={SAM} frame={f} />
        {[0, 1, 2].map((i) => { const t = lf + i * 20; return <path key={i} d={`M${200 + t * 9 + i * 80},${520 - i * 60 + Math.sin(t / 5) * 10} q15,-14 30,0 q15,-14 30,0`} stroke={INK} strokeWidth={5} fill="none" />; })}
      </Cam>
      {lf < 16 && <g><circle cx={540} cy={960} r={tw(lf, 0, 16, 0, 1500, easeOut)} fill="none" stroke="#fff" strokeWidth={tw(lf, 0, 16, 260, 10)} /><rect width={W} height={H} fill="#fff" opacity={tw(lf, 0, 10, 0.9, 0)} /></g>}
      <Grade kind="blown" />
    </Svg>
  )],
  // ---------- L12 "Two days later, he's back at Leo's store. Buying a bigger yacht."
  [L(12) - 4, (lf, len) => {
    const wk = walker(lf, 6, len, 120, 520, 2.0, { style: 'run' });
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.1)} y={1000} f={lf}>
        <Sky id="s3" hz={1300} sun={[200, 260]} />
        <Store x={640} y={1300} s={1.05} open={tw(lf, len - 14, len - 4, 0, 1)} />
        <Marquee x={360} y={700} s={0.8} f={f} text={['THE', 'NEXT', 'THING']} />
        <rect x={-100} y={1290} width={1300} height={700} fill={PAL.road} />
        <Stickman x={wk.x} y={1660} s={2.3} pose={wk.pose} facing={wk.facing} face={{ eyes: 'happy', open: 0.4 }} look={SAM} frame={f} />
      </Cam>
      <g transform="translate(40,110)" opacity={tw(lf, 0, 6, 0, 1)}>
        <rect width={420} height={86} rx={10} fill="#111" />
        <text x={210} y={60} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={50} fill="#fff">2 DAYS LATER</text>
      </g>
      <Grade kind="day" />
    </Svg>;
  }],
  [Wd(12, 7) - 4, (lf, len) => {
    const x = tw(lf, 0, len, 1500, -200, (t) => t);
    return <Svg>
      <Cam z={1.0} y={1000} sh={4} f={lf}>
        <Sky id="s4" hz={1300} sun={[900, 260]} />
        <Store x={640} y={1300} s={1.05} open={1} />
        <rect x={-100} y={1290} width={1300} height={700} fill={PAL.road} />
        <g transform={`translate(${x},0)`}>
          <rect x={-560} y={1520} width={1120} height={50} fill="#555" stroke={INK} strokeWidth={6} />
          {[-420, -160, 160, 420].map((wx) => <circle key={wx} cx={wx} cy={1590} r={44} fill={INK} />)}
          <Yacht x={0} y={1440} s={1.05} f={f} big={1.45} />
          <Stickman x={-40} y={1180} s={2.0} pose={idle(POSE.cheer, f)} face={{ eyes: 'happy', open: 0.7 }} look={SAM_RICH} frame={f} />
          <rect x={300} y={1100} width={240} height={70} rx={8} fill="#d23a3a" stroke={INK} strokeWidth={5} />
          <text x={420} y={1150} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#fff">BIGGER!</text>
        </g>
        <HappySign x={880} y={760} s={0.8} val={10} glow={1} />
      </Cam>
      <Grade kind="warm" />
    </Svg>;
  }],
  // ---------- L13 "So how does this keep happening?"  (extreme close-up, dusk)
  [L(13) - 2, (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.12)} y={900} f={lf}>
        <Sky id="dk" hz={1500} top="#2c3e66" bot="#e8875a" />
        <Stickman x={540} y={2650} s={7.5} pose={idle(P({ head: -10 }), f, 0, 0.5)} face={{ eyes: 'wide', browUp: 1, brow: -0.4, smile: -0.2, look: [-2, 0] }} look={SAM_RICH} frame={f} shadow={false} />
      </Cam>
      <rect width={W} height={H} fill="#000" opacity={tw(lf, len - 10, len, 0, 1)} />
      <Grade kind="dusk" />
    </Svg>
  )],
  // ---------- L14 "Psychologists call it the hedonic treadmill."  (night POV, highway sign)
  [L(14) - 8, (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.18)} y={tw(lf, 0, len, 960, 900)} f={lf}>
        <Sky id="n1" hz={980} top={PAL.nightTop} bot={PAL.nightBot} />
        <Clouds f={f} y={380} n={6} dark />
        <Hills hz={980} night />
        <Road hz={980} night travel={lf * 0.08} fields="grass" />
        <HighwaySign x={tw(lf, 0, len, 640, 760)} y={tw(lf, 0, len, 900, 1000)} s={tw(lf, 0, len, 0.8, 1.15)} lines={['HEDONIC', 'TREADMILL']} o={tw(lf, 0, 10, 0, 1)} />
        <ellipse cx={540} cy={1650} rx={520} ry={260} fill="#fff2c0" opacity={0.12} />
        <Rain f={f} o={0.4} />
        {/* dashboard */}
        <path d="M-20,1560 Q540,1460 1100,1560 L1100,1940 L-20,1940Z" fill="#141519" />
        <circle cx={540} cy={1800} r={230} fill="none" stroke="#2a2c31" strokeWidth={42} />
        <rect x={420} y={1580} width={240} height={70} rx={14} fill="#0b0c0f" stroke="#2a2c31" strokeWidth={4} />
        <text x={540} y={1628} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill="#6fd0ff">55 mph</text>
      </Cam>
      <text x={540} y={1840} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={26} fill="#c9d3e2" opacity={tw(lf, 20, 30, 0, 0.8)}>Brickman &amp; Campbell, 1971</text>
      <rect width={W} height={H} fill="#000" opacity={tw(lf, 0, 8, 1, 0)} />
      <Grade kind="night" />
    </Svg>
  )],
  // ---------- L15 "Every upgrade feels amazing, then quietly becomes your new normal."
  [L(15) - 4, (lf, len) => {
    const items = ['CAR', 'HOUSE', 'YACHT'];
    const seg = len / 3;
    return <Svg>
      <Cam z={1.0} y={960} f={lf}>
        <Sky id="n2" hz={900} top={PAL.nightTop} bot={PAL.nightBot} />
        <Clouds f={f} y={350} n={5} dark />
        <Hills hz={900} night />
        <Road hz={900} night travel={lf * 0.05} fields="grass" />
        {items.map((it, i) => {
          const t0 = i * seg, k = tw(lf, t0, t0 + 6, 0, 1, back), dim = tw(lf, t0 + seg * 0.45, t0 + seg * 0.9, 0, 1);
          const x = [270, 540, 810][i], y = 760;
          const glow = (1 - dim) * k;
          return <g key={i} opacity={k}>
            <Glow x={x} y={y} r={300} o={0.7 * glow} />
            <rect x={x - 3} y={y + 80} width={6} height={160} fill="#5d636d" />
            <rect x={x - 120} y={y - 90} width={240} height={180} rx={16} fill={glow > 0.4 ? '#ffd27a' : '#5b606b'} stroke={INK} strokeWidth={6} />
            <text x={x} y={y + 20} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={52} fill={glow > 0.4 ? '#7a3a00' : '#2d3038'}>{it}</text>
            <text x={x} y={y - 120} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={glow > 0.4 ? '#ffd27a' : '#8b8f97'}>{glow > 0.4 ? 'AMAZING!' : 'normal'}</text>
          </g>;
        })}
        <Glow x={540} y={1330} r={420} o={0.45} color="#5d78b0" />
        <Stickman x={540} y={1500} s={2.8} pose={idle(POSE.stand, f)} face={{ eyes: 'open', smile: tw(lf, 0, len, 0.6, -0.1), look: [lf < seg ? -4 : lf < 2 * seg ? 0 : 4, -2] }} look={SAM_RICH} frame={f} />
        
      </Cam>
      <Grade kind="night" />
    </Svg>;
  }],
  // ---------- L16 "Your brain resets the baseline, so you need more just to feel the same."
  [L(16) - 2, (lf, len) => {
    const n = tw(lf, 10, len - 6, 0, 4.0, (t) => t);
    const top = 1750 - (Math.min(4, Math.floor(n)) + (n < 4 ? Math.max(0, Math.min(1, ((n % 1) - 0.55) / 0.35)) : 0)) * 150;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 0.92)} y={tw(lf, 0, len, 1200, 1000)} f={lf}>
        <rect x={-300} y={-300} width={1700} height={2600} fill="#0c1120" />
        <GodRays x={540} y={-200} f={f} o={0.12} color="#ffb347" />
        <Glow x={540} y={top - 180} r={520} o={0.55} color="#5d78b0" />
        <Boxes x={540} y={1750} n={n} f={f} labels={['CAR', 'HOUSE', 'YACHT', 'JET']} />
        <Stickman x={540} y={top} s={2.4} pose={idle(n % 1 > 0.2 && n % 1 < 0.8 ? P({ ...POSE.reach, fs: 150 }) : POSE.stand, f)} face={{ eyes: 'half', smile: 0 }} look={SAM_RICH} frame={f} />
        {/* the baseline rises with him */}
        <line x1={-100} y1={top + 4} x2={1200} y2={top + 4} stroke={PAL.warmGlow} strokeWidth={8} strokeDasharray="30 20" />
        <text x={60} y={top - 20} fontFamily={FONT} fontWeight={900} fontSize={40} fill={PAL.warmGlow}>BASELINE</text>
        <g transform={`translate(880,${top - 300})`}>
          <rect x={-110} y={-70} width={220} height={140} rx={14} fill="#16181c" stroke="#e04a3a" strokeWidth={6} />
          <text y={40} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={110} fill="#e04a3a">5</text>
        </g>
      </Cam>
      <Grade kind="night" />
    </Svg>;
  }],
  // ---------- L17 "Sam isn't running toward happiness."  (treadmill + lighthouse sign)
  [L(17) - 6, (lf, len) => {
    const ph = lf * 0.45;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.05)} y={1000} f={lf}>
        <Sky id="n3" hz={1000} top={PAL.nightTop} bot={PAL.nightBot} />
        <Clouds f={f} y={380} n={5} dark />
        <Road hz={1000} night fields="grass" travel={0} />
        {/* lighthouse: glowing $ sign at the horizon */}
        <Glow x={540} y={900} r={520} o={0.55 + 0.1 * Math.sin(f / 6)} />
        <GodRays x={540} y={900} f={f} o={0.18} color="#ffcf6b" n={10} />
        <g transform="translate(540,900)"><rect x={-90} y={-70} width={180} height={140} rx={16} fill="#ffd27a" stroke={INK} strokeWidth={5} /><text y={45} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={120} fill="#2f8a3a">$</text></g>
        <Glow x={540} y={1450} r={480} o={0.5} color="#5d78b0" />
        <TreadmillBig x={540} y={1700} f={f} speed={1.0} />
        <Stickman x={540} y={1660} s={2.6} pose={run(ph)} face={{ eyes: 'open', open: 0.3, brow: -0.3 }} look={SAM_RICH} frame={f} shadow={false} />
      </Cam>
      <Grade kind="night" />
    </Svg>;
  }],
  [Wd(17, 4) - 4, (lf, len) => (
    <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.1)} y={960} f={lf}>
        <rect width={W} height={H} fill="#07080c" />
        <Stickman x={560} y={2700} s={7.6} pose={P({ ...run(lf * 0.45), head: -8, lean: 0 })} face={{ dollar: true, open: 0.25 }} look={{ ...SAM_RICH, shades: false }} frame={f} shadow={false} />
        <rect width={W} height={H} fill="url(#under)" />
        <defs><linearGradient id="under" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff9a2a" stopOpacity={0.45} /><stop offset="0.6" stopColor="#ff9a2a" stopOpacity={0} /></linearGradient></defs>
      </Cam>
      <Grade kind="night" />
    </Svg>
  )],
  // ---------- L18 "He's running in place."  (wide side, nothing moves but the belt)
  [L(18) - 4, (lf, len) => (
    <Svg>
      <Cam z={1.0} y={960} f={lf}>
        <rect width={W} height={H} fill="#0c1120" />
        <rect x={-200} y={1460} width={W + 400} height={1200} fill="#141a2a" />
        <Glow x={540} y={700} r={420} o={0.35} />
        <Glow x={520} y={1250} r={460} o={0.55} color="#5d78b0" />
        <TreadmillBig x={540} y={1460} f={f} speed={1.2} side />
        <Stickman x={500} y={1420} s={2.4} pose={run(lf * 0.5)} face={{ eyes: 'open', open: 0.35, sweat: true }} look={SAM_RICH} frame={f} shadow={false} />
        <g transform="translate(540,420)">
          <rect x={-220} y={-80} width={440} height={140} rx={16} fill="#0b0c0f" stroke="#2a2c31" strokeWidth={6} />
          <text y={30} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={80} fill="#6fd0ff">0.0 mi</text>
        </g>
      </Cam>
      <Grade kind="night" />
    </Svg>
  )],
  // ---------- L19 "And the faster he runs, the faster the treadmill goes."
  [L(19) - 4, (lf, len) => {
    const sp = tw(lf, 0, len, 1.2, 4.5, easeIn);
    const ph = (lf * lf) * 0.012 + lf * 0.5;
    const flash = Wd(19, 9) - L(19) + 10;
    return <Svg>
      <Cam z={tw(lf, 0, len, 1.0, 1.15)} y={1150} sh={tw(lf, 0, len, 2, 16)} f={lf}>
        <rect width={W} height={H} fill="#0c1120" />
        <rect x={-200} y={1460} width={W + 400} height={1200} fill="#141a2a" />
        <Glow x={540} y={700} r={420} o={0.35} />
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={((i * 170 - lf * sp * 30) % 1300 + 1300) % 1300 - 110} y={1200 + (i % 4) * 60} width={140 + sp * 40} height={5} fill="#fff" opacity={0.08 * sp} />)}
        <Glow x={520} y={1250} r={460} o={0.55} color="#5d78b0" />
        <TreadmillBig x={540} y={1460} f={f} speed={sp} side />
        <Stickman x={500} y={1420} s={2.4} pose={run(ph, 1.1)} face={{ eyes: 'wide', open: 0.6, sweat: true }} look={SAM_RICH} frame={f} shadow={false} />
        {lf > 10 && Array.from({ length: 8 }).map((_, i) => { const t = (lf * 2 + i * 7) % 24; return <circle key={i} cx={760 + t * 14} cy={1450 - t * 6 + t * t * 0.5} r={5} fill="#ffcf6b" />; })}
        <g transform="translate(540,420)">
          <rect x={-220} y={-80} width={440} height={140} rx={16} fill="#0b0c0f" stroke="#2a2c31" strokeWidth={6} />
          <text y={30} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={80} fill={sp > 3 ? '#ff5a4a' : '#6fd0ff'}>SPEED {Math.round(sp * 4)}</text>
        </g>
      </Cam>
      <rect width={W} height={H} fill="#fff" opacity={tw(lf, flash, flash + 4, 0, 1)} />
      <Grade kind="night" />
    </Svg>;
  }],
  // ---------- loop: snap back to the opening composition
  [SHORT_FRAMES - 8, (lf) => {
    const wk = walker(0, 0, 70, 470, 560, 0.9);
    return <Svg>
      <Cam z={1.0} y={980} f={0}>
        <DayRoad f={f} hz={700} tree={[820, 1080, 0.9]} />
        <Fence y={1180} x0={-40} x1={360} s={0.8} />
        <Sam f={f} x={wk.x} y={1320} s={1.15} pose={wk.pose} facing={wk.facing} face={{ smile: 0.2 }} />
      </Cam>
      <rect width={W} height={H} fill="#fff" opacity={tw(lf, 0, 6, 0.9, 0)} />
      <Grade kind="day" />
    </Svg>;
  }],
];

// ------------------------------------------------------------------ props used only here
const Glow: React.FC<{ x: number; y: number; r: number; o?: number; color?: string }> = ({ x, y, r, o = 0.5, color = PAL.warmGlow }) => (
  <g opacity={o}>
    <defs><radialGradient id={`gl${Math.round(x)}${Math.round(y)}`}><stop offset="0" stopColor={color} stopOpacity={0.9} /><stop offset="0.35" stopColor={color} stopOpacity={0.35} /><stop offset="1" stopColor={color} stopOpacity={0} /></radialGradient></defs>
    <circle cx={x} cy={y} r={r} fill={`url(#gl${Math.round(x)}${Math.round(y)})`} />
  </g>
);
const MoneyBag: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <path d="M-60,-40 Q-90,40 -50,70 L50,70 Q90,40 60,-40 Q40,-60 0,-58 Q-40,-60 -60,-40Z" fill="#c9a86a" stroke={INK} strokeWidth={5} />
    <path d="M-26,-58 L-34,-84 Q0,-96 34,-84 L26,-58" fill="#c9a86a" stroke={INK} strokeWidth={5} />
    <rect x={-30} y={-62} width={60} height={10} fill="#8a6a3a" />
    <text y={36} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={64} fill="#2f6a2a">$</text>
  </g>
);

const TreadmillBig: React.FC<{ x: number; y: number; f: number; speed: number; side?: boolean }> = ({ x, y, f, speed, side }) => {
  const off = (f * speed * 14) % 80;
  return (
    <g transform={`translate(${x},${y})`}>
      <defs><clipPath id="beltc"><rect x={-420} y={-10} width={840} height={50} rx={24} /></clipPath></defs>
      <rect x={-430} y={-14} width={860} height={60} rx={30} fill="#23262c" stroke={INK} strokeWidth={8} />
      <g clipPath="url(#beltc)">{Array.from({ length: 14 }).map((_, i) => <rect key={i} x={-460 + i * 80 - off} y={-8} width={8} height={46} fill="#3c4048" />)}</g>
      <line x1={side ? 380 : 360} y1={0} x2={side ? 440 : 400} y2={-430} stroke="#3a3e46" strokeWidth={18} strokeLinecap="round" />
      <rect x={side ? 360 : 340} y={-480} width={150} height={70} rx={10} fill="#16181c" stroke={INK} strokeWidth={5} />
      <circle cx={side ? 410 : 390} cy={-445} r={10} fill="#ff5a4a" opacity={0.6 + 0.4 * Math.sin(f / 3)} />
      <rect x={-440} y={40} width={30} height={40} fill="#23262c" /><rect x={410} y={40} width={30} height={40} fill="#23262c" />
    </g>
  );
};

// ------------------------------------------------------------------ karaoke captions (1-2 words, template style)
type Chunk = { text: string; t0: number; t1: number };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  for (const ln of TLS.lines) {
    const ws = ln.words; let i = 0;
    while (i < ws.length) {
      const a = ws[i], b = ws[i + 1];
      const join = b && (a.w.replace(/[^A-Za-z']/g, '').length <= 3 || b.w.replace(/[^A-Za-z']/g, '').length <= 2) && !/[,.!?:]$/.test(a.w);
      const words = join ? [a, b] : [a];
      out.push({ text: words.map((w) => w.w).join(' '), t0: Math.round(words[0].t0 * 30), t1: Math.round(words[words.length - 1].t1 * 30) });
      i += words.length;
    }
  }
  for (let k = 0; k < out.length - 1; k++) out[k].t1 = Math.min(out[k + 1].t0, out[k].t1 + 8);
  return out;
})();
const HIGHLIGHT = /^(million|dollars|happiness|ten!?|five\.?|lottery|mansion|yacht|rich|free|hedonic|treadmill|baseline|place|faster)/i;

const Captions: React.FC<{ f: number }> = ({ f }) => {
  const c = CHUNKS.find((k) => f >= k.t0 && f < k.t1);
  if (!c) return null;
  const k = tw(f, c.t0, c.t0 + 5, 0.75, 1, back);
  const hl = HIGHLIGHT.test(c.text.replace(/^[^A-Za-z]+/, ''));
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-start' }}>
      <div style={{
        position: 'absolute', top: 1290, width: '100%', textAlign: 'center', transform: `scale(${k})`,
        fontFamily: 'Montserrat', fontWeight: 800, fontSize: 92, letterSpacing: 1, color: hl ? '#ffd23f' : '#ffffff',
        WebkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.55)',
      }}>{c.text.replace(/[.,!?:]+$/, (m) => (m.includes('!') || m.includes('?') ? m.replace(/[.,:]/g, '') : ''))}</div>
    </AbsoluteFill>
  );
};

export const MoneyShort: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {shot(f, shots(f), SHORT_FRAMES)}
      <Captions f={f} />
      {(meta as any).mix && <Audio src={staticFile('short/mix.wav')} />}
    </AbsoluteFill>
  );
};
