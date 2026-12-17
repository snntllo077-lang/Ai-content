import React, { cloneElement, ReactElement } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

export type V3 = [number, number, number];

// 3-step cel ramp
const ramp = (() => {
  const d = new Uint8Array([150, 210, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
})();

const mats = new Map<string, THREE.Material>();
export const toonMat = (c: string, em?: string, emI = 0.6) => {
  const k = `${c}|${em}|${emI}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: ramp, emissive: em ?? '#000', emissiveIntensity: em ? emI : 0 }));
  return mats.get(k)!;
};
export const flatMat = (c: string, opacity = 1, additive = false) => {
  const k = `flat|${c}|${opacity}|${additive}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c, transparent: opacity < 1 || additive, opacity, depthWrite: !additive && opacity >= 1, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, fog: false }));
  return mats.get(k)!;
};
const olMats = new Map<number, THREE.Material>();
export const outlineMat = (w: number) => {
  if (!olMats.has(w)) {
    olMats.set(w, new THREE.ShaderMaterial({
      uniforms: { w: { value: w } },
      vertexShader: 'uniform float w; void main(){ vec3 p = position + normalize(normal) * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.04, 0.03, 0.06, 1.0); }',
      side: THREE.BackSide,
    }));
  }
  return olMats.get(w)!;
};

/** toon mesh + inverted-hull outline */
export const T: React.FC<{ g: ReactElement; c: string; p?: V3; r?: V3; s?: V3 | number; ol?: number; em?: string; emI?: number; shadow?: boolean; recv?: boolean; flat?: boolean; op?: number }> = ({ g, c, p, r, s, ol = 0.014, em, emI, shadow = true, recv = true, flat, op }) => (
  <group position={p} rotation={r} scale={s as any}>
    <mesh castShadow={shadow} receiveShadow={shadow && recv}>
      {g}
      <primitive object={flat ? flatMat(c, op) : toonMat(c, em, emI)} attach="material" />
    </mesh>
    {ol > 0 && (
      <mesh>
        {cloneElement(g)}
        <primitive object={outlineMat(ol)} attach="material" />
      </mesh>
    )}
  </group>
);

export const Cam: React.FC<{ pos: V3; look: V3; fov?: number; roll?: number }> = ({ pos, look, fov = 45, roll = 0 }) => {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...pos);
  c.fov = fov; c.near = 0.05; c.far = 600;
  c.updateProjectionMatrix();
  c.up.set(Math.sin(roll), Math.cos(roll), 0);
  c.lookAt(...look);
  return null;
};

export const Sph = (r: number, w = 32, h = 24) => <sphereGeometry args={[r, w, h]} />;
export const Cyl = (rt: number, rb: number, h: number, seg = 24) => <cylinderGeometry args={[rt, rb, h, seg]} />;
export const Box = (x: number, y: number, z: number) => <boxGeometry args={[x, y, z]} />;
export const Cap = (r: number, l: number) => <capsuleGeometry args={[r, l, 10, 20]} />;
