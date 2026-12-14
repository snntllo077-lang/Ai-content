import React from 'react';
import { INK, OUT, P } from './palette';

const S = { stroke: INK, strokeWidth: OUT, vectorEffect: 'non-scaling-stroke' as const, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
export const st = S;

export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------- garage interior (one-point perspective)
export const HORIZON = 1120;
export const Garage: React.FC<{ door?: boolean; split?: boolean; lamp?: number; window?: 'day' | 'moon' }> = ({ door = true, split, lamp = 1, window = 'day' }) => (
  <g>
    <defs>
      <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E9C896" />
        <stop offset="1" stopColor={P.wall} />
      </linearGradient>
      <linearGradient id="gFloor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8C93A3" />
        <stop offset="1" stopColor="#B4BBC9" />
      </linearGradient>
      <radialGradient id="gLamp" cx="0.5" cy="0.15" r="0.7">
        <stop offset="0" stopColor="#FFF2C6" stopOpacity={0.75 * lamp} />
        <stop offset="1" stopColor="#FFF2C6" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* side walls */}
    <path d={`M-600,-600 L170,260 L170,${HORIZON} L-600,2900Z`} fill={P.wallS} />
    <path d={`M1680,-600 L910,260 L910,${HORIZON} L1680,2900Z`} fill={P.wallS} />
    {/* ceiling */}
    <path d="M-600,-600 L1680,-600 L910,260 L170,260Z" fill="#C9A878" />
    {[0.25, 0.5, 0.75].map((f) => (
      <path key={f} d={`M${f * 1080},0 L${170 + f * 740},260`} stroke="#B18F60" strokeWidth={6} />
    ))}
    {/* back wall */}
    <rect x={170} y={260} width={740} height={HORIZON - 260} fill="url(#gWall)" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
      <path key={i} d={`M${170 + i * 105.7},260 L${170 + i * 105.7},${HORIZON}`} stroke={P.wallS} strokeWidth={4} opacity={0.6} />
    ))}
    {/* floor */}
    <path d={`M170,${HORIZON} L910,${HORIZON} L1500,2900 L-420,2900Z`} fill="url(#gFloor)" />
    {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
      <path key={i} d={`M${540 + i * 92},${HORIZON} L${540 + i * 540},2900`} stroke="#7F8799" strokeWidth={4} opacity={0.55} />
    ))}
    {[1230, 1380, 1580, 1840, 2200, 2650].map((y) => (
      <path key={y} d={`M-600,${y} L1680,${y}`} stroke="#7F8799" strokeWidth={4} opacity={0.4} />
    ))}
    <ellipse cx={540} cy={1500} rx={330} ry={90} fill="#3A3F52" opacity={0.18} />
    {/* window on back wall */}
    <g transform="translate(700,420)">
      <rect width={150} height={130} rx={8} fill={window === 'moon' ? '#1F2A5C' : '#A9E2FF'} {...S} />
      {window === 'moon' ? <circle cx={95} cy={50} r={28} fill="#FFF3B0" {...S} strokeWidth={4} /> : <ellipse cx={50} cy={90} rx={50} ry={20} fill={P.grass} />}
      <path d="M75,0 L75,130 M0,65 L150,65" {...S} strokeWidth={6} />
    </g>
    {/* pegboard + tools */}
    <g transform="translate(250,380)">
      <rect width={250} height={170} rx={6} fill="#C59A62" {...S} />
      {[0, 1, 2, 3, 4].map((i) => [0, 1, 2].map((j) => <circle key={`${i}${j}`} cx={30 + i * 48} cy={30 + j * 55} r={4} fill="#8E6A3D" />))}
      <path d="M40,40 l0,90 M28,40 l24,0" {...S} strokeWidth={8} />
      <path d="M100,40 l50,90" {...S} strokeWidth={9} />
      <circle cx={190} cy={80} r={28} fill="none" {...S} strokeWidth={9} />
    </g>
    {/* shelf with junk */}
    <g transform="translate(200,700)">
      <rect y={0} width={300} height={16} fill={P.woodS} {...S} />
      <rect x={20} y={-70} width={80} height={70} fill="#D9A55B" {...S} />
      <rect x={110} y={-50} width={60} height={50} fill="#C98F48" {...S} />
      <circle cx={230} cy={-36} r={36} fill="#3B3B45" {...S} />
      <circle cx={230} cy={-36} r={14} fill="#888" {...S} strokeWidth={4} />
    </g>
    {/* garage door opening on the left wall: yard + coop */}
    {door && (
      <g>
        <path d={`M20,520 L140,560 L140,${HORIZON - 30} L20,${HORIZON + 140}Z`} fill="#A9E2FF" {...S} />
        <path d={`M20,${HORIZON + 40} L140,${HORIZON - 90} L140,${HORIZON - 30} L20,${HORIZON + 140}Z`} fill={P.grass} />
        <g transform={`translate(78,${HORIZON - 120}) scale(0.32)`}>
          <Coop />
        </g>
      </g>
    )}
    {split && (
      <g>
        <path d={`M540,${HORIZON} L540,2900`} stroke={P.tape} strokeWidth={26} />
        <path d={`M540,${HORIZON} L540,2900`} stroke="#C9A44A" strokeWidth={4} strokeDasharray="30 50" />
      </g>
    )}
    {/* lamp */}
    <path d="M540,0 L540,150" {...S} strokeWidth={5} />
    <path d="M480,150 Q540,110 600,150 L620,186 L460,186Z" fill="#3D5A80" {...S} />
    <ellipse cx={540} cy={190} rx={40} ry={14} fill="#FFF7D0" />
    <rect x={-600} y={-600} width={2280} height={3500} fill="url(#gLamp)" />
  </g>
);

// ---------------------------------------------------------------- outdoors
export const Coop: React.FC<{ sign?: boolean; broken?: number }> = ({ sign = true, broken = 0 }) => (
  <g>
    <path d="M-150,0 L-150,-170 L0,-270 L150,-170 L150,0Z" fill="#D45A3A" {...S} />
    <path d="M-180,-160 L0,-300 L180,-160" fill="none" stroke={INK} strokeWidth={OUT} vectorEffect="non-scaling-stroke" />
    <path d="M-190,-150 L0,-300 L190,-150 L170,-140 L0,-272 L-170,-140Z" fill="#8E3B2A" {...S} />
    {[-110, -60, -10, 40, 90].map((x) => (
      <path key={x} d={`M${x + 20},-10 L${x + 20},-150`} stroke="#B54A2F" strokeWidth={6} />
    ))}
    <path d="M-40,0 L-40,-100 Q0,-130 40,-100 L40,0Z" fill="#4A2A1C" {...S} />
    <path d="M-40,-30 L40,-30 M-40,-60 L40,-60" stroke="#6C4430" strokeWidth={5} />
    {sign && (
      <g transform={`translate(0,-195) rotate(${-4 + broken * 30})`}>
        <rect x={-95} y={-26} width={190} height={52} rx={6} fill={P.paper} {...S} />
        <text x={0} y={12} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={30} fill={P.red}>
          GRANDMA'S
        </text>
      </g>
    )}
  </g>
);

export const Cloud: React.FC<{ x: number; y: number; s?: number; tone?: string; shade?: string }> = ({ x, y, s = 1, tone = '#FFFFFF', shade = '#DCEBFA' }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-150,30 Q-170,-30 -100,-40 Q-90,-110 -10,-100 Q40,-150 100,-90 Q170,-90 160,-20 Q200,30 140,40Z" fill={tone} stroke={INK} strokeWidth={5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    <path d="M-140,30 Q-20,50 140,40 Q120,10 60,14 Q0,0 -60,16 Q-110,10 -140,30Z" fill={shade} />
  </g>
);

export const Sky: React.FC<{ top?: string; low?: string; sun?: boolean; sunY?: number; sunColor?: string }> = ({ top = P.sky, low = P.skyLow, sun = true, sunY = 300, sunColor = '#FFE27A' }) => (
  <g>
    <defs>
      <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={low} />
      </linearGradient>
      <radialGradient id="gSun">
        <stop offset="0.5" stopColor={sunColor} />
        <stop offset="1" stopColor={sunColor} stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect x={-600} y={-600} width={2280} height={3500} fill="url(#gSky)" />
    {sun && (
      <g>
        <circle cx={820} cy={sunY} r={190} fill="url(#gSun)" opacity={0.6} />
        <circle cx={820} cy={sunY} r={90} fill={sunColor} stroke={INK} strokeWidth={5} vectorEffect="non-scaling-stroke" />
      </g>
    )}
  </g>
);

export const House: React.FC<{ tilt?: number }> = ({ tilt = 0 }) => (
  <g transform={`skewX(${tilt}) `}>
    <rect x={-260} y={-380} width={520} height={380} fill="#F7E3C0" {...S} />
    <path d="M-300,-370 L0,-600 L300,-370Z" fill="#C2503A" {...S} />
    <rect x={-200} y={-300} width={120} height={110} fill="#A9E2FF" {...S} />
    <path d="M-140,-300 L-140,-190 M-200,-245 L-80,-245" {...S} strokeWidth={5} />
    <rect x={40} y={-250} width={200} height={250} fill="#9A6B44" {...S} />
    {[1, 2, 3, 4].map((i) => (
      <path key={i} d={`M40,${-250 + i * 50} L240,${-250 + i * 50}`} stroke="#7A512F" strokeWidth={5} />
    ))}
    <rect x={-60} y={-560} width={50} height={110} fill="#8E3B2A" {...S} />
  </g>
);

export const Ground: React.FC<{ y?: number; color?: string; shade?: string }> = ({ y = 1300, color = P.grass, shade = P.grassS }) => (
  <g>
    <defs>
      <linearGradient id="gGround" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={shade} />
        <stop offset="0.3" stopColor={color} />
        <stop offset="1" stopColor={shade} />
      </linearGradient>
    </defs>
    <rect x={-400} y={y} width={1880} height={1920 - y + 400} fill="url(#gGround)" />
    <path d={`M-400,${y} L1480,${y}`} stroke={INK} strokeWidth={OUT} vectorEffect="non-scaling-stroke" />
  </g>
);

export const Hills: React.FC<{ y?: number }> = ({ y = 1300 }) => (
  <g>
    <path d={`M-100,${y} Q150,${y - 260} 420,${y - 80} Q650,${y - 300} 900,${y - 110} Q1050,${y - 200} 1200,${y}Z`} fill="#A6DB8A" stroke={INK} strokeWidth={5} vectorEffect="non-scaling-stroke" />
    <path d={`M-100,${y} Q300,${y - 140} 600,${y - 30} Q850,${y - 120} 1200,${y}Z`} fill="#8ED073" stroke={INK} strokeWidth={5} vectorEffect="non-scaling-stroke" />
  </g>
);

export const Fence: React.FC<{ y: number; x0?: number; x1?: number }> = ({ y, x0 = -100, x1 = 1200 }) => (
  <g>
    <path d={`M${x0},${y - 60} L${x1},${y - 60} M${x0},${y - 20} L${x1},${y - 20}`} stroke="#E8D3B0" strokeWidth={12} />
    {Array.from({ length: Math.ceil((x1 - x0) / 90) }, (_, i) => (
      <path key={i} d={`M${x0 + i * 90},${y} l0,-90 l14,-16 l14,16 l0,90Z`} fill="#F4E4C6" stroke={INK} strokeWidth={4} vectorEffect="non-scaling-stroke" />
    ))}
  </g>
);
