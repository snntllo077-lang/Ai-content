import React, {useMemo} from 'react';
import {GlowPoint, makeGlowGeometry, makeGlowMaterial, rng} from './glow';
import {FPS, SHUTTER} from './path';

const BOX: [number, number, number] = [70, 36, 70];
/** Wind from the left and slightly behind; flakes fall ~1.4 m/s. */
const DRIFT: [number, number, number] = [2.2, -1.4, 0.9];

/** Heavy but gentle snowfall, wrapped around the camera so it never runs out. */
export const Snow: React.FC = () => {
  const {geo, mat} = useMemo(() => {
    const rand = rng(2024);
    const pts: GlowPoint[] = [];
    for (let i = 0; i < 16000; i++) {
      const big = rand() < 0.06;
      pts.push({
        p: [rand() * BOX[0], rand() * BOX[1], rand() * BOX[2]],
        c: [0.96, 0.97, 1.0],
        size: big ? 0.05 + rand() * 0.03 : 0.022 + rand() * 0.02,
        phase: rand(),
      });
    }
    return {geo: makeGlowGeometry(pts), mat: makeGlowMaterial({
        snow: {box: BOX, drift: DRIFT},
        vel: [DRIFT[0] * SHUTTER / FPS, DRIFT[1] * SHUTTER / FPS, DRIFT[2] * SHUTTER / FPS],
        maxSize: 46,
        streak: 0.3,
        intensity: 0.9,
      })};
  }, []);
  return <points geometry={geo} material={mat} frustumCulled={false} />;
};
