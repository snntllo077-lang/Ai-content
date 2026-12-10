import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { C } from '../lib/brand';
import { noise1, rnd } from '../lib/motion';

/** Vignette + seeded dust motes catching warm light + optional soft light shaft. Always behind text. */
export const Atmosphere: React.FC<{ dust?: number; shaft?: boolean; vignette?: number; seed?: string }> = ({
  dust = 26,
  shaft = false,
  vignette = 0.62,
  seed = 'atm',
}) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const t = f / fps;
  const motes = Array.from({ length: dust }, (_, i) => {
    const x0 = rnd(`${seed}x${i}`) * W;
    const y0 = rnd(`${seed}y${i}`) * H;
    const sp = 6 + rnd(`${seed}s${i}`) * 14; // px/s upward drift
    const r = 1 + rnd(`${seed}r${i}`) * 2.6;
    const x = x0 + noise1(t * 0.25 + i, `${seed}nx${i}`) * 40;
    const y = (((y0 - t * sp) % H) + H) % H;
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * noise1(t * 0.8 + i * 3.1, `${seed}tw${i}`));
    return { x, y, r, a: 0.1 + 0.2 * tw * rnd(`${seed}a${i}`) + 0.05 };
  });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {shaft && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(115deg, transparent 30%, rgba(212,175,106,0.07) 45%, rgba(212,175,106,0.10) 50%, transparent 65%)`,
            filter: 'blur(30px)',
            mixBlendMode: 'screen',
            transform: `translateX(${noise1(t * 0.1, `${seed}shaft`) * 30}px)`,
          }}
        />
      )}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {motes.map((m, i) => (
          <circle key={i} cx={m.x} cy={m.y} r={m.r} fill={C.goldWarm} opacity={m.a} />
        ))}
      </svg>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 75% 70% at 50% 45%, transparent 45%, rgba(5,5,5,${vignette}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
