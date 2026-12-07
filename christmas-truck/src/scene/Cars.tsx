import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {GlowPoint, makeGlowGeometry, makeGlowMaterial} from './glow';
import {CARS, FPS, SHUTTER, TRUCK_SPEED, carZ} from './path';

/** Small passenger cars following the truck at a safe distance, headlights on. */
const Car: React.FC<{i: number; t: number}> = ({i, t}) => {
  const c = CARS[i];
  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({color: c.color, roughness: 0.25, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06}),
      glass: new THREE.MeshPhysicalMaterial({color: '#0b0e14', roughness: 0.05, metalness: 0.3, clearcoat: 1}),
      tyre: new THREE.MeshStandardMaterial({color: '#141416', roughness: 0.9}),
      snow: new THREE.MeshStandardMaterial({color: '#eef2f7', roughness: 0.9}),
      lamp: new THREE.MeshStandardMaterial({color: '#fff', emissive: '#dfe9ff', emissiveIntensity: 3}),
    }),
    [c.color],
  );
  const z = carZ(i, t);
  return (
    <group position={[c.x, 0, z]}>
      <mesh position={[0, 0.62, 0]} material={mats.body}>
        <boxGeometry args={[1.82, 0.62, 4.6]} />
      </mesh>
      <mesh position={[0, 1.15, 0.25]} material={mats.glass}>
        <boxGeometry args={[1.62, 0.5, 2.3]} />
      </mesh>
      <mesh position={[0, 1.42, 0.3]} material={mats.body}>
        <boxGeometry args={[1.6, 0.06, 1.9]} />
      </mesh>
      <mesh position={[0, 1.46, 0.3]} material={mats.snow}>
        <boxGeometry args={[1.5, 0.04, 1.7]} />
      </mesh>
      {[-0.68, 0.68].map((x) => (
        <mesh key={x} position={[x, 0.75, -2.31]} material={mats.lamp}>
          <boxGeometry args={[0.38, 0.12, 0.03]} />
        </mesh>
      ))}
      {[-0.82, 0.82].map((x) =>
        [-1.45, 1.45].map((zz) => (
          <mesh key={`${x}${zz}`} position={[x, 0.33, zz]} rotation={[0, 0, Math.PI / 2]} material={mats.tyre}>
            <cylinderGeometry args={[0.33, 0.33, 0.22, 20]} />
          </mesh>
        )),
      )}
    </group>
  );
};

export const Cars: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const vel: [number, number, number] = [0, 0, (-TRUCK_SPEED * SHUTTER) / FPS];
  const {geo, mat, mirror} = useMemo(() => {
    const pts: GlowPoint[] = [];
    CARS.forEach(() => {
      for (const x of [-0.68, 0.68]) pts.push({p: [x, 0.75, -2.35], c: [0.92, 0.96, 1.0], size: 0.34, phase: 0});
    });
    return {
      geo: makeGlowGeometry(pts),
      mat: makeGlowMaterial({vel, intensity: 1.7, halo: 1.0, maxSize: 220}),
      mirror: makeGlowMaterial({vel, intensity: 1.3, halo: 1.1, maxSize: 220, mirror: true}),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Headlight points live in world space: rewrite their positions each frame.
  const pos = geo.attributes.position as THREE.BufferAttribute;
  CARS.forEach((c, i) => {
    const z = carZ(i, t);
    pos.setXYZ(i * 2, c.x - 0.68, 0.75, z - 2.35);
    pos.setXYZ(i * 2 + 1, c.x + 0.68, 0.75, z - 2.35);
  });
  pos.needsUpdate = true;
  return (
    <group>
      {CARS.map((_, i) => (
        <Car key={i} i={i} t={t} />
      ))}
      <points geometry={geo} material={mat} frustumCulled={false} />
      <points geometry={geo} material={mirror} frustumCulled={false} />
    </group>
  );
};
