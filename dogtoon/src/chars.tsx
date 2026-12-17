import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Box, Cap, Cyl, NOW, Sph, T, V3, flatMat, outlineMat } from './toon';

const INK = '#141018';
const HEAD = '#f7f2e8';

export type Mouth = 'smile' | 'frown' | 'o' | 'line' | 'laugh' | 'grin';
export type Brow = 'flat' | 'up' | 'angry' | 'sad';
export type Hat = 'aviator' | 'bowler' | 'flat' | 'beanie' | 'hair' | 'none';

export type CharProps = {
  position?: V3; rotY?: number; body?: string; hat?: Hat; hatColor?: string;
  mouth?: Mouth; brow?: Brow; blink?: number; lookX?: number; lookY?: number;
  armL?: [number, number]; armR?: [number, number]; legL?: number; legR?: number;
  headX?: number; headY?: number; headZ?: number; goggles?: 'up' | 'down'; soot?: number;
  hammer?: boolean; flag?: number; umbrella?: boolean; bob?: number; scale?: number; sit?: boolean; pack?: string; scarf?: string; lean?: number;
};

/* face elements are flat black shapes laid on the head sphere (r = 0.3) */
export const onHead = (x: number, y: number, r = 0.3, lift = 0.004): { p: V3; r: V3 } => {
  const z = Math.sqrt(Math.max(0.0001, r * r - x * x - y * y));
  const n = new THREE.Vector3(x, y, z).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  const e = new THREE.Euler().setFromQuaternion(q);
  return { p: [n.x * (r + lift), n.y * (r + lift), n.z * (r + lift)], r: [e.x, e.y, e.z] };
};

export const Flat: React.FC<{ at: { p: V3; r: V3 }; children: React.ReactNode; rz?: number; s?: V3; c?: string }> = ({ at, children, rz = 0, s, c = INK }) => (
  <group position={at.p} rotation={at.r}>
    <mesh rotation={[0, 0, rz]} scale={s}>
      {children}
      <primitive object={flatMat(c)} attach="material" />
    </mesh>
  </group>
);

export const Face: React.FC<{ mouth?: Mouth; brow?: Brow; blink?: number; lookX?: number; lookY?: number; soot?: number }> = ({ mouth = 'line', brow = 'flat', blink = 0, lookX = 0, lookY = 0, soot = 0 }) => {
  const ex = 0.085, ey = 0.035;
  const bAng = { flat: 0, up: 0.12, angry: -0.38, sad: -0.4 }[brow];
  const bY = { flat: 0.115, up: 0.14, angry: 0.1, sad: 0.115 }[brow];
  const eyeS: V3 = [1, Math.max(0.12, 1 - blink), 1];
  return (
    <group>
      {[-1, 1].map((k) => (
        <React.Fragment key={k}>
          <Flat at={onHead(k * ex + lookX * 0.02, ey + lookY * 0.02)} s={eyeS}><circleGeometry args={[0.024, 20]} /></Flat>
          <Flat at={onHead(k * 0.088, bY)} rz={k * bAng}><planeGeometry args={[0.085, 0.017]} /></Flat>
        </React.Fragment>
      ))}
      {mouth === 'line' && <Flat at={onHead(0, -0.095)}><planeGeometry args={[0.07, 0.014]} /></Flat>}
      {(mouth === 'smile' || mouth === 'frown') && (
        <Flat at={onHead(0, mouth === 'smile' ? -0.075 : -0.115)} rz={mouth === 'smile' ? Math.PI : 0}>
          <ringGeometry args={[0.04, 0.054, 24, 1, 0.35, Math.PI - 0.7]} />
        </Flat>
      )}
      {mouth === 'o' && <Flat at={onHead(0, -0.1)} s={[0.8, 1.15, 1]}><circleGeometry args={[0.035, 20]} /></Flat>}
      {(mouth === 'laugh' || mouth === 'grin') && (
        <>
          <Flat at={onHead(0, -0.08)} rz={Math.PI}><circleGeometry args={[mouth === 'laugh' ? 0.065 : 0.05, 24, 0, Math.PI]} /></Flat>
          {mouth === 'laugh' && <Flat at={onHead(0, -0.112, 0.3, 0.006)} c="#e25a6a" s={[1.3, 0.6, 1]}><circleGeometry args={[0.025, 16]} /></Flat>}
        </>
      )}
      {soot > 0 && [[-0.12, -0.07, 0.032], [0.11, 0.07, 0.026], [0.02, -0.17, 0.022], [0.15, -0.1, 0.02]].map(([x, y, r], i) => (
        <Flat key={i} at={onHead(x, y, 0.3, 0.002)} c="#4a4550" s={[1.4, 0.8, 1]}><circleGeometry args={[r * soot, 16]} /></Flat>
      ))}
    </group>
  );
};

const HatM: React.FC<{ hat: Hat; c?: string; goggles?: 'up' | 'down' }> = ({ hat, c, goggles = 'up' }) => {
  const stripes = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32;
    const g = cv.getContext('2d')!;
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#ffffff' : (c ?? '#e8413a'); g.fillRect(i * 16, 0, 16, 32); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [c]);
  if (hat === 'aviator') {
    const gy = goggles === 'up' ? 0.17 : 0.035, gz = goggles === 'up' ? 0.235 : 0.27, tilt = goggles === 'up' ? -0.65 : 0;
    return (
      <group>
        <T recv={false} g={<sphereGeometry args={[0.315, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} />} c={c ?? '#8a5530'} p={[0, 0.0, 0]} ol={0.012} />
        <T recv={false} g={Sph(0.08)} c={c ?? '#8a5530'} p={[0.27, -0.06, 0]} s={[0.5, 1.1, 1]} ol={0.01} />
        <T recv={false} g={Sph(0.08)} c={c ?? '#8a5530'} p={[-0.27, -0.06, 0]} s={[0.5, 1.1, 1]} ol={0.01} />
        <T recv={false} g={<torusGeometry args={[0.305, 0.022, 10, 48]} />} c="#5b3a22" p={[0, gy - 0.02, 0]} r={[Math.PI / 2 + (goggles === 'up' ? -0.2 : 0), 0, 0]} ol={0} />
        {[-1, 1].map((k) => (
          <group key={k} position={[0.085 * k, gy, gz]} rotation={[tilt, 0, 0]}>
            <T recv={false} g={<torusGeometry args={[0.062, 0.02, 12, 32]} />} c="#e0aa3e" ol={0.008} />
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.056, 0.056, 0.01, 24]} /><primitive object={flatMat('#8fe3ff', 0.8)} attach="material" /></mesh>
          </group>
        ))}
      </group>
    );
  }
  if (hat === 'bowler') return (
    <group position={[0, 0.17, 0]}>
      <T recv={false} g={<sphereGeometry args={[0.24, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />} c={c ?? '#2b2b33'} p={[0, 0.02, 0]} ol={0.012} />
      <T recv={false} g={Cyl(0.36, 0.36, 0.03, 32)} c={c ?? '#2b2b33'} p={[0, 0.02, 0]} ol={0.01} />
    </group>
  );
  if (hat === 'flat') return (
    <group position={[0, 0.2, 0]} rotation={[0.12, 0, 0]}>
      <mesh castShadow><cylinderGeometry args={[0.3, 0.32, 0.12, 32]} /><meshToonMaterial map={stripes} /></mesh>
      <mesh><cylinderGeometry args={[0.3, 0.32, 0.12, 32]} /><primitive object={outlineMat(0.012)} attach="material" /></mesh>
      <T recv={false} g={Box(0.34, 0.025, 0.16)} c={c ?? '#e8413a'} p={[0, -0.04, 0.3]} r={[0.25, 0, 0]} ol={0.01} />
    </group>
  );
  if (hat === 'beanie') return (
    <group position={[0, 0.06, 0]}>
      <T recv={false} g={<sphereGeometry args={[0.315, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />} c={c ?? '#ffd34d'} ol={0.012} />
      <T recv={false} g={Sph(0.07)} c="#ffffff" p={[0, 0.31, 0]} ol={0.01} />
    </group>
  );
  if (hat === 'hair') return (
    <T recv={false} g={<sphereGeometry args={[0.31, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4]} />} c={c ?? '#6b3d22'} p={[0, 0.015, -0.02]} r={[-0.35, 0, 0]} ol={0.012} />
  );
  return null;
};

export const FlagM: React.FC<{ wave?: number; pole?: number }> = ({ wave = 0, pole = 1.2 }) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#e8413a'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(128, 80, 50, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#141018'; g.beginPath(); g.arc(110, 68, 8, 0, 7); g.arc(146, 68, 8, 0, 7); g.fill();
    g.strokeStyle = '#141018'; g.lineWidth = 7; g.beginPath(); g.arc(128, 84, 24, 0.2, Math.PI - 0.2); g.stroke();
    g.lineWidth = 12; g.strokeRect(0, 0, 256, 160);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group>
      <T recv={false} g={Cyl(0.02, 0.02, pole, 10)} c="#e8e8e8" p={[0, pole / 2, 0]} ol={0.01} />
      <T recv={false} g={Sph(0.04)} c="#ffd34d" p={[0, pole, 0]} ol={0.01} />
      <mesh position={[0.3, pole - 0.2, 0]} rotation={[0, Math.sin(wave) * 0.25, Math.sin(wave * 1.3) * 0.04]} castShadow>
        <planeGeometry args={[0.56, 0.36]} />
        <meshToonMaterial map={tex} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

const Limb: React.FC<{ len: number; hand: 'ball' | 'foot' }> = ({ len, hand }) => (
  <>
    <T recv={false} g={Cyl(0.022, 0.022, len, 10)} c={INK} p={[0, -len / 2, 0]} ol={0} />
    {hand === 'ball'
      ? <T recv={false} g={Sph(0.045)} c={INK} p={[0, -len, 0]} ol={0} />
      : <T recv={false} g={Sph(0.06)} c={INK} p={[0, -len, 0.03]} s={[1, 0.65, 1.5]} ol={0} />}
  </>
);

export const Char: React.FC<CharProps> = (props) => {
  /* idle life: breathing, sway, auto-blinks, drifting arms — every character, every shot */
  const t = NOW.t;
  const sd = ((props.position?.[0] ?? 0) * 13.7 + (props.position?.[2] ?? 0) * 7.3 + (props.body?.length ?? 0)) % 6.28;
  const br = Math.sin(t * 2.3 + sd) * 0.012;
  const ph = ((t + sd * 0.53) % 3.3 + 3.3) % 3.3;
  const autoBlink = Math.max(0, 1 - Math.abs(ph - 0.08) / 0.07);
  const p: CharProps = {
    ...props,
    blink: Math.max(props.blink ?? 0, autoBlink),
    headX: (props.headX ?? 0) + Math.sin(t * 1.1 + sd) * 0.025,
    headY: (props.headY ?? 0) + Math.sin(t * 0.7 + sd * 2) * 0.05,
    headZ: (props.headZ ?? 0) + Math.sin(t * 0.9 + sd) * 0.035,
    armL: [(props.armL ?? [0, 0.25])[0] + Math.sin(t * 1.6 + sd) * 0.04, (props.armL ?? [0, 0.25])[1] + Math.sin(t * 1.9 + sd) * 0.03],
    armR: [(props.armR ?? [0, -0.25])[0] + Math.sin(t * 1.5 + sd + 1) * 0.04, (props.armR ?? [0, -0.25])[1] - Math.sin(t * 1.8 + sd) * 0.03],
  };
  return <CharBody {...p} breath={br} />;
};

const CharBody: React.FC<CharProps & { breath: number }> = ({ position, rotY = 0, body = '#f08a3c', hat = 'none', hatColor, mouth, brow, blink, lookX, lookY, armL = [0, 0.25], armR = [0, -0.25], legL = 0, legR = 0, headX = 0, headY = 0, headZ = 0, goggles, soot = 0, hammer, flag, umbrella, bob = 0, scale = 1, sit, breath, pack, scarf, lean = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]} scale={scale}>
    <group position={[0, bob, 0]} rotation={[lean, 0, 0]}>
      {pack && <T recv={false} g={Box(0.3, 0.36, 0.16)} c={pack} p={[0, 0.95, -0.24]} ol={0.012} />}
      {pack && <T recv={false} g={Box(0.22, 0.14, 0.06)} c={pack} p={[0, 0.86, -0.34]} ol={0.008} />}
      {scarf && <T recv={false} g={<torusGeometry args={[0.17, 0.06, 12, 28]} />} c={scarf} p={[0, 1.2, 0]} r={[Math.PI / 2, 0, 0]} ol={0.01} />}
      {scarf && <T recv={false} g={Box(0.09, 0.26, 0.04)} c={scarf} p={[0.08, 1.06, 0.17]} r={[0.2, 0, 0.15]} ol={0.008} />}
      {/* legs */}
      {[[-1, legL], [1, legR]].map(([k, a]) => (
        <group key={k} position={[0.085 * k, 0.6, 0]} rotation={[sit ? -1.45 : a, 0, 0]}>
          <Limb len={sit ? 0.32 : 0.55} hand="foot" />
          {sit && <group position={[0, -0.32, 0]} rotation={[1.45, 0, 0]}><Limb len={0.3} hand="foot" /></group>}
        </group>
      ))}
      {/* bean body */}
      <T recv={false} g={Cap(0.21, 0.36)} c={body} p={[0, 0.86, 0]} s={[1 - breath * 0.5, 1 + breath, 0.82 - breath * 0.4]} ol={0.014} />
      <T recv={false} g={Box(0.11, 0.08, 0.02)} c="#ffffff" p={[0, 1.15, 0.155]} r={[-0.45, 0, 0]} ol={0.006} />
      <T recv={false} g={Box(0.035, 0.11, 0.02)} c="#e8413a" p={[0, 1.07, 0.172]} r={[-0.2, 0, 0]} ol={0.005} />
      {[0.96, 0.84, 0.72].map((y) => <T key={y} g={Sph(0.018, 12, 10)} c="#ffd34d" p={[0.06, y, 0.17]} ol={0.004} />)}
      {/* arms */}
      {[[-1, armL], [1, armR]].map(([k, a]: any) => (
        <group key={k} position={[0.2 * k, 1.07, 0]} rotation={[a[0], 0, a[1]]}>
          <Limb len={0.46} hand="ball" />
          {k === 1 && hammer && (
            <group position={[0, -0.47, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <T recv={false} g={Cyl(0.018, 0.018, 0.3, 10)} c="#a0682e" p={[0, 0.12, 0]} ol={0.008} />
              <T recv={false} g={Box(0.07, 0.17, 0.07)} c="#a9b2bc" p={[0, 0.27, 0]} r={[0, 0, Math.PI / 2]} ol={0.01} />
            </group>
          )}
          {k === 1 && flag !== undefined && <group position={[0, -0.47, 0]} rotation={[Math.PI, 0, 0]}><group position={[0, -0.45, 0]}><FlagM wave={flag} pole={1.1} /></group></group>}
          {k === 1 && umbrella && (
            <group position={[0, -0.5, 0]} rotation={[Math.PI, 0, 0]}>
              <T recv={false} g={Cyl(0.015, 0.015, 0.7, 8)} c="#333" p={[0, 0.3, 0]} ol={0.006} />
              <T recv={false} g={<coneGeometry args={[0.42, 0.22, 8, 1, false]} />} c="#e8413a" p={[0, 0.7, 0]} ol={0.012} />
            </group>
          )}
        </group>
      ))}
      {/* head */}
      <group position={[0, 1.5 + breath * 0.6, 0]} rotation={[headX, headY, headZ]}>
        <T recv={false} g={Sph(0.3)} c={HEAD} ol={0.016} />
        <Face mouth={mouth} brow={brow} blink={blink} lookX={lookX} lookY={lookY} soot={soot} />
        <HatM hat={hat} c={hatColor} goggles={goggles} />
      </group>
    </group>
  </group>
);
