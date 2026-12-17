import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Char, CharProps } from './chars';
import { rng } from './lib';
import { Box, Cyl, Sph, T, V3, flatMat } from './toon';

export const HERO: CharProps = { body: '#f08a3c', hat: 'aviator' };

export const Rocket: React.FC<{ position?: V3; rotation?: V3; scale?: number; flame?: number; t?: number; pilot?: CharProps | null; body?: number; fins?: number; bottles?: number; fan?: number; umbrella?: number; dome?: number }> = ({ position, rotation, scale = 1, flame = 0, t = 0, pilot = null, body = 1, fins = 1, bottles = 1, fan = 1, umbrella = 1, dome = 1 }) => {
  const fl = flame * (1 + 0.14 * Math.sin(t * 37) + 0.08 * Math.sin(t * 71));
  const sc = (v: number) => Math.max(0.0001, v);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, (1 - body) * 4, 0]} visible={body > 0.001}>
        <T g={Cyl(0.42, 0.42, 1.5, 40)} c="#7fd18b" p={[0, 0.95, 0]} />
        <T g={Cyl(0.425, 0.425, 0.3, 40)} c="#e8413a" p={[0, 1.1, 0]} ol={0} />
        <T g={Cyl(0.43, 0.43, 0.05, 40)} c="#ffffff" p={[0, 1.1, 0]} ol={0} />
        {[0.45, 1.55].map((y) => <T key={y} g={Cyl(0.435, 0.435, 0.08, 40)} c="#b9bec4" p={[0, y, 0]} r={[0, 0, 0.05]} ol={0.008} />)}
        <T g={Cyl(0.24, 0.32, 0.24, 24)} c="#5a606a" p={[0, 0.12, 0]} />
        <T g={Sph(0.13)} c="#9fe6ff" p={[0, 0.8, 0.38]} s={[1, 1, 0.35]} ol={0.01} />
        {/* soda-bottle boosters */}
        {[-1, 1].map((k) => (
          <group key={k} position={[0.55 * k, 0.25, 0.05]} scale={sc(bottles)}>
            <T g={Cyl(0.12, 0.12, 0.6, 20)} c={k < 0 ? '#5ec7e8' : '#8be07f'} p={[0, 0.3, 0]} />
            <T g={Cyl(0.05, 0.12, 0.15, 20)} c={k < 0 ? '#5ec7e8' : '#8be07f'} p={[0, 0.67, 0]} />
            <T g={Cyl(0.055, 0.055, 0.06, 16)} c="#e8413a" p={[0, 0.77, 0]} ol={0.008} />
            <T g={Cyl(0.125, 0.125, 0.12, 20)} c="#ffffff" p={[0, 0.35, 0]} ol={0} />
          </group>
        ))}
        {/* junk fan */}
        <group position={[0.46, 1.4, 0]} scale={sc(fan)}>
          <T g={Cyl(0.06, 0.06, 0.1, 16)} c="#ffd34d" r={[0, 0, Math.PI / 2]} ol={0.008} />
          <group position={[0.08, 0, 0]} rotation={[t * 20, 0, 0]}>
            {[0, 1, 2].map((i) => <T key={i} g={Box(0.015, 0.34, 0.09)} c="#3aa0e8" r={[(i * Math.PI * 2) / 3, 0, 0]} p={[0, 0, 0]} ol={0.006} />)}
          </group>
        </group>
        {/* dome + pilot */}
        <group position={[0, 1.7, 0]} scale={sc(dome)}>
          <T g={<torusGeometry args={[0.42, 0.05, 12, 40]} />} c="#f08a24" r={[Math.PI / 2, 0, 0]} ol={0.01} />
          {pilot && <Char {...HERO} {...pilot} position={[0, -1.05, 0]} scale={0.82} armL={[0, 0.05]} armR={[0, -0.05]} />}
          <mesh>
            <sphereGeometry args={[0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshBasicMaterial color="#d8f3ff" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[-0.18, 0.28, 0.2]} rotation={[0.3, 0, 0.6]}><planeGeometry args={[0.05, 0.22]} /><primitive object={flatMat('#ffffff', 0.7)} attach="material" /></mesh>
        </group>
        {/* grandpa's umbrella */}
        <group position={[0, 2.12, 0]} scale={sc(umbrella)}>
          <T g={Cyl(0.015, 0.015, 0.35, 8)} c="#333" p={[0, 0.17, 0]} ol={0.006} />
          <T g={<coneGeometry args={[0.5, 0.26, 8, 1, false]} />} c="#e8413a" p={[0, 0.45, 0]} />
          <T g={<coneGeometry args={[0.2, 0.105, 8, 1, false]} />} c="#ffffff" p={[0, 0.54, 0]} ol={0} />
          <T g={Sph(0.03)} c="#ffd34d" p={[0, 0.6, 0]} ol={0.006} />
        </group>
      </group>
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 3 + 0.5, 0]} scale={sc(fins)}>
          <T g={Box(0.3, 0.55, 0.06)} c="#e8413a" p={[0.5, 0.33, 0]} r={[0, 0, -0.25]} />
        </group>
      ))}
      {fl > 0.01 && (
        <group>
          <mesh position={[0, -0.8 * fl, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.32, 1.6 * fl, 24, 1, true]} /><primitive object={flatMat('#ff7a1a', 0.9, true)} attach="material" /></mesh>
          <mesh position={[0, -0.5 * fl, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.18, 1.0 * fl, 20, 1, true]} /><primitive object={flatMat('#fff2a0', 1, true)} attach="material" /></mesh>
          <pointLight position={[0, -0.6, 0.3]} color="#ff9a3c" intensity={30 * fl} distance={14} decay={1.5} />
        </group>
      )}
    </group>
  );
};

export const Puffs: React.FC<{ t: number; start: number; dur?: number; n?: number; origin: V3; spread?: number; size?: number; color?: string; seed?: number; rise?: number }> = ({ t, start, dur = 1.6, n = 12, origin, spread = 1.5, size = 0.4, color = '#e9e4dc', seed = 1, rise = 0.3 }) => {
  const parts = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, () => ({ a: r() * Math.PI * 2, d: 0.5 + r() * 0.5, s: 0.6 + r() * 0.8, delay: r() * dur * 0.3, up: r() }));
  }, [n, seed, dur]);
  return (
    <group position={origin}>
      {parts.map((p, i) => {
        const k = (t - start - p.delay) / dur;
        if (k < 0 || k > 1) return null;
        const e = 1 - Math.pow(1 - k, 3);
        const s = size * p.s * (0.4 + e) * (k > 0.75 ? 1 - (k - 0.75) * 3.6 : 1);
        return <T key={i} g={Sph(1, 16, 12)} c={color} s={Math.max(0.001, s)} p={[Math.cos(p.a) * spread * p.d * e, rise * p.up * e * 3, Math.sin(p.a) * spread * p.d * e]} ol={0.035} shadow={false} />;
      })}
    </group>
  );
};

export const Stars: React.FC<{ n?: number; r?: number; seed?: number; position?: V3; size?: number }> = ({ n = 900, r = 200, seed = 7, position, size = 3 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(); const rr = rng(seed); const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rr() * 2 - 1, th = rr() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      arr[i * 3] = r * s * Math.cos(th); arr[i * 3 + 1] = r * Math.abs(u); arr[i * 3 + 2] = r * s * Math.sin(th);
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); return g;
  }, [n, r, seed]);
  return <points geometry={geo} position={position}><pointsMaterial color="#fff8dc" size={size} sizeAttenuation={false} fog={false} /></points>;
};

export const MoonBall: React.FC<{ position: V3; r: number }> = ({ position, r }) => {
  const cr = useMemo(() => { const q = rng(3); return Array.from({ length: 9 }, () => ({ x: (q() - 0.5) * 1.3, y: (q() - 0.5) * 1.3, s: 0.1 + q() * 0.16 })); }, []);
  return (
    <group position={position}>
      <T g={Sph(r, 48, 32)} c="#fff2c4" em="#fff0b8" emI={0.75} ol={r * 0.03} shadow={false} />
      {cr.map((c, i) => <T key={i} g={Sph(r * c.s, 16, 12)} c="#ecd98f" em="#e8d488" emI={0.6} p={[c.x * r * 0.7, c.y * r * 0.7, r * 0.93 * Math.sqrt(Math.max(0.05, 1 - (c.x * 0.7) ** 2 - (c.y * 0.7) ** 2))]} s={[1, 1, 0.3]} ol={0} shadow={false} />)}
      <mesh scale={1.6}><sphereGeometry args={[r, 32, 24]} /><primitive object={flatMat('#fff1c2', 0.08, true)} attach="material" /></mesh>
    </group>
  );
};

export const EarthBall: React.FC<{ position: V3; r: number; spin?: number }> = ({ position, r, spin = 0 }) => {
  const land = useMemo(() => { const q = rng(11); return Array.from({ length: 16 }, (_, i) => { const th = q() * Math.PI * 2, ph = (q() - 0.5) * 2; return { p: [Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)] as V3, s: 0.2 + q() * 0.22, cloud: i % 4 === 0 }; }); }, []);
  return (
    <group position={position}>
      <group rotation={[0.3, spin, 0.2]}>
        <T g={Sph(r, 48, 32)} c="#3a86e8" em="#1a3f8a" emI={0.55} ol={r * 0.03} shadow={false} />
        {land.map((l, i) => <T key={i} g={Sph(1, 16, 12)} c={l.cloud ? '#ffffff' : '#5ccf63'} em={l.cloud ? '#888' : '#1d5a22'} emI={0.5} p={[l.p[0] * r * 0.97, l.p[1] * r * 0.97, l.p[2] * r * 0.97]} s={[r * l.s, r * l.s * 0.5, r * l.s]} ol={0} shadow={false} />)}
      </group>
      <mesh scale={1.15}><sphereGeometry args={[r, 32, 24]} /><primitive object={flatMat('#86c8ff', 0.15, true)} attach="material" /></mesh>
    </group>
  );
};

export const House: React.FC<{ position?: V3; w?: number; h?: number; d?: number; c?: string; rotY?: number; seed?: number }> = ({ position, w = 2.4, h = 4, d = 2.5, c = '#e88aa0', rotY = 0, seed = 1 }) => {
  const r = rng(seed);
  const cols = Math.max(2, Math.floor(w / 0.8)), rows = Math.max(1, Math.floor((h - 0.6) / 1.1));
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <T g={Box(w, h, d)} c={c} p={[0, h / 2, 0]} ol={0.03} />
      <T g={Box(w + 0.2, 0.18, d + 0.2)} c="#ffffff" p={[0, h + 0.09, 0]} ol={0.02} />
      {Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => {
        const lit = r() > 0.35;
        return <T key={`${i}-${j}`} g={Box(0.42, 0.55, 0.05)} c={lit ? '#ffd986' : '#3a3560'} em={lit ? '#ffc44d' : undefined} emI={0.9} p={[(-(cols - 1) / 2 + j) * (w / cols), 1.0 + i * 1.1, d / 2 + 0.02]} ol={0.012} shadow={false} />;
      }))}
    </group>
  );
};

export const Lamp: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <T g={Cyl(0.05, 0.07, 3.2, 12)} c="#2d2a3a" p={[0, 1.6, 0]} ol={0.012} />
    <T g={Sph(0.2)} c="#fff1b0" em="#ffd76a" emI={1.4} p={[0, 3.3, 0]} ol={0.015} shadow={false} />
    <pointLight position={[0, 3.1, 0.3]} color="#ffcf80" intensity={6} distance={6} decay={1.6} />
  </group>
);

export const Cloud: React.FC<{ position: V3; scale?: number; seed?: number }> = ({ position, scale = 1, seed = 1 }) => {
  const b = useMemo(() => { const q = rng(seed); return Array.from({ length: 6 }, (_, i) => ({ p: [(i - 2.5) * 0.7 + q() * 0.3, q() * 0.4 + (i > 0 && i < 5 ? 0.35 : 0), q() * 0.5 - 0.25] as V3, s: 0.6 + q() * 0.5 + (i > 0 && i < 5 ? 0.3 : 0) })); }, [seed]);
  return <group position={position} scale={scale}>{b.map((x, i) => <T key={i} g={Sph(1, 18, 14)} c="#ffffff" p={x.p} s={x.s} ol={0.05} shadow={false} />)}</group>;
};

export const Fence: React.FC<{ z: number; x0: number; x1: number }> = ({ z, x0, x1 }) => (
  <group>
    {Array.from({ length: Math.floor((x1 - x0) / 0.5) + 1 }, (_, i) => <T key={i} g={Box(0.14, 1.1, 0.06)} c="#f2e6cf" p={[x0 + i * 0.5, 0.55, z]} ol={0.012} />)}
    <T g={Box(x1 - x0 + 0.3, 0.1, 0.05)} c="#f2e6cf" p={[(x0 + x1) / 2, 0.8, z + 0.05]} ol={0.012} />
  </group>
);

export const Ground: React.FC<{ c: string; size?: number }> = ({ c, size = 300 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshToonMaterial color={c} /></mesh>
);
