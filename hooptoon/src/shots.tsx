import React from 'react';
import * as THREE from 'three';
import tl from './timeline.json';
import { Char, CharProps } from './chars';
import { ease, lin, mix3 } from './lib';
import { Ball, ChainFence, Confetti, Court, Crowd, Ground, Hoop, House, Lamp, RIM_Y, Rain, Scoreboard, Snow, Stars, Tree, arc } from './props';
import { Box, Cam, Cyl, Sky, T, V3, flatMat } from './toon';

/* ---------- timing ---------- */
const clean = (w: string) => w.toLowerCase().replace(/[^a-z']/g, '');
export const W = (word: string, nth = 0) => tl.words.filter((x) => clean(x.w) === clean(word))[nth].t0;
export const LN = (i: number) => tl.lines[i].t0;
export const END = tl.total + 1.9;
/** freeze-frame before the flashback */
export const FREEZE: [number, number] = [LN(1) - 0.5, LN(1)];
export const SWISH = LN(11) + 0.08;

/* ---------- cast ---------- */
const HS = 0.8; // hero scale: the small guy
const HERO: CharProps = { body: '#2f9be0', hat: 'hair', hatColor: '#2a1a14', scale: HS };
const T1: CharProps = { body: '#e8413a', hat: 'flat', hatColor: '#e8413a', scale: 1.38 };
const T2: CharProps = { body: '#f06a3a', hat: 'bowler', scale: 1.32 };
const T3: CharProps = { body: '#d94a7a', hat: 'beanie', hatColor: '#ffffff', scale: 1.42 };
const B1: CharProps = { body: '#2f6fd6', hat: 'hair', hatColor: '#6b3d22' };
const B2: CharProps = { body: '#4fb3e8', hat: 'beanie', hatColor: '#2f6fd6' };
const KID: CharProps = { body: '#ffd34d', hat: 'hair', hatColor: '#2a1a14', scale: 0.5 };

const HOOP_Z = -6;
const RIM: V3 = [0, RIM_Y, HOOP_Z + 0.15];

/* poses */
const HOLD: Partial<CharProps> = { armL: [-1.15, 0.32], armR: [-1.15, -0.32] };
const SHOOT: Partial<CharProps> = { armL: [-2.55, 0.18], armR: [-2.65, -0.12] };
const UP: Partial<CharProps> = { armL: [-2.9, -0.35], armR: [-2.9, 0.35] };
const fwd = (rotY: number): V3 => [Math.sin(rotY), 0, Math.cos(rotY)];
/** where the ball sits for a character at pos/rotY/scale; lift 0 = chest, 1 = above face (release) */
const handBall = (pos: V3, rotY: number, s: number, lift = 0): V3 => {
  const f = fwd(rotY); const fz = 0.44 - lift * 0.08, y = 0.93 + lift * 0.62;
  return [pos[0] + f[0] * fz * s, pos[1] + y * s, pos[2] + f[2] * fz * s];
};
const laugh = (t: number, ph = 0): Partial<CharProps> => ({ mouth: 'laugh', brow: 'up', bob: Math.abs(Math.sin(t * 12 + ph)) * 0.035, headX: -0.15 + Math.sin(t * 12 + ph) * 0.05, armL: [-0.5, 0.5], armR: [-0.4, -0.5] });
const jumpY = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI));

/* ---------- sets ---------- */
const DaySet: React.FC = () => (
  <>
    <color attach="background" args={['#9fd3ff']} />
    <fog attach="fog" args={['#bfe3ff', 30, 110]} />
    <Sky top="#3f8fe0" bottom="#d8f0ff" />
    <hemisphereLight args={['#ffffff', '#7a8a9a', 1.35]} />
    <directionalLight position={[5, 10, 6]} intensity={2.6} color="#fff6e6" castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[2048, 2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} />
    <directionalLight position={[-4, 3, 8]} intensity={0.8} />
    <Ground c="#8fbf6a" />
    <T g={Box(10, 0.04, 10)} c="#6b7180" p={[0, 0.0, -2.8]} ol={0} />
    <Court />
    <ChainFence z={-7.4} x0={-5} x1={5} />
    <Hoop position={[0, 0, HOOP_Z]} />
    {[['#e88aa0', 3, 5], ['#ffd27a', 2.6, 6.2], ['#7fd1c0', 3, 4.6], ['#b49ae8', 2.6, 6.8], ['#f4a06a', 3, 5.2]].map(([c, w, h], i) => (
      <House key={i} position={[-8 + i * 4, 0, -12]} c={c as string} w={w as number} h={h as number} seed={i + 3} />
    ))}
    <Tree position={[-6, 0, -8.5]} s={1.2} /><Tree position={[6.2, 0, -8.8]} s={1.3} c="#5bbf6a" /><Tree position={[-6.5, 0, 1]} s={1.1} c="#5bbf6a" />
  </>
);

type Night = 'clear' | 'rain' | 'snow' | 'dusk';
const NightSet: React.FC<{ t: number; w?: Night }> = ({ t, w = 'clear' }) => {
  const bg = { clear: '#1b2150', rain: '#1d2438', snow: '#2c3358', dusk: '#6a4a7a' }[w];
  return (
    <>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 14, w === 'rain' ? 45 : 70]} />
      <Sky top={w === 'dusk' ? '#2a2a6a' : '#0c1030'} bottom={w === 'dusk' ? '#ff9a6a' : w === 'snow' ? '#5a6390' : '#4a4a8a'} />
      {(w === 'clear' || w === 'dusk') && <Stars n={500} />}
      <hemisphereLight args={['#9aa8ff', '#2a2440', w === 'snow' ? 1.0 : 0.75]} />
      <directionalLight position={[-6, 8, 4]} intensity={0.55} color="#a9b8ff" />
      <directionalLight position={[2, 3, 8]} intensity={0.6} color="#c8d0ff" />
      <Ground c={w === 'snow' ? '#e9eef8' : '#4c5a52'} />
      <T g={Box(10, 0.04, 10)} c={w === 'snow' ? '#dfe6f4' : '#3a3f4c'} p={[0, 0, -2.8]} ol={0} />
      <Court tint={w === 'snow' ? '#c8d4ee' : w === 'rain' ? '#8a9ab8' : '#a9b0d0'} />
      {w === 'snow' && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -3]}><circleGeometry args={[5.5, 40]} /><primitive object={flatMat('#eef3ff', 0.55)} attach="material" /></mesh>}
      {w === 'rain' && [[-1, -1.5, 0.7], [1.6, -3.5, 0.5], [-1.8, -4.5, 0.6], [0.8, -0.8, 0.4]].map(([x, z, r], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.012, z]} scale={[1, 0.6, 1]}><circleGeometry args={[r, 28]} /><primitive object={flatMat('#9fb6e8', 0.45)} attach="material" /></mesh>
      ))}
      <ChainFence z={-7.4} x0={-5} x1={5} />
      <Hoop position={[0, 0, HOOP_Z]} />
      <Lamp position={[-2.4, 0, -2.2]} intensity={w === 'snow' ? 8 : 10} />
      {[['#5a4f8a', 3, 5], ['#4a5a8a', 2.6, 6.2], ['#6a4f7a', 3, 4.6], ['#4f5f8a', 2.6, 6.8], ['#5a4a7a', 3, 5.2]].map(([c, wd, h], i) => (
        <House key={i} position={[-8 + i * 4, 0, -12]} c={c as string} w={wd as number} h={h as number} seed={i + 3} lit />
      ))}
      {w === 'rain' && <Rain t={t} center={[0, 0, -2]} />}
      {w === 'snow' && <Snow t={t} />}
    </>
  );
};

const Arena: React.FC<{ time?: string; home?: number; away?: number; cheer?: number; flash?: boolean; lights?: number }> = ({ time = '0:03', home = 78, away = 79, cheer = 0.15, flash, lights = 1 }) => (
  <>
    <color attach="background" args={['#14122a']} />
    <fog attach="fog" args={['#14122a', 16, 40]} />
    <hemisphereLight args={['#d8dcff', '#3a2a30', 0.9 * lights]} />
    <directionalLight position={[3, 10, 5]} intensity={2.3 * lights} color="#fff4e6" castShadow shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <directionalLight position={[-3, 4, 8]} intensity={0.9 * lights} />
    <Ground c="#2a2840" />
    <Court wood size={8} />
    <Hoop position={[0, 0, HOOP_Z]} />
    <Crowd z0={-8.2} cols={18} rows={5} cheer={cheer} />
    <group position={[-5.2, 0, -2.5]} rotation={[0, Math.PI / 2, 0]}><Crowd z0={0} cols={14} rows={4} cheer={cheer} seed={8} /></group>
    <group position={[5.2, 0, -2.5]} rotation={[0, -Math.PI / 2, 0]}><Crowd z0={0} cols={14} rows={4} cheer={cheer} seed={11} /></group>
    <Scoreboard position={[0, 6.6, -9.5]} time={time} home={home} away={away} scale={1.3} flash={flash} />
    {[-3, 0, 3].map((x) => <T key={x} g={Cyl(0.35, 0.5, 0.25, 16)} c="#fff6d8" em="#fff2c0" emI={1.3} p={[x, 9, -3]} ol={0} shadow={false} />)}
  </>
);

/* ---------- shots ---------- */
type S = React.FC<{ t: number; k: number }>;

/* cold open: 3 seconds left */
const HERO_G: V3 = [0.5, 0, -2.1];
const T1_G: V3 = [0.35, 0, -3.05];
const S_openWide: S = ({ t, k }) => (
  <>
    <Arena />
    <Cam pos={mix3([1.7, 2.0, 2.4], [1.3, 1.8, 1.3], k)} look={[0.3, 2.3, -4.5]} fov={52} />
    <Char {...HERO} {...HOLD} position={HERO_G} rotY={Math.PI} mouth="line" brow="angry" />
    <Ball position={handBall(HERO_G, Math.PI, HS)} />
    <Char {...T1} {...UP} position={T1_G} mouth="grin" brow="angry" bob={Math.abs(Math.sin(t * 5)) * 0.03} />
  </>
);
const S_openClose: S = ({ t, k }) => (
  <>
    <Arena />
    <Cam pos={mix3([2.7, 0.55, -1.0], [2.45, 0.5, -1.3], k)} look={[0.45, 1.45, -2.6]} fov={56} />
    <Char {...HERO} {...HOLD} position={HERO_G} rotY={Math.PI - 0.25} mouth="line" brow="angry" headX={-0.45} lookY={1} />
    <Ball position={handBall(HERO_G, Math.PI - 0.25, HS)} />
    <Char {...T1} {...UP} position={T1_G} rotY={0.15} mouth="grin" brow="angry" headX={0.35} lookY={-1} />
  </>
);

/* flashback: day court */
const S_dayWide: S = ({ t, k }) => {
  const d = Math.abs(Math.sin(t * 5.5)); // dribble
  const p2: V3 = [-1.0, 0, -2.6];
  return (
    <>
      <DaySet />
      <Cam pos={mix3([2.2, 2.4, 4.4], [1.8, 2.2, 3.6], k)} look={[0.2, 1.3, -2.4]} fov={50} />
      <Char {...T2} position={p2} rotY={0.6} armR={[-0.9, -0.3]} mouth="grin" brow="flat" bob={d * 0.02} />
      <Ball position={[p2[0] + 0.55, 0.13 + d * 1.0, p2[2] + 0.5]} spin={t * 6} />
      <Char {...T1} {...UP} position={[0.2, 0, -3.6]} rotY={-0.6} mouth="smile" />
      <Char {...T3} position={[1.4, 0, -2.2]} rotY={-0.9} armL={[-0.8, 0.6]} armR={[-0.8, -0.6]} mouth="smile" />
      <Char {...HERO} position={[1.7, 0, -0.3]} rotY={-0.6} mouth="line" brow="up" armL={[-0.4, 0.3]} armR={[-0.4, -0.3]} />
    </>
  );
};
const S_lineup: S = ({ t, k }) => {
  const x = ease(k, [0, 0.85], [-1.6, 1.35]);
  const y = ease(k, [0, 0.85], [2.05, 1.05]);
  return (
    <>
      <DaySet />
      <Cam pos={[x * 0.85, y, 1.6]} look={[x, y - 0.05, -1.5]} fov={44} />
      <Char {...T3} position={[-1.7, 0, -1.6]} mouth="smile" brow="flat" armL={[0, 0.3]} armR={[0, -0.3]} />
      <Char {...T1} position={[-0.55, 0, -1.6]} mouth="smile" />
      <Char {...T2} position={[0.55, 0, -1.6]} mouth="smile" />
      <Char {...HERO} position={[1.45, 0, -1.6]} rotY={-0.15} mouth="o" brow="up" headX={-0.35} headY={0.25} armL={[-0.3, 0.9]} armR={[-0.3, -0.9]} />
    </>
  );
};
const S_pass: S = ({ t, k }) => {
  const per = 1.05; const ph = ((t - LN(3)) % per) / per; const dir = Math.floor((t - LN(3)) / per) % 2;
  const a: V3 = [-1.45, 1.85, -2.8], b: V3 = [1.55, 1.85, -2.8];
  const bp = dir ? arc(b, a, 0.9, ph) : arc(a, b, 0.9, ph);
  const jump = jumpY(lin(ph, [0.2, 0.75], [0, 1]));
  return (
    <>
      <DaySet />
      <Cam pos={[0.1, 1.55, 2.4]} look={[0.05, 1.7, -2.8]} fov={48} />
      <Char {...T2} position={[-1.9, 0, -2.8]} rotY={Math.PI / 2} {...(dir ? HOLD : UP)} mouth="grin" />
      <Char {...T3} position={[2.0, 0, -2.8]} rotY={-Math.PI / 2} {...(dir ? UP : HOLD)} mouth="grin" />
      <Char {...HERO} {...UP} position={[0.05, jump * 0.32, -2.8]} mouth="o" brow="sad" headX={-0.5} lookY={1} />
      <Ball position={bp} spin={t * 9} />
      <Char {...T1} position={[-0.9, 0, -5.0]} rotY={0.3} {...laugh(t)} />
    </>
  );
};
const S_laugh: S = ({ t, k }) => (
  <>
    <DaySet />
    <Cam pos={mix3([0, 0.95, 0.4], [0, 0.9, 0.15], k)} look={[0, 2.5, -1.6]} fov={58} roll={Math.sin(t * 3) * 0.03} />
    <Char {...T1} position={[0, 0, -1.6]} {...laugh(t)} armR={[-1.0, -0.15]} headX={0.25} />
    <Char {...T2} position={[-1.05, 0, -1.25]} rotY={0.5} {...laugh(t, 1)} headX={0.2} />
    <Char {...T3} position={[1.1, 0, -1.2]} rotY={-0.5} {...laugh(t, 2)} headX={0.2} />
  </>
);
const S_heroSad: S = ({ t, k }) => (
  <>
    <DaySet />
    <Cam pos={mix3([0.35, 1.15, 1.25], [0.25, 1.1, 0.95], k)} look={[0, 1.08, 0]} fov={44} />
    <Char {...HERO} {...HOLD} position={[0, 0, 0]} rotY={0.1} mouth="frown" brow="up" headX={0.3} lookY={-1} />
    <Ball position={handBall([0, 0, 0], 0.1, HS)} />
  </>
);

/* practice */
const SHOT_HERO: V3 = [0.3, 0, -2.4];
/** one practice shot: hold → jump → release → flight; make or miss */
const Practice: React.FC<{ t: number; t0: number; make?: boolean; hero?: CharProps; face?: Partial<CharProps> }> = ({ t, t0, make = true, hero = HERO, face }) => {
  const u = t - t0;
  const j = jumpY(lin(u, [0.15, 0.75], [0, 1]));
  const rel = 0.45, land = rel + 0.85;
  const rotY = Math.PI - 0.05;
  const pos: V3 = [SHOT_HERO[0], j * 0.35, SHOT_HERO[2]];
  let bp: V3;
  if (u < rel) bp = handBall(pos, rotY, HS, lin(u, [0.1, rel], [0, 1]));
  else if (u < land) {
    const tgt: V3 = make ? [RIM[0], RIM[1] + 0.12, RIM[2]] : [RIM[0] + 0.2, RIM[1] + 0.05, RIM[2] - 0.12];
    bp = arc(handBall([SHOT_HERO[0], 0.35, SHOT_HERO[2]], rotY, HS, 1), tgt, 1.1, (u - rel) / (land - rel));
  } else {
    const v = u - land;
    bp = make ? [RIM[0], Math.max(0.13, RIM[1] + 0.12 - v * v * 9.8 * 0.5 - v * 1.5), RIM[2]] : [RIM[0] + 0.2 + v * 1.4, Math.max(0.13, RIM[1] + 0.05 + v * 2.2 - v * v * 6), RIM[2] - 0.12 + v * 0.4];
  }
  return (
    <>
      <Char {...hero} {...(u < rel + 0.1 ? (u < 0.12 ? HOLD : SHOOT) : SHOOT)} position={pos} rotY={rotY} mouth="line" brow="angry" {...face} />
      <Ball position={bp} spin={u * 8} />
    </>
  );
};
const S_nightWide: S = ({ t, k }) => (
  <>
    <NightSet t={t} />
    <Cam pos={mix3([2.4, 1.45, 0.7], [2.1, 1.4, 0.3], k)} look={[0.05, 1.75, -3.6]} fov={54} />
    <Practice t={t} t0={LN(5) + 0.1} make={false} />
  </>
);
const S_nightClose: S = ({ t, k }) => (
  <>
    <NightSet t={t} />
    <Cam pos={mix3([0.15, 1.2, -3.85], [0.2, 1.18, -3.5], k)} look={[0.3, 1.12, -2.4]} fov={42} />
    <Char {...HERO} {...HOLD} position={SHOT_HERO} rotY={Math.PI} mouth="line" brow="angry" headX={-0.1} />
    <Ball position={handBall(SHOT_HERO, Math.PI, HS)} />
  </>
);
const S_rain: S = ({ t, k }) => (
  <>
    <NightSet t={t} w="rain" />
    <Cam pos={mix3([1.9, 1.4, 0.4], [1.6, 1.35, 0.0], k)} look={[0, 1.9, -4.5]} fov={50} />
    <Practice t={t} t0={LN(6) - 0.05} hero={{ ...HERO, hat: 'hair' }} />
  </>
);
const S_snow: S = ({ t, k }) => (
  <>
    <NightSet t={t} w="snow" />
    <Cam pos={mix3([-1.0, 1.25, 0.4], [-0.85, 1.2, 0.05], k)} look={[0.1, 1.7, -3.3]} fov={54} />
    <Practice t={t} t0={LN(7) - 0.05} hero={{ ...HERO, hat: 'beanie', hatColor: '#e8413a' }} />
  </>
);
/* montage: quick cuts, the ball keeps dropping through, time of day changes */
const MONT: { w: Night | 'day'; cam: [V3, V3] }[] = [
  { w: 'dusk', cam: [[0.6, 2.5, -4.6], [0, 2.3, -6]] },
  { w: 'day', cam: [[-1.2, 2.1, -3.6], [0, 2.4, -6]] },
  { w: 'clear', cam: [[0.9, 1.8, -4.2], [0, 2.5, -6]] },
  { w: 'rain', cam: [[-0.7, 2.6, -4.4], [0, 2.3, -6]] },
  { w: 'snow', cam: [[0.8, 2.2, -4.0], [0, 2.4, -6]] },
  { w: 'clear', cam: [[-0.9, 1.9, -4.3], [0, 2.5, -6]] },
];
const S_montage: S = ({ t }) => {
  const cut = 0.32; const i = Math.min(MONT.length - 1, Math.floor((t - LN(8)) / cut)); const u = (t - LN(8) - i * cut) / cut;
  const m = MONT[i];
  const by = RIM[1] + 0.55 - u * 1.1;
  return (
    <>
      {m.w === 'day' ? <DaySet /> : <NightSet t={t} w={m.w} />}
      <Hoop position={[0, 0, HOOP_Z]} net={Math.max(0, u - 0.45) * 2.2} />
      <Cam pos={m.cam[0]} look={m.cam[1]} fov={44} roll={(i % 2 ? 1 : -1) * 0.06} />
      <Ball position={[RIM[0], by, RIM[2]]} spin={t * 10} />
    </>
  );
};

/* back to the game */
const S_scoreClose: S = ({ t, k }) => (
  <>
    <Arena />
    <Cam pos={mix3([0.2, 5.9, -5.8], [0.1, 6.2, -6.6], k)} look={[0, 6.55, -9.5]} fov={40} />
  </>
);
const S_receive: S = ({ t, k }) => {
  const u = lin(t, [W('three', 1) - 0.05, W('three', 1) + 0.5], [0, 1]);
  const bp = u < 1 ? arc([-3.2, 1.1, -0.4], handBall(HERO_G, Math.PI, HS), 0.4, u) : handBall(HERO_G, Math.PI, HS);
  return (
    <>
      <Arena />
      <Cam pos={mix3([1.5, 2.1, 1.4], [1.15, 1.9, 0.6], k)} look={[0.3, 1.9, -4.5]} fov={50} />
      <Char {...B1} {...SHOOT} position={[-3.6, 0, -0.2]} rotY={1.4} mouth="o" />
      <Char {...HERO} {...(u < 0.9 ? { armL: [-1.4, 0.6], armR: [-1.4, -0.6] } as Partial<CharProps> : HOLD)} position={HERO_G} rotY={Math.PI} mouth="line" brow="angry" />
      <Ball position={bp} spin={u * 8} />
      <Char {...T1} {...UP} position={T1_G} mouth="grin" brow="angry" bob={Math.abs(Math.sin(t * 5)) * 0.03} />
    </>
  );
};
/* slow motion jump + release */
const REL = LN(10) + 0.75;
const RELP: V3 = handBall([HERO_G[0], 0.42, HERO_G[2]], Math.PI, HS, 1);
const flightU = (t: number) => lin(t, [REL, SWISH], [0, 1]);
const flightP = (t: number): V3 => arc(RELP, [RIM[0], RIM[1] + 0.13, RIM[2]], 1.9, Math.pow(flightU(t), 0.92));
const S_jump: S = ({ t, k }) => {
  const u = lin(t, [LN(10) - 0.1, REL + 0.5], [0, 1]);
  const j = jumpY(u);
  const pos: V3 = [HERO_G[0], j * 0.42, HERO_G[2]];
  const bp = t < REL ? handBall(pos, Math.PI, HS, lin(t, [LN(10), REL], [0, 1])) : flightP(t);
  const jt = jumpY(lin(t, [LN(10) + 0.25, REL + 0.7], [0, 1]));
  return (
    <>
      <Arena cheer={0} lights={0.85} />
      <Cam pos={mix3([-1.1, 0.4, -4.1], [-1.0, 0.35, -4.3], k)} look={[0.45, 1.75, -2.3]} fov={56} />
      <Char {...HERO} {...(t < LN(10) + 0.12 ? HOLD : SHOOT)} position={pos} rotY={Math.PI} mouth="line" brow="angry" headX={-0.3} />
      <Ball position={bp} spin={t * 5} />
      <Char {...T1} {...UP} position={[T1_G[0], jt * 0.25, T1_G[2]]} mouth="o" brow="up" headX={-0.3} />
    </>
  );
};
const S_flight: S = ({ t, k }) => {
  const bp = flightP(t);
  const cp: V3 = [bp[0] + 1.3, bp[1] + 0.25, bp[2] + 1.9];
  return (
    <>
      <Arena cheer={0} lights={0.85} />
      <Cam pos={cp} look={[bp[0] * 0.5, bp[1] - 0.15, bp[2] - 1.2]} fov={50} />
      <Ball position={bp} spin={t * 5} />
      <Char {...HERO} {...SHOOT} position={[HERO_G[0], 0.1, HERO_G[2]]} rotY={Math.PI} mouth="line" brow="angry" />
      <Char {...T1} {...UP} position={T1_G} mouth="o" brow="up" headX={-0.4} />
    </>
  );
};
const S_swish: S = ({ t, k }) => {
  const v = Math.max(0, t - SWISH);
  const by = RIM[1] + 0.13 - v * 2.6 - v * v * 4;
  const sh = Math.max(0, 1 - v * 3) * 0.05;
  return (
    <>
      <Arena cheer={lin(v, [0, 0.4], [0, 1])} home={v > 0.05 ? 81 : 78} flash={v > 0.05} time={v > 0.05 ? '0:00' : '0:01'} />
      <Hoop position={[0, 0, HOOP_Z]} net={v} glow={Math.max(0, 0.4 - v)} />
      <Cam pos={[0.85 + Math.sin(t * 80) * sh, RIM[1] + 0.25 + Math.cos(t * 70) * sh, RIM[2] + 1.55]} look={[0, RIM[1] - 0.15, RIM[2]]} fov={44} />
      {by > -1 && <Ball position={t < SWISH ? flightP(t) : [RIM[0], Math.max(0.13, by), RIM[2]]} spin={t * 5} />}
    </>
  );
};
const S_erupt: S = ({ t, k }) => (
  <>
    <Arena cheer={1} home={81} time="0:00" flash={Math.floor(t * 6) % 2 === 0} />
    <Confetti t={t} start={SWISH + 0.35} center={[0, 0, -3]} area={9} />
    <Cam pos={mix3([2.6, 2.4, 3.6], [2.1, 2.2, 2.8], k)} look={[0, 1.6, -3]} fov={50} />
    <Char {...HERO} {...UP} position={[HERO_G[0], Math.abs(Math.sin(t * 7)) * 0.15, HERO_G[2]]} rotY={0.4} mouth="laugh" brow="up" />
    <Char {...T1} position={T1_G} rotY={-0.4} mouth="o" brow="up" armL={[0, 0.1]} armR={[0, -0.1]} />
    <Char {...B1} {...UP} position={[-1.6, Math.abs(Math.sin(t * 7 + 1)) * 0.12, -1.4]} rotY={0.6} mouth="laugh" brow="up" />
    <Char {...B2} {...UP} position={[2.0, Math.abs(Math.sin(t * 7 + 2)) * 0.12, -1.2]} rotY={-0.4} mouth="laugh" brow="up" />
  </>
);
const S_shoulders: S = ({ t, k }) => {
  const b = Math.abs(Math.sin(t * 6)) * 0.06;
  return (
    <>
      <Arena cheer={1} home={81} time="0:00" />
      <Confetti t={t} start={SWISH + 0.35} center={[0, 0, -2]} area={8} />
      <Cam pos={mix3([0.3, 1.5, 2.6], [0.2, 1.6, 2.0], k)} look={[0, 2.05, -1]} fov={48} />
      <Char {...B1} position={[-0.38, b, -0.9]} armL={[0, 0.2]} armR={[-2.6, 0.5]} mouth="laugh" brow="up" />
      <Char {...B2} position={[0.38, b, -0.9]} armL={[-2.6, -0.5]} armR={[0, -0.2]} mouth="laugh" brow="up" />
      <Char {...HERO} position={[0, 1.3 + b, -0.7]} sit {...UP} mouth="laugh" brow="up" headX={-0.15} />
      <Char {...T1} position={[-1.9, 0, -3.4]} rotY={0.4} mouth="o" brow="up" />
      <Char {...T3} position={[1.9, 0, -3.6]} rotY={-0.4} mouth="o" brow="sad" />
    </>
  );
};
const S_stunned: S = ({ t, k }) => (
  <>
    <Arena cheer={1} home={81} time="0:00" />
    <Confetti t={t} start={SWISH + 0.35} center={[0, 0, -2]} area={8} />
    <Cam pos={mix3([0.25, 2.15, -1.1], [0.2, 2.1, -1.45], k)} look={[-0.1, 2.0, -3.2]} fov={44} />
    <Char {...T1} position={[-0.1, 0, -3.2]} rotY={0.05} mouth={t > W('anymore') + 0.45 ? 'smile' : 'o'} brow="up" armL={[-1.2, 0.7]} armR={[-1.2, -0.7 + Math.abs(Math.sin(t * 10)) * 0.25]} />
  </>
);
/* the twist: a kid in the stands */
const KID_P: V3 = [-0.35, 0.6 + 0.6 * 1, -8.2 - 0.75 * 1];
const S_kid: S = ({ t, k }) => {
  const smile = t > W('watching') + 0.15;
  return (
    <>
      <Arena cheer={1} home={81} time="0:00" />
      <Confetti t={t} start={SWISH + 0.35} center={[0, 0, -6]} area={8} />
      <Cam pos={mix3([-0.2, 1.9, -5.3], [-0.3, 1.85, -7.0], ease(k, [0, 0.8], [0, 1]))} look={[-0.35, 1.78, -9]} fov={42} />
      <T g={Box(1.1, 0.5, 0.6)} c="#454b78" p={[-0.35, 0.95, -8.95]} ol={0.01} />
      <Char {...KID} position={[KID_P[0], 1.2, -8.95]} {...HOLD} mouth={smile ? 'grin' : 'o'} brow="up" lookY={0.6} />
      <Ball position={handBall([KID_P[0], 1.2, -8.95], 0, 0.5)} r={0.085} />
    </>
  );
};

type Shot = { at: number; C: S };
export const SHOTS: Shot[] = [
  { at: 0, C: S_openWide },
  { at: W('everyone') - 0.05, C: S_openClose },
  { at: LN(1), C: S_dayWide },
  { at: LN(2), C: S_lineup },
  { at: LN(3), C: S_pass },
  { at: LN(4), C: S_laugh },
  { at: W('go') - 0.05, C: S_heroSad },
  { at: LN(5), C: S_nightWide },
  { at: W('practiced') - 0.1, C: S_nightClose },
  { at: LN(6), C: S_rain },
  { at: LN(7), C: S_snow },
  { at: LN(8), C: S_montage },
  { at: LN(9), C: S_scoreClose },
  { at: W('three', 1) - 0.1, C: S_receive },
  { at: LN(10), C: S_jump },
  { at: REL + 0.35, C: S_flight },
  { at: SWISH - 0.45, C: S_swish },
  { at: SWISH + 0.85, C: S_erupt },
  { at: LN(12), C: S_shoulders },
  { at: W('anymore') - 0.1, C: S_stunned },
  { at: LN(13), C: S_kid },
];

export const shotAt = (t: number) => {
  let i = 0;
  for (let j = 0; j < SHOTS.length; j++) if (t >= SHOTS[j].at) i = j;
  const s = SHOTS[i]; const e = i + 1 < SHOTS.length ? SHOTS[i + 1].at : END;
  return { i, C: s.C, k: Math.min(1, Math.max(0, (t - s.at) / (e - s.at))) };
};
export const _unused = THREE;
