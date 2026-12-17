import React, { useMemo } from 'react';
import { Easing } from 'remotion';
import * as THREE from 'three';
import tl from './timeline.json';
import { Char, CharProps, FlagM } from './chars';
import { blink, ease, lin, mix3, rng } from './lib';
import { Awning, Bench, Blueprint, Cloud, EarthBall, Fence, Ground, HERO, House, Hydrant, Lamp, MoonBall, Puffs, Rocket, Sky, Stars, Trail, Tree } from './props';
import { Box, Cam, Cyl, Sph, T, V3 } from './toon';

/* ---------- timing helpers ---------- */
const clean = (w: string) => w.toLowerCase().replace(/[^a-z']/g, '');
export const W = (word: string, nth = 0) => tl.words.filter((x) => clean(x.w) === clean(word))[nth].t0;
export const LN = (i: number) => tl.lines[i].t0;
export const END = tl.total + 2.6;

/* ---------- cast ---------- */
const N1: CharProps = { body: '#8a6fd6', hat: 'bowler' };
const N2: CharProps = { body: '#f08aa0', hat: 'flat', hatColor: '#2f6fd6' };
const N3: CharProps = { body: '#4fb3e8', hat: 'hair', hatColor: '#6b3d22' };
const N4: CharProps = { body: '#ffd34d', hat: 'beanie', hatColor: '#e8413a' };

const laugh = (t: number, ph = 0): Partial<CharProps> => ({
  mouth: 'laugh', brow: 'up', bob: Math.abs(Math.sin(t * 13 + ph)) * 0.035, headX: -0.18 + Math.sin(t * 13 + ph) * 0.05,
  armL: [-0.5, 0.5], armR: [-0.4, -0.5],
});
const pointUp = (t: number, ph = 0): Partial<CharProps> => ({ ...laugh(t, ph), armR: [-2.7, -0.25] });

/* ---------- sets ---------- */
const NightSky: React.FC<{ bg?: string }> = ({ bg = '#25336e' }) => (
  <>
    <color attach="background" args={[bg]} />
    <fog attach="fog" args={[bg, 30, 120]} />
    <Sky top="#0f1640" bottom="#6a5aa8" />
    <Stars n={600} r={220} />
  </>
);

const Street: React.FC = () => (
  <>
    <NightSky />
    <hemisphereLight args={['#c7d0ff', '#4a3a5a', 1.2]} />
    <directionalLight position={[-3, 5, -8]} intensity={1.1} color="#fff4ea" />
    <directionalLight position={[4, 9, 6]} intensity={1.9} color="#e9ecff" castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <MoonBall position={[5, 17, -48]} r={5} />
    <Ground c="#8e86a8" />
    <T g={Box(60, 0.12, 4)} c="#e8cdb0" p={[0, 0.06, -3.6]} ol={0} />
    <T g={Box(60, 0.12, 4)} c="#e8cdb0" p={[0, 0.06, 3.6]} ol={0} />
    {[['#e88aa0', 2.6, 4.2], ['#ffd27a', 2.2, 5.4], ['#7fd1c0', 2.8, 4.6], ['#b49ae8', 2.4, 6], ['#f4a06a', 2.6, 4.4], ['#9ec8ff', 2.2, 5]].map(([c, w, h], i) => (
      <House key={i} position={[-8 + i * 3.1, 0, -7]} c={c as string} w={w as number} h={h as number} seed={i + 1} />
    ))}
    {[['#9ec8ff', 2.6, 4.4], ['#e88aa0', 2.4, 5.2], ['#ffd27a', 2.8, 4], ['#7fd1c0', 2.4, 5.6], ['#b49ae8', 2.6, 4.6]].map(([c, w, h], i) => (
      <House key={i} position={[-6 + i * 3.1, 0, 7.5]} rotY={Math.PI} c={c as string} w={w as number} h={h as number} seed={i + 11} />
    ))}
    <Awning position={[-4.9, 2.4, -5.75]} w={2.4} />
    <Awning position={[1.3, 2.4, -5.75]} w={2.6} a="#2f6fd6" />
    <Awning position={[4.4, 2.4, -5.75]} w={2.4} a="#3fae6a" />
    <Tree position={[-1.5, 0, -4.6]} s={0.9} />
    <Tree position={[5.6, 0, -4.4]} s={1.0} c="#5bbf6a" />
    <Tree position={[-5.8, 0, 4.8]} s={1.1} />
    <Tree position={[3.0, 0, 5.0]} s={0.9} c="#5bbf6a" />
    <Bench position={[2.2, 0.12, -4.9]} />
    <Hydrant position={[-2.6, 0.12, -2.4]} />
    <Lamp position={[-3.2, 0, -4.8]} />
    <Lamp position={[3.6, 0, -4.8]} />
    <Lamp position={[0.5, 0, 5.2]} />
  </>
);

const Garage: React.FC = () => (
  <>
    <color attach="background" args={['#2a1a12']} />
    <hemisphereLight args={['#ffe2c0', '#6a4028', 1.1]} />
    <pointLight position={[0.3, 3.0, 0.8]} color="#ffd8a0" intensity={30} distance={16} decay={1.6} castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[1024, 1024]} />
    <directionalLight position={[3, 5, 6]} intensity={0.8} color="#fff1dc" />
    <T g={Sph(0.12)} c="#fff3c8" em="#ffd27a" emI={1.6} p={[0.3, 3.25, 0.8]} ol={0.015} shadow={false} />
    <T g={Cyl(0.01, 0.01, 1.2, 6)} c="#222" p={[0.3, 3.9, 0.8]} ol={0} />
    <Ground c="#c98f5e" />
    {Array.from({ length: 10 }, (_, i) => <T key={i} g={Box(30, 0.01, 0.03)} c="#a8744a" p={[0, 0.006, -3 + i * 0.6]} ol={0} shadow={false} />)}
    <T g={Box(30, 8, 0.2)} c="#ebb784" p={[0, 4, -3.1]} ol={0} />
    <T g={Box(0.2, 8, 30)} c="#d99d68" p={[-4.1, 4, 0]} ol={0} />
    <T g={Box(1.5, 1.2, 0.06)} c="#1f2c66" p={[2.0, 2.3, -2.98]} />
    <T g={Sph(0.18)} c="#fff2c4" em="#fff0b8" emI={1} p={[2.25, 2.5, -2.93]} s={[1, 1, 0.2]} ol={0.01} shadow={false} />
    <T g={Box(1.55, 0.06, 0.05)} c="#7a4a2a" p={[2.0, 2.3, -2.94]} ol={0} />
    <T g={Box(0.06, 1.25, 0.05)} c="#7a4a2a" p={[2.0, 2.3, -2.94]} ol={0} />
    <Blueprint position={[-0.6, 2.2, -2.98]} />
    <T g={Box(1.6, 1.0, 0.04)} c="#d8b083" p={[-2.6, 1.9, -2.97]} ol={0.01} />
    {[-3.2, -2.85, -2.5, -2.15].map((x, i) => <T key={'tool' + i} g={Box(0.07, 0.45 - i * 0.05, 0.03)} c={i % 2 ? '#a9b2bc' : '#e8413a'} p={[x, 1.95, -2.93]} r={[0, 0, (i - 1.5) * 0.15]} ol={0.008} />)}
    <T g={Box(2.2, 0.9, 0.9)} c="#a0682e" p={[-2.6, 0.45, -2.4]} />
    {[-3.3, -3.0, -2.6, -2.2].map((x, i) => <T key={i} g={Cyl(0.08, 0.1, 0.32 + (i % 2) * 0.1, 14)} c={i % 2 ? '#8be07f' : '#5ec7e8'} p={[x, 1.07, -2.4]} />)}
    <T g={<torusGeometry args={[0.32, 0.14, 12, 24]} />} c="#2d2a3a" p={[-3.0, 0.16, 0.6]} r={[Math.PI / 2, 0, 0]} />
    <T g={Box(0.6, 0.6, 0.6)} c="#d8a868" p={[-2.4, 0.3, 1.5]} r={[0, 0.4, 0]} />
    <T g={Box(0.4, 0.4, 0.4)} c="#c99858" p={[-1.8, 0.2, 2.2]} r={[0, 0.2, 0]} />
  </>
);

const Backyard: React.FC = () => (
  <>
    <NightSky bg="#283872" />
    <hemisphereLight args={['#c7d0ff', '#3a4a3a', 1.15]} />
    <directionalLight position={[-2, 5, -8]} intensity={0.9} color="#fff4ea" />
    <directionalLight position={[3, 8, 7]} intensity={1.8} color="#e9ecff" castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <MoonBall position={[-8, 20, -55]} r={5} />
    <Ground c="#6fbf73" />
    <Fence z={-2.6} x0={-7} x1={7} />
    <House position={[-3.5, 0, -8]} c="#e88aa0" w={3.2} h={4.6} seed={21} />
    <House position={[1.5, 0, -9]} c="#ffd27a" w={2.8} h={5.4} seed={22} />
    <House position={[5.5, 0, -8]} c="#7fd1c0" w={2.6} h={4.2} seed={23} />
    <T g={Cyl(0.9, 0.9, 0.1, 32)} c="#a9a9b4" p={[0, 0.05, 0]} />
    <group position={[-3.2, 0, -0.8]}>
      <T g={Cyl(0.12, 0.16, 1.2, 10)} c="#8a5a32" p={[0, 0.6, 0]} />
      <T g={Sph(0.85)} c="#3f9b55" p={[0, 1.7, 0]} />
    </group>
  </>
);

const MoonSurface: React.FC<{ earth: [number, number, number, number]; t: number }> = ({ earth, t }) => {
  const it = useMemo(() => {
    const r = rng(77);
    return {
      cr: Array.from({ length: 12 }, () => ({ p: [(r() - 0.5) * 30, 0, -r() * 30 + 6] as V3, R: 0.6 + r() * 1.8 })).filter((c) => !(Math.abs(c.p[0]) < c.R + 2.5 && Math.abs(c.p[2]) < c.R + 2.5)),
      rk: Array.from({ length: 22 }, () => ({ p: [(r() - 0.5) * 24, 0.05, -r() * 24 + 6] as V3, s: 0.08 + r() * 0.25, a: r() * 6 })).filter((k) => !(Math.abs(k.p[0]) < 2.6 && Math.abs(k.p[2]) < 2.6)),
    };
  }, []);
  return (
    <>
      <color attach="background" args={['#0a0b1e']} />
      <Sky top="#04050e" bottom="#1d2150" />
      <Stars n={1300} r={200} seed={42} size={2.6} />
      <hemisphereLight args={['#aab4ff', '#555', 0.9]} />
      <directionalLight position={[-3, 5, -8]} intensity={1.2} color="#e8f0ff" />
      <directionalLight position={[7, 9, 6]} intensity={2.4} color="#fff6e8" castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <EarthBall position={[earth[0], earth[1], earth[2]]} r={earth[3]} spin={t * 0.08} />
      <Ground c="#c9c5bb" />
      {it.cr.map((c, i) => (
        <group key={i} position={c.p}>
          <T g={<torusGeometry args={[c.R, c.R * 0.16, 10, 36]} />} c="#d6d2c8" r={[-Math.PI / 2, 0, 0]} s={[1, 1, 0.4]} ol={0.03} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><circleGeometry args={[c.R, 36]} /><meshToonMaterial color="#aaa59a" /></mesh>
        </group>
      ))}
      {it.rk.map((k, i) => <T key={i} g={<dodecahedronGeometry args={[1, 0]} />} c="#9e998e" p={k.p} r={[k.a, k.a * 2, 0]} s={k.s} ol={0.04} />)}
    </>
  );
};

/* ---------- shots ---------- */
type Shot = { at: number; C: React.FC<{ t: number; k: number }> };

const S_street: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Street />
    <Cam pos={mix3([1.15, 1.75, 4.4], [1.0, 1.7, 3.9], k)} look={[-0.2, 1.55, -2]} fov={50} />
    <Char {...HERO} position={[0.45, 0, 1.4]} rotY={Math.PI} headX={-0.35} armL={[0, 0.1]} armR={[0, -0.1]} />
    <Char {...N1} {...pointUp(t)} position={[-0.9, 0, -1.7]} rotY={0.1} />
    <Char {...N2} {...laugh(t, 1)} position={[0.85, 0, -1.9]} rotY={-0.25} />
    <Char {...N3} {...laugh(t, 2)} position={[1.95, 0, -1.3]} rotY={-0.6} />
    <Char {...N4} {...pointUp(t, 3)} position={[-2.0, 0, -1.1]} rotY={0.55} />
  </>
);

const S_laughClose: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Street />
    <Cam pos={mix3([-0.72, 1.48, 0.05], [-0.76, 1.48, -0.25], k)} look={[-0.9, 1.33, -1.7]} fov={42} />
    <Char {...N1} {...pointUp(t)} position={[-0.9, 0, -1.7]} rotY={0.1} />
    <Char {...N2} {...laugh(t, 1)} position={[0.85, 0, -1.9]} rotY={-0.25} />
    <Char {...N4} {...laugh(t, 3)} position={[-2.0, 0, -1.1]} rotY={0.55} />
  </>
);

const S_heroClose: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Street />
    <Cam pos={mix3([0.22, 1.45, -1.85], [0.14, 1.47, -1.45], ease(k, [0, 1], [0, 1]))} look={[0, 1.36, 0]} fov={40} />
    <Char {...HERO} position={[0, 0, 0]} rotY={Math.PI} headX={-0.12} brow={k > 0.2 ? 'angry' : 'flat'} mouth="line" lookY={0.6} blink={blink(t * 24, [LN(1) * 24 + 4])} />
  </>
);

const hammerArm = (t: number): [number, number] => {
  const ph = (t * 5) % 1;
  return [ph < 0.6 ? -1.2 - 1.4 * (ph / 0.6) : -2.6 + 1.4 * ((ph - 0.6) / 0.4), -0.1];
};
const build = (t: number) => ({
  body: ease(t, [LN(2) + 0.1, LN(2) + 0.5], [0, 1], Easing.bounce),
  fins: ease(t, [LN(2) + 0.7, LN(2) + 0.95], [0, 1], Easing.out(Easing.back(2.5))),
  dome: ease(t, [LN(2) + 1.1, LN(2) + 1.35], [0, 1], Easing.out(Easing.back(2.5))),
  bottles: ease(t, [W('soda'), W('soda') + 0.25], [0, 1], Easing.out(Easing.back(3))),
  fan: ease(t, [W('fan') - 0.1, W('fan') + 0.15], [0, 1], Easing.out(Easing.back(3))),
  umbrella: ease(t, [W('umbrella') + 0.1, W('umbrella') + 0.35], [0, 1], Easing.out(Easing.back(3))),
});

const S_garageWide: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Garage />
    <Cam pos={mix3([3.1, 2.0, 4.4], [2.6, 1.8, 3.7], k)} look={[0.4, 1.1, 0]} fov={45} />
    <Rocket position={[0, 0, 0]} rotation={[0, 0.3, 0]} t={t} {...build(t)} />
    <Char {...HERO} position={[1.25, 0, 0.7]} rotY={-2.0} hammer armR={hammerArm(t)} mouth="smile" brow="angry" headX={0.1} />
  </>
);

const S_garageParts: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const a = lin(k, [0, 1], [0.5, 0.15]);
  return (
    <>
      <Garage />
      <Cam pos={[Math.sin(a) * 2.6, 1.45, Math.cos(a) * 2.6]} look={[0, 1.1, 0]} fov={42} />
      <Rocket position={[0, 0, 0]} rotation={[0, 0.3, 0]} t={t} {...build(t)} />
    </>
  );
};

const S_umbrella: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const on = t >= W('umbrella') + 0.1;
  return (
    <>
      <Garage />
      <Cam pos={mix3([2.4, 0.55, 2.9], [2.2, 0.6, 2.6], k)} look={[0.5, 1.75, 0]} fov={50} />
      <Rocket position={[0, 0, 0]} rotation={[0, 0.3, 0]} t={t} {...build(t)} />
      <Char {...HERO} position={[1.2, 0, 0.75]} rotY={-1.7} umbrella={!on} armR={on ? [-2.8, -0.5] : [-2.9, -0.2]} armL={on ? [-2.8, 0.5] : [0, 0.2]}
        mouth={on ? 'grin' : 'smile'} brow="up" headX={-0.25} bob={on ? Math.abs(Math.sin((t - W('umbrella')) * 10)) * 0.08 : 0} />
    </>
  );
};

const S_cough: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const t0 = LN(4) + 0.25;
  const shake = t > t0 && t < t0 + 0.8 ? Math.sin(t * 70) * 0.05 : 0;
  const jump = t > t0 + 0.1 && t < t0 + 0.55 ? Math.sin(((t - t0 - 0.1) / 0.45) * Math.PI) * 0.35 : 0;
  return (
    <>
      <Garage />
      <Cam pos={mix3([2.9, 1.4, 3.7], [2.6, 1.3, 3.3], k)} look={[0.3, 1.0, 0]} fov={46} />
      <Rocket position={[0, 0, 0]} rotation={[0, 0.3, shake]} t={t} />
      <Puffs t={t} start={t0} dur={1.6} n={16} origin={[0, 0.2, 0]} spread={1.8} size={0.36} color="#4a4550" seed={4} rise={0.4} />
      <Char {...HERO} position={[1.35, jump, 0.8]} rotY={-1.9} armL={jump > 0 ? [-2.6, 0.4] : [-0.3, 0.3]} armR={jump > 0 ? [-2.6, -0.4] : [-0.3, -0.3]}
        mouth={t > t0 ? 'o' : 'smile'} brow={t > t0 ? 'up' : 'flat'} soot={t > t0 + 0.2 ? 1 : 0} />
    </>
  );
};

const S_soot: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Garage />
    <Cam pos={mix3([-0.2, 1.45, 1.3], [-0.05, 1.46, 1.22], k)} look={[1.25, 1.36, 0.7]} fov={42} />
    <Rocket position={[0, 0, 0]} rotation={[0, 0.3, 0]} t={t} />
    <Puffs t={t} start={W('coughed') - 0.3} dur={1.2} n={8} origin={[1.25, 1.75, 0.7]} spread={0.5} size={0.1} color="#6a6570" seed={8} rise={0.25} />
    <Char {...HERO} position={[1.25, 0, 0.7]} rotY={-1.2} soot={1} mouth={t > W('coughed') ? 'o' : 'frown'} brow="sad" headX={t > W('coughed') ? 0.15 * Math.abs(Math.sin(t * 9)) : 0.08}
      blink={blink(t * 24, [W('smoke') * 24])} />
  </>
);

const S_townLaughs: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Backyard />
    <Cam pos={mix3([0.3, 1.55, 1.2], [0.25, 1.5, 0.6], k)} look={[0, 1.45, -3]} fov={46} />
    <Char {...N1} {...laugh(t)} position={[-1.3, 0, -3.2]} rotY={0.15} />
    <Char {...N2} {...pointUp(t, 1)} position={[-0.2, 0, -3.4]} />
    <Char {...N3} {...laugh(t, 2)} position={[0.9, 0, -3.2]} rotY={-0.15} />
    <Char {...N4} {...laugh(t, 3)} position={[2.0, 0, -3.3]} rotY={-0.3} />
  </>
);

const S_pilot: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Backyard />
    <Cam pos={mix3([0.2, 1.95, 1.75], [0.12, 1.92, 1.4], k)} look={[0, 1.8, 0]} fov={40} />
    <Rocket position={[0, 0.1, 0]} t={t} pilot={{ goggles: 'down', brow: 'angry', mouth: 'line', lookY: 0.4 }} />
  </>
);

const lift = (t: number) => (t > LN(7) + 0.25 ? Math.pow((t - LN(7) - 0.25) / 0.85, 2) * 3 : 0);
const flameOn = (t: number) => ease(t, [W('one') + 0.3, W('one') + 0.7], [0, 1]);

const S_padWide: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const rum = t > W('one') + 0.3 ? 0.02 : 0;
  return (
    <>
      <Backyard />
      <Cam pos={mix3([2.8, 1.3, 4.8], [2.5, 1.2, 4.3], k)} look={[0, 1.4, 0]} fov={45} />
      <Rocket position={[Math.sin(t * 60) * rum, 0.1, 0]} rotation={[0, 0, Math.sin(t * 47) * rum]} t={t} flame={flameOn(t)} pilot={{ goggles: 'down', brow: 'angry', mouth: 'line' }} />
      <Puffs t={t} start={W('one') + 0.4} dur={2} n={14} origin={[0, 0.2, 0]} spread={2.6} size={0.45} seed={21} rise={0.1} />
    </>
  );
};

const S_launch: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const y = lift(t);
  const sh = t > LN(7) && t < W('roared') + 0.6 ? 0.035 : 0;
  return (
    <>
      <Backyard />
      <Cam pos={[2.2 + Math.sin(t * 61) * sh, 0.9 + y * 0.78 + Math.cos(t * 53) * sh, 6.2]} look={[0, 1.6 + y * 0.95, 0]} fov={52} />
      <Trail t={t} from={LN(7) + 0.3} path={(ts) => [0, 0.1 + lift(ts) - 0.5, 0]} every={0.045} life={1.8} size={0.4} />
      <Rocket position={[0, 0.1 + y, 0]} t={t} flame={1.4} pilot={{ goggles: 'down', brow: 'up', mouth: 'grin' }} />
      <Puffs t={t} start={LN(7)} dur={2} n={20} origin={[0, 0.2, 0]} spread={4} size={0.55} seed={22} rise={0.15} />
      <Puffs t={t} start={LN(7) + 0.35} dur={2} n={18} origin={[0, 0.2, 0]} spread={5.5} size={0.65} color="#f6f1ea" seed={23} rise={0.2} />
    </>
  );
};

const S_jawDrop: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <Backyard />
    <pointLight position={[0, 6, -1]} color="#ff9a3c" intensity={30 + Math.sin(t * 40) * 6} distance={14} decay={1.4} />
    <Cam pos={mix3([0.2, 1.3, 0.3], [0.2, 1.25, -0.2], k)} look={[0, 1.75, -3]} fov={46} />
    {[[N1, -1.3, 0.15], [N2, -0.2, 0], [N3, 0.9, -0.15], [N4, 2.0, -0.3]].map(([c, x, r]: any, i) => (
      <Char key={i} {...c} position={[x, 0, -3.3]} rotY={r} mouth="o" brow="up" headX={-0.45} armL={[0, 0.15]} armR={[0, -0.15]} blink={0} />
    ))}
  </>
);

const S_space: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const tt = t - LN(8);
  const dir: V3 = [Math.sin(0.5), Math.cos(0.5), 0];
  const sky = new THREE.Color('#5d8ee0').lerp(new THREE.Color('#0a0b1e'), lin(tt, [0, 1.6], [0, 1]));
  const clouds = useMemo(() => { const r = rng(31); return Array.from({ length: 10 }, (_, i) => ({ a: 1.5 + i * 1.6 + r() * 1.2, side: (r() - 0.5) * 8, z: -2 - r() * 7, s: 0.8 + r() * 0.8 })); }, []);
  return (
    <>
      <color attach="background" args={[sky]} />
      <hemisphereLight args={['#ffffff', '#6070a0', 1.0]} />
      <directionalLight position={[5, 4, 6]} intensity={2.2} color="#fff4e0" />
      <group position={[-dir[0] * tt * 1.2, -dir[1] * tt * 1.2, 0]}><Stars n={1000} r={150} seed={19} /></group>
      <MoonBall position={mix3([6, 14, -40], [3, 6, -15], ease(tt, [0, 3.2], [0, 1], Easing.in(Easing.quad)))} r={4} />
      <EarthBall position={[-3, -38 - tt * 2.5, -30]} r={28} spin={tt * 0.05} />
      {clouds.map((c, i) => {
        const a = c.a - tt * 12;
        if (a < -14) return null;
        return <Cloud key={i} position={[dir[0] * a + dir[1] * c.side, dir[1] * a - dir[0] * c.side, c.z]} scale={c.s} seed={i + 3} />;
      })}
      <Cam pos={[0.3, 0.6, 6.8]} look={[0.2, 1.3, 0]} fov={48} />
      <Trail t={t} from={LN(8) - 0.5} every={0.06} life={1.4} size={0.32} max={30} path={(ts) => { const b = 0.4 + (t - ts) * 4.5; return [-dir[0] * b, -dir[1] * b, -0.1]; }} />
      <Rocket position={[0, Math.sin(tt * 4) * 0.06, 0]} rotation={[0.1, 0.3 + tt * 0.25, -0.5]} t={t} flame={1.5} pilot={{ goggles: 'down', brow: 'up', mouth: 'grin', lookY: 0.5 }} />
    </>
  );
};

const S_landing: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const t0 = LN(9);
  const y = ease(t, [t0 - 0.1, t0 + 0.75], [7, 0], Easing.out(Easing.cubic));
  return (
    <>
      <MoonSurface earth={[-5, 8, -28, 2.6]} t={t} />
      <Cam pos={mix3([3.4, 1.7, 6.2], [3.2, 1.4, 5.6], k)} look={[0, 1.4, 0]} fov={46} />
      <Rocket position={[0, y, 0]} rotation={[0, 0.3, 0]} t={t} flame={t < t0 + 0.8 ? 1 : lin(t, [t0 + 0.8, t0 + 1.0], [1, 0])} pilot={{ goggles: 'down', brow: 'up', mouth: 'o' }} />
      <Puffs t={t} start={t0 + 0.6} dur={1.4} n={18} origin={[0, 0.1, 0]} spread={2.6} size={0.4} color="#ddd9d0" seed={51} rise={0.06} />
    </>
  );
};

const S_flag: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const tp = W('flag') - 0.05;
  const planted = t >= tp;
  const dn = ease(t, [tp, tp + 0.15], [0.5, 0], Easing.in(Easing.quad));
  return (
    <>
      <MoonSurface earth={[-5, 8, -28, 2.6]} t={t} />
      <Cam pos={mix3([2.5, 1.35, 3.6], [2.3, 1.25, 3.2], k)} look={[1.3, 1.15, 0.7]} fov={44} />
      <Rocket position={[0, 0, 0]} rotation={[0, 0.3, 0]} t={t} />
      {planted && <group position={[1.85, -dn, 0.9]} rotation={[0, 0.4, 0]}><FlagM wave={t * 3} pole={1.3} /></group>}
      <Char {...HERO} goggles="down" position={[1.3, planted ? 0 : Math.abs(Math.sin(t * 7)) * 0.15, 0.75]} rotY={0.55}
        flag={planted ? undefined : t * 4} armR={planted ? [-0.3, -0.7] : [-2.9, -0.2]} armL={planted ? [-0.3, 0.7] : [-0.4, 0.3]}
        mouth={planted ? 'grin' : 'smile'} brow="up" blink={blink(t * 24, [(tp + 0.4) * 24])} />
    </>
  );
};

const S_earthOTS: React.FC<{ t: number; k: number }> = ({ t, k }) => (
  <>
    <MoonSurface earth={[-1.5, 5.5, -24, 4]} t={t} />
    <Cam pos={mix3([0.75, 1.05, 1.75], [0.85, 1.15, 2.3], k)} look={[-0.6, 3.3, -20]} fov={50} />
    <T g={<dodecahedronGeometry args={[1, 0]} />} c="#9e998e" p={[0, 0.15, 0]} s={[0.5, 0.3, 0.45]} ol={0.04} />
    <Char {...HERO} position={[0, -0.12, 0]} rotY={Math.PI} sit headX={-0.35} armL={[-0.3, 0.3]} armR={[-0.3, -0.3]} />
    <group position={[1.5, 0, -0.8]}><FlagM wave={t * 3} pole={1.3} /></group>
  </>
);

const S_smile: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const sm = t >= W('smiled') - 0.05;
  return (
    <>
      <MoonSurface earth={[0, 8, 30, 4]} t={t} />
      <pointLight position={[0, 2, -2]} color="#86c8ff" intensity={2.5} distance={6} />
      <Cam pos={mix3([0.12, 1.3, -1.8], [0.07, 1.3, -1.4], ease(k, [0, 1], [0, 1]))} look={[0, 1.22, 0]} fov={40} />
      <T g={<dodecahedronGeometry args={[1, 0]} />} c="#9e998e" p={[0, 0.15, 0]} s={[0.5, 0.3, 0.45]} ol={0.04} />
      <Char {...HERO} position={[0, -0.12, 0]} rotY={Math.PI} sit headX={-0.18} lookY={0.7} armL={[-0.3, 0.3]} armR={[-0.3, -0.3]}
        mouth={sm ? 'smile' : 'line'} brow={sm ? 'up' : 'flat'} blink={blink(t * 24, [(W('smiled') + 0.6) * 24])} />
    </>
  );
};


/* ---------- the twist: it was a dream ---------- */
const Bedroom: React.FC = () => (
  <>
    <color attach="background" args={['#1b1f3d']} />
    <hemisphereLight args={['#aab6ff', '#3a2c40', 1.0]} />
    <directionalLight position={[-4, 4, -1]} intensity={1.6} color="#cdd8ff" castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[1024, 1024]} />
    <directionalLight position={[3, 4, 6]} intensity={0.7} color="#fff0dc" />
    <pointLight position={[1.0, 1.2, -0.9]} color="#ffc070" intensity={4} distance={4} decay={1.6} />
    <Ground c="#8a6a9a" />
    <T g={Box(12, 6, 0.2)} c="#5f6fb0" p={[0, 3, -2.2]} ol={0} />
    <T g={Box(0.2, 6, 12)} c="#5466a6" p={[-2.2, 3, 0]} ol={0} />
    {/* window with the moon */}
    <T g={Box(0.06, 1.3, 1.5)} c="#101638" p={[-2.08, 1.9, -0.6]} />
    <T g={Sph(0.2)} c="#fff2c4" em="#fff0b8" emI={1} p={[-2.04, 2.15, -0.35]} s={[0.2, 1, 1]} ol={0.01} shadow={false} />
    <T g={Box(0.05, 0.06, 1.55)} c="#e8e0ff" p={[-2.03, 1.9, -0.6]} ol={0} />
    <T g={Box(0.05, 1.35, 0.06)} c="#e8e0ff" p={[-2.03, 1.9, -0.6]} ol={0} />
    {/* moon & rocket posters */}
    <T g={Box(0.7, 0.9, 0.03)} c="#ffd34d" p={[-0.4, 2.0, -2.08]} r={[0, 0, 0.05]} />
    <T g={Sph(0.2)} c="#fff2c4" p={[-0.4, 2.05, -2.05]} s={[1, 1, 0.15]} ol={0.01} />
    {/* bed */}
    <T g={Box(1.25, 0.32, 2.4)} c="#a0682e" p={[0, 0.16, 0.1]} />
    <T g={Box(1.3, 0.9, 0.1)} c="#a0682e" p={[0, 0.45, -1.1]} />
    <T g={Box(1.15, 0.18, 2.25)} c="#f4f0ff" p={[0, 0.41, 0.12]} ol={0.01} />
    <T g={Box(0.75, 0.14, 0.42)} c="#ffffff" p={[0, 0.57, -0.82]} r={[0.15, 0, 0]} ol={0.012} />
    <T g={Box(1.22, 0.24, 1.5)} c="#e8413a" p={[0, 0.62, 0.47]} ol={0.014} />
    {[0.0, 0.4, 0.8].map((z) => <T key={z} g={Box(1.24, 0.25, 0.1)} c="#ffffff" p={[0, 0.62, z]} ol={0} />)}
    {/* nightstand + the toy rocket that started it all */}
    <T g={Box(0.55, 0.6, 0.5)} c="#c99858" p={[1.05, 0.3, -0.75]} />
    <T g={Cyl(0.08, 0.12, 0.25, 16)} c="#ffd34d" em="#ffb347" emI={0.6} p={[1.2, 0.72, -0.85]} ol={0.01} />
    <Rocket position={[0.92, 0.6, -0.62]} rotation={[0, 0.6, 0]} scale={0.22} t={0} />
  </>
);

const sitUp = (t: number) => ease(t, [W('woke') - 0.02, W('woke') + 0.22], [0, 1], Easing.out(Easing.back(1.8)));
const InBed: React.FC<{ t: number; face: Partial<CharProps> }> = ({ t, face }) => {
  const u = sitUp(t);
  return (
    <group position={[0, 0.5, 0.15]} rotation={[-Math.PI / 2 + u * (Math.PI / 2 - 0.12), 0, 0]}>
      <Char {...HERO} hat="none" position={[0, -0.6, 0]} legL={-u * (Math.PI / 2 - 0.12)} legR={-u * (Math.PI / 2 - 0.12)} armL={[-0.2, 0.25]} armR={[-0.2, -0.25]} {...face} />
    </group>
  );
};

const S_wake: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const up = t >= W('woke');
  const sh = t > W('woke') && t < W('woke') + 0.25 ? 0.03 : 0;
  return (
    <>
      <Bedroom />
      <Cam pos={[0.95 + Math.sin(t * 70) * sh, 1.85, 2.3]} look={[0, 0.9, -0.4]} fov={46} />
      <InBed t={t} face={up ? { mouth: 'o', brow: 'up', blink: 0 } : { mouth: 'smile', brow: 'flat', blink: 1 }} />
    </>
  );
};

const S_toy: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const turn = ease(t, [W('up') + 0.9, W('up') + 1.25], [0, 1]);
  const grin = t > W('up') + 1.45;
  return (
    <>
      <Bedroom />
      <Cam pos={mix3([0.5, 1.4, 2.75], [0.45, 1.36, 2.4], k)} look={[0.4, 1.05, -0.4]} fov={46} />
      <InBed t={t} face={{ mouth: grin ? 'grin' : 'o', brow: grin ? 'angry' : 'up', headY: turn * 0.75, lookX: turn, blink: blink(t * 24, [(W('up') + 0.6) * 24]) }} />
    </>
  );
};

export const SHOTS: Shot[] = [
  { at: 0, C: S_street },
  { at: W('moon') - 0.15, C: S_laughClose },
  { at: LN(1), C: S_heroClose },
  { at: LN(2), C: S_garageWide },
  { at: W('soda') - 0.15, C: S_garageParts },
  { at: W("grandpa's") - 0.1, C: S_umbrella },
  { at: LN(4), C: S_cough },
  { at: W('it', 0) - 0.1, C: S_soot },
  { at: LN(5), C: S_townLaughs },
  { at: LN(6), C: S_pilot },
  { at: W('one') - 0.1, C: S_padWide },
  { at: LN(7), C: S_launch },
  { at: W('roared') + 0.75, C: S_jawDrop },
  { at: LN(8), C: S_space },
  { at: LN(9), C: S_landing },
  { at: W('planted') - 0.25, C: S_flag },
  { at: LN(10), C: S_earthOTS },
  { at: W('earth') + 0.05, C: S_smile },
  { at: LN(11) + 0.05, C: S_wake },
  { at: W('up') + 0.55, C: S_toy },
];

export const shotAt = (t: number) => {
  let i = 0;
  for (let j = 0; j < SHOTS.length; j++) if (t >= SHOTS[j].at) i = j;
  const s = SHOTS[i]; const e = i + 1 < SHOTS.length ? SHOTS[i + 1].at : END;
  return { i, C: s.C, k: Math.min(1, Math.max(0, (t - s.at) / (e - s.at))) };
};
