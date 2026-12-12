import React from 'react';

export const INK = '#1d1612';
export type Limb = [number, number]; // [upper absolute deg, lower relative deg]; 0 = straight down, + = toward screen-right
export type Expr = 'neutral' | 'shock' | 'smug' | 'strain' | 'happy' | 'worried' | 'calm' | 'pain';
export type Pose = { lean?: number; armL: Limb; armR: Limb; legL: Limb; legR: Limb; headTilt?: number; drop?: number };
export type Look = {
  skin: string;
  top: string;
  top2?: string; // accent (buttons, lapels)
  bottom: string;
  shoe: string;
  sleeve: 'long' | 'short' | 'none';
  hair: 'bald' | 'bun' | 'short' | 'bob';
  hairColor: string;
  mustache?: boolean;
  glasses?: boolean;
  band?: string; // headband colour
  outfit?: 'cardigan' | 'tank' | 'coat' | 'tee';
};

export const WALT: Look = {
  skin: '#f3c9a4', top: '#c99a5b', top2: '#7a4f2a', bottom: '#5b4a3e', shoe: '#f4f1ea', sleeve: 'long',
  hair: 'bald', hairColor: '#f2f2f2', mustache: true, glasses: true, outfit: 'cardigan',
};
export const ROSA: Look = {
  skin: '#e2a982', top: '#2fb5a5', bottom: '#3c3f6b', shoe: '#e2a982', sleeve: 'none',
  hair: 'bun', hairColor: '#cfd0d6', outfit: 'tank',
};
export const DOC: Look = {
  skin: '#a86f4c', top: '#f7f8fa', top2: '#9fb7c9', bottom: '#2f3a4a', shoe: '#2a2a2a', sleeve: 'long',
  hair: 'bob', hairColor: '#2a1d17', glasses: true, outfit: 'coat',
};
export const extras: Look[] = [
  { skin: '#f0c19c', top: '#e06a5a', bottom: '#2e3550', shoe: '#f0c19c', sleeve: 'short', hair: 'short', hairColor: '#d9d9d9', mustache: true, outfit: 'tee' },
  { skin: '#7d4c34', top: '#f2b733', bottom: '#4a3a64', shoe: '#7d4c34', sleeve: 'none', hair: 'bob', hairColor: '#e8e8e8', outfit: 'tank' },
  { skin: '#e9b48d', top: '#6f8fd6', bottom: '#30323a', shoe: '#e9b48d', sleeve: 'short', hair: 'bun', hairColor: '#9b9ba3', glasses: true, outfit: 'tee' },
];

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (a: number, l: number) => [Math.sin(rad(a)) * l, Math.cos(rad(a)) * l] as const;
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

/** Screen position of the end of an arm/leg (no lean), for props held in a hand. */
export const limbEnd = (x: number, y: number, s: number, p0: [number, number], a1: number, a2: number, l1 = 98, l2 = 92) => {
  const d1 = dir(a1, l1); const d2 = dir(a1 + a2, l2);
  return [x + s * (p0[0] + d1[0] + d2[0]), y + s * (p0[1] + d1[1] + d2[1])] as const;
};

const LimbPath: React.FC<{ p0: readonly number[]; a: Limb; l1: number; l2: number; w: number; c1: string; c2: string; end: 'hand' | 'foot'; endColor: string; side: -1 | 1 }> = ({ p0, a, l1, l2, w, c1, c2, end, endColor, side }) => {
  const d1 = dir(a[0], l1);
  const p1 = [p0[0] + d1[0], p0[1] + d1[1]];
  const d2 = dir(a[0] + a[1], l2);
  const p2 = [p1[0] + d2[0], p1[1] + d2[1]];
  const seg = (q0: number[] | readonly number[], q1: number[]) => `M${q0[0]},${q0[1]} L${q1[0]},${q1[1]}`;
  const all = `M${p0[0]},${p0[1]} L${p1[0]},${p1[1]} L${p2[0]},${p2[1]}`;
  const footA = a[0] + a[1];
  return (
    <g>
      <path d={all} stroke={INK} strokeWidth={w + 13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={seg(p0, p1)} stroke={c1} strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={seg(p1, p2)} stroke={c2} strokeWidth={w} fill="none" strokeLinecap="round" />
      {/* shadow side for volume */}
      <path d={all} stroke="rgba(0,0,0,0.16)" strokeWidth={w * 0.35} fill="none" strokeLinecap="round" strokeLinejoin="round" transform={`translate(${w * 0.28},0)`} />
      <path d={all} stroke="rgba(255,255,255,0.22)" strokeWidth={w * 0.18} fill="none" strokeLinecap="round" strokeLinejoin="round" transform={`translate(${-w * 0.25},0)`} />
      {end === 'hand' ? (
        <circle cx={p2[0]} cy={p2[1]} r={w * 0.62} fill={endColor} stroke={INK} strokeWidth={6} />
      ) : (
        <g transform={`translate(${p2[0]},${p2[1]}) rotate(${-footA})`}>
          <ellipse cx={side * 22} cy={6} rx={44} ry={24} fill={endColor} stroke={INK} strokeWidth={6.5} />
          <ellipse cx={side * 14} cy={-2} rx={22} ry={8} fill="rgba(255,255,255,0.35)" />
        </g>
      )}
    </g>
  );
};

export const Face: React.FC<{ look: Look; expr: Expr; talk: number; blink: boolean; pupil: [number, number] }> = ({ look, expr, talk, blink, pupil }) => {
  const wide = expr === 'shock' || expr === 'pain';
  const eRx = wide ? 30 : 26;
  const eRy = wide ? 37 : 31;
  const pr = wide ? 8 : 12;
  const squint = expr === 'strain' || expr === 'happy' || expr === 'calm';
  const brow = (s: -1 | 1) => {
    const x = s * 40;
    const lift = { neutral: 0, shock: -16, smug: s > 0 ? -14 : 4, strain: 8, happy: -6, worried: 0, calm: -2, pain: 6 }[expr];
    const tiltIn = { neutral: 0, shock: -4, smug: 0, strain: 12, happy: 0, worried: -12, calm: 0, pain: -10 }[expr];
    return (
      <path d={`M${x - s * 26},${-52 + lift + (s < 0 ? -tiltIn : -tiltIn) * 0} Q${x},${-64 + lift} ${x + s * 26},${-52 + lift}`}
        transform={`rotate(${s * tiltIn * 0.9},${x},${-56 + lift})`} stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />
    );
  };
  const eye = (s: -1 | 1) => {
    const x = s * 40;
    if (blink || squint) {
      const up = expr === 'happy' || expr === 'calm';
      return <path d={up ? `M${x - 22},${0} Q${x},${-20} ${x + 22},${0}` : `M${x - 22},${-6} L${x + 20},${2}`.replace('-6', s > 0 ? '2' : '-6')} stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />;
    }
    return (
      <g>
        <ellipse cx={x} cy={-4} rx={eRx} ry={eRy} fill="#fff" stroke={INK} strokeWidth={6} />
        <circle cx={x + pupil[0] * (eRx - pr - 4)} cy={-4 + pupil[1] * (eRy - pr - 6)} r={pr} fill={INK} />
        <circle cx={x + pupil[0] * (eRx - pr - 4) - 4} cy={-8 + pupil[1] * (eRy - pr - 6)} r={pr * 0.3} fill="#fff" />
        {expr === 'smug' && <rect x={x - eRx - 2} y={-4 - eRy - 2} width={eRx * 2 + 4} height={eRy * 0.9} fill={look.skin} stroke="none" />}
        {expr === 'smug' && <path d={`M${x - eRx},${-4 - eRy * 0.1} L${x + eRx},${-4 - eRy * 0.1}`} stroke={INK} strokeWidth={6} />}
      </g>
    );
  };
  const m = 74;
  let mouth: React.ReactNode;
  const open = Math.max(0, Math.min(1, talk));
  if (expr === 'shock' || expr === 'pain') mouth = <ellipse cx={0} cy={m + 6} rx={18 + open * 4} ry={20 + open * 8} fill="#5a1d1d" stroke={INK} strokeWidth={6} />;
  else if (expr === 'strain') mouth = (
    <g><rect x={-30} y={m - 10} width={60} height={24} rx={8} fill="#fff" stroke={INK} strokeWidth={6} />
      {[-12, 3, 18].map((x) => <line key={x} x1={x - 3} y1={m - 10} x2={x - 3} y2={m + 14} stroke={INK} strokeWidth={3} />)}</g>
  );
  else if (expr === 'happy') mouth = <path d={`M-30,${m - 6} Q0,${m + 30 + open * 8} 30,${m - 6} Z`} fill="#5a1d1d" stroke={INK} strokeWidth={6} strokeLinejoin="round" />;
  else if (expr === 'smug') mouth = <path d={`M-22,${m + 2} Q8,${m + 12} 28,${m - 8}`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />;
  else if (expr === 'worried') mouth = <path d={`M-22,${m + 6} Q-11,${m - 4} 0,${m + 6} Q11,${m + 14} 22,${m + 4}`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />;
  else if (open > 0.15) mouth = <ellipse cx={0} cy={m + 2} rx={16} ry={5 + open * 14} fill="#5a1d1d" stroke={INK} strokeWidth={6} />;
  else mouth = <path d={`M-18,${m} Q0,${m + (expr === 'calm' ? 12 : 6)} 18,${m}`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />;

  return (
    <g>
      <circle cx={-62} cy={38} r={17} fill="#ff8a8a" opacity={0.35} />
      <circle cx={62} cy={38} r={17} fill="#ff8a8a" opacity={0.35} />
      {eye(-1)}{eye(1)}
      {brow(-1)}{brow(1)}
      {look.glasses && (
        <g fill="none" stroke={INK} strokeWidth={6}>
          <circle cx={-40} cy={-4} r={40} /><circle cx={40} cy={-4} r={40} />
          <path d="M-1,-8 Q0,-14 1,-8" />
          <circle cx={-40} cy={-4} r={40} stroke="rgba(255,255,255,0.25)" strokeWidth={3} strokeDasharray="20 230" transform="rotate(200,-40,-4)" />
        </g>
      )}
      <ellipse cx={0} cy={30} rx={15} ry={12} fill={shade(look.skin, 0.86)} stroke={INK} strokeWidth={5} />
      {mouth}
      {look.mustache && (
        <path d="M0,46 C-20,36 -52,40 -64,58 C-50,62 -38,72 -18,66 C-8,64 -2,58 0,54 C2,58 8,64 18,66 C38,72 50,62 64,58 C52,40 20,36 0,46 Z"
          fill="#f4f4f4" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      )}
    </g>
  );
};

export const Person: React.FC<{
  x: number; y: number; s?: number; look: Look; pose: Pose; expr?: Expr; talk?: number; blink?: boolean;
  rot?: number; pivot?: [number, number]; pupil?: [number, number]; id: string; shadow?: boolean; t?: number;
}> = ({ x, y, s = 1, look, pose, expr = 'neutral', talk = 0, blink: blink0 = false, rot = 0, pivot = [0, 0], pupil = [0, 0], id, shadow = true, t }) => {
  const seed = id.length * 0.37;
  const breath = t === undefined ? 0 : Math.sin(t * 2.6 + seed);
  const blink = blink0 || (t !== undefined && ((t + seed) % 2.9) < 0.11);
  const lean = pose.lean ?? 0;
  const drop = pose.drop ?? 0;
  const hipY = -235 + drop;
  const sleeveC = look.sleeve === 'long' ? look.top : look.skin;
  const upperArmC = look.sleeve === 'none' ? look.skin : look.top;
  const gid = `g-${id}`;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <defs>
        <radialGradient id={`${gid}-head`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor={shade(look.skin, 1.1)} /><stop offset="0.6" stopColor={look.skin} /><stop offset="1" stopColor={shade(look.skin, 0.78)} />
        </radialGradient>
        <linearGradient id={`${gid}-torso`} x1="0" x2="1" y1="0" y2="0.3">
          <stop offset="0" stopColor={shade(look.top, 1.12)} /><stop offset="0.55" stopColor={look.top} /><stop offset="1" stopColor={shade(look.top, 0.75)} />
        </linearGradient>
      </defs>
      {shadow && <ellipse cx={0} cy={6} rx={150} ry={26} fill="rgba(20,10,0,0.28)" />}
      <g transform={`rotate(${rot},${pivot[0]},${pivot[1]})`}>
        {/* legs */}
        <LimbPath p0={[-40, hipY]} a={pose.legL} l1={120 - drop * 0.3} l2={115 - drop * 0.3} w={46} c1={look.bottom} c2={look.bottom} end="foot" endColor={look.shoe} side={-1} />
        <LimbPath p0={[40, hipY]} a={pose.legR} l1={120 - drop * 0.3} l2={115 - drop * 0.3} w={46} c1={look.bottom} c2={look.bottom} end="foot" endColor={look.shoe} side={1} />
        <g transform={`rotate(${lean},0,${hipY}) translate(0,${hipY}) scale(1,${1 + breath * 0.012}) translate(0,${-hipY})`}>
          {/* back arm first */}
          <LimbPath p0={[-78, hipY - 125]} a={pose.armL} l1={98} l2={92} w={36} c1={upperArmC} c2={sleeveC} end="hand" endColor={look.skin} side={-1} />
          {/* torso */}
          <path d={`M-72,${hipY + 12} C-80,${hipY - 40} -92,${hipY - 110} -86,${hipY - 140} Q0,${hipY - 168} 86,${hipY - 140} C92,${hipY - 110} 80,${hipY - 40} 72,${hipY + 12} Q0,${hipY + 30} -72,${hipY + 12} Z`}
            fill={`url(#${gid}-torso)`} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          {look.outfit === 'cardigan' && (
            <g>
              <path d={`M-30,${hipY - 150} L0,${hipY - 95} L30,${hipY - 150}`} fill="#fdf8ef" stroke={INK} strokeWidth={5} />
              <line x1={0} y1={hipY - 95} x2={0} y2={hipY + 18} stroke={INK} strokeWidth={4} />
              {[0, 1, 2].map((i) => <circle key={i} cx={-9} cy={hipY - 75 + i * 32} r={7} fill={look.top2} stroke={INK} strokeWidth={3} />)}
              <rect x={30} y={hipY - 60} width={34} height={28} rx={4} fill="none" stroke={shade(look.top, 0.7)} strokeWidth={4} />
            </g>
          )}
          {look.outfit === 'coat' && (
            <g>
              <path d={`M-34,${hipY - 152} L-6,${hipY - 70} L-40,${hipY - 40}`} fill="none" stroke={look.top2} strokeWidth={6} />
              <path d={`M34,${hipY - 152} L6,${hipY - 70} L40,${hipY - 40}`} fill="none" stroke={look.top2} strokeWidth={6} />
              <path d={`M-26,${hipY - 150} L0,${hipY - 110} L26,${hipY - 150}`} fill="#6d8fb3" stroke={INK} strokeWidth={4} />
              <line x1={0} y1={hipY - 70} x2={0} y2={hipY + 20} stroke={INK} strokeWidth={4} />
              <rect x={-66} y={hipY - 120} width={26} height={8} fill="#3a7bd5" />
            </g>
          )}
          {look.outfit === 'tank' && <path d={`M-40,${hipY - 152} Q0,${hipY - 110} 40,${hipY - 152}`} fill={look.skin} stroke={INK} strokeWidth={5} />}
          {look.outfit === 'tee' && <path d={`M-34,${hipY - 152} Q0,${hipY - 125} 34,${hipY - 152}`} fill={look.skin} stroke={INK} strokeWidth={5} />}
          {/* front arm */}
          <LimbPath p0={[78, hipY - 125]} a={pose.armR} l1={98} l2={92} w={36} c1={upperArmC} c2={sleeveC} end="hand" endColor={look.skin} side={1} />
          {/* head */}
          <g transform={`translate(0,${hipY - 268 + breath * 3}) rotate(${(pose.headTilt ?? 0) + breath * 1.2},0,110)`}>
            <rect x={-26} y={80} width={52} height={50} fill={look.skin} stroke={INK} strokeWidth={6} />
            {look.hair === 'bob' && <path d="M-118,-20 Q-130,90 -96,120 L96,120 Q130,90 118,-20 Z" fill={look.hairColor} stroke={INK} strokeWidth={7} />}
            <ellipse cx={-110} cy={10} rx={20} ry={28} fill={look.skin} stroke={INK} strokeWidth={6} />
            <ellipse cx={110} cy={10} rx={20} ry={28} fill={look.skin} stroke={INK} strokeWidth={6} />
            <ellipse cx={0} cy={0} rx={112} ry={122} fill={`url(#${gid}-head)`} stroke={INK} strokeWidth={7} />
            {look.hair === 'bald' && (
              <g>
                <ellipse cx={-30} cy={-82} rx={40} ry={16} fill="rgba(255,255,255,0.45)" transform="rotate(-18,-30,-82)" />
                {[-1, 1].map((sx) => (
                  <path key={sx} d={`M${sx * 104},-40 q${sx * 30},10 ${sx * 18},34 q${sx * 22},14 ${sx * 4},36 q${sx * -10},6 ${sx * -16},0`}
                    fill={look.hairColor} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
                ))}
              </g>
            )}
            {look.hair === 'bun' && (
              <g>
                <circle cx={0} cy={-128} r={44} fill={look.hairColor} stroke={INK} strokeWidth={7} />
                <path d="M-112,-6 Q-118,-120 0,-124 Q118,-120 112,-6 Q60,-70 0,-76 Q-60,-70 -112,-6 Z" fill={look.hairColor} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
                <path d="M-60,-100 Q-20,-110 10,-104" stroke="rgba(255,255,255,0.6)" strokeWidth={6} fill="none" strokeLinecap="round" />
              </g>
            )}
            {look.hair === 'short' && (
              <path d="M-112,-6 Q-122,-126 0,-126 Q122,-126 112,-6 Q96,-52 60,-64 Q20,-40 -20,-70 Q-70,-50 -112,-6 Z" fill={look.hairColor} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
            )}
            {look.hair === 'bob' && (
              <path d="M-114,10 Q-124,-126 0,-128 Q124,-126 114,10 Q100,-60 40,-74 Q-10,-50 -60,-72 Q-104,-50 -114,10 Z" fill={look.hairColor} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
            )}
            {look.band && <path d="M-112,-40 Q0,-92 112,-40 L110,-14 Q0,-66 -110,-14 Z" fill={look.band} stroke={INK} strokeWidth={6} />}
            <Face look={look} expr={expr} talk={talk} blink={blink} pupil={pupil} />
          </g>
        </g>
      </g>
    </g>
  );
};
