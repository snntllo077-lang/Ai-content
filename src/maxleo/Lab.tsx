import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Chicken, Defs, Kid, Shadow } from './chars';
import { FPS } from './timing';

export const MaxLeoLab: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: '#CFE8FF' }}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <Defs />
        <Shadow x={300} y={900} />
        <Kid who="max" x={300} y={900} t={t} expr="grin" armR={60} />
        <Shadow x={780} y={900} />
        <Kid who="leo" x={780} y={900} t={t} expr="worried" sandwich armR={30} />
        <Kid who="max" x={300} y={1500} s={0.9} headOnly t={t} expr="cry" beard tears={0.8} />
        <Kid who="leo" x={540} y={1500} s={0.9} headOnly t={t} expr="smile" talk={0.7} stubble />
        <Chicken x={840} y={1700} t={t} goggles flip={false} />
        <Chicken x={300} y={1880} s={0.8} t={t} mood="smug" flip />
      </svg>
    </AbsoluteFill>
  );
};
