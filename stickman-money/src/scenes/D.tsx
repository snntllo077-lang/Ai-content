import React from 'react';
import { SceneT, shot, tw, keys, noise, ease, easeOut, easeIn, clamp01, rand } from '../lib/anim';
import { CHAR, Stickman, P, blendPose, Look } from '../rig/Stickman';
import { POSE, walker, idle, poseKeys, talkGesture, walk, run } from '../rig/motion';
import { Frame, camT, C, Car, Phone, Coin, GoldBar, Spot, Skyline, Table, Chair, Bed, Monitor, Bubble, Door, Rain, StreetLamp, Win, Calendar, PizzaBox, Slice, Box, Stars, Moon, FONT, shakeAt, drift } from '../world/World';
import { useScene, pop, fadeIn, Label, Penthouse, Apartment, Rooftop } from './common';

const SIT = (extra = {}) => P({ ...POSE.sit, sit: 58, ...extra });
const LIE = P({ bs: 4, fs: 4, fe: 4, be: 4, bh: 0, bk: 0, fh: 0, fk: 0 });

const Hospital: React.FC<{ f: number; children?: React.ReactNode }> = ({ f, children }) => (
  <g>
    <rect x={-800} y={-600} width={3600} height={1460} fill="#aebdb8" />
    <rect x={-800} y={560} width={3600} height={300} fill="#9fb0aa" />
    <rect x={-800} y={860} width={3600} height={600} fill="#7f8e89" />
    <line x1={-800} y1={860} x2={2800} y2={860} stroke={C.ink} strokeWidth={4} />
    <Win id="hw" x={300} y={240} w={260} h={260} sky="#2b3142"><Stars f={f} n={14} /></Win>
    <Monitor x={1180} y={560} f={f} />
    {children}
  </g>
);

const MomInBed: React.FC<{ f: number; reach?: number; talk?: boolean }> = ({ f, reach = 0, talk }) => (
  <g>
    <Bed x={900} y={860} sheet="#e9eeee" />
    <Stickman x={900} y={855} rot={-90} pose={{ ...LIE, fs: 4 + reach * 90, fe: 4 + reach * 10 }} frame={f} look={CHAR.mom} face={{ eyes: 'half', smile: 0.5, talk }} shadow={false} />
    <path d="M880,748 L1080,748 L1080,776 L880,776Z" fill="#c9d6d6" stroke={C.ink} strokeWidth={4} />
  </g>
);

// =====================================================================================  CONSEQUENCES
export const Consequences: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  return shot(f, [
    // A — months pass; the crash
    [0, (lf, len) => {
      const a = Math.round(len * 0.22);
      if (lf < a) return (
        <Frame bg="#1d2029">
          {Array.from({ length: 8 }).map((_, i) => { const t = tw(lf, i * 5, i * 5 + 20, 0, 1, easeIn); return <g key={i} transform={`translate(${960 + t * 900},${540 - t * 500}) rotate(${t * 120}) scale(1.6)`} opacity={1 - t}><rect x={-80} y={-100} width={160} height={200} fill="#f4f1e8" stroke={C.ink} strokeWidth={4} /><rect x={-80} y={-100} width={160} height={40} fill={C.red} /><text y={40} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={60}>{30 - i * 3}</text></g>; })}
          <Label x={960} y={980} text="MONTHS LATER" color="#f4f1e8" size={40} spacing={8} o={fadeIn(lf, 4)} />
        </Frame>
      );
      const k = lf - a, n = len - a;
      const drawT = tw(k, 0, n * 0.75, 0, 1, (t) => t);
      const crashAt = 0.62;
      const yv = (t: number) => t < crashAt ? 620 - t * 520 + Math.sin(t * 40) * 18 : 620 - crashAt * 520 + (t - crashAt) / (1 - crashAt) * 820;
      const pts = Array.from({ length: 90 }).map((_, i) => i / 89).filter((t) => t <= drawT).map((t) => `${360 + t * 1200},${yv(t)}`).join(' ');
      const crashed = drawT > crashAt;
      const sh = shakeAt(k, crashed ? tw(k, n * 0.75 * crashAt, n * 0.75 * crashAt + 25, 12, 0) : 0, 7);
      return (
        <Frame bg="#121318">
          <g transform={`translate(${sh[0]},${sh[1]})`}>
            <rect x={300} y={80} width={1320} height={720} rx={10} fill="#171a21" stroke="#2c303b" strokeWidth={10} />
            {Array.from({ length: 6 }).map((_, i) => <line key={i} x1={320} y1={160 + i * 110} x2={1600} y2={160 + i * 110} stroke="#252a35" strokeWidth={2} />)}
            <defs><clipPath id="scr"><rect x={300} y={80} width={1320} height={720} /></clipPath></defs>
            <polyline clipPath="url(#scr)" points={pts} fill="none" stroke={crashed ? '#e0473a' : '#4fc27a'} strokeWidth={10} strokeLinejoin="round" />
            {crashed && <text x={1560} y={160} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={64} fill="#e0473a">-78%</text>}
            <rect y={860} width={1920} height={220} fill="#0d0e11" />
            <Stickman x={960} y={1000} s={1.5} pose={idle(crashed ? POSE.despair : P({ head: -10 }), k)} frame={k} look={CHAR.samRich} face={crashed ? { eyes: 'wide', open: 0.7, brow: -0.9 } : { eyes: 'half', smile: 0.4 }} />
            {crashed && <rect width={1920} height={1080} fill="#e0473a" opacity={tw(k, n * 0.75 * crashAt, n * 0.75 * crashAt + 12, 0.25, 0)} />}
          </g>
        </Frame>
      );
    }],
    // B — the room goes quiet
    [L(1), (lf, len) => {
      const quiet = lf > 30;
      const w = walker(lf, 0, 30, 300, 700, 1);
      const turn = (i: number) => quiet ? tw(lf, 30 + i * 3, 40 + i * 3, i % 2 ? -1 : 1, -1) : (i % 2 ? -1 : 1);
      return (
        <Frame bg="#251f2e">
          <g transform={camT({ x: 960, y: 660, z: 1.45 })}>
            <rect x={-1000} y={-600} width={4000} height={1460} fill="#2a2433" />
            {!quiet && [0, 1, 2].map((i) => <polygon key={i} points={`${600 + i * 400},-200 ${560 + i * 400 + Math.sin(lf / 20 + i) * 400},900 ${700 + i * 400 + Math.sin(lf / 20 + i) * 400},900`} fill={[C.gold, '#9a7fd0', '#f4f1e8'][i]} opacity={0.08} />)}
            <rect x={-1000} y={860} width={4000} height={600} fill="#1a1620" />
            {[1000, 1140, 1280, 1420].map((x, i) => <Stickman key={i} x={x} y={880} facing={turn(i)} pose={idle(quiet ? P({ fs: 40, fe: 60 }) : P({ lean: Math.sin(lf / 6 + i) * 6, fs: 60, fe: 70 }), lf, i)} frame={lf} look={i % 2 ? CHAR.suit : { ...CHAR.extra, hair: 'ponytail', dress: '#5a3f5f' }} face={quiet ? { eyes: 'half', smile: -0.1 } : { eyes: 'happy', smile: 1, open: 0.4 }} />)}
            <Stickman x={w.x} y={880} pose={lf < 30 ? w.pose : idle(P(), lf)} frame={lf} look={CHAR.samRich} face={{ smile: quiet ? -0.2 : 0.4, eyes: quiet ? 'open' : 'half' }} />
            {quiet && <rect x={-1000} y={-600} width={4000} height={2000} fill="#000" opacity={0.35} />}
            {quiet && <Spot id="q" x={700} y={700} rx={200} ry={300} color="#fff" o={0.25} />}
          </g>
        </Frame>
      );
    }],
    // C — they move on to someone else's money
    [L(2), (lf, len) => {
      return (
        <Frame bg="#141218">
          <g transform={camT({ x: tw(lf, 0, len, 960, 860), y: 660, z: tw(lf, 0, len, 1.3, 1.5) })}>
            <rect x={-1000} y={860} width={4000} height={600} fill="#0f0d13" />
            <Spot id="ng" x={1800} y={700} rx={300} ry={360} color={C.gold} o={0.3} />
            <Stickman x={1800} y={880} facing={-1} pose={idle(POSE.proud, lf)} frame={lf} look={{ ...CHAR.suit, tie: C.gold }} face={{ eyes: 'half', smile: 0.8 }} />
            {[1000, 1140, 1280, 1420].map((x, i) => {
              const w = walker(lf, 10 + i * 30, 10 + i * 30 + 80, x, 1560 + i * 40, 1);
              return <Stickman key={i} x={w.x} y={880} pose={w.pose} frame={lf} look={i % 2 ? CHAR.suit : { ...CHAR.extra, hair: 'ponytail', dress: '#5a3f5f' }} face={{ smile: 0.5 }} />;
            })}
            <Spot id="al" x={700} y={700} rx={200} ry={300} color="#fff" o={0.22} />
            <Stickman x={700} y={880} pose={idle(lf > len * 0.6 ? POSE.phoneLook : P({ head: 4 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: -0.4, brow: -0.5 }} frontItem={lf > len * 0.6 ? <Phone glow /> : undefined} />
            {lf > len * 0.66 && <g transform={`translate(760,560) scale(${pop(lf, Math.round(len * 0.66)) * 0.8})`}><Bubble text="0 new messages" w={320} size={28} /></g>}
          </g>
        </Frame>
      );
    }],
    // D — voicemail from the hospital
    [L(3), (lf, len) => {
      const play = lf > 40;
      return (
        <Frame bg="#141218">
          <g transform="translate(960,560) scale(1.1)">
            <rect x={-210} y={-420} width={420} height={840} rx={56} fill={C.ink} />
            <rect x={-188} y={-392} width={376} height={784} rx={38} fill="#eef0f4" />
            <text y={-300} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.ink}>Voicemail</text>
            <g transform={`translate(0,-160) scale(${pop(lf, 6)})`}>
              <rect x={-160} y={-70} width={320} height={160} rx={20} fill="#fff" stroke="#ccc" strokeWidth={2} />
              <text x={-136} y={-20} fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.red}>City Hospital</text>
              <text x={-136} y={20} fontFamily={FONT} fontWeight={500} fontSize={20} fill="#666">2 days ago · 0:42</text>
              <circle cx={110} cy={0} r={28} fill={play ? '#2e7cf6' : '#3fae5a'} />
              <polygon points="102,-12 122,0 102,12" fill="#fff" />
            </g>
            {play && <g transform="translate(0,40)">{Array.from({ length: 24 }).map((_, i) => <rect key={i} x={-150 + i * 13} y={-Math.abs(noise(i + lf / 3, 2)) * 60} width={8} height={Math.abs(noise(i + lf / 3, 2)) * 120 + 4} rx={4} fill="#2e7cf6" opacity={i / 24 < (lf - 40) / (len - 40) ? 1 : 0.3} />)}</g>}
          </g>
          {!play && <g transform={`translate(${tw(lf, 14, 34, 1400, 1110)},${tw(lf, 14, 34, 1000, 420)})`}><circle r={34} fill="#f4f2ec" stroke={C.ink} strokeWidth={8} /></g>}
        </Frame>
      );
    }],
    // E — horror; flash of Mom in the bed
    [L(4), (lf, len) => {
      const a = Math.round(len * 0.38), b = Math.round(len * 0.62);
      if (lf > a && lf < b) return (
        <Frame bg="#aebdb8">
          <g transform={camT({ x: 900, y: 700, z: 1.9 })}><Hospital f={lf}><MomInBed f={lf} /></Hospital></g>
          <rect width={1920} height={1080} fill="#fff" opacity={tw(lf, a, a + 6, 0.6, 0)} />
          <rect width={1920} height={1080} fill="#20242c" opacity={0.25} />
        </Frame>
      );
      const drop = lf > b + 10;
      return (
        <Frame bg="#141218">
          <g transform={camT({ x: 700, y: 640, z: tw(lf, 0, len, 2.0, 2.6) })}>
            <rect x={-1000} y={860} width={4000} height={600} fill="#0f0d13" />
            <Spot id="hr" x={700} y={700} rx={240} ry={300} color="#fff" o={0.22} />
            <Stickman x={700} y={880} pose={idle(drop ? P({ fs: 10, fe: 10, bs: 10, be: 10, head: -4 }) : POSE.phoneEar, lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'wide', open: lf > a ? 0.6 : 0.2, brow: -0.9 }} frontItem={!drop ? <Phone /> : undefined} />
            {drop && <g transform={`translate(${740},${tw(lf, b + 10, b + 22, 760, 872, easeIn)}) rotate(${tw(lf, b + 10, b + 22, 0, 90)})`}><Phone glow /></g>}
          </g>
        </Frame>
      );
    }],
    // F — he runs
    [L(5), (lf, len) => {
      const a = Math.round(len * 0.55), b = Math.round(len * 0.76);
      if (lf < a) {
        const x = lf * 22;
        const ph = (x / 260) * Math.PI * 2;
        return (
          <Frame bg="#1a1d27">
            <g transform={camT({ x: x + 200, y: 640, z: 1.45 }, 0.15)}><Skyline y={900} seed={51} n={60} x0={-1000} w={12000} color="#262b3a" lit={0.4} hMin={300} hMax={800} f={lf} /></g>
            <g transform={camT({ x: x + 200, y: 640, z: 1.45 }, 0.5)}><Skyline y={900} seed={53} n={60} x0={-1000} w={8000} color="#1e2230" lit={0.3} hMin={150} hMax={420} f={lf} /></g>
            <g transform={camT({ x: x + 200, y: 640, z: 1.45 })}>
              <rect x={x - 2000} y={880} width={5000} height={600} fill="#15171d" />
              {Array.from({ length: 12 }).map((_, i) => <StreetLamp key={i} x={i * 700} y={900} id={`rl${i}`} />)}
              <Stickman x={x} y={900} pose={run(ph, 1)} frame={lf} look={CHAR.samRich} face={{ eyes: 'wide', open: 0.5, brow: -0.8, sweat: true }} />
              {Array.from({ length: 4 }).map((_, i) => <line key={i} x1={x - 120 - i * 30} y1={760 + i * 30} x2={x - 260 - i * 40} y2={760 + i * 30} stroke="#fff" strokeWidth={3} opacity={0.25} />)}
            </g>
          </Frame>
        );
      }
      if (lf < b) {
        const k = lf - a;
        const w = walker(k, 0, b - a - 10, 200, 1300, 1, { style: 'run' });
        return (
          <Frame bg="#c6d1cd">
            <g transform={camT({ x: Math.min(w.x + 100, 1200), y: 640, z: 1.5 })}>
              <rect x={-600} y={-500} width={3200} height={1360} fill="#cbd6d2" />
              {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={i * 420} y={300} width={180} height={560} fill="#9aaba6" stroke={C.ink} strokeWidth={4} />)}
              {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={i * 420 - 100} y={80} width={240} height={20} fill="#f4f6f2" />)}
              <rect x={-600} y={860} width={3200} height={500} fill="#97a5a0" />
              <Stickman x={w.x} y={880} pose={w.pose} facing={1} frame={k} look={CHAR.samRich} face={{ eyes: 'wide', brow: -0.8, sweat: true }} />
            </g>
          </Frame>
        );
      }
      const k = lf - b;
      return (
        <Frame bg="#aebdb8">
          <g transform={camT({ x: 1100, y: 660, z: 1.6 })}>
            <Hospital f={lf}><MomInBed f={lf} /></Hospital>
            <Stickman x={1460} y={880} facing={-1} pose={idle(P({ lean: 12, head: 10, fs: 30, fe: 10 }), k)} frame={k} look={CHAR.samRich} face={{ eyes: 'open', open: 0.3, brow: -0.6, sweat: true }} />
          </g>
        </Frame>
      );
    }],
    // G — "I just needed you to call."
    [L(6), (lf, len) => (
      <Frame bg="#aebdb8">
        <g transform={camT({ x: tw(lf, 0, len, 980, 960), y: tw(lf, 0, len, 700, 720), z: tw(lf, 0, len, 1.9, 2.4) })}>
          <Hospital f={lf}>
            <MomInBed f={lf} reach={1} talk={lf > 10 && lf < E(6) - L(6)} />
            <Chair x={1110} y={860} facing={-1} />
            <Stickman x={1110} y={860} facing={-1} pose={idle(SIT({ fs: 80, fe: 20, lean: 16, head: 18 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: lf > len * 0.5 ? 'closed' : 'open', smile: -0.5, brow: -0.8, tear: lf > len * 0.4 }} shadow={false} />
          </Hospital>
        </g>
      </Frame>
    )],
  ], D);
};

// =====================================================================================  TURNING
export const Turning: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  const FLOOR = P({ ...POSE.sitSlump, sit: 14, bh: 60, bk: 120, fh: 70, fk: 130, lean: -2, head: 20, fs: 60, fe: 40, bs: 50, be: 50 });
  return shot(f, [
    // A — alone; the golden cage
    [0, (lf, len) => (
      <Frame bg="#20232b">
        <g transform={camT({ x: tw(lf, 0, len, 900, 960), y: tw(lf, 0, len, 700, 560), z: tw(lf, 0, len, 2.2, 1.0, ease) })}>
          <Penthouse f={lf} cage={tw(lf, len * 0.35, len * 0.9, 0, 1, easeOut)} couch={false} />
          <Stickman x={900} y={860} pose={idle(FLOOR, lf, 1, 0.5)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: -0.5, brow: -0.6, look: [2, -2] }} shadow={false} />
        </g>
      </Frame>
    )],
    // B — the old photo comes alive
    [L(1), (lf, len) => {
      const lift = tw(lf, 0, 40, 400, 0, easeOut);
      const z = tw(lf, 30, len, 1, 1.35);
      return (
        <Frame bg="#121318">
          <rect y={720} width={1920} height={360} fill="#2a2015" />
          <g transform={`translate(960,${520 + lift}) scale(${z}) rotate(${tw(lf, 0, 40, -10, -2)})`}>
            <rect x={-430} y={-300} width={860} height={640} fill="#f3efe5" stroke={C.ink} strokeWidth={5} />
            <defs><clipPath id="pc"><rect x={-390} y={-260} width={780} height={500} /></clipPath></defs>
            <g clipPath="url(#pc)">
              <g transform="translate(-1005,-780) scale(1)">
                <Rooftop f={lf} />
                <Box x={900} y={900} s={0.82} /><Box x={1110} y={900} s={0.82} />
                <rect x={940} y={850} width={130} height={50} fill="#7b6a57" />
                <g transform="translate(1005,850)"><PizzaBox /></g>
                <Stickman x={880} y={900} pose={blendPose(SIT(), P({ ...SIT(), lean: -10, head: -14, bs: 20, fs: 120, fe: 40 }), Math.abs(Math.sin(lf / 8)))} frame={lf} look={CHAR.sam} face={{ eyes: 'happy', smile: 1, open: Math.abs(Math.sin(lf / 5)) * 0.6 }} shadow={false} />
                <Stickman x={1130} y={900} facing={-1} pose={blendPose(SIT(), P({ ...SIT(), lean: -12, head: -16 }), Math.abs(Math.sin(lf / 7 + 1)))} frame={lf} look={CHAR.leo} face={{ eyes: 'happy', smile: 1, open: Math.abs(Math.sin(lf / 5 + 2)) * 0.6 }} shadow={false} frontItem={<Slice />} />
              </g>
              <rect x={-390} y={-260} width={780} height={500} fill="#c9a26b" opacity={tw(lf, 30, 90, 0.35, 0.08)} />
            </g>
            <text x={0} y={300} textAnchor="middle" fontFamily={FONT} fontStyle="italic" fontWeight={500} fontSize={30} fill="#555">Friday nights</text>
          </g>
          <g transform={`translate(${470 + 0},${640 + lift})`}><circle r={30} fill="#f4f2ec" stroke={C.ink} strokeWidth={9} /></g>
          <g transform={`translate(${1450},${640 + lift})`}><circle r={30} fill="#f4f2ec" stroke={C.ink} strokeWidth={9} /></g>
        </Frame>
      );
    }],
    // C — realization; the cage lifts
    [L(2), (lf, len) => {
      const a = Math.round(len * 0.45);
      if (lf < a) return (
        <Frame bg="#20232b">
          <g transform={camT({ x: 920, y: 690, z: tw(lf, 0, a, 4.2, 4.6) })}>
            <Penthouse f={lf} couch={false} cage={1} />
            <Stickman x={900} y={860} pose={idle({ ...FLOOR, head: -6 }, lf, 1, 0.4)} frame={lf} look={CHAR.samRich} face={{ eyes: 'open', smile: -0.3, brow: -0.8, tear: lf > 10, look: [0, -1] }} shadow={false} frontItem={<g transform="scale(0.3)"><rect x={-90} y={-70} width={180} height={140} fill="#f3efe5" stroke={C.ink} strokeWidth={6} /></g>} />
          </g>
        </Frame>
      );
      const k = lf - a;
      return (
        <Frame bg="#20232b">
          <g transform={camT({ x: 960, y: 600, z: 1.35 })}>
            <Penthouse f={lf} couch={false} cage={tw(k, 0, len - a, 1, 0, easeIn)} />
            <Stickman x={900} y={860} pose={idle(blendPose(FLOOR, P({ head: -10 }), tw(k, 10, 40, 0, 1)), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'open', smile: 0, brow: -0.3, look: [2, -2] }} />
          </g>
        </Frame>
      );
    }],
    // D — coat, door, out into the rain
    [L(3), (lf, len) => {
      const a = Math.round(len * 0.6);
      if (lf < a) {
        const w = walker(lf, 12, a, 900, 1960, 1);
        return (
          <Frame bg="#20232b">
            <g transform={camT({ x: tw(lf, 0, a, 1100, 1500), y: 640, z: 1.5 })}>
              <Penthouse f={lf} couch={false} />
              <rect x={1880} y={540} width={170} height={330} fill="#20232b" />
              <Door x={1890} y={860} open={tw(lf, a - 40, a - 25, 0, 1)} color="#3a3328" />
              <Stickman x={w.x} y={880} pose={lf < 12 ? P({ fs: 150, fe: 40, bs: 140, be: 50 }) : w.pose} frame={lf} look={{ ...CHAR.samCoat, tie: undefined }} face={{ eyes: 'open', smile: 0, brow: -0.2 }} />
            </g>
          </Frame>
        );
      }
      const k = lf - a;
      const w = walker(k, 0, len - a, 700, 1100, 1);
      return (
        <Frame bg="#1c2029">
          <g transform={camT({ x: 960, y: 640, z: 1.45 })}>
            <rect x={-800} y={-600} width={3600} height={1460} fill="#232838" />
            <Skyline y={880} seed={61} n={20} x0={-600} w={3200} color="#1a1e2a" lit={0.3} hMin={300} hMax={800} f={lf} />
            <rect x={-800} y={880} width={3600} height={600} fill="#15171d" />
            <Stickman x={w.x} y={900} pose={w.pose} frame={k} look={{ ...CHAR.samCoat, tie: undefined }} face={{ eyes: 'open', smile: 0, look: [0, -2] }} />
          </g>
          <Rain f={lf} o={tw(k, 0, 20, 0, 0.5)} />
        </Frame>
      );
    }],
    // E — no driver, no car: the long walk
    [L(4), (lf, len) => {
      const x = tw(lf, 0, len + 40, 0, 2600, (t) => t);
      const ph = (x / 150) * Math.PI * 2;
      const carX = keys(lf, [[0, -900], [50, x - 60], [100, x - 60], [150, x + 2400]], ease);
      const wave = lf > 60 && lf < 105;
      return (
        <Frame bg="#1c2029">
          <g transform={camT({ x: x + 100, y: 640, z: 1.45 }, 0.2)}><Skyline y={920} seed={71} n={60} x0={-1500} w={9000} color="#262b3a" lit={0.3} hMin={300} hMax={800} f={lf} /></g>
          <g transform={camT({ x: x + 100, y: 640, z: 1.45 })}>
            <rect x={x - 2000} y={880} width={5000} height={600} fill="#15171d" />
            {Array.from({ length: 8 }).map((_, i) => <StreetLamp key={i} x={i * 600 - 200} y={900} id={`wl${i}`} />)}
            {Array.from({ length: 10 }).map((_, i) => <ellipse key={i} cx={i * 380} cy={920} rx={80} ry={8} fill="#3a4258" opacity={0.6} />)}
            <g transform="translate(1500,900)"><rect x={-10} y={-260} width={12} height={260} fill={C.ink} /><rect x={-60} y={-300} width={120} height={60} fill="#3a4258" stroke={C.ink} strokeWidth={4} /><text y={-260} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill="#f4f1e8">BUS</text></g>
            <Car x={carX} y={940} kind="lux" spin={carX / 2} />
            <Stickman x={x} y={910} pose={wave ? { ...walk(ph), fs: 120 + Math.sin(lf / 3) * 20, fe: 20 } : walk(ph, 0.9, { head: 8 })} frame={lf} look={{ ...CHAR.samCoat, tie: undefined }} face={{ eyes: 'open', smile: 0, brow: -0.2 }} />
          </g>
          <Rain f={lf} o={0.5} />
        </Frame>
      );
    }],
    // F — the knock
    [L(5), (lf, len) => {
      const knock = lf > 0 && lf < 40;
      const open = tw(lf, 54, 74, 0, 1);
      return (
        <Frame bg="#1c2029">
          <g transform={camT({ x: 1020, y: 640, z: 1.7 })}>
            <rect x={-800} y={-600} width={3600} height={1460} fill="#3b3a40" />
            {Array.from({ length: 10 }).map((_, r) => Array.from({ length: 14 }).map((__, c) => <rect key={`${r}-${c}`} x={-200 + c * 180 + (r % 2) * 90} y={-100 + r * 100} width={170} height={90} fill="#433f44" />))}
            <rect x={-800} y={860} width={3600} height={600} fill="#24252b" />
            {open > 0 && <polygon points={`1170,560 1310,560 1500,880 980,880`} fill={C.warm} opacity={0.25 * open} />}
            <rect x={1162} y={552} width={156} height={308} fill="#f2c96b" opacity={open} />
            <Door x={1170} y={860} open={open} color="#6b5a46" />
            <circle cx={1240} cy={500} r={14} fill={C.warm} />
            {open > 0.6 && <Stickman x={1250} y={870} facing={-1} pose={idle(P({ fs: 20, fe: 30 }), lf)} frame={lf} look={CHAR.leo} face={{ eyes: 'open', smile: -0.1 }} />}
            <Stickman x={960} y={880} pose={knock ? P({ fs: 82, fe: 60 + Math.abs(Math.sin(lf / 2.5)) * 40 }) : idle(P({ head: open > 0 ? -4 : 10 }), lf)} frame={lf} look={{ ...CHAR.samCoat, tie: undefined }} face={{ eyes: 'open', smile: -0.2, brow: -0.5 }} />
          </g>
          <Rain f={lf} o={0.4} />
        </Frame>
      );
    }],
    // G — "I'm sorry. I forgot who I was." — the hug
    [L(6), (lf, len) => {
      const talkEnd = E(6) - L(6);
      const hug = tw(lf, talkEnd + 10, talkEnd + 34, 0, 1);
      return (
        <Frame bg="#1c2029">
          <g transform={camT({ x: tw(lf, 0, len, 1060, 1100), y: tw(lf, 0, len, 640, 600), z: tw(lf, 0, len, 2.0, 1.6) })}>
            <rect x={-800} y={-600} width={3600} height={1460} fill="#3b3a40" />
            {Array.from({ length: 10 }).map((_, r) => Array.from({ length: 14 }).map((__, c) => <rect key={`${r}-${c}`} x={-200 + c * 180 + (r % 2) * 90} y={-100 + r * 100} width={170} height={90} fill="#433f44" />))}
            <rect x={-800} y={860} width={3600} height={600} fill="#24252b" />
            <polygon points={`1170,560 1310,560 1500,880 980,880`} fill={C.warm} opacity={0.25 + hug * 0.15} />
            <rect x={1162} y={552} width={156} height={308} fill="#f2c96b" />
            <Door x={1170} y={860} open={1} color="#6b5a46" />
            <Spot id="hug" x={1100} y={720} rx={300} ry={300} color={C.warm} o={0.15 + hug * 0.25} />
            <Stickman x={tw(lf, talkEnd + 10, talkEnd + 34, 1250, 1110)} y={870} facing={-1} pose={blendPose(idle(P({ fs: 20, fe: 30 }), lf), POSE.hug, hug)} frame={lf} look={CHAR.leo} face={hug > 0.5 ? { eyes: 'closed', smile: 0.6 } : { eyes: 'open', smile: -0.1 }} />
            <Stickman x={tw(lf, talkEnd + 10, talkEnd + 34, 980, 1040)} y={880} pose={blendPose(idle(P({ head: 16, lean: 6 }), lf), POSE.hug, hug)} frame={lf} look={{ ...CHAR.samCoat, tie: undefined }} face={hug > 0.5 ? { eyes: 'closed', smile: 0.3, tear: true } : { talk: lf < talkEnd, smile: -0.4, brow: -0.7, tear: lf > talkEnd * 0.5 }} />
          </g>
          <Rain f={lf} o={tw(lf, 0, len, 0.4, 0.15)} />
        </Frame>
      );
    }],
  ], D);
};

// =====================================================================================  MESSAGE
export const Message: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  return shot(f, [
    // A — the coin rolls, slowly
    [0, (lf, len) => {
      const x = tw(lf, 0, len, 600, 1300, (t) => t);
      return (
        <Frame bg="#e9e7e1">
          <g transform={camT({ x: x + 60, y: 640, z: 1.4 })}>
            <rect x={-1000} y={860} width={4000} height={600} fill="#d3cfc6" />
            <g transform={`translate(${x + 180},${790})`}><g transform={`rotate(${(x - 600) / 70 * 57.3})`}><Coin r={70} spin={0} /></g></g>
            <ellipse cx={x + 180} cy={866} rx={60} ry={8} fill="#000" opacity={0.15} />
            <Stickman x={x} y={880} pose={walk(((x - 600) / 160) * Math.PI * 2, 0.9, { head: 10 })} frame={lf} look={{ ...CHAR.samCoat, tie: undefined }} face={{ smile: 0.1, look: [3, 2] }} />
          </g>
        </Frame>
      );
    }],
    // B — dominoes
    [L(1), (lf, len) => {
      const labels = ['IGNORED CALL', 'CANCELED PLAN', 'ONE SMALL DECISION', 'WHO YOU BECOME'];
      const times = [0.28, 0.52, 0.78, 0.92].map((t) => Math.round(len * t));
      const hs = [200, 260, 330, 520];
      const xs = [420, 640, 900, 1280];
      return (
        <Frame bg="#e9e7e1">
          <g transform={camT({ x: tw(lf, 0, len, 700, 1000), y: tw(lf, 0, len, 700, 560), z: tw(lf, 0, len, 1.5, 1.0) })}>
            <rect x={-1000} y={860} width={4000} height={600} fill="#d3cfc6" />
            {labels.map((l, i) => {
              const ang = tw(lf, times[i], times[i] + 12, 0, i === 3 ? 82 : 68, easeIn);
              const w = hs[i] * 0.36;
              return (
                <g key={i} transform={`rotate(${ang},${xs[i] + w},860)`}>
                  <rect x={xs[i]} y={860 - hs[i]} width={w} height={hs[i]} rx={8} fill={i === 3 ? C.ink : '#2a2c33'} stroke={C.ink} strokeWidth={4} />
                  <text transform={`translate(${xs[i] + w / 2 + 8},${860 - hs[i] / 2}) rotate(-90)`} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={i === 3 ? 40 : 20} fill={i === 3 ? C.gold : '#f4f1e8'}>{l}</text>
                </g>
              );
            })}
            <Stickman x={240} y={880} s={1.1} pose={idle(P({ fs: lf < times[0] ? 70 : 10, fe: 10 }), lf)} frame={lf} look={{ ...CHAR.samCoat, tie: undefined }} face={{ smile: 0, eyes: lf > times[3] ? 'wide' : 'open' }} />
          </g>
        </Frame>
      );
    }],
    // C — money is an amplifier
    [L(2), (lf, len) => {
      const a = Math.round(len * 0.28), b = Math.round(len * 0.52);
      if (lf < b) {
        const gen = lf < a;
        const k = gen ? lf : lf - a, n = gen ? a : b - a;
        const tin = tw(k, 4, n * 0.45, 0, 1, (t) => t);
        const tout = tw(k, n * 0.45, n * 0.85, 0, 1, easeOut);
        return (
          <Frame bg="#1b1d23">
            <g transform="translate(960,540)">
              <polygon points="-260,-60 -260,60 260,330 260,-330" fill={C.gold} stroke={C.goldDark} strokeWidth={8} />
              <rect x={-330} y={-60} width={70} height={120} fill={C.goldDark} />
              <ellipse cx={260} cy={0} rx={40} ry={330} fill="#b78a1f" />
            </g>
            {tin < 1 && <g transform={`translate(${tw(tin, 0, 1, 200, 640)},540)`}>{gen ? <path d="M0,12 C-30,-8 -16,-30 0,-14 C16,-30 30,-8 0,12Z" fill={C.red} stroke={C.ink} strokeWidth={3} transform="scale(1.6)" /> : <g><circle r={26} fill="#f4f2ec" stroke={C.ink} strokeWidth={5} /><circle cx={-8} cy={-4} r={3} /><circle cx={8} cy={-4} r={3} /><path d="M-8,12 Q0,4 8,12" stroke={C.ink} strokeWidth={3} fill="none" /></g>}</g>}
            {tout > 0 && <g transform={`translate(${1280 + tout * 200},540) scale(${tout * 7})`} opacity={gen ? 1 : 0.85}>{gen ? <path d="M0,12 C-30,-8 -16,-30 0,-14 C16,-30 30,-8 0,12Z" fill={C.red} stroke={C.ink} strokeWidth={1.5} /> : <g><circle r={26} fill="#2a2c33" stroke="#000" strokeWidth={2} /><circle cx={-8} cy={-4} r={4} fill="#e0473a" /><circle cx={8} cy={-4} r={4} fill="#e0473a" /></g>}</g>}
            <Label x={960} y={1000} text={gen ? 'GENEROUS → MORE GENEROUS' : 'INSECURE → MORE AFRAID'} color={gen ? C.gold : '#9aa3b5'} size={40} spacing={4} o={fadeIn(k, 6)} />
          </Frame>
        );
      }
      const k = lf - b;
      const walls = Math.min(24, Math.floor(tw(k, 0, (len - b) * 0.6, 0, 25, (t) => t)));
      return (
        <Frame bg="#1b1d23">
          <g transform={camT({ x: 960, y: 660, z: 1.35 })}>
            <rect x={-1000} y={860} width={4000} height={600} fill="#121317" />
            <Stickman x={960} y={860} pose={idle(SIT({ fs: 26, fe: 86, head: 16, sit: 30 }), k)} frame={k} look={CHAR.samRich} face={{ eyes: 'half', smile: 0 }} frontItem={<Phone glow />} shadow={false} />
            {Array.from({ length: walls }).map((_, i) => { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2); return <GoldBar key={i} x={960 + side * 170} y={860 - row * 30} s={1.1} />; })}
            <Stickman x={600} y={880} pose={idle(P({ fs: 150 + Math.sin(k / 4) * 20, fe: 20 }), k)} frame={k} look={CHAR.leo} face={{ smile: 0.3 }} opacity={0.75} />
            <Stickman x={1340} y={880} facing={-1} pose={idle(P({ fs: 82, fe: 60 + Math.abs(Math.sin(k / 3)) * 30 }), k)} frame={k} look={CHAR.mom} face={{ smile: 0.2, brow: -0.4 }} opacity={0.75} />
          </g>
        </Frame>
      );
    }],
    // D — who would show up if the money disappeared
    [L(3), (lf, len) => {
      const gone = tw(lf, len * 0.55, len * 0.7, 0, 1);
      const fall = tw(lf, len * 0.6, len * 0.72, 0, 1, easeIn);
      const leftY = 860 - 8 * 36 * (1 - fall);
      return (
        <Frame bg="#e9e7e1">
          <rect y={860} width={1920} height={220} fill="#d3cfc6" />
          <line x1={960} y1={120} x2={960} y2={940} stroke="#c3beb3" strokeWidth={4} strokeDasharray="14 12" />
          {Array.from({ length: 8 }).map((_, i) => <GoldBar key={i} x={480 + (i % 2) * 20} y={860 - i * 36 + gone * 200} s={1.4} />).map((el, i) => <g key={i} opacity={1 - gone}>{el}</g>)}
          <Stickman x={490} y={leftY} s={1.1} pose={fall > 0.9 ? P({ ...POSE.sitSlump, sit: 14, bh: 60, bk: 120, fh: 70, fk: 130 }) : idle(POSE.proud, lf)} frame={lf} look={CHAR.samRich} face={fall > 0 ? { eyes: 'wide', open: 0.5, brow: -0.8 } : { eyes: 'half', smile: 0.6 }} shadow={false} />
          {[[1260, CHAR.leo], [1360, CHAR.mia], [1560, CHAR.mom], [1660, CHAR.extra]].map(([x, l], i) => <Stickman key={i} x={x as number} y={880} s={1.05} facing={(x as number) < 1460 ? 1 : -1} pose={idle(gone > 0.5 ? POSE.hug : P({ fs: 40, fe: 30 }), lf, i)} frame={lf} look={l as Look} face={{ smile: 0.9, eyes: 'happy' }} />)}
          <Stickman x={1460} y={880 - (gone > 0.5 ? Math.abs(Math.sin(lf / 6)) * 30 : 0)} s={1.1} pose={idle(gone > 0.5 ? POSE.cheer : P(), lf)} frame={lf} look={CHAR.extra} face={{ smile: 1, eyes: 'happy' }} />
        </Frame>
      );
    }],
    // E — who would still be there?
    [L(4), (lf, len) => {
      const out = tw(lf, 10, len * 0.5, 1, 0);
      const inn = tw(lf, len * 0.5, len, 0, 1, ease);
      return (
        <Frame bg="#0e0f12">
          <Spot id="ask" x={960} y={700} rx={420} ry={420} color="#fff" o={0.25} />
          <rect y={880} width={1920} height={200} fill="#09090b" />
          <g opacity={out * 0.6}>
            <Car x={420} y={880} kind="lux" s={0.8} />
            <g transform="translate(1500,880)"><path d="M-110,0 L-110,-130 L0,-220 L110,-130 L110,0Z" fill={C.gold} stroke={C.goldDark} strokeWidth={5} /></g>
            {[0, 1, 2].map((i) => <GoldBar key={i} x={760 + i * 40} y={880 - i * 34} s={1} />)}
          </g>
          {[[620, CHAR.leo, 1], [1300, CHAR.mia, -1], [1460, CHAR.mom, -1]].map(([x, l, fc], i) => (
            <Stickman key={i} x={(x as number) + (1 - inn) * ((x as number) < 960 ? -500 : 600)} y={900} s={1.2} facing={fc as number} pose={inn < 1 ? walk(lf / 5 + i) : idle(P(), lf, i)} frame={lf} look={l as Look} face={{ smile: 0.8 }} opacity={inn} />
          ))}
          <Stickman x={960} y={900} s={1.3} pose={idle(P({ head: -12 }), lf)} frame={lf} look={CHAR.sam} face={{ smile: tw(lf, len * 0.6, len, 0, 0.7), look: [0, -2] }} />
        </Frame>
      );
    }],
    // F — call them; the roof; end card
    [L(5), (lf, len) => {
      const a = Math.round((E(5) - L(5)) + 36), b = len - Math.round(6.2 * 30);
      if (lf < a) return (
        <Frame bg="#1b1d23">
          <rect y={700} width={1920} height={380} fill="#2a2015" />
          <g transform="translate(960,560) rotate(-6) scale(1.4)">
            <rect x={-130} y={-260} width={260} height={520} rx={36} fill={C.ink} />
            <rect x={-116} y={-242} width={232} height={484} rx={24} fill="#eef0f4" />
            <text y={-120} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={22} fill="#666">calling...</text>
            <text y={-74} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={40} fill={C.ink}>Mom</text>
            <circle cy={160} r={40} fill="#d6453a" />
            {[0, 1, 2].map((i) => <circle key={i} cx={-30 + i * 30} cy={0} r={8} fill="#3fae5a" opacity={Math.floor(lf / 8) % 3 === i ? 1 : 0.3} />)}
          </g>
        </Frame>
      );
      if (lf < b) {
        const k = lf - a;
        return (
          <Frame bg="#28304a">
            <g transform={camT({ x: 1000, y: tw(k, 0, b - a, 720, 520), z: tw(k, 0, b - a, 1.8, 1.0, ease) })}>
              <Rooftop f={lf} />
              <Box x={760} y={900} s={0.82} /><Box x={900} y={900} s={0.82} /><Box x={1110} y={900} s={0.82} /><Box x={1250} y={900} s={0.82} />
              <rect x={940} y={850} width={130} height={50} fill="#7b6a57" />
              <g transform="translate(1005,850)"><PizzaBox /></g>
              {[[740, CHAR.mom, 1], [880, CHAR.sam, 1], [1130, CHAR.leo, -1], [1270, CHAR.mia, -1]].map(([x, l, fc], i) => (
                <Stickman key={i} x={x as number} y={900} facing={fc as number} pose={blendPose(SIT(), P({ ...SIT(), lean: -10, head: -14 }), Math.abs(Math.sin(k / 8 + i)))} frame={k} look={i === 1 ? { ...CHAR.samCoat, tie: undefined } : (l as Look)} face={{ eyes: 'happy', smile: 1, open: Math.abs(Math.sin(k / 5 + i)) * 0.6 }} shadow={false} frontItem={i % 2 ? <Slice /> : undefined} />
              ))}
            </g>
          </Frame>
        );
      }
      const k = lf - b;
      const o1 = fadeIn(k, 10, 24), o2 = fadeIn(k, 50, 24);
      return (
        <Frame bg="#0e0f12">
          <text x={960} y={480} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={56} fill="#f4f1e8" opacity={o1}>Money can buy almost anything.</text>
          <text x={960} y={580} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={56} fill={C.gold} opacity={o2}>Except the people who loved you before it.</text>
          <rect width={1920} height={1080} fill="#000" opacity={tw(k, len - b - 30, len - b, 0, 1)} />
        </Frame>
      );
    }],
  ], D);
};
