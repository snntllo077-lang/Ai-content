import React from 'react';
import { Easing } from 'remotion';
import { Boy, BoyBack, Cloud, EarthDisc, Flag, House, INK, MoonDisc, Rocket, Smoke, Stars } from './art';
import { blink, ease, lin, rng } from './lib';

const o = { stroke: INK, strokeWidth: 6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const W = 1080, H = 1920;

const Zoom: React.FC<{ s: number; cx?: number; cy?: number; dx?: number; dy?: number; children: React.ReactNode }> = ({ s, cx = 540, cy = 960, dx = 0, dy = 0, children }) => (
  <g transform={`translate(${cx + dx} ${cy + dy}) scale(${s}) translate(${-cx} ${-cy})`}>{children}</g>
);

const Pop: React.FC<{ f: number; at: number; x: number; y: number; text: string; size?: number; color?: string; rot?: number; hold?: number }> = ({ f, at, x, y, text, size = 90, color = '#ffd34d', rot = -8, hold = 30 }) => {
  if (f < at || f > at + hold) return null;
  const k = ease(f, [at, at + 6], [0.3, 1], Easing.out(Easing.back(3))) * (1 - ease(f, [at + hold - 5, at + hold], [0, 1]));
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>
      <text textAnchor="middle" dominantBaseline="middle" fontFamily="Baloo" fontWeight={800} fontSize={size} fill={color} stroke={INK} strokeWidth={size * 0.16} paintOrder="stroke" strokeLinejoin="round">{text}</text>
    </g>
  );
};

const Burst: React.FC<{ f: number; at: number; x: number; y: number; r?: number }> = ({ f, at, x, y, r = 40 }) => {
  if (f < at || f > at + 8) return null;
  const k = lin(f, [at, at + 3, at + 8], [0.3, 1.1, 0]);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r; return `${i ? 'L' : 'M'} ${Math.cos(a) * rr} ${Math.sin(a) * rr}`; }).join(' ') + ' Z'} fill="#fff6a0" {...o} strokeWidth={4} />
    </g>
  );
};

/* ---------------- 1. Rooftop ---------------- */
export const Roof: React.FC<{ f: number }> = ({ f }) => {
  const point = ease(f, [62, 80], [0, 1], Easing.out(Easing.back(1.6)));
  const z = ease(f, [0, 150], [1, 1.12]);
  const r = rng(12);
  return (
    <>
      <rect width={W} height={H} fill="url(#night)" />
      <Stars f={f} n={140} seed={4} h={1300} />
      <Zoom s={z} cx={540} cy={1200}>
        <MoonDisc x={770} y={480} r={190} />
        <g transform="translate(0 40)">
          {Array.from({ length: 9 }, (_, i) => <House key={i} x={60 + i * 125 + r() * 30} y={1330 + r() * 40} s={0.55 + r() * 0.3} lit={r() > 0.35} wall={i % 2 ? '#2d3266' : '#3a3f78'} />)}
        </g>
        <rect x={-100} y={1380} width={1300} height={700} fill="#16204a" />
        <path d="M -120 1560 L 640 1300 L 1220 1560 L 1220 2100 L -120 2100 Z" fill="#6a3f74" {...o} />
        {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M ${-120 + i * 30} ${1600 + i * 70} L ${640} ${1340 + i * 70} L ${1220 - i * 30} ${1600 + i * 70}`} fill="none" stroke="#54305e" strokeWidth={8} />)}
        <rect x={860} y={1240} width={90} height={150} fill="#8a3f30" {...o} />
        <rect x={845} y={1225} width={120} height={30} fill="#6e2f24" {...o} />
        <Boy x={560} y={1520} s={1.05} lookX={0.7} lookY={-1} tilt={-6} armR={8 + point * 132} armL={14}
          blink={blink(f, [30, 110])} mouth={f > 82 ? 'grin' : 'smile'} brow={f > 80 ? 1 : 0.3} />
      </Zoom>
    </>
  );
};

/* ---------------- 2. Garage ---------------- */
export const Garage: React.FC<{ f: number }> = ({ f }) => {
  const body = ease(f, [18, 34], [0, 1], Easing.bounce);
  const fins = ease(f, [44, 52], [0, 1], Easing.out(Easing.back(2.5)));
  const dome = ease(f, [54, 62], [0, 1], Easing.out(Easing.back(2.5)));
  const bottles = ease(f, [102, 110], [0, 1], Easing.out(Easing.back(3)));
  const fan = ease(f, [140, 148], [0, 1], Easing.out(Easing.back(3)));
  const umbrella = ease(f, [175, 184], [0, 1], Easing.out(Easing.back(3)));
  const hammering = f >= 20 && f < 96;
  const ph = (f % 12) / 12;
  const swing = hammering ? (ph < 0.6 ? 30 + 120 * (ph / 0.6) : 150 - 120 * ((ph - 0.6) / 0.4)) : 20;
  const fail = f >= 240;
  const shake = f >= 240 && f < 262 ? Math.sin(f * 2.4) * 4 : 0;
  const jump = f >= 246 && f < 260 ? Math.sin(((f - 246) / 14) * Math.PI) * 90 : 0;
  const sad = ease(f, [266, 280], [0, 1]);
  const z = ease(f, [0, 330], [1, 1.1]);
  const lookAtPop = (a: number) => f >= a && f < a + 25;
  const look = lookAtPop(102) || lookAtPop(140) || lookAtPop(175);
  return (
    <>
      <rect width={W} height={H} fill="url(#garage)" />
      <Zoom s={z} cx={540} cy={1300}>
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1={i * 95} y1={0} x2={i * 95} y2={1450} stroke="#4c311f" strokeWidth={4} opacity={0.5} />)}
        {/* window with moon */}
        <g transform="translate(760 520)">
          <rect x={-150} y={-130} width={300} height={260} fill="#14204e" {...o} strokeWidth={10} />
          <circle cx={50} cy={-40} r={50} fill="#fff4d1" />
          <circle cx={-80} cy={-80} r={4} fill="#fff" /><circle cx={-40} cy={40} r={3} fill="#fff" /><circle cx={100} cy={60} r={4} fill="#fff" />
          <line x1={0} y1={-130} x2={0} y2={130} {...o} strokeWidth={10} /><line x1={-150} y1={0} x2={150} y2={0} {...o} strokeWidth={10} />
        </g>
        {/* shelf with junk */}
        <rect x={40} y={760} width={380} height={24} fill="#8a5a2b" {...o} />
        {[[90, '#5ec7e8'], [150, '#8be07f'], [210, '#5ec7e8']].map(([x, c], i) => <rect key={i} x={x as number} y={680} width={44} height={80} rx={14} fill={c as string} {...o} strokeWidth={5} />)}
        <circle cx={320} cy={720} r={38} fill="#333" {...o} /><circle cx={320} cy={720} r={14} fill="#888" />
        {/* tally marks: nine nights */}
        {Array.from({ length: 9 }, (_, i) => {
          const at = 252 + i * 6;
          if (f < at) return null;
          const k = ease(f, [at, at + 4], [0, 1]);
          const x = 110 + i * 34 + (i >= 5 ? 26 : 0);
          return <line key={i} x1={x} y1={420} x2={x + 6} y2={420 + 120 * k} stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={0.85} />;
        })}
        {f >= 282 && <line x1={90} y1={470} x2={290} y2={500} stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={0.85 * ease(f, [282, 286], [0, 1])} />}
        <rect x={-100} y={1450} width={1300} height={700} fill="#6b4a33" {...o} />
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={-100} y1={1500 + i * 70} x2={1200} y2={1500 + i * 70} stroke="#5a3c28" strokeWidth={6} />)}
        <path d="M 540 0 L 540 170" {...o} strokeWidth={5} />
        <path d="M 540 210 L 0 1700 L 1080 1700 Z" fill="url(#bulb)" />
        <circle cx={540} cy={200} r={34} fill="#fff1b0" {...o} />
        <Rocket x={410 + shake} y={1560} s={0.92} t={f} body={body} fins={fins} dome={dome} bottles={bottles} fan={fan} umbrella={umbrella} />
        {Array.from({ length: 7 }, (_, i) => <Burst key={i} f={f} at={24 + i * 12} x={560} y={1300} r={46} />)}
        <Pop f={f} at={24} x={640} y={1180} text="BANG!" size={70} hold={10} />
        <Pop f={f} at={60} x={660} y={1160} text="BANG!" size={80} rot={8} hold={10} />
        <Smoke f={f} start={246} dur={55} n={16} x={410} y={1500} spread={260} size={52} color="#4a4a4a" seed={5} up={1.4} />
        <Pop f={f} at={250} x={250} y={1080} text="*cough*" size={64} color="#d9d9d9" rot={-12} hold={40} />
        <Pop f={f} at={268} x={600} y={980} text="*cough*" size={54} color="#d9d9d9" rot={10} hold={32} />
        <Boy x={830} y={1590 - jump} s={0.95} flip hammer={!fail} armR={fail ? (f < 262 ? 150 : 14 + 6 * (1 - sad)) : swing} armL={fail && f < 262 ? 150 : 12}
          lookX={look ? 1 : 0.6} lookY={fail ? 0.2 + sad * 0.6 : -0.2} tilt={sad * 10} soot={fail ? ease(f, [248, 254], [0, 1]) : 0}
          squash={f >= 258 && f < 264 ? 1 : 0} blink={blink(f, [70, 200, 300])} brow={fail ? -1 * sad + (f < 266 ? 1 : 0) : 0.4}
          mouth={fail ? (f < 266 ? 'o' : 'flat') : look ? 'grin' : 'smile'} />
      </Zoom>
    </>
  );
};

/* ---------------- 3. Launch ---------------- */
export const Launch: React.FC<{ f: number }> = ({ f }) => {
  const lift = f > 78 ? Math.pow((f - 78) / 30, 2) * 520 : 0;
  const screenY = 1560 - 520 * (1 - Math.exp(-lift / 2500));
  const world = lift - (1560 - screenY);
  const flame = ease(f, [66, 76], [0, 1]) * (lift > 0 ? 1.4 : 1);
  const rumble = f >= 56 && f < 110 ? lin(f, [56, 72, 110], [1, 7, 0]) : 0;
  const cs = f >= 66 && f < 140 ? lin(f, [66, 80, 140], [0, 14, 0]) : 0;
  const shx = Math.sin(f * 3.1) * cs, shy = Math.cos(f * 2.6) * cs;
  const speed = Math.min(1, lift / 3000);
  const nums: [number, string][] = [[12, '3'], [36, '2'], [60, '1']];
  return (
    <g transform={`translate(${shx} ${shy})`}>
      <rect x={-40} y={-40} width={W + 80} height={H + 80} fill="url(#night)" />
      <g transform={`translate(0 ${world * 0.06})`}><Stars f={f} n={150} seed={8} h={2600} /></g>
      <g transform={`translate(0 ${world * 0.1})`}><MoonDisc x={250} y={420} r={140} /></g>
      <g transform={`translate(0 ${world})`}>
        <House x={180} y={1450} s={1.3} wall="#7a3f3a" roof="#3a2456" />
        <House x={980} y={1430} s={0.9} />
        <rect x={-100} y={1440} width={1300} height={900} fill="#2c5a3c" {...o} />
        {Array.from({ length: 14 }, (_, i) => <rect key={i} x={-20 + i * 85} y={1330} width={26} height={120} rx={6} fill="#d8c8a8" {...o} strokeWidth={4} />)}
        <rect x={-40} y={1370} width={1200} height={16} fill="#d8c8a8" {...o} strokeWidth={4} />
        <ellipse cx={540} cy={1575} rx={190} ry={30} fill="#888" {...o} />
        <Smoke f={f} start={66} dur={70} n={20} x={540} y={1560} spread={460} size={75} seed={21} up={0.25} />
        <Smoke f={f} start={80} dur={80} n={20} x={540} y={1570} spread={620} size={90} color="#f2ede6" seed={22} up={0.3} />
      </g>
      {speed > 0.05 && Array.from({ length: 14 }, (_, i) => {
        const r = rng(i + 40); const x = r() * W; const y = ((r() * H + f * 90) % (H + 400)) - 200;
        return <line key={i} x1={x} y1={y} x2={x} y2={y + 260 * speed} stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.5 * speed} />;
      })}
      <Rocket x={540 + Math.sin(f * 2.9) * rumble} y={screenY} s={0.95} rot={Math.sin(f * 3.7) * rumble * 0.4} t={f} flame={flame}
        boy={{ lookY: -1, mouth: f > 66 ? (f > 100 ? 'grin' : 'o') : 'smile', blink: blink(f, [20, 44]), brow: f > 66 ? 1 : 0 }} />
      {nums.map(([at, t]) => <Pop key={t} f={f} at={at} x={540} y={700} text={t} size={420} color="#fff" rot={0} hold={22} />)}
      <Pop f={f} at={128} x={560} y={1300} text="ROAR!" size={190} color="#ff8a2a" rot={-10} hold={44} />
    </g>
  );
};

/* ---------------- 4. Space ---------------- */
export const Space: React.FC<{ f: number }> = ({ f }) => {
  const dusk = lin(f, [0, 60], [0, 1]);
  const mr = ease(f, [0, 180], [90, 280], Easing.in(Easing.quad));
  const clouds = rng(31);
  return (
    <>
      <rect width={W} height={H} fill="url(#space)" />
      <rect width={W} height={H} fill="#3f6fc4" opacity={1 - dusk} />
      <g opacity={dusk}><Stars f={f} n={200} seed={9} dy={f * 4} /></g>
      <MoonDisc x={lin(f, [0, 180], [820, 700])} y={lin(f, [0, 180], [380, 560])} r={mr} />
      <EarthDisc x={500} y={2500 + f * 5} r={950} spin={f * 0.004} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = clouds() * 1300 - 100, y0 = -300 - i * 260 + clouds() * 100, s = 0.8 + clouds() * 0.9;
        const y = y0 + f * 38;
        return y < 2300 ? <Cloud key={i} x={x} y={y} s={s} /> : null;
      })}
      {Array.from({ length: 10 }, (_, i) => {
        const r = rng(i + 60); const x = r() * W; const y = ((r() * H + f * 60) % (H + 400)) - 200;
        return <line key={i} x1={x} y1={y} x2={x} y2={y + 180} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.35} />;
      })}
      <Rocket x={470} y={1380 + Math.sin(f * 0.12) * 18} s={0.78} rot={16} t={f} flame={1.5}
        boy={{ lookX: 0.8, lookY: -0.9, mouth: 'grin', blink: blink(f, [50, 140]), brow: 0.6 }} />
    </>
  );
};

/* ---------------- moon ground ---------------- */
const MoonGround: React.FC<{ f: number; earth: [number, number, number] }> = ({ f, earth }) => {
  const r = rng(77);
  return (
    <>
      <rect width={W} height={H} fill="url(#space)" />
      <Stars f={f} n={180} seed={13} h={1400} />
      <EarthDisc x={earth[0]} y={earth[1]} r={earth[2]} spin={f * 0.004} />
      <path d="M -50 1380 Q 300 1330 540 1370 Q 800 1410 1130 1350 L 1130 2000 L -50 2000 Z" fill="#c4c0b6" {...o} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = r() * 1080, y = 1440 + r() * 420, rx = 50 + r() * 90;
        if (y < 1640 && x > 380 && x < 1000) return null;
        return <g key={i}><ellipse cx={x} cy={y} rx={rx} ry={rx * 0.28} fill="#a9a59b" {...o} strokeWidth={5} /><ellipse cx={x} cy={y + 4} rx={rx * 0.7} ry={rx * 0.16} fill="#97938a" /></g>;
      })}
    </>
  );
};

/* ---------------- 5. Landing ---------------- */
export const Landing: React.FC<{ f: number }> = ({ f }) => {
  const ry = ease(f, [0, 30], [-200, 1560], Easing.out(Easing.cubic));
  const flame = f < 30 ? 1 : lin(f, [30, 36], [1, 0]);
  const inDome = f < 40;
  let bx = 800, by = 1610, squash = 0;
  if (f >= 40 && f < 58) { const t = (f - 40) / 18; bx = lin(t, [0, 1], [540, 800]); by = lin(t, [0, 1], [1110, 1610]) - Math.sin(t * Math.PI) * 260; }
  else if (f >= 58) {
    const h = f < 88 ? Math.abs(Math.sin(((f - 58) / 15) * Math.PI)) : 0;
    bx = lin(f, [58, 88], [800, 860]); by = 1610 - h * 150; squash = h < 0.15 && f < 90 ? 0.8 : 0;
  }
  const holding = f < 92;
  const plant = ease(f, [90, 96], [-60, 0], Easing.in(Easing.quad));
  const proud = ease(f, [96, 104], [0, 1]);
  return (
    <Zoom s={ease(f, [0, 210], [1, 1.08])} cx={600} cy={1500}>
      <MoonGround f={f} earth={[230, 430, 120]} />
      <Smoke f={f} start={26} dur={50} n={18} x={420} y={1560} spread={420} size={55} color="#d9d5cc" seed={51} up={0.15} />
      <Rocket x={420} y={ry} s={0.85} t={f} flame={flame} boy={inDome ? { lookX: 0.9, mouth: 'o', blink: blink(f, [20]), brow: 1 } : null} />
      {!holding && <g transform={`translate(1000 ${1600 - plant})`}><Flag wave={f * 0.15} pole={260} /></g>}
      {!inDome && (
        <Boy x={bx} y={by} s={0.95} goggles="down" squash={squash} flag={holding} wave={f * 0.2}
          armR={holding ? 165 : 20 + proud * 25} armL={f < 58 ? 160 : holding ? 40 : 20 + proud * 25}
          legL={by < 1590 ? -20 : 0} legR={by < 1590 ? 25 : 0} lookX={0.3} lookY={-0.1}
          mouth={f < 58 ? 'o' : 'grin'} blink={blink(f, [120, 170])} brow={0.8} />
      )}
      <Pop f={f} at={30} x={300} y={1300} text="THUD!" size={90} color="#d9d5cc" hold={22} />
    </Zoom>
  );
};

/* ---------------- 6. Earth + title ---------------- */
export const EarthEnd: React.FC<{ f: number }> = ({ f }) => {
  const close = f >= 96 && f < 128;
  if (close) {
    return (
      <>
        <rect width={W} height={H} fill="url(#space)" />
        <Stars f={f} n={160} seed={21} />
        <EarthDisc x={880} y={330} r={200} spin={f * 0.004} />
        <Zoom s={ease(f, [96, 128], [1, 1.06])} cx={540} cy={1100}>
          <Boy x={540} y={2280} s={2.6} goggles="up" lookX={-0.2} lookY={-0.3} mouth="grin" brow={0.6} blink={blink(f, [112])} tilt={ease(f, [96, 106], [-8, 4])} />
        </Zoom>
      </>
    );
  }
  const z = f < 96 ? ease(f, [0, 96], [1.15, 1.0]) : ease(f, [128, 210], [1.0, 1.06]);
  return (
    <Zoom s={z} cx={540} cy={1300}>
      <MoonGround f={f} earth={[540, 640, 280]} />
      <Rocket x={180} y={1560} s={0.55} t={f} />
      <g transform="translate(830 1600)"><Flag wave={f * 0.15} pole={260} /></g>
      <path d="M 430 1560 Q 440 1470 540 1460 Q 640 1470 650 1560 Z" fill="#9d998f" {...o} />
      <BoyBack x={540} y={1610} s={0.95} tilt={Math.sin(f * 0.05) * 4} armR={f >= 30 && f < 80 ? 150 + Math.sin((f - 30) * 0.35) * 18 : 18} armL={18} />
    </Zoom>
  );
};
