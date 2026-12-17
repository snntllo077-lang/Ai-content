import React, { useMemo } from 'react';
import { Easing } from 'remotion';
import * as THREE from 'three';
import { Boy, Cam, Cloud, Earth, Flag, House, MoonBall, Puffs, Rocket, Stars } from './actors';
import { blink, ease, lin, mix3, rng } from './lib';

type V3 = [number, number, number];

const Town: React.FC<{ seed?: number; n?: number; rMin?: number; rMax?: number }> = ({ seed = 5, n = 16, rMin = 12, rMax = 34 }) => {
  const hs = useMemo(() => {
    const r = rng(seed);
    const cols = ['#b0644a', '#7f8fb0', '#c9a15a', '#8a6fb0', '#6aa38a'];
    const roofs = ['#5a3a6e', '#3d4d7a', '#7a3d3d', '#2f5a5a'];
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + r() * 0.3, d = rMin + r() * (rMax - rMin);
      return { p: [Math.cos(a) * d, 0, Math.sin(a) * d] as V3, s: 0.7 + r() * 0.5, w: cols[i % cols.length], rf: roofs[i % roofs.length], lit: r() > 0.3, rot: r() * 6 };
    });
  }, [seed, n, rMin, rMax]);
  return <>{hs.map((h, i) => <House key={i} position={h.p} scale={h.s} wall={h.w} roof={h.rf} lit={h.lit} rotY={h.rot} />)}</>;
};

const Tree: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.12, 0.16, 1, 8]} /><meshStandardMaterial color="#5b3a22" /></mesh>
    <mesh position={[0, 1.6, 0]} castShadow><sphereGeometry args={[0.8, 16, 12]} /><meshStandardMaterial color="#2f6b3f" roughness={0.9} /></mesh>
    <mesh position={[0.3, 2.1, 0.1]} castShadow><sphereGeometry args={[0.55, 16, 12]} /><meshStandardMaterial color="#367a48" roughness={0.9} /></mesh>
  </group>
);

const NightSky: React.FC<{ bg?: string }> = ({ bg = '#0d1b3d' }) => (
  <>
    <color attach="background" args={[bg]} />
    <fog attach="fog" args={[bg, 25, 110]} />
    <Stars n={700} r={250} />
  </>
);

/* ---------- 1. Rooftop: everyone said the moon was too far ---------- */
export const SceneRoof: React.FC<{ f: number }> = ({ f }) => {
  const shot2 = f >= 70;
  const point = ease(f, [92, 112], [0, 1]);
  const cam = shot2
    ? { pos: mix3([0.7, 6.0, 2.4], [0.95, 6.7, 4.4], ease(f, [70, 150], [0, 1])), look: mix3([3, 11, -30], [5, 14, -46], ease(f, [70, 150], [0, 1])) }
    : { pos: mix3([2.0, 6.15, -3.6], [1.45, 6.0, -2.7], ease(f, [0, 70], [0, 1])), look: [0.45, 5.85, 0] as V3 };
  return (
    <>
      <NightSky />
      <Cam pos={cam.pos} look={cam.look} fov={shot2 ? 52 : 42} />
      <hemisphereLight args={['#6d8cff', '#1a1030', 0.7]} />
      <directionalLight position={[6 * 0.3, 14 * 0.3, -45 * 0.3]} intensity={2.2} color="#d6deff" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <pointLight position={[0, 2, 2.4]} color="#ffb347" intensity={6} distance={8} />
      <MoonBall position={[6, 16, -48]} r={7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300]} /><meshStandardMaterial color="#1c2b2a" roughness={1} /></mesh>
      <House />
      <Town />
      <Tree p={[3.5, 0, 1.5]} s={1.2} />
      <Tree p={[-3.6, 0, -1.8]} s={1.4} />
      <Boy position={[0.45, 4.9, 0]} rotation={[0, Math.PI, 0]} legL={-1.15} legR={-1.3}
        headX={-0.45 + Math.sin(f * 0.05) * 0.03} headY={0.12} blink={blink(f, [28, 60, 128])}
        armR={-2.55 * point + (1 - point) * -0.2} armRz={-0.15 - point * 0.1} armL={-0.3} armLz={0.5}
        mouth={f > 100 ? 'o' : 'smile'} />
    </>
  );
};

/* ---------- 2. Garage: built a rocket out of junk / coughed smoke ---------- */
export const SceneGarage: React.FC<{ f: number }> = ({ f }) => {
  const bodyY = ease(f, [4, 22], [3.5, 0], Easing.bounce);
  const fins = ease(f, [24, 40], [0, 1], Easing.out(Easing.back(2)));
  const dome = ease(f, [40, 54], [0, 1], Easing.out(Easing.back(2)));
  const fan = ease(f, [54, 64], [0, 1], Easing.out(Easing.back(2)));
  const hammering = f >= 6 && f < 86;
  const ph = ((f % 12) + 12) % 12 / 12;
  const swing = ph < 0.65 ? -1.2 - 1.3 * (ph / 0.65) : -2.5 + 1.3 * ((ph - 0.65) / 0.35);
  const fail = f >= 95;
  const shake = f >= 95 && f < 112 ? Math.sin(f * 2.3) * 0.06 : 0;
  const jump = f >= 100 && f < 114 ? Math.sin(((f - 100) / 14) * Math.PI) * 0.35 : 0;
  const droop = ease(f, [116, 132], [0, 1]);
  const t = mix3([3.4, 2.3, 4.6], [2.6, 1.85, 3.6], ease(f, [0, 150], [0, 1]));
  return (
    <>
      <color attach="background" args={['#120c08']} />
      <Cam pos={t} look={[0.35, 1.0, 0]} fov={46} />
      <hemisphereLight args={['#ffdcb0', '#3a2414', 0.55]} />
      <pointLight position={[0.3, 3.2, 0.6]} color="#ffcf8a" intensity={38} distance={16} decay={1.8} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[5, 4, 6]} intensity={0.5} color="#9fb4ff" />
      <mesh position={[0.3, 3.35, 0.6]}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#fff3c8" emissive="#ffd27a" emissiveIntensity={3} /></mesh>
      <mesh position={[0.3, 3.9, 0.6]}><cylinderGeometry args={[0.01, 0.01, 1, 6]} /><meshStandardMaterial color="#222" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#6b4a33" roughness={0.9} /></mesh>
      <mesh position={[0, 3, -3]} receiveShadow><planeGeometry args={[30, 8]} /><meshStandardMaterial color="#8a6a4f" roughness={1} /></mesh>
      <mesh position={[-4, 3, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><planeGeometry args={[30, 8]} /><meshStandardMaterial color="#7d5e45" roughness={1} /></mesh>
      {/* window with the moon */}
      <mesh position={[1.9, 2.3, -2.98]}><planeGeometry args={[1.4, 1.1]} /><meshStandardMaterial color="#0d1b3d" emissive="#13265a" emissiveIntensity={0.8} /></mesh>
      <mesh position={[2.15, 2.5, -2.96]}><circleGeometry args={[0.2, 32]} /><meshStandardMaterial color="#fff1c2" emissive="#ffe9a8" emissiveIntensity={2} /></mesh>
      <mesh position={[1.9, 2.3, -2.95]}><boxGeometry args={[1.5, 0.06, 0.03]} /><meshStandardMaterial color="#4a3020" /></mesh>
      <mesh position={[1.9, 2.3, -2.95]}><boxGeometry args={[0.06, 1.2, 0.03]} /><meshStandardMaterial color="#4a3020" /></mesh>
      {/* workbench and junk */}
      <mesh position={[-2.4, 0.45, -2.3]} castShadow receiveShadow><boxGeometry args={[2.2, 0.9, 0.9]} /><meshStandardMaterial color="#8a5a2b" /></mesh>
      {[-3.1, -2.8, -2.5, -2.1].map((x, i) => (
        <mesh key={i} position={[x, 1.05, -2.3]} castShadow><cylinderGeometry args={[0.08, 0.1, 0.3 + (i % 2) * 0.1, 12]} /><meshStandardMaterial color={i % 2 ? '#79cf86' : '#5ab0e0'} roughness={0.15} /></mesh>
      ))}
      <mesh position={[-2.8, 0.18, 0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.35, 0.15, 12, 24]} /><meshStandardMaterial color="#222" roughness={0.8} /></mesh>
      <mesh position={[-2.2, 0.3, 1.4]} rotation={[0, 0.4, 0]} castShadow><boxGeometry args={[0.6, 0.6, 0.6]} /><meshStandardMaterial color="#c89a5a" /></mesh>
      <mesh position={[-1.7, 0.2, 2.0]} rotation={[0, 0.2, 0]} castShadow><boxGeometry args={[0.4, 0.4, 0.4]} /><meshStandardMaterial color="#b8864a" /></mesh>
      {/* umbrella leaning on the wall */}
      <group position={[-3.6, 0, -1.2]} rotation={[0, 0, -0.25]}>
        <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.02, 0.02, 1.4, 8]} /><meshStandardMaterial color="#333" /></mesh>
        <mesh position={[0, 1.2, 0]} castShadow><coneGeometry args={[0.18, 0.9, 8]} /><meshStandardMaterial color="#e8413a" /></mesh>
      </group>
      <Rocket position={[0, 0, 0]} rotation={[0, 0.4, shake]} t={f} bodyY={bodyY} fins={fins} dome={dome} fan={fan} />
      <Puffs f={f} start={100} dur={45} n={16} origin={[0, 0.2, 0]} spread={1.8} size={0.38} color="#3a3a3a" seed={4} rise={0.35} />
      <Boy position={[1.25, jump, 0.55]} rotation={[0, -1.95 + (fail ? 0.6 : 0), 0]}
        hammer={!fail} armR={hammering ? swing : fail ? -0.4 - (f < 114 ? 1.8 : 0) : -0.3} armL={fail && f < 114 ? -2.2 : -0.2}
        armLz={fail && f < 114 ? 0.6 : 0.2} headX={droop * 0.35} headY={fail ? -0.5 : 0}
        legL={jump > 0 ? -0.4 : 0} legR={jump > 0 ? 0.3 : 0}
        blink={blink(f, [70, 104, 140])} mouth={f >= 100 && f < 116 ? 'o' : fail ? 'flat' : 'smile'} soot={f >= 103} />
    </>
  );
};

/* ---------- 3. Launch: 3-2-1, on the tenth night it roared ---------- */
export const rocketLift = (f: number) => (f > 55 ? Math.pow((f - 55) / 30, 2) * 6 : 0);
export const SceneLaunch: React.FC<{ f: number }> = ({ f }) => {
  const y = rocketLift(f);
  const rumble = f >= 20 && f < 75 ? lin(f, [20, 50, 75], [0.005, 0.03, 0.01]) : 0;
  const flame = ease(f, [40, 55], [0, 1]);
  const shakeCam = f >= 40 && f < 110 ? lin(f, [40, 60, 110], [0, 0.12, 0]) : 0;
  const sx = Math.sin(f * 3.1) * shakeCam, sy = Math.cos(f * 2.7) * shakeCam;
  return (
    <>
      <NightSky bg="#0f1f45" />
      <Cam pos={[3.6 + sx, 1.6 + y * 0.8 + sy, 6.5]} look={[0, 1.3 + y * 0.97, 0]} fov={50} />
      <directionalLight position={[4, 3, 8]} intensity={1.3} color="#ffd9b0" />
      <hemisphereLight args={['#6d8cff', '#14201a', 0.7]} />
      <directionalLight position={[-3, 8, -10]} intensity={1.6} color="#d6deff" castShadow shadow-mapSize={[1024, 1024]} />
      <MoonBall position={[-10, 22, -70]} r={7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300]} /><meshStandardMaterial color="#24402f" roughness={1} /></mesh>
      <House position={[-1.5, 0, -8]} rotY={0} />
      <Town seed={9} n={12} rMin={16} rMax={40} />
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-6 + i * 0.9, 0.5, -4.5]} castShadow><boxGeometry args={[0.15, 1, 0.08]} /><meshStandardMaterial color="#d8c8a8" /></mesh>
      ))}
      <mesh position={[0, 0.75, -4.5]}><boxGeometry args={[12.5, 0.08, 0.05]} /><meshStandardMaterial color="#d8c8a8" /></mesh>
      <Tree p={[-4, 0, -2]} s={1.3} />
      <Tree p={[4.5, 0, -3]} s={1.1} />
      {/* launch pad: two bricks */}
      <mesh position={[0, 0.06, 0]} receiveShadow><cylinderGeometry args={[0.9, 0.9, 0.12, 24]} /><meshStandardMaterial color="#8d8d8d" /></mesh>
      <Rocket position={[Math.sin(f * 2.9) * rumble, 0.12 + y, 0]} rotation={[0, 0.4, Math.sin(f * 3.7) * rumble]} t={f} flame={flame * (y > 0 ? 1.5 : 1)} boy
        boyPose={{ headX: f > 60 ? 0.15 : -0.1, mouth: f > 45 ? 'o' : 'smile', blink: blink(f, [12, 33]) }} />
      <Puffs f={f} start={40} dur={60} n={18} origin={[0, 0.2, 0]} spread={3.6} size={0.45} color="#f0e6da" seed={21} rise={0.1} glow="#ff9a50" />
      <Puffs f={f} start={52} dur={60} n={18} origin={[0, 0.2, 0]} spread={4.8} size={0.55} color="#e6ddd0" seed={22} rise={0.12} glow="#ff9a50" />
      <Puffs f={f} start={62} dur={70} n={14} origin={[0, 0.4, 0]} spread={5.5} size={0.6} color="#f4eee6" seed={23} rise={0.15} glow="#ff9a50" />
    </>
  );
};

/* ---------- 4. Space flight ---------- */
export const SceneSpace: React.FC<{ f: number }> = ({ f }) => {
  const dir: V3 = [Math.sin(0.55), Math.cos(0.55), 0];
  const sky = new THREE.Color('#3d6fc0').lerp(new THREE.Color('#04050d'), lin(f, [0, 60], [0, 1]));
  const clouds = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 12 }, (_, i) => ({ along: 2 + i * 1.8 + r() * 1.5, side: (r() - 0.5) * 9, z: -2 - r() * 8, s: 0.8 + r() * 0.9, seed: i + 3 }));
  }, []);
  const travel = f * 0.42;
  const moonP = mix3([7, 15, -42], [3.2, 6.5, -16], ease(f, [0, 180], [0, 1], Easing.in(Easing.quad)));
  return (
    <>
      <color attach="background" args={[sky]} />
      <Cam pos={[0.4, 0.2, 8]} look={[0.4, 0.9, 0]} fov={48} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 4, 6]} intensity={2.4} color="#fff4e0" />
      <directionalLight position={[-6, -2, -3]} intensity={0.6} color="#7fa8ff" />
      <group position={[-dir[0] * f * 0.04, -dir[1] * f * 0.04, 0]}><Stars n={1100} r={160} seed={19} /></group>
      <MoonBall position={moonP} r={5} glow={0.65} />
      <Earth position={[-3, -40 - f * 0.1, -32]} r={30} spin={f * 0.002} />
      {clouds.map((c, i) => {
        const a = c.along - travel;
        const p: V3 = [dir[0] * a + dir[1] * c.side, dir[1] * a - dir[0] * c.side, c.z];
        if (a < -14) return null;
        return <Cloud key={i} position={p} scale={c.s} seed={c.seed} op={lin(f, [0, 70], [1, 0.0])} />;
      })}
      <Rocket position={[0, Math.sin(f * 0.15) * 0.08, 0]} rotation={[0.15, 0.4 + f * 0.01, -0.55]} t={f + 450} flame={1.4} boy
        boyPose={{ headX: -0.15, headY: -0.35, blink: blink(f, [40, 120]), mouth: 'smile' }} />
    </>
  );
};

/* ---------- moon surface shared by 5 and 6 ---------- */
const MoonGround: React.FC = () => {
  const items = useMemo(() => {
    const r = rng(77);
    const craters = Array.from({ length: 16 }, () => ({ p: [(r() - 0.5) * 40, 0, -r() * 40 + 8] as V3, R: 0.6 + r() * 2.2 }));
    const rocks = Array.from({ length: 26 }, () => ({ p: [(r() - 0.5) * 30, 0.05, -r() * 30 + 8] as V3, s: 0.08 + r() * 0.3, rot: r() * 6 }));
    return { craters: craters.filter((c) => !(Math.abs(c.p[0] - 1.5) < c.R + 2 && Math.abs(c.p[2]) < c.R + 2.5)), rocks: rocks.filter((k) => !(Math.abs(k.p[0] - 1.5) < 2.5 && Math.abs(k.p[2]) < 2.5)) };
  }, []);
  return (
    <>
      <color attach="background" args={['#03040a']} />
      <Stars n={1400} r={200} seed={42} size={2.2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#aaa69c" roughness={1} /></mesh>
      {items.craters.map((c, i) => (
        <group key={i} position={c.p}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.35]} castShadow receiveShadow><torusGeometry args={[c.R, c.R * 0.18, 12, 40]} /><meshStandardMaterial color="#b8b4a9" roughness={1} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><circleGeometry args={[c.R, 40]} /><meshStandardMaterial color="#8f8b81" roughness={1} /></mesh>
        </group>
      ))}
      {items.rocks.map((k, i) => (
        <mesh key={i} position={k.p} rotation={[k.rot, k.rot * 2, 0]} scale={k.s} castShadow receiveShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#8d897f" roughness={1} flatShading /></mesh>
      ))}
    </>
  );
};

const SunLights: React.FC = () => (
  <>
    <ambientLight intensity={0.3} />
    <hemisphereLight args={['#8fa0ff', '#3a3a3a', 0.35]} />
    <directionalLight position={[8, 9, 6]} intensity={3.2} color="#fff6e8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
  </>
);

export const FLAG_AT: V3 = [2.8, 0, 1.0];

/* ---------- 5. Landing + flag ---------- */
export const SceneLanding: React.FC<{ f: number }> = ({ f }) => {
  const ry = ease(f, [0, 45], [9, 0], Easing.out(Easing.cubic));
  const flame = f < 45 ? 0.9 : lin(f, [45, 52], [0.9, 0]);
  const inDome = f < 56;
  let bp: V3 = [1.4, 0, 0.9];
  if (f >= 56 && f < 76) {
    const t = (f - 56) / 20;
    bp = [lin(t, [0, 1], [0, 1.4]), lin(t, [0, 1], [1.9, 0]) + Math.sin(t * Math.PI) * 1.2, lin(t, [0, 1], [0, 0.9])];
  } else if (f >= 76) {
    const hop = f < 112 ? Math.abs(Math.sin(((f - 76) / 12) * Math.PI)) * 0.55 : 0;
    bp = [lin(f, [76, 112], [1.4, 2.4]), hop, lin(f, [76, 112], [0.9, 1.0])];
  }
  const holding = f < 118;
  const plant = ease(f, [116, 124], [0.5, 0], Easing.in(Easing.quad));
  const proud = ease(f, [124, 134], [0, 1]);
  const cam = mix3([4.6, 2.5, 7.6], [4.4, 1.5, 5.4], ease(f, [0, 150], [0, 1]));
  const look = mix3([0.8, 1.8, 0], [1.9, 0.9, 0.6], ease(f, [0, 150], [0, 1]));
  return (
    <>
      <MoonGround />
      <SunLights />
      <Cam pos={cam} look={look} fov={50} />
      <Earth position={[-6, 9, -30]} r={2.6} spin={f * 0.003} />
      <Rocket position={[0, ry, 0]} rotation={[0, 0.4, 0]} t={f + 630} flame={flame} boy={inDome}
        boyPose={{ headY: 0.5, mouth: 'o', blink: blink(f, [30]) }} />
      <Puffs f={f} start={38} dur={50} n={18} origin={[0, 0.1, 0]} spread={2.8} size={0.45} color="#c9c4b8" seed={51} rise={0.08} />
      {!inDome && (
        <Boy position={bp} rotation={[0, 0.45, 0]} goggles="down"
          armR={holding ? -2.9 : lin(proud, [0, 1], [-0.4, -0.2])} armRz={holding ? -0.2 : -0.15 - proud * 0.5}
          armL={f < 76 ? -2.8 : holding ? -0.6 : -0.2} armLz={0.15 + proud * 0.5}
          legL={bp[1] > 0.05 ? -0.5 : 0} legR={bp[1] > 0.05 ? 0.2 : 0}
          headX={-0.05} headY={-0.2} flag={holding} blink={blink(f, [95, 140])} mouth={f < 80 ? 'o' : 'smile'} />
      )}
      {!holding && <Flag position={[FLAG_AT[0], -plant, FLAG_AT[2]]} rotation={[0, 0.3, 0]} pole={1.3} wave={f * 0.12} />}
    </>
  );
};

/* ---------- 6. Looking back at Earth + title ---------- */
export const SceneEarth: React.FC<{ f: number }> = ({ f }) => {
  const k = ease(f, [0, 120], [0, 1], Easing.inOut(Easing.sin));
  const cam = mix3([2.9, 1.25, 2.4], [3.6, 3.0, 11], k);
  const look = mix3([1.2, 2.6, -20], [0.5, 4.2, -20], k);
  const wave = f >= 26 && f < 66 ? Math.sin(((f - 26) / 10) * Math.PI) * 0.35 : 0;
  const waveOn = ease(f, [22, 30], [0, 1]) * (1 - ease(f, [62, 70], [0, 1]));
  return (
    <>
      <MoonGround />
      <SunLights />
      <Cam pos={cam} look={look} fov={52} />
      <Earth position={[-1.5, 6.5, -26]} r={4.2} spin={0.8 + f * 0.003} />
      <Rocket position={[0, 0, 0]} rotation={[0, 0.4, 0]} t={f + 780} />
      <Flag position={FLAG_AT} rotation={[0, 0.3, 0]} pole={1.3} wave={(f + 150) * 0.12} />
      <mesh position={[1.9, 0.2, -0.6]} scale={[0.45, 0.25, 0.4]} castShadow receiveShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#8d897f" roughness={1} flatShading /></mesh>
      <Boy position={[1.9, 0.12, -0.55]} rotation={[0, Math.PI + 0.12, 0]} legL={-1.35} legR={-1.2} goggles="up"
        headX={-0.3} headZ={Math.sin(f * 0.04) * 0.08}
        armR={waveOn * -2.7 + (1 - waveOn) * -0.3} armRz={-0.2 - waveOn * 0.2 + wave * waveOn} armL={-0.4} armLz={0.45} />
    </>
  );
};
