import React from 'react';
import { Img, staticFile } from 'remotion';
import { C } from '../lib/brand';
import { META } from '../lib/timeline';

/**
 * NOX host: ONLY the cut-out poses from ref/nox_sheet.png (public/nox/poses/<pose>.png,
 * made by scripts/cut_nox.py). Never redrawn. The intro uses these cut-outs when they
 * exist; otherwise it draws the vector stand-in from NoxDrawn.tsx (BRAND description).
 *
 * (x, y) = feet on the ground, h = on-screen height.
 */
export const Nox: React.FC<{ pose: string; x: number; y: number; h: number; flip?: boolean; breathe?: number }> = ({ pose, x, y, h, flip = false, breathe = 0 }) => {
  const have = META.noxPoses;
  const file = have.includes(pose) ? pose : have[0];
  const sy = 1 + 0.012 * breathe;
  if (file) {
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          height: h,
          transform: `translate(-50%, -100%) scale(${flip ? -1 : 1}, ${sy})`,
          transformOrigin: '50% 100%',
        }}
      >
        <Img src={staticFile(`nox/poses/${file}.png`)} style={{ height: h, width: 'auto', display: 'block' }} />
      </div>
    );
  }
  const w = h * 0.42;
  return (
    <svg style={{ position: 'absolute', left: x - w / 2, top: y - h, overflow: 'visible' }} width={w} height={h}>
      <ellipse cx={w / 2} cy={h} rx={w * 0.55} ry={12} fill={C.ink} opacity={0.35} />
      <rect x={4} y={4} width={w - 8} height={h - 8} rx={w * 0.3} fill="none" stroke={C.accent} strokeWidth={4} strokeDasharray="18 14" opacity={0.85} />
    </svg>
  );
};
