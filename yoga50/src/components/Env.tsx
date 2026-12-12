import React from 'react';
import { INK } from './Person';

type CamState = { zoom: number; fx: number; fy: number };
const CamCtx = React.createContext<CamState>({ zoom: 1, fx: 540, fy: 960 });

/**
 * Virtual camera. zoom/fx/fy frame the shot; px/py add a move (pan/track), roll tilts (Dutch angle).
 * Layers inside (<Layer depth>) get parallax: far layers move less than the foreground, so pans read as 3D.
 */
export const Cam: React.FC<{ zoom?: number; fx?: number; fy?: number; px?: number; py?: number; shake?: number; t: number; rot?: number; roll?: number; blur?: number; children: React.ReactNode }> = ({
  zoom: z0 = 1, fx: fx0 = 540, fy: fy0 = 960, px = 0, py = 0, shake = 0, t, rot = 0, roll = 0, blur = 0, children,
}) => {
  // 4% overscan hides edges; gentle handheld drift so no shot is ever static
  const zoom = z0 * 1.04 * (1 + 0.006 * Math.sin(t * 0.9));
  const fx = fx0 + px + Math.sin(t * 0.7) * 5 / z0;
  const fy = fy0 + py + Math.sin(t * 0.53 + 1) * 4 / z0;
  const sx = shake * (Math.sin(t * 71) * 0.6 + Math.sin(t * 43) * 0.4) * 22;
  const sy = shake * (Math.cos(t * 67) * 0.6 + Math.sin(t * 37) * 0.4) * 22;
  const r = rot + roll + shake * Math.sin(t * 53) * 0.8;
  // roll needs extra overscan so corners never show
  const rs = 1 + Math.abs(r) * 0.022;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '540px 960px', transform: `rotate(${r}deg) scale(${rs})` }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0',
          transform: `translate(${540 - fx * zoom + sx}px,${960 - fy * zoom + sy}px) scale(${zoom})` }}>
          <CamCtx.Provider value={{ zoom, fx, fy }}>{children}</CamCtx.Provider>
        </div>
      </div>
    </div>
  );
};

/** Parallax layer. depth 1 = moves with the camera; 0.4 = far background (moves 40% as much, slightly oversized to stay covered). */
export const Layer: React.FC<{ depth: number; children: React.ReactNode }> = ({ depth, children }) => {
  const { fx, fy, zoom } = React.useContext(CamCtx);
  const S = 1 + (1 - depth) * 0.3; // oversize far layers
  const fbx = 540 + (fx - 540) * depth;
  const fby = 960 + (fy - 960) * depth;
  // zoom on far layers is weaker too (dolly-in feel): effective zoom 1 + (zoom - 1) * depth
  const zd = (1 + (zoom - 1) * depth) / zoom;
  const k = S * zd;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0',
      transform: `translate(${fx - fbx * k}px,${fy - fby * k}px) scale(${k})` }}>{children}</div>
  );
};

export const Svg: React.FC<{ h?: number; children: React.ReactNode; blur?: number; style?: React.CSSProperties; depth?: number }> = ({ h = 1920, children, blur = 0, style, depth }) => {
  const el = (
  <svg width={1080} height={h} viewBox={`0 0 1080 ${h}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: blur ? `blur(${blur}px)` : undefined, ...style }}>{children}</svg>
  );
  const d = depth ?? (blur ? 0.45 : 1);
  return d < 1 ? <Layer depth={d}>{el}</Layer> : el;
};

/* ---------------- street (side view, sidewalk on the left, road one curb lower on the right) ---------------- */
export const CURB_X = 610;
export const SIDEWALK_Y = 1352; // where feet stand on the sidewalk
export const ROAD_Y = 1424; // where feet stand on the road

export const StreetBack: React.FC<{ t: number }> = ({ t }) => (
  <Svg blur={2.2}>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7cc3f0" /><stop offset="1" stopColor="#dff1fb" /></linearGradient>
      <pattern id="brick" width="120" height="56" patternUnits="userSpaceOnUse">
        <rect width="120" height="56" fill="#b8644a" />
        <rect x="2" y="2" width="56" height="24" rx="3" fill="#c4704f" /><rect x="62" y="2" width="56" height="24" rx="3" fill="#ad5b43" />
        <rect x="-28" y="30" width="56" height="24" rx="3" fill="#a9573f" /><rect x="32" y="30" width="56" height="24" rx="3" fill="#c26e50" /><rect x="92" y="30" width="56" height="24" rx="3" fill="#b5634a" />
      </pattern>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#bfe6f7" /><stop offset="0.5" stopColor="#5d8fb0" /><stop offset="1" stopColor="#2c4b63" /></linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#sky)" />
    <ellipse cx={220 + t * 8} cy={160} rx={160} ry={50} fill="#fff" opacity={0.85} />
    <ellipse cx={320 + t * 8} cy={130} rx={110} ry={60} fill="#fff" opacity={0.85} />
    <rect x={-20} y={260} width={1120} height={1400} fill="url(#brick)" />
    <rect x={-20} y={250} width={1120} height={36} fill="#7d3f2d" />
    {/* shop window + awning */}
    <rect x={70} y={760} width={430} height={420} fill="url(#glass)" stroke="#3b2a22" strokeWidth={18} />
    <path d="M110,800 L230,800 L120,1100 Z" fill="#fff" opacity={0.16} />
    <path d="M40,690 L530,690 L560,770 L10,770 Z" fill="#2f8f83" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${40 + i * 70},690 L${75 + i * 70},690 L${80 + i * 78},770 L${10 + i * 78},770 Z`} fill="#f5efe2" />)}
    <rect x={620} y={720} width={190} height={560} fill="#4a2f24" stroke="#2e1d16" strokeWidth={14} />
    <circle cx={785} cy={1010} r={10} fill="#e5b64a" />
    <rect x={860} y={420} width={180} height={240} fill="url(#glass)" stroke="#3b2a22" strokeWidth={14} />
    <rect x={120} y={380} width={180} height={240} fill="url(#glass)" stroke="#3b2a22" strokeWidth={14} />
    <rect x={480} y={380} width={180} height={240} fill="url(#glass)" stroke="#3b2a22" strokeWidth={14} />
    {/* planter */}
    <rect x={850} y={1180} width={170} height={120} rx={10} fill="#6b5143" />
    <circle cx={890} cy={1160} r={50} fill="#4f9a4a" /><circle cx={960} cy={1150} r={60} fill="#5fb057" /><circle cx={1000} cy={1180} r={40} fill="#478c42" />
  </Svg>
);

export const StreetGround: React.FC = () => (
  <Svg>
    <defs>
      <linearGradient id="walkTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cdc6bb" /><stop offset="1" stopColor="#e3ddd2" /></linearGradient>
      <linearGradient id="roadTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f434b" /><stop offset="1" stopColor="#555a63" /></linearGradient>
    </defs>
    {/* road (lower) */}
    <polygon points={`${CURB_X - 30},1370 1080,1370 1080,1480 ${CURB_X - 30},1480`} fill="url(#roadTop)" />
    <rect x={CURB_X - 30} y={1480} width={1200} height={460} fill="#2e3138" />
    <rect x={820} y={1418} width={300} height={14} fill="#f1c232" opacity={0.85} />
    {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={CURB_X + ((i * 97) % 460)} cy={1380 + ((i * 53) % 90)} r={2 + (i % 3)} fill="#6a6f78" opacity={0.6} />)}
    {/* sidewalk block (higher) */}
    <polygon points={`-20,1300 ${CURB_X},1300 ${CURB_X},1408 -20,1408`} fill="url(#walkTop)" />
    {[150, 380].map((x) => <line key={x} x1={x} y1={1300} x2={x - 20} y2={1408} stroke="#a9a196" strokeWidth={4} />)}
    <rect x={-20} y={1408} width={CURB_X + 20} height={520} fill="#b3ab9f" />
    <rect x={-20} y={1408} width={CURB_X + 20} height={10} fill="#efe9de" />
    {/* curb face: the tiny step */}
    <polygon points={`${CURB_X},1300 ${CURB_X + 22},1306 ${CURB_X + 22},1420 ${CURB_X},1408`} fill="#9c958a" />
    <rect x={CURB_X - 4} y={1298} width={8} height={112} fill="#f2ede4" />
    <rect x={CURB_X + 22} y={1420} width={2} height={60} fill="#22252b" />
    {/* hydrant */}
    <g transform="translate(150,1250)">
      <ellipse cx={0} cy={110} rx={70} ry={14} fill="rgba(0,0,0,0.25)" />
      <rect x={-38} y={-10} width={76} height={120} rx={10} fill="#d33a2c" stroke={INK} strokeWidth={6} />
      <rect x={-50} y={-24} width={100} height={22} rx={8} fill="#b72e22" stroke={INK} strokeWidth={6} />
      <path d="M-30,-24 Q0,-70 30,-24 Z" fill="#d33a2c" stroke={INK} strokeWidth={6} />
      <rect x={-60} y={30} width={22} height={30} rx={5} fill="#b72e22" stroke={INK} strokeWidth={5} />
      <rect x={38} y={30} width={22} height={30} rx={5} fill="#b72e22" stroke={INK} strokeWidth={5} />
      <rect x={-22} y={-4} width={10} height={104} fill="rgba(255,255,255,0.25)" />
    </g>
  </Svg>
);

const Floor: React.FC<{ y: number; color: string; edge: string }> = ({ y, color, edge }) => (
  <Svg depth={1}><rect x={-300} y={y} width={1680} height={900} fill={color} /><rect x={-300} y={y} width={1680} height={16} fill={edge} /></Svg>
);

/* ---------------- garage gym ---------------- */
export const GymBack: React.FC = () => (
  <>
  <Svg blur={2}>
    <defs>
      <linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5d6f78" /><stop offset="1" stopColor="#8a9ba2" /></linearGradient>
      <pattern id="peg" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#c49a62" /><circle cx="20" cy="20" r="5" fill="#8a6638" /></pattern>
    </defs>
    <rect width="1080" height="1920" fill="url(#gw)" />
    {[0, 1, 2, 3].map((i) => <line key={i} x1={i * 300 + 120} y1={0} x2={i * 300 + 120} y2={1380} stroke="#4c5b63" strokeWidth={6} />)}
    <rect x={60} y={420} width={420} height={420} fill="url(#peg)" stroke="#6d4f2c" strokeWidth={12} />
    <path d="M120,500 l40,0 l0,160 M220,480 l0,200 M320,520 a30,30 0 1 0 1,0" stroke="#333" strokeWidth={14} fill="none" strokeLinecap="round" />
    <rect x={640} y={300} width={360} height={240} fill="#bfe6f7" stroke="#2f3b40" strokeWidth={16} />
    <line x1={820} y1={300} x2={820} y2={540} stroke="#2f3b40" strokeWidth={10} />
    {/* weight rack */}
    <rect x={700} y={900} width={24} height={480} fill="#2b2f33" /><rect x={960} y={900} width={24} height={480} fill="#2b2f33" />
    {[0, 1, 2].map((i) => (
      <g key={i}><rect x={700} y={1000 + i * 120} width={284} height={16} fill="#2b2f33" />
        <circle cx={760} cy={990 + i * 120} r={30} fill="#1f2326" /><circle cx={840} cy={986 + i * 120} r={34} fill="#1f2326" /><circle cx={920} cy={990 + i * 120} r={30} fill="#1f2326" /></g>
    ))}
    <ellipse cx={540} cy={160} rx={160} ry={40} fill="#fff6d0" opacity={0.7} />
  </Svg>
  <Floor y={1380} color="#8c8076" edge="#5f554c" />
  </>
);

export const Dumbbell: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-220} y={-16} width={440} height={32} rx={10} fill="#c9ced3" stroke={INK} strokeWidth={7} />
    {[-1, 1].map((sd) => (
      <g key={sd}>
        <rect x={sd > 0 ? 120 : -200} y={-130} width={80} height={260} rx={22} fill="#2a2e33" stroke={INK} strokeWidth={8} />
        <rect x={sd > 0 ? 210 : -250} y={-100} width={40} height={200} rx={14} fill="#3a4046" stroke={INK} strokeWidth={7} />
        <rect x={sd > 0 ? 132 : -188} y={-110} width={14} height={200} rx={7} fill="rgba(255,255,255,0.18)" />
      </g>
    ))}
    <text x={0} y={-30} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={0}>.</text>
  </g>
);

/* ---------------- living room ---------------- */
export const LivingBack: React.FC = () => (
  <>
  <Svg blur={2}>
    <defs>
      <pattern id="wp" width="90" height="90" patternUnits="userSpaceOnUse"><rect width="90" height="90" fill="#9fc29a" /><rect width="30" height="90" fill="#94b98f" /><circle cx="60" cy="45" r="6" fill="#b5d4ad" /></pattern>
      <pattern id="planks" width="1080" height="80" patternUnits="userSpaceOnUse"><rect width="1080" height="80" fill="#a8743f" /><rect y="76" width="1080" height="4" fill="#7d5229" /><rect x="300" width="4" height="80" fill="#7d5229" /><rect x="820" width="4" height="80" fill="#7d5229" /></pattern>
    </defs>
    <rect width="1080" height="1920" fill="url(#wp)" />
    <rect y={1300} width={1080} height={30} fill="#f1e6d2" />
    <rect x={640} y={300} width={360} height={480} fill="#d8f0fa" stroke="#f4efe6" strokeWidth={22} />
    <path d="M620,280 Q700,560 640,820 L600,820 L600,280 Z" fill="#c2584a" /><path d="M1020,280 Q940,560 1000,820 L1040,820 L1040,280 Z" fill="#c2584a" />
    <rect x={120} y={420} width={180} height={140} fill="#f6e7c4" stroke="#6b4a2b" strokeWidth={14} />
    <circle cx={210} cy={490} r={36} fill="#e0a77a" />
    <rect x={330} y={460} width={130} height={170} fill="#cfe4f2" stroke="#6b4a2b" strokeWidth={14} />
    {/* sofa */}
    <rect x={40} y={1000} width={560} height={300} rx={50} fill="#5a6fb0" />
    <rect x={20} y={1080} width={100} height={240} rx={40} fill="#4b5f9c" /><rect x={520} y={1080} width={100} height={240} rx={40} fill="#4b5f9c" />
    <rect x={130} y={1120} width={380} height={110} rx={30} fill="#6a80c2" />
    <rect x={900} y={980} width={14} height={420} fill="#333" /><path d="M840,980 L974,980 L940,880 L874,880 Z" fill="#f3d27a" />
  </Svg>
  <Svg blur={2} depth={1}>
    <defs><pattern id="planksF" width="1080" height="80" patternUnits="userSpaceOnUse"><rect width="1080" height="80" fill="#a8743f" /><rect y="76" width="1080" height="4" fill="#7d5229" /><rect x="300" width="4" height="80" fill="#7d5229" /><rect x="820" width="4" height="80" fill="#7d5229" /></pattern></defs>
    <rect x={-300} y={1400} width={1680} height={900} fill="url(#planksF)" />
    <ellipse cx={560} cy={1640} rx={480} ry={140} fill="#c9a24f" opacity={0.75} />
  </Svg>
  </>
);

/* ---------------- yoga studio ---------------- */
export const StudioBack: React.FC<{ poster?: boolean }> = ({ poster = false }) => (
  <>
  <Svg blur={2}>
    <defs>
      <linearGradient id="sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0cfae" /><stop offset="1" stopColor="#f7e3cc" /></linearGradient>
      <pattern id="floor2" width="1080" height="70" patternUnits="userSpaceOnUse"><rect width="1080" height="70" fill="#c48b52" /><rect y="66" width="1080" height="4" fill="#9c6a3a" /><rect x="420" width="4" height="70" fill="#9c6a3a" /></pattern>
    </defs>
    <rect width="1080" height="1920" fill="url(#sw)" />
    <rect x={560} y={160} width={460} height={760} rx={230} fill="#cdeefb" stroke="#fffaf2" strokeWidth={24} />
    <line x1={790} y1={160} x2={790} y2={920} stroke="#fffaf2" strokeWidth={14} /><line x1={560} y1={560} x2={1020} y2={560} stroke="#fffaf2" strokeWidth={14} />
    {/* plants */}
    <g transform="translate(90,1180)">
      <path d="M-50,0 L50,0 L36,150 L-36,150 Z" fill="#d98b5f" />
      {[-60, -25, 10, 45].map((a, i) => <ellipse key={i} cx={Math.sin((a * Math.PI) / 180) * 120} cy={-90 - (i % 2) * 40} rx={30} ry={100} fill={i % 2 ? '#4f9a4a' : '#62b25a'} transform={`rotate(${a},${Math.sin((a * Math.PI) / 180) * 120},${-90 - (i % 2) * 40})`} />)}
    </g>
    {poster && (
      <g transform="translate(150,330)">
        <rect x={0} y={0} width={300} height={380} fill="#fffaf0" stroke="#6b4a2b" strokeWidth={14} />
        {/* a pretzel-bent figure */}
        <circle cx={150} cy={230} r={24} fill="#333" />
        <path d="M150,254 Q60,260 70,170 Q80,90 160,110 Q240,130 220,210 Q200,290 130,300 M80,180 Q30,250 110,320 M220,210 Q280,270 210,330" stroke="#333" strokeWidth={18} fill="none" strokeLinecap="round" />
      </g>
    )}
  </Svg>
  <Svg blur={1.5} depth={1}>
    <defs><pattern id="floor2F" width="1080" height="70" patternUnits="userSpaceOnUse"><rect width="1080" height="70" fill="#c48b52" /><rect y="66" width="1080" height="4" fill="#9c6a3a" /><rect x="420" width="4" height="70" fill="#9c6a3a" /></pattern></defs>
    <rect x={-300} y={1420} width={1680} height={900} fill="url(#floor2F)" />
    <rect x={-300} y={1410} width={1680} height={16} fill="#e6c9a8" />
  </Svg>
  </>
);

export const Mat: React.FC<{ x: number; y: number; w?: number; color: string }> = ({ x, y, w = 420, color }) => (
  <g><path d={`M${x - w / 2},${y - 20} L${x + w / 2},${y - 20} L${x + w / 2 + 40},${y + 40} L${x - w / 2 - 40},${y + 40} Z`} fill={color} stroke={INK} strokeWidth={5} />
    <path d={`M${x - w / 2 - 40},${y + 40} L${x + w / 2 + 40},${y + 40} L${x + w / 2 + 40},${y + 52} L${x - w / 2 - 40},${y + 52} Z`} fill="rgba(0,0,0,0.25)" /></g>
);

/* ---------------- lab ---------------- */
export const LabBack: React.FC = () => (
  <>
  <Svg blur={1.5}>
    <rect width="1080" height="1920" fill="#cfdde8" />
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={0} y={i * 290} width={1080} height={6} fill="#bccbd7" />)}
    <rect x={860} y={980} width={170} height={440} fill="#e9eef2" stroke="#8b99a6" strokeWidth={8} />
    <rect x={880} y={1010} width={130} height={110} fill="#bfe0c8" /><rect x={880} y={1140} width={130} height={110} fill="#f3d3a6" />
  </Svg>
  <Floor y={1420} color="#7d8b99" edge="#5e6b78" />
  </>
);
