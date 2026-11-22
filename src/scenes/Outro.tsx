import React from 'react';
import { AbsoluteFill } from 'remotion';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { Dunes, Pyramid } from '../components/World';
import { C } from '../lib/brand';
import { clamp, ease, F, prog } from '../lib/motion';
import { beat, NARRATION_END } from '../lib/timeline';
import { Stars } from './common';

const FRAME_W = 720;
const FRAME_H = 405;
const FRAMES_Y = 230;
const GAP = 90;

/** Night pyramid; end screen: two empty 720x405 frames and a subscribe circle (no text). */
export const Outro: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('outro');
  const lt = t - b.t0;
  const tEnd = Math.max(b.t0 + 2, NARRATION_END - 0.6);
  const dim = prog(t, tEnd, 0.6, ease.inOutQuart);
  const cam = addCam({ x: 0, y: 0, zoom: 1.02 + 0.03 * clamp(lt / 30) }, drift(lt, 16));
  const enter = (i: number) => ease.outExpo(clamp((t - (tEnd + 0.2 + i * F(6))) / F(18)));
  const x0 = (1920 - (2 * FRAME_W + GAP)) / 2;
  return (
    <Stage cam={cam} bg={C.night}>
      <Layer depth={0.2}>
        <Stars seed="outro" n={80} yMax={620} />
        <circle cx={1560} cy={170} r={42} fill={C.casing} />
        <Dunes y={760} amp={14} color="#1B2650" seed="outro-far" />
      </Layer>
      <Layer depth={0.5}>
        <rect x={-600} y={780} width={3200} height={700} fill="#222A55" />
        <Pyramid cx={560} gy={800} half={330} lit={C.duskTop} shade={C.nightLift} courses={22} courseOpacity={0.18} />
        <Pyramid cx={1180} gy={800} half={260} lit={C.duskTop} shade={C.nightLift} courses={18} courseOpacity={0.18} />
        <Pyramid cx={1600} gy={800} half={130} lit={C.duskTop} shade={C.nightLift} courses={10} courseOpacity={0.18} />
      </Layer>
      <AbsoluteFill style={{ background: C.ink, opacity: 0.45 * dim }} />
      {[0, 1].map((i) => {
        const e = enter(i);
        if (e <= 0) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x0 + i * (FRAME_W + GAP),
              top: FRAMES_Y,
              width: FRAME_W,
              height: FRAME_H,
              boxSizing: 'border-box',
              border: `4px solid ${C.casing}`,
              borderRadius: 14,
              background: 'rgba(20,32,66,0.55)',
              clipPath: `inset(0 ${(1 - e) * 100}% 0 0 round 14px)`,
              boxShadow: '0 8px 0 rgba(26,20,16,0.35)',
            }}
          />
        );
      })}
      {enter(2) > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 960 - 86,
            top: 700,
            width: 172,
            height: 172,
            borderRadius: '50%',
            boxSizing: 'border-box',
            border: `6px solid ${C.casing}`,
            background: 'rgba(20,32,66,0.6)',
            transform: `scale(${0.8 + 0.2 * enter(2)})`,
            opacity: enter(2),
          }}
        />
      )}
    </Stage>
  );
};
