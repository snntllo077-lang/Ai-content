import React from 'react';
import { HudCounter } from '../components/Hud';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { DAY, Pyramid, pyrGeom, Shadow, Sky } from '../components/World';
import { C, INK_W } from '../lib/brand';
import { clamp, ease } from '../lib/motion';
import { hud } from '../lib/hud';
import { beat } from '../lib/timeline';

const AXIS = 770;
const PYR = { cx: 330, half: 220 };
const K = 1.2; // px per year
const SPAN = 3871; // c. 2560 BC -> AD 1311
const ORIGIN = 600; // screen x of the pyramid's year at scroll 0
const END_X = 1520; // where AD 1311 lands

// Generic later landmarks (no labels): years after the pyramid, height in px, drawing.
const MARKS: { yrs: number; h: number; kind: 'temple' | 'arena' | 'dome' | 'spire' }[] = [
  { yrs: 2120, h: 120, kind: 'temple' },
  { yrs: 2640, h: 140, kind: 'arena' },
  { yrs: 3097, h: 210, kind: 'dome' },
  { yrs: SPAN, h: 0, kind: 'spire' },
];

const Mark: React.FC<{ x: number; h: number; kind: string; pyrH: number }> = ({ x, h, kind, pyrH }) => {
  const st = { stroke: C.ink, strokeWidth: INK_W, strokeLinejoin: 'round' as const };
  switch (kind) {
    case 'temple':
      return (
        <g transform={`translate(${x} ${AXIS})`}>
          <path d={`M-90 ${-h + 26} L0 ${-h} L90 ${-h + 26} Z`} fill={C.casing} {...st} />
          {[-70, -35, 0, 35, 70].map((cx) => <rect key={cx} x={cx - 9} y={-h + 26} width={18} height={h - 40} fill={C.casing} {...st} />)}
          <rect x={-100} y={-14} width={200} height={14} fill={C.casingShade} {...st} />
        </g>
      );
    case 'arena':
      return (
        <g transform={`translate(${x} ${AXIS})`}>
          <path d={`M-110 0 L-110 ${-h} Q0 ${-h - 30} 110 ${-h} L110 0 Z`} fill={C.limestone} {...st} />
          {[-80, -40, 0, 40, 80].map((cx) => (
            <path key={cx} d={`M${cx - 12} 0 L${cx - 12} -40 Q${cx} -56 ${cx + 12} -40 L${cx + 12} 0 Z M${cx - 12} -70 L${cx - 12} -100 Q${cx} -114 ${cx + 12} -100 L${cx + 12} -70 Z`} fill={C.ink} />
          ))}
        </g>
      );
    case 'dome':
      return (
        <g transform={`translate(${x} ${AXIS})`}>
          <rect x={-120} y={-110} width={240} height={110} fill={C.limestone} {...st} />
          <path d={`M-90 -110 Q-90 ${-h} 0 ${-h} Q90 ${-h} 90 -110 Z`} fill={C.casingShade} {...st} />
        </g>
      );
    default: {
      const top = pyrH * 1.096; // Lincoln's spire ≈ 160 m vs 146 m
      return (
        <g transform={`translate(${x} ${AXIS})`}>
          <rect x={-130} y={-120} width={260} height={120} fill={C.limestone} {...st} />
          <rect x={-40} y={-200} width={80} height={80} fill={C.limestone} {...st} />
          <path d={`M-40 -200 L0 ${-top} L40 -200 Z`} fill={C.limestoneShade} {...st} />
          {[-100, -60, 60, 100].map((cx) => <path key={cx} d={`M${cx - 10} -40 L${cx - 10} -80 Q${cx} -96 ${cx + 10} -80 L${cx + 10} -40 Z`} fill={C.ink} />)}
        </g>
      );
    }
  }
};

/** Centuries scroll on a timeline; «3 800+ ЛЕТ». The record stands until a spire tops the line. */
export const Record: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('record');
  const lt = t - b.t0;
  const item = hud('record');
  const p = ease.inOutQuart(clamp((t - item.tickFrom!) / item.tickDur!));
  const scrollEnd = ORIGIN + SPAN * K - END_X;
  const scroll = scrollEnd * p;
  const g = pyrGeom(PYR.cx, AXIS, PYR.half);
  const pyrH = AXIS - g.A[1];
  const ticks: React.ReactNode[] = [];
  for (let c = 0; c <= 39; c++) {
    const x = ORIGIN + c * 100 * K - scroll;
    if (x < 560 || x > 1990) continue;
    ticks.push(<line key={c} x1={x} x2={x} y1={AXIS} y2={AXIS + (c % 10 === 0 ? 34 : 16)} stroke={C.ink} strokeWidth={c % 10 === 0 ? 5 : 3} />);
  }
  const cam = addCam({ x: 0, y: 0, zoom: 1 + 0.025 * ease.inOutSine(clamp(lt / (b.t1 - b.t0))) }, drift(lt, 14));
  return (
    <Stage cam={cam} bg={C.haze}>
      <Layer depth={0.2}>
        <Sky bands={DAY} />
      </Layer>
      <Layer depth={0.5}>
        <rect x={-600} y={AXIS} width={3200} height={600} fill={C.sand} />
        <defs>
          <clipPath id="trackClip">
            <rect x={560} y={0} width={1600} height={1080} />
          </clipPath>
        </defs>
        <g clipPath="url(#trackClip)">
          {MARKS.map((m, i) => {
            const x = ORIGIN + m.yrs * K - scroll;
            if (x < 380 || x > 2200) return null;
            return (
              <g key={i}>
                <Shadow x={x} y={AXIS + 4} rx={120} ry={10} o={0.2} />
                <Mark x={x} h={m.h} kind={m.kind} pyrH={pyrH} />
              </g>
            );
          })}
          {ticks}
        </g>
        <line x1={560} x2={2000} y1={AXIS} y2={AXIS} stroke={C.ink} strokeWidth={6} />
        {/* the record line at the apex */}
        <line x1={g.A[0]} x2={1990} y1={g.A[1]} y2={g.A[1]} stroke={C.ink} strokeWidth={3} strokeDasharray="14 12" opacity={0.7} />
        <Shadow x={PYR.cx + 40} y={AXIS + 4} rx={260} ry={14} o={0.18} />
        <Pyramid cx={PYR.cx} gy={AXIS} half={PYR.half} lit={C.casing} shade={C.casingShade} courses={14} courseOpacity={0.12} />
      </Layer>
      <HudCounter t={t} item={item} render={(q) => {
        const n = Math.round(3800 * q).toString().padStart(4, ' ');
        return `${n.slice(0, 1)} ${n.slice(1)}+ ЛЕТ`;
      }} />
    </Stage>
  );
};
