import React from 'react';
import { SceneT, shot, tw, keys, noise, ease, easeOut, easeIn, clamp01 } from '../lib/anim';
import { CHAR, Stickman, P, blendPose } from '../rig/Stickman';
import { POSE, walker, idle, poseKeys, talkGesture, walk } from '../rig/motion';
import { Frame, camT, C, Car, Phone, Coin, Bed, Spot, Skyline, Bus, Shelf, Box, Bubble, Slice, PizzaBox, Tree, Bench, StreetLamp, Table, Moon, Stars, drift, FONT } from '../world/World';
import { useScene, pop, fadeIn, Label, Penthouse, Apartment, Rooftop, MomKitchen } from './common';

const SIT = (extra = {}) => P({ ...POSE.sit, sit: 58, ...extra });
const Heart: React.FC<{ x: number; y: number; s: number; color?: string; o?: number }> = ({ x, y, s, color = C.red, o = 1 }) => (
  <path transform={`translate(${x},${y}) scale(${s})`} opacity={o} d="M0,12 C-30,-8 -16,-30 0,-14 C16,-30 30,-8 0,12Z" fill={color} stroke={C.ink} strokeWidth={3} />
);

// =====================================================================================  COLD OPEN
export const ColdOpen: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  const titleF = Math.round((sc.title_t0 ?? sc.t1 - 5) * 30) - Math.round(sc.t0 * 30);
  const phoneBuzz = (lf: number) => (Math.floor(lf / 22) % 3 === 0 ? Math.sin(lf * 2.6) * 3 : 0);

  return shot(f, [
    // A1 — penthouse, Sam walks to the glass
    [0, (lf) => {
      const w = walker(lf, 4, 64, 80, 980, 1);
      const turn = tw(lf, L(0) + 4, L(0) + 16, 1, -1);
      const pose = lf > 64 ? poseKeys(lf, [[64, idle(POSE.stand, lf)], [L(0) + 20, POSE.phoneLook], [L(0) + 80, idle(POSE.phoneLook, lf)]]) : w.pose;
      const cam = { x: tw(lf, 0, 120, 700, 960), y: tw(lf, 0, 200, 640, 660), z: tw(lf, 0, 240, 1.45, 1.8) };
      return (
        <Frame bg="#20232b">
          <g transform={camT(cam, 1, drift(lf, 4))}>
            <Penthouse f={lf} couch />
            <Stickman x={w.x} y={860} pose={pose} frame={lf} look={CHAR.samRich} facing={lf > 64 ? turn : 1} face={{ smile: -0.1, eyes: 'half' }}
              frontItem={<g transform={`rotate(${phoneBuzz(lf)})`}><Phone glow={lf > L(0) + 10} /></g>} />
            <Spot id="co1" x={w.x + 20} y={700} rx={160} ry={120} color="#cfe3ff" o={lf > L(0) + 10 ? 0.18 : 0} />
          </g>
        </Frame>
      );
    }],
    // A2 — garage: three cars he barely drives
    [at(1, 0.38), (lf, len) => {
      const w = walker(lf, 0, len, 150, 1700, 1);
      const cam = { x: w.x + 120, y: 680, z: 1.45 };
      return (
        <Frame bg="#25272d">
          <g transform={camT(cam)}>
            <rect x={-400} y={-400} width={3000} height={1260} fill="#2b2d34" />
            {[0, 1, 2, 3].map((i) => <rect key={i} x={110 + i * 600} y={-200} width={60} height={1060} fill="#33363e" stroke="#1a1b1f" strokeWidth={4} />)}
            <rect x={-400} y={860} width={3000} height={400} fill="#3a3c43" />
            {[420, 1020, 1620].map((cx, i) => (
              <g key={i}>
                <Spot id={`g${i}`} x={cx} y={700} rx={330} ry={260} color="#fff7dd" o={0.22} />
                <Car x={cx} y={860} kind="lux" color={['#1c1d22', '#4a1d1d', '#26364a'][i]} />
              </g>
            ))}
            <Stickman x={w.x} y={880} pose={w.pose} frame={lf} look={CHAR.samRich} facing={1} face={{ eyes: 'half', smile: 0 }} s={1.05} />
          </g>
        </Frame>
      );
    }],
    // A3 — phone that never stops buzzing
    [at(1, 0.74), (lf) => {
      const notes = ['NEW OFFER  •  $2.4M', 'GALA TONIGHT  •  VIP', 'INVESTOR CALL  •  9 AM', 'YACHT PARTY  •  SAT', 'NEW OFFER  •  $5M'];
      const shake = Math.floor(lf / 9) % 2 === 0 ? Math.sin(lf * 3.1) * 6 : 0;
      return (
        <Frame bg="#14161b">
          <Spot id="ph" x={960} y={540} rx={700} ry={500} color="#9db8e0" o={0.18} />
          <g transform={`translate(${960 + shake},${560}) rotate(${-4 + shake * 0.3})`}>
            <path d="M-180,360 Q-230,120 -170,40 L-150,330Z" fill="#f4f2ec" stroke={C.ink} strokeWidth={10} />
            <rect x={-170} y={-330} width={340} height={660} rx={46} fill={C.ink} />
            <rect x={-150} y={-300} width={300} height={600} rx={30} fill="#1f2a3c" />
            {notes.map((n, i) => {
              const p = pop(lf, 6 + i * 14, 10);
              return (
                <g key={i} transform={`translate(0,${-240 + i * 104}) scale(${p})`} opacity={p > 0 ? 1 : 0}>
                  <rect x={-136} y={-38} width={272} height={80} rx={16} fill="#e9eef6" />
                  <circle cx={-104} cy={2} r={18} fill={i % 2 ? C.gold : '#4a7bd0'} />
                  <text x={-74} y={10} fontSize={19} fontFamily={FONT} fontWeight={800} fill={C.ink}>{n}</text>
                </g>
              );
            })}
          </g>
          {[0, 1].map((k) => <path key={k} d={`M${760 - k * 30},${300 + k * 20} q-30,30 0,60 q30,30 0,60`} stroke="#9db8e0" strokeWidth={5} fill="none" opacity={shake ? 0.7 : 0} />)}
        </Frame>
      );
    }],
    // B — nobody calls just to ask how he's doing
    [L(2), (lf, len) => {
      const cam = { x: tw(lf, 0, len, 640, 900), y: tw(lf, 0, len, 640, 560), z: tw(lf, 0, len, 2.2, 1.25, ease) };
      const pose = idle(SIT({ fs: 26, fe: 86, head: 18, lean: 6 }), lf, 2, 0.5);
      return (
        <Frame bg="#20232b">
          <g transform={camT(cam)}>
            <Penthouse f={lf} />
            <Stickman x={600} y={860} pose={pose} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: -0.5, brow: -0.6, look: [2, 3] }} frontItem={<Phone glow />} shadow={false} />
            <Spot id="b1" x={640} y={700} rx={120} ry={100} color="#cfe3ff" o={0.25} />
          </g>
          <rect width={1920} height={1080} fill="#000" opacity={tw(lf, 0, len, 0, 0.25)} />
        </Frame>
      );
    }],
    // C — split: now vs three years ago
    [L(3), (lf, len) => {
      const split = keys(lf, [[0, 1920], [22, 960], [L(4) - L(3) + 6, 960], [L(4) - L(3) + 40, 0]], ease);
      const happy = (k: number) => ({ eyes: 'happy' as const, smile: 1, open: Math.abs(Math.sin(lf / 5 + k)) * 0.6 });
      return (
        <Frame bg="#000">
          <defs><clipPath id="cL"><rect x={0} y={0} width={split} height={1080} /></clipPath><clipPath id="cR"><rect x={split} y={0} width={1920} height={1080} /></clipPath></defs>
          <g clipPath="url(#cL)">
            <g transform={camT({ x: 600 - (split / 2 - 960) / 1.7, y: 700, z: 1.7 })}>
              <Penthouse f={lf} dim={0.3} />
              <Stickman x={600} y={860} pose={SIT({ fs: 26, fe: 86, head: 22, lean: 8 })} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: -0.6, brow: -0.6 }} frontItem={<Phone glow />} shadow={false} />
            </g>
            <Label x={split / 2} y={1010} text="NOW" color="#9aa3b5" size={30} spacing={6} />
          </g>
          <g clipPath="url(#cR)">
            <g transform={camT({ x: 1005 - ((split + 1920) / 2 - 960) / 1.7, y: 760, z: 1.7 })}>
              <Rooftop f={lf} />
              <Box2 x={900} y={900} /><Box2 x={1110} y={900} />
              <Stickman x={880} y={900} pose={blendPose(SIT(), P({ ...SIT(), lean: -10, head: -14, bs: 20, fs: 120, fe: 40 }), Math.abs(Math.sin(lf / 8)))} frame={lf} look={CHAR.sam} face={happy(0)} shadow={false} />
              <Stickman x={1130} y={900} facing={-1} pose={blendPose(SIT(), P({ ...SIT(), lean: -12, head: -16 }), Math.abs(Math.sin(lf / 7 + 1)))} frame={lf} look={CHAR.leo} face={happy(2)} shadow={false} frontItem={<Slice />} />
              <g transform="translate(1005,850)"><PizzaBox /></g>
            </g>
            <Label x={split + (1920 - split) / 2} y={1010} text="3 YEARS AGO" color={C.warm} size={30} spacing={6} />
          </g>
          <line x1={split} y1={0} x2={split} y2={1080} stroke="#f4f1e8" strokeWidth={6} />
        </Frame>
      );
    }],
    // D — the question; giant coin rises behind him; title
    [L(5), (lf, len) => {
      const T = titleF - L(5);
      const coinY = tw(lf, 0, T, 1250, 470, easeOut);
      const coinR = tw(lf, T - 10, T + 30, 330, 1300, easeIn);
      const cam = { x: 960, y: 560, z: tw(lf, 0, T, 1.0, 1.12) };
      const tO = fadeIn(lf, T + 18, 18);
      return (
        <Frame bg="#17181d">
          <g transform={camT(cam)}>
            <rect x={-500} y={-500} width={3000} height={1360} fill="#1b1d23" />
            <g transform={`translate(960,${coinY}) rotate(${lf * 0.2})`}>
              <circle r={coinR * 1.25} fill={C.gold} opacity={0.08} />
              <Coin r={coinR} spin={0} />
            </g>
            <rect x={-500} y={860} width={3000} height={700} fill="#101115" />
            <ellipse cx={960} cy={872} rx={60 + clamp01((1250 - coinY) / 700) * 260} ry={10} fill="#000" opacity={0.5} />
            <Stickman x={960} y={860} s={1.2} pose={idle(P({ head: -8 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: -0.2, look: [-2, -2] }} shadow={false} opacity={tw(lf, T - 10, T + 10, 1, 0)} />
          </g>
          {tO > 0 && (
            <g opacity={tO}>
              <rect width={1920} height={1080} fill="#121316" opacity={0.88} />
              <text x={960} y={450} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={104} fill="#f4f1e8" letterSpacing={4}>WHY <tspan fill={C.gold}>MONEY</tspan></text>
              <text x={960} y={570} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={104} fill="#f4f1e8" letterSpacing={4}>CHANGES PEOPLE'S</text>
              <text x={960} y={690} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={104} fill="#f4f1e8" letterSpacing={4}>BEHAVIOR</text>
              <rect x={960 - tw(lf, T + 30, T + 60, 0, 220)} y={740} width={tw(lf, T + 30, T + 60, 0, 440)} height={8} fill={C.gold} />
            </g>
          )}
        </Frame>
      );
    }],
  ], D);
};

const Box2: React.FC<{ x: number; y: number }> = ({ x, y }) => <Box x={x} y={y} s={0.82} />;

// =====================================================================================  BEFORE
export const Before: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  return shot(f, [
    // A — rewind clock
    [0, (lf, len) => {
      const bg = tw(lf, 0, len, 0, 1);
      return (
        <Frame bg={`rgb(${Math.round(23 + bg * 210)},${Math.round(24 + bg * 207)},${Math.round(29 + bg * 196)})`}>
          <g transform={`translate(960,500) scale(${tw(lf, 0, len, 1, 1.4)})`}>
            <circle r={230} fill="#f4f1e8" stroke={C.ink} strokeWidth={12} />
            {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={0} y1={-200} x2={0} y2={-178} stroke={C.ink} strokeWidth={8} transform={`rotate(${i * 30})`} />)}
            <line x1={0} y1={0} x2={0} y2={-170} stroke={C.ink} strokeWidth={10} strokeLinecap="round" transform={`rotate(${-lf * 40})`} />
            <line x1={0} y1={0} x2={0} y2={-110} stroke={C.ink} strokeWidth={14} strokeLinecap="round" transform={`rotate(${-lf * 4})`} />
            <circle r={14} fill={C.ink} />
            <path d="M-270,-60 A280,280 0 0,1 -60,-272" stroke={C.gold} strokeWidth={10} fill="none" />
            <polygon points="-60,-290 -60,-254 -30,-272" fill={C.gold} transform="rotate(-8)" />
          </g>
          <Label x={960} y={880} text="3 YEARS EARLIER" size={44} spacing={8} color={bg > 0.5 ? C.ink : '#f4f1e8'} o={fadeIn(lf, 10)} />
        </Frame>
      );
    }],
    // B — alarm, bed, leaky faucet, window
    [L(1), (lf, len) => {
      const ring = lf > 6 && lf < 42;
      const rot = tw(lf, 48, 78, -90, 0);
      const standT = tw(lf, 84, 102, 0, 1);
      const w = walker(lf, 104, 214, 640, 1560, 1);
      const lying = P({ bs: 4, fs: 4, fe: 4, be: 4, bh: 0, bk: 0, fh: 0, fk: 0 });
      const whack = keys(lf, [[30, 4], [38, 150], [44, 150], [52, 40]]);
      let pose: any, x = 560, y = 855, r = rot;
      if (lf < 48) pose = { ...lying, fs: whack, fe: 10 };
      else if (lf < 84) { pose = blendPose(lying, SIT({ sit: 90 }), tw(lf, 48, 78, 0, 1)); x = tw(lf, 48, 78, 560, 620); y = tw(lf, 48, 78, 855, 860); }
      else if (lf < 104) { pose = blendPose(SIT({ sit: 90 }), POSE.stand, standT); x = 630; y = 860; r = 0; }
      else if (lf < 214) { pose = w.pose; x = w.x; y = 860; r = 0; }
      else { pose = poseKeys(lf, [[214, POSE.stand], [226, P({ fs: 120, fe: 125, bs: 110, be: 130, head: 14, lean: 14 })], [len, P({ fs: 112, fe: 132, bs: 104, be: 138, head: 16, lean: 16 })]]); pose = { ...pose, fe: pose.fe + Math.sin(lf / 3) * 10 }; x = 1560; y = 860; r = 0; }
      const cam = lf < 70 ? { x: 470, y: 690, z: 1.7 } : { x: tw(lf, 70, 110, 470, 900) + tw(lf, 110, 230, 0, 450), y: tw(lf, 70, 110, 690, 650), z: tw(lf, 70, 110, 1.7, 1.45) };
      const curtain = Math.sin(lf / 9) * 18;
      return (
        <Frame bg="#d6cdbd">
          <g transform={camT(cam)}>
            <Apartment f={lf} dawn={0.6} />
            <path d={`M1080,250 Q${1060 + curtain},380 ${1070 + curtain * 1.6},520 L1110,520 Q1100,380 1110,250Z`} fill="#b98f6a" stroke={C.ink} strokeWidth={4} />
            <Bed x={500} y={860} />
            <g transform={`translate(250,${770 + (ring ? Math.sin(lf * 2.2) * 2 : 0)}) rotate(${ring ? Math.sin(lf * 3) * 8 : 0})`}>
              <rect x={-60} y={0} width={120} height={90} fill="#7b6a57" stroke={C.ink} strokeWidth={5} />
              <rect x={-40} y={-50} width={80} height={50} rx={10} fill="#1b1d22" stroke={C.ink} strokeWidth={4} />
              <text x={0} y={-15} fontSize={26} textAnchor="middle" fontFamily={FONT} fontWeight={800} fill={ring ? '#ff6a5c' : '#9a4a44'}>5:30</text>
            </g>
            {ring && [0, 1, 2].map((k) => <path key={k} d={`M${300 + k * 12},${700 - k * 14} q14,-10 0,-24`} stroke={C.ink} strokeWidth={4} fill="none" opacity={0.6} />)}
            <Stickman x={x} y={y} rot={r} pose={pose} frame={lf} look={CHAR.sam} face={lf < 48 ? { eyes: 'closed', smile: lf > 8 ? -0.6 : 0.1, brow: lf > 8 ? 0.5 : 0 } : { eyes: 'half', smile: -0.1 }} shadow={lf > 90} />
            {lf < 70 && <path d={`M${560 + 20},${790} L${560 + 160},790 L${560 + 160},770 Q${560 + 80},${760} ${560 + 10},775Z`} fill="#c9c2b0" stroke={C.ink} strokeWidth={4} opacity={tw(lf, 48, 60, 1, 0)} />}
          </g>
        </Frame>
      );
    }],
    // C — bus then warehouse
    [L(2), (lf, len) => {
      if (lf < 84) {
        const bx = tw(lf, 0, 84, -450, 2400, (t) => t);
        return (
          <Frame bg="#c9b9a8">
            <rect width={1920} height={600} fill="#e6c9a5" />
            <circle cx={1500} cy={560} r={90} fill="#f3d9a8" />
            <Skyline y={760} seed={4} n={16} x0={-100} w={2200} color="#8e8d93" lit={0} hMin={160} hMax={420} />
            <rect y={760} width={1920} height={320} fill="#6c6a6a" />
            <rect y={900} width={1920} height={10} fill="#e9e0c8" opacity={0.5} />
            <StreetLamp x={300} y={760} on={false} id="sl1" />
            <Bus x={bx} y={900} f={lf} />
            <g transform={`translate(${bx - 300 + 118 * 2 + 48},${-226 + 900 + 70 + Math.sin(lf / 3) * 2})`}>
              <circle r={26} fill="#f4f2ec" stroke={C.ink} strokeWidth={6} />
              <line x1={2} y1={-2} x2={10} y2={-2} stroke={C.ink} strokeWidth={3} /><line x1={14} y1={-2} x2={20} y2={-2} stroke={C.ink} strokeWidth={3} />
              <path d="M-6,-25 l-3,-9 M1,-26 l1,-10 M8,-24 l5,-8" stroke={C.ink} strokeWidth={4} />
            </g>
          </Frame>
        );
      }
      const k = lf - 84, n = len - 84;
      const loop = k % 70, dirR = Math.floor(k / 70) % 2 === 0;
      const x = dirR ? tw(loop, 0, 70, 500, 1300, (t) => t) : tw(loop, 0, 70, 1300, 500, (t) => t);
      const ph = (loop / 70) * Math.PI * 2 * 3;
      const light = tw(k, 0, n, 0, 1);
      return (
        <Frame bg="#bdb4a5">
          <rect width={1920} height={1080} fill={`rgb(${189 + light * 20},${180 - light * 20},${165 - light * 50})`} />
          <Shelf x={300} y={860} w={420} seed={3} /><Shelf x={1620} y={860} w={420} seed={5} />
          <rect y={860} width={1920} height={220} fill="#77716a" />
          <g transform="translate(960,230)">
            <circle r={70} fill="#f4f1e8" stroke={C.ink} strokeWidth={8} />
            <line x1={0} y1={0} x2={0} y2={-52} stroke={C.ink} strokeWidth={6} transform={`rotate(${k * 22})`} />
            <line x1={0} y1={0} x2={0} y2={-34} stroke={C.ink} strokeWidth={8} transform={`rotate(${120 + k * 1.8})`} />
          </g>
          <Stickman x={x} y={880} facing={dirR ? 1 : -1} pose={dirR ? { ...walk(ph, 0.8), ...{ bs: 74, be: 78, fs: 76, fe: 74, lean: 6 } } : walk(ph)} frame={lf} look={CHAR.sam} face={{ eyes: 'half', smile: -0.2, sweat: light > 0.5 }}
            frontItem={dirR ? <Box x={-10} y={36} s={0.8} /> : undefined} />
          <Stickman x={1500} y={880} facing={-1} s={0.85} pose={{ ...walk(lf / 5), bs: 74, be: 78, fs: 76, fe: 74 }} frame={lf} look={CHAR.extra} face={{ eyes: 'half' }} frontItem={<Box x={-10} y={36} s={0.8} />} />
        </Frame>
      );
    }],
    // D — counting coins at lunch
    [L(3), (lf, len) => {
      const n = (lf > 14 ? 1 : 0) + (lf > 26 ? 1 : 0) + (lf > 38 ? 1 : 0) + (lf > 50 ? 1 : 0);
      const neither = L(4) - L(3);
      const look = lf > 70 && lf < neither ? (Math.floor((lf - 70) / 28) % 2 === 0 ? -1 : 1) : 0;
      const handOut = lf < neither + 10;
      const pose = handOut ? SIT({ fs: 62, fe: 46, head: 18 + look * 0, lean: 6 }) : poseKeys(lf, [[neither + 10, SIT({ fs: 62, fe: 46 })], [neither + 30, SIT({ fs: 20, fe: 70, bs: 20, be: 70, head: 10, lean: 12 })]]);
      return (
        <Frame bg="#a9927a">
          <g transform={camT({ x: 920, y: 700, z: tw(lf, 0, len, 1.6, 1.85) })}>
            {/* brick wall */}
            <rect x={-200} y={-200} width={2400} height={1060} fill="#9b6f58" />
            {Array.from({ length: 20 }).map((_, r) => Array.from({ length: 16 }).map((__, c) => <rect key={`${r}-${c}`} x={-200 + c * 160 + (r % 2) * 80} y={-200 + r * 54} width={150} height={46} fill="#a87a62" />))}
            <rect x={-200} y={860} width={2400} height={300} fill="#7b7570" />
            <Box x={900} y={860} s={0.85} />
            <Stickman x={890} y={860} pose={pose} frame={lf} look={CHAR.sam} face={{ eyes: lf > neither ? 'half' : 'open', look: [look * 4, 2], smile: lf > neither + 30 ? 0.1 : -0.2, brow: lf > neither ? -0.5 : 0.2 }} shadow={false}
              frontItem={handOut && n > 0 ? <g>{Array.from({ length: n }).map((_, i) => <Coin key={i} x={6 + i * 7} y={-8 - i * 3} r={9} spin={0.3} />)}</g> : undefined} />
            {lf > 60 && lf < neither && (
              <g>
                <g transform={`translate(760,520) scale(${pop(lf, 60)})`} opacity={look === -1 ? 1 : 0.45}>
                  <ellipse rx={110} ry={70} fill="#f4f1e8" stroke={C.ink} strokeWidth={5} />
                  <path d="M-50,-10 L50,-10 L40,20 L-40,20Z" fill="#d9b77c" stroke={C.ink} strokeWidth={4} /><rect x={-48} y={-20} width={96} height={10} fill={C.green} />
                  <text y={52} textAnchor="middle" fontSize={24} fontFamily={FONT} fontWeight={800}>$6.50</text>
                </g>
                <g transform={`translate(1060,500) scale(${pop(lf, 72)})`} opacity={look === 1 ? 1 : 0.45}>
                  <ellipse rx={110} ry={70} fill="#f4f1e8" stroke={C.ink} strokeWidth={5} />
                  <path d="M-26,-34 L26,-34 L20,20 L-20,20Z" fill="#f4f1e8" stroke={C.ink} strokeWidth={4} /><rect x={-26} y={-40} width={52} height={10} fill="#6b4a33" />
                  <text y={52} textAnchor="middle" fontSize={24} fontFamily={FONT} fontWeight={800}>$3.25</text>
                </g>
              </g>
            )}
            {lf > neither + 20 && [0, 1].map((k) => <path key={k} d={`M${930 + k * 18},${820} q10,-8 0,-16 q-10,-8 0,-16`} stroke={C.ink} strokeWidth={3} fill="none" opacity={0.5 * Math.abs(Math.sin(lf / 6))} />)}
          </g>
        </Frame>
      );
    }],
    // E — tightrope: rent one bad month away
    [L(5), (lf, len) => {
      const x = tw(lf, 0, len + 40, 420, 1320, (t) => t);
      const wob = noise(lf / 14, 3) * 9;
      const ph = ((x - 420) / 120) * Math.PI * 2;
      const pose = { ...walk(ph, 0.55), lean: wob, bs: 80, be: 10, fs: 80, fe: 10 };
      return (
        <Frame bg="#4a4e5f">
          <g transform={camT({ x: x + 40, y: 520, z: 1.15, r: wob * 0.35 })}>
            <rect x={-1000} y={-800} width={4000} height={2400} fill="#565a6c" />
            <Skyline y={1400} seed={12} n={20} x0={-800} w={3600} color="#3b3f4f" lit={0.15} hMin={300} hMax={700} />
            <rect x={-200} y={560} width={560} height={1200} fill="#2d3039" /><rect x={1420} y={560} width={560} height={1200} fill="#2d3039" />
            <text x={1700} y={680} textAnchor="middle" fontSize={44} fontFamily={FONT} fontWeight={800} fill={C.red}>RENT DUE</text>
            <path d={`M360,560 Q${x},${600 + Math.abs(wob)} 1420,560`} stroke={C.ink} strokeWidth={5} fill="none" />
            <Stickman x={x} y={560 + 22 + Math.abs(wob) * 0.6} pose={pose} frame={lf} look={CHAR.sam} face={{ eyes: 'wide', smile: -0.3, sweat: true, brow: -0.6 }} shadow={false}
              frontItem={<line x1={-210} y1={0} x2={190} y2={0} stroke="#6b4a33" strokeWidth={8} strokeLinecap="round" transform={`rotate(${-wob})`} />} />
            {Array.from({ length: 5 }).map((_, i) => <line key={i} x1={((lf * 18 + i * 400) % 2400) - 300} y1={300 + i * 90} x2={((lf * 18 + i * 400) % 2400) - 180} y2={300 + i * 90} stroke="#fff" strokeWidth={3} opacity={0.3} />)}
          </g>
        </Frame>
      );
    }],
    // F — walking home; a message from Leo
    [L(6), (lf, len) => {
      const stop = 40;
      const w = walker(lf, 0, stop, 300, 820, 1, { style: 'trudge' });
      const w2 = walker(lf, 96, len, 820, 1700, 1);
      const pose = lf < stop ? w.pose : lf < 96 ? poseKeys(lf, [[stop, POSE.slump], [stop + 14, POSE.phoneLook], [80, P({ ...POSE.phoneLook, head: 4 })], [96, POSE.stand]]) : w2.pose;
      const x = lf < 96 ? w.x : w2.x;
      return (
        <Frame bg="#3c3d4c">
          <g transform={camT({ x: x + 150, y: 700, z: 1.55 })}>
          <rect x={-1000} y={-600} width={4000} height={2400} fill="#4d4b5e" />
          <rect x={-1000} y={-600} width={4000} height={1100} fill="#c2876a" opacity={0.45} />
          <Skyline y={820} seed={31} n={20} x0={-800} w={3800} color="#2f3141" lit={0.3} hMin={200} hMax={520} f={lf} />
          <rect x={-1000} y={820} width={4000} height={600} fill="#2a2a33" />
          <StreetLamp x={1000} y={860} id="sl2" />
          <Stickman x={x} y={880} pose={pose} frame={lf} look={CHAR.sam} facing={1}
            face={lf < stop + 20 ? { eyes: 'half', smile: -0.3 } : { eyes: 'happy', smile: 1 }} frontItem={lf > stop + 4 && lf < 96 ? <Phone glow /> : undefined} />
          {lf > stop + 12 && lf < 110 && (
            <g transform={`translate(${x + 200},650) scale(${pop(lf, stop + 12)})`}>
              <Bubble text="Leo: Roof tonight? Pizza's on me." w={560} size={28} dark s={0.75} />
            </g>
          )}
          </g>
        </Frame>
      );
    }],
  ], D);
};

// =====================================================================================  RELATIONSHIPS
export const Relationships: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  const laugh = (lf: number, k: number) => ({ eyes: 'happy' as const, smile: 1, open: Math.abs(Math.sin(lf / 5 + k)) * 0.7 });
  return shot(f, [
    // A — climbing to the roof
    [0, (lf) => {
      const climb = lf < 70;
      const y = tw(lf, 0, 70, 1120, 900);
      const arm = Math.sin(lf / 6);
      const w = walker(lf, 74, 130, 560, 860, 1);
      const pose = climb ? P({ bs: 150 + arm * 25, be: 20, fs: 150 - arm * 25, fe: 20, bh: 40 + arm * 30, bk: 80, fh: 40 - arm * 30, fk: 80 }) : lf < 130 ? w.pose : blendPose(POSE.stand, SIT(), tw(lf, 130, 150, 0, 1));
      const x = climb ? 520 : lf < 130 ? w.x : 880;
      const cam = { x: tw(lf, 60, 150, 640, 1000), y: tw(lf, 60, 150, 820, 700), z: tw(lf, 60, 150, 1.6, 1.25) };
      return (
        <Frame bg="#28304a">
          <g transform={camT(cam)}>
            <Rooftop f={lf} />
            {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={470} y1={900 + i * 40} x2={570} y2={900 + i * 40} stroke="#555" strokeWidth={6} />)}
            <line x1={470} y1={860} x2={470} y2={1200} stroke="#555" strokeWidth={8} /><line x1={570} y1={860} x2={570} y2={1200} stroke="#555" strokeWidth={8} />
            <Box x={900} y={900} s={0.82} /><Box x={1110} y={900} s={0.82} />
            <g transform="translate(1005,850)"><PizzaBox open={tw(lf, 150, 175, 0, 1)} /></g>
            <rect x={940} y={850} width={130} height={50} fill="#7b6a57" />
            <Stickman x={x} y={climb ? y : 900} pose={pose} frame={lf} look={CHAR.sam} face={{ smile: 0.8, eyes: lf > 120 ? 'happy' : 'open' }} shadow={!climb && lf < 130} />
            <Stickman x={1130} y={900} facing={-1} pose={lf < 100 ? poseKeys(lf, [[0, SIT()], [30, SIT({ fs: 150, fe: 20 })], [100, SIT({ fs: 150, fe: 20 })]]) : SIT({ fs: 150 - tw(lf, 100, 120, 0, 136), fe: 20 })} frame={lf} look={CHAR.leo} face={{ smile: 1, eyes: 'happy' }} shadow={false} />
          </g>
        </Frame>
      );
    }],
    // A2 — wide: pizza, city lights, dreams
    [L(1), (lf, len) => {
      const talkSam = Math.floor(lf / 50) % 2 === 0;
      const samP = idle(talkSam ? talkGesture(SIT({ fs: 100, fe: 30, head: -14 }), lf) : SIT({ fs: 50, fe: 120, head: -4 }), lf);
      const leoP = idle(!talkSam ? talkGesture(SIT(), lf, 4) : SIT({ fs: 54, fe: 118 }), lf, 3);
      return (
        <Frame bg="#28304a">
          <g transform={camT({ x: tw(lf, 0, len, 900, 1060), y: 560, z: tw(lf, 0, len, 0.86, 0.95) })}>
            <Rooftop f={lf} />
            <Box x={900} y={900} s={0.82} /><Box x={1110} y={900} s={0.82} />
            <rect x={940} y={850} width={130} height={50} fill="#7b6a57" />
            <g transform="translate(1005,850)"><PizzaBox /></g>
            <Stickman x={880} y={900} pose={samP} frame={lf} look={CHAR.sam} face={talkSam ? { talk: true, smile: 0.8 } : laugh(lf, 0)} shadow={false} frontItem={!talkSam ? <Slice /> : undefined} />
            <Stickman x={1130} y={900} facing={-1} pose={leoP} frame={lf} look={CHAR.leo} face={!talkSam ? { talk: true, smile: 0.8 } : laugh(lf, 1)} shadow={false} frontItem={talkSam ? <Slice /> : undefined} />
            {/* dream: a little house + car drawn in the stars */}
            <g opacity={0.5 * fadeIn(lf, 60, 30)} stroke="#ffe7a6" strokeWidth={3} fill="none">
              <path d="M820,240 L900,180 L980,240 L980,320 L820,320Z M880,320 L880,270 L920,270 L920,320" />
              <path d="M1040,320 L1040,290 Q1050,280 1070,280 L1090,252 L1160,252 L1180,280 Q1210,282 1214,300 L1214,320Z" />
              <circle cx={1068} cy={322} r={12} /><circle cx={1186} cy={322} r={12} />
            </g>
          </g>
        </Frame>
      );
    }],
    // B — Sunday calls with Mom (split screen)
    [L(2), (lf, len) => {
      const momTalk = lf > len * 0.42;
      const heart = pop(lf, Math.round(len * 0.78), 16);
      return (
        <Frame bg="#000">
          <defs><clipPath id="sL"><rect width={958} height={1080} /></clipPath><clipPath id="sR"><rect x={962} width={958} height={1080} /></clipPath></defs>
          <g clipPath="url(#sL)">
            <g transform={`translate(-480,0) ${camT({ x: 820, y: 640, z: 1.35 })}`}>
              <Apartment f={lf} />
              <Bed x={700} y={860} />
              <Stickman x={790} y={860} pose={idle(P({ ...SIT({ sit: 90 }), ...{ fs: 95, fe: 100, head: 4 } }), lf)} frame={lf} look={CHAR.sam} face={momTalk ? { eyes: lf > len * 0.7 ? 'happy' : 'open', smile: 0.9 } : { talk: true, smile: 0.6 }} frontItem={<Phone />} shadow={false} />
            </g>
          </g>
          <g clipPath="url(#sR)">
            <g transform={`translate(480,0) ${camT({ x: 1100, y: 640, z: 1.35 })}`}>
              <MomKitchen f={lf} />
              <Stickman x={1080} y={860} facing={-1} pose={idle(momTalk ? talkGesture({ ...POSE.phoneEar, bs: 40, be: 60 }, lf) : { ...POSE.phoneEar, bs: 40, be: 60 + Math.sin(lf / 8) * 20 }, lf, 5)} frame={lf} look={CHAR.mom} face={momTalk ? { talk: true, smile: 0.7 } : { smile: 0.7, eyes: 'happy' }} frontItem={<Phone />} />
            </g>
          </g>
          <rect x={956} width={8} height={1080} fill="#f4f1e8" />
          <Heart x={960} y={420 - heart * 40} s={heart * 2.4} o={heart} />
        </Frame>
      );
    }],
    // C — And then there's Mia
    [L(3), (lf, len) => {
      const w = walker(lf, 0, 50, 1900, 1240, 1);
      const cam = { x: tw(lf, 0, len, 1100, 900), y: 640, z: tw(lf, 0, len, 1.0, 1.35) };
      return (
        <Frame bg="#bccdb3">
          <g transform={camT(cam)}>
            <rect x={-600} y={-500} width={3200} height={1360} fill="#cfdcc5" />
            <Tree x={300} y={860} f={lf} /><Tree x={1500} y={860} s={1.2} f={lf} seed={2} /><Tree x={2000} y={860} s={0.9} f={lf} seed={4} />
            <rect x={-600} y={860} width={3200} height={500} fill="#8fa47f" />
            <Bench x={820} y={880} />
            <Stickman x={790} y={880} pose={SIT({ sit: 84, head: tw(lf, 20, 34, 0, -8) })} frame={lf} look={CHAR.sam} face={lf > 24 ? { eyes: 'wide', open: 0.5, browUp: 1 } : { smile: 0.2 }} shadow={false} />
            <Stickman x={w.x} y={880} facing={-1} pose={lf > 50 ? idle(P({ fs: 140, fe: 30 }), lf) : w.pose} frame={lf} look={CHAR.mia} face={{ smile: 0.8 }} hairSwing={Math.sin(lf / 5) * (lf < 50 ? 1 : 0.3)} />
            {[0, 1, 2].map((k) => { const p = pop(lf, 30 + k * 8); return <Heart key={k} x={820 + k * 50 - 50} y={640 - k * 30 - p * 30} s={p * (1 + k * 0.3)} o={p} />; })}
          </g>
        </Frame>
      );
    }],
    // D — cheap dates: park, pasta, dancing
    [L(4), (lf, len) => {
      const a = Math.round(len * 0.34), b = Math.round(len * 0.64);
      if (lf < a) {
        const x = tw(lf, 0, a, 500, 1500, (t) => t);
        const ph = ((x - 500) / 160) * Math.PI * 2;
        return (
          <Frame bg="#cfdcc5">
            <g transform={camT({ x: x + 100, y: 600, z: 1.1 })}>
              <rect x={-600} y={-500} width={4000} height={1360} fill="#d8e2cc" />
              {[0, 1, 2, 3, 4, 5].map((i) => <Tree key={i} x={i * 420} y={860} s={0.8 + (i % 2) * 0.4} f={lf} seed={i} color={i % 2 ? '#6d8a62' : '#5d7a58'} />)}
              <rect x={-600} y={860} width={4000} height={500} fill="#8fa47f" />
              <Stickman x={x} y={890} pose={{ ...walk(ph), bs: 22, be: 10 }} frame={lf} look={CHAR.sam} face={{ smile: 0.9, look: [2, 0] }} />
              <Stickman x={x - 70} y={890} pose={{ ...walk(ph + Math.PI), fs: 26, fe: 8 }} frame={lf} look={CHAR.mia} face={{ smile: 0.9, eyes: 'happy' }} hairSwing={Math.sin(ph) * 0.8} />
            </g>
          </Frame>
        );
      }
      if (lf < b) {
        const k = lf - a;
        return (
          <Frame bg="#d6cdbd">
            <g transform={camT({ x: 1400, y: 660, z: 1.3 })}>
              <Apartment f={lf} night />
              <rect x={1490} y={600} width={90} height={90} rx={8} fill="#666" stroke={C.ink} strokeWidth={5} />
              {[0, 1, 2].map((j) => { const t = ((k + j * 15) % 45) / 45; return <path key={j} d={`M${1515 + j * 20},590 q-10,-20 0,-40`} stroke="#fff" strokeWidth={4} fill="none" opacity={(1 - t) * 0.6} transform={`translate(0,${-t * 40})`} />; })}
              <Stickman x={1460} y={860} pose={idle(P({ fs: 70 + Math.sin(k / 4) * 15, fe: 60 + Math.cos(k / 4) * 15, head: 10 }), k)} frame={k} look={CHAR.sam} face={{ smile: 0.8 }} />
              <Stickman x={1260} y={860} pose={idle(talkGesture(P(), k, 3), k)} frame={k} look={CHAR.mia} face={{ talk: true, smile: 0.9 }} />
              <Spot id="kit" x={1420} y={600} rx={400} ry={300} color={C.warm} o={0.25} />
            </g>
          </Frame>
        );
      }
      const k = lf - b;
      const sway = Math.sin(k / 9);
      const spin = Math.cos(k / 14);
      return (
        <Frame bg="#3a3230">
          <g transform={camT({ x: 960, y: 640, z: 1.25 })}>
            <rect x={-600} y={-500} width={3200} height={1360} fill="#4a3d36" />
            <rect x={-600} y={860} width={3200} height={500} fill="#2f2622" />
            <Spot id="dance" x={960} y={720} rx={520} ry={340} color={C.warm} o={0.3} />
            <Table x={1440} y={860} w={200} />
            <g transform="translate(1430,760) rotate(-70)"><Phone glow s={1.4} /></g>
            {[0, 1, 2, 3].map((j) => { const t = ((k + j * 14) % 56) / 56; return <text key={j} x={1440 + Math.sin(t * 6 + j) * 30} y={720 - t * 220} fontSize={40} fill={C.warm} opacity={1 - t}>♪</text>; })}
            <Stickman x={880 + sway * 20} y={880} pose={P({ lean: sway * 6, fs: 140, fe: 20, bs: 60, be: 40, fh: sway * 10, bh: -sway * 10 })} frame={k} look={CHAR.sam} face={{ eyes: 'happy', smile: 1 }} />
            <Stickman x={1000 + sway * 20} y={880} facing={spin} pose={P({ lean: -sway * 6, fs: 150, fe: 20, bs: 40, be: 30, fh: -sway * 12, bh: sway * 10 })} frame={k} look={CHAR.mia} face={{ eyes: 'happy', smile: 1 }} hairSwing={sway * 1.5} />
          </g>
        </Frame>
      );
    }],
    // E — his time, his attention, himself
    [L(5), (lf, len) => {
      const t1 = Math.round(len * 0.6), t2 = Math.round(len * 0.72), t3 = Math.round(len * 0.86);
      const item = lf < t2 ? 0 : lf < t3 ? 1 : 2;
      const p = pop(lf, [t1, t2, t3][item]);
      const fly = tw(lf, t3 + 25, len, 0, 1, ease);
      const targets = [[460, 560], [1460, 560], [1700, 600]];
      return (
        <Frame bg="#241f1c">
          <Spot id="gv" x={960} y={640} rx={560} ry={460} color={C.warm} o={0.35} />
          <rect y={860} width={1920} height={220} fill="#191513" />
          <Stickman x={960} y={880} s={1.15} pose={idle(lf > t1 - 10 ? POSE.hold : POSE.stand, lf)} frame={lf} look={CHAR.sam} face={{ smile: 0.6 }} />
          {lf > t1 && fly === 0 && (
            <g transform={`translate(1030,700) scale(${p * 1.4})`}>
              {item === 0 && <g><circle r={30} fill="#f4f1e8" stroke={C.ink} strokeWidth={5} /><line x1={0} y1={0} x2={0} y2={-20} stroke={C.ink} strokeWidth={4} /><line x1={0} y1={0} x2={14} y2={0} stroke={C.ink} strokeWidth={4} /></g>}
              {item === 1 && <g><path d="M-36,0 Q0,-30 36,0 Q0,30 -36,0Z" fill="#f4f1e8" stroke={C.ink} strokeWidth={5} /><circle r={11} fill={C.ink} /></g>}
              {item === 2 && <Heart x={0} y={0} s={2} />}
            </g>
          )}
          {fly > 0 && targets.map(([tx, ty], i) => <Heart key={i} x={1030 + (tx - 1030) * fly} y={700 + (ty - 700) * fly - Math.sin(fly * Math.PI) * 140} s={2 - fly * 0.8} />)}
          <Stickman x={420} y={880} s={0.95} pose={idle(POSE.stand, lf, 2)} frame={lf} look={CHAR.leo} face={{ smile: fly > 0.9 ? 1 : 0.4 }} opacity={0.35 + fadeIn(lf, 10, 30) * 0.65} />
          <Stickman x={1460} y={880} s={0.95} facing={-1} pose={idle(POSE.stand, lf, 4)} frame={lf} look={CHAR.mia} face={{ smile: fly > 0.9 ? 1 : 0.4 }} opacity={0.35 + fadeIn(lf, 20, 30) * 0.65} />
          <Stickman x={1700} y={880} s={0.95} facing={-1} pose={idle(POSE.stand, lf, 6)} frame={lf} look={CHAR.mom} face={{ smile: fly > 0.9 ? 1 : 0.4 }} opacity={0.35 + fadeIn(lf, 30, 30) * 0.65} />
        </Frame>
      );
    }],
    // F — the photo; a coin falls on it; it cracks
    [L(6), (lf, len) => {
      const shrink = tw(lf, 0, 40, 1, 0.55, ease);
      const coinY = tw(lf, 40, 64, -600, 0, easeIn);
      const crack = tw(lf, 64, 100, 0, 1);
      const sat = tw(lf, 64, 120, 0, 1);
      return (
        <Frame bg="#141210">
          <g transform={`translate(960,540) scale(${shrink * tw(lf, 60, len, 1, 1.18)}) rotate(${tw(lf, 0, 40, 0, -4)})`}>
            <rect x={-860} y={-500} width={1720} height={1000} fill="#f2eee4" />
            <rect x={-820} y={-460} width={1640} height={840} fill="#e8d6b5" />
            <Spot id="ph2" x={0} y={0} rx={700} ry={400} color="#fff" o={0.3} />
            {[[-450, CHAR.leo], [-150, CHAR.sam], [150, CHAR.mia], [450, CHAR.mom]].map(([x, l], i) => (
              <Stickman key={i} x={x as number} y={300} s={1.6} pose={i === 1 ? P({ bs: 130, be: 20, fs: 130, fe: 20 }) : P({ fs: 40, fe: 30 })} frame={0} look={l as any} face={{ eyes: 'happy', smile: 1 }} facing={i > 1 ? -1 : 1} />
            ))}
            <rect x={-820} y={-460} width={1640} height={840} fill="#6b6b6b" opacity={sat * 0.55} style={{ mixBlendMode: 'saturation' as any }} />
            <rect x={-820} y={-460} width={1640} height={840} fill="#000" opacity={sat * 0.35} />
            <path d="M40,-40 L-120,-200 L-160,-460 M40,-40 L260,-160 L420,-150 L820,-300 M40,-40 L-60,160 L20,380 M40,-40 L300,120 L560,380" stroke="#111" strokeWidth={6} fill="none" strokeDasharray="1600" strokeDashoffset={1600 * (1 - crack)} />
            <g transform={`translate(40,${coinY - 40})`}><Coin r={120} spin={0.2} /></g>
          </g>
        </Frame>
      );
    }],
  ], D);
};
