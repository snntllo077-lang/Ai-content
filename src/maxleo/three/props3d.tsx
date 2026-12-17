import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Box, V3 } from './stage';
import { label, planks } from './tex';

const doorTex = (color: string) => {
  const key = `door${color}`;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 512);
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 10;
  g.strokeRect(36, 40, 184, 190);
  g.strokeRect(36, 280, 184, 190);
  g.fillStyle = '#FFD23F';
  g.beginPath();
  g.arc(215, 256, 16, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.name = key;
  return t;
};

export const WashingMachine3D: React.FC<{ p?: V3; r?: V3; s?: number; spin?: number; t?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, spin = 0, t = 0 }) => (
  <group position={p} rotation={r} scale={s}>
    <Box p={[0, 0.42, 0]} s={[0.7, 0.84, 0.66]} c="#F4F6FA" rough={0.35} />
    <Box p={[0, 0.8, 0.02]} s={[0.7, 0.1, 0.62]} c="#C9D0DC" rough={0.4} />
    <mesh position={[0.18, 0.8, 0.34]} castShadow>
      <cylinderGeometry args={[0.035, 0.035, 0.03, 20]} />
      <meshStandardMaterial color="#E84A3F" />
    </mesh>
    {/* porthole on the +z side */}
    <mesh position={[0, 0.38, 0.335]}>
      <torusGeometry args={[0.21, 0.04, 16, 40]} />
      <meshStandardMaterial color="#AEB7C6" metalness={0.6} roughness={0.25} />
    </mesh>
    <mesh position={[0, 0.38, 0.33]}>
      <circleGeometry args={[0.2, 40]} />
      <meshStandardMaterial color="#5FB7F0" roughness={0.1} metalness={0.2} emissive="#1d4f73" />
    </mesh>
    <group position={[0, 0.38, 0.335]} rotation={[0, 0, t * spin * 16]}>
      <Box p={[0.08, 0.05, 0]} s={[0.12, 0.08, 0.01]} c="#FF6FA8" cast={false} />
      <Box p={[-0.06, -0.08, 0]} s={[0.1, 0.07, 0.01]} c="#FFFFFF" cast={false} />
    </group>
    <mesh position={[0, 0.38, 0.345]}>
      <circleGeometry args={[0.2, 40]} />
      <meshStandardMaterial color="#DDF3FF" transparent opacity={0.25} roughness={0.05} />
    </mesh>
  </group>
);

export const ToiletSeat3D: React.FC<{ p?: V3; r?: V3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh castShadow scale={[1, 1.2, 1]}>
      <torusGeometry args={[0.17, 0.055, 18, 40]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
    </mesh>
    <Box p={[0, 0.25, 0]} s={[0.18, 0.05, 0.06]} c="#D8DEE8" />
  </group>
);

export const Wheel3D: React.FC<{ p: V3; spin?: number; r?: number }> = ({ p, spin = 0, r = 0.26 }) => (
  <group position={p} rotation={[Math.PI / 2, 0, 0]}>
    <group rotation={[0, -spin, 0]}>
      <mesh castShadow>
        <torusGeometry args={[r * 0.72, r * 0.32, 14, 32]} />
        <meshStandardMaterial color="#2A2A32" roughness={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r * 0.45, r * 0.45, 0.12, 20]} />
        <meshStandardMaterial color="#AEB7C6" metalness={0.5} roughness={0.3} />
      </mesh>
      <Box p={[0, 0.07, 0]} s={[r * 0.9, 0.02, 0.05]} c="#6B7280" />
    </group>
  </group>
);

const Patch3D: React.FC<{ p: V3; c: string; r?: number }> = ({ p, c, r = 0 }) => <Box p={p} s={[0.26, 0.16, 0.02]} r={[0, 0, r]} c={c} cast={false} />;

/** The junk plane, nose = +x, ~3.4 m long. `crew` is placed in the cockpit (origin = cockpit floor). */
export type Build = { machine: number; wingL: number; wingR: number; seat: number }; // 1 = attached
export const BUILT: Build = { machine: 1, wingL: 1, wingR: 1, seat: 1 };
export const JunkPlane: React.FC<{ p?: V3; r?: V3; t?: number; engine?: number; wheels?: number; patched?: boolean; crew?: React.ReactNode; steer?: number; build?: Build }> = ({
  p = [0, 0, 0], r = [0, 0, 0], t = 0, engine = 0, wheels = 0, patched, crew, steer = 0, build = BUILT,
}) => {
  const fall = (k: number) => (1 - k) * (1 - k) * 4; // metres above final spot
  const vis = (k: number) => k > 0.001;
  const wood = planks('#B07A4A', [2, 1]);
  const dTexL = useMemo(() => doorTex('#2C78B8'), []);
  const dTexR = useMemo(() => doorTex('#D2553C'), []);
  const rattle = engine ? Math.sin(t * 70) * 0.012 * engine : 0;
  const tilt = engine ? Math.sin(t * 53) * 0.012 * engine : 0;
  const spin = t * wheels * 12;
  return (
    <group position={[p[0], p[1] + rattle, p[2]]} rotation={[r[0], r[1], r[2] + tilt]}>
      {/* fuselage walls (open-top box) */}
      <Box p={[0, 0.75, 0.48]} s={[2.6, 0.7, 0.06]} map={wood} />
      <Box p={[0, 0.75, -0.48]} s={[2.6, 0.7, 0.06]} map={wood} />
      <Box p={[-1.27, 0.75, 0]} s={[0.06, 0.7, 1.0]} map={wood} />
      <Box p={[1.27, 0.75, 0]} s={[0.06, 0.7, 1.0]} map={wood} />
      <Box p={[0, 0.42, 0]} s={[2.6, 0.06, 1.0]} map={wood} />
      {/* rim */}
      <Box p={[0, 1.11, 0.48]} s={[2.66, 0.05, 0.1]} c="#7A4C28" />
      <Box p={[0, 1.11, -0.48]} s={[2.66, 0.05, 0.1]} c="#7A4C28" />
      {/* tail */}
      <Box p={[-1.25, 1.35, 0]} s={[0.5, 0.9, 0.06]} r={[0, 0, 0.35]} map={wood} />
      <Box p={[-1.3, 0.95, 0]} s={[0.4, 0.06, 1.1]} map={wood} />
      {/* door wings */}
      {vis(build.wingL) && <mesh position={[0.1, 0.85, 1.38 + (1 - build.wingL) * 5]} rotation={[-Math.PI / 2 + 0.06 + (1 - build.wingL) * 1.2, 0, Math.PI / 2]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.8, 0.05]} />
        <meshStandardMaterial map={dTexL} roughness={0.85} />
      </mesh>}
      {vis(build.wingR) && <mesh position={[0.1, 0.85, -1.38 - (1 - build.wingR) * 5]} rotation={[-Math.PI / 2 - 0.06 - (1 - build.wingR) * 1.2, 0, Math.PI / 2]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.8, 0.05]} />
        <meshStandardMaterial map={dTexR} roughness={0.85} />
      </mesh>}
      {/* engine */}
      {vis(build.machine) && <WashingMachine3D p={[1.62, 0.36 + fall(build.machine), 0]} r={[0, 0, (1 - build.machine) * 0.6]} spin={engine} t={t} />}
      {/* steering: toilet seat on a stick */}
      <Box p={[0.75, 1.0, 0]} s={[0.05, 0.6, 0.05]} r={[0, 0, -0.35]} c="#8A9099" metal={0.5} />
      {vis(build.seat) && (
        <group position={[0.68, 1.33 + fall(build.seat) * 0.5, 0]} rotation={[0, Math.PI / 2 + (1 - build.seat) * 6, steer]} scale={Math.min(1, build.seat * 1.4)}>
          <ToiletSeat3D r={[0, 0, 0]} />
        </group>
      )}
      {/* wheels */}
      <Wheel3D p={[0.85, 0.26, 0.62]} spin={spin} />
      <Wheel3D p={[0.85, 0.26, -0.62]} spin={spin} />
      <Wheel3D p={[-0.95, 0.22, 0.62]} spin={spin} r={0.22} />
      <Wheel3D p={[-0.95, 0.22, -0.62]} spin={spin} r={0.22} />
      <Box p={[0.85, 0.26, 0]} s={[0.06, 0.06, 1.3]} c="#555" />
      <Box p={[-0.95, 0.22, 0]} s={[0.06, 0.06, 1.3]} c="#555" />
      {patched && (
        <>
          <Patch3D p={[-0.7, 0.8, 0.52]} c="#F2C14E" r={0.2} />
          <Patch3D p={[0.2, 0.65, 0.52]} c="#F28FA8" r={-0.15} />
          <Patch3D p={[0.8, 0.9, 0.52]} c="#9BD36B" r={0.3} />
          <Patch3D p={[-1.2, 1.5, 0.04]} c="#7FD1B9" r={0.4} />
          <Box p={[1.62, 0.6, 0.34]} s={[0.25, 0.25, 0.02]} r={[0, 0, 0.5]} c="#F2C14E" cast={false} />
        </>
      )}
      <group position={[0, 0.45, 0]}>{crew}</group>
    </group>
  );
};

export const Coop3D: React.FC<{ p?: V3; r?: V3; s?: number; broken?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, broken = 0 }) => {
  const red = planks('#C5523A', [1, 1], true);
  const roofGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1.05, 1.05, 2.2, 3, 1);
    return g;
  }, []);
  return (
    <group position={p} rotation={r} scale={s}>
      <Box p={[0, 0.65, 0]} s={[2.0, 1.3, 1.5]} map={red} />
      <mesh geometry={roofGeo} position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2 + broken * 0.3]} scale={[1, 1, 0.8]} castShadow receiveShadow>
        <meshStandardMaterial color="#7D3324" roughness={0.9} />
      </mesh>
      <Box p={[0, 0.45, 0.76]} s={[0.5, 0.8, 0.02]} c="#3E2418" />
      <Box p={[0, 1.15, 0.77]} s={[1.3, 0.32, 0.02]} map={label("GRANDMA'S")} cast={false} />
      <Box p={[-0.5, 0.1, 1.0]} s={[0.12, 0.2, 0.5]} c="#8E5A2E" r={[0.4, 0, 0]} />
    </group>
  );
};

export const House3D: React.FC<{ p?: V3; r?: V3; tilt?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], tilt = 0 }) => {
  const roof = useMemo(() => new THREE.CylinderGeometry(3.4, 3.4, 7.4, 3, 1), []);
  return (
    <group position={p} rotation={[r[0], r[1], r[2] + tilt]}>
      <Box p={[0, 2.0, 0]} s={[7, 4, 6]} c="#F6E2BE" rough={0.95} />
      <mesh geometry={roof} position={[0, 5.0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} scale={[1, 1, 0.55]} castShadow receiveShadow>
        <meshStandardMaterial color="#C2503A" roughness={0.85} />
      </mesh>
      <Box p={[-1.8, 2.4, 3.01]} s={[1.4, 1.2, 0.05]} c="#A9E2FF" emissive="#2a4b66" rough={0.1} />
      <Box p={[-1.8, 2.4, 3.03]} s={[1.5, 0.08, 0.05]} c="#FFFFFF" />
      <Box p={[1.6, 1.4, 3.01]} s={[2.6, 2.8, 0.06]} map={planks('#8E5A2E', [1, 1])} />
      <Box p={[-2.4, 6.0, -1]} s={[0.6, 1.6, 0.6]} c="#8E3B2A" />
    </group>
  );
};

export const Fence3D: React.FC<{ from: V3; to: V3; n?: number }> = ({ from, to, n = 12 }) => {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const len = Math.hypot(dx, dz);
  const ang = -Math.atan2(dz, dx);
  return (
    <group position={from} rotation={[0, ang, 0]}>
      <Box p={[len / 2, 0.55, 0]} s={[len, 0.1, 0.05]} c="#F4E4C6" />
      <Box p={[len / 2, 0.25, 0]} s={[len, 0.1, 0.05]} c="#F4E4C6" />
      {Array.from({ length: n }, (_, i) => (
        <Box key={i} p={[(i / (n - 1)) * len, 0.4, 0.04]} s={[0.12, 0.8, 0.05]} c="#FBF0DA" />
      ))}
    </group>
  );
};

export const Tree3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 1, 0]} castShadow>
      <cylinderGeometry args={[0.15, 0.22, 2, 10]} />
      <meshStandardMaterial color="#7A4C2A" />
    </mesh>
    {[
      [0, 2.5, 0, 1.1],
      [0.6, 2.1, 0.2, 0.8],
      [-0.6, 2.2, -0.1, 0.8],
      [0.1, 3.1, 0, 0.8],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
        <icosahedronGeometry args={[r, 1]} />
        <meshStandardMaterial color={i % 2 ? '#5DAA3C' : '#6FBF4E'} flatShading roughness={0.9} />
      </mesh>
    ))}
  </group>
);

/** Puffy cloud made of spheres. */
export const Cloud3D: React.FC<{ p: V3; s?: number; color?: string; seed?: number; glow?: string }> = ({ p, s = 1, color = '#FFFFFF', seed = 1, glow }) => {
  const puffs = useMemo(() => {
    let k = seed * 9301;
    const r = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: 7 }, (_, i) => [(-1.5 + i * 0.5 + r() * 0.3) * 1.0, r() * 0.5 + (i > 1 && i < 5 ? 0.4 : 0), r() * 0.6 - 0.3, 0.6 + r() * 0.5] as const);
  }, [seed]);
  return (
    <group position={p} scale={s}>
      {puffs.map(([x, y, z, rad], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[rad, 20, 16]} />
          <meshStandardMaterial color={color} roughness={1} emissive={glow ?? '#000000'} emissiveIntensity={glow ? 0.55 : 0} />
        </mesh>
      ))}
    </group>
  );
};

export const Woodshed3D: React.FC<{ p?: V3; r?: V3; hit?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], hit = 0 }) => (
  <group position={p} rotation={[r[0], r[1], r[2] - hit * 0.25]}>
    <Box p={[0, 1.0, -0.7]} s={[2.4, 2.0, 0.1]} map={planks('#8E5A2E')} />
    <Box p={[-1.15, 1.0, 0]} s={[0.1, 2.0, 1.5]} map={planks('#8E5A2E')} />
    <Box p={[1.15, 1.0, 0]} s={[0.1, 2.0, 1.5]} map={planks('#8E5A2E')} />
    <Box p={[0, 2.1, 0]} s={[2.6, 0.12, 1.8]} r={[0.15, 0, 0]} c="#5C3B20" />
    {Array.from({ length: 15 }, (_, i) => (
      <mesh key={i} position={[-0.8 + (i % 5) * 0.4, 0.22 + Math.floor(i / 5) * 0.4, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 1.2, 14]} />
        <meshStandardMaterial color="#C98F55" />
      </mesh>
    ))}
  </group>
);
