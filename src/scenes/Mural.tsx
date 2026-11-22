import React from 'react';
import { Egyptian, pullPose } from '../components/Egyptian';
import { HudLabel } from '../components/Hud';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { C, INK_W, W } from '../lib/brand';
import { clamp, ease, F, lerp, noise1, prog, rnd, springAt } from '../lib/motion';
import { halfTime, hud } from '../lib/hud';
import { beat, cue } from '../lib/timeline';

const WALL = '#F1E2BE';
const GROUND = 700; // painted register line, sand band below
const SLEDGE_X = 1080; // front of the sledge
const JUG = { x: 1060, y: 560 };
const POUR = { x: 1020, y: GROUND + 14 };
const ROWS = [
  { gy: GROUND, s: 0.6, n: 7 },
  { gy: 560, s: 0.52, n: 7 },
  { gy: 430, s: 0.46, n: 7 },
];

const Statue: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${GROUND - 34})`} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round">
    {/* sledge */}
    <path d="M-30 34 L300 34 L300 14 L-10 14 Q-40 14 -44 34 Z" fill={C.wood} />
    <rect x={0} y={0} width={290} height={14} fill={C.woodShade} />
    {/* seated colossus */}
    <rect x={20} y={-70} width={250} height={70} fill={C.casingShade} />
    <path d="M70 -70 L70 -190 L150 -190 L150 -70 Z" fill={C.casing} />
    <path d="M150 -150 L240 -150 L240 -70 L210 -70 L210 -120 L150 -120 Z" fill={C.casing} />
    <path d="M60 -190 L160 -190 L170 -310 L60 -310 Z" fill={C.casing} />
    <circle cx={120} cy={-345} r={40} fill={C.casing} />
    <path d="M78 -350 Q80 -392 120 -392 Q160 -392 164 -350 L164 -300 L140 -300 L140 -330 Q120 -330 100 -330 L100 -296 L78 -296 Z" fill={C.ink} />
    <path d="M158 -350 L170 -340 L158 -334" fill={C.casing} />
    <path d="M150 -250 L215 -250 L215 -236 L150 -236 Z" fill={C.casing} />
  </g>
);

/** A tomb painting comes alive; water darkens the sand radially from the jug; a force needle drops to «×½». */
export const Mural: React.FC<{ t: number }> = ({ t }) => {
  const bm = beat('mural');
  const bw = beat('water');
  const bp = beat('physics');
  const lt = t - bm.t0;
  const alive = clamp((t - (bm.t0 + 1.1)) / 0.6); // the painting starts to move
  const phase = Math.max(0, t - (bm.t0 + 1.1)) * 3.2;
  const tHalf = halfTime();
  const pullEase = 1 + springAt(t, tHalf) * 0.8; // lighter pull after the water
  const sledgeShift = -Math.max(0, t - (bm.t0 + 1.1)) * 9 * pullEase;

  // water
  const tPour = bw.t0 + 0.6;
  const pour = clamp((t - tPour) / 0.25) * (1 - clamp((t - (bp.t1 - 0.6)) / 0.3));
  const wet = ease.outQuint(clamp((t - (tPour + 0.2)) / 2.4));
  const heap = 1 - ease.inOutQuart(clamp((t - (tPour + 0.6)) / 1.6));

  // camera: wide on the wall, push to the jug for «water», pull back for the gauge
  const push = prog(t, bw.t0 - 0.1, 0.9, ease.inOutQuart) * (1 - prog(t, bp.t0 - 0.2, 0.9, ease.inOutQuart));
  const cam = addCam({ x: lerp(0, POUR.x - 960, push), y: lerp(0, POUR.y - 80 - 540, push), zoom: lerp(1, 2.1, push) }, drift(lt, 11));

  // fewer haulers after «вдвое меньше людей»
  const tFewer = cue('physics', ['меньше', 'людей'], 0.6);
  const gaugeIn = ease.outExpo(clamp((t - (bp.t0 + 0.1)) / F(18)));
  const needle = lerp(1, 0.5, springAt(t, tHalf));
  const ang = Math.PI - needle * Math.PI * 0.92 - 0.04; // 0 -> left, 1 -> right

  const wetEdge = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const r = 1 + 0.12 * noise1(i / 4, 'wet');
    return `${POUR.x + Math.cos(a) * 300 * wet * r},${POUR.y + Math.sin(a) * 48 * wet * r}`;
  }).join(' ');

  return (
    <Stage cam={cam} bg={WALL}>
      <Layer depth={1}>
        <rect x={-800} y={-400} width={3600} height={1900} fill={WALL} />
        {Array.from({ length: 160 }, (_, i) => (
          <circle key={i} cx={rnd(`mw${i}`) * 2000 - 40} cy={rnd(`mh${i}`) * 1100} r={1 + rnd(`mr${i}`) * 2.4} fill={C.limestoneShade} opacity={0.7} />
        ))}
        {/* frieze bands */}
        {Array.from({ length: 26 }, (_, i) => (
          <rect key={i} x={-80 + i * 82} y={40} width={70} height={46} fill={[C.nile, C.duskMid, C.sand, '#5E8C4A'][i % 4]} stroke={C.ink} strokeWidth={3} />
        ))}
        <rect x={-200} y={96} width={2400} height={10} fill={C.ink} />
        {/* register lines */}
        {ROWS.slice(1).map((r) => (
          <rect key={r.gy} x={60} y={r.gy} width={900} height={6} fill={C.ink} />
        ))}
        {/* sand band */}
        <rect x={-200} y={GROUND} width={2400} height={90} fill={C.sand} />
        <polygon points={wetEdge} fill={C.sandWet} opacity={0.9} />
        <rect x={-200} y={GROUND - 3} width={2400} height={6} fill={C.ink} />
        {/* dry sand heaping in front of the runners */}
        {heap > 0.02 && <path d={`M${SLEDGE_X - 70 + sledgeShift} ${GROUND} Q${SLEDGE_X - 40 + sledgeShift} ${GROUND - 26 * heap} ${SLEDGE_X - 4 + sledgeShift} ${GROUND}`} fill={C.sandShade} stroke={C.ink} strokeWidth={3} />}

        {/* ropes */}
        {ROWS.map((r, ri) => (
          <path key={ri} d={`M${SLEDGE_X + sledgeShift} ${GROUND - 4} L${140} ${r.gy - 120 * r.s}`} stroke={C.ink} strokeWidth={4} fill="none" />
        ))}
        {/* haulers (painted variant) */}
        {ROWS.map((r, ri) =>
          Array.from({ length: r.n }, (_, i) => {
            const x = 180 + i * 118;
            const drop = (ri === 2 || (ri === 1 && i % 2 === 0)) && t > tFewer;
            const out = drop ? 1 - ease.in(clamp((t - (tFewer + i * F(3))) / F(10))) : 1;
            if (out <= 0) return null;
            const pose = pullPose(phase + i * 0.5 + ri);
            const still = { ...pose, lean: 14, aF: [70, 34] as [number, number], aB: [58, 44] as [number, number] };
            return (
              <g key={`${ri}-${i}`} opacity={out}>
                <Egyptian x={x} y={r.gy} s={r.s} dir={-1} kind="worker" sash={[C.nile, C.duskMid, '#5E8C4A'][ri]} pose={alive > 0 ? pose : still} shadow={false} paint />
              </g>
            );
          }),
        )}
        <g transform={`translate(${sledgeShift} 0)`}>
          <Statue x={SLEDGE_X + 20} />
          {/* the water pourer stands on the sledge front */}
          <Egyptian x={SLEDGE_X + 50} y={GROUND - 20} s={0.62} dir={-1} kind="worker" sash={C.nile} pose={{ aF: [96, -20], aB: [20, 30], lF: [6, 0], lB: [-6, 0], lean: 8 }} shadow={false} paint />
          <g transform={`translate(${JUG.x - 10} ${JUG.y + 10}) rotate(${-30 - 40 * pour})`}>
            <path d="M-14 0 Q-22 -26 -10 -40 L10 -40 Q22 -26 14 0 Z" fill="#B9774A" stroke={C.ink} strokeWidth={3} />
          </g>
          {pour > 0 && (
            <path d={`M${JUG.x - 34} ${JUG.y - 6} Q${JUG.x - 50} ${JUG.y + 60} ${POUR.x - sledgeShift} ${POUR.y - 6}`} stroke={C.nile} strokeWidth={8 * pour} fill="none" strokeLinecap="round" />
          )}
        </g>
      </Layer>
      {/* force gauge (screen space) */}
      {gaugeIn > 0 && (
        <svg width={W} height={1080} style={{ position: 'absolute', inset: 0, opacity: gaugeIn }}>
          <g transform={`translate(1640 270)`}>
            <path d="M-130 0 A130 130 0 0 1 130 0 Z" fill={C.ink} />
            <path d="M-112 0 A112 112 0 0 1 112 0" fill="none" stroke={C.casing} strokeWidth={4} />
            {Array.from({ length: 11 }, (_, i) => {
              const a = Math.PI - (i / 10) * Math.PI;
              return <line key={i} x1={Math.cos(a) * 112} y1={-Math.sin(a) * 112} x2={Math.cos(a) * (i % 5 === 0 ? 86 : 98)} y2={-Math.sin(a) * (i % 5 === 0 ? 86 : 98)} stroke={C.casing} strokeWidth={i % 5 === 0 ? 5 : 3} />;
            })}
            <line x1={0} y1={0} x2={Math.cos(ang) * 100} y2={-Math.sin(ang) * 100} stroke={C.casing} strokeWidth={8} strokeLinecap="round" />
            <circle r={12} fill={C.casing} stroke={C.ink} strokeWidth={3} />
          </g>
        </svg>
      )}
      <HudLabel t={t} item={hud('physics')} />
    </Stage>
  );
};
