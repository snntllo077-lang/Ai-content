import React from 'react';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { DAY, Dunes, Ground, pyrGeom, Sky, Sun } from '../components/World';
import { C, INK_W } from '../lib/brand';
import { clamp, F, prog, ease, lerp, rnd } from '../lib/motion';
import { beat, cue } from '../lib/timeline';
import { ptsStr } from './common';

const GY = 900;
const P = { cx: 960, half: 600 };
const COURSES = 16;
const WAVE = 2.2;

type Tile = { q: [number, number][]; c: [number, number]; face: 0 | 1; seed: number };

const buildTiles = (): Tile[] => {
  const g = pyrGeom(P.cx, GY, P.half);
  const at = (Pt: number[], k: number): [number, number] => [Pt[0] + (g.A[0] - Pt[0]) * k, Pt[1] + (g.A[1] - Pt[1]) * k];
  const tiles: Tile[] = [];
  for (let i = 0; i < COURSES; i++) {
    const k0 = i / COURSES;
    const k1 = (i + 1) / COURSES;
    const faces: [number[], number[], 0 | 1][] = [
      [g.L, g.F, 0],
      [g.F, g.R, 1],
    ];
    for (const [A0, B0, face] of faces) {
      const a0 = at(A0, k0);
      const b0 = at(B0, k0);
      const a1 = at(A0, k1);
      const b1 = at(B0, k1);
      const n = Math.max(1, Math.round(Math.abs(b0[0] - a0[0]) / 74));
      for (let j = 0; j < n; j++) {
        const u0 = j / n;
        const u1 = (j + 1) / n;
        const l = (p: [number, number], q: [number, number], u: number): [number, number] => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
        const quad: [number, number][] = [l(a0, b0, u0), l(a0, b0, u1), l(a1, b1, u1), l(a1, b1, u0)];
        const c: [number, number] = [(quad[0][0] + quad[2][0]) / 2, (quad[0][1] + quad[2][1]) / 2];
        tiles.push({ q: quad, c, face, seed: i * 100 + j + face * 5000 });
      }
    }
  }
  return tiles;
};
const TILES = buildTiles();

/** Casing tiles flip from weathered limestone to white in a diagonal wave; one light sweep. */
export const White: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('white');
  const lt = t - b.t0;
  const g = pyrGeom(P.cx, GY, P.half);
  const tWave = Math.max(b.t0 + 1.0, cue('white', 'облицевал', 0.45) - 0.2);
  const tSweep = Math.max(tWave + WAVE + 0.2, cue('white', 'сияла', 0.85) - 0.1);
  const sweep = lerp(0.12, 0.95, prog(t, tSweep, 1.5, ease.inOutSine)) * (t < tSweep || t > tSweep + 1.5 ? 0 : 1); // one slow pass across the faces
  const pyrPoly = ptsStr([g.L as [number, number], g.F as [number, number], g.R as [number, number], g.A as [number, number]]);

  const cam = addCam({ x: 0, y: 0, zoom: 1 + 0.03 * prog(t, b.t0, b.t1 - b.t0, ease.inOutSine), ox: 960, oy: 560 }, drift(lt, 13));
  return (
    <Stage cam={cam} bg={C.haze}>
      <Layer depth={0.2}>
        <Sky bands={DAY} />
        <Sun x={1640} y={190} r={64} />
        <Dunes y={880} amp={12} color={C.limestoneShade} seed="white-far" />
      </Layer>
      <Layer depth={0.5}>
        <Ground y={GY} color={C.sand} shade={C.sandShade} />
        <defs>
          <clipPath id="pyrClip">
            <polygon points={pyrPoly} />
          </clipPath>
        </defs>
        <polygon points={pyrPoly} fill={C.limestoneShade} />
        {TILES.map((tile) => {
          const d = ((tile.c[0] - 360) / 1200) * 0.55 + ((GY - tile.c[1]) / 760) * 0.45;
          const tf = tWave + clamp(d) * WAVE;
          const p = clamp((t - tf) / F(12));
          const sy = Math.abs(Math.cos(Math.PI * p));
          const white = p >= 0.5;
          const weathered = rnd(tile.seed) > 0.5;
          const fill = white ? (tile.face ? '#DCD2BE' : '#F3EBDA') : tile.face ? (weathered ? C.limestoneShade : '#CDB68A') : weathered ? C.limestone : '#E9D3A6';
          return (
            <polygon
              key={tile.seed}
              points={ptsStr(tile.q)}
              transform={`translate(0 ${tile.c[1]}) scale(1 ${Math.max(0.02, sy)}) translate(0 ${-tile.c[1]})`}
              fill={fill}
              stroke={C.ink}
              strokeWidth={1.4}
              strokeOpacity={white ? 0.12 : 0.3}
            />
          );
        })}
        {sweep > 0 && sweep < 1 && (
          <g clipPath="url(#pyrClip)">
            <polygon points={`${-400 + 2600 * sweep},0 ${-180 + 2600 * sweep},0 ${-500 + 2600 * sweep},1000 ${-720 + 2600 * sweep},1000`} fill="#FFFFFF" opacity={0.6} />
            <polygon points={`${-330 + 2600 * sweep},0 ${-250 + 2600 * sweep},0 ${-570 + 2600 * sweep},1000 ${-650 + 2600 * sweep},1000`} fill="#FFFFFF" opacity={0.9} />
          </g>
        )}
        <polygon points={pyrPoly} fill="none" stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
        <line x1={g.F[0]} y1={g.F[1]} x2={g.A[0]} y2={g.A[1]} stroke={C.ink} strokeWidth={INK_W * 0.75} />
      </Layer>
    </Stage>
  );
};
