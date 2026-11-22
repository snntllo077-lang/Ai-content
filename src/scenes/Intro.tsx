import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Nox } from '../components/Nox';
import { blendPose, NoxDrawn, POSE_FINGER, POSE_OPEN } from '../components/NoxDrawn';
import { addCam, drift, HtmlLayer, Layer, Stage } from '../components/Stage';
import { Dunes, Pyramid, Torch } from '../components/World';
import { C } from '../lib/brand';
import { clamp, F, springAt } from '../lib/motion';
import { beat, cue, META } from '../lib/timeline';
import { Stars } from './common';

const GROUND = 905;
const TORCH_X = 1130;
const BOWL_Y = 470;
const FLAME = { x: TORCH_X, y: BOWL_Y - 30 - 36 }; // centre of the middle tongue
const NIGHT_SAND = '#2A2C52';

export const introTiming = () => {
  const b = beat('intro');
  const tK = cue('intro', 'как', 0.85);
  // NOX asks «Как?» and raises a finger first; the camera dives 0.22 s later (one hero move at a time)
  const diveStart = Math.min(tK + 0.22, b.t1 - 0.7, b.t0 + 7.0);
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
  const tSwap = tK - F(8); // pose change lands on «Как?»
  const noxPose = t >= tSwap ? 'finger_up' : 'arms_open';
  // hide the swap inside a quick squash-pop (spring, damping 0.6)
  const swapPop = t >= tSwap ? (1 - springAt(t, tSwap)) * 1.4 : t > tSwap - F(4) ? -0.5 * ((t - (tSwap - F(4))) / F(4)) : 0;
  const showNox = t < 8.0; // the dive carries NOX out of frame; never on screen after 8 s
  const useCutouts = META.noxPoses.length > 0; // exact poses from ref/nox_sheet.png win

  // drawn NOX: talks on the narration syllables, blinks, raises a finger on «Как?»
  const word = b.words.find((w) => t >= w.t0 && t < w.t1);
  const syl = word ? Math.max(1, (word.w.match(/[аеёиоуыэюя]/gi) || []).length) : 1;
  const mouth = word ? Math.abs(Math.sin(Math.PI * ((t - word.t0) / (word.t1 - word.t0)) * syl)) * 0.85 : 0;
  const blinks = [1.4, 4.2, 6.1];
  const blink = blinks.some((tb) => lt >= tb && lt < tb + F(5)) ? 1 : 0;
  const pp = springAt(t, tK - F(8));
  const talk = Math.sin(lt * 2.6) * 6 * (1 - Math.min(1, pp));
  const pose = blendPose({ ...POSE_OPEN, armL: [POSE_OPEN.armL[0], POSE_OPEN.armL[1] + talk], armR: [POSE_OPEN.armR[0], POSE_OPEN.armR[1] - talk] }, POSE_FINGER, pp);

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
        {showNox && useCutouts && <ellipse cx={790} cy={GROUND + 4} rx={150} ry={16} fill={C.ink} opacity={0.4} />}
        {showNox && !useCutouts && (
          <NoxDrawn x={790} y={GROUND} h={600} pose={pose} mouth={mouth} blink={blink} brow={springAt(t, tK - F(4))} breathe={Math.sin((lt * 2 * Math.PI) / 3)} sway={1.1 * Math.sin(lt * 0.8)} lookX={0.25} />
        )}
      </Layer>
      {showNox && useCutouts && (
        <HtmlLayer depth={1}>
          <Nox pose={noxPose} x={790} y={GROUND} h={600} breathe={Math.sin((lt * 2 * Math.PI) / 3)} pop={swapPop} />
        </HtmlLayer>
      )}
      {fill > 0 && <AbsoluteFill style={{ background: C.duskLow, opacity: fill }} />}
    </Stage>
  );
};
