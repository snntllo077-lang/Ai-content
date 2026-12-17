import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Flat, onHead } from './chars';
import { rng } from './lib';
import { Box, Cap, Cyl, NOW, Sph, T, V3, flatMat } from './toon';

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const lerpC = (a: string, b: string, u: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), u).getHexString();

/* ======================= DOG ======================= */
export type DogPose = 'stand' | 'sit' | 'lie' | 'run' | 'walk';
export type DogProps = {
  position?: V3; rotY?: number; pose?: DogPose; ph?: number; wag?: number; headX?: number; headY?: number; headZ?: number;
  ears?: number; mouth?: 'smile' | 'tongue' | 'line' | 'sad' | 'eat'; blink?: number; grey?: number; scarf?: boolean | number; lookX?: number; lookY?: number;
  brow?: 'flat' | 'sad' | 'up'; thin?: number; jump?: number; scale?: number; wet?: number;
};
const DOG = '#e0a05a', SNOUT = '#f7dfb6', OLD = '#b9b2a8', OLDS = '#ece8e2', INK = '#141018';

const DogLeg: React.FC<{ p: V3; a: number; len?: number; bend?: number; c: string }> = ({ p, a, len = 0.3, bend = 0, c }) => (
  <group position={p} rotation={[a, 0, 0]}>
    <T recv={false} g={Cyl(0.045, 0.035, len * 0.45, 10)} c={c} p={[0, -len * 0.18, 0]} ol={0.008} />
    <group position={[0, -len * 0.4, 0]} rotation={[bend, 0, 0]}>
      <T recv={false} g={Cyl(0.02, 0.02, len * 0.6, 8)} c={INK} p={[0, -len * 0.3, 0]} ol={0} />
      <T recv={false} g={Sph(0.04, 12, 10)} c={INK} p={[0, -len * 0.6, 0.02]} s={[1, 0.6, 1.4]} ol={0} />
    </group>
  </group>
);

export const Dog: React.FC<DogProps> = (props) => {
  const t = NOW.t;
  const sd = ((props.position?.[0] ?? 0) * 3.1 + (props.position?.[2] ?? 0) * 1.7) % 6.28;
  const { position, rotY = 0, pose = 'stand', ph = t * 9, wag = 0, headX = 0, headY = 0, headZ = 0, ears = 0, mouth = 'smile', grey = 0, scarf, lookX = 0, lookY = 0, brow = 'flat', thin = 0, jump = 0, scale = 0.78, wet = 0 } = props;
  const blinkAuto = Math.max(0, 1 - Math.abs((((t + sd) % 3.7) + 3.7) % 3.7 - 0.1) / 0.08);
  const blink = Math.max(props.blink ?? 0, blinkAuto);
  const fur = lerpC(DOG, OLD, grey), sn = lerpC(SNOUT, OLDS, grey);
  const breath = Math.sin(t * (pose === 'run' ? 14 : 2.6) + sd) * 0.012;
  // pose table
  let bodyY = 0.42, bodyRX = 0, headP: V3 = [0, 0.66, 0.27], legs: number[] = [0, 0, 0, 0], bend = [0, 0, 0, 0], bob = 0, rearLen = 0.3, frontLen = 0.3;
  if (pose === 'sit') { bodyY = 0.36; bodyRX = -0.75; headP = [0, 0.8, 0.2]; legs = [0.72, 0.72, -0.85, -0.85]; bend = [0, 0, 1.6, 1.6]; rearLen = 0.3; frontLen = 0.36; }
  if (pose === 'lie') { bodyY = 0.17; headP = [0, 0.3, 0.33]; legs = [-1.45, -1.45, -1.4, -1.4]; bend = [0, 0, 0, 0]; }
  if (pose === 'run') {
    const s = Math.sin(ph), c = Math.cos(ph);
    legs = [s * 0.9, s * 0.75, -s * 0.9, -s * 0.75]; bend = [Math.max(0, -c) * 0.8, Math.max(0, -c) * 0.8, Math.max(0, c) * 0.6, Math.max(0, c) * 0.6];
    bob = Math.abs(c) * 0.07; bodyRX = s * 0.1;
  }
  if (pose === 'walk') { const s = Math.sin(ph); legs = [s * 0.45, -s * 0.45, -s * 0.45, s * 0.45]; bob = Math.abs(Math.cos(ph)) * 0.02; }
  const flap = pose === 'run' ? 0.9 : 0;
  const tailA = Math.sin(t * 17 + sd) * wag * 0.8;
  const eyeS: V3 = [1, Math.max(0.12, 1 - blink), 1];
  const bA = { flat: 0, sad: -0.45, up: 0.15 }[brow];
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <group position={[0, bob + jump, 0]}>
        <group position={[0, bodyY, 0]} rotation={[bodyRX, 0, 0]}>
          {/* body */}
          <T recv={false} g={Cap(0.16 - thin * 0.03, 0.34)} c={fur} r={[Math.PI / 2, 0, 0]} s={[1 + breath, 1, 1 + breath]} ol={0.014} />
          <T recv={false} g={Sph(0.13, 18, 14)} c={sn} p={[0, -0.05, 0.12]} s={[0.9, 0.7, 1]} ol={0} />
          {/* legs: FL FR RL RR */}
          <DogLeg p={[-0.085, -0.06, 0.17]} a={legs[0]} bend={bend[0]} len={frontLen} c={fur} />
          <DogLeg p={[0.085, -0.06, 0.17]} a={legs[1]} bend={bend[1]} len={frontLen} c={fur} />
          <DogLeg p={[-0.09, -0.06, -0.17]} a={legs[2]} bend={bend[2]} len={rearLen} c={fur} />
          <DogLeg p={[0.09, -0.06, -0.17]} a={legs[3]} bend={bend[3]} len={rearLen} c={fur} />
          {/* tail */}
          <group position={[0, 0.06, -0.3]} rotation={[(pose === 'lie' ? -1.45 : -0.9) - wag * 0.25, 0, tailA]}>
            <T recv={false} g={Cyl(0.03, 0.018, 0.24, 8)} c={fur} p={[0, 0.11, 0]} ol={0.008} />
            <T recv={false} g={Sph(0.03, 10, 8)} c={sn} p={[0, 0.23, 0]} ol={0.006} />
          </group>
        </group>
        {/* scarf */}
        {scarf ? (
          <group position={pose === 'lie' ? [0, 0.27, 0.22] : pose === 'sit' ? [0, 0.62, 0.17] : [0, 0.55, 0.22]} rotation={[pose === 'sit' ? 1.0 : 1.25, 0, 0]} scale={typeof scarf === 'number' ? Math.max(0.001, scarf) : 1}>
            <T recv={false} g={<torusGeometry args={[0.12, 0.04, 10, 24]} />} c={lerpC('#e8413a', '#b8524a', grey * 0.6)} ol={0.009} />
            <T recv={false} g={Box(0.07, 0.04, 0.2)} c={lerpC('#e8413a', '#b8524a', grey * 0.6)} p={[0.05, -0.02, -0.17]} r={[0.5, 0.3, 0]} ol={0.007} />
          </group>
        ) : null}
        {/* head */}
        <group position={headP} rotation={[headX + (pose === 'run' ? 0.15 : 0), headY, headZ]}>
          <group scale={0.2 / 0.3}>
            <T recv={false} g={Sph(0.3, 28, 20)} c={fur} ol={0.02} />
            {/* eyes + brows */}
            {[-1, 1].map((k) => (
              <React.Fragment key={k}>
                <Flat at={onHead(k * 0.1 + lookX * 0.025, 0.07 + lookY * 0.02)} s={eyeS}><circleGeometry args={[0.034, 20]} /></Flat>
                <Flat at={onHead(k * 0.1 + lookX * 0.025 + 0.012, 0.085 + lookY * 0.02, 0.3, 0.006)} c="#ffffff" s={[1, blink > 0.5 ? 0.01 : 1, 1]}><circleGeometry args={[0.009, 10]} /></Flat>
                <Flat at={onHead(k * 0.1, 0.16)} rz={k * bA}><planeGeometry args={[0.08, 0.018]} /></Flat>
              </React.Fragment>
            ))}
            {/* snout */}
            <T recv={false} g={Sph(0.13, 20, 16)} c={sn} p={[0, -0.08, 0.24]} s={[1.15, 0.85, 1]} ol={0.012} />
            <T recv={false} g={Sph(0.05, 14, 10)} c={INK} p={[0, -0.03, 0.36]} s={[1.3, 0.9, 1]} ol={0} />
            {mouth === 'tongue' && <T recv={false} g={Sph(0.05, 12, 10)} c="#f0708a" p={[0, -0.18, 0.31]} s={[1, 1.4, 0.5]} ol={0.006} />}
            {(mouth === 'smile' || mouth === 'tongue' || mouth === 'eat') && (
              <mesh position={[0, -0.12, 0.355]} rotation={[0.3, 0, Math.PI]}><ringGeometry args={[0.035, 0.048, 20, 1, 0.3, Math.PI - 0.6]} /><primitive object={flatMat(INK)} attach="material" /></mesh>
            )}
            {mouth === 'sad' && <mesh position={[0, -0.15, 0.34]} rotation={[0.3, 0, 0]}><ringGeometry args={[0.03, 0.042, 20, 1, 0.4, Math.PI - 0.8]} /><primitive object={flatMat(INK)} attach="material" /></mesh>}
            {/* ears */}
            {[-1, 1].map((k) => (
              <group key={k} position={[k * 0.22, 0.12, -0.02]} rotation={[-flap * 0.8, 0, k * (0.25 + ears * 0.6 + flap * 0.3) + Math.sin(t * 3 + k) * 0.03]}>
                <T recv={false} g={Sph(0.12, 16, 12)} c={lerpC('#a8662e', '#8f8a84', grey)} p={[k * 0.04, -0.12, 0]} s={[0.45, 1.25, 0.85]} ol={0.01} />
              </group>
            ))}
            {grey > 0.5 && [-1, 1].map((k) => <Flat key={'g' + k} at={onHead(k * 0.1, 0.19, 0.3, 0.005)} c="#ffffff" rz={k * bA}><planeGeometry args={[0.09, 0.03]} /></Flat>)}
          </group>
        </group>
        {wet > 0 && <T recv={false} g={Sph(0.02)} c="#bfe0ff" p={[0.1, 0.6 - ((t * 1.5) % 1) * 0.4, 0.25]} ol={0} shadow={false} />}
      </group>
    </group>
  );
};

/* ======================= props ======================= */
export const Sandwich: React.FC<{ position: V3; rot?: V3; half?: number; split?: number; s?: number }> = ({ position, rot, split = 0, s = 1 }) => {
  const halfM = (k: number) => (
    <group position={[k * (0.06 + split * 0.12), 0, 0]} rotation={[0, 0, k * split * 0.3]}>
      <T recv={false} g={Box(0.12, 0.035, 0.16)} c="#f2d29a" p={[0, 0.045, 0]} ol={0.008} />
      <T recv={false} g={Box(0.125, 0.02, 0.165)} c="#6cc04a" p={[0, 0.018, 0]} ol={0.006} />
      <T recv={false} g={Box(0.12, 0.018, 0.155)} c="#f08aa0" p={[0, 0.0, 0]} ol={0.006} />
      <T recv={false} g={Box(0.12, 0.035, 0.16)} c="#f2d29a" p={[0, -0.03, 0]} ol={0.008} />
    </group>
  );
  return <group position={position} rotation={rot} scale={s}>{halfM(-1)}{halfM(1)}</group>;
};
/** one half only */
export const HalfSandwich: React.FC<{ position: V3; rot?: V3; s?: number }> = ({ position, rot, s = 1 }) => (
  <group position={position} rotation={rot} scale={s}>
    <T recv={false} g={Box(0.12, 0.035, 0.16)} c="#f2d29a" p={[0, 0.045, 0]} ol={0.008} />
    <T recv={false} g={Box(0.125, 0.02, 0.165)} c="#6cc04a" p={[0, 0.018, 0]} ol={0.006} />
    <T recv={false} g={Box(0.12, 0.018, 0.155)} c="#f08aa0" p={[0, 0.0, 0]} ol={0.006} />
    <T recv={false} g={Box(0.12, 0.035, 0.16)} c="#f2d29a" p={[0, -0.03, 0]} ol={0.008} />
  </group>
);

export const Umbrella: React.FC<{ position: V3; rot?: V3; c?: string; s?: number }> = ({ position, rot, c = '#ffd34d', s = 1 }) => (
  <group position={position} rotation={rot} scale={s}>
    <T recv={false} g={Cyl(0.015, 0.015, 1.0, 8)} c="#333" p={[0, 0.5, 0]} ol={0.006} />
    <T recv={false} g={<coneGeometry args={[0.62, 0.3, 10, 1, false]} />} c={c} p={[0, 1.05, 0]} ol={0.014} />
    <T recv={false} g={Sph(0.03)} c="#333" p={[0, 1.22, 0]} ol={0} />
  </group>
);

export const Car: React.FC<{ position: V3; rotY?: number; wheel?: number; c?: string; children?: React.ReactNode }> = ({ position, rotY = 0, wheel = 0, c = '#5b8fd6', children }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <T g={Box(2.6, 0.5, 1.2)} c={c} p={[0, 0.5, 0]} ol={0.02} />
    <T g={Box(1.75, 0.08, 1.15)} c={c} p={[-0.25, 1.22, 0]} ol={0.015} />
    {[[-1.07, 1], [-1.07, -1], [0.57, 1], [0.57, -1], [-0.25, 1], [-0.25, -1]].map(([x, z], i) => <T key={'p' + i} g={Box(0.08, 0.46, 0.06)} c={c} p={[x, 0.98, z * 0.54]} ol={0.008} />)}
    {[-1, 1].map((k) => <T key={k} g={Box(1.5, 0.36, 0.02)} c="#bfe6ff" p={[-0.25, 1.0, k * 0.555]} ol={0.006} shadow={false} flat op={0.15} />)}
    <T g={Box(0.02, 0.36, 0.95)} c="#bfe6ff" p={[-1.105, 1.0, 0]} ol={0} shadow={false} flat op={0.15} />
    <T g={Box(0.02, 0.32, 0.95)} c="#bfe6ff" p={[0.605, 1.0, 0]} ol={0.006} shadow={false} />
    {/* roof boxes */}
    <T g={Box(0.6, 0.4, 0.6)} c="#c99a5e" p={[-0.6, 1.45, 0.05]} r={[0, 0.1, 0]} ol={0.012} />
    <T g={Box(0.5, 0.32, 0.5)} c="#d8aa6a" p={[0.05, 1.41, -0.1]} r={[0, -0.15, 0]} ol={0.012} />
    <T g={Box(0.42, 0.28, 0.42)} c="#c99a5e" p={[-0.55, 1.79, 0.0]} r={[0, -0.3, 0]} ol={0.012} />
    <T g={Box(0.04, 0.02, 1.25)} c="#e8413a" p={[-0.35, 1.66, 0]} ol={0} />
    {/* lights */}
    <T g={Box(0.04, 0.12, 0.2)} c="#fff4c0" em="#fff0a0" emI={1.2} p={[1.31, 0.6, 0.4]} ol={0} shadow={false} />
    <T g={Box(0.04, 0.12, 0.2)} c="#fff4c0" em="#fff0a0" emI={1.2} p={[1.31, 0.6, -0.4]} ol={0} shadow={false} />
    <T g={Box(0.04, 0.12, 0.2)} c="#ff4a3a" em="#ff2a1a" emI={1.4} p={[-1.31, 0.6, 0.4]} ol={0} shadow={false} />
    <T g={Box(0.04, 0.12, 0.2)} c="#ff4a3a" em="#ff2a1a" emI={1.4} p={[-1.31, 0.6, -0.4]} ol={0} shadow={false} />
    {[[-0.8, 1], [0.85, 1], [-0.8, -1], [0.85, -1]].map(([x, z], i) => (
      <group key={i} position={[x, 0.26, z * 0.6]} rotation={[Math.PI / 2, 0, 0]}>
        <group rotation={[0, -wheel, 0]}>
          <T g={Cyl(0.26, 0.26, 0.18, 20)} c="#24222e" ol={0.012} />
          <T g={Box(0.3, 0.19, 0.06)} c="#8a8f9a" ol={0} />
        </group>
      </group>
    ))}
    {children}
  </group>
);

export const House: React.FC<{ position?: V3; w?: number; h?: number; d?: number; c?: string; seed?: number; lit?: number; roof?: string }> = ({ position, w = 2.4, h = 4, d = 2.5, c = '#e88aa0', seed = 1, lit = 0, roof = '#f6efe6' }) => {
  const r = rng(seed);
  const win = Array.from({ length: Math.floor((h - 0.6) / 1.2) * 2 }, (_, i) => ({ x: (i % 2 ? 0.5 : -0.5) * w * 0.55, y: 1.0 + Math.floor(i / 2) * 1.2, on: r() > 0.4 }));
  return (
    <group position={position}>
      <T g={Box(w, h, d)} c={c} p={[0, h / 2, 0]} ol={0.02} />
      <T g={Box(w + 0.2, 0.18, d + 0.2)} c={roof} p={[0, h + 0.09, 0]} ol={0.015} />
      {win.map((x, i) => {
        const on = lit > 0 && x.on;
        return (
          <group key={i} position={[x.x, x.y, d / 2 + 0.02]}>
            <T g={Box(0.46, 0.6, 0.04)} c={on ? '#ffe39a' : '#3b3f6e'} em={on ? '#ffc860' : undefined} emI={1.1 * lit} ol={0.01} shadow={false} />
            <T g={Box(0.5, 0.05, 0.08)} c="#f6efe6" p={[0, -0.32, 0.02]} ol={0.006} shadow={false} />
          </group>
        );
      })}
    </group>
  );
};

export const Awning: React.FC<{ position: V3; w?: number; a?: string; b?: string }> = ({ position, w = 2.2, a = '#e8413a', b = '#ffffff' }) => {
  const n = 8;
  return (
    <group position={position} rotation={[0.35, 0, 0]}>
      {Array.from({ length: n }, (_, i) => <T key={i} g={Box(w / n, 0.05, 0.9)} c={i % 2 ? b : a} p={[-w / 2 + (i + 0.5) * (w / n), 0, 0.45]} ol={0} />)}
      <T g={Box(w, 0.06, 0.9)} c={a} p={[0, -0.01, 0.45]} ol={0.015} shadow={false} />
      {Array.from({ length: n }, (_, i) => <T key={'f' + i} g={Cyl(w / n / 2, w / n / 2, 0.04, 12)} c={i % 2 ? b : a} p={[-w / 2 + (i + 0.5) * (w / n), -0.04, 0.9]} r={[Math.PI / 2, 0, 0]} ol={0.008} />)}
    </group>
  );
};

export const Bench: React.FC<{ position: V3; rotY?: number; snow?: boolean }> = ({ position, rotY = 0, snow }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {[0, 0.16, 0.32].map((z) => <T key={z} g={Box(1.5, 0.05, 0.13)} c="#c97a3c" p={[0, 0.45, z - 0.16]} ol={0.01} />)}
    {[0.55, 0.72].map((y) => <T key={y} g={Box(1.5, 0.12, 0.04)} c="#c97a3c" p={[0, y, -0.25]} ol={0.01} />)}
    {[-0.65, 0.65].map((x) => <T key={x} g={Box(0.06, 0.45, 0.4)} c="#2d2a3a" p={[x, 0.22, 0]} ol={0.01} />)}
    {snow && <T g={Box(1.5, 0.06, 0.42)} c="#f4f7ff" p={[0, 0.5, 0]} ol={0.008} />}
  </group>
);

export const Hydrant: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <T g={Cyl(0.13, 0.15, 0.5, 14)} c="#e8413a" p={[0, 0.25, 0]} />
    <T g={Sph(0.13)} c="#e8413a" p={[0, 0.5, 0]} />
    <T g={Cyl(0.05, 0.05, 0.34, 10)} c="#e8413a" p={[0, 0.33, 0]} r={[0, 0, Math.PI / 2]} />
  </group>
);

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const Tree: React.FC<{ position: V3; s?: number; season?: Season }> = ({ position, s = 1, season = 'summer' }) => {
  const c = { spring: '#f6a8c8', summer: '#4caf6a', autumn: '#f08a3c', winter: '' }[season];
  const c2 = { spring: '#ffc8dc', summer: '#62c27a', autumn: '#f6b04a', winter: '' }[season];
  return (
    <group position={position} scale={s}>
      <T g={Cyl(0.1, 0.16, 1.6, 10)} c="#7a4e2c" p={[0, 0.8, 0]} />
      {season === 'winter' ? (
        <>
          {[[0.5, 0.5], [-0.6, -0.4], [0.2, -1.0], [-0.3, 0.9]].map(([a, b], i) => <T key={i} g={Cyl(0.03, 0.06, 0.9, 6)} c="#7a4e2c" p={[Math.sin(a) * 0.3, 1.85, Math.cos(b) * 0.1]} r={[b * 0.4, 0, a]} />)}
          <T g={Sph(0.2, 12, 10)} c="#f4f7ff" p={[0, 1.62, 0]} s={[1.2, 0.4, 1.2]} ol={0.01} />
        </>
      ) : (
        <>
          <T g={Sph(0.8, 20, 16)} c={c} p={[0, 2.1, 0]} />
          <T g={Sph(0.55, 20, 16)} c={c2} p={[0.5, 1.8, 0.2]} />
          <T g={Sph(0.5, 20, 16)} c={c} p={[-0.45, 1.85, -0.1]} />
          <T g={Sph(0.45, 20, 16)} c={c2} p={[0.1, 2.6, 0.2]} />
        </>
      )}
    </group>
  );
};

export const Lamp: React.FC<{ position: V3; on?: number; cone?: boolean }> = ({ position, on = 1, cone = true }) => (
  <group position={position}>
    <T g={Cyl(0.05, 0.08, 3.6, 12)} c="#2d2a3a" p={[0, 1.8, 0]} ol={0.012} />
    <T g={Cyl(0.12, 0.12, 0.12, 12)} c="#2d2a3a" p={[0, 0.06, 0]} ol={0.01} />
    <T g={Box(0.06, 0.06, 0.7)} c="#2d2a3a" p={[0, 3.55, 0.3]} ol={0.01} />
    <T g={<coneGeometry args={[0.22, 0.22, 16, 1, false]} />} c="#2d2a3a" p={[0, 3.48, 0.6]} ol={0.01} />
    <T g={Sph(0.11)} c="#fff1b0" em="#ffd76a" emI={on > 0 ? 2.6 : 0} p={[0, 3.38, 0.6]} ol={0} shadow={false} />
    {on > 0 && <spotLight position={[0, 3.35, 0.6]} target-position={[0, 0, 0.6]} angle={0.8} penumbra={0.7} color="#ffcf80" intensity={14 * on} distance={9} decay={1.5} castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[1024, 1024]} />}
    {on > 0 && cone && <mesh position={[0, 1.7, 0.6]}><coneGeometry args={[2.0, 3.4, 32, 1, true]} /><primitive object={flatMat('#ffd890', 0.035 * on, true)} attach="material" /></mesh>}
  </group>
);

export const Ground: React.FC<{ c: string; size?: number; y?: number }> = ({ c, size = 300, y = 0 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshToonMaterial color={c} /></mesh>
);

export const Stars: React.FC<{ n?: number; r?: number; seed?: number; size?: number }> = ({ n = 600, r = 200, seed = 7, size = 2.6 }) => {
  const geo = useMemo(() => {
    const q = rng(seed); const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = q() * Math.PI * 2, ph = Math.acos(q() * 1.4 - 0.4);
      pos.set([r * Math.sin(ph) * Math.cos(th), Math.abs(r * Math.cos(ph)) + 5, r * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g;
  }, [n, r, seed]);
  return <points geometry={geo}><pointsMaterial color="#ffffff" size={size} sizeAttenuation={false} fog={false} /></points>;
};

/* ---------- weather / particles ---------- */
export const Rain: React.FC<{ t: number; n?: number; area?: number; center?: V3 }> = ({ t, n = 800, area = 9, center = [0, 0, 0] }) => {
  const seeds = useMemo(() => { const q = rng(5); return Array.from({ length: n }, () => [q() - 0.5, q(), q() - 0.5, 0.8 + q() * 0.4]); }, [n]);
  const pos = new Float32Array(n * 6);
  seeds.forEach(([x, y, z, sp], i) => {
    const yy = 6 - (((y * 6 + t * 11 * sp) % 6) + 6) % 6;
    const X = center[0] + x * area, Z = center[2] + z * area;
    pos.set([X, yy, Z, X - 0.03, yy + 0.38, Z], i * 6);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return <lineSegments geometry={g}><lineBasicMaterial color="#cfe2ff" transparent opacity={0.55} /></lineSegments>;
};
export const Snow: React.FC<{ t: number; n?: number; area?: number; center?: V3; size?: number }> = ({ t, n = 900, area = 10, center = [0, 0, 0], size = 8 }) => {
  const seeds = useMemo(() => { const q = rng(9); return Array.from({ length: n }, () => [q() - 0.5, q(), q() - 0.5, 0.6 + q() * 0.6, q() * 6]); }, [n]);
  const pos = new Float32Array(n * 3);
  seeds.forEach(([x, y, z, sp, ph], i) => {
    const yy = 6 - (((y * 6 + t * 0.7 * sp) % 6) + 6) % 6;
    pos.set([center[0] + x * area + Math.sin(t * 1.3 + ph) * 0.2, yy, center[2] + z * area + Math.cos(t + ph) * 0.15], i * 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return <points geometry={g}><pointsMaterial color="#ffffff" size={size} sizeAttenuation={false} /></points>;
};
/** drifting leaves / petals */
export const Flutter: React.FC<{ t: number; n?: number; colors: string[]; area?: number; center?: V3; size?: number; speed?: number }> = ({ t, n = 70, colors, area = 8, center = [0, 0, 0], size = 0.08, speed = 0.5 }) => {
  const ps = useMemo(() => { const q = rng(23); return Array.from({ length: n }, () => ({ x: q() - 0.5, y: q(), z: q() - 0.5, sp: 0.6 + q() * 0.8, ph: q() * 6, c: Math.floor(q() * 99) })); }, [n]);
  return (
    <group position={center}>
      {ps.map((p, i) => {
        const y = 5 - (((p.y * 5 + t * speed * p.sp) % 5) + 5) % 5;
        return <mesh key={i} position={[p.x * area + Math.sin(t * 1.5 + p.ph) * 0.4, y, p.z * area]} rotation={[t * 2 + p.ph, t * 1.3, p.ph]}><planeGeometry args={[size, size * 0.7]} /><primitive object={flatMat(colors[p.c % colors.length])} attach="material" /></mesh>;
      })}
    </group>
  );
};
