import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Coop3D, Fence3D, House3D, Tree3D } from './props3d';
import { Box, DayLights, Shaft, V3 } from './stage';
import { brick, concrete, grass, label, pegboard, planks, skyGrad } from './tex';

/** Garage interior: 8 m wide, 9 m deep, opening (+z) toward camera. Floor at y=0. */
export const GarageSet: React.FC<{ lamp?: number; split?: boolean; blueprints?: boolean; t?: number }> = ({ lamp = 1, split, blueprints }) => {
  const floor = concrete([6, 6]);
  const back = planks('#C89A62', [4, 2], true);
  const side = brick([4, 2]);
  const lampLight = useMemo(() => {
    const l = new THREE.SpotLight('#FFE2A8', 32, 14, 0.95, 0.7, 1.4);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0003;
    l.shadow.radius = 5;
    return l;
  }, []);
  lampLight.intensity = 32 * lamp;
  lampLight.position.set(0, 3.7, -0.5);
  lampLight.target.position.set(0, 0, 0.5);
  lampLight.target.updateMatrixWorld();
  const daylight = useMemo(() => {
    const l = new THREE.DirectionalLight('#CFE8FF', 1.6);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -6; c.right = 6; c.top = 6; c.bottom = -6;
    l.shadow.radius = 6;
    return l;
  }, []);
  daylight.position.set(-8, 6, 6);
  return (
    <group>
      <primitive object={lampLight} />
      <primitive object={lampLight.target} />
      <primitive object={daylight} />
      <hemisphereLight args={['#FFE9C9', '#6E6A70', 0.9]} />
      <ambientLight intensity={0.25} />
      {/* shell */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 16]} />
        <meshStandardMaterial map={floor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.25, -5]} receiveShadow>
        <planeGeometry args={[8.5, 4.5]} />
        <meshStandardMaterial map={back} roughness={0.9} />
      </mesh>
      <mesh position={[-4.2, 2.25, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[14, 4.5]} />
        <meshStandardMaterial map={side} roughness={0.95} />
      </mesh>
      <mesh position={[4.2, 2.25, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[14, 4.5]} />
        <meshStandardMaterial map={side} roughness={0.95} />
      </mesh>
      <mesh position={[0, 4.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.5, 14]} />
        <meshStandardMaterial color="#8A6A48" roughness={1} />
      </mesh>
      {[-3, -1, 1, 3].map((z) => (
        <Box key={z} p={[0, 4.3, z]} s={[8.4, 0.25, 0.3]} c="#6B4A2E" />
      ))}
      {/* window on left wall with daylight */}
      <Box p={[-4.17, 2.5, -2]} s={[0.05, 1.3, 1.8]} c="#BFE6FF" emissive="#8FC6EE" cast={false} />
      <Box p={[-4.14, 2.5, -2]} s={[0.05, 0.08, 1.85]} c="#F4F1EA" cast={false} />
      <Box p={[-4.14, 2.5, -2]} s={[0.05, 1.35, 0.08]} c="#F4F1EA" cast={false} />
      <Shaft position={[-2.6, 1.6, -1.6]} rot={[0, 0.9, 0.75]} w={1.6} h={5} o={0.12} />
      {/* workbench + pegboard + tools */}
      <Box p={[-2.2, 0.9, -4.6]} s={[3.0, 0.12, 0.8]} map={planks('#9A6A3C')} />
      {[-3.5, -0.9].map((x) => (
        <Box key={x} p={[x, 0.42, -4.6]} s={[0.12, 0.84, 0.7]} c="#6B4A2E" />
      ))}
      <Box p={[-2.2, 2.2, -4.96]} s={[2.6, 1.3, 0.05]} map={pegboard()} />
      <Box p={[-2.8, 2.2, -4.9]} s={[0.08, 0.7, 0.04]} c="#C0392B" />
      <Box p={[-2.2, 2.3, -4.9]} s={[0.5, 0.08, 0.04]} c="#555B66" metal={0.6} />
      <mesh position={[-1.5, 2.2, -4.9]}>
        <torusGeometry args={[0.22, 0.05, 10, 24]} />
        <meshStandardMaterial color="#3D5A80" />
      </mesh>
      <Box p={[-1.6, 1.1, -4.55]} s={[0.4, 0.3, 0.3]} c="#3D5A80" />
      {/* shelves with junk */}
      <Box p={[2.4, 1.6, -4.7]} s={[2.6, 0.08, 0.5]} c="#6B4A2E" />
      <Box p={[2.4, 2.6, -4.7]} s={[2.6, 0.08, 0.5]} c="#6B4A2E" />
      <Box p={[1.6, 1.85, -4.7]} s={[0.5, 0.42, 0.4]} c="#D9A55B" />
      <Box p={[2.3, 1.8, -4.7]} s={[0.4, 0.32, 0.4]} c="#C98F48" />
      <Box p={[3.2, 2.85, -4.7]} s={[0.6, 0.42, 0.4]} c="#D9A55B" />
      <mesh position={[3.1, 1.95, -4.7]} rotation={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.62, 16]} />
        <meshStandardMaterial color="#C0392B" metalness={0.3} roughness={0.4} />
      </mesh>
      {/* tyre stack */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[3.3, 0.16 + i * 0.3, -3.3]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <torusGeometry args={[0.38, 0.15, 12, 28]} />
          <meshStandardMaterial color="#2B2B33" roughness={0.95} />
        </mesh>
      ))}
      {/* hanging lamp */}
      <Box p={[0, 4.0, -0.5]} s={[0.02, 0.6, 0.02]} c="#222" cast={false} />
      <mesh position={[0, 3.7, -0.5]}>
        <coneGeometry args={[0.35, 0.3, 24, 1, true]} />
        <meshStandardMaterial color="#3D5A80" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 3.6, -0.5]}>
        <sphereGeometry args={[0.1, 16, 12]} />
        <meshBasicMaterial color="#FFF5D0" toneMapped={false} />
      </mesh>
      <Shaft position={[0, 2.0, -0.4]} w={2.6} h={3.4} o={0.1 * lamp} />
      {/* oil stain + clutter */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.8, 0.005, 1.2]}>
        <circleGeometry args={[0.6, 32]} />
        <meshStandardMaterial color="#4A4650" transparent opacity={0.35} />
      </mesh>
      {split && <Box p={[0, 0.01, 0]} s={[0.22, 0.012, 14]} c="#E9C46A" cast={false} />}
      {blueprints && (
        <>
          <mesh position={[-1.5, 2.3, -4.92]} rotation={[0, 0, 0.05]}>
            <planeGeometry args={[1.0, 1.25]} />
            <meshStandardMaterial map={bpTex('rocket')} />
          </mesh>
          <mesh position={[1.5, 2.3, -4.92]} rotation={[0, 0, -0.05]}>
            <planeGeometry args={[1.0, 1.25]} />
            <meshStandardMaterial map={bpTex('tank')} />
          </mesh>
        </>
      )}
    </group>
  );
};
import { blueprint as bpTex } from './tex';

/** Outdoor yard: grass, hills, the house with its garage, Grandma's coop, fence, trees. */
export const YardSet: React.FC<{ houseTilt?: number; coop?: boolean; coopBroken?: number; sun?: V3; area?: number; target?: V3; house?: boolean }> = ({
  houseTilt = 0, coop = true, coopBroken = 0, sun = [7, 11, 8], area = 10, target = [0, 0, 0], house = true,
}) => {
  const g = grass([30, 30]);
  return (
    <group>
      <DayLights sun={sun} area={area} target={target} />
      <SkyDome />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={g} roughness={1} />
      </mesh>
      {/* rolling hills */}
      {[
        [-30, -60, 22, '#86C766'],
        [10, -70, 30, '#7CBF5B'],
        [45, -55, 20, '#8FCE70'],
        [-55, -40, 18, '#7CBF5B'],
      ].map(([x, z, r, c], i) => (
        <mesh key={i} position={[x as number, -(r as number) * 0.55, z as number]} receiveShadow>
          <sphereGeometry args={[r as number, 32, 16]} />
          <meshStandardMaterial color={c as string} roughness={1} />
        </mesh>
      ))}
      {house && <House3D p={[-6, 0, -7]} tilt={houseTilt} />}
      {coop && <Coop3D p={[5, 0, -4]} r={[0, -0.3, 0]} broken={coopBroken} />}
      <Fence3D from={[-14, 0, -2]} to={[-8, 0, -2]} n={10} />
      <Fence3D from={[8, 0, -9]} to={[16, 0, -9]} n={12} />
      <Tree3D p={[10, 0, -12]} s={1.3} />
      <Tree3D p={[-14, 0, -10]} s={1.6} />
      <Tree3D p={[2, 0, -16]} s={1.1} />
    </group>
  );
};

export const SkyDome: React.FC<{ top?: string; mid?: string; low?: string }> = ({ top = '#4FA8F0', mid = '#9AD6FF', low = '#E8F7FF' }) => {
  const tex = skyGrad(top, mid, low);
  return (
    <mesh>
      <sphereGeometry args={[180, 32, 16]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} toneMapped={false} />
    </mesh>
  );
};

export const Sign: React.FC<{ p: V3; r?: V3; text: string; w?: number; h?: number; bg?: string; fg?: string }> = ({ p, r = [0, 0, 0], text, w = 1.2, h = 0.3, bg, fg }) => (
  <mesh position={p} rotation={r}>
    <planeGeometry args={[w, h]} />
    <meshStandardMaterial map={label(text, bg, fg)} />
  </mesh>
);
