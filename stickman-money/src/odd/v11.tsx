import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import TLJ from '../generated/odd_v11.json';
import SPEC from '../../script/odd/v11.json';
import { TopText, Chip, Flash, Short, TLData, Spec, clock } from './kit';

// 3D shots are rendered in Blender (blender/dino.py) to public/odd/v11/frames/NNNN.png,
// using the same clock as kit.clock so cuts line up with the narration.
const tl = TLJ as TLData; const spec = SPEC as unknown as Spec;
const C = clock(tl, spec);
export const V11_FRAMES = C.FR;

const pad = (n: number) => String(n).padStart(4, '0');

export const V11: React.FC = () => {
  const f = useCurrentFrame();
  const s = (i: number) => C.cutF[i];
  const fr = Math.min(f, C.FR - 1);
  return (
    <Short f={f} vid="v11" tl={tl} spec={spec}>
      <AbsoluteFill>
        <Img src={staticFile(`odd/v11/frames/${pad(fr)}.png`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)' }} />
      </AbsoluteFill>
      <Chip f={f} f0={8} f1={C.FR} text="3D illustration" />
      <TopText f={f} f0={C.Wd(0, 5)} f1={s(1)} text={'**68 MILLION** YEARS AGO'} />
      <TopText f={f} f0={C.Wd(1, 14)} f1={s(2)} text={'1 DAY ≈ **23.5 HOURS**'} />
      <TopText f={f} f0={C.Wd(2, 6)} f1={s(3)} text={'ALMOST **NO GRASS**'} />
      <TopText f={f} f0={C.Wd(4, 3)} f1={s(5)} text={'TRICERATOPS ≈ **AN ELEPHANT**'} size={66} />
      <TopText f={f} f0={C.Wd(6, 0)} f1={C.Wd(6, 3)} text={'**T. REX**'} size={110} />
      <TopText f={f} f0={C.Wd(6, 3)} f1={s(7)} text={'BITE: CRUSHES **BONE**'} />
      <TopText f={f} f0={C.Wd(7, 5)} f1={C.L(8)} text={'LIVE LIKE THE **MAMMALS**'} />
      <TopText f={f} f0={C.L(8)} f1={s(8)} text={'SMALL · HIDDEN · **NOCTURNAL**'} size={64} />
      <TopText f={f} f0={C.Wd(9, 10)} f1={s(9)} text={'**~10 KM** ASTEROID'} />
      <Flash f={f} at={s(9)} len={10} />
      <TopText f={f} f0={C.Wd(10, 2)} text={'THE **SMALL** SURVIVED'} />
    </Short>
  );
};
