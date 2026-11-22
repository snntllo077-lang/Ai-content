import React from 'react';
import { C, INK_W } from '../lib/brand';

/**
 * NOX drawn in the film's cel style from the BRAND description (black cap with an
 * orange emblem, dark jacket with orange zippers, earbud). Stand-in used only when
 * the cut-outs from ref/nox_sheet.png are not there; <Nox> prefers the cut-outs.
 *
 * Origin = between the feet on the ground; designed 600 units tall.
 */
export const NOX = {
  orange: '#F28C28',
  orangeShade: '#C96A12',
  cap: '#1E1E23',
  capLit: '#34343C',
  brim: '#141417',
  jacket: '#2C2F37',
  jacketShade: '#212329',
  rib: '#1B1C21',
  pants: '#25272D',
  pantsShade: '#1B1C21',
  skin: '#D49A72',
  skinShade: '#B27A55',
  hair: '#2A1E18',
  sole: '#F1EDE4',
  rim: '#F7B25E',
};

export type NoxPose = {
  armL: [number, number]; // viewer-left arm: upper, forearm (deg from straight down, + = outward)
  armR: [number, number];
  fingerUp: number; // 0..1 index finger raised on the right hand
};
export const POSE_OPEN: NoxPose = { armL: [26, 70], armR: [26, 70], fingerUp: 0 };
export const POSE_FINGER: NoxPose = { armL: [8, 16], armR: [34, 168], fingerUp: 1 };
export const blendPose = (a: NoxPose, b: NoxPose, p: number): NoxPose => ({
  armL: [a.armL[0] + (b.armL[0] - a.armL[0]) * p, a.armL[1] + (b.armL[1] - a.armL[1]) * p],
  armR: [a.armR[0] + (b.armR[0] - a.armR[0]) * p, a.armR[1] + (b.armR[1] - a.armR[1]) * p],
  fingerUp: a.fingerUp + (b.fingerUp - a.fingerUp) * p,
});

const rad = (d: number) => (d * Math.PI) / 180;
const UPPER = 118;
const FORE = 108;

const Arm: React.FC<{ side: -1 | 1; a: [number, number]; ink: number; lit: boolean; finger: number }> = ({ side, a, ink, lit, finger }) => {
  const sx = side * 90;
  const sy = -448;
  const ex = sx + side * Math.sin(rad(a[0])) * UPPER;
  const ey = sy + Math.cos(rad(a[0])) * UPPER;
  const hx = ex + side * Math.sin(rad(a[1])) * FORE;
  const hy = ey + Math.cos(rad(a[1])) * FORE;
  const d = `M${sx} ${sy} L${ex} ${ey} L${hx} ${hy}`;
  const fill = lit ? NOX.jacket : NOX.jacketShade;
  // cuff = last 22 units of the forearm
  const k = 1 - 22 / FORE;
  const cx = ex + (hx - ex) * k;
  const cy = ey + (hy - ey) * k;
  const handAng = Math.atan2(hy - ey, hx - ex);
  return (
    <g>
      <path d={d} stroke={C.ink} strokeWidth={46 + ink * 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={fill} strokeWidth={46} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${cx} ${cy} L${hx} ${hy}`} stroke={NOX.rib} strokeWidth={42} strokeLinecap="butt" />
      {lit && <path d={`M${sx + side * 22} ${sy - 6} L${ex + side * 22} ${ey}`} stroke={NOX.rim} strokeWidth={3} opacity={0.8} strokeLinecap="round" />}
      {/* sleeve zipper accent */}
      <path d={`M${(sx + ex) / 2 - side * 6} ${(sy + ey) / 2 - 10} L${(sx + ex) / 2 + side * 8} ${(sy + ey) / 2 + 14}`} stroke={NOX.orange} strokeWidth={4} strokeLinecap="round" />
      <g transform={`translate(${hx + Math.cos(handAng) * 10} ${hy + Math.sin(handAng) * 10})`}>
        {finger > 0.5 ? (
          <g>
            <rect x={-19} y={-66} width={12} height={52} rx={6} fill={NOX.skin} stroke={C.ink} strokeWidth={ink} />
            <rect x={-22} y={-22} width={44} height={40} rx={15} fill={NOX.skin} stroke={C.ink} strokeWidth={ink} />
            <path d="M-6 -14 L16 -14 M-6 -4 L16 -4 M-6 6 L16 6" stroke={C.ink} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
            <rect x={-24} y={0} width={30} height={13} rx={6.5} fill={NOX.skinShade} stroke={C.ink} strokeWidth={ink * 0.8} />
          </g>
        ) : (
          <g transform={`rotate(${(handAng * 180) / Math.PI - 90})`}>
            <ellipse cx={0} cy={6} rx={22} ry={24} fill={NOX.skin} stroke={C.ink} strokeWidth={ink} />
            <path d={`M${-side * 14} -6 Q${-side * 34} 0 ${-side * 26} 18`} fill={NOX.skin} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
          </g>
        )}
      </g>
    </g>
  );
};

export const NoxDrawn: React.FC<{
  x: number;
  y: number;
  h?: number;
  pose: NoxPose;
  mouth?: number; // 0 closed .. 1 open
  blink?: number; // 0 open .. 1 closed
  brow?: number; // 0 .. 1 raised
  breathe?: number; // -1..1
  sway?: number; // degrees
  lookX?: number; // -1..1 head turn
}> = ({ x, y, h = 600, pose, mouth = 0, blink = 0, brow = 0, breathe = 0, sway = 0, lookX = 0.15 }) => {
  const s = h / 600;
  const ink = INK_W / s;
  const by = -2.5 * breathe; // chest rise
  const eyeRy = 10 * (1 - 0.9 * blink);
  const mo = Math.max(0, Math.min(1, mouth));
  const hx = 6 * lookX;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${sway})`}>
      <ellipse cx={0} cy={2} rx={130} ry={16} fill={C.ink} opacity={0.35} />
      {/* legs */}
      <path d="M-84 -282 L-6 -282 L-14 -44 L-78 -44 Z" fill={NOX.pantsShade} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
      <path d="M6 -282 L84 -282 L78 -44 L14 -44 Z" fill={NOX.pants} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
      <path d="M44 -160 L52 -120" stroke={C.ink} strokeWidth={ink * 0.6} opacity={0.5} />
      <path d="M-44 -160 L-52 -120" stroke={C.ink} strokeWidth={ink * 0.6} opacity={0.5} />
      <path d="M72 -280 L66 -50" stroke={NOX.rim} strokeWidth={3} opacity={0.7} />
      {/* sneakers */}
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`translate(${sd * 48} 0) scale(${sd} 1)`}>
          <path d="M-34 -48 Q-36 -16 -30 -12 L46 -12 Q58 -16 52 -30 Q40 -36 18 -42 L10 -50 Z" fill={NOX.sole} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
          <path d="M-32 -12 L50 -12 L50 0 L-32 0 Q-38 -6 -32 -12 Z" fill="#D9D3C6" stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
          <path d="M-18 -26 Q8 -40 34 -26" stroke={NOX.orange} strokeWidth={7} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <g transform={`translate(0 ${by})`}>
        {/* arm behind torso is not needed in a front view: draw torso, then arms */}
        {/* jacket */}
        <path d="M-94 -458 Q-62 -486 -30 -490 L30 -490 Q62 -486 94 -458 L90 -300 Q88 -270 84 -262 L-84 -262 Q-88 -270 -90 -300 Z" fill={NOX.jacket} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
        <path d="M-94 -458 Q-62 -486 -30 -490 L-6 -490 L-6 -262 L-84 -262 Q-88 -270 -90 -300 Z" fill={NOX.jacketShade} />
        <path d="M-86 -286 L86 -286 L84 -262 L-84 -262 Z" fill={NOX.rib} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
        <path d="M90 -456 Q94 -380 88 -300" stroke={NOX.rim} strokeWidth={3.5} fill="none" opacity={0.85} />
        {/* centre zipper */}
        <path d="M4 -490 L4 -264" stroke={NOX.orangeShade} strokeWidth={8} />
        <path d="M4 -490 L4 -264" stroke={NOX.orange} strokeWidth={4} strokeDasharray="5 4" />
        <rect x={-3} y={-450} width={14} height={24} rx={4} fill={NOX.orange} stroke={C.ink} strokeWidth={ink * 0.8} />
        {/* chest pocket zippers */}
        <path d="M-74 -404 L-30 -392" stroke={NOX.orange} strokeWidth={5} strokeLinecap="round" />
        <path d="M30 -392 L74 -404" stroke={NOX.orange} strokeWidth={5} strokeLinecap="round" />
        <rect x={-36} y={-398} width={8} height={14} rx={3} fill={NOX.orange} stroke={C.ink} strokeWidth={ink * 0.6} />
        <rect x={28} y={-398} width={8} height={14} rx={3} fill={NOX.orange} stroke={C.ink} strokeWidth={ink * 0.6} />
        {/* arms */}
        <Arm side={-1} a={pose.armL} ink={ink} lit={false} finger={0} />
        <Arm side={1} a={pose.armR} ink={ink} lit finger={pose.fingerUp} />
        {/* collar + neck */}
        <rect x={-20} y={-520} width={40} height={34} fill={NOX.skinShade} stroke={C.ink} strokeWidth={ink} />
        <path d="M-40 -492 Q0 -478 40 -492 L36 -514 Q0 -500 -36 -514 Z" fill={NOX.jacket} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
        {/* head */}
        <g transform={`translate(${hx} 0) translate(0 -506) scale(1.24) translate(0 506)`}>
          <ellipse cx={-56} cy={-566} rx={12} ry={17} fill={NOX.skinShade} stroke={C.ink} strokeWidth={ink} />
          <ellipse cx={56} cy={-566} rx={12} ry={17} fill={NOX.skin} stroke={C.ink} strokeWidth={ink} />
          <ellipse cx={0} cy={-570} rx={56} ry={62} fill={NOX.skin} stroke={C.ink} strokeWidth={ink} />
          <path d="M-56 -570 Q-54 -520 -10 -510 Q-44 -530 -46 -572 Z" fill={NOX.skinShade} opacity={0.7} />
          <path d="M54 -600 Q60 -560 46 -530" stroke={NOX.rim} strokeWidth={3} fill="none" opacity={0.85} />
          {/* earbud in the left ear */}
          <ellipse cx={-60} cy={-566} rx={8} ry={9} fill="#F4F4F4" stroke={C.ink} strokeWidth={ink * 0.8} />
          <path d="M-62 -558 L-64 -536" stroke="#F4F4F4" strokeWidth={6} strokeLinecap="round" />
          <path d="M-62 -558 L-64 -536" stroke={C.ink} strokeWidth={1.5} strokeLinecap="round" opacity={0.6} />
          {/* hair under the cap */}
          <path d="M-56 -596 Q-60 -574 -50 -560 L-44 -584 Z M56 -596 Q60 -574 50 -560 L44 -584 Z" fill={NOX.hair} stroke={C.ink} strokeWidth={ink * 0.6} strokeLinejoin="round" />
          {/* eyes, brows */}
          {[-21, 23].map((ex, i) => (
            <g key={i}>
              <ellipse cx={ex + hx * 0.6} cy={-568} rx={7.5} ry={eyeRy} fill={C.ink} />
              {blink < 0.5 && <circle cx={ex + hx * 0.6 + 2.5} cy={-572} r={2.4} fill="#FFFFFF" />}
              <path d={`M${ex - 12} ${-588 - 7 * brow + (i ? 0 : 1)} Q${ex} ${-596 - 8 * brow} ${ex + 12} ${-589 - 6 * brow}`} stroke={C.ink} strokeWidth={4.5} fill="none" strokeLinecap="round" />
            </g>
          ))}
          {/* nose */}
          <path d={`M${2 + hx} -560 Q${-4 + hx} -548 ${4 + hx} -546`} stroke={C.ink} strokeWidth={3} fill="none" strokeLinecap="round" />
          {/* mouth */}
          {mo < 0.08 ? (
            <path d={`M${-14 + hx} -530 Q${2 + hx} -522 ${18 + hx} -531`} stroke={C.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
          ) : (
            <g>
              <path d={`M${-14 + hx} -532 Q${2 + hx} ${-528 + 20 * mo} ${18 + hx} -532 Q${2 + hx} -537 ${-14 + hx} -532 Z`} fill="#5A1E14" stroke={C.ink} strokeWidth={3.5} strokeLinejoin="round" />
              {mo > 0.35 && <path d={`M${-6 + hx} ${-532 + 14 * mo} Q${2 + hx} ${-536 + 12 * mo} ${10 + hx} ${-532 + 14 * mo}`} fill="#C9637A" />}
            </g>
          )}
          {/* cap */}
          <path d="M-60 -590 Q-62 -640 -18 -654 Q8 -660 34 -650 Q62 -636 60 -590 Q0 -604 -60 -590 Z" fill={NOX.cap} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
          <path d="M8 -657 Q46 -646 58 -600 Q50 -620 26 -636 Z" fill={NOX.capLit} />
          <path d="M0 -656 Q-6 -626 -4 -598 M0 -656 Q30 -632 36 -596" stroke={C.ink} strokeWidth={2} fill="none" opacity={0.6} />
          <circle cx={2} cy={-656} r={5} fill={NOX.cap} stroke={C.ink} strokeWidth={ink * 0.6} />
          {/* brim: a proper baseball-cap visor, turned toward the torch (underside visible) */}
          <path d="M-60 -594 Q6 -612 92 -600 Q112 -594 104 -580 Q60 -568 6 -574 Q-40 -578 -58 -584 Q-66 -588 -60 -594 Z" fill={NOX.brim} stroke={C.ink} strokeWidth={ink} strokeLinejoin="round" />
          <path d="M-52 -584 Q6 -580 100 -584 Q60 -572 6 -576 Q-34 -578 -52 -584 Z" fill="#2A2A30" />
          <path d="M70 -602 Q100 -600 106 -588" stroke={NOX.rim} strokeWidth={3} fill="none" opacity={0.85} strokeLinecap="round" />
          {/* emblem: abstract orange mark (no lettering) */}
          <circle cx={8} cy={-624} r={14} fill={NOX.orange} stroke={C.ink} strokeWidth={ink * 0.8} />
          <path d="M0 -618 L8 -632 L16 -618" stroke={C.ink} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </g>
  );
};
