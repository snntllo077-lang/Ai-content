import React from 'react';
import { noise, rand } from '../lib/anim';

export const C = {
  ink: '#111214', paper: '#e9e7e1', paper2: '#dcd9d1', wall: '#d3cec4', wallDark: '#b9b3a7', floor: '#a8a196',
  gold: '#d9a72b', goldHi: '#f3d27a', goldDark: '#9c7313', red: '#b3342b', night: '#2c303b', night2: '#1d2029',
  dusk: '#4a4f5e', cold: '#7d97b8', warm: '#f2c96b', green: '#6c8b5f', glass: '#9fb4c9', gray: '#8b8f97',
};
export const FONT = 'Montserrat, Arial, sans-serif';

export type Cam = { x: number; y: number; z: number; r?: number };
export const CAM0: Cam = { x: 960, y: 540, z: 1, r: 0 };
/** Transform for a parallax layer. depth 1 = world layer, <1 = farther away. */
export const camT = (c: Cam, depth = 1, shake: [number, number] = [0, 0]) => {
  const z = 1 + (c.z - 1) * depth;
  const x = 960 + (c.x - 960) * depth, y = 540 + (c.y - 540) * depth;
  return `translate(${960 + shake[0]},${540 + shake[1]}) scale(${z}) rotate(${(c.r ?? 0) * depth}) translate(${-x},${-y})`;
};
export const shakeAt = (f: number, amt: number, seed = 0): [number, number] => [noise(f * 0.9, seed) * amt, noise(f * 0.9, seed + 5) * amt];
export const drift = (f: number, amt = 6, seed = 0): [number, number] => [noise(f / 90, seed) * amt, noise(f / 110, seed + 3) * amt * 0.6];

export const Frame: React.FC<{ bg: string; children: React.ReactNode }> = ({ bg, children }) => (
  <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
    <rect x={-200} y={-200} width={2320} height={1480} fill={bg} />
    {children}
  </svg>
);

export const Spot: React.FC<{ x: number; y: number; rx: number; ry: number; color?: string; o?: number; id: string }> = ({ x, y, rx, ry, color = '#fff', o = 0.35, id }) => (
  <g>
    <defs><radialGradient id={id}><stop offset="0" stopColor={color} stopOpacity={o} /><stop offset="1" stopColor={color} stopOpacity={0} /></radialGradient></defs>
    <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id})`} />
  </g>
);

// ---------------------------------------------------------------- environments
export const Room: React.FC<{ wall?: string; floor?: string; floorY?: number; x0?: number; x1?: number; top?: number }> = ({ wall = C.wall, floor = C.floor, floorY = 860, x0 = -1000, x1 = 3000, top = -600 }) => (
  <g>
    <rect x={x0} y={top} width={x1 - x0} height={floorY - top} fill={wall} />
    <rect x={x0} y={floorY} width={x1 - x0} height={900} fill={floor} />
    <rect x={x0} y={floorY - 14} width={x1 - x0} height={14} fill={C.ink} opacity={0.18} />
    <line x1={x0} y1={floorY} x2={x1} y2={floorY} stroke={C.ink} strokeWidth={4} />
  </g>
);

export const Skyline: React.FC<{ y: number; seed?: number; n?: number; x0?: number; w?: number; color?: string; lit?: number; litColor?: string; hMin?: number; hMax?: number; f?: number }> = ({ y, seed = 1, n = 24, x0 = -400, w = 2800, color = '#3a3f4c', lit = 0.35, litColor = C.warm, hMin = 120, hMax = 420, f = 0 }) => {
  const bw = w / n;
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const h = hMin + rand(i, seed) * (hMax - hMin);
        const x = x0 + i * bw + rand(i, seed + 2) * 10;
        const ww = bw * (0.75 + rand(i, seed + 4) * 0.35);
        const cols = Math.max(2, Math.floor(ww / 26)), rows = Math.floor(h / 34);
        return (
          <g key={i}>
            <rect x={x} y={y - h} width={ww} height={h + 400} fill={color} />
            {rand(i, seed + 7) > 0.6 && <rect x={x + ww / 2 - 3} y={y - h - 30} width={6} height={30} fill={color} />}
            {Array.from({ length: rows * cols }).map((__, j) => {
              const r = Math.floor(j / cols), c = j % cols;
              const on = rand(i * 97 + j, seed + 11) < lit && rand(i * 97 + j + Math.floor(f / 240), seed + 13) > 0.08;
              return on ? <rect key={j} x={x + 8 + c * ((ww - 16) / cols)} y={y - h + 14 + r * 34} width={(ww - 16) / cols - 9} height={16} fill={litColor} opacity={0.75} /> : null;
            })}
          </g>
        );
      })}
    </g>
  );
};

export const Stars: React.FC<{ f: number; n?: number; y1?: number }> = ({ f, n = 70, y1 = 600 }) => (
  <g>{Array.from({ length: n }).map((_, i) => (
    <circle key={i} cx={-300 + rand(i, 3) * 2500} cy={-300 + rand(i, 5) * (y1 + 300)} r={1 + rand(i, 8) * 1.8} fill="#fff" opacity={0.3 + 0.5 * Math.abs(Math.sin(f / 40 + i))} />
  ))}</g>
);

export const Moon: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 46 }) => (
  <g><circle cx={x} cy={y} r={r * 2.2} fill="#fff" opacity={0.05} /><circle cx={x} cy={y} r={r} fill="#ecebe4" /><circle cx={x + r * 0.35} cy={y - r * 0.2} r={r * 0.85} fill="#ecebe4" opacity={0.0} /></g>
);

export const Win: React.FC<{ x: number; y: number; w: number; h: number; sky?: string; children?: React.ReactNode; frame?: string; id: string }> = ({ x, y, w, h, sky = '#8fa3b8', children, frame = C.ink, id }) => (
  <g>
    <defs><clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath></defs>
    <rect x={x} y={y} width={w} height={h} fill={sky} />
    <g clipPath={`url(#${id})`}>{children}</g>
    <rect x={x} y={y} width={w} height={h} fill="none" stroke={frame} strokeWidth={8} />
    <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={frame} strokeWidth={6} />
    <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={frame} strokeWidth={6} />
    <rect x={x - 16} y={y + h} width={w + 32} height={12} fill={frame} />
  </g>
);

export const Door: React.FC<{ x: number; y: number; open?: number; color?: string; h?: number }> = ({ x, y, open = 0, color = '#8a7a66', h = 300 }) => (
  <g>
    <rect x={x - 8} y={y - h - 8} width={156} height={h + 8} fill="#1b1c20" />
    <polygon points={`${x},${y - h} ${x + 140 * (1 - open * 0.75)},${y - h + open * 18} ${x + 140 * (1 - open * 0.75)},${y - open * 18} ${x},${y}`} fill={color} stroke={C.ink} strokeWidth={5} />
    <circle cx={x + 120 * (1 - open * 0.75)} cy={y - h / 2} r={6} fill={C.ink} />
  </g>
);

export const Table: React.FC<{ x: number; y: number; w?: number; h?: number; color?: string }> = ({ x, y, w = 260, h = 88, color = '#7b6a57' }) => (
  <g stroke={C.ink} strokeWidth={6} strokeLinecap="round">
    <rect x={x - w / 2} y={y - h - 12} width={w} height={14} fill={color} />
    <line x1={x - w / 2 + 20} y1={y - h} x2={x - w / 2 + 20} y2={y} />
    <line x1={x + w / 2 - 20} y1={y - h} x2={x + w / 2 - 20} y2={y} />
  </g>
);

export const Chair: React.FC<{ x: number; y: number; facing?: 1 | -1; color?: string }> = ({ x, y, facing = 1, color = C.ink }) => (
  <g transform={`translate(${x},${y}) scale(${facing},1)`} stroke={color} strokeWidth={7} strokeLinecap="round" fill="none">
    <line x1={-34} y1={-52} x2={34} y2={-52} /><line x1={-30} y1={-52} x2={-30} y2={0} /><line x1={30} y1={-52} x2={30} y2={0} />
    <line x1={-34} y1={-52} x2={-38} y2={-150} />
  </g>
);

export const Bed: React.FC<{ x: number; y: number; w?: number; sheet?: string }> = ({ x, y, w = 360, sheet = '#e8e4da' }) => (
  <g stroke={C.ink} strokeWidth={6} strokeLinejoin="round">
    <rect x={x - w / 2} y={y - 90} width={w} height={40} fill={sheet} />
    <rect x={x - w / 2 - 10} y={y - 160} width={16} height={160} fill={C.ink} />
    <rect x={x + w / 2 - 6} y={y - 110} width={16} height={110} fill={C.ink} />
    <rect x={x - w / 2 + 14} y={y - 118} width={80} height={30} rx={12} fill="#f6f4ee" />
  </g>
);

export const Couch: React.FC<{ x: number; y: number; w?: number; color?: string }> = ({ x, y, w = 420, color = '#5a5e68' }) => (
  <g stroke={C.ink} strokeWidth={6} strokeLinejoin="round">
    <rect x={x - w / 2} y={y - 150} width={w} height={96} rx={18} fill={color} />
    <rect x={x - w / 2} y={y - 62} width={w} height={40} rx={12} fill={color} />
    <rect x={x - w / 2 - 26} y={y - 96} width={40} height={74} rx={14} fill={color} />
    <rect x={x + w / 2 - 14} y={y - 96} width={40} height={74} rx={14} fill={color} />
    <line x1={x - w / 2 + 10} y1={y - 26} x2={x - w / 2 + 10} y2={y} /><line x1={x + w / 2 - 10} y1={y - 26} x2={x + w / 2 - 10} y2={y} />
  </g>
);

export const Shelf: React.FC<{ x: number; y: number; w?: number; seed?: number; levels?: number }> = ({ x, y, w = 360, seed = 1, levels = 4 }) => (
  <g>
    {Array.from({ length: levels }).map((_, l) => {
      const ly = y - 20 - l * 150;
      return <g key={l}>
        <rect x={x - w / 2} y={ly} width={w} height={12} fill="#55504a" stroke={C.ink} strokeWidth={4} />
        {Array.from({ length: 4 }).map((__, b) => rand(l * 5 + b, seed) > 0.25 && (
          <Box key={b} x={x - w / 2 + 40 + b * (w / 4)} y={ly} s={0.7 + rand(b + l, seed + 2) * 0.35} />
        ))}
      </g>;
    })}
    <rect x={x - w / 2 - 8} y={y - 20 - (levels - 1) * 150 - 120} width={12} height={(levels - 1) * 150 + 140} fill="#55504a" stroke={C.ink} strokeWidth={4} />
    <rect x={x + w / 2 - 4} y={y - 20 - (levels - 1) * 150 - 120} width={12} height={(levels - 1) * 150 + 140} fill="#55504a" stroke={C.ink} strokeWidth={4} />
  </g>
);

export const Box: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-38} y={-70} width={76} height={70} fill="#b48a5a" stroke={C.ink} strokeWidth={5} />
    <line x1={-38} y1={-52} x2={38} y2={-52} stroke={C.ink} strokeWidth={3} opacity={0.5} />
    <rect x={-8} y={-70} width={16} height={18} fill="#d9c49d" />
  </g>
);

export const Bus: React.FC<{ x: number; y: number; f: number; color?: string; lit?: boolean }> = ({ x, y, f, color = '#c9a34a', lit }) => {
  const wr = (x / 40) * 57.3;
  return (
    <g transform={`translate(${x},${y + Math.sin(f / 3) * 1.2})`}>
      <rect x={-330} y={-250} width={660} height={210} rx={26} fill={color} stroke={C.ink} strokeWidth={7} />
      {Array.from({ length: 5 }).map((_, i) => <rect key={i} x={-300 + i * 118} y={-226} width={96} height={80} rx={8} fill={lit ? '#f3dc9a' : '#9fb3c6'} stroke={C.ink} strokeWidth={5} />)}
      <rect x={-330} y={-110} width={660} height={14} fill={C.ink} opacity={0.3} />
      {[-210, 220].map((wx) => <g key={wx} transform={`translate(${wx},-40) rotate(${wr})`}><circle r={44} fill={C.ink} /><circle r={18} fill="#777" /><line x1={-18} y1={0} x2={18} y2={0} stroke={C.ink} strokeWidth={4} /></g>)}
    </g>
  );
};

export const Car: React.FC<{ x: number; y: number; kind?: 'old' | 'lux'; facing?: 1 | -1; spin?: number; color?: string; s?: number; bounce?: number }> = ({ x, y, kind = 'old', facing = 1, spin = 0, color, s = 1, bounce = 0 }) => {
  const col = color ?? (kind === 'lux' ? '#1c1d22' : '#7d8a7a');
  return (
    <g transform={`translate(${x},${y + bounce}) scale(${facing * s},${s})`}>
      {kind === 'lux' ? (
        <g stroke={C.ink} strokeWidth={6} strokeLinejoin="round">
          <path d="M-250,-40 L-250,-80 Q-240,-100 -160,-104 L-90,-160 Q-20,-176 70,-160 L150,-106 Q240,-100 262,-74 L262,-40 Z" fill={col} />
          <path d="M-78,-148 L-10,-160 L-10,-108 L-140,-106 Z M10,-160 Q60,-158 120,-110 L10,-108Z" fill="#41505f" />
          <line x1={-250} y1={-70} x2={262} y2={-70} stroke={C.gold} strokeWidth={4} />
          <rect x={244} y={-92} width={18} height={12} fill={C.warm} stroke="none" />
        </g>
      ) : (
        <g stroke={C.ink} strokeWidth={6} strokeLinejoin="round">
          <path d="M-200,-40 L-200,-110 Q-190,-122 -150,-124 L-110,-190 L80,-190 L130,-124 Q196,-120 204,-100 L204,-40Z" fill={col} />
          <path d="M-96,-176 L-10,-176 L-10,-128 L-130,-128Z M10,-176 L72,-176 L108,-128 L10,-128Z" fill="#9fb3c6" />
        </g>
      )}
      {[kind === 'lux' ? -160 : -120, kind === 'lux' ? 170 : 126].map((wx) => (
        <g key={wx} transform={`translate(${wx},-36) rotate(${spin})`}><circle r={38} fill={C.ink} /><circle r={18} fill={kind === 'lux' ? C.gold : '#888'} /><line x1={-18} y1={0} x2={18} y2={0} stroke={C.ink} strokeWidth={4} /><line x1={0} y1={-18} x2={0} y2={18} stroke={C.ink} strokeWidth={4} /></g>
      ))}
    </g>
  );
};

export const Tree: React.FC<{ x: number; y: number; s?: number; f?: number; seed?: number; color?: string }> = ({ x, y, s = 1, f = 0, seed = 0, color = '#5d7a58' }) => {
  const sway = Math.sin(f / 40 + seed) * 2;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-10,0 L-6,-160 L6,-160 L10,0Z" fill="#3b3128" />
      <g transform={`rotate(${sway},0,-160)`}>
        <circle cx={0} cy={-230} r={90} fill={color} stroke={C.ink} strokeWidth={5} />
        <circle cx={-60} cy={-190} r={60} fill={color} stroke={C.ink} strokeWidth={5} />
        <circle cx={62} cy={-188} r={58} fill={color} stroke={C.ink} strokeWidth={5} />
      </g>
    </g>
  );
};

export const Bench: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g stroke={C.ink} strokeWidth={6} strokeLinecap="round">
    <rect x={x - 130} y={y - 98} width={260} height={14} fill="#7b6a57" />
    <rect x={x - 130} y={y - 170} width={260} height={12} fill="#7b6a57" /><rect x={x - 130} y={y - 140} width={260} height={12} fill="#7b6a57" />
    <line x1={x - 110} y1={y - 84} x2={x - 110} y2={y} /><line x1={x + 110} y1={y - 84} x2={x + 110} y2={y} />
  </g>
);

export const StreetLamp: React.FC<{ x: number; y: number; on?: boolean; id: string }> = ({ x, y, on = true, id }) => (
  <g>
    {on && <Spot id={id} x={x + 40} y={y - 40} rx={220} ry={420} color={C.warm} o={0.25} />}
    <line x1={x} y1={y} x2={x} y2={y - 420} stroke={C.ink} strokeWidth={10} />
    <path d={`M${x},${y - 420} Q${x},${y - 450} ${x + 40},${y - 450}`} stroke={C.ink} strokeWidth={8} fill="none" />
    <path d={`M${x + 20},${y - 452} L${x + 60},${y - 452} L${x + 52},${y - 430} L${x + 28},${y - 430}Z`} fill={on ? C.warm : '#666'} stroke={C.ink} strokeWidth={4} />
  </g>
);

export const Rain: React.FC<{ f: number; n?: number; o?: number; wind?: number }> = ({ f, n = 160, o = 0.45, wind = 0.25 }) => (
  <g stroke="#c9d6e3" strokeWidth={2.2} opacity={o} strokeLinecap="round">
    {Array.from({ length: n }).map((_, i) => {
      const sp = 38 + rand(i, 2) * 20;
      const y = ((rand(i, 1) * 1300 + f * sp) % 1300) - 120;
      const x = rand(i, 3) * 2300 - 200 + y * wind;
      return <line key={i} x1={x} y1={y} x2={x - 40 * wind} y2={y - 40} />;
    })}
  </g>
);

// ---------------------------------------------------------------- small props
export const Coin: React.FC<{ x?: number; y?: number; r?: number; spin?: number }> = ({ x = 0, y = 0, r = 14, spin = 0 }) => {
  const w = Math.max(0.12, Math.abs(Math.cos(spin)));
  return <g transform={`translate(${x},${y})`}><ellipse rx={r * w} ry={r} fill={C.gold} stroke={C.goldDark} strokeWidth={3} />{w > 0.5 && <text y={r * 0.38} fontSize={r * 1.1} textAnchor="middle" fontFamily={FONT} fontWeight={800} fill={C.goldDark} transform={`scale(${w},1)`}>$</text>}</g>;
};

export const Bill: React.FC<{ x?: number; y?: number; rot?: number; s?: number }> = ({ x = 0, y = 0, rot = 0, s = 1 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-46} y={-22} width={92} height={44} rx={4} fill="#9bb38a" stroke="#4d6340" strokeWidth={3} />
    <circle r={13} fill="#c9d8bd" stroke="#4d6340" strokeWidth={2} />
    <text y={6} fontSize={17} textAnchor="middle" fontFamily={FONT} fontWeight={800} fill="#4d6340">$</text>
  </g>
);

export const GoldBar: React.FC<{ x?: number; y?: number; s?: number }> = ({ x = 0, y = 0, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <polygon points="-50,0 50,0 38,-30 -38,-30" fill={C.gold} stroke={C.goldDark} strokeWidth={4} strokeLinejoin="round" />
    <polygon points="-38,-30 38,-30 30,-36 -30,-36" fill={C.goldHi} />
  </g>
);

export const Phone: React.FC<{ glow?: boolean; s?: number; screen?: string }> = ({ glow, s = 1, screen }) => (
  <g transform={`scale(${s})`}>
    {glow && <circle r={30} fill="#cfe3ff" opacity={0.25} />}
    <rect x={-9} y={-16} width={18} height={32} rx={4} fill={C.ink} />
    <rect x={-6.5} y={-12.5} width={13} height={23} rx={2} fill={screen ?? (glow ? '#dfeeff' : '#3a4250')} />
  </g>
);

export const PizzaBox: React.FC<{ x?: number; y?: number; open?: number }> = ({ x = 0, y = 0, open = 1 }) => (
  <g transform={`translate(${x},${y})`}>
    <polygon points={`-80,-6 80,-6 ${80 - 10 * open},${-6 - 40 * open} ${-80 + 10 * open},${-6 - 40 * open}`} fill="#b99a6c" stroke={C.ink} strokeWidth={4} />
    <ellipse cx={0} cy={-6} rx={80} ry={14} fill="#c79a5e" stroke={C.ink} strokeWidth={4} />
    <ellipse cx={0} cy={-9} rx={66} ry={10} fill="#e2b04f" />
    {[-30, 0, 28].map((px, i) => <circle key={i} cx={px} cy={-9 + (i % 2) * 3} r={5} fill={C.red} />)}
  </g>
);

export const Slice: React.FC = () => <g><polygon points="0,0 34,-10 30,12" fill="#e2b04f" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" /><circle cx={20} cy={-1} r={3} fill={C.red} /></g>;

export const Laptop: React.FC<{ x: number; y: number; glow?: number; f?: number; facing?: 1 | -1 }> = ({ x, y, glow = 1, f = 0, facing = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${facing},1)`}>
    <polygon points="-70,0 60,0 50,-10 -60,-10" fill="#555" stroke={C.ink} strokeWidth={4} />
    <polygon points="50,-10 30,-96 -76,-96 -60,-10" fill="#2b2f38" stroke={C.ink} strokeWidth={4} transform="translate(-6,0)" />
    <polygon points="38,-16 22,-86 -70,-86 -56,-16" fill="#cfe1f3" opacity={glow} transform="translate(-6,0)" />
    {Array.from({ length: 6 }).map((_, i) => <line key={i} x1={-66 + i * 1.6} y1={-76 + i * 11} x2={-66 + i * 1.6 + 20 + rand(i + Math.floor(f / 6), 2) * 60} y2={-76 + i * 11} stroke="#2d6a9e" strokeWidth={3} opacity={glow} transform="translate(0,0)" />)}
  </g>
);

export const PriceTag: React.FC<{ text: string; o?: number; swing?: number; color?: string }> = ({ text, o = 1, swing = 0, color = C.gold }) => (
  <g opacity={o} transform={`rotate(${swing})`}>
    <line x1={0} y1={-44} x2={0} y2={-14} stroke={C.ink} strokeWidth={2} />
    <polygon points="-46,-14 46,-14 46,26 -46,26" fill={color} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
    <circle cx={0} cy={-4} r={4} fill={C.ink} />
    <text y={20} fontSize={20} textAnchor="middle" fontFamily={FONT} fontWeight={800} fill={C.ink}>{text}</text>
  </g>
);

export const Check: React.FC<{ torn?: number; amount?: string }> = ({ torn = 0, amount = '$ ______' }) => (
  <g>
    {[0, 1].map((h) => (
      <g key={h} transform={`translate(${(h ? 1 : -1) * torn * 40},${torn * 20 * (h ? 1 : 0.5)}) rotate(${(h ? 1 : -1) * torn * 14})`}>
        <path d={h ? 'M0,-36 L80,-36 L80,36 L0,36 L6,24 L-4,10 L5,-4 L-3,-18 Z' : 'M-80,-36 L0,-36 L-3,-18 L5,-4 L-4,10 L6,24 L0,36 L-80,36 Z'} fill="#e3eadc" stroke="#55644a" strokeWidth={3} />
        {!h && <line x1={-66} y1={-12} x2={-12} y2={-12} stroke="#55644a" strokeWidth={3} />}
        {!h && <text x={-66} y={20} fontSize={16} fontFamily={FONT} fontWeight={700} fill="#3b4733">{amount}</text>}
        {h && <line x1={14} y1={20} x2={66} y2={20} stroke="#55644a" strokeWidth={3} />}
      </g>
    ))}
  </g>
);

export const Gift: React.FC<{ x?: number; y?: number; s?: number; color?: string }> = ({ x = 0, y = 0, s = 1, color = C.red }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-40} y={-70} width={80} height={70} fill={color} stroke={C.ink} strokeWidth={5} />
    <rect x={-8} y={-70} width={16} height={70} fill={C.gold} />
    <rect x={-46} y={-84} width={92} height={18} fill={color} stroke={C.ink} strokeWidth={5} />
    <path d="M0,-84 q-26,-26 -30,-4 q0,8 30,4 q30,4 30,-4 q-4,-22 -30,4" fill={C.gold} stroke={C.ink} strokeWidth={3} />
  </g>
);

export const Necklace: React.FC<{ s?: number; sparkle?: number }> = ({ s = 1, sparkle = 0 }) => (
  <g transform={`scale(${s})`}>
    <path d="M-30,-20 Q0,30 30,-20" stroke={C.goldHi} strokeWidth={3} fill="none" />
    <polygon points="0,8 8,16 0,26 -8,16" fill="#dff4ff" stroke="#8fb9d0" strokeWidth={2} />
    {sparkle > 0 && <path d="M0,0 l3,9 9,3 -9,3 -3,9 -3,-9 -9,-3 9,-3z" fill="#fff" transform={`translate(10,8) scale(${sparkle})`} />}
  </g>
);

export const Note: React.FC<{ lines?: string[]; s?: number }> = ({ lines = [], s = 1 }) => (
  <g transform={`scale(${s})`}>
    <rect x={-120} y={-80} width={240} height={160} fill="#f4f0e2" stroke={C.ink} strokeWidth={4} transform="rotate(-3)" />
    {lines.map((l, i) => <text key={i} x={-100} y={-38 + i * 38} fontSize={22} fontFamily={FONT} fontStyle="italic" fontWeight={500} fill="#2a2a2a" transform="rotate(-3)">{l}</text>)}
  </g>
);

export const Calendar: React.FC<{ fill: number; seed?: number }> = ({ fill, seed = 1 }) => (
  <g>
    <rect x={-210} y={-170} width={420} height={340} rx={10} fill="#f2f0ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-210} y={-170} width={420} height={50} rx={10} fill={C.red} stroke={C.ink} strokeWidth={6} />
    {Array.from({ length: 35 }).map((_, i) => {
      const c = i % 7, r = Math.floor(i / 7);
      const on = rand(i, seed) < fill;
      return <rect key={i} x={-196 + c * 56} y={-108 + r * 54} width={48} height={46} fill={on ? (rand(i, seed + 4) > 0.5 ? C.gold : '#5d6370') : '#e0ddd5'} stroke="#999" strokeWidth={1.5} />;
    })}
  </g>
);

export const Bubble: React.FC<{ text: string; w?: number; o?: number; dark?: boolean; s?: number; size?: number }> = ({ text, w = 200, o = 1, dark, s = 1, size = 30 }) => (
  <g opacity={o} transform={`scale(${s})`}>
    <rect x={-w / 2} y={-34} width={w} height={68} rx={22} fill={dark ? '#2e7cf6' : '#f4f3ef'} stroke={dark ? 'none' : C.ink} strokeWidth={4} />
    <polygon points={`${-w / 2 + 26},30 ${-w / 2 + 14},52 ${-w / 2 + 48},32`} fill={dark ? '#2e7cf6' : '#f4f3ef'} />
    <text y={11} fontSize={size} textAnchor="middle" fontFamily={FONT} fontWeight={700} fill={dark ? '#fff' : C.ink}>{text}</text>
  </g>
);

export const Monitor: React.FC<{ x: number; y: number; f: number; flat?: boolean }> = ({ x, y, f, flat }) => {
  const pts = Array.from({ length: 40 }).map((_, i) => {
    const t = (i / 40 + f / 60) % 1;
    const beat = flat ? 0 : (t % 0.5 > 0.42 && t % 0.5 < 0.46 ? -30 : t % 0.5 > 0.46 && t % 0.5 < 0.48 ? 18 : 0);
    return `${-70 + i * 3.6},${beat}`;
  }).join(' ');
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-90} y={-60} width={180} height={120} rx={8} fill="#1b2026" stroke={C.ink} strokeWidth={6} />
      <polyline points={pts} fill="none" stroke="#7fe0a0" strokeWidth={3} />
      <line x1={0} y1={60} x2={0} y2={200} stroke={C.ink} strokeWidth={8} />
    </g>
  );
};

export const Photo: React.FC<{ s?: number; sepia?: boolean }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <rect x={-90} y={-70} width={180} height={140} fill="#f3efe5" stroke={C.ink} strokeWidth={4} />
    <rect x={-78} y={-58} width={156} height={100} fill="#3a4050" />
    {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={-70 + i * 28} cy={-40 + (i % 3) * 10} r={1.5} fill="#fff" />)}
    <rect x={-78} y={22} width={156} height={20} fill="#6b6b6b" />
  </g>
);

export const Treadmill: React.FC<{ x: number; y: number; f: number; speed: number; w?: number }> = ({ x, y, f, speed, w = 520 }) => {
  const off = (f * speed) % 120;
  return (
    <g transform={`translate(${x},${y})`}>
      <defs><clipPath id="tread"><rect x={-w / 2} y={-6} width={w} height={40} /></clipPath></defs>
      <rect x={-w / 2} y={-6} width={w} height={34} rx={17} fill="#2a2c31" stroke={C.ink} strokeWidth={6} />
      <g clipPath="url(#tread)">{Array.from({ length: 12 }).map((_, i) => <Bill key={i} x={-w / 2 - 120 + i * 120 - off + 120} y={4} s={0.62} />)}</g>
      <line x1={w / 2 - 30} y1={0} x2={w / 2 + 10} y2={-300} stroke={C.ink} strokeWidth={10} />
      <rect x={w / 2 - 30} y={-330} width={80} height={36} rx={6} fill="#2a2c31" stroke={C.ink} strokeWidth={5} />
      <text x={w / 2 + 10} y={-305} fontSize={20} textAnchor="middle" fontFamily={FONT} fontWeight={800} fill={C.red}>{Math.round(speed * 1.2)}</text>
    </g>
  );
};
