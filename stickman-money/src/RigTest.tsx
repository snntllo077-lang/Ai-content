import React from 'react';
import { useCurrentFrame } from 'remotion';
import { CHAR, Stickman } from './rig/Stickman';
import { POSE, walk, run } from './rig/motion';
import { Frame, C, Phone, Room } from './world/World';

export const RigTest: React.FC = () => {
  const f = useCurrentFrame();
  const names = Object.keys(POSE) as (keyof typeof POSE)[];
  const looks = ['sam', 'samRich', 'leo', 'mia', 'mom', 'suit'];
  return (
    <Frame bg={C.paper}>
      <Room floorY={1200} />
      {names.map((n, i) => (
        <g key={n}>
          <Stickman x={110 + (i % 11) * 170} y={330 + Math.floor(i / 11) * 330} s={0.8} pose={POSE[n]} frame={f} look={CHAR[looks[i % 6]]}
            face={{ smile: (i % 5) / 2 - 1, brow: (i % 3) - 1, eyes: (['open', 'wide', 'half', 'happy', 'squint'] as const)[i % 5], talk: i % 4 === 0 }}
            frontItem={i === 5 || i === 6 ? <Phone glow /> : undefined} />
          <text x={110 + (i % 11) * 170} y={360 + Math.floor(i / 11) * 330} textAnchor="middle" fontSize={18}>{n}</text>
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5].map((k) => <Stickman key={k} x={300 + k * 200} y={1000} s={0.8} pose={k < 3 ? walk(k * 1.05) : run(k * 1.05)} frame={f} look={CHAR.sam} />)}
    </Frame>
  );
};
