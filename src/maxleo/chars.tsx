import React from 'react';
import { INK, OUT, P } from './palette';

export type Expr = 'smile' | 'grin' | 'worried' | 'calm' | 'cry' | 'yawn' | 'sleep' | 'shock' | 'angry' | 'determined' | 'dream' | 'sad';

const S = { stroke: INK, strokeWidth: OUT, vectorEffect: 'non-scaling-stroke' as const, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** Shared gradient + filter defs; include once per scene <svg>. */
export const Defs: React.FC = () => (
  <defs>
    {(
      [
        ['gSkinMax', P.skinMax, P.skinMaxS],
        ['gSkinLeo', P.skinLeo, P.skinLeoS],
        ['gShirt', P.shirtMax, P.shirtMaxS],
        ['gHoodie', P.hoodie, P.hoodieS],
        ['gJeans', P.jeans, P.jeansS],
        ['gCap', P.cap, P.capS],
        ['gChick', P.chick, P.chickS],
        ['gWood', P.wood, P.woodS],
        ['gMetal', P.white, P.metalS],
        ['gHair', P.hairMax, P.hairMaxS],
      ] as const
    ).map(([id, a, b]) => (
      <linearGradient key={id} id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0.35" stopColor={a} />
        <stop offset="1" stopColor={b} />
      </linearGradient>
    ))}
    <radialGradient id="gShadow">
      <stop offset="0" stopColor="#000" stopOpacity="0.35" />
      <stop offset="1" stopColor="#000" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="gVignette" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.6" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.35" />
    </radialGradient>
  </defs>
);

export const Shadow: React.FC<{ x?: number; y?: number; w?: number; o?: number }> = ({ x = 0, y = 0, w = 220, o = 1 }) => (
  <ellipse cx={x} cy={y} rx={w} ry={w * 0.16} fill="url(#gShadow)" opacity={o} />
);

// ---------------------------------------------------------------- faces
const Eyes: React.FC<{ expr: Expr; blink: number; look: [number, number]; glasses?: boolean; t: number }> = ({ expr, blink, look, glasses, t }) => {
  const closed = expr === 'sleep' || expr === 'cry' || expr === 'dream';
  const sy = closed ? 0 : expr === 'shock' ? 1.25 : expr === 'yawn' ? 0.25 : expr === 'calm' ? 0.55 : 1 - blink;
  const eye = (x: number) => (
    <g key={x}>
      {sy > 0.05 ? (
        <g transform={`translate(${x},-6) scale(1,${sy})`}>
          <ellipse rx={19} ry={23} fill={P.white} {...S} strokeWidth={4} />
          <circle cx={look[0] * 8} cy={look[1] * 8 + 2} r={expr === 'shock' ? 7 : 10} fill={INK} />
          <circle cx={look[0] * 8 + 4} cy={look[1] * 8 - 3} r={3.2} fill={P.white} />
        </g>
      ) : expr === 'sleep' || expr === 'dream' ? (
        <path d={`M${x - 16},-6 Q${x},6 ${x + 16},-6`} fill="none" {...S} strokeWidth={5} />
      ) : (
        <path d={`M${x - 17},-2 Q${x},-16 ${x + 17},-2`} fill="none" {...S} strokeWidth={5} />
      )}
    </g>
  );
  const brow = (x: number, side: number) => {
    const tilt =
      expr === 'worried' || expr === 'cry' || expr === 'sad' ? -14 * side : expr === 'angry' || expr === 'determined' ? 14 * side : expr === 'shock' ? 0 : 3 * side;
    const lift = expr === 'shock' ? -14 : expr === 'worried' ? -6 : 0;
    return <path key={`b${x}`} d={`M${x - 20},${-44 + lift - tilt * 0.5} L${x + 20},${-44 + lift + tilt * 0.5}`} fill="none" {...S} strokeWidth={8} />;
  };
  return (
    <g>
      {eye(-38)}
      {eye(38)}
      {glasses && (
        <g>
          <circle cx={-38} cy={-6} r={33} fill="#CFEFFF" fillOpacity={0.25} {...S} strokeWidth={6} />
          <circle cx={38} cy={-6} r={33} fill="#CFEFFF" fillOpacity={0.25} {...S} strokeWidth={6} />
          <path d="M-6,-10 Q0,-16 6,-10" fill="none" {...S} strokeWidth={6} />
          <path d={`M${-30 + ((t * 0.7) % 3) * 0},-24 l12,-8`} stroke={P.white} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
          <path d="M46,-24 l12,-8" stroke={P.white} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
        </g>
      )}
      {brow(-38, 1)}
      {brow(38, -1)}
    </g>
  );
};

const Mouth: React.FC<{ expr: Expr; talk: number }> = ({ expr, talk }) => {
  if (talk > 0.02) {
    const h = 6 + talk * 30;
    return <path d={`M-24,46 Q0,${46 + h * 0.2} 24,46 Q20,${46 + h} 0,${46 + h + 4} Q-20,${46 + h} -24,46Z`} fill="#7A1F2B" {...S} strokeWidth={5} />;
  }
  switch (expr) {
    case 'grin':
      return <path d="M-36,40 Q0,52 36,40 Q30,82 0,84 Q-30,82 -36,40Z" fill={P.white} {...S} strokeWidth={5} />;
    case 'worried':
    case 'sad':
      return <path d="M-24,62 Q-12,52 0,60 Q12,68 24,58" fill="none" {...S} strokeWidth={5} />;
    case 'cry':
      return <path d="M-30,72 Q0,30 30,72 Q0,62 -30,72Z" fill="#7A1F2B" {...S} strokeWidth={5} />;
    case 'yawn':
      return <ellipse cx={0} cy={66} rx={26} ry={34} fill="#7A1F2B" {...S} strokeWidth={5} />;
    case 'shock':
      return <ellipse cx={0} cy={62} rx={16} ry={20} fill="#7A1F2B" {...S} strokeWidth={5} />;
    case 'sleep':
    case 'dream':
      return <path d="M-14,58 Q0,64 14,58" fill="none" {...S} strokeWidth={5} />;
    case 'angry':
    case 'determined':
      return <path d="M-26,62 L26,58" fill="none" {...S} strokeWidth={6} />;
    case 'calm':
      return <path d="M-34,46 Q0,74 34,46" fill="none" {...S} strokeWidth={6} />;
    default:
      return <path d="M-30,48 Q0,78 30,48" fill="none" {...S} strokeWidth={6} />;
  }
};

// ---------------------------------------------------------------- props
export const Sandwich: React.FC<{ s?: number; rot?: number }> = ({ s = 1, rot = 0 }) => (
  <g transform={`rotate(${rot}) scale(${s})`}>
    <path d="M-48,6 Q-50,-20 0,-24 Q50,-20 48,6Z" fill="#F0C27B" {...S} strokeWidth={5} />
    <path d="M-52,6 q8,10 16,0 q8,10 16,0 q8,10 16,0 q8,10 16,0 q8,10 16,0 q8,10 16,0" fill="#6CCB4E" {...S} strokeWidth={4} />
    <rect x={-46} y={10} width={92} height={10} rx={4} fill="#E8473C" {...S} strokeWidth={4} />
    <rect x={-48} y={20} width={96} height={16} rx={7} fill="#F0C27B" {...S} strokeWidth={5} />
  </g>
);

// ---------------------------------------------------------------- kids
export type KidProps = {
  who: 'max' | 'leo';
  x?: number;
  y?: number;
  s?: number;
  expr?: Expr;
  talk?: number;
  t?: number;
  armL?: number; // degrees, 0 = hanging, 90 = horizontal out, 160 = up
  armR?: number;
  look?: [number, number];
  beard?: boolean;
  stubble?: boolean;
  sandwich?: boolean;
  tears?: number;
  flip?: boolean;
  headOnly?: boolean;
  tilt?: number;
  bob?: number;
  holdR?: React.ReactNode; // drawn at right hand
  holdL?: React.ReactNode;
};

const blinkAt = (t: number, seed: number) => {
  const period = 3.1 + (seed % 3) * 0.7;
  const ph = (t + seed * 0.37) % period;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
};

export const Kid: React.FC<KidProps> = ({
  who, x = 0, y = 0, s = 1, expr = 'smile', talk = 0, t = 0, armL = 8, armR = 8, look = [0, 0], beard, stubble, sandwich, tears = 0, flip, headOnly, tilt = 0, bob = 1, holdR, holdL,
}) => {
  const max = who === 'max';
  const breathe = 1 + Math.sin(t * 2.4 + (max ? 0 : 1.7)) * 0.012 * bob;
  const blink = blinkAt(t, max ? 1 : 4);
  const skin = max ? 'url(#gSkinMax)' : 'url(#gSkinLeo)';
  const top = max ? 'url(#gShirt)' : 'url(#gHoodie)';
  const arm = (side: number, ang: number, hold?: React.ReactNode) => (
    <g transform={`translate(${side * 84},-300) rotate(${-side * ang})`}>
      <path d={`M${-20},0 L${-16},140 L16,140 L20,0Z`} fill={top} {...S} />
      <circle cx={0} cy={156} r={24} fill={skin} {...S} />
      {hold && <g transform={`translate(0,166) rotate(${side * ang})`}>{hold}</g>}
    </g>
  );
  const head = (
    <g transform={`translate(0,${headOnly ? 0 : -440}) rotate(${tilt})`}>
      {/* back hair / cap back */}
      {max && (
        <path
          d="M-104,-20 L-120,-96 L-80,-82 L-82,-150 L-36,-110 L-14,-176 L16,-114 L58,-162 L64,-96 L112,-118 L100,-40Z"
          fill="url(#gHair)"
          {...S}
        />
      )}
      {/* ears */}
      <circle cx={-104} cy={6} r={20} fill={skin} {...S} />
      <circle cx={104} cy={6} r={20} fill={skin} {...S} />
      <ellipse rx={104} ry={112} fill={skin} {...S} />
      {stubble && <path d="M-80,40 Q0,130 80,40 Q60,108 0,112 Q-60,108 -80,40Z" fill="#6B5040" opacity={0.35} />}
      {beard && <path d="M-100,10 Q-96,150 0,168 Q96,150 100,10 Q80,80 40,78 Q0,96 -40,78 Q-80,80 -100,10Z" fill="url(#gHair)" {...S} />}
      {max && <path d="M-96,-48 Q-70,-108 0,-112 Q70,-108 96,-48 Q60,-76 30,-60 Q0,-84 -30,-60 Q-60,-80 -96,-48Z" fill="url(#gHair)" {...S} />}
      {!max && (
        <g>
          <path d="M-106,-20 Q-110,-126 0,-128 Q110,-126 106,-20Z" fill="url(#gCap)" {...S} />
          <path d="M-60,-120 Q0,-140 60,-120" fill="none" stroke={P.capS} strokeWidth={6} />
          <circle cx={0} cy={-128} r={10} fill={P.capS} {...S} strokeWidth={4} />
          <path d="M-116,-24 Q0,-58 132,-22 Q150,-6 120,0 Q0,-26 -112,-6Z" fill={P.capS} {...S} />
        </g>
      )}
      <g transform="translate(0,8)">
        <Eyes expr={expr} blink={blink} look={look} glasses={max} t={t} />
        <ellipse cx={0} cy={22} rx={12} ry={9} fill={max ? P.skinMaxS : P.skinLeoS} />
        <g transform={beard ? 'translate(0,-4)' : ''}>
          <Mouth expr={expr} talk={talk} />
        </g>
        <ellipse cx={-70} cy={30} rx={16} ry={9} fill="#FF7A7A" opacity={0.35} />
        <ellipse cx={70} cy={30} rx={16} ry={9} fill="#FF7A7A" opacity={0.35} />
        {tears > 0 && (
          <g opacity={Math.min(1, tears)}>
            {[-38, 38].map((ex) => (
              <path key={ex} d={`M${ex - 10},18 Q${ex - 16},${60 + tears * 60} ${ex - 6},${110 + tears * 90} L${ex + 8},${110 + tears * 90} Q${ex + 12},${60 + tears * 60} ${ex + 10},18Z`} fill="#7FD3FF" stroke={INK} strokeWidth={3} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        )}
      </g>
    </g>
  );
  if (headOnly) return <g transform={`translate(${x},${y}) scale(${(flip ? -1 : 1) * s},${s})`}>{head}</g>;
  return (
    <g transform={`translate(${x},${y}) scale(${(flip ? -1 : 1) * s},${s})`}>
      <g transform={`scale(1,${breathe})`}>
        {/* legs */}
        <path d="M-62,-150 L-58,-14 L-12,-14 L-8,-150Z" fill="url(#gJeans)" {...S} />
        <path d="M62,-150 L58,-14 L12,-14 L8,-150Z" fill="url(#gJeans)" {...S} />
        <path d="M-74,-20 Q-80,8 -50,10 L-4,10 Q4,-18 -14,-24Z" fill={P.shoe} {...S} />
        <path d="M74,-20 Q80,8 50,10 L4,10 Q-4,-18 14,-24Z" fill={P.shoe} {...S} />
        {arm(-1, armL, holdL)}
        {/* torso */}
        <path d="M-88,-322 Q0,-350 88,-322 L80,-140 Q0,-126 -80,-140Z" fill={top} {...S} />
        {max ? (
          <path d="M-30,-330 L0,-296 L30,-330" fill="none" {...S} strokeWidth={6} />
        ) : (
          <g>
            <path d="M-50,-220 L50,-220 L44,-160 L-44,-160Z" fill={P.hoodieS} {...S} strokeWidth={5} />
            <path d="M-24,-334 L-20,-272 M24,-334 L20,-272" {...S} strokeWidth={5} />
          </g>
        )}
        {max && <path d="M-46,-250 l16,-30 l16,30 l-10,0 l0,20 l-12,0 l0,-20Z" fill={P.yellow} {...S} strokeWidth={4} />}
        {arm(1, armR, holdR ?? (sandwich ? <Sandwich s={0.9} /> : undefined))}
        {head}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- chicken
export type ChickenProps = {
  x?: number; y?: number; s?: number; t?: number; flip?: boolean;
  mood?: 'angry' | 'calm' | 'shock' | 'smug';
  peck?: number; // 0..1 head forward
  flap?: number; // 0..1 wing up
  goggles?: boolean; run?: number; blink?: boolean; look?: [number, number]; open?: number;
  holdWing?: React.ReactNode;
};

export const Chicken: React.FC<ChickenProps> = ({ x = 0, y = 0, s = 1, t = 0, flip, mood = 'angry', peck = 0, flap = 0, goggles, run = 0, look = [1, 0], open = 0, holdWing }) => {
  const legA = run ? Math.sin(t * 22) * 28 * run : 0;
  const bl = blinkAt(t, 7);
  const S5 = { ...S, strokeWidth: OUT };
  return (
    <g transform={`translate(${x},${y}) scale(${(flip ? -1 : 1) * s},${s})`}>
      {/* legs */}
      {[-26, 26].map((lx, i) => (
        <g key={lx} transform={`translate(${lx},-60) rotate(${i ? legA : -legA})`}>
          <path d="M0,0 L0,58" {...S5} stroke={P.beakS} strokeWidth={10} vectorEffect="non-scaling-stroke" />
          <path d="M-20,60 L22,60 M0,60 L14,48" stroke={P.beakS} strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>
      ))}
      {/* tail */}
      <path d="M-110,-150 Q-170,-250 -120,-260 Q-110,-210 -80,-200 Q-120,-280 -60,-270 Q-60,-220 -40,-200Z" fill="url(#gChick)" {...S5} />
      {/* body */}
      <path d="M-120,-140 Q-130,-60 -20,-50 Q90,-50 100,-130 Q100,-200 40,-220 L-60,-210 Q-110,-200 -120,-140Z" fill="url(#gChick)" {...S5} />
      {/* wing */}
      <g transform={`translate(-30,-150) rotate(${-flap * 70})`}>
        <path d="M-50,0 Q-40,60 30,40 Q60,20 40,-10 Q0,-30 -50,0Z" fill={P.chickS} {...S5} />
        {holdWing && <g transform="translate(40,-10)">{holdWing}</g>}
      </g>
      {/* head */}
      <g transform={`translate(${60 + peck * 50},${-240 + peck * 20})`}>
        <path d="M-30,-60 q10,-40 26,-6 q12,-44 28,-2 q18,-30 24,10Z" fill={P.comb} {...S5} />
        <ellipse rx={58} ry={62} fill="url(#gChick)" {...S5} />
        {/* beak */}
        <path d={`M44,-6 L96,${6 - open * 4} L44,${18 - open * 6}Z`} fill={P.beak} {...S5} />
        {open > 0.05 && <path d={`M44,22 L88,${24 + open * 16} L44,${30 + open * 10}Z`} fill={P.beak} {...S5} />}
        <path d="M44,22 q10,40 -8,40 q-14,-4 -6,-36Z" fill={P.comb} {...S5} />
        {/* eye */}
        <g transform="translate(14,-14)">
          <g transform={`scale(1,${mood === 'calm' ? 0.6 : 1 - bl})`}>
            <circle r={mood === 'shock' ? 22 : 18} fill={P.white} {...S} strokeWidth={4} />
            <circle cx={look[0] * 6} cy={look[1] * 6} r={mood === 'shock' ? 6 : 9} fill={INK} />
            <circle cx={look[0] * 6 + 3} cy={look[1] * 6 - 4} r={3} fill={P.white} />
          </g>
          {mood === 'angry' && <path d="M-26,-34 L22,-14" {...S} strokeWidth={9} />}
          {mood === 'smug' && <path d="M-24,-26 L22,-30" {...S} strokeWidth={8} />}
        </g>
        {goggles && (
          <g>
            <path d="M-58,-20 Q-60,-70 0,-74 Q50,-70 56,-30" fill="#8A5A34" {...S5} />
            <path d="M-56,-18 L60,-26" stroke="#5B3A20" strokeWidth={16} vectorEffect="non-scaling-stroke" />
            <circle cx={14} cy={-14} r={30} fill="#9EE7FF" fillOpacity={0.45} {...S} strokeWidth={9} />
            <circle cx={-34} cy={-16} r={22} fill="#9EE7FF" fillOpacity={0.45} {...S} strokeWidth={8} />
            <path d="M-58,-24 q-40,10 -70,-4" stroke="#F2F2F2" strokeWidth={14} fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </g>
        )}
      </g>
    </g>
  );
};

/** Mouth openness from word timings: flaps while a quoted word is being spoken. */
export const talkAt = (t: number, words: { t0: number; t1: number; quoted: boolean }[], quotedOnly = true) => {
  for (const w of words) {
    if (quotedOnly && !w.quoted) continue;
    if (t >= w.t0 && t < w.t1) {
      const ph = (t - w.t0) / Math.max(0.08, w.t1 - w.t0);
      return 0.35 + 0.65 * Math.abs(Math.sin(ph * Math.PI * Math.max(1, Math.round((w.t1 - w.t0) / 0.16))));
    }
  }
  return 0;
};
