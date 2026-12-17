import React from 'react';
import * as THREE from 'three';
import { Chicken, Kid, Sandwich } from '../chars';
import { Ctx, easeInOut, easeOut, hop, pop, prog, wob } from '../kit';
import { PlaneIcon, ThoughtBubble } from '../props';
import { Debris3D, Dust3D, Feathers3D, Smoke3D } from './fx3d';
import { Build, Coop3D, JunkPlane, ToiletSeat3D, WashingMachine3D } from './props3d';
import { GarageSet, YardSet } from './sets';
import { CHICK_BOX, Cutout, PX } from './Sprite';
import { Box as B, CamKey, camMix, Stage3D, V3 } from './stage';
import { planks } from './tex';

export const HEAD_BOX = { x: -170, y: -210, w: 340, h: 330 };
export const BUBBLE_BOX = { x: -300, y: -270, w: 590, h: 480 };
const STAR_BOX = { x: -70, y: -70, w: 140, h: 140 };

/** Ease the camera across the whole shot. */
export const move = (c: Ctx, a: CamKey, b: CamKey, ease = easeInOut, t0 = 0, t1?: number) => camMix(a, b, ease(prog(c.t, t0, t1 ?? c.dur)));
export const shakeAt = (t: number, t0: number, amp = 0.06, decay = 6): [number, number] => [wob(t, t0, 47, decay) * amp, wob(t, t0, 39, decay) * amp * 0.7];

/** Max & Leo heads sitting in the cockpit (crew slot of JunkPlane). */
export const Crew: React.FC<{ t: number; max?: any; leo?: any; beard?: boolean; stubble?: boolean; shake?: number; talkMax?: number; tearsMax?: number; tearsLeo?: number; lookMax?: [number, number]; lookLeo?: [number, number]; front?: boolean; talkLeo?: number; tiltLeo?: number }> = ({
  t, max = 'grin', leo = 'worried', beard, stubble, shake = 0, talkMax = 0, tearsMax = 0, tearsLeo = 0, lookMax = [1, 0], lookLeo = [1, 0], front, talkLeo = 0, tiltLeo = 0,
}) => {
  const j = Math.sin(t * 55) * 0.015 * shake;
  return (
    <>
      <Cutout el={<Kid who="leo" headOnly t={t} expr={leo} stubble={stubble} tears={tearsLeo} look={lookLeo} talk={talkLeo} tilt={tiltLeo} />} box={HEAD_BOX} position={front ? [0.1, 0.72 + j, -0.22] : [-0.25, 0.72 + j, 0.05]} scale={0.9} billboard={front} />
      <Cutout el={<Kid who="max" headOnly t={t} expr={max} beard={beard} talk={talkMax} tears={tearsMax} look={lookMax} />} box={HEAD_BOX} position={front ? [0.1, 0.74 - j, 0.22] : [0.25, 0.74 - j, 0.08]} scale={0.9} billboard={front} />
    </>
  );
};

const Junk: React.FC = () => (
  <>
    <WashingMachine3D p={[-2.6, 0, -2.6]} r={[0, 0.5, 0]} />
    <B p={[2.8, 1.0, -4.5]} s={[0.8, 2.0, 0.06]} r={[-0.18, 0, 0]} c="#4FA3D9" />
    <B p={[3.4, 1.0, -4.4]} s={[0.8, 2.0, 0.06]} r={[-0.22, 0, 0.04]} c="#E8735A" />
    <ToiletSeat3D p={[1.6, 0.06, -2.2]} r={[-Math.PI / 2, 0, 0.6]} />
    {[0, 1, 2, 3].map((i) => (
      <B key={i} p={[-0.4 + i * 0.05, 0.05 + i * 0.1, -2.6]} s={[2.4, 0.1, 0.25]} r={[0, 0.1 * i, 0]} map={planks('#B07A4A')} />
    ))}
  </>
);

const calendarTex = (() => {
  const cache: Record<string, THREE.Texture> = {};
  return (circled: boolean) => {
    const k = String(circled);
    if (cache[k]) return cache[k];
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 640;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#FFF8E6';
    g.fillRect(0, 0, 512, 640);
    g.fillStyle = '#E84A3F';
    g.fillRect(0, 0, 512, 150);
    g.fillStyle = '#fff';
    g.font = '900 92px Montserrat, Arial Black, sans-serif';
    g.textAlign = 'center';
    g.fillText('FRIDAY', 256, 110);
    g.fillStyle = '#1C1A2E';
    g.font = '900 330px Montserrat, Arial Black, sans-serif';
    g.fillText('13', 256, 500);
    if (circled) {
      g.strokeStyle = '#E84A3F';
      g.lineWidth = 16;
      g.beginPath();
      g.ellipse(256, 390, 210, 150, -0.1, 0, Math.PI * 2);
      g.stroke();
    }
    g.strokeStyle = '#1C1A2E';
    g.lineWidth = 12;
    g.strokeRect(6, 6, 500, 628);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    cache[k] = t;
    return t;
  };
})();

const PLANE_AT: V3 = [0, 0, -0.6];
const buildAt = (c: Ctx, stage: number): Build => {
  const { t } = c;
  const land = (cue: number) => easeOut(prog(t, cue - 0.35, cue));
  return {
    machine: stage > 5 ? 1 : stage === 5 ? land(c.cue('pop')) : 0,
    wingL: stage > 6 ? 1 : stage === 6 ? land(c.cue('pop')) : 0,
    wingR: stage > 6 ? 1 : stage === 6 ? land(c.cue('pop2')) : 0,
    seat: stage > 7 ? 1 : stage === 7 ? pop(t, c.cue('pop') - 0.1, 0.4) : 0,
  };
};

const BuildShot: React.FC<{ c: Ctx; stage: number; cam: CamKey; shake?: [number, number] }> = ({ c, stage, cam, shake }) => {
  const { t } = c;
  const b = buildAt(c, stage);
  return (
    <Stage3D cam={cam} shake={shake}>
      <GarageSet />
      <JunkPlane p={PLANE_AT} t={t} build={b} />
      {stage === 5 && <Dust3D p={[1.62, 0, -0.6]} t={t} t0={c.cue('pop')} />}
      {stage === 6 && <Dust3D p={[0.1, 0.6, 0.8]} t={t} t0={c.cue('pop')} n={6} r={0.4} />}
      {stage === 6 && <Dust3D p={[0.1, 0.6, -2.0]} t={t} t0={c.cue('pop2')} n={6} r={0.4} />}
      <Cutout el={<Kid who="max" t={t} expr={stage >= 5 ? 'grin' : 'smile'} look={[0.6, 0.6]} armR={stage === 7 ? 130 : 20} />} position={[0.9, 0, 2.0]} />
      <Cutout el={<Kid who="leo" t={t} expr={stage >= 6 ? 'worried' : 'smile'} sandwich look={[-0.6, 0.6]} />} position={[2.1, 0, 1.6]} />
    </Stage3D>
  );
};

const HIGH_A: CamKey = { pos: [3.4, 3.7, 5.0], target: [0.3, 0.5, -0.1], fov: 46 };
const HIGH_B: CamKey = { pos: [2.2, 3.3, 5.4], target: [0.3, 0.6, -0.1], fov: 46 };

export const EP1_3D: Record<string, (c: Ctx) => React.ReactNode> = {
  e1s1: (c) => {
    const { t } = c;
    const cam = move(c, { pos: [0, 3.4, 8.0], target: [0, 1.2, -0.5], fov: 46 }, { pos: [0, 1.3, 5.6], target: [0, 0.85, 0.4], fov: 42 }, easeOut);
    return (
      <Stage3D cam={cam}>
        <GarageSet />
        <Junk />
        <Cutout el={<Kid who="max" t={t} expr="grin" armR={t > c.w('Max') ? 130 + Math.sin(t * 14) * 18 : 10} look={[0, 0]} />} position={[-0.55, -hop(t, c.w('Max'), 0.25), 1.0]} />
        <Cutout el={<Kid who="leo" t={t} expr="smile" sandwich armR={40} look={[-0.6, 0]} />} position={[0.6, -hop(t, c.w('Leo'), 0.25), 1.1]} />
      </Stage3D>
    );
  },
  e1s2: (c) => {
    const { t } = c;
    const k = prog(t, c.cue('pop') - 0.1, c.cue('pop') + 0.3);
    const cam = move(c, { pos: [0.25, 1.0, 2.5], target: [0, 0.98, 0], fov: 40 }, { pos: [0.15, 0.98, 2.1], target: [0, 0.98, 0], fov: 40 });
    return (
      <Stage3D cam={cam}>
        <GarageSet />
        <Junk />
        <Cutout el={<Kid who="max" t={t} expr="dream" tilt={-4} look={[0.4, -1]} />} position={[0, 0, 0]} />
        <Cutout
          el={
            <ThoughtBubble x={0} y={0} k={k} from={[-170, 240]}>
              <g transform={`translate(0,${Math.sin(t * 5) * 12}) rotate(${-8 + Math.sin(t * 3) * 6})`}>
                <PlaneIcon s={1.3} />
              </g>
            </ThoughtBubble>
          }
          box={BUBBLE_BOX}
          position={[0.32, 1.42, 0.1]}
          scale={0.5}
          shadow={false}
        />
      </Stage3D>
    );
  },
  e1s3: (c) => {
    const { t } = c;
    const k = prog(t, c.cue('pop') - 0.1, c.cue('pop') + 0.3);
    const cam = move(c, { pos: [-0.25, 1.0, 2.5], target: [0, 0.98, 0], fov: 40 }, { pos: [-0.15, 0.98, 2.1], target: [0, 0.98, 0], fov: 40 });
    return (
      <Stage3D cam={cam}>
        <GarageSet />
        <Junk />
        <Cutout el={<Kid who="leo" t={t} expr="dream" tilt={4} sandwich />} position={[0, 0, 0]} />
        <Cutout
          el={
            <ThoughtBubble x={0} y={0} k={k} from={[170, 240]}>
              <g transform={`rotate(${Math.sin(t * 4) * 5}) scale(${1 + Math.sin(t * 8) * 0.04})`}>
                <Sandwich s={2.4} />
              </g>
            </ThoughtBubble>
          }
          box={BUBBLE_BOX}
          position={[-0.32, 1.42, 0.1]}
          scale={0.5}
          shadow={false}
        />
      </Stage3D>
    );
  },
  e1s4: (c) => <BuildShot c={c} stage={4} cam={move(c, { pos: [5.0, 5.6, 4.0], target: [0.3, 0.3, -0.3], fov: 46, roll: 8 }, HIGH_A, easeOut)} />,
  e1s5: (c) => <BuildShot c={c} stage={5} cam={HIGH_A} shake={shakeAt(c.t, c.cue('pop'), 0.08)} />,
  e1s6: (c) => <BuildShot c={c} stage={6} cam={move(c, HIGH_A, HIGH_B)} />,
  e1s7: (c) => <BuildShot c={c} stage={7} cam={move(c, HIGH_B, { pos: [1.9, 2.4, 3.4], target: [0.5, 0.9, -0.4], fov: 44 })} />,
  e1s8: (c) => {
    const { t } = c;
    const tremble = Math.sin(t * 60) * 4;
    const cam = move(c, { pos: [1.9, 0.95, 3.9], target: [1.6, 0.86, 1.3], fov: 40 }, { pos: [1.8, 0.93, 3.5], target: [1.6, 0.86, 1.3], fov: 40 });
    return (
      <Stage3D cam={cam}>
        <GarageSet />
        <JunkPlane p={PLANE_AT} t={t} />
        <Cutout el={<Kid who="leo" t={t} expr="worried" talk={c.talk} look={[-0.5, 0]} armR={70} holdR={<g transform={`translate(${tremble},0) rotate(${tremble * 2})`}><Sandwich s={1.1} /></g>} />} position={[1.6, 0, 1.3]} />
      </Stage3D>
    );
  },
  e1s9: (c) => {
    const { t } = c;
    const g = c.cue('gleam');
    const sp = pop(t, g, 0.25) * (1 - prog(t, g + 0.4, g + 0.7));
    const cam = move(c, { pos: [-1.5, 0.95, 3.9], target: [-1.2, 0.86, 1.3], fov: 40 }, { pos: [-1.4, 0.93, 3.5], target: [-1.2, 0.86, 1.3], fov: 40 });
    return (
      <Stage3D cam={cam}>
        <GarageSet />
        <JunkPlane p={PLANE_AT} t={t} />
        <Cutout el={<Kid who="max" t={t} expr="calm" talk={c.talk} look={[0.4, 0]} />} position={[-1.2, 0, 1.3]} />
        {sp > 0 && (
          <Cutout
            el={<path transform={`scale(${sp}) rotate(${t * 90})`} d="M0,-60 L14,-14 L60,0 L14,14 L0,60 L-14,14 L-60,0 L-14,-14Z" fill="#fff" stroke="#1C1A2E" strokeWidth={5} />}
            box={STAR_BOX}
            position={[-1.2 + 38 * PX + 0.04, 0.97 + 0.05, 1.36]}
            scale={1}
            shadow={false}
          />
        )}
      </Stage3D>
    );
  },
  e1s10: (c) => {
    const { t } = c;
    const st = c.cue('start');
    if (t < st - 0.12) {
      const cam = move(c, { pos: [2.6, 2.1, -3.2], target: [2.6, 2.05, -4.95], fov: 40 }, { pos: [2.6, 2.05, -3.75], target: [2.6, 2.05, -4.95], fov: 40 }, easeOut, 0, st);
      return (
        <Stage3D cam={cam}>
          <GarageSet />
          <mesh position={[2.6, 2.05, -4.93]} rotation={[0, 0, -0.04 + wob(t, 0.05, 12, 4) * 0.05]}>
            <planeGeometry args={[0.8, 1.0]} />
            <meshStandardMaterial map={calendarTex(t > 0.45)} />
          </mesh>
        </Stage3D>
      );
    }
    const eng = prog(t, st, st + 0.3);
    const cam = move(c, { pos: [3.6, 0.8, 2.8], target: [0.8, 0.85, -0.6], fov: 42 }, { pos: [3.2, 0.75, 2.3], target: [0.8, 0.85, -0.6], fov: 42 }, easeOut, st);
    return (
      <Stage3D cam={cam} shake={shakeAt(t, st, 0.05, 2)}>
        <GarageSet />
        <JunkPlane p={PLANE_AT} t={t} engine={eng} crew={<Crew t={t} max="grin" leo="worried" />} />
        <Smoke3D p={[-1.4, 0.8, -0.6]} t={t} t0={st} dark dir={[-0.8, 0.9, 0.3]} />
        <Smoke3D p={[1.6, 1.0, -0.6]} t={t} t0={st + 0.1} n={5} dir={[0.3, 1.0, 0.5]} size={0.2} />
      </Stage3D>
    );
  },
  e1s11: (c) => {
    const { t } = c;
    const cam = move(c, { pos: [0.6, 1.1, 4.8], target: [0.2, 0.9, -0.6], fov: 42 }, { pos: [0.5, 1.0, 4.2], target: [0.2, 0.9, -0.6], fov: 42 });
    return (
      <Stage3D cam={cam} shake={[Math.sin(t * 47) * 0.03, Math.sin(t * 61) * 0.025]}>
        <GarageSet />
        <JunkPlane p={[0, Math.abs(Math.sin(t * 9)) * 0.05, -0.6]} t={t} engine={1} wheels={2} crew={<Crew t={t} max="determined" leo="shock" shake={1} />} />
        <Smoke3D p={[-1.4, 0.8, -0.6]} t={t} t0={-2} dark dir={[-0.8, 0.9, 0.3]} n={10} />
        <Smoke3D p={[0.8, 0.1, 0.2]} t={t} t0={-1} n={6} dir={[0.2, 0.4, 0.6]} size={0.25} />
      </Stage3D>
    );
  },
  e1s12: (c) => {
    const { t } = c;
    const m = c.cue('move');
    const tilt = t < m ? Math.sin(t * 40) * 0.004 : -0.06 * easeOut(prog(t, m, m + 0.4)) + wob(t, m, 22, 4) * 0.03;
    const cam = move(c, { pos: [-4.4, 1.6, -0.8], target: [-4.4, 1.5, -4.2], fov: 40 }, { pos: [3.5, 3.2, 9.5], target: [-3.0, 2.2, -5.0], fov: 44 }, easeInOut, 0, Math.min(c.dur, 1.6));
    return (
      <Stage3D cam={cam} shake={t > m ? shakeAt(t, m, 0.1, 3) : [Math.sin(t * 50) * 0.01, 0]}>
        <YardSet houseTilt={tilt} target={[-2, 0, -4]} area={12} />
        <Smoke3D p={[-4.4, 1.2, -3.8]} t={t} t0={-1} dark n={10} dir={[0.4, 1.1, 0.6]} size={0.45} />
      </Stage3D>
    );
  },
  e1s13: (c) => {
    const { t } = c;
    const hit = c.cue('hit');
    const k = easeInOut(prog(t, 0, hit));
    const px: V3 = t < hit ? [-4.0 + k * 7.9, 0, -2.6 - k * 0.8] : [3.9 + easeOut(prog(t, hit, hit + 0.2)) * 0.2, 0, -3.4];
    const after = t > hit;
    const cam: CamKey = after ? { pos: [4.8, 1.8, 3.8], target: [4.4, 0.8, -3.6], fov: 44 } : { pos: [px[0] + 1.2, 1.7, px[2] + 6.2], target: [px[0] + 0.9, 0.8, px[2]], fov: 44 };
    return (
      <Stage3D cam={cam} shake={shakeAt(t, hit, 0.18, 4)}>
        <YardSet coop={false} target={[2, 0, -3]} area={10} />
        <Coop3D p={[5, after ? -0.1 : 0, -4]} r={[after ? 0.08 : 0, -0.3, after ? -0.12 : 0]} broken={after ? 1 : 0} />
        <JunkPlane p={px} r={[0, after ? 0.3 : 0.1, after ? 0.1 : 0]} t={t} engine={after ? 0.2 : 0.8} wheels={after ? 0 : 3} crew={<Crew t={t} max={after ? 'shock' : 'grin'} leo={after ? 'shock' : 'worried'} />} />
        {!after && <Smoke3D p={[px[0] - 1.4, 0.8, px[2]]} t={t} t0={-1} dark dir={[-1.2, 0.6, 0]} n={8} />}
        <Feathers3D p={[4.8, 0.8, -3.8]} t={t} t0={hit} />
        <Debris3D p={[4.8, 0.8, -3.8]} t={t} t0={hit} />
        <Dust3D p={[4.6, 0, -3.6]} t={t} t0={hit} n={12} r={1.2} color="#C9B59A" />
        {after &&
          [0, 1, 2].map((i) => (
            <Cutout key={i} el={<Chicken t={t} run={1} flip={i === 0} mood="shock" flap={Math.abs(Math.sin(t * 20 + i))} />} box={CHICK_BOX} position={[4.8 + (i - 1) * (0.6 + (t - hit) * 2.2), -hop(t, hit + i * 0.1, 0.6, 0.5), -2.6 + i * 0.2]} scale={0.7} />
          ))}
      </Stage3D>
    );
  },
  e1s14: (c) => {
    const { t } = c;
    const ck = c.cue('cluck');
    const cam = move(c, { pos: [3.58, 0.95, 0.4], target: [3.58, 0.85, -2.4], fov: 40 }, { pos: [3.58, 0.92, -0.2], target: [3.58, 0.85, -2.4], fov: 40 });
    return (
      <Stage3D cam={cam}>
        <YardSet coop={false} target={[3.5, 0, -3]} area={6} sun={[-6, 5, 6]} />
        <Coop3D p={[5, -0.1, -4]} r={[0.08, -0.3, -0.12]} broken={1} />
        <JunkPlane p={[3.9, 0, -4.2]} r={[0, 0.3, 0.1]} t={t} />
        <Cutout el={<Kid who="max" t={t} expr="shock" look={[1, 0]} />} position={[3.15, 0, -2.4]} />
        <B p={[4.05, 0.2, -2.45]} s={[0.7, 0.4, 0.5]} map={planks('#C5523A')} />
        <Cutout el={<Chicken t={t} flip mood="angry" peck={hop(t, ck, -0.5, 0.3)} open={t > ck && t < ck + 0.25 ? 1 : 0} look={[1, 0]} />} box={CHICK_BOX} position={[4.0, 0.4, -2.4]} scale={1.0} />
      </Stage3D>
    );
  },
  e1s15: (c) => {
    const { t } = c;
    const P: V3 = [0, 0, 0];
    const eye: V3 = [P[0] - 74 * PX * 1.0, P[1] + 254 * PX, 0];
    const d = 0.55 - 0.25 * easeInOut(t / c.dur);
    return (
      <Stage3D cam={{ pos: [eye[0], eye[1] + 0.01, d], target: [eye[0], eye[1], 0], fov: 40 }} bg="#24182F">
        <ambientLight intensity={1} />
        <Cutout el={<Chicken t={t * 0.2} flip mood="angry" look={[-1, 0.1]} />} box={CHICK_BOX} position={P} res={7} shadow={false} />
      </Stage3D>
    );
  },
};
