import React from 'react';
import * as THREE from 'three';
import { SHOTS, TEXT } from '../config';
import { range, lerp, noise1, ease } from '../lib/anim';
import { Easing } from 'remotion';
import { Stage, CameraRig, FresnelLight, Lens, Dust, Glow, FilmSpiral, Iris, CineCamera, Tripod, Clapper } from '../three/parts';

type V3 = [number, number, number];
const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* 1. Studiya sveti zulmatda yonadi */
const LightShot: React.FC<{ f: number }> = ({ f }) => {
  const { dur } = SHOTS.light;
  const t = range(f, 0, dur, 0, 1, Easing.bezier(0.3, 0, 0.4, 1));
  // miltillab yonish
  let on = 0;
  if (f > 34 && f < 62) on = noise1(f * 0.9) > 0.55 ? 0.4 + noise1(f * 2.1) * 0.6 : 0.04;
  else if (f >= 62) on = range(f, 62, 75, 0.6, 1) * (0.94 + 0.06 * noise1(f * 0.15));
  const pos = mix([-2.4, 0.3, 8.5], [-0.9, 0.05, 4.4], t);
  return (
    <>
      <Stage fog={['#05040a', 5, 22]} env={0.25} />
      <CameraRig pos={pos} target={[0.7, -0.1, 0]} fov={32} roll={lerp(-0.04, 0.01, t)} />
      <ambientLight intensity={0.05} color="#7a6cff" />
      <directionalLight position={[-4, 3, -6]} intensity={0.9} color="#8a7bff" />
      <directionalLight position={[5, 2, 3]} intensity={0.12} color="#9fb2ff" />
      <FresnelLight on={on} position={[-0.3, 0, 0]} rotation={[0.08, -0.85, 0]} />
      <FresnelLight on={0.12} position={[-4.5, 0.8, -7]} rotation={[0, 0.6, 0]} beam={2.2} />
      <Tripod position={[3.4, 0.2, -4]} height={2.6} />
      <Dust frame={f} count={700} box={[8, 5, 6]} center={[-1.5, 0, 2]} color="#ffe6c8" size={0.022} opacity={0.15 + on * 0.7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.6, 0]}><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#060608" roughness={0.35} metalness={0.4} /></mesh>
    </>
  );
};

/* 2. Obyektiv makro */
const LensShot: React.FC<{ f: number }> = ({ f }) => {
  const { dur } = SHOTS.lens;
  const t = range(f, 0, dur, 0, 1, Easing.bezier(0.35, 0, 0.35, 1));
  const ang = lerp(1.35, 0.42, t);
  const rad = lerp(1.35, 2.35, t);
  const pos: V3 = [Math.sin(ang) * rad, lerp(0.42, 0.12, t), Math.cos(ang) * rad + 0.5];
  const sweep = lerp(-4, 4, range(f, 10, dur - 10));
  return (
    <>
      <Stage fog={['#040308', 3, 12]} env={0.5} />
      <CameraRig pos={pos} target={[0, 0, lerp(0.55, 1.05, t)]} fov={30} roll={lerp(0.06, -0.02, t)} />
      <ambientLight intensity={0.03} />
      <spotLight position={[sweep, 3, 3]} angle={0.35} penumbra={1} intensity={60} color="#e8e6ff" distance={14} decay={1.8} />
      <pointLight position={[-2.5, 1.2, -1.5]} intensity={18} color="#7c5cff" distance={8} />
      <pointLight position={[2.2, -1.2, 2.5]} intensity={4} color="#ffcf9a" distance={8} />
      <Lens focus={t * 0.18} glowOpacity={0.12} />
      <Dust frame={f + 400} count={300} box={[4, 3, 4]} center={[0, 0, 1]} color="#cbb8ff" size={0.012} opacity={0.5} seed={3} />
    </>
  );
};

/* 3. Kinoplyonka spirali — pastga uchish */
const FilmShot: React.FC<{ f: number }> = ({ f }) => {
  const { dur } = SHOTS.film;
  const t = range(f, 0, dur, 0, 1, Easing.bezier(0.4, 0, 0.6, 1));
  const y = lerp(1.6, -2.4, t);
  const r = lerp(0, 2.4, t);
  return (
    <>
      <Stage fog={['#070510', 2, 9]} env={0.3} bg="#020205" />
      <CameraRig pos={[0.25, y, 0.25]} target={[0, y - 6, 0]} fov={lerp(55, 62, t)} up={[Math.cos(r), 0, Math.sin(r)]} />
      <ambientLight intensity={0.05} />
      <pointLight position={[0, y - 5.5, 0]} intensity={40} color="#8f6bff" distance={10} decay={1.4} />
      <pointLight position={[0, y + 0.6, 0]} intensity={6} color="#ffe2c4" distance={4} />
      <group rotation={[0, -t * 1.2, 0]}>
        <FilmSpiral turns={9} radius={1.7} pitch={1.0} width={0.62} offset={-t * 1.5} />
      </group>
      <Glow position={[0, y - 7.5, 0]} scale={4} color="#8f6bff" opacity={0.6} />
      <Dust frame={f + 800} count={400} box={[3, 6, 3]} center={[0, y - 3, 0]} color="#d8ccff" size={0.015} opacity={0.6} seed={5} />
    </>
  );
};

/* 4. Diafragma: yopiladi, ochiladi, ichidan o'tamiz */
const IrisShot: React.FC<{ f: number }> = ({ f }) => {
  const { dur } = SHOTS.iris;
  const t = range(f, 0, dur, 0, 1, Easing.bezier(0.45, 0, 0.7, 1));
  // tiqillab yopilish (zinapoya kabi qadamlar) va keng ochilish
  const steps = Math.floor(range(f, 8, 58, 0, 5, (x) => x));
  const closing = 0.42 - steps * 0.07;
  const open = f < 62 ? Math.max(0.06, closing) : lerp(0.07, 1.25, range(f, 66, dur - 4, 0, 1, Easing.bezier(0.6, 0, 0.3, 1)));
  const pos: V3 = [lerp(0.9, 0, t), lerp(0.5, 0, t), lerp(5.4, 0.6, t)];
  const glow = (0.7 + 0.3 * range(f, 62, dur)) * (1 - 0.55 * range(f, 80, dur));
  return (
    <>
      <Stage fog={['#030207', 4, 14]} env={1.1} />
      <CameraRig pos={pos} target={[lerp(0.9, 0, t), 0, -0.5]} fov={34} roll={lerp(0.15, -0.25, t)} />
      <ambientLight intensity={0.25} color="#8f7bff" />
      <spotLight position={[3, 3, 4]} angle={0.7} penumbra={1} intensity={120} color="#dcd6ff" distance={16} decay={1.5} />
      <pointLight position={[-1.5, 1.5, 2.5]} intensity={14} color="#ffffff" distance={8} />
      <pointLight position={[-3, -2, 2]} intensity={6} color="#7c5cff" distance={10} />
      <Iris open={open} ringSpin={t * 0.35} />
      <mesh position={[0, 0, -0.6]}><circleGeometry args={[1.4, 64]} /><meshBasicMaterial color={new THREE.Color('#d9ccff').multiplyScalar(1.4 * glow)} toneMapped={false} /></mesh>
      <pointLight position={[0, 0, -0.3]} intensity={10 * glow} color="#a88cff" distance={4} />
      <Glow position={[0, 0, -0.2]} scale={3.2} color="#b9a2ff" opacity={0.55 * glow} />
      <Glow position={[0, 0, -0.2]} scale={9} color="#6a4cff" opacity={0.25 * glow} />
    </>
  );
};

/* 5. Kino-kamera shtativda */
const CameraShot: React.FC<{ f: number }> = ({ f }) => {
  const { dur } = SHOTS.camera;
  const t = range(f, 0, dur, 0, 1, Easing.bezier(0.3, 0, 0.5, 1));
  const ang = lerp(1.45, 0.15, t);
  const rad = lerp(4.6, 3.6, t);
  const pos: V3 = [Math.sin(ang) * rad, lerp(0.2, 0.75, t), Math.cos(ang) * rad + 0.3];
  return (
    <>
      <Stage fog={['#06050c', 4, 16]} env={0.45} />
      <CameraRig pos={pos} target={[0, 0.25, 0.5]} fov={33} roll={lerp(-0.03, 0.03, t)} />
      <ambientLight intensity={0.04} color="#8f7bff" />
      <spotLight position={[3, 4, 4]} angle={0.4} penumbra={1} intensity={35} color="#e6e2ff" distance={16} />
      <pointLight position={[-2, 1.5, -2.5]} intensity={30} color="#7c5cff" distance={9} />
      <FresnelLight on={1} position={[-2.6, 1.2, -6]} rotation={[-0.1, 0.45, 0]} beam={0.7} />
      <CineCamera frame={f} position={[0, 0, 0]} rotation={[0, 0, 0]} focus={t * 0.2} logo={TEXT.studio} />
      <Tripod position={[0, -0.5, -0.1]} height={2.2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.7, 0]}><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#07070a" roughness={0.3} metalness={0.5} /></mesh>
      <Dust frame={f + 1200} count={500} box={[8, 5, 8]} color="#ffe6c8" size={0.02} opacity={0.5} seed={7} />
    </>
  );
};

/* 6. Xlopushka */
export const SLATE_SNAP = 45;
const SlateShot: React.FC<{ f: number }> = ({ f }) => {
  const { dur } = SHOTS.slate;
  const t = range(f, 0, dur, 0, 1, ease);
  const close = f < 30 ? 0 : range(f, 30, SLATE_SNAP, 0, 1, Easing.in(Easing.cubic));
  const shake = f >= SLATE_SNAP ? Math.exp(-(f - SLATE_SNAP) / 4) * 0.025 : 0;
  const pos: V3 = [lerp(0.9, 0.2, t) + Math.sin(f * 2.7) * shake, lerp(0.9, 0.35, t) + Math.cos(f * 3.1) * shake, lerp(4.4, 3.5, t)];
  return (
    <>
      <Stage fog={['#05040a', 4, 12]} env={0.35} />
      <CameraRig pos={pos} target={[0, 0.3, 0]} fov={34} roll={lerp(0.08, 0, t)} />
      <ambientLight intensity={0.05} />
      <spotLight position={[-2.5, 3.5, 3.5]} angle={0.45} penumbra={0.9} intensity={45} color="#f2efff" distance={14} />
      <pointLight position={[2.5, 1.5, -1.5]} intensity={20} color="#7c5cff" distance={8} />
      <group rotation={[0, -0.12, 0.03]}>
        <Clapper close={close} prod={TEXT.slateProd} director={TEXT.slateDirector} cam={TEXT.slateCamera} />
      </group>
      <Dust frame={f + 1600} count={300} box={[5, 4, 3]} color="#ffffff" size={0.015} opacity={0.4} seed={9} />
    </>
  );
};

/* 7. Sarlavha foni: obyektiv bizga qaraydi */
const TitleShot: React.FC<{ f: number }> = ({ f }) => {
  const { dur } = SHOTS.title;
  const t = range(f, 0, dur, 0, 1, Easing.bezier(0.2, 0, 0.4, 1));
  return (
    <>
      <Stage fog={['#030207', 3, 10]} env={0.5} />
      <CameraRig pos={[lerp(0.3, 0, t), lerp(-0.05, 0.05, t), lerp(2.6, 3.6, t)]} target={[0, 0, 0.8]} fov={34} />
      <ambientLight intensity={0.03} />
      <pointLight position={[2.5, 2, 3]} intensity={10} color="#d6ccff" distance={10} />
      <pointLight position={[-2, -1, 2]} intensity={8} color="#7c5cff" distance={10} />
      <Lens focus={0.05 + t * 0.05} glowOpacity={0.35 + 0.2 * Math.sin(f / 20)} position={[0, 0, 0]} />
      <Dust frame={f + 2000} count={500} box={[6, 4, 3]} center={[0, 0, 1.5]} color="#cdbbff" size={0.015} opacity={0.6} seed={11} />
    </>
  );
};

export const World: React.FC<{ frame: number }> = ({ frame }) => {
  const S = SHOTS;
  const at = (s: { from: number; dur: number }) => frame >= s.from && frame < s.from + s.dur;
  if (at(S.light)) return <LightShot f={frame - S.light.from} />;
  if (at(S.lens)) return <LensShot f={frame - S.lens.from} />;
  if (at(S.film)) return <FilmShot f={frame - S.film.from} />;
  if (at(S.iris)) return <IrisShot f={frame - S.iris.from} />;
  if (at(S.camera)) return <CameraShot f={frame - S.camera.from} />;
  if (at(S.slate)) return <SlateShot f={frame - S.slate.from} />;
  return <TitleShot f={frame - S.title.from} />;
};
