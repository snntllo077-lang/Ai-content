import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { rnd } from '../lib/motion';

/** Film grain ≈ 6 %: pre-baked tiles, new tile + offset each frame (seeded, deterministic). */
export const Grain: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const f = useCurrentFrame();
  const i = Math.floor(rnd(`gi-${f}`) * 8);
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile(`grain/g${i}.png`)})`,
        backgroundPosition: `${-Math.floor(rnd(`gx-${f}`) * 512)}px ${-Math.floor(rnd(`gy-${f}`) * 512)}px`,
        mixBlendMode: 'overlay',
        opacity: 0.12 * strength,
        pointerEvents: 'none',
      }}
    >
      <div style={{ display: 'none' }}>
        {Array.from({ length: 8 }, (_, k) => (
          <Img key={k} src={staticFile(`grain/g${k}.png`)} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
