import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { basketPose, Egyptian, pointPose, pullPose, walkPose } from '../components/Egyptian';
import { Ground, Pyramid, Sky, DUSK, Sun, Torch } from '../components/World';
import { C, H, W } from '../lib/brand';
import { ensureFonts } from '../components/Fonts';
import { Counter, ChapterCard } from '../components/Hud';

ensureFonts();

/** Look-development sheet for the cast and set (not part of the film). */
export const Lab: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 60;
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <svg width={W} height={H}>
        <Sky bands={DUSK} />
        <Sun x={1500} y={430} r={80} />
        <Pyramid cx={1450} gy={760} half={330} built={0.62} />
        <Ground y={760} color={C.sand} shade={C.sandShade} />
        <Torch x={1760} y={560} gy={860} t={t} />
        <Egyptian x={160} y={860} kind="king" pose={pointPose(1)} />
        <Egyptian x={360} y={860} kind="worker" sash={C.nile} pose={walkPose(t * 6)} />
        <Egyptian x={560} y={860} kind="worker" sash={C.duskMid} pose={pullPose(t * 4)} />
        <Egyptian x={760} y={860} kind="baker" sash={C.accent} pose={basketPose} />
        <Egyptian x={960} y={860} kind="scribe" sash={C.linen} />
        <Egyptian x={1160} y={860} kind="boatman" sash={C.royalBlue} />
        <Egyptian x={1360} y={860} kind="mason" sash="#5E8C4A" pose={{ aF: [120, 40], aB: [10, 10], lF: [10, 0], lB: [-8, 0] }} />
      </svg>
      <ChapterCard t={t + 1} t0={0} lines={['ГЛАВА 1', 'Задумка фараона']} />
      <Counter t={t + 2} tIn={0} tOut={99} x={1200} y={120} render={(p) => `${Math.round(146 * p)} М`} tickFrom={0} tickDur={1} />
    </AbsoluteFill>
  );
};
