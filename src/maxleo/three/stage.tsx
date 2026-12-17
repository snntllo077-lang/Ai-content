import { useThree } from '@react-three/fiber';
import { ThreeCanvas } from '@remotion/three';
import React, { useLayoutEffect } from 'react';
import * as THREE from 'three';
import { H, W } from '../timing';

export type V3 = [number, number, number];
export type CamKey = { pos: V3; target: V3; fov?: number; roll?: number };

export const mixV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const camMix = (a: CamKey, b: CamKey, k: number): CamKey => ({
  pos: mixV(a.pos, b.pos, k),
  target: mixV(a.target, b.target, k),
  fov: (a.fov ?? 40) + ((b.fov ?? 40) - (a.fov ?? 40)) * k,
  roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * k,
});

const CamRig: React.FC<{ cam: CamKey; shake?: [number, number] }> = ({ cam, shake = [0, 0] }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.fov = cam.fov ?? 40;
    c.near = 0.05;
    c.far = 400;
    c.position.set(cam.pos[0] + shake[0], cam.pos[1] + shake[1], cam.pos[2]);
    c.up.set(Math.sin(((cam.roll ?? 0) * Math.PI) / 180), Math.cos(((cam.roll ?? 0) * Math.PI) / 180), 0);
    c.lookAt(cam.target[0] + shake[0], cam.target[1] + shake[1], cam.target[2]);
    c.updateProjectionMatrix();
  });
  return null;
};

export const Stage3D: React.FC<{ cam: CamKey; shake?: [number, number]; bg?: string; fog?: [string, number, number]; children: React.ReactNode; exposure?: number }> = ({
  cam,
  shake,
  bg = '#87CDF5',
  fog,
  children,
  exposure = 1,
}) => (
  <ThreeCanvas
    width={W}
    height={H}
    shadows={{ type: THREE.PCFSoftShadowMap }}
    gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure }}
    camera={{ fov: cam.fov ?? 40, position: cam.pos }}
    style={{ position: 'absolute', inset: 0 }}
  >
    <color attach="background" args={[bg]} />
    {fog && <fog attach="fog" args={fog} />}
    <CamRig cam={cam} shake={shake} />
    {children}
  </ThreeCanvas>
);

/** Sun + sky fill with a crisp shadow area around the action. */
export const DayLights: React.FC<{ sun?: V3; area?: number; target?: V3; warm?: boolean; intensity?: number }> = ({ sun = [6, 10, 6], area = 8, target = [0, 0, 0], warm, intensity = 2.6 }) => {
  const light = React.useMemo(() => {
    const l = new THREE.DirectionalLight(warm ? '#FFD2A0' : '#FFF4DE', intensity);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.02;
    l.shadow.radius = 4;
    const cam = l.shadow.camera as THREE.OrthographicCamera;
    cam.left = -area;
    cam.right = area;
    cam.top = area;
    cam.bottom = -area;
    cam.near = 0.5;
    cam.far = 60;
    return l;
  }, [area, warm, intensity]);
  light.position.set(target[0] + sun[0], target[1] + sun[1], target[2] + sun[2]);
  light.target.position.set(...target);
  light.target.updateMatrixWorld();
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
      <hemisphereLight args={[warm ? '#FFC9A0' : '#BFE6FF', '#6B8F4E', 1.1]} />
      <ambientLight intensity={0.25} />
    </>
  );
};

/** Soft additive light shaft (cheap volumetric look). */
export const Shaft: React.FC<{ position: V3; rot?: V3; w?: number; h?: number; o?: number; color?: string }> = ({ position, rot = [0, 0, 0], w = 1.2, h = 6, o = 0.18, color = '#FFF1C4' }) => {
  const tex = React.useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 256);
    const side = g.getImageData(0, 0, 64, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 64; x++) {
        const k = Math.sin((x / 63) * Math.PI);
        side.data[(y * 64 + x) * 4 + 3] *= k;
      }
    g.putImageData(side, 0, 0);
    const t = new THREE.CanvasTexture(c);
    return t;
  }, []);
  return (
    <mesh position={position} rotation={rot}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  );
};

/** Box helper with standard material. */
export const Box: React.FC<{ p: V3; s: V3; c?: string; map?: THREE.Texture; r?: V3; rough?: number; metal?: number; cast?: boolean; recv?: boolean; emissive?: string }> = ({ p, s, c = '#ffffff', map, r = [0, 0, 0], rough = 0.8, metal = 0, cast = true, recv = true, emissive }) => (
  <mesh position={p} rotation={r} castShadow={cast} receiveShadow={recv}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} map={map} roughness={rough} metalness={metal} emissive={emissive ?? '#000000'} />
  </mesh>
);
