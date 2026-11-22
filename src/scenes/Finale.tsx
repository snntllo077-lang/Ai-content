import React from 'react';
import { basketPose, Egyptian, Kind, Pose, POSE_STAND, walkPose } from '../components/Egyptian';
import { Plate } from '../components/Hud';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { DUSK, Dunes, Ground, Pyramid, Sky, Sun } from '../components/World';
import { C, FONT, TEXT } from '../lib/brand';
import { clamp, ease, F, prog } from '../lib/motion';
import { FINALE_X, hud, WALK_DUR } from '../lib/hud';
import { beat } from '../lib/timeline';

const GY = 840;
const S = 1.22;
const WALK = 1500;
const CAST: { kind: Kind; sash: string; rest: Pose }[] = [
  { kind: 'scribe', sash: C.linen, rest: POSE_STAND },
  { kind: 'baker', sash: C.accent, rest: basketPose },
  { kind: 'boatman', sash: C.royalBlue, rest: POSE_STAND },
  { kind: 'mason', sash: '#5E8C4A', rest: { aF: [30, 70], aB: [-4, 8], lF: [4, 0], lB: [-4, 0] } },
  { kind: 'worker', sash: C.nile, rest: POSE_STAND },
];

/** Workers line up; each gets a typed name tag. */
export const Finale: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('finale');
  const lt = t - b.t0;
  const cam = addCam({ x: 0, y: 0, zoom: 1 + 0.035 * prog(t, b.t0, b.t1 - b.t0, ease.inOutSine), ox: 960, oy: 640 }, drift(lt, 15));

  const people = CAST.map((c, i) => {
    const tStart = b.t0 + 0.2 + i * 0.12;
    const k = clamp((t - tStart) / WALK_DUR);
    const e = ease.outQuint(k);
    const dist = WALK * e;
    const x = FINALE_X[i] - WALK + dist;
    const walking = k < 1;
    const blend = clamp((1 - k) * 6); // settle into the rest pose
    const wp = walkPose((dist / 92) * Math.PI, blend);
    const pose: Pose = walking && blend > 0.05 ? (c.kind === 'baker' ? { ...wp, aF: basketPose.aF } : wp) : c.rest;
    return <Egyptian key={i} x={x} y={GY} s={S} kind={c.kind} sash={c.sash} pose={pose} />;
  });

  const tags = TEXT.nameTags.map((txt, i) => {
    const item = hud(`tag-${i}`);
    const typed = Math.floor(clamp((t - (item.tIn + F(10))) / (F(2) * txt.length)) * txt.length);
    return (
      <Plate key={i} t={t} tIn={item.tIn} tOut={item.tOut} x={item.x} y={item.y} anchor="center" pad={item.pad} bg={C.casing} border={C.ink} radius={10}>
        <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: item.size, color: C.ink, letterSpacing: '0.04em' }}>
          {[...txt].map((ch, k) => (
            <span key={k} style={{ opacity: k < typed ? 1 : 0 }}>
              {ch}
            </span>
          ))}
        </span>
      </Plate>
    );
  });

  return (
    <Stage cam={cam} bg={C.duskTop}>
      <Layer depth={0.2}>
        <Sky bands={DUSK} />
        <Sun x={1500} y={600} r={70} />
        <Pyramid cx={1380} gy={700} half={300} lit={C.casing} shade={C.casingShade} courses={0} ink={3} />
        <Dunes y={700} amp={14} color={C.sandShade} seed="finale-far" />
      </Layer>
      <Layer depth={1}>
        <Ground y={720} color={C.sand} shade={C.sandShade} />
        {people}
      </Layer>
      {tags}
    </Stage>
  );
};
