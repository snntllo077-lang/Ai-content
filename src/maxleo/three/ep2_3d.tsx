import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Chicken, Kid } from '../chars';
import { Ctx, easeInOut, easeOut, hop, pop, prog, wob } from '../kit';
import { Book, Wrench } from '../props';
import { Crew, HEAD_BOX, move, shakeAt } from './ep1_3d';
import { Debris3D, Dust3D, Smoke3D, Splash3D } from './fx3d';
import { JunkPlane, Woodshed3D } from './props3d';
import { GarageSet, YardSet } from './sets';
import { SkySet } from './sky';
import { CHICK_BOX, Cutout } from './Sprite';
import { Box as B, CamKey, Stage3D, V3 } from './stage';
import { dirt } from './tex';

const SPARK_BOX = { x: -120, y: -120, w: 240, h: 240 };
const RING_BOX = { x: -200, y: -200, w: 400, h: 400 };

const tallyTex = (() => {
  const cache = new Map<number, THREE.Texture>();
  return (n: number) => {
    const hit = cache.get(n);
    if (hit) return hit;
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 2048;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#E9C99A';
    g.fillRect(0, 0, 1024, 2048);
    g.strokeStyle = 'rgba(120,80,40,0.25)';
    for (let x = 0; x < 1024; x += 128) {
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 2048); g.stroke();
    }
    g.lineCap = 'round';
    const groups = Math.ceil(212 / 5);
    for (let gi = 0; gi < groups; gi++) {
      const col = gi % 5;
      const row = Math.floor(gi / 5);
      const gx = 90 + col * 190 + Math.sin(gi * 7.1) * 10;
      const gy = 120 + row * 215 + Math.cos(gi * 3.3) * 10;
      const k = Math.max(0, Math.min(5, n - gi * 5));
      g.strokeStyle = '#1C1A2E';
      g.lineWidth = 14;
      for (let i = 0; i < Math.min(4, k); i++) {
        g.beginPath(); g.moveTo(gx + i * 30, gy); g.lineTo(gx + i * 30 + 4, gy + 150); g.stroke();
      }
      if (k === 5) {
        g.strokeStyle = '#D23B2F';
        g.beginPath(); g.moveTo(gx - 18, gy + 115); g.lineTo(gx + 124, gy + 30); g.stroke();
      }
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    if (cache.size > 60) cache.clear();
    cache.set(n, t);
    return t;
  };
})();

const Pond3D: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
      <circleGeometry args={[3.2, 48]} />
      <meshStandardMaterial color="#3E9FDB" roughness={0.08} metalness={0.3} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
      <ringGeometry args={[3.1, 3.5, 48]} />
      <meshStandardMaterial color="#B8A27A" />
    </mesh>
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return <B key={i} p={[Math.cos(a) * 3.3, 0.45, Math.sin(a) * 3.3]} s={[0.05, 0.9 + (i % 3) * 0.2, 0.05]} r={[0.1 * Math.sin(i), 0, 0.1 * Math.cos(i)]} c="#3E8E3A" />;
    })}
  </group>
);

const Runway: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
    <planeGeometry args={[220, 3.2]} />
    <meshStandardMaterial map={dirt([60, 1])} roughness={1} />
  </mesh>
);

export const EP2_3D: Record<string, (c: Ctx) => React.ReactNode> = {
  e2s1: (c) => {
    const { t } = c;
    const cam = move(c, { pos: [0.3, 1.9, 7.2], target: [0.2, 0.9, -0.4], fov: 44 }, { pos: [0.2, 1.4, 5.6], target: [0.2, 0.9, -0.2], fov: 44 }, easeOut);
    return (
      <Stage3D cam={cam} shake={shakeAt(t, 0, 0.12, 4)}>
        <GarageSet />
        <JunkPlane p={[0.4, 0, -1.2]} r={[0, 0, -0.04]} t={t} patched />
        <Smoke3D p={[1.9, 0.6, -1.0]} t={t} t0={0} n={7} dark dir={[0.4, 0.8, 0.5]} />
        <Dust3D p={[0.4, 0, -0.8]} t={t} t0={0} n={14} r={1.6} />
        <Cutout el={<Kid who="max" t={t} expr="grin" beard armR={120} armL={20} holdR={<Wrench rot={-30} s={1.1} />} />} position={[-0.75, 0, 1.0]} />
        <Cutout el={<Kid who="leo" t={t} expr="sad" stubble look={[-0.5, 0.3]} />} position={[0.85, 0, 1.15]} />
        <Cutout el={<Chicken t={t} mood="angry" look={[1, -0.4]} />} box={CHICK_BOX} position={[-2.2, 0.96, -4.5]} scale={0.8} />
      </Stage3D>
    );
  },
  e2s2: (c) => {
    const { t } = c;
    const n = Math.floor(212 * easeInOut(prog(t, 0.1, c.dur * 0.85)));
    const y = 3.6 - 2.6 * easeInOut(prog(t, 0, c.dur));
    return (
      <Stage3D cam={{ pos: [0.3, y, -2.4], target: [0, y - 0.1, -4.9], fov: 42, roll: -3 }}>
        <GarageSet />
        <mesh position={[0, 2.2, -4.94]}>
          <planeGeometry args={[2.6, 5.2]} />
          <meshStandardMaterial map={tallyTex(n)} roughness={0.95} />
        </mesh>
      </Stage3D>
    );
  },
  e2s3: (c) => {
    const { t } = c;
    const hit = c.cue('hit');
    const k = easeInOut(prog(t, 0, hit));
    const after = t > hit;
    const px: V3 = after ? [2.3, 0, -3] : [-6 + k * 8.3, 0, -3];
    return (
      <Stage3D cam={move(c, { pos: [-1.5, 1.6, 5.5], target: [1.0, 0.8, -3], fov: 44 }, { pos: [0.5, 1.5, 4.8], target: [2.4, 0.8, -3], fov: 44 })} shake={shakeAt(t, hit, 0.18, 4)}>
        <YardSet coop={false} house={false} target={[2, 0, -3]} area={8} />
        <Woodshed3D p={[4.2, 0, -3.4]} r={[0, -0.4, 0]} hit={after ? 1 : 0} />
        <JunkPlane p={px} r={[0, 0, after ? 0.18 : 0]} t={t} engine={after ? 0 : 0.8} wheels={after ? 0 : 3} crew={<Crew t={t} max={after ? 'shock' : 'grin'} leo="shock" />} />
        <Debris3D p={[3.6, 0.8, -3.2]} t={t} t0={hit} color="#C98F55" n={14} />
        <Dust3D p={[3.4, 0, -3]} t={t} t0={hit} n={12} r={1.3} color="#D9C7A6" />
      </Stage3D>
    );
  },
  e2s4: (c) => {
    const { t } = c;
    const hit = c.cue('hit');
    const k = easeOut(prog(t, 0.05, hit));
    const after = t > hit;
    const from: V3 = [-14, 12, -10];
    const to: V3 = [2, 0.2, -4];
    const pp: V3 = after ? [2, -0.6, -4] : [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k * k, from[2] + (to[2] - from[2]) * k];
    return (
      <Stage3D cam={{ pos: [6.5, 1.0, 5.0], target: after ? [2, 0.6, -4] : [pp[0] * 0.6 + 0.8, pp[1] * 0.6 + 0.6, -4], fov: 46 }} shake={shakeAt(t, hit, 0.15, 5)}>
        <YardSet coop={false} house={false} target={[2, 0, -4]} area={10} />
        <Pond3D p={[2, 0, -4]} />
        <JunkPlane p={pp} r={[0.2, 0.4, after ? -1.1 : -0.75]} t={t} engine={after ? 0 : 1} wheels={after ? 0 : 5} patched crew={after ? undefined : <Crew t={t} max="shock" leo="shock" shake={1} />} />
        {!after && <Smoke3D p={[pp[0] - 1.5, pp[1] + 1.2, pp[2]]} t={t} t0={-1} n={8} dir={[-2, 1.5, -1]} size={0.4} />}
        <Splash3D p={[2, 0.05, -4]} t={t} t0={hit} />
      </Stage3D>
    );
  },
  e2s5: (c) => {
    const { t } = c;
    const pg = c.cue('page');
    const flip = prog(t, pg, pg + 0.3);
    return (
      <Stage3D cam={move(c, { pos: [-2.0, 1.0, 2.2], target: [-2.4, 0.95, -0.4], fov: 40 }, { pos: [-2.1, 0.98, 1.8], target: [-2.4, 0.95, -0.4], fov: 40 })}>
        <GarageSet />
        <Cutout el={<Kid who="leo" t={t} expr="dream" stubble look={[0, 1]} />} position={[-2.4, 0, -0.4]} />
        <Cutout
          el={
            <g transform="rotate(-4)">
              <Book s={1} />
              {flip > 0 && flip < 1 && <path d={`M0,-90 L${170 * Math.cos(flip * Math.PI)},-110 L${170 * Math.cos(flip * Math.PI)},110 L0,130Z`} fill="#fff" stroke="#1C1A2E" strokeWidth={5} />}
            </g>
          }
          box={{ x: -200, y: -180, w: 400, h: 360 }}
          position={[-2.4, 0.62, -0.3]}
          scale={0.9}
        />
        {[0, 1].map((i) => {
          const ph = (t * 0.8 + i * 0.5) % 1;
          return <Cutout key={i} el={<path d="M0,20 C-40,-10 -30,-40 0,-20 C30,-40 40,-10 0,20Z" fill="#E84A3F" stroke="#1C1A2E" strokeWidth={4} opacity={1 - ph} />} box={{ x: -50, y: -50, w: 100, h: 100 }} position={[-2.0 + i * 0.15, 1.2 + ph * 0.4, -0.3]} scale={0.8} shadow={false} />;
        })}
      </Stage3D>
    );
  },
  e2s6: (c) => {
    const { t } = c;
    const cl = c.cue('clank');
    const turn = Math.sin(t * 9) * 25 + (t > cl ? 40 : 0);
    const sp = t > cl && t < cl + 0.4 ? t - cl : -1;
    return (
      <Stage3D cam={move(c, { pos: [2.5, 1.3, 3.5], target: [1.45, 0.85, 0], fov: 42 }, { pos: [2.35, 1.25, 3.1], target: [1.45, 0.85, 0], fov: 42 })} shake={shakeAt(t, cl, 0.04, 8)}>
        <GarageSet />
        <JunkPlane p={[0.2, 0, -0.6]} t={t} patched />
        <Cutout el={<Kid who="max" t={t} expr="determined" beard talk={c.talk} armR={95} look={[1, -0.2]} holdR={<g transform={`rotate(${turn - 90})`}><Wrench s={1.2} /></g>} />} position={[1.2, 0, 0.6]} />
        {sp >= 0 && (
          <Cutout
            el={<g>{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; const r = 30 + sp * 220; return <path key={i} d={`M${Math.cos(a) * r},${Math.sin(a) * r} l${Math.cos(a) * 30},${Math.sin(a) * 30}`} stroke="#FFD23F" strokeWidth={10} strokeLinecap="round" />; })}</g>}
            box={SPARK_BOX}
            position={[1.75, 0.82, 0.1]}
            shadow={false}
          />
        )}
      </Stage3D>
    );
  },
  e2s7: (c) => {
    const { t } = c;
    const x = 6 * t + 3 * t * t;
    const ct = c.w('chicken');
    const chx = t > ct - 0.3 ? x - 4.5 + easeOut(prog(t, ct - 0.3, ct + 0.5)) * 1.5 : x - 12;
    return (
      <Stage3D cam={{ pos: [x - 1.5, 1.3, 5.2], target: [x - 0.2, 0.8, 0], fov: 44 }} shake={[Math.sin(t * 40) * 0.01, Math.sin(t * 33) * 0.01]}>
        <YardSet coop={false} house={false} target={[x, 0, 0]} area={8} />
        <Runway />
        <JunkPlane p={[x, 0, 0]} t={t} engine={1} wheels={5} patched crew={<Crew t={t} max="determined" leo="shock" beard stubble shake={1} />} />
        <Smoke3D p={[x - 1.5, 0.8, 0]} t={t} t0={-1} n={7} dir={[-3, 0.5, 0]} />
        <Cutout el={<Chicken t={t} run={1} mood="angry" flap={Math.abs(Math.sin(t * 18))} />} box={CHICK_BOX} position={[chx, -hop(t % 0.3, 0, 0.15, 0.3), 0.6]} scale={0.8} />
      </Stage3D>
    );
  },
  e2s8: (c) => {
    const { t } = c;
    const w = c.w('wheels');
    const slow = t > w ? 0.18 : 1;
    const lift = easeInOut(prog(t, c.w('left'), c.dur));
    const x = t < w ? 4 * t : 4 * w + (t - w) * 4 * slow;
    return (
      <Stage3D cam={{ pos: [x + 2.4, 1.0, 3.8], target: [x + 0.2, 0.55 + lift * 0.5, 0], fov: 40 }}>
        <YardSet coop={false} house={false} target={[x, 0, 0]} area={6} />
        <Runway />
        <JunkPlane p={[x, lift * 0.7, 0]} r={[0, 0, lift * 0.08]} t={t * slow} engine={slow} wheels={5 * slow} patched />
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[x + 0.6 + (i % 4) * 0.25, 0.08 + (i % 3) * 0.06, 0.6 + (i % 2) * 0.2]}>
            <sphereGeometry args={[0.06 + (i % 3) * 0.03, 8, 6]} />
            <meshStandardMaterial color="#C9A06A" />
          </mesh>
        ))}
      </Stage3D>
    );
  },
  e2s9: (c) => {
    const { t } = c;
    const tl = c.w('Leo');
    const tm = c.w('Max');
    return (
      <Stage3D cam={move(c, { pos: [0.1, 1.42, 1.9], target: [0, 1.2, 0], fov: 38 }, { pos: [0.05, 1.4, 1.55], target: [0, 1.2, 0], fov: 38 })}>
        <SkySet t={t} speed={8} />
        <JunkPlane t={t} engine={0.4} patched crew={<Crew t={t} max={t > tm ? 'cry' : 'shock'} leo={t > tl ? 'cry' : 'shock'} beard stubble tearsMax={easeOut(prog(t, tm, tm + 0.8))} tearsLeo={easeOut(prog(t, tl, tl + 0.8))} lookMax={[0, 0]} lookLeo={[0, 0]} />} />
      </Stage3D>
    );
  },
  e2s10: (c) => {
    const { t } = c;
    return (
      <Stage3D cam={move(c, { pos: [1.35, 1.5, 1.6], target: [0.3, 1.25, 0], fov: 40 }, { pos: [1.2, 1.48, 1.35], target: [0.3, 1.25, 0], fov: 40 })}>
        <SkySet t={t} speed={8} />
        <JunkPlane t={t} engine={0.3} patched steer={Math.sin(t * 1.8) * 0.9 + t * 0.6} crew={<Crew t={t} max="cry" leo="cry" beard stubble tearsMax={1} tearsLeo={1} />} />
      </Stage3D>
    );
  },
  e2s11: (c) => {
    const { t } = c;
    const px = -3 + (t / c.dur) * 6;
    return (
      <Stage3D cam={{ pos: [0, 2.6, 8], target: [0, 0.6, 0], fov: 44 }} fog={['#F7B48A', 25, 120]}>
        <SkySet t={t} speed={3} sunset seaY={-5} />
        <JunkPlane p={[px, Math.sin(t * 2) * 0.1, 0]} r={[0, 0, Math.sin(t * 1.3) * 0.04]} t={t} engine={0.3} patched crew={<Crew t={t} max="smile" leo="smile" beard stubble />} />
      </Stage3D>
    );
  },
  e2s12: (c) => {
    const { t } = c;
    const k1 = c.cue('knock');
    const k2 = c.cue('knock2');
    const ring = (t0: number) => (t > t0 && t < t0 + 0.6 ? t - t0 : -1);
    const r1 = ring(k1);
    const r2 = ring(k2);
    const look = easeOut(prog(t, k1, k1 + 0.3));
    return (
      <Stage3D cam={{ pos: [1.62, 0.82, 1.45], target: [1.62, 0.82, 0.3], fov: 40 }} shake={[wob(t, k1, 40, 8) * 0.01 + wob(t, k2, 40, 8) * 0.01, 0]}>
        <SkySet t={t} speed={8} />
        <JunkPlane t={t} engine={0.05} patched crew={<Crew t={t} max="shock" leo="shock" beard stubble lookMax={[1, look]} lookLeo={[1, look]} />} />
        <Cutout el={<g opacity={0.6}><circle cx={0} cy={-60} r={70} fill="#1C1A2E" /><path d="M-40,-120 q10,-50 26,-10 q12,-50 28,-4" fill="#1C1A2E" /></g>} box={{ x: -120, y: -200, w: 240, h: 220 }} position={[1.58, 0.7, 0.36]} scale={0.6} shadow={false} />
        {[r1, r2].map((r, i) =>
          r >= 0 ? (
            <Cutout key={i} el={<g>{[0, 1].map((j) => <circle key={j} r={40 + r * 220 + j * 40} fill="none" stroke="#fff" strokeWidth={10} opacity={1 - r / 0.6} />)}</g>} box={RING_BOX} position={[1.62, 0.82, 0.37]} scale={0.6} shadow={false} />
          ) : null,
        )}
      </Stage3D>
    );
  },
  e2s13: (c) => {
    const { t } = c;
    const flap = Math.abs(Math.sin(t * 16));
    return (
      <Stage3D cam={move(c, { pos: [1.4, 1.1, 3.4], target: [1.6, 1.0, 0.8], fov: 42 }, { pos: [1.5, 1.05, 2.7], target: [1.6, 1.0, 0.8], fov: 42 })}>
        <SkySet t={t} speed={9} />
        <JunkPlane t={t} engine={0.4} patched crew={<Crew t={t} max="shock" leo="shock" beard stubble lookMax={[1, 0.5]} lookLeo={[1, 0.5]} />} />
        <Cutout el={<Chicken t={t} goggles mood="smug" flap={flap} look={[-0.6, 0]} flip />} box={CHICK_BOX} position={[2.0, 0.65 + Math.sin(t * 6) * 0.05, 0.9]} scale={1.1} />
      </Stage3D>
    );
  },
};
