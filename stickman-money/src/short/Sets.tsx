import React from 'react';
import { noise, rand } from '../lib/anim';
import { FONT } from '../world/World';

/** Vertical 1080x1920 sets in the "3D world + flat toon characters" look of template ref_10172:
 *  gradient skies with sun glow, perspective roads to a vanishing point, layered foliage, practical lights. */

export const W = 1080, H = 1920;
export const INK = '#111214';
export const PAL = {
  skyTop: '#5fa6e6', skyBot: '#d9eefc', grass: '#5d9a3e', grassDark: '#3f7a2c', grassHi: '#86c25a',
  wheat: '#e2bd55', wheatDark: '#c79b37', road: '#474a52', roadEdge: '#f4f4f0', lane: '#f2c230',
  leaf: '#4d7136', leafDark: '#2f4d22', leafHi: '#7aa84a', bark: '#5a4331',
  nightTop: '#0b0f1a', nightBot: '#2a3346', fog: '#9aa7bd', warmGlow: '#ffb347', red: '#d23a3a',
};

// ------------------------------------------------------------------ sky & atmosphere
export const Sky: React.FC<{ id: string; top?: string; bot?: string; hz?: number; sun?: [number, number]; sunO?: number }> = ({ id, top = PAL.skyTop, bot = PAL.skyBot, hz = 900, sun, sunO = 1 }) => (
  <g>
    <defs>
      <linearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bot} /></linearGradient>
      <radialGradient id={`sun${id}`}><stop offset="0" stopColor="#fffdf0" stopOpacity={1} /><stop offset="0.15" stopColor="#fff6d0" stopOpacity={0.9} /><stop offset="1" stopColor="#fff2c0" stopOpacity={0} /></radialGradient>
    </defs>
    <rect x={-200} y={-600} width={W + 400} height={H + 1400} fill={`url(#sky${id})`} />
    {sun && <circle cx={sun[0]} cy={sun[1]} r={420} fill={`url(#sun${id})`} opacity={sunO} />}
  </g>
);

export const Clouds: React.FC<{ f: number; y?: number; n?: number; seed?: number; o?: number; dark?: boolean; s?: number }> = ({ f, y = 260, n = 5, seed = 1, o = 1, dark, s = 1 }) => (
  <g opacity={o}>
    {Array.from({ length: n }).map((_, i) => {
      const x = ((rand(i, seed) * 1500 + f * (0.25 + rand(i, seed + 2) * 0.3)) % 1700) - 300;
      const yy = y + rand(i, seed + 4) * 320 - 160; const k = (0.7 + rand(i, seed + 6) * 0.8) * s;
      const top = dark ? '#3b4252' : '#ffffff', sh = dark ? '#262b36' : '#c9dcef';
      return (
        <g key={i} transform={`translate(${x},${yy}) scale(${k})`}>
          <ellipse cx={0} cy={14} rx={150} ry={34} fill={sh} />
          <circle cx={-70} cy={0} r={48} fill={top} /><circle cx={-10} cy={-28} r={66} fill={top} /><circle cx={60} cy={-6} r={50} fill={top} /><circle cx={110} cy={10} r={34} fill={top} />
          <ellipse cx={10} cy={20} rx={140} ry={22} fill={sh} opacity={0.6} />
        </g>
      );
    })}
  </g>
);

export const GodRays: React.FC<{ x: number; y: number; f: number; o?: number; n?: number; color?: string }> = ({ x, y, f, o = 0.35, n = 14, color = '#ffffff' }) => (
  <g opacity={o} style={{ mixBlendMode: 'screen' as any }}>
    {Array.from({ length: n }).map((_, i) => {
      const a = (i / n) * 360 + f * 0.15 + noise(i, 3) * 8;
      const w = 6 + rand(i, 9) * 10;
      return <polygon key={i} points={`0,0 ${-w},-1600 ${w},-1600`} fill={color} opacity={0.35 + rand(i, 2) * 0.4} transform={`translate(${x},${y}) rotate(${a})`} />;
    })}
  </g>
);

// ------------------------------------------------------------------ perspective ground
/** Road to a vanishing point (vx, hz). Center dashes scroll with `travel` to fake forward motion. */
export const Road: React.FC<{ vx?: number; hz: number; wb?: number; travel?: number; night?: boolean; fields?: 'wheat' | 'grass' | 'none'; lanes?: 'yellow' | 'none' }> = ({ vx = 540, hz, wb = 1500, travel = 0, night, fields = 'wheat', lanes = 'yellow' }) => {
  const by = H + 40, L = vx - wb / 2, R = vx + wb / 2;
  const at = (t: number, side: number) => vx + (side * wb) / 2 * t; // t: 0 at horizon -> 1 at bottom
  const yAt = (t: number) => hz + (by - hz) * t;
  const dashes = [];
  for (let k = 0; k < 26; k++) {
    const d0 = 1 + k * 1.0 - (travel % 1.0);
    const t0 = 1 / d0, t1 = 1 / (d0 + 0.45);
    if (t0 > 1.4) continue;
    const w0 = 9 * t0 * (wb / 1500), w1 = 9 * t1 * (wb / 1500);
    dashes.push(<polygon key={k} points={`${vx - w0},${yAt(t0)} ${vx + w0},${yAt(t0)} ${vx + w1},${yAt(t1)} ${vx - w1},${yAt(t1)}`} fill={PAL.lane} opacity={night ? 0.75 : 1} />);
  }
  const fieldCol = fields === 'wheat' ? PAL.wheat : PAL.grass;
  const fieldDark = fields === 'wheat' ? PAL.wheatDark : PAL.grassDark;
  return (
    <g>
      {fields !== 'none' && <rect x={-300} y={hz} width={W + 600} height={H - hz + 100} fill={night ? '#1d2a22' : fieldCol} />}
      {fields !== 'none' && Array.from({ length: 22 }).map((_, i) => {
        const ex = -2600 + i * 300;
        return <polygon key={i} points={`${vx},${hz} ${ex},${by} ${ex + 150},${by}`} fill={night ? '#16211a' : fieldDark} opacity={0.45} />;
      })}
      {/* grass verges */}
      <polygon points={`${vx - 10},${hz} ${vx + 10},${hz} ${R + 520},${by} ${L - 520},${by}`} fill={night ? '#1a2a1a' : PAL.grass} />
      <polygon points={`${vx - 5},${hz} ${vx + 5},${hz} ${R + 200},${by} ${L - 200},${by}`} fill={night ? '#22351f' : PAL.grassHi} opacity={0.55} />
      <polygon points={`${vx - 4},${hz} ${vx + 4},${hz} ${R},${by} ${L},${by}`} fill={night ? '#22252c' : PAL.road} />
      <polyline points={`${vx - 3},${hz} ${at(1, -1) + 40},${by}`} stroke={PAL.roadEdge} strokeWidth={14} fill="none" opacity={night ? 0.5 : 0.95} />
      <polyline points={`${vx + 3},${hz} ${at(1, 1) - 40},${by}`} stroke={PAL.roadEdge} strokeWidth={14} fill="none" opacity={night ? 0.5 : 0.95} />
      {lanes === 'yellow' && dashes}
    </g>
  );
};

/** Hazy distant hills on the horizon (aerial perspective). */
export const Hills: React.FC<{ hz: number; night?: boolean; seed?: number }> = ({ hz, night, seed = 1 }) => (
  <g>
    <path d={`M-200,${hz} ${Array.from({ length: 9 }).map((_, i) => `Q${i * 180 - 110},${hz - 60 - rand(i, seed) * 70} ${i * 180 - 20},${hz - 10}`).join(' ')} L1400,${hz + 5} L-200,${hz + 5}Z`} fill={night ? '#1b2232' : '#9fbad3'} opacity={0.9} />
    <rect x={-200} y={hz - 40} width={W + 400} height={60} fill={night ? '#2a3346' : '#e6f1f8'} opacity={0.45} />
  </g>
);

// ------------------------------------------------------------------ foliage
export const BigTree: React.FC<{ x: number; y: number; s?: number; f?: number; seed?: number; night?: boolean }> = ({ x, y, s = 1, f = 0, seed = 0, night }) => {
  const sw = Math.sin(f / 35 + seed) * 1.5;
  const k = night ? 0.35 : 1;
  const col = (c: string) => (night ? '#1f2b1c' : c);
  const blobs: [number, number, number, string][] = [
    [-150, -470, 130, PAL.leafDark], [150, -470, 130, PAL.leafDark], [0, -560, 160, PAL.leafDark],
    [-110, -520, 120, PAL.leaf], [110, -520, 120, PAL.leaf], [0, -620, 120, PAL.leaf], [-200, -420, 90, PAL.leaf], [200, -420, 90, PAL.leaf],
    [-60, -600, 70, PAL.leafHi], [70, -560, 60, PAL.leafHi], [-160, -510, 50, PAL.leafHi],
  ];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={30} cy={6} rx={260} ry={34} fill="#000" opacity={0.18 * k} />
      <path d="M-34,0 Q-26,-200 -18,-330 L-90,-430 L-70,-436 L-6,-360 L4,-470 L22,-470 L20,-360 L90,-440 L104,-428 L24,-320 Q30,-160 40,0Z" fill={night ? '#151a14' : PAL.bark} stroke={INK} strokeWidth={4} />
      <g transform={`rotate(${sw},0,-330)`}>
        {blobs.map(([bx, by, r, c], i) => <circle key={i} cx={bx + noise(f / 50, i) * 3} cy={by} r={r} fill={col(c)} />)}
        {!night && Array.from({ length: 26 }).map((_, i) => <circle key={i} cx={(rand(i, seed) - 0.5) * 460} cy={-640 + rand(i, seed + 1) * 300} r={10 + rand(i, 5) * 12} fill={PAL.leafHi} opacity={0.6} />)}
      </g>
    </g>
  );
};

export const Fence: React.FC<{ y: number; x0?: number; x1?: number; s?: number }> = ({ y, x0 = -50, x1 = 1130, s = 1 }) => (
  <g stroke="#6b5a45" strokeWidth={8 * s}>
    {Array.from({ length: Math.ceil((x1 - x0) / (160 * s)) + 1 }).map((_, i) => <line key={i} x1={x0 + i * 160 * s} y1={y} x2={x0 + i * 160 * s} y2={y - 110 * s} />)}
    <line x1={x0} y1={y - 85 * s} x2={x1} y2={y - 85 * s} strokeWidth={4 * s} stroke="#8a7a66" />
    <line x1={x0} y1={y - 45 * s} x2={x1} y2={y - 45 * s} strokeWidth={4 * s} stroke="#8a7a66" />
  </g>
);

export const GrassTufts: React.FC<{ y: number; n?: number; seed?: number; s?: number; night?: boolean }> = ({ y, n = 40, seed = 3, s = 1, night }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const x = rand(i, seed) * 1200 - 60, yy = y + rand(i, seed + 1) * 160, k = (0.6 + rand(i, seed + 2)) * s;
      return <path key={i} d={`M${x},${yy} l${-10 * k},${-38 * k} M${x},${yy} l${2 * k},${-48 * k} M${x},${yy} l${12 * k},${-34 * k}`} stroke={night ? '#2b4128' : i % 3 ? PAL.grassDark : PAL.grassHi} strokeWidth={5 * k} strokeLinecap="round" />;
    })}
  </g>
);

// ------------------------------------------------------------------ signage
/** Roadside scoreboard: the recurring "HAPPINESS LEVEL" counter (template's "days since last crash" sign). */
export const HappySign: React.FC<{ x: number; y: number; s?: number; val: number; flip?: number; glow?: number }> = ({ x, y, s = 1, val, flip = 1, glow = 0 }) => {
  const col = val >= 8 ? '#2bb34a' : val >= 6 ? '#e6a22a' : '#e04a3a';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-130} y={-40} width={16} height={460} fill="#7a7f88" stroke={INK} strokeWidth={4} />
      <rect x={114} y={-40} width={16} height={460} fill="#7a7f88" stroke={INK} strokeWidth={4} />
      {glow > 0 && <rect x={-200} y={-330} width={400} height={360} rx={40} fill={col} opacity={0.25 * glow} />}
      <rect x={-170} y={-300} width={340} height={300} rx={16} fill="#f6f4ee" stroke={INK} strokeWidth={8} />
      <rect x={-170} y={-300} width={340} height={78} rx={14} fill={PAL.red} stroke={INK} strokeWidth={8} />
      <text x={0} y={-270} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#fff">HAPPINESS</text>
      <text x={0} y={-234} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={28} fill="#fff">LEVEL</text>
      <rect x={-92} y={-206} width={184} height={186} rx={10} fill="#16181c" />
      <g transform={`translate(0,-113) scale(1,${Math.max(0.05, flip)})`}>
        <text x={0} y={52} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={150} fill={col}>{val}</text>
      </g>
      <line x1={-92} y1={-113} x2={92} y2={-113} stroke="#000" strokeWidth={4} opacity={0.6} />
    </g>
  );
};

export const HighwaySign: React.FC<{ x: number; y: number; s?: number; lines: string[]; o?: number }> = ({ x, y, s = 1, lines, o = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <rect x={-8} y={0} width={16} height={520} fill="#5d636d" />
    <rect x={-300} y={-60 - lines.length * 90} width={600} height={60 + lines.length * 90} rx={20} fill="#1f6b43" stroke="#e9f2ea" strokeWidth={10} />
    {lines.map((l, i) => <text key={i} x={0} y={-30 - (lines.length - 1 - i) * 90} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={78} fill="#f2f6f2">{l}</text>)}
  </g>
);

/** Marquee arrow with chasing bulbs (store sign). */
export const Marquee: React.FC<{ x: number; y: number; s?: number; f: number; text: string[]; on?: number }> = ({ x, y, s = 1, f, text, on = 1 }) => {
  const bulbs = [];
  const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const a = Math.PI * 0.35 + (i / 40) * Math.PI * 1.25; pts.push([Math.cos(a) * 230, Math.sin(a) * 230 - 40]); }
  for (let i = 0; i < pts.length; i += 2) {
    const lit = on > 0.5 && ((i / 2 + Math.floor(f / 3)) % 3 !== 0);
    bulbs.push(<circle key={i} cx={pts[i][0]} cy={pts[i][1]} r={13} fill={lit ? '#fff3c2' : '#7a5b3a'} />);
    if (lit) bulbs.push(<circle key={'g' + i} cx={pts[i][0]} cy={pts[i][1]} r={26} fill="#ffcf6b" opacity={0.35} />);
  }
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')} stroke={PAL.red} strokeWidth={70} fill="none" strokeLinecap="round" />
      <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')} stroke={INK} strokeWidth={78} fill="none" strokeLinecap="round" opacity={0.0} />
      <polygon points={`${pts[40][0] - 70},${pts[40][1] - 50} ${pts[40][0] + 80},${pts[40][1] - 10} ${pts[40][0] - 10},${pts[40][1] + 110}`} fill={PAL.red} stroke={INK} strokeWidth={6} />
      {bulbs}
      <rect x={-150} y={-190} width={300} height={260} rx={18} fill="#f6efe0" stroke={INK} strokeWidth={8} />
      {text.map((t, i) => <text key={i} x={0} y={-120 + i * 78} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={66} fill={PAL.red}>{t}</text>)}
    </g>
  );
};

// ------------------------------------------------------------------ buildings & vehicles
export const Mansion: React.FC<{ x: number; y: number; s?: number; build?: number; night?: boolean }> = ({ x, y, s = 1, build = 1, night }) => (
  <g transform={`translate(${x},${y}) scale(${s},${s * Math.max(0.01, build)})`}>
    <rect x={-460} y={-520} width={920} height={520} fill={night ? '#3d4250' : '#f3efe6'} stroke={INK} strokeWidth={8} />
    <polygon points="-500,-520 0,-760 500,-520" fill={night ? '#2c303b' : '#9b4b3c'} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <polygon points="-220,-520 0,-650 220,-520" fill={night ? '#3d4250' : '#f9f6ee'} stroke={INK} strokeWidth={6} />
    {[-170, -60, 60, 170].map((cx) => <rect key={cx} x={cx - 18} y={-520} width={36} height={520} fill={night ? '#4a4f5e' : '#ffffff'} stroke={INK} strokeWidth={5} />)}
    {[-380, -280, 280, 380].map((cx) => [-430, -230].map((cy) => <rect key={cx + '' + cy} x={cx - 38} y={cy} width={76} height={110} fill={night ? '#f2c96b' : '#8fb8dc'} stroke={INK} strokeWidth={5} />))}
    <rect x={-60} y={-200} width={120} height={200} rx={10} fill="#6b4a33" stroke={INK} strokeWidth={6} />
    <rect x={-480} y={-14} width={960} height={14} fill="#cfc8b8" />
  </g>
);

export const Yacht: React.FC<{ x: number; y: number; s?: number; f: number; big?: number }> = ({ x, y, s = 1, f, big = 1 }) => (
  <g transform={`translate(${x},${y + Math.sin(f / 14) * 6}) rotate(${Math.sin(f / 20) * 1.5}) scale(${s})`}>
    <path d={`M${-420 * big},-60 L${430 * big},-60 L${330 * big},60 L${-360 * big},60Z`} fill="#f8f8f6" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <rect x={-360 * big} y={-10} width={720 * big} height={12} fill="#1c4f8a" />
    <path d={`M${-240 * big},-60 L${-200 * big},-170 L${200 * big},-170 L${280 * big},-60Z`} fill="#f1f1ee" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <rect x={-170 * big} y={-150} width={340 * big} height={44} rx={8} fill="#26384f" />
    {big > 1.2 && <path d={`M${-120 * big},-170 L${-90 * big},-250 L${120 * big},-250 L${160 * big},-170Z`} fill="#f1f1ee" stroke={INK} strokeWidth={7} />}
    <line x1={0} y1={big > 1.2 ? -250 : -170} x2={0} y2={-330 * Math.min(1.4, big)} stroke={INK} strokeWidth={6} />
    <path d={`M0,${-330 * Math.min(1.4, big)} l60,16 l-60,16Z`} fill={PAL.red} />
  </g>
);

export const Sea: React.FC<{ hz: number; f: number; night?: boolean }> = ({ hz, f, night }) => (
  <g>
    <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={night ? '#1b2a3d' : '#3f8fc6'} /><stop offset="1" stopColor={night ? '#0d1520' : '#1d5f93'} /></linearGradient></defs>
    <rect x={-200} y={hz} width={W + 400} height={H - hz + 200} fill="url(#sea)" />
    {Array.from({ length: 30 }).map((_, i) => {
      const t = rand(i, 4), yy = hz + 20 + t * t * (H - hz), w = 30 + t * 140;
      const xx = ((rand(i, 7) * 1400 + f * (1 + t * 3)) % 1400) - 160;
      return <rect key={i} x={xx} y={yy} width={w} height={3 + t * 6} rx={3} fill="#ffffff" opacity={0.35} />;
    })}
  </g>
);

export const Store: React.FC<{ x: number; y: number; s?: number; open?: number; night?: boolean }> = ({ x, y, s = 1, open = 0, night }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-380} y={-560} width={760} height={560} fill={night ? '#30343f' : '#e9e2d2'} stroke={INK} strokeWidth={8} />
    <rect x={-400} y={-600} width={800} height={70} fill="#2f6f8f" stroke={INK} strokeWidth={8} />
    <text x={0} y={-550} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={48} fill="#fff">THE NEXT THING</text>
    {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M${-380 + i * 95},-530 l95,0 l0,60 q-47,30 -95,0z`} fill={i % 2 ? '#f6f4ee' : '#d23a3a'} stroke={INK} strokeWidth={4} />)}
    <rect x={-330} y={-400} width={260} height={260} fill="#9cc6e4" stroke={INK} strokeWidth={6} />
    <rect x={70} y={-400} width={260} height={260} fill="#9cc6e4" stroke={INK} strokeWidth={6} />
    <text x={-200} y={-250} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={46} fill="#d23a3a" transform="rotate(-8,-200,-260)">NEW!</text>
    <text x={200} y={-250} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={42} fill="#d23a3a" transform="rotate(6,200,-260)">BIGGER!</text>
    <rect x={-70} y={-250} width={140} height={250} fill="#3a2a20" stroke={INK} strokeWidth={6} />
    <rect x={-70} y={-250} width={140 * (1 - open)} height={250} fill="#7a5a3f" stroke={INK} strokeWidth={6} />
  </g>
);

export const SportsCar: React.FC<{ x: number; y: number; s?: number; facing?: number; f: number; speed?: number; color?: string; convertible?: boolean }> = ({ x, y, s = 1, facing = 1, f, speed = 0, color = '#d8262e', convertible }) => (
  <g transform={`translate(${x},${y}) scale(${s * facing},${s})`}>
    {speed > 0 && Array.from({ length: 6 }).map((_, i) => <rect key={i} x={-560 - rand(i, 3) * 200} y={-160 + i * 26} width={200 + rand(i, 5) * 200} height={6} rx={3} fill="#fff" opacity={0.5 * Math.min(1, speed)} />)}
    <ellipse cx={0} cy={4} rx={290} ry={22} fill="#000" opacity={0.25} />
    {convertible ? <g>
      <path d="M70,-104 L110,-170" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <path d="M74,-108 L104,-160" stroke="#bfe0f2" strokeWidth={5} opacity={0.8} />
      <path d="M-290,-30 L-290,-70 Q-280,-96 -200,-104 L170,-104 Q270,-98 296,-66 L296,-30Z" fill={color} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <rect x={-200} y={-112} width={220} height={14} rx={6} fill="#3a2a22" stroke={INK} strokeWidth={4} />
    </g> : <g>
    <path d="M-290,-30 L-290,-70 Q-280,-96 -200,-104 L-110,-160 Q-20,-178 80,-160 L170,-104 Q270,-98 296,-66 L296,-30Z" fill={color} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d="M-96,-148 L-14,-162 L-14,-108 L-160,-106Z M8,-162 Q70,-158 140,-108 L8,-108Z" fill="#2b3a4a" />
    </g>}
    <path d="M-280,-62 L290,-62" stroke="#fff" strokeWidth={4} opacity={0.5} />
    <rect x={276} y={-92} width={20} height={14} fill="#fff3b0" />
    {[-180, 190].map((wx) => (
      <g key={wx} transform={`translate(${wx},-30) rotate(${f * speed * 25})`}><circle r={44} fill={INK} /><circle r={22} fill="#c9ccd2" /><line x1={-22} y1={0} x2={22} y2={0} stroke={INK} strokeWidth={5} /><line x1={0} y1={-22} x2={0} y2={22} stroke={INK} strokeWidth={5} /></g>
    ))}
  </g>
);

// ------------------------------------------------------------------ small props
export const LawnChair: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeWidth={5}>
    <line x1={-60} y1={0} x2={30} y2={-70} /><line x1={60} y1={0} x2={-20} y2={-60} />
    <path d="M-70,-62 L40,-62 L70,-150 L-20,-160Z" fill="#7fc6c9" />
    {[0, 1, 2, 3].map((i) => <line key={i} x1={-60 + i * 28} y1={-62} x2={-14 + i * 26} y2={-158} stroke="#f6f4ee" strokeWidth={6} />)}
  </g>
);

export const CreditCard: React.FC<{ s?: number; half?: 0 | 1 | 2; color?: string }> = ({ s = 1, half = 0, color = '#c9a640' }) => {
  const clip = half === 1 ? 'M-90,-60 L0,-60 L0,60 L-90,60Z' : half === 2 ? 'M0,-60 L90,-60 L90,60 L0,60Z' : 'M-90,-60 L90,-60 L90,60 L-90,60Z';
  return (
    <g transform={`scale(${s})`}>
      <clipPath id={`cc${half}${color.slice(1)}`}><path d={clip} /></clipPath>
      <g clipPath={`url(#cc${half}${color.slice(1)})`}>
        <rect x={-85} y={-54} width={170} height={108} rx={12} fill={color} stroke={INK} strokeWidth={5} />
        <rect x={-62} y={-24} width={34} height={26} rx={4} fill="#e8d18a" stroke={INK} strokeWidth={2} />
        <text x={-60} y={34} fontFamily={FONT} fontWeight={800} fontSize={14} fill="#1b1b1b">**** **** 4291</text>
      </g>
    </g>
  );
};

export const Scissors: React.FC<{ open: number; s?: number }> = ({ open, s = 1 }) => (
  <g transform={`scale(${s})`}>
    {[1, -1].map((k) => (
      <g key={k} transform={`rotate(${k * open * 22})`}>
        <path d={`M0,${k * 6} L250,${-k * 4} Q180,${-k * 26} 0,${-k * 18} Z`} fill="#d7dbe2" stroke={INK} strokeWidth={4} />
        <ellipse cx={-70} cy={k * 36} rx={46} ry={30} fill="none" stroke="#d23a3a" strokeWidth={16} />
      </g>
    ))}
    <circle r={8} fill={INK} />
  </g>
);

export const MoneyRain: React.FC<{ f: number; n?: number; o?: number; y0?: number }> = ({ f, n = 26, o = 1, y0 = -200 }) => (
  <g opacity={o}>
    {Array.from({ length: n }).map((_, i) => {
      const sp = 7 + rand(i, 3) * 7, x = rand(i, 1) * 1180 - 50 + Math.sin(f / 12 + i) * 40;
      const y = ((y0 + rand(i, 2) * 2200 + f * sp) % 2200) - 150;
      return (
        <g key={i} transform={`translate(${x},${y}) rotate(${Math.sin(f / 9 + i) * 50}) scale(${1.2 + rand(i, 8) * 0.6},${Math.cos(f / 7 + i)})`}>
          <rect x={-46} y={-22} width={92} height={44} rx={4} fill="#9bc48a" stroke="#4d6340" strokeWidth={3} />
          <text y={7} fontSize={20} textAnchor="middle" fontFamily={FONT} fontWeight={900} fill="#3e5a32">$</text>
        </g>
      );
    })}
  </g>
);

export const Confetti: React.FC<{ f: number; f0: number; n?: number }> = ({ f, f0, n = 70 }) => {
  const t = f - f0; if (t < 0) return null;
  const cols = ['#d23a3a', '#f2c230', '#2bb34a', '#3f8fc6', '#ffffff', '#e08a2e'];
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const a = rand(i, 3) * Math.PI * 2, v = 14 + rand(i, 4) * 22;
        const x = 540 + Math.cos(a) * v * t, y = 900 + Math.sin(a) * v * t * 0.8 + 0.9 * t * t;
        return <rect key={i} x={x} y={y} width={16} height={26} fill={cols[i % 6]} transform={`rotate(${t * 20 + i * 40},${x},${y})`} opacity={Math.max(0, 1 - t / 70)} />;
      })}
    </g>
  );
};

export const Rain: React.FC<{ f: number; n?: number; o?: number }> = ({ f, n = 140, o = 0.5 }) => (
  <g opacity={o}>
    {Array.from({ length: n }).map((_, i) => {
      const x = rand(i, 11) * 1300 - 100, sp = 50 + rand(i, 12) * 30;
      const y = ((rand(i, 13) * 2100 + f * sp) % 2100) - 100;
      return <line key={i} x1={x} y1={y} x2={x - 10} y2={y + 60} stroke="#c8d6ea" strokeWidth={3} />;
    })}
  </g>
);

export const Boxes: React.FC<{ x: number; y: number; n: number; f: number; labels: string[] }> = ({ x, y, n, f, labels }) => (
  <g transform={`translate(${x},${y})`}>
    {Array.from({ length: Math.ceil(n) }).map((_, i) => {
      const k = Math.min(1, n - i), w = 300 - i * 18;
      const yy = -i * 150 - 150 + (1 - k) * -300;
      return (
        <g key={i} opacity={k} transform={`translate(${noise(i, 5) * 20},${yy})`}>
          <rect x={-w / 2} y={0} width={w} height={150} fill="#c89b62" stroke={INK} strokeWidth={6} />
          <rect x={-18} y={0} width={36} height={150} fill="#e3c08a" />
          <text x={0} y={92} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#3b2a1a">{labels[i % labels.length]}</text>
        </g>
      );
    })}
  </g>
);
