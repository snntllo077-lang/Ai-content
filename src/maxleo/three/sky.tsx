import React, { useMemo } from 'react';
import { Cloud3D } from './props3d';
import { SkyDome } from './sets';
import { DayLights, V3 } from './stage';

/** Open sky with a cloud sea below; clouds stream past at `speed` m/s (plane stays put). */
export const SkySet: React.FC<{ t: number; speed?: number; sunset?: boolean; seaY?: number; target?: V3 }> = ({ t, speed = 6, sunset, seaY = -4, target = [0, 0, 0] }) => {
  const sea = useMemo(() => Array.from({ length: 40 }, (_, i) => [((i * 37) % 60) - 30, seaY + ((i * 13) % 5) * 0.3, -((i * 23) % 50) - 3, 2.2 + ((i * 7) % 4) * 0.6] as const), [seaY]);
  const near = useMemo(() => Array.from({ length: 8 }, (_, i) => [((i * 41) % 70) - 35, -1 + ((i * 5) % 7) * 0.8, -6 - ((i * 17) % 20), 1 + ((i * 3) % 3) * 0.4] as const), []);
  const wrap = (x: number, span = 70) => ((((x - t * speed) % span) + span * 1.5) % span) - span / 2;
  const tone = sunset ? '#FFD4BC' : '#FFFFFF';
  return (
    <group>
      {sunset ? <SkyDome top="#3E3A86" mid="#E07A8C" low="#FFC27A" /> : <SkyDome top="#3E92E8" mid="#8FD0FF" low="#DFF4FF" />}
      <DayLights sun={sunset ? [-12, 3, -10] : [6, 10, 6]} area={6} target={target} warm={sunset} intensity={sunset ? 2.2 : 2.6} />
      {sunset && (
        <mesh position={[-60, 4, -120]}>
          <sphereGeometry args={[9, 32, 16]} />
          <meshBasicMaterial color="#FFE08A" toneMapped={false} fog={false} />
        </mesh>
      )}
      {sea.map(([x, y, z, s], i) => (
        <Cloud3D key={i} p={[wrap(x), y, z]} s={s} seed={i + 1} color={tone} glow={sunset ? '#E98A7A' : undefined} />
      ))}
      {near.map(([x, y, z, s], i) => (
        <Cloud3D key={`n${i}`} p={[wrap(x * 1.2, 84), y, z]} s={s} seed={i + 50} color={tone} glow={sunset ? '#E98A7A' : undefined} />
      ))}
    </group>
  );
};
