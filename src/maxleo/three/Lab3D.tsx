import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Chicken, Kid } from '../chars';
import { CHICK_BOX, Cutout } from './Sprite';
import { JunkPlane } from './props3d';
import { GarageSet, YardSet } from './sets';
import { camMix, Stage3D } from './stage';

export const Lab3D: React.FC<{ set?: 'garage' | 'yard' }> = ({ set = 'garage' }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const cam = camMix({ pos: [2.6, 1.5, 6.5], target: [0, 1.0, 0], fov: 42 }, { pos: [1.2, 1.3, 5.0], target: [0, 1.0, 0], fov: 42 }, f / 90);
  return (
    <AbsoluteFill>
      <Stage3D cam={cam} bg="#87CDF5">
        {set === 'garage' ? <GarageSet /> : <YardSet />}
        <JunkPlane p={[0.4, 0, -1.6]} t={t} crew={<Cutout el={<Kid who="max" headOnly t={t} expr="grin" s={1} />} box={{ x: -160, y: -200, w: 320, h: 330 }} position={[0.2, 0.55, 0]} />} />
        <Cutout el={<Kid who="max" t={t} expr="grin" armR={120} />} position={[-0.9, 0, 1.2]} />
        <Cutout el={<Kid who="leo" t={t} expr="worried" sandwich armR={30} />} position={[0.6, 0, 1.4]} />
        <Cutout el={<Chicken t={t} mood="angry" />} box={CHICK_BOX} position={[1.8, 0, 1.0]} scale={0.9} />
      </Stage3D>
    </AbsoluteFill>
  );
};
