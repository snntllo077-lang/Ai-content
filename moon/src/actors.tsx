import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { rng } from './lib';

type V3 = [number, number, number];

const SKIN = '#f2b48c';
const HAIR = '#d9532b';

export const Cam: React.FC<{ pos: V3; look: V3; fov?: number }> = ({ pos, look, fov = 50 }) => {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...pos);
  if (c.fov !== fov) { c.fov = fov; }
  c.near = 0.1; c.far = 600;
  c.updateProjectionMatrix();
  c.lookAt(...look);
  return null;
};

const S: React.FC<{ p: V3; r: number; c: string; s?: V3; rough?: number; em?: string; emI?: number; op?: number }> = ({ p, r, c, s, rough = 0.55, em, emI = 1, op }) => (
  <mesh position={p} scale={s} castShadow receiveShadow>
    <sphereGeometry args={[r, 32, 24]} />
    <meshStandardMaterial color={c} roughness={rough} emissive={em ?? '#000'} emissiveIntensity={em ? emI : 0} transparent={op !== undefined} opacity={op ?? 1} />
  </mesh>
);

export const Head: React.FC<{ blink?: number; goggles?: 'up' | 'down'; mouth?: 'smile' | 'o' | 'flat'; soot?: boolean }> = ({ blink = 0, goggles = 'up', mouth = 'smile', soot }) => {
  const eyeS: V3 = [1, Math.max(0.08, 1 - blink), 1];
  const hair: V3[] = [[0, 0.25, -0.02], [0.13, 0.22, -0.05], [-0.13, 0.22, -0.05], [0.06, 0.22, 0.12], [-0.09, 0.22, 0.1], [0, 0.14, -0.21], [0.19, 0.12, -0.12], [-0.19, 0.12, -0.12], [0.04, 0.32, 0.02], [-0.05, 0.3, -0.08], [0.21, 0.02, -0.16], [-0.21, 0.02, -0.16]];
  const gy = goggles === 'up' ? 0.19 : 0.04;
  const gz = goggles === 'up' ? 0.235 : 0.29;
  const tilt = goggles === 'up' ? -0.6 : 0;
  return (
    <group>
      <S p={[0, 0, 0]} r={0.3} c={soot ? '#9a7a66' : SKIN} rough={0.6} />
      <S p={[0.29, 0, 0]} r={0.07} c={SKIN} />
      <S p={[-0.29, 0, 0]} r={0.07} c={SKIN} />
      {hair.map((h, i) => <S key={i} p={h} r={0.11 + (i % 3) * 0.02} c={HAIR} rough={0.7} />)}
      {[-1, 1].map((k) => (
        <group key={k} position={[0.11 * k, 0.02, 0.245]} scale={eyeS}>
          <S p={[0, 0, 0]} r={0.085} c="#ffffff" rough={0.2} />
          <S p={[0, 0, 0.06]} r={0.048} c="#3b2416" rough={0.2} />
          <S p={[0.015, 0.02, 0.1]} r={0.016} c="#ffffff" em="#ffffff" emI={1.5} />
        </group>
      ))}
      <S p={[0, -0.06, 0.3]} r={0.04} c="#e79a74" />
      <S p={[0.18, -0.08, 0.22]} r={0.05} c="#ff7d7d" op={0.45} />
      <S p={[-0.18, -0.08, 0.22]} r={0.05} c="#ff7d7d" op={0.45} />
      {mouth === 'o' ? (
        <S p={[0, -0.15, 0.27]} r={0.04} c="#5a1f1f" s={[1, 1.2, 0.5]} />
      ) : (
        <mesh position={[0, -0.13, 0.268]} rotation={[0.25, 0, Math.PI]}>
          <torusGeometry args={[mouth === 'smile' ? 0.07 : 0.06, 0.016, 8, 24, mouth === 'smile' ? Math.PI : 0.6]} />
          <meshStandardMaterial color="#5a1f1f" />
        </mesh>
      )}
      {/* goggles */}
      <mesh position={[0, gy - 0.03, 0]} rotation={[Math.PI / 2 + (goggles === 'up' ? -0.15 : 0), 0, 0]}>
        <torusGeometry args={[0.305, 0.025, 10, 48]} />
        <meshStandardMaterial color="#5b3a22" roughness={0.8} />
      </mesh>
      {[-1, 1].map((k) => (
        <group key={k} position={[0.085 * k, gy, gz]} rotation={[tilt, 0, 0]}>
          <mesh castShadow><torusGeometry args={[0.068, 0.024, 12, 32]} /><meshStandardMaterial color="#c99a3b" metalness={0.8} roughness={0.25} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.062, 0.062, 0.01, 24]} /><meshStandardMaterial color="#8fe3ff" transparent opacity={0.55} roughness={0.05} metalness={0.3} /></mesh>
        </group>
      ))}
    </group>
  );
};

const Limb: React.FC<{ len: number; r: number; c: string; end: string; endR: number; endS?: V3 }> = ({ len, r, c, end, endR, endS }) => (
  <>
    <mesh position={[0, -len / 2 - r * 0.5, 0]} castShadow>
      <capsuleGeometry args={[r, len, 8, 16]} />
      <meshStandardMaterial color={c} roughness={0.6} />
    </mesh>
    <S p={[0, -len - r * 1.6, endS ? 0.04 : 0]} r={endR} c={end} s={endS} />
  </>
);

export type BoyPose = {
  armL?: number; armR?: number; armLz?: number; armRz?: number;
  legL?: number; legR?: number; headX?: number; headY?: number; headZ?: number;
  blink?: number; mouth?: 'smile' | 'o' | 'flat'; goggles?: 'up' | 'down'; hammer?: boolean; flag?: boolean; soot?: boolean;
};

export const Boy: React.FC<BoyPose & { position?: V3; rotation?: V3; scale?: number }> = ({ position, rotation, scale = 1, armL = 0, armR = 0, armLz = 0.15, armRz = -0.15, legL = 0, legR = 0, headX = 0, headY = 0, headZ = 0, blink, mouth, goggles, hammer, flag, soot }) => (
  <group position={position} rotation={rotation} scale={scale}>
    {/* overalls body */}
    <mesh position={[0, 0.5, 0]} castShadow>
      <capsuleGeometry args={[0.2, 0.22, 10, 20]} />
      <meshStandardMaterial color="#2f6fd6" roughness={0.7} />
    </mesh>
    <S p={[0, 0.66, 0]} r={0.17} c="#ffd34d" s={[1.15, 0.6, 1]} />
    <S p={[0.09, 0.6, 0.17]} r={0.025} c="#ffd34d" rough={0.3} />
    <S p={[-0.09, 0.6, 0.17]} r={0.025} c="#ffd34d" rough={0.3} />
    <mesh position={[0, 0.5, 0.195]}><boxGeometry args={[0.16, 0.12, 0.02]} /><meshStandardMaterial color="#2a5fb8" /></mesh>
    {/* legs */}
    {[[-1, legL], [1, legR]].map(([k, a]) => (
      <group key={k} position={[0.09 * k, 0.32, 0]} rotation={[a, 0, 0]}>
        <Limb len={0.14} r={0.072} c="#2f6fd6" end="#3a2a22" endR={0.08} endS={[1, 0.7, 1.5]} />
      </group>
    ))}
    {/* arms */}
    {[[-1, armL, armLz], [1, armR, armRz]].map(([k, a, z]) => (
      <group key={k} position={[0.23 * k, 0.68, 0]} rotation={[a, 0, z]}>
        <Limb len={0.2} r={0.055} c="#ffd34d" end={SKIN} endR={0.065} />
        {hammer && k === 1 && (
          <group position={[0, -0.36, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.02, 0.02, 0.3, 10]} /><meshStandardMaterial color="#8a5a2b" /></mesh>
            <mesh position={[0, 0.27, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><boxGeometry args={[0.07, 0.18, 0.07]} /><meshStandardMaterial color="#9aa3ad" metalness={0.8} roughness={0.3} /></mesh>
          </group>
        )}
        {flag && k === 1 && <Flag position={[0, -0.36, 0]} rotation={[Math.PI, 0, 0]} pole={1.1} offset={-0.5} />}
      </group>
    ))}
    <group position={[0, 0.98, 0]} rotation={[headX, headY, headZ]}>
      <Head blink={blink} mouth={mouth} goggles={goggles} soot={soot} />
    </group>
  </group>
);

export const Flag: React.FC<{ position?: V3; rotation?: V3; pole?: number; offset?: number; wave?: number }> = ({ position, rotation, pole = 1.3, offset = 0, wave = 0 }) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 160;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#e8413a'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#ffd34d';
    g.beginPath(); g.arc(128, 80, 52, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b2416';
    g.beginPath(); g.arc(110, 68, 8, 0, Math.PI * 2); g.arc(146, 68, 8, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3b2416'; g.lineWidth = 7; g.beginPath(); g.arc(128, 84, 26, 0.2, Math.PI - 0.2); g.stroke();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, pole / 2 + offset, 0]} castShadow><cylinderGeometry args={[0.022, 0.022, pole, 10]} /><meshStandardMaterial color="#dcdcdc" metalness={0.7} roughness={0.3} /></mesh>
      <mesh position={[0, pole + offset, 0]}><sphereGeometry args={[0.04, 12, 12]} /><meshStandardMaterial color="#ffd34d" metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[0.32, pole - 0.2 + offset, 0]} rotation={[0, Math.sin(wave) * 0.25, Math.sin(wave * 1.3) * 0.04]} castShadow>
        <planeGeometry args={[0.6, 0.38]} />
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
    </group>
  );
};

export const Rocket: React.FC<{ position?: V3; rotation?: V3; scale?: number; flame?: number; t?: number; boy?: boolean; boyPose?: { headX?: number; headY?: number; blink?: number; mouth?: 'smile' | 'o' | 'flat' }; bodyY?: number; fins?: number; dome?: number; fan?: number }> = ({ position, rotation, scale = 1, flame = 0, t = 0, boy, boyPose = {}, bodyY = 0, fins = 1, dome = 1, fan = 1 }) => {
  const fl = flame * (1 + 0.12 * Math.sin(t * 2.7) + 0.08 * Math.sin(t * 5.3));
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, bodyY, 0]}>
        <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.42, 1.5, 40]} />
          <meshStandardMaterial color="#79cf86" roughness={0.18} metalness={0.05} />
        </mesh>
        <mesh position={[0, 1.08, 0]}><cylinderGeometry args={[0.428, 0.428, 0.34, 40]} /><meshStandardMaterial color="#e8413a" roughness={0.5} /></mesh>
        <mesh position={[0, 1.08, 0]}><cylinderGeometry args={[0.432, 0.432, 0.06, 40]} /><meshStandardMaterial color="#ffffff" /></mesh>
        {[0.45, 1.55].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[0, 0, 0.06]}><cylinderGeometry args={[0.437, 0.437, 0.09, 40]} /><meshStandardMaterial color="#b9bec4" metalness={0.5} roughness={0.45} /></mesh>
        ))}
        <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.25, 0.33, 0.26, 24]} /><meshStandardMaterial color="#4a4f57" metalness={0.8} roughness={0.35} /></mesh>
        {/* junk fan on the side */}
        <group position={[0.46, 0.8, 0]} scale={fan}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.06, 0.06, 0.08, 16]} /><meshStandardMaterial color="#ffd34d" /></mesh>
          <group position={[0.06, 0, 0]} rotation={[t * 0.6, 0, 0]}>
            {[0, 1, 2].map((i) => (
              <mesh key={i} rotation={[(i * Math.PI * 2) / 3, 0, 0]} position={[0, 0, 0]}>
                <boxGeometry args={[0.015, 0.34, 0.08]} /><meshStandardMaterial color="#3aa0e8" />
              </mesh>
            ))}
          </group>
        </group>
        {/* dome */}
        <group position={[0, 1.7, 0]} scale={dome}>
          <mesh><torusGeometry args={[0.42, 0.045, 12, 40]} /><meshStandardMaterial color="#f08a24" roughness={0.4} /></mesh>
          {boy && (
            <group position={[0, 0.2, 0]} scale={0.95} rotation={[boyPose.headX ?? 0, boyPose.headY ?? 0, 0]}>
              <Head goggles="down" blink={boyPose.blink} mouth={boyPose.mouth} />
            </group>
          )}
          <mesh>
            <sphereGeometry args={[0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#cdefff" transparent opacity={0.22} roughness={0.02} metalness={0.2} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.012, 0.012, 0.18, 8]} /><meshStandardMaterial color="#888" /></mesh>
          <mesh position={[0, 0.56, 0]}><sphereGeometry args={[0.04, 12, 12]} /><meshStandardMaterial color="#ff4040" emissive="#ff2020" emissiveIntensity={0.8 + 0.6 * Math.sin(t * 0.4)} /></mesh>
        </group>
      </group>
      {/* fins */}
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 3 + 0.5, 0]} scale={Math.max(0.001, fins)}>
          <mesh position={[0.5, 0.35, 0]} rotation={[0, 0, -0.25]} castShadow>
            <boxGeometry args={[0.32, 0.6, 0.06]} />
            <meshStandardMaterial color="#e8413a" roughness={0.45} />
          </mesh>
        </group>
      ))}
      {fl > 0.01 && (
        <group position={[0, 0, 0]}>
          <mesh position={[0, -0.75 * fl, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.3, 1.5 * fl, 24, 1, true]} />
            <meshBasicMaterial color="#ff7a1a" transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh position={[0, -0.45 * fl, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.17, 0.9 * fl, 20, 1, true]} />
            <meshBasicMaterial color="#fff2a0" transparent opacity={0.95} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <pointLight position={[0, -0.5, 0]} color="#ff9a3c" intensity={25 * fl} distance={14} decay={1.6} />
        </group>
      )}
    </group>
  );
};

export const Puffs: React.FC<{ f: number; start: number; dur?: number; n?: number; origin: V3; spread?: number; size?: number; color?: string; seed?: number; rise?: number; glow?: string }> = ({ f, start, dur = 40, n = 12, origin, spread = 1.5, size = 0.4, color = '#cfcfcf', seed = 1, rise = 0.3, glow }) => {
  const parts = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, () => ({ a: r() * Math.PI * 2, d: 0.5 + r() * 0.5, s: 0.6 + r() * 0.8, delay: r() * dur * 0.3, up: r() }));
  }, [n, seed, dur]);
  return (
    <group position={origin}>
      {parts.map((p, i) => {
        const t = (f - start - p.delay) / dur;
        if (t < 0 || t > 1) return null;
        const e = 1 - Math.pow(1 - t, 3);
        return (
          <mesh key={i} position={[Math.cos(p.a) * spread * p.d * e, rise * p.up * e * 3, Math.sin(p.a) * spread * p.d * e]} scale={size * p.s * (0.4 + e)}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={color} roughness={1} transparent opacity={0.9 * (1 - t)} depthWrite={false} emissive={glow ?? '#000'} emissiveIntensity={glow ? 0.45 * (1 - t) : 0} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Stars: React.FC<{ n?: number; r?: number; seed?: number; position?: V3; size?: number }> = ({ n = 900, r = 200, seed = 7, position, size = 2.6 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const rr = rng(seed);
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rr() * 2 - 1, th = rr() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      arr[i * 3] = r * s * Math.cos(th); arr[i * 3 + 1] = r * u; arr[i * 3 + 2] = r * s * Math.sin(th);
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [n, r, seed]);
  return (
    <points geometry={geo} position={position}>
      <pointsMaterial color="#ffffff" size={size} sizeAttenuation={false} fog={false} transparent opacity={0.95} />
    </points>
  );
};

export const MoonBall: React.FC<{ position: V3; r: number; glow?: number }> = ({ position, r, glow = 0.9 }) => {
  const craters = useMemo(() => {
    const rr = rng(3);
    return Array.from({ length: 14 }, () => {
      const th = (rr() - 0.5) * 2.4, ph = (rr() - 0.5) * 2.0;
      return { p: [Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)] as V3, s: 0.08 + rr() * 0.16 };
    });
  }, []);
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[r, 64, 48]} />
        <meshStandardMaterial color="#efe7cf" emissive="#f6e7b5" emissiveIntensity={glow} roughness={1} fog={false} />
      </mesh>
      {craters.map((c, i) => (
        <mesh key={i} position={[c.p[0] * r * 0.985, c.p[1] * r * 0.985, c.p[2] * r * 0.985]} scale={r * c.s}>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color="#cfc4a4" emissive="#d9c995" emissiveIntensity={glow * 0.75} roughness={1} fog={false} />
        </mesh>
      ))}
      <mesh scale={1.35}>
        <sphereGeometry args={[r, 32, 24]} />
        <meshBasicMaterial color="#fff1c2" transparent opacity={0.1} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh scale={1.8}>
        <sphereGeometry args={[r, 32, 24]} />
        <meshBasicMaterial color="#ffe9a8" transparent opacity={0.05} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
};

export const Earth: React.FC<{ position: V3; r: number; spin?: number }> = ({ position, r, spin = 0 }) => {
  const land = useMemo(() => {
    const rr = rng(11);
    return Array.from({ length: 22 }, (_, i) => {
      const th = rr() * Math.PI * 2, ph = (rr() - 0.5) * 2.2;
      return { p: [Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)] as V3, s: 0.15 + rr() * 0.25, cloud: i % 3 === 0 };
    });
  }, []);
  return (
    <group position={position}>
      <group rotation={[0.3, spin, 0.2]}>
        <mesh><sphereGeometry args={[r, 64, 48]} /><meshStandardMaterial color="#2a74de" roughness={0.35} emissive="#0b2a66" emissiveIntensity={0.6} fog={false} /></mesh>
        {land.map((l, i) => (
          <mesh key={i} position={[l.p[0] * r * (l.cloud ? 1.02 : 0.95), l.p[1] * r * (l.cloud ? 1.02 : 0.95), l.p[2] * r * (l.cloud ? 1.02 : 0.95)]} scale={[r * l.s, r * l.s * 0.6, r * l.s]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial color={l.cloud ? '#ffffff' : '#4fbf5a'} roughness={0.9} emissive={l.cloud ? '#666' : '#123d16'} emissiveIntensity={0.5} fog={false} transparent={l.cloud} opacity={l.cloud ? 0.85 : 1} />
          </mesh>
        ))}
      </group>
      <mesh scale={1.12}><sphereGeometry args={[r, 32, 24]} /><meshBasicMaterial color="#7fc3ff" transparent opacity={0.18} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    </group>
  );
};

export const Cloud: React.FC<{ position: V3; scale?: number; seed?: number; color?: string; op?: number }> = ({ position, scale = 1, seed = 1, color = '#ffffff', op = 1 }) => {
  const balls = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 7 }, (_, i) => ({ p: [(i - 3) * 0.7 + r() * 0.3, r() * 0.5 + (i > 1 && i < 5 ? 0.4 : 0), r() * 0.6 - 0.3] as V3, s: 0.6 + r() * 0.6 + (i > 1 && i < 5 ? 0.3 : 0) }));
  }, [seed]);
  return (
    <group position={position} scale={scale}>
      {balls.map((b, i) => (
        <mesh key={i} position={b.p} scale={b.s}>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color={color} roughness={1} transparent={op < 1} opacity={op} />
        </mesh>
      ))}
    </group>
  );
};

export const House: React.FC<{ position?: V3; scale?: number; wall?: string; roof?: string; lit?: boolean; rotY?: number }> = ({ position, scale = 1, wall = '#b0644a', roof = '#5a3a6e', lit = true, rotY = 0 }) => (
  <group position={position} scale={scale} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.25, 0]} castShadow receiveShadow><boxGeometry args={[4, 2.5, 3]} /><meshStandardMaterial color={wall} roughness={0.8} /></mesh>
    <mesh position={[0, 3.4, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
      <cylinderGeometry args={[1.8, 1.8, 4.4, 3, 1, false, Math.PI / 2]} />
      <meshStandardMaterial color={roof} roughness={0.7} flatShading />
    </mesh>
    <mesh position={[1.2, 4.3, -0.6]} castShadow><boxGeometry args={[0.45, 1.2, 0.45]} /><meshStandardMaterial color="#7a3d2c" /></mesh>
    {[[-1, 1.5], [1, 1.5]].map(([x, y], i) => (
      <mesh key={i} position={[x, y, 1.51]}><planeGeometry args={[0.7, 0.8]} /><meshStandardMaterial color={lit ? '#ffd27a' : '#2a2a40'} emissive={lit ? '#ffb347' : '#000'} emissiveIntensity={lit ? 1.4 : 0} /></mesh>
    ))}
    {[[-1, 1.5], [1, 1.5]].map(([x, y], i) => (
      <mesh key={'b' + i} position={[x, y, -1.51]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.7, 0.8]} /><meshStandardMaterial color={lit ? '#ffd27a' : '#2a2a40'} emissive={lit ? '#ffb347' : '#000'} emissiveIntensity={lit ? 1.2 : 0} /></mesh>
    ))}
    <mesh position={[0, 0.7, 1.51]}><planeGeometry args={[0.8, 1.4]} /><meshStandardMaterial color="#5b3a22" /></mesh>
  </group>
);
