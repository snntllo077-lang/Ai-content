import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { rnd } from '../lib/motion';

/** ~1.5% film grain: pre-baked noise tiles, a new tile + offset every frame (seeded). */
export const Grain: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const f = useCurrentFrame();
  const i = Math.floor(rnd(`grain-i-${f}`) * 8);
  const ox = Math.floor(rnd(`grain-x-${f}`) * 512);
  const oy = Math.floor(rnd(`grain-y-${f}`) * 512);
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile(`grain/g${i}.png`)})`,
        backgroundPosition: `${-ox}px ${-oy}px`,
        backgroundRepeat: 'repeat',
        mixBlendMode: 'overlay',
        opacity: 0.075 * strength,
        pointerEvents: 'none',
      }}
    >
      {/* preload every tile so the first use of each never flashes */}
      <div style={{ display: 'none' }}>
        {Array.from({ length: 8 }, (_, k) => (
          <Img key={k} src={staticFile(`grain/g${k}.png`)} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
