import React from 'react';
import { Chicken, Kid } from '../chars';
import { Ctx, easeInOut, easeOut, hop, lerp, pop, prog, wob } from '../kit';
import { Gavel, TapeRoll, Zzz } from '../props';
import { Crew, move, shakeAt } from './ep1_3d';
import { Dust3D } from './fx3d';
import { JunkPlane } from './props3d';
import { GarageSet, Sign } from './sets';
import { SkySet } from './sky';
import { CHICK_BOX, Cutout } from './Sprite';
import { Box as B, Stage3D, V3 } from './stage';
import { blueprint, planks } from './tex';

const TAPE_BOX = { x: -80, y: -80, w: 160, h: 160 };

const Blueprint3D: React.FC<{ kind: 'rocket' | 'tank'; p: V3; r?: V3; s?: number }> = ({ kind, p, r = [0, 0, 0], s = 1 }) => (
  <mesh position={p} rotation={r} scale={s} castShadow>
    <planeGeometry args={[0.8, 1.0]} />
    <meshStandardMaterial map={blueprint(kind)} side={2} />
  </mesh>
);

const Chair3D: React.FC<{ p: V3; nails?: number }> = ({ p, nails = 0 }) => {
  const w = planks('#9A6A3C');
  return (
    <group position={p}>
      {[[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]].map(([x, z], i) => (
        <B key={i} p={[x, 0.24, z]} s={[0.06, 0.48, 0.06]} c="#6B4A2E" />
      ))}
      <B p={[0, 0.5, 0]} s={[0.55, 0.06, 0.5]} map={w} />
      <B p={[0, 0.85, -0.23]} s={[0.55, 0.6, 0.05]} map={w} />
      {nails > 0 &&
        [[-0.22, 0.2], [0.22, 0.2]].map(([x, z], i) => (
          <group key={i} position={[x, 0.1 + (1 - nails) * 0.3, z + 0.06]}>
            <B p={[0, 0, 0]} s={[0.02, 0.16, 0.02]} c="#B8C0CC" metal={0.8} />
            <B p={[0, 0.08, 0]} s={[0.07, 0.02, 0.07]} c="#D8DEE8" metal={0.8} />
          </group>
        ))}
    </group>
  );
};

/** Tape strip on the floor along z, from z0 to z1. */
const TapeLine: React.FC<{ z0: number; z1: number }> = ({ z0, z1 }) => (z1 - z0 > 0.01 ? <B p={[0, 0.006, (z0 + z1) / 2]} s={[0.2, 0.01, z1 - z0]} c="#E9C46A" cast={false} /> : null);

export const EP3_3D: Record<string, (c: Ctx) => React.ReactNode> = {
  e3s1: (c) => {
    const { t } = c;
    return (
      <Stage3D cam={move(c, { pos: [0, 1.6, 6.4], target: [0, 1.1, -1], fov: 44 }, { pos: [0, 1.4, 5.2], target: [0, 1.0, -1], fov: 44 }, easeOut)}>
        <GarageSet split blueprints />
        <Cutout el={<Kid who="max" t={t} expr="angry" beard flip armL={30} armR={30} look={[-1, 0]} />} position={[-0.75, 0, 1.0]} />
        <Cutout el={<Kid who="leo" t={t} expr="angry" stubble armL={30} armR={30} look={[1, 0]} />} position={[0.75, 0, 1.0]} />
      </Stage3D>
    );
  },
  e3s2: (c) => {
    const { t } = c;
    const y = c.w('boring');
    return (
      <Stage3D cam={move(c, { pos: [-2.5, 1.6, 5.5], target: [0, 0.9, 0], fov: 42 }, { pos: [-1.8, 1.5, 4.6], target: [0, 1.0, 0], fov: 42 })}>
        <SkySet t={t} speed={2.5} />
        <JunkPlane t={t} engine={0.15} patched crew={<Crew t={t} max={t > y ? 'yawn' : 'calm'} leo="sleep" beard stubble />} />
      </Stage3D>
    );
  },
  e3s3: (c) => {
    const { t } = c;
    return (
      <Stage3D cam={move(c, { pos: [0.1, 1.42, 1.9], target: [0, 1.2, 0], fov: 38 }, { pos: [0.05, 1.4, 1.6], target: [0, 1.2, 0], fov: 38 })}>
        <SkySet t={t} speed={2.5} />
        <JunkPlane t={t} engine={0.1} patched crew={<Crew t={t} max={c.talk > 0 ? 'calm' : 'yawn'} talkMax={c.talk} leo="sleep" tiltLeo={18 + Math.sin(t * 2) * 3} beard stubble lookMax={[0, 0]} />} />
        <Cutout el={<Zzz x={0} y={0} t={t} />} box={{ x: -40, y: -260, w: 220, h: 300 }} position={[-0.35, 1.5, 0.1]} scale={0.8} shadow={false} billboard />
      </Stage3D>
    );
  },
  e3s4: (c) => {
    const { t } = c;
    const k = pop(t, c.cue('pop') - 0.12, 0.35);
    return (
      <Stage3D cam={move(c, { pos: [-1.0, 1.0, 2.6], target: [-0.9, 0.95, 0], fov: 42 }, { pos: [-0.95, 1.0, 2.3], target: [-0.9, 0.95, 0], fov: 42 })}>
        <GarageSet split blueprints />
        <Cutout el={<Kid who="max" t={t} expr="grin" beard armR={150} armL={150} look={[0, -1]} />} position={[-0.9, 0, 0]} />
        {k > 0 && <Blueprint3D kind="rocket" p={[-0.9, 1.55, 0.08]} r={[0, 0, -0.08 + wob(t, c.cue('pop'), 14, 4) * 0.1]} s={k * 0.85} />}
      </Stage3D>
    );
  },
  e3s5: (c) => {
    const { t } = c;
    const k = pop(t, c.cue('pop') - 0.12, 0.35);
    return (
      <Stage3D cam={move(c, { pos: [1.0, 1.0, 2.6], target: [0.9, 0.95, 0], fov: 42 }, { pos: [0.95, 1.0, 2.3], target: [0.9, 0.95, 0], fov: 42 })}>
        <GarageSet split blueprints />
        <Cutout el={<Kid who="leo" t={t} expr="determined" stubble armR={150} armL={150} look={[0, -1]} />} position={[0.9, 0, 0]} />
        {k > 0 && <Blueprint3D kind="tank" p={[0.9, 1.55, 0.08]} r={[0, 0, 0.08 + wob(t, c.cue('pop'), 14, 4) * 0.1]} s={k * 0.85} />}
      </Stage3D>
    );
  },
  e3s6: (c) => {
    const { t } = c;
    const sit = c.cue('sit');
    const drop = easeOut(prog(t, 0, sit));
    const nails = easeOut(prog(t, sit + 0.1, sit + 0.35));
    return (
      <Stage3D cam={move(c, { pos: [1.3, 1.0, 3.0], target: [1.0, 0.8, 0], fov: 42 }, { pos: [1.25, 0.95, 2.6], target: [1.0, 0.8, 0], fov: 42 })} shake={shakeAt(t, sit, 0.05, 8)}>
        <GarageSet split blueprints />
        <Chair3D p={[1.0, 0, -0.05]} nails={nails} />
        <Cutout el={<Kid who="leo" t={t} expr="determined" stubble talk={c.talk} armL={160} armR={160} look={[-0.6, 0]} bob={0} />} position={[1.0, lerp(0.8, 0.28, drop), 0.12]} />
        <Dust3D p={[1.0, 0, 0]} t={t} t0={sit} n={8} r={0.5} />
      </Stage3D>
    );
  },
  e3s7: (c) => {
    const { t } = c;
    return (
      <Stage3D cam={move(c, { pos: [-0.6, 1.4, 2.0], target: [-3.4, 1.7, -1.6], fov: 46 }, { pos: [-0.9, 1.45, 1.5], target: [-3.4, 1.8, -1.6], fov: 46 })}>
        <GarageSet split blueprints />
        <mesh position={[-4.1, 2.75, -1.55]}>
          <sphereGeometry args={[0.28, 32, 16]} />
          <meshStandardMaterial color="#F4F1E6" emissive="#BFC6D8" emissiveIntensity={0.3} roughness={1} />
        </mesh>
        <Cutout el={<Kid who="max" t={t} expr={c.talk > 0 ? 'determined' : 'grin'} beard talk={c.talk} armR={150} look={[1, -1]} />} position={[-2.5, 0, -0.5]} rotY={0.65} />
      </Stage3D>
    );
  },
  e3s8: (c) => {
    const { t } = c;
    const k = easeInOut(prog(t, 0.15, c.dur - 0.2));
    const z = lerp(-4.5, 3.5, k);
    return (
      <Stage3D cam={{ pos: [0, 4.4, 4.6], target: [0, 0.3, z * 0.35 - 0.4], fov: 48 }}>
        <GarageSet blueprints />
        <TapeLine z0={-4.5} z1={z} />
        <Cutout el={<TapeRoll s={1} rot={z * 180} />} box={TAPE_BOX} position={[0, 0, z]} scale={0.9} />
        <Cutout el={<Kid who="max" t={t} expr="angry" beard look={[1, 0.5]} />} position={[-1.3, 0, 0.6]} />
        <Cutout el={<Kid who="leo" t={t} expr="angry" stubble look={[-1, 0.5]} />} position={[1.3, 0, 0.6]} />
      </Stage3D>
    );
  },
  e3s9: (c) => {
    const { t } = c;
    const pull = Math.sin(t * 7) * 0.08;
    return (
      <Stage3D cam={move(c, { pos: [0, 1.0, 3.8], target: [0, 0.75, 0], fov: 44 }, { pos: [0, 0.95, 3.3], target: [0, 0.75, 0], fov: 44 })} shake={[Math.sin(t * 31) * 0.01, 0]}>
        <GarageSet split blueprints />
        <B p={[pull, 0.78, 0.1]} s={[1.5, 0.04, 0.12]} c="#E9C46A" cast={false} />
        <Cutout el={<TapeRoll s={1} rot={t * 200} />} box={TAPE_BOX} position={[pull, 0.66, 0.12]} scale={0.8} />
        <Cutout el={<Kid who="max" t={t} expr="angry" beard armR={80} armL={70} look={[1, 0]} tilt={-6} />} position={[-0.85 + pull, 0, 0]} />
        <Cutout el={<Kid who="leo" t={t} expr="angry" stubble armL={80} armR={70} look={[-1, 0]} tilt={6} />} position={[0.85 + pull, 0, 0]} />
      </Stage3D>
    );
  },
  e3s10: (c) => {
    const { t } = c;
    const g = c.cue('grab');
    const cx = t < g ? lerp(-3, 0, easeOut(prog(t, 0, g))) : lerp(0, 4, easeInOut(prog(t, g + 0.15, c.dur)));
    const has = t > g;
    return (
      <Stage3D cam={{ pos: [0, 1.0, 3.6], target: [0, 0.7, 0], fov: 44 }}>
        <GarageSet split blueprints />
        {!has && <Cutout el={<TapeRoll s={1} />} box={TAPE_BOX} position={[0, 0.66, 0.12]} scale={0.8} />}
        <Cutout el={<Kid who="max" t={t} expr={has ? 'shock' : 'angry'} beard armR={has ? 40 : 80} look={[1, 0.5]} />} position={[-0.85, 0, 0]} />
        <Cutout el={<Kid who="leo" t={t} expr={has ? 'shock' : 'angry'} stubble armL={has ? 40 : 80} look={[-1, 0.5]} />} position={[0.85, 0, 0]} />
        <Cutout el={<Chicken t={t} run={1} mood="smug" flap={Math.abs(Math.sin(t * 14))} peck={t > g - 0.1 && t < g + 0.15 ? 1 : 0} holdWing={has ? <TapeRoll s={0.7} /> : undefined} />} box={CHICK_BOX} position={[cx, -hop(t % 0.28, 0, 0.1, 0.28), 0.5]} scale={0.8} />
      </Stage3D>
    );
  },
  e3s11: (c) => {
    const { t } = c;
    const b = c.cue('bang');
    const end = c.dur - 0.2;
    const swing = (t0: number) => (t > t0 - 0.15 && t < t0 + 0.2 ? (t < t0 ? lerp(-50, 40, prog(t, t0 - 0.15, t0)) : 40 - prog(t, t0, t0 + 0.2) * 90) : -50);
    const ang = t > end - 0.2 ? swing(end) : swing(b);
    const wood = planks('#8E5A2E', [2, 1]);
    return (
      <Stage3D cam={move(c, { pos: [0, 1.4, 3.6], target: [0, 1.2, 0], fov: 42 }, { pos: [0, 1.35, 3.1], target: [0, 1.25, 0], fov: 42 })} shake={[wob(t, b, 40, 7) * 0.03 + wob(t, end, 40, 7) * 0.03, 0]}>
        <GarageSet blueprints />
        <B p={[0, 0.55, 0.3]} s={[2.4, 1.1, 0.7]} map={wood} />
        <B p={[0, 1.13, 0.3]} s={[2.6, 0.08, 0.8]} c="#6B4A2E" />
        <Sign p={[0, 0.7, 0.66]} text="JUDGE" w={0.9} h={0.24} bg="#F2C14E" fg="#1C1A2E" />
        <Cutout el={<Chicken t={t} mood="angry" look={[0, 0.2]} />} box={CHICK_BOX} position={[0, 1.15, 0.1]} scale={1.2} />
        <Cutout el={<g transform={`rotate(${ang})`}><Gavel s={1.1} /></g>} box={{ x: -240, y: -260, w: 480, h: 300 }} position={[0.35, 1.18, 0.45]} scale={0.8} />
        <Cutout el={<TapeRoll s={1} />} box={TAPE_BOX} position={[-0.7, 1.17, 0.45]} scale={0.6} />
      </Stage3D>
    );
  },
  e3s12: (c) => {
    const { t } = c;
    const confused = t < c.w('So');
    return (
      <Stage3D cam={move(c, { pos: [0, 0.65, 2.0], target: [0, 0.55, 0], fov: 40 }, { pos: [0, 0.62, 1.6], target: [0, 0.55, 0], fov: 40 })}>
        <GarageSet blueprints />
        <Cutout el={<Chicken t={t} mood={confused ? 'shock' : 'smug'} look={confused ? [0.6, 1] : [-1, 0.2]} />} box={CHICK_BOX} position={[0, 0, 0]} scale={1.3} />
        {confused && <Cutout el={<text x={0} y={0} fontFamily="Montserrat" fontWeight={900} fontSize={170} fill="#fff" stroke="#1C1A2E" strokeWidth={10} paintOrder="stroke" transform={`rotate(${Math.sin(t * 6) * 8})`}>?</text>} box={{ x: -20, y: -150, w: 140, h: 180 }} position={[0.45, 0.85, 0]} scale={0.8} shadow={false} />}
      </Stage3D>
    );
  },
};
