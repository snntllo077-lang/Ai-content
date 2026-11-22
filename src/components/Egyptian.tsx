import React from 'react';
import { C, INK_W } from '../lib/brand';

/**
 * Original cel-shaded Egyptian cast (4 px ink outline 1A1410, two-tone shading).
 * Origin = point between the feet on the ground. Facing +x. Height ≈ 250 * scale.
 * Feet-on-ground is solved here: the body is lowered so the lowest ankle sits on y = -FOOT.
 */
export type Kind = 'worker' | 'baker' | 'scribe' | 'king' | 'boatman' | 'mason';
export type Pose = {
  aF: [number, number]; // front arm: shoulder angle from straight down (deg, + = forward), elbow bend
  aB: [number, number]; // back arm
  lF: [number, number]; // front leg: hip angle, knee bend
  lB: [number, number]; // back leg
  lean?: number; // upper-body lean, deg (+ = forward)
  nod?: number; // head tilt, deg
};

export const POSE_STAND: Pose = { aF: [6, 8], aB: [-4, 6], lF: [4, 0], lB: [-4, 0] };

export const walkPose = (phase: number, amp = 1): Pose => {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return {
    lF: [24 * s * amp, (12 + 26 * Math.max(0, c)) * amp],
    lB: [-24 * s * amp, (12 + 26 * Math.max(0, -c)) * amp],
    aF: [-20 * s * amp, 14],
    aB: [20 * s * amp, 14],
    lean: 3 * amp,
  };
};

export const pullPose = (phase: number): Pose => {
  const s = Math.sin(phase);
  return {
    lF: [30 + 4 * s, 8],
    lB: [-26 - 4 * s, 4],
    aF: [70 + 6 * s, 34],
    aB: [58 + 6 * s, 44],
    lean: 18 + 3 * s,
  };
};

export const pointPose = (p: number): Pose => ({
  aF: [6 + (96 - 6) * p, 8 - 6 * p],
  aB: [-4, 10],
  lF: [8, 0],
  lB: [-6, 0],
  lean: -2 * p,
  nod: -6 * p,
});

const FOOT = 9;
const HIP_Y = -112;
const THIGH = 52;
const SHIN = 50;
const UPPER = 46;
const FORE = 44;
const SHOULDER_Y = -196;

const rad = (d: number) => (d * Math.PI) / 180;
const limbPts = (x0: number, y0: number, a: number, bend: number, l1: number, l2: number, knee = true) => {
  const x1 = x0 + Math.sin(rad(a)) * l1;
  const y1 = y0 + Math.cos(rad(a)) * l1;
  const a2 = knee ? a - bend : a + bend;
  const x2 = x1 + Math.sin(rad(a2)) * l2;
  const y2 = y1 + Math.cos(rad(a2)) * l2;
  return [x0, y0, x1, y1, x2, y2] as const;
};

const Limb: React.FC<{ pts: readonly number[]; w: number; color: string; ink: number }> = ({ pts, w, color, ink }) => {
  const d = `M${pts[0]} ${pts[1]} L${pts[2]} ${pts[3]} L${pts[4]} ${pts[5]}`;
  return (
    <>
      <path d={d} stroke={C.ink} strokeWidth={w + ink * 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
};

const Foot: React.FC<{ x: number; y: number; color: string; ink: number }> = ({ x, y, color, ink }) => (
  <path d={`M${x - 6} ${y - 2} Q${x - 7} ${y + FOOT - 1} ${x} ${y + FOOT - 1} L${x + 19} ${y + FOOT - 1} Q${x + 21} ${y + 3} ${x + 6} ${y - 3} Z`} fill={color} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
);

export const Egyptian: React.FC<{
  x: number;
  y: number; // ground y
  s?: number;
  dir?: 1 | -1;
  kind?: Kind;
  sash?: string;
  pose?: Pose;
  shadow?: boolean;
  squashXY?: [number, number];
  paint?: boolean; // flat tomb-painting variant
}> = ({ x, y, s = 1, dir = 1, kind = 'worker', sash = C.duskMid, pose = POSE_STAND, shadow = true, squashXY = [1, 1], paint = false }) => {
  const ink = INK_W / s;
  const skin = paint ? '#B5643A' : C.skin;
  const skinSh = paint ? '#9A4F2B' : C.skinShade;
  const linen = C.linen;
  const linenSh = C.linenShade;
  const lean = pose.lean ?? 0;

  const legF = limbPts(6, HIP_Y, pose.lF[0], pose.lF[1], THIGH, SHIN, true);
  const legB = limbPts(-6, HIP_Y, pose.lB[0], pose.lB[1], THIGH, SHIN, true);
  const lowest = Math.max(legF[5], legB[5]);
  const drop = -FOOT - lowest; // lower the body so the support ankle touches the ground
  const isWoman = kind === 'baker';
  const isKing = kind === 'king';

  const armF = limbPts(8, SHOULDER_Y, pose.aF[0], pose.aF[1], UPPER, FORE, false);
  const armB = limbPts(-8, SHOULDER_Y, pose.aB[0], pose.aB[1], UPPER, FORE, false);

  const kiltLen = kind === 'scribe' ? 66 : isKing ? 58 : 50;
  const waist = -134;

  return (
    <g transform={`translate(${x} ${y}) scale(${dir * s * squashXY[0]} ${s * squashXY[1]})`}>
      {shadow && <ellipse cx={0} cy={0} rx={50} ry={9} fill={C.ink} opacity={0.2} />}
      <g transform={`translate(0 ${drop})`}>
        {/* back arm (behind the body) */}
        <g transform={`rotate(${lean} 0 ${HIP_Y})`}>
          <Limb pts={armB} w={13} color={skinSh} ink={ink} />
          {kind === 'boatman' && <OarProp x={armB[4]} y={armB[5]} ink={ink} />}
        </g>
        {/* legs */}
        {!isWoman && (
          <>
            <Limb pts={legB} w={16} color={skinSh} ink={ink} />
            <Foot x={legB[4]} y={legB[5]} color={skinSh} ink={ink} />
            <Limb pts={legF} w={16} color={skin} ink={ink} />
            <Foot x={legF[4]} y={legF[5]} color={skin} ink={ink} />
          </>
        )}
        {isWoman && (
          <>
            <Foot x={legB[4]} y={legB[5]} color={skinSh} ink={ink} />
            <Foot x={legF[4]} y={legF[5]} color={skin} ink={ink} />
          </>
        )}
        <g transform={`rotate(${lean} 0 ${HIP_Y})`}>
          {/* torso */}
          <path d={`M-30 ${SHOULDER_Y + 2} Q0 ${SHOULDER_Y - 8} 30 ${SHOULDER_Y + 2} L22 ${waist} L-22 ${waist} Z`} fill={skin} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
          <path d={`M-30 ${SHOULDER_Y + 2} Q-14 ${SHOULDER_Y - 4} -6 ${SHOULDER_Y - 3} L-8 ${waist} L-22 ${waist} Z`} fill={skinSh} />
          {isWoman ? (
            <>
              {/* sheath dress */}
              <path d={`M-24 ${SHOULDER_Y + 14} L24 ${SHOULDER_Y + 14} L22 ${waist + 10} Q26 ${-60} 20 ${-14 - drop} L-20 ${-14 - drop} Q-26 ${-60} -22 ${waist + 10} Z`} fill={linen} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
              <path d={`M-24 ${SHOULDER_Y + 14} L-6 ${SHOULDER_Y + 14} L-6 ${-14 - drop} L-20 ${-14 - drop} Q-26 ${-60} -22 ${waist + 10} Z`} fill={linenSh} />
              <path d={`M-14 ${SHOULDER_Y + 14} L-10 ${SHOULDER_Y - 2} M14 ${SHOULDER_Y + 14} L10 ${SHOULDER_Y - 2}`} stroke={C.ink} strokeWidth={ink} />
              <path d={`M-22 ${waist + 4} L22 ${waist + 4}`} stroke={sash} strokeWidth={8} />
            </>
          ) : (
            <>
              {/* kilt */}
              <path d={`M-25 ${waist} L25 ${waist} L32 ${waist + kiltLen} Q0 ${waist + kiltLen + 8} -30 ${waist + kiltLen} Z`} fill={linen} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
              <path d={`M-25 ${waist} L-4 ${waist} L-6 ${waist + kiltLen + 5} Q-18 ${waist + kiltLen + 5} -30 ${waist + kiltLen} Z`} fill={linenSh} />
              <path d={`M10 ${waist + 2} L26 ${waist + kiltLen - 2}`} stroke={C.ink} strokeWidth={ink * 0.6} opacity={0.6} />
              {/* sash / belt */}
              <path d={`M-26 ${waist - 3} L26 ${waist - 3} L26 ${waist + 8} L-26 ${waist + 8} Z`} fill={isKing ? C.gold : sash} stroke={C.ink} strokeWidth={ink} />
              {!isKing && <path d={`M14 ${waist + 8} L20 ${waist + 34} L10 ${waist + 32} Z`} fill={sash} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />}
            </>
          )}
          {isKing && (
            <path d={`M-28 ${SHOULDER_Y + 4} Q0 ${SHOULDER_Y + 30} 28 ${SHOULDER_Y + 4} L24 ${SHOULDER_Y - 2} Q0 ${SHOULDER_Y + 18} -24 ${SHOULDER_Y - 2} Z`} fill={C.royalBlue} stroke={C.ink} strokeWidth={ink} />
          )}
          {/* head */}
          <g transform={`rotate(${pose.nod ?? 0} 0 ${SHOULDER_Y - 14})`}>
            <rect x={-7} y={SHOULDER_Y - 18} width={14} height={20} fill={skin} stroke={C.ink} strokeWidth={ink} />
            <path d={`M23 -232 L31 -224 L22 -220`} fill={skin} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
            <circle cx={4} cy={-228} r={24} fill={skin} stroke={C.ink} strokeWidth={ink} />
            <path d={`M23 -232 L30 -224 L22 -220`} fill={skin} />
            {isKing ? <Nemes ink={ink} /> : <Wig ink={ink} long={isWoman} kind={kind} />}
            <ellipse cx={15} cy={-232} rx={3.6} ry={2.6} fill={C.ink} />
            <path d={`M9 -239 L20 -240`} stroke={C.ink} strokeWidth={ink * 0.8} strokeLinecap="round" />
            {kind === 'scribe' && <path d="M-16 -258 L6 -244" stroke={C.wood} strokeWidth={4} strokeLinecap="round" />}
          </g>
          {/* front arm + props */}
          <Limb pts={armF} w={13} color={skin} ink={ink} />
          {kind === 'scribe' && <ScrollProp x={armF[4]} y={armF[5]} ink={ink} />}
          {kind === 'mason' && <MalletProp x={armF[4]} y={armF[5]} a={pose.aF[0] + pose.aF[1]} ink={ink} />}
          {kind === 'baker' && <BasketProp x={armF[4]} y={armF[5]} ink={ink} />}
        </g>
      </g>
    </g>
  );
};

const Wig: React.FC<{ ink: number; long: boolean; kind: Kind }> = ({ ink, long, kind }) => {
  if (kind === 'mason' || kind === 'boatman') {
    // short cropped cap
    return <path d="M-20 -232 Q-22 -256 4 -254 Q24 -254 26 -238 L12 -240 Q-2 -246 -10 -226 L-18 -222 Z" fill={C.ink} />;
  }
  const bottom = long ? -186 : -206;
  return (
    <path
      d={`M-22 ${bottom} Q-30 -236 -14 -250 Q4 -262 22 -248 Q28 -242 27 -236 L12 -238 Q4 -238 2 -228 L4 ${bottom + 4} Z`}
      fill={C.ink}
      stroke={C.ink}
      strokeWidth={ink}
      strokeLinejoin="round"
    />
  );
};

const Nemes: React.FC<{ ink: number }> = ({ ink }) => (
  <g>
    <clipPath id="nemesClip">
      <path d="M-30 -194 Q-34 -240 -14 -254 Q4 -264 24 -250 Q30 -244 28 -236 L12 -236 Q4 -236 4 -224 L8 -196 Z" />
    </clipPath>
    <path d="M-30 -194 Q-34 -240 -14 -254 Q4 -264 24 -250 Q30 -244 28 -236 L12 -236 Q4 -236 4 -224 L8 -196 Z" fill={C.gold} />
    <g clipPath="url(#nemesClip)">
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={-40} y={-262 + i * 8} width={80} height={4} fill={C.royalBlue} />
      ))}
    </g>
    <path d="M-30 -194 Q-34 -240 -14 -254 Q4 -264 24 -250 Q30 -244 28 -236 L12 -236 Q4 -236 4 -224 L8 -196 Z" fill="none" stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
    <path d="M10 -252 L16 -262 L20 -251" fill={C.gold} stroke={C.ink} strokeWidth={ink * 0.8} />
  </g>
);

const ScrollProp: React.FC<{ x: number; y: number; ink: number }> = ({ x, y, ink }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-6} y={-20} width={16} height={40} rx={7} fill={C.papyrus} stroke={C.ink} strokeWidth={ink} />
    <path d="M-2 -14 L-2 14" stroke={C.papyrusShade} strokeWidth={3} />
  </g>
);

const MalletProp: React.FC<{ x: number; y: number; a: number; ink: number }> = ({ x, y, a, ink }) => (
  <g transform={`translate(${x} ${y}) rotate(${-a + 90})`}>
    <rect x={-3} y={-4} width={30} height={8} fill={C.wood} stroke={C.ink} strokeWidth={ink} />
    <rect x={24} y={-13} width={18} height={26} rx={4} fill={C.woodShade} stroke={C.ink} strokeWidth={ink} />
  </g>
);

const OarProp: React.FC<{ x: number; y: number; ink: number }> = ({ x, y, ink }) => (
  <g transform={`translate(${x} ${y}) rotate(-10)`}>
    <rect x={-4} y={-176} width={8} height={236} fill={C.wood} stroke={C.ink} strokeWidth={ink} />
    <path d="M-12 -170 L12 -170 L9 -214 Q0 -222 -9 -214 Z" fill={C.woodShade} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
  </g>
);

const BasketProp: React.FC<{ x: number; y: number; ink: number }> = ({ x, y, ink }) => (
  <g transform={`translate(${x + 10} ${y - 4})`}>
    <path d="M-40 0 L40 0 L32 22 L-32 22 Z" fill={C.wood} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
    <path d="M-36 8 L36 8 M-34 15 L34 15" stroke={C.woodShade} strokeWidth={3} />
    <path d="M-30 0 Q-22 -18 -8 0 Z M-8 0 Q4 -22 16 0 Z M14 0 Q26 -16 34 0 Z" fill={C.sand} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
  </g>
);

/** Basket held on the forearm in front of the hip. */
export const basketPose: Pose = { aF: [22, 64], aB: [-6, 8], lF: [4, 0], lB: [-4, 0] };
