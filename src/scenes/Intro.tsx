import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Nox } from '../components/Nox';
import { addCam, drift, HtmlLayer, Layer, Stage } from '../components/Stage';
import { Dunes, Pyramid, Torch } from '../components/World';
import { C } from '../lib/brand';
import { clamp, F } from '../lib/motion';
import { beat, cue } from '../lib/timeline';
import { Stars } from './common';

const GROUND = 905;
const TORCH_X = 1130;
const BOWL_Y = 470;
const FLAME = { x: TORCH_X, y: BOWL_Y - 30 - 36 }; // centre of the middle tongue
const NIGHT_SAND = '#2A2C52';

export const introTiming = () => {
  const b = beat('intro');
  const tK = cue('intro', 'как', 0.85);
  const diveStart = Math.min(tK, b.t1 - 0.7, b.t0 + 7.0);
  return { b, tK, diveStart, diveEnd: b.t1 };
};

/** Night. NOX beside a torch; on «Как?» the camera dives into the flame. */
export const Intro: React.FC<{ t: number }> = ({ t }) => {
  const { b, tK, diveStart, diveEnd } = introTiming();
  const lt = t - b.t0;
  const dp = clamp((t - diveStart) / (diveEnd - diveStart));
  const dive = Math.exp(Math.log(46) * Math.pow(dp, 2.2)); // accelerating dive, zoom 1 -> 46
  const cam = addCam({ x: 0, y: 0, zoom: dive, ox: FLAME.x, oy: FLAME.y }, dp > 0 ? { x: 0, y: 0, zoom: 1 } : drift(lt, 1));
  const fill = clamp((dp - 0.72) / 0.28); // land the match cut on solid F7B25E
  const noxPose = t >= tK - F(6) ? 'finger_up' : 'arms_open';
  const showNox = t < 8.0 && dp < 0.55;

  return (
    <Stage cam={cam} bg={C.night}>
      <Layer depth={0.2}>
        <Stars seed="intro" n={70} yMax={560} />
        <circle cx={420} cy={190} r={46} fill={C.casing} opacity={0.92} />
        <circle cx={438} cy={180} r={40} fill={C.night} opacity={0.0} />
        <Pyramid cx={300} gy={760} half={260} lit={C.nightLift} shade="#18244A" outline={false} courses={0} />
        <Pyramid cx={1650} gy={760} half={190} lit={C.nightLift} shade="#18244A" outline={false} courses={0} />
        <Dunes y={760} amp={16} color="#1B2650" seed="intro-far" />
      </Layer>
      <Layer depth={0.5}>
        <Dunes y={830} amp={24} color="#222A55" seed="intro-mid" />
      </Layer>
      <Layer depth={1}>
        <rect x={-600} y={GROUND - 20} width={3200} height={900} fill={NIGHT_SAND} />
        <ellipse cx={TORCH_X} cy={GROUND + 10} rx={520} ry={90} fill={C.duskLow} opacity={0.16} />
        <ellipse cx={TORCH_X} cy={GROUND + 10} rx={260} ry={46} fill={C.duskLow} opacity={0.14} />
        <Torch x={TORCH_X} y={BOWL_Y} gy={GROUND} t={t} />
      </Layer>
      {showNox && (
        <HtmlLayer depth={1}>
          <Nox pose={noxPose} x={790} y={GROUND} h={600} breathe={Math.sin(lt * Math.PI)} />
        </HtmlLayer>
      )}
      {fill > 0 && <AbsoluteFill style={{ background: C.duskLow, opacity: fill }} />}
    </Stage>
  );
};
