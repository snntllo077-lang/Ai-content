import React from 'react';
import * as THREE from 'three';
import tl from './timeline.json';
import { Char, CharProps } from './chars';
import { ease, lin, mix3 } from './lib';
import { Awning, Bench, Car, Dog, DogProps, Flutter, Ground, HalfSandwich, House, Hydrant, Lamp, Rain, Season, Snow, Stars, Tree, Umbrella } from './props';
import { Box, Cam, Sky, T, V3 } from './toon';

/* ---------- timing ---------- */
const clean = (w: string) => w.toLowerCase().replace(/[^a-z']/g, '');
export const W = (word: string, nth = 0) => tl.words.filter((x) => clean(x.w) === clean(word))[nth].t0;
export const LN = (i: number) => tl.lines[i].t0;
export const END = tl.total + 2.4;

/* ---------- cast ---------- */
const BS = 0.68;
const BOY: CharProps = { body: '#2f9be0', hat: 'hair', hatColor: '#5a3420', scale: BS, pack: '#ffd34d' };
const MAN: CharProps = { body: '#2f9be0', hat: 'hair', hatColor: '#5a3420', scale: 1.05, pack: '#ffd34d' };
const N1: CharProps = { body: '#8a6fd6', hat: 'bowler' };
const N2: CharProps = { body: '#f08aa0', hat: 'flat', hatColor: '#2f6fd6' };

/* ---------- layout ---------- */
const SW = 0.12; // sidewalk height
const SPOT: V3 = [0.55, SW, 0.15]; // the corner
const LAMP: V3 = [1.05, SW, -0.35];

/** world position of a character's hand */
const handPos = (pos: V3, rotY: number, s: number, side: -1 | 1, arm: [number, number], bob = 0): V3 => {
  const [ax, az] = arm; const l = 0.46;
  const x = side * 0.2 + l * Math.sin(az), y = 1.07 + bob - l * Math.cos(az) * Math.cos(ax), z = -l * Math.cos(az) * Math.sin(ax);
  const c = Math.cos(rotY), sn = Math.sin(rotY);
  return [pos[0] + (x * c + z * sn) * s, pos[1] + y * s, pos[2] + (-x * sn + z * c) * s];
};
const walk = (ph: number, amp = 1): Partial<CharProps> => {
  const s = Math.sin(ph);
  return { legL: s * 0.5 * amp, legR: -s * 0.5 * amp, armL: [-s * 0.35 * amp, 0.2], armR: [s * 0.35 * amp, -0.2], bob: Math.abs(Math.cos(ph)) * 0.035 * amp };
};

/* ---------- environment ---------- */
type Env = 'day' | 'golden' | 'rain' | 'snow' | 'night' | 'spring' | 'summer' | 'autumn' | 'winter';
const ENV: Record<Env, { bg: string; top: string; bot: string; hemi: number; sun: number; sunC: string; lamp: number; snowy?: boolean; lit: number; fog: [number, number]; stars?: boolean; season: Season }> = {
  day: { bg: '#a8d8ff', top: '#4f9be8', bot: '#dff2ff', hemi: 1.35, sun: 2.4, sunC: '#fff6e6', lamp: 0, lit: 0, fog: [30, 120], season: 'summer' },
  summer: { bg: '#a8d8ff', top: '#3f8fe0', bot: '#e8f6ff', hemi: 1.4, sun: 2.7, sunC: '#fff2d0', lamp: 0, lit: 0, fog: [30, 120], season: 'summer' },
  spring: { bg: '#c8e4ff', top: '#7ab4f0', bot: '#fde8f0', hemi: 1.35, sun: 2.2, sunC: '#fff6f0', lamp: 0, lit: 0, fog: [30, 120], season: 'spring' },
  golden: { bg: '#f0b080', top: '#6a7ad0', bot: '#ffc890', hemi: 1.0, sun: 2.2, sunC: '#ffc080', lamp: 0.6, lit: 0.6, fog: [25, 100], season: 'summer' },
  autumn: { bg: '#f0b080', top: '#7a80c8', bot: '#ffcf98', hemi: 1.05, sun: 2.1, sunC: '#ffc890', lamp: 0, lit: 0.3, fog: [25, 100], season: 'autumn' },
  rain: { bg: '#6a7890', top: '#4a5670', bot: '#9aa8bc', hemi: 0.95, sun: 0.7, sunC: '#d8e0ff', lamp: 0.7, lit: 0.6, fog: [12, 55], season: 'summer' },
  snow: { bg: '#8a98c0', top: '#5a6a9a', bot: '#c8d4ee', hemi: 1.1, sun: 0.9, sunC: '#e0e8ff', lamp: 0.7, snowy: true, lit: 0.7, fog: [14, 70], season: 'winter' },
  winter: { bg: '#4a5080', top: '#1c2350', bot: '#8a90c0', hemi: 0.85, sun: 0.5, sunC: '#c8d0ff', lamp: 1, snowy: true, lit: 1, fog: [14, 70], season: 'winter' },
  night: { bg: '#161c44', top: '#080b26', bot: '#33386e', hemi: 0.48, sun: 0.28, sunC: '#9fb0ff', lamp: 1, snowy: true, lit: 1, fog: [12, 60], stars: true, season: 'winter' },
};

const HOUSES: [string, number, number][] = [['#e88aa0', 2.6, 4.6], ['#ffd27a', 2.4, 5.6], ['#7fd1c0', 2.8, 4.2], ['#b49ae8', 2.4, 6.0], ['#f4a06a', 2.6, 4.8], ['#9ec8ff', 2.4, 5.4], ['#e88aa0', 2.6, 4.4], ['#ffd27a', 2.8, 5.2]];
const Street: React.FC<{ e: Env; t: number; lamp?: number; season?: Season; weather?: boolean }> = ({ e, t, lamp, season, weather = true }) => {
  const E = ENV[e];
  const ss = season ?? E.season;
  const snowy = E.snowy;
  const walkC = snowy ? '#eef2fb' : '#e2cfb8', road = snowy ? '#7c8096' : '#5d6274', grass = snowy ? '#f0f4fc' : '#8fbf6a';
  return (
    <>
      <color attach="background" args={[E.bg]} />
      <fog attach="fog" args={[E.bg, E.fog[0], E.fog[1]]} />
      <Sky top={E.top} bottom={E.bot} />
      {E.stars && <Stars n={500} />}
      <hemisphereLight args={['#ffffff', '#6a6080', E.hemi]} />
      <directionalLight position={[6, 10, 7]} intensity={E.sun} color={E.sunC} castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[2048, 2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} />
      <directionalLight position={[-3, 3, 8]} intensity={0.55 * E.hemi} />
      <Ground c={grass} y={-0.01} />
      {/* road + sidewalks */}
      <T g={Box(80, 0.02, 4.6)} c={road} p={[0, 0, 2.8]} ol={0} />
      {Array.from({ length: 30 }, (_, i) => <T key={i} g={Box(1.0, 0.025, 0.1)} c={snowy ? '#e8ecf4' : '#f2e6a0'} p={[-30 + i * 2.2, 0.005, 2.8]} ol={0} shadow={false} />)}
      {Array.from({ length: 6 }, (_, i) => <T key={'z' + i} g={Box(0.35, 0.025, 2.2)} c="#f4f4f4" p={[-3.6 + i * 0.6 - 1.5, 0.006, 1.8]} ol={0} shadow={false} />)}
      <T g={Box(80, SW, 3.2)} c={walkC} p={[0, SW / 2, -1.1]} ol={0} />
      <T g={Box(80, SW + 0.02, 0.14)} c={snowy ? '#f6f8fc' : '#cbb8a2'} p={[0, SW / 2, 0.47]} ol={0.008} />
      <T g={Box(80, SW, 2)} c={walkC} p={[0, SW / 2, 6.1]} ol={0} />
      {/* houses */}
      {HOUSES.map(([c, w, h], i) => <House key={i} position={[-10.5 + i * 3, SW, -4.0]} c={c} w={w} h={h} seed={i + 2} lit={E.lit} roof={snowy ? '#ffffff' : '#f6efe6'} />)}
      <Awning position={[1.5, 2.5, -2.7]} w={2.6} />
      <Awning position={[-4.5, 2.5, -2.7]} w={2.4} a="#2f6fd6" />
      <Awning position={[4.5, 2.5, -2.7]} w={2.6} a="#3fae6a" />
      <Tree position={[2.9, SW, -1.6]} season={ss} />
      <Tree position={[-3.2, SW, -1.7]} season={ss} s={0.9} />
      <Bench position={[-1.4, SW, -1.6]} snow={snowy} />
      <Hydrant position={[3.5, SW, 0.2]} />
      <Lamp position={LAMP} on={lamp ?? E.lamp} />
      {weather && e === 'rain' && <Rain t={t} center={[0, 0, 0.5]} />}
      {weather && snowy && <Snow t={t} center={[0, 0, 0.5]} n={e === 'night' ? 700 : 1000} />}
      {weather && ss === 'spring' && <Flutter t={t} colors={['#ffc8dc', '#f6a8c8', '#ffffff']} center={[1, 0, 0.5]} />}
      {weather && ss === 'autumn' && <Flutter t={t} colors={['#f08a3c', '#f6b04a', '#d8602a']} center={[1, 0, 0.5]} size={0.11} />}
    </>
  );
};

/* ---------- shots ---------- */
type S = React.FC<{ t: number; k: number }>;
const OLD: Partial<DogProps> = { grey: 0.9, scarf: true, thin: 0.6 };

/* cold open: an old dog under the lamp, snow */
const S_open: S = ({ t, k }) => (
  <>
    <Street e="night" t={t} />
    <Cam pos={mix3([2.6, 1.6, 5.6], [1.15, 0.72, 2.2], ease(k, [0, 1], [0, 1]))} look={mix3([0.3, 0.7, 0], [0.45, 0.38, 0.1], k)} fov={44} />
    <Dog {...OLD} pose="lie" position={SPOT} rotY={-1.1} mouth="line" brow="sad" lookX={-0.6} headX={0.08} blink={0.35} />
  </>
);

/* flashback: the sandwich */
const BOY_SW: V3 = [0.1, SW, 0.0];
const S_sandwich: S = ({ t, k }) => {
  const sp = ease(t, [W('half') - 0.1, W('half') + 0.5], [0, 1]);
  const aL: [number, number] = [-1.15, 0.32 - sp * 0.42], aR: [number, number] = [-1.15, -0.32 + sp * 0.42];
  const hl = handPos(BOY_SW, 0, BS, -1, aL), hr = handPos(BOY_SW, 0, BS, 1, aR);
  return (
    <>
      <Street e="summer" t={t} />
      <Cam pos={mix3([0.25, 0.85, 1.85], [0.2, 0.82, 1.6], k)} look={[0.1, 0.78, 0]} fov={42} />
      <Char {...BOY} scarf="#e8413a" position={BOY_SW} armL={aL} armR={aR} mouth="smile" brow="flat" headX={0.25} lookY={-1} />
      <HalfSandwich position={[sp < 0.05 ? (hl[0] + hr[0]) / 2 - 0.06 : hl[0] + 0.02, hl[1] + 0.03, hl[2] + 0.02]} rot={[0.2, 0, -sp * 0.3]} s={0.85} />
      <HalfSandwich position={[sp < 0.05 ? (hl[0] + hr[0]) / 2 + 0.06 : hr[0] - 0.02, hr[1] + 0.03, hr[2] + 0.02]} rot={[0.2, 0, sp * 0.3]} s={0.85} />
    </>
  );
};

/* the boy walks in, the dog waits */
const S_walkIn: S = ({ t, k }) => {
  const x = lin(t, [LN(2), W('shared') - 0.1], [-4.2, -0.2]);
  return (
    <>
      <Street e="day" t={t} />
      <Cam pos={[x + 0.9, 1.1, 4.4]} look={[x + 0.7, 0.6, 0]} fov={48} />
      <Char {...BOY} scarf="#e8413a" position={[x, SW, -0.25]} rotY={Math.PI / 2} {...walk(t * 9)} mouth="smile" />
      <Dog position={SPOT} rotY={-1.25} pose="sit" thin={1} mouth={x > -1.5 ? 'smile' : 'line'} wag={lin(x, [-2.2, -0.8], [0, 1])} ears={lin(x, [-2, -1], [0, 0.4])} lookX={-0.7} />
    </>
  );
};

/* sharing lunch on the curb */
const BOY_CURB: V3 = [0.0, -0.23, 0.52];
const S_share: S = ({ t, k }) => {
  const give = ease(t, [W('shared') + 0.1, W('shared') + 0.6], [0, 1]);
  const aR: [number, number] = [-1.0 - give * 0.3, -0.2 - give * 0.5];
  const hr = handPos(BOY_CURB, 0, BS, 1, aR);
  const chew = t > W('lunch') ? Math.max(0, Math.sin(t * 14)) : 0;
  return (
    <>
      <Street e="day" t={t} />
      <Cam pos={mix3([0.4, 0.8, 2.7], [0.35, 0.75, 2.35], k)} look={[0.3, 0.5, 0.3]} fov={44} />
      <Char {...BOY} scarf="#e8413a" position={BOY_CURB} sit armR={aR} armL={[-1.0, 0.3]} mouth="smile" brow="up" headY={-0.5} lookX={1} />
      <HalfSandwich position={[hr[0] + 0.02, hr[1] + 0.03, hr[2] + 0.04]} rot={[0.3, 0.4, 0]} s={1.1} />
      <HalfSandwich position={handPos(BOY_CURB, 0, BS, -1, [-1.0, 0.3])} rot={[0.3, -0.2, 0]} s={1.1} />
      <Dog position={[0.62, SW, 0.3]} rotY={-1.05} pose="sit" thin={1} mouth={chew ? 'eat' : 'smile'} wag={1} headX={0.2 + chew * 0.12} ears={0.4} />
    </>
  );
};

/* the red scarf */
const S_scarf: S = ({ t, k }) => {
  const u = ease(t, [W('scarf') + 0.05, W('scarf') + 0.65], [0, 1]);
  const pos: V3 = [-0.05, SW, 0.22];
  return (
    <>
      <Street e="day" t={t} />
      <Cam pos={mix3([0.25, 0.85, 2.8], [0.22, 0.82, 2.5], k)} look={[0.2, 0.6, 0.2]} fov={42} />
      <Char {...BOY} scarf={u < 0.5 ? '#e8413a' : undefined} position={pos} rotY={Math.PI / 2} armL={[-1.4, 0.1]} armR={[-1.4, -0.1]} mouth="smile" brow="up" headX={0.35} />
      <Dog position={[0.48, SW, 0.22]} rotY={-Math.PI / 2} pose="sit" thin={0.8} mouth="smile" scarf={lin(u, [0.45, 1], [0.001, 1])} headX={-0.25} wag={0.6} ears={0.3} />
    </>
  );
};
const S_biscuit: S = ({ t, k }) => (
  <>
    <Street e="day" t={t} />
    <Cam pos={mix3([0.5, 0.8, 1.15], [0.5, 0.78, 0.95], k)} look={[0.5, 0.72, 0.15]} fov={40} />
    <Dog position={SPOT} rotY={0} pose="sit" thin={0.6} mouth="tongue" scarf headZ={Math.sin(t * 3) * 0.3} wag={1.2} ears={0.6} />
  </>
);

/* neighbours shake their heads */
const shake = (t: number, ph = 0) => Math.sin(t * 7 + ph) * 0.35;
const S_neighbors: S = ({ t, k }) => (
  <>
    <Street e="day" t={t} />
    <Cam pos={mix3([-0.55, 1.4, 4.0], [-0.5, 1.35, 3.6], k)} look={[-0.5, 0.8, -0.4]} fov={56} />
    <Char {...N1} position={[-1.15, SW, -1.15]} rotY={1.1} headY={shake(t)} mouth="frown" brow="flat" />
    <Char {...N2} position={[-1.75, SW, -0.45]} rotY={1.3} headY={shake(t, 1)} mouth="line" brow="angry" armL={[-0.3, 0.6]} armR={[-0.3, -0.6]} />
    <Char {...BOY} position={BOY_CURB} sit armL={[-1.0, 0.3]} armR={[-0.9, -0.6]} mouth="laugh" brow="up" headY={-0.5} />
    <Dog position={[0.62, SW, 0.3]} rotY={-1.05} pose="sit" scarf thin={0.5} mouth="tongue" wag={1} ears={0.4} />
  </>
);
const S_neighClose: S = ({ t, k }) => (
  <>
    <Street e="day" t={t} />
    <Cam pos={mix3([0.15, 1.45, 0.75], [0.0, 1.44, 0.55], k)} look={[-1.45, 1.35, -0.8]} fov={50} />
    <Char {...N1} position={[-1.15, SW, -1.15]} rotY={1.1} headY={shake(t)} mouth="frown" brow="flat" />
    <Char {...N2} position={[-1.75, SW, -0.45]} rotY={1.3} headY={shake(t, 1)} mouth="line" brow="angry" armL={[-0.3, 0.6]} armR={[-0.3, -0.6]} />
  </>
);

/* waiting: sun, rain, snow */
const S_wait: S = ({ t, k }) => (
  <>
    <Street e="day" t={t} />
    <Cam pos={mix3([1.9, 0.5, 2.6], [1.65, 0.48, 2.3], k)} look={[0.3, 0.6, -0.1]} fov={46} />
    <Dog position={SPOT} rotY={-1.25} pose="sit" scarf thin={0.3} mouth="line" lookX={-0.8} ears={0.15} />
  </>
);
const S_rain: S = ({ t, k }) => {
  const x = lin(t, [W('rain') - 0.1, W('rain') + 0.6], [-1.4, -0.05]);
  const walking = t < W('rain') + 0.6;
  const arm: [number, number] = [-1.9, -0.1];
  const hp = handPos([x, SW, 0.2], Math.PI / 2, BS, 1, arm);
  return (
    <>
      <Street e="rain" t={t} />
      <Cam pos={mix3([0.4, 1.0, 3.0], [0.35, 0.95, 2.7], k)} look={[0.2, 0.75, 0.1]} fov={46} />
      <Char {...BOY} position={[x, SW, 0.2]} rotY={Math.PI / 2} {...(walking ? walk(t * 9) : {})} armR={arm} mouth="smile" brow="up" />
      <Umbrella position={[hp[0], hp[1] - 0.25, hp[2]]} rot={[0, 0, -0.35]} s={0.62} c="#e8413a" />
      <Dog position={SPOT} rotY={-1.4} pose="sit" scarf thin={0.3} wet={1} mouth={walking ? 'line' : 'smile'} wag={walking ? 0.3 : 1} ears={walking ? 0 : 0.4} lookX={-0.6} />
    </>
  );
};
const S_snow: S = ({ t, k }) => (
  <>
    <Street e="snow" t={t} />
    <Cam pos={mix3([-1.15, 1.05, 0.9], [-1.2, 1.0, 0.55], k)} look={[-1.3, 0.85, -1.6]} fov={44} />
    <Char {...BOY} position={[-1.7, 0.2, -1.62]} sit armL={[-0.4, 0.2]} armR={[-0.6, -1.1]} mouth="smile" brow="flat" headZ={-0.15} hat="beanie" hatColor="#e8413a" />
    <Dog position={[-1.15, 0.57, -1.62]} rotY={-0.3} pose="sit" scarf thin={0.2} mouth="smile" headZ={0.2} wag={0.6} blink={0.6} />
  </>
);

/* moving away */
const carX = (t: number) => 0.3 + Math.pow(Math.max(0, t - W('away') - 0.1), 2) * 1.6;
const BoyInCar: React.FC = () => <Char {...BOY} pack={undefined} position={[-0.72, -0.06, 0.05]} rotY={-Math.PI / 2} armL={[0, 0.2]} armR={[-1.75, -0.55]} mouth="frown" brow="sad" lookY={-0.3} />;
const S_move: S = ({ t, k }) => (
  <>
    <Street e="golden" t={t} lamp={0} />
    <Cam pos={mix3([-0.25, 0.9, -2.35], [-0.2, 0.86, -2.1], k)} look={[0.4, 0.8, 1.4]} fov={48} />
    <Car position={[carX(t), 0, 1.55]} wheel={carX(t) / 0.26}><BoyInCar /></Car>
    <Dog position={[0.15, SW, 0.0]} rotY={0.25} pose="sit" scarf mouth="line" ears={0.1} headX={-0.1} />
  </>
);
const S_window: S = ({ t, k }) => {
  const cx = carX(t);
  return (
    <>
      <Street e="golden" t={t} lamp={0} />
      <Cam pos={[cx - 3.1, 1.02, 1.4]} look={[cx - 0.9, 0.98, 1.6]} fov={34} />
      <Car position={[cx, 0, 1.55]} wheel={cx / 0.26}><BoyInCar /></Car>
    </>
  );
};

/* the chase */
const C0 = LN(7);
const chaseCar = (t: number) => 3.2 + (t - C0) * 3.6 + Math.pow(Math.max(0, t - C0), 2) * 0.5;
const chaseDog = (t: number) => {
  const tt = t - C0, stop = W("couldn't") + 0.4 - C0;
  const v = (u: number) => (u < stop ? 3.3 - u * 0.25 : Math.max(0, (3.3 - stop * 0.25) * (1 - (u - stop) / 1.1)));
  let x = 0.4, dt = 1 / 60; for (let u = 0; u < tt; u += dt) x += v(u) * dt; return { x, v: v(tt) };
};
const S_chase: S = ({ t, k }) => {
  const d = chaseDog(t); const cx = chaseCar(t);
  return (
    <>
      <Street e="golden" t={t} lamp={0} />
      <Cam pos={[cx - 1.75, 1.15, 2.5]} look={[d.x, 0.35, 1.7]} fov={46} />
      <Car position={[cx, 0, 2.1]} wheel={cx / 0.26} />
      <Dog position={[d.x, 0.01, 1.7]} rotY={Math.PI / 2} pose="run" ph={d.x * 4.2} scarf mouth="tongue" ears={0} />
    </>
  );
};
const S_stop: S = ({ t, k }) => {
  const d = chaseDog(t); const cx = chaseCar(t);
  const pose = d.v > 1.2 ? 'run' : d.v > 0.05 ? 'walk' : 'stand';
  return (
    <>
      <Street e="golden" t={t} lamp={0} />
      <Cam pos={[d.x - 2.3, 0.5, 1.3]} look={[d.x + 4, 0.7, 2.1]} fov={44} />
      <Car position={[cx, 0, 2.1]} wheel={cx / 0.26} />
      <Dog position={[d.x, 0.01, 1.7]} rotY={Math.PI / 2} pose={pose} ph={d.x * 4.2} scarf mouth={pose === 'stand' ? 'sad' : 'tongue'} brow={pose === 'stand' ? 'sad' : 'flat'} ears={-0.1} headX={pose === 'stand' ? 0.15 : 0} />
    </>
  );
};

/* back to the corner */
const S_return: S = ({ t, k }) => {
  const x = lin(t, [LN(8), W('waited', 2) - 0.1], [4.2, 1.1]);
  return (
    <>
      <Street e="golden" t={t} lamp={0.4} />
      <Cam pos={[x - 0.2, 1.1, 3.4]} look={[x - 0.4, 0.4, 0]} fov={44} />
      <Dog position={[x, SW, 0.15]} rotY={-Math.PI / 2} pose="walk" ph={t * 5} scarf mouth="sad" brow="sad" headX={0.35} ears={-0.15} />
    </>
  );
};
const S_lie: S = ({ t, k }) => (
  <>
    <Street e="golden" t={t} lamp={ease(t, [W('waited', 2) + 0.4, W('waited', 2) + 0.6], [0, 1])} />
    <Cam pos={mix3([1.7, 0.6, 2.6], [1.45, 0.55, 2.2], k)} look={[0.45, 0.3, 0.1]} fov={44} />
    <Dog position={SPOT} rotY={-1.1} pose="lie" scarf mouth="line" brow="sad" lookX={-0.7} headX={0.06} />
  </>
);

/* seasons go by */
const SEAS: { w: string; e: Env; grey: number; pose: 'sit' | 'lie' }[] = [
  { w: 'spring', e: 'spring', grey: 0.15, pose: 'sit' },
  { w: 'summer', e: 'summer', grey: 0.35, pose: 'lie' },
  { w: 'autumn', e: 'autumn', grey: 0.55, pose: 'sit' },
  { w: 'winter', e: 'winter', grey: 0.75, pose: 'lie' },
];
const S_seasons: S = ({ t }) => {
  let i = 0; SEAS.forEach((s, j) => { if (t >= W(s.w) - 0.12) i = j; });
  const s = SEAS[i];
  return (
    <>
      <Street e={s.e} t={t} />
      <Cam pos={[1.75, 0.85, 2.9]} look={[0.55, 0.5, -0.1]} fov={46} />
      <Dog position={SPOT} rotY={-1.15} pose={s.pose} scarf grey={s.grey} thin={s.grey * 0.6} mouth="line" brow="sad" lookX={-0.7} />
    </>
  );
};
const S_old: S = ({ t, k }) => (
  <>
    <Street e="night" t={t} />
    <Cam pos={mix3([0.9, 1.6, 3.3], [0.85, 1.2, 2.4], k)} look={[0.5, 0.35, 0.1]} fov={42} />
    <Dog {...OLD} pose="lie" position={SPOT} rotY={-1.1} mouth="line" brow="sad" lookX={-0.6} headX={0.1} blink={0.4} />
  </>
);

/* the young man */
const MAN_STOP = -0.75;
const manX = (t: number) => Math.min(MAN_STOP, lin(t, [LN(11), W('corner', 3) + 0.2], [-5.5, MAN_STOP]));
const S_feet: S = ({ t, k }) => {
  const x = manX(t); const moving = x < MAN_STOP - 0.01;
  return (
    <>
      <Street e="night" t={t} />
      <Cam pos={[1.7, 0.22, 1.6]} look={[-1.4, 0.55, -0.1]} fov={48} />
      <Dog {...OLD} pose="lie" position={SPOT} rotY={-1.1} mouth="line" brow="sad" headX={0.1} blink={0.4} />
      <Char {...MAN} position={[x, SW, -0.05]} rotY={Math.PI / 2} {...(moving ? walk(t * 7.5) : {})} mouth="line" brow="flat" />
    </>
  );
};
const S_man: S = ({ t, k }) => (
  <>
    <Street e="night" t={t} />
    <Cam pos={mix3([0.15, 1.25, 4.0], [0.05, 1.25, 3.5], k)} look={[-0.15, 0.85, -0.1]} fov={44} />
    <Char {...MAN} position={[manX(t), SW, -0.05]} rotY={Math.PI / 2 + 0.15} mouth="line" brow="up" headX={0.3} lookY={-1} />
    <Dog {...OLD} pose="lie" position={SPOT} rotY={-1.1} mouth="line" brow="sad" headX={0.1} blink={0.4} />
  </>
);
const S_head: S = ({ t, k }) => {
  const u = ease(t, [LN(12) + 0.4, W('head') + 0.3], [0, 1]);
  return (
    <>
      <Street e="night" t={t} />
      <Cam pos={mix3([0.65, 0.5, 2.4], [0.6, 0.46, 2.0], k)} look={[0.38, 0.33, 0.3]} fov={34} />
      <Dog {...OLD} pose="lie" position={SPOT} rotY={-0.75} mouth="line" brow={u > 0.7 ? 'up' : 'sad'} headX={0.1 - u * 0.45} ears={u * 0.5} blink={0.45 * (1 - u)} lookX={-0.8 * u} lookY={u * 0.5} />
    </>
  );
};
const S_tail: S = ({ t, k }) => (
  <>
    <Street e="night" t={t} />
    <Cam pos={[1.75, 0.5, 1.35]} look={[0.95, 0.22, 0.0]} fov={40} />
    <Dog {...OLD} pose="lie" position={SPOT} rotY={-1.1} mouth="smile" brow="up" headX={-0.3} ears={0.5} wag={ease(t, [W('tail') + 0.2, W('wagging'), ], [0, 1.4])} />
  </>
);
const R0 = W('wagging') + 0.55;
const S_reunion: S = ({ t, k }) => {
  const up = ease(t, [R0, R0 + 0.35], [0, 1]);
  const run = lin(t, [R0 + 0.3, R0 + 0.85], [0, 1]);
  const hug = ease(t, [R0 + 0.8, R0 + 1.15], [0, 1]);
  const dx = SPOT[0] - run * 0.95;
  const kneel = ease(t, [R0 + 0.3, R0 + 0.8], [0, 1]);
  const pose = up < 0.5 ? 'lie' : run > 0 && run < 1 ? 'run' : 'stand';
  return (
    <>
      <Street e="night" t={t} />
      <Cam pos={mix3([0.15, 1.15, 3.4], [0.0, 1.05, 2.9], k)} look={[-0.35, 0.85, 0]} fov={44} />
      <Char {...MAN} position={[MAN_STOP, SW - kneel * 0.32, -0.05]} rotY={Math.PI / 2 + 0.15} lean={kneel * 0.25}
        armL={[-1.1 - hug * 0.3, 0.2 + hug * 0.55]} armR={[-1.1 - hug * 0.3, -0.2 - hug * 0.55]} legL={-kneel * 0.9} legR={kneel * 0.3}
        mouth={hug > 0.3 ? 'laugh' : 'o'} brow="up" headX={0.2} />
      <group position={[dx, SW, 0.1]} rotation={[0, -Math.PI / 2, 0]}>
        <group rotation={[-hug * 0.95, 0, 0]} position={[0, hug * 0.1, 0]}>
          <Dog {...OLD} pose={pose as any} ph={t * 14} position={[0, 0, 0]} mouth="tongue" brow="up" ears={0.5} wag={1.6} headX={-hug * 0.4} blink={hug > 0.5 ? 1 : 0} />
        </group>
      </group>
    </>
  );
};

/* half a sandwich, again */
const MAN_CURB: V3 = [-0.25, -0.42, 0.55];
const S_final: S = ({ t, k }) => {
  const give = ease(t, [LN(14) + 0.6, W('half', 1) + 0.3], [0, 1]);
  const aR: [number, number] = [-1.0 - give * 0.2, -0.2 - give * 0.55];
  const hr = handPos(MAN_CURB, 0, 1.05, 1, aR);
  const chew = t > W('sandwich', 1) + 0.3 ? Math.max(0, Math.sin(t * 12)) : 0;
  const crane = ease(k, [0.35, 1], [0, 1]);
  return (
    <>
      <Street e="night" t={t} />
      <Cam pos={mix3([0.25, 0.95, 2.6], [1.2, 3.6, 7.5], crane)} look={mix3([0.1, 0.65, 0.3], [0.1, 0.9, 0], crane)} fov={44} />
      <Char {...MAN} position={MAN_CURB} sit armR={aR} armL={[-1.0, 0.3]} mouth="smile" brow="up" headY={-0.45} lookX={1} />
      <HalfSandwich position={[hr[0] + 0.03, hr[1] + 0.03, hr[2] + 0.05]} rot={[0.3, 0.4, 0]} s={1.3} />
      <HalfSandwich position={handPos(MAN_CURB, 0, 1.05, -1, [-1.0, 0.3])} rot={[0.3, -0.2, 0]} s={1.3} />
      <Dog {...OLD} position={[0.52, SW, 0.3]} rotY={-1.0} pose="sit" mouth={chew ? 'eat' : 'tongue'} brow="up" wag={1.2} headX={0.15 + chew * 0.1} ears={0.4} />
    </>
  );
};

type Shot = { at: number; C: S };
export const SHOTS: Shot[] = [
  { at: 0, C: S_open },
  { at: LN(1), C: S_sandwich },
  { at: LN(2), C: S_walkIn },
  { at: W('shared') - 0.1, C: S_share },
  { at: LN(3), C: S_scarf },
  { at: W('called') - 0.05, C: S_biscuit },
  { at: LN(4), C: S_neighbors },
  { at: W("it's") - 0.1, C: S_neighClose },
  { at: LN(5), C: S_wait },
  { at: W('rain') - 0.1, C: S_rain },
  { at: W('snow') - 0.1, C: S_snow },
  { at: LN(6), C: S_move },
  { at: W('moved') - 0.05, C: S_window },
  { at: LN(7), C: S_chase },
  { at: W("couldn't") - 0.1, C: S_stop },
  { at: LN(8), C: S_return },
  { at: W('waited', 2) - 0.1, C: S_lie },
  { at: LN(9), C: S_seasons },
  { at: LN(10), C: S_old },
  { at: LN(11), C: S_feet },
  { at: W('young') - 0.05, C: S_man },
  { at: LN(12), C: S_head },
  { at: LN(13), C: S_tail },
  { at: R0, C: S_reunion },
  { at: LN(14), C: S_final },
];
export const shotAt = (t: number) => {
  let i = 0;
  for (let j = 0; j < SHOTS.length; j++) if (t >= SHOTS[j].at) i = j;
  const s = SHOTS[i]; const e = i + 1 < SHOTS.length ? SHOTS[i + 1].at : END;
  return { i, C: s.C, k: Math.min(1, Math.max(0, (t - s.at) / (e - s.at))) };
};
export const _three = THREE;
