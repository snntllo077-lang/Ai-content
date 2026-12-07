import React from 'react';
import { SceneT, shot, tw, keys, noise, ease, easeOut, easeIn, clamp01, rand } from '../lib/anim';
import { CHAR, Stickman, P, blendPose, Look } from '../rig/Stickman';
import { POSE, walker, idle, poseKeys, talkGesture, walk, run } from '../rig/motion';
import { Frame, camT, C, Car, Phone, Coin, Bill, GoldBar, Spot, Skyline, Table, Chair, Laptop, Bubble, Treadmill, Gift, Stars, Moon, shakeAt, FONT, Box } from '../world/World';
import { useScene, pop, fadeIn, Label, Penthouse, Apartment, Rooftop } from './common';

const SIT = (extra = {}) => P({ ...POSE.sit, sit: 58, ...extra });
const DOC: Look = { hair: 'none', glasses: true, suit: true, tie: '#5d6370' };
const typing = (lf: number, base = {}) => SIT({ ...POSE.sitType, sit: 58, fe: 50 + Math.sin(lf * 1.3) * 12, be: 52 + Math.cos(lf * 1.1) * 12, ...base });

const Confetti: React.FC<{ f: number; n?: number; o?: number }> = ({ f, n = 70, o = 1 }) => (
  <g opacity={o}>{Array.from({ length: n }).map((_, i) => {
    const y = ((rand(i, 1) * 1200 + f * (5 + rand(i, 2) * 5)) % 1300) - 150;
    const x = rand(i, 3) * 1920 + Math.sin(f / 15 + i) * 30;
    return <rect key={i} x={x} y={y} width={14} height={8} fill={[C.gold, C.red, '#4e7f86', '#f4f1e8'][i % 4]} transform={`rotate(${f * 6 + i * 40},${x},${y})`} />;
  })}</g>
);

const Firework: React.FC<{ x: number; y: number; t: number; color: string }> = ({ x, y, t, color }) => t <= 0 || t >= 1 ? null : (
  <g opacity={1 - t}>{Array.from({ length: 14 }).map((_, i) => {
    const a = (i / 14) * Math.PI * 2, r = easeOut(t) * 130;
    return <line key={i} x1={x + Math.cos(a) * r * 0.6} y1={y + Math.sin(a) * r * 0.6 + t * 30} x2={x + Math.cos(a) * r} y2={y + Math.sin(a) * r + t * 30} stroke={color} strokeWidth={5} strokeLinecap="round" />;
  })}</g>
);

// =====================================================================================  RISE
export const Rise: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  const desk = (lf: number, children: React.ReactNode, cam = { x: 1100, y: 680, z: 1.6 }, night = true) => (
    <Frame bg="#8c8578">
      <g transform={camT(cam)}>
        <Apartment f={lf} night={night} />
        <Table x={1180} y={860} w={300} />
        <Chair x={1010} y={860} />
        {children}
        <Spot id="lamp" x={1180} y={700} rx={360} ry={260} color={C.warm} o={0.22} />
      </g>
    </Frame>
  );
  return shot(f, [
    // A — the idea
    [0, (lf) => {
      const bulb = pop(lf, L(0) + 14, 14);
      const draw = tw(lf, L(0) + 40, L(0) + 150, 0, 1);
      return desk(lf, <>
        <Stickman x={1010} y={860} pose={idle(lf < L(0) + 14 ? SIT({ fs: 100, fe: 120, head: 14, lean: 8 }) : SIT({ fs: 60, fe: 60, head: 6, lean: 4 }), lf)} frame={lf} look={CHAR.sam} face={lf > L(0) + 14 ? { eyes: 'wide', smile: 0.9, browUp: 1 } : { eyes: 'half', smile: -0.1, look: [2, 2] }} shadow={false} />
        <g transform={`translate(1030,560) scale(${bulb})`}>
          <circle r={70} fill={C.warm} opacity={0.25} />
          <path d="M-26,10 Q-40,-10 -30,-30 Q-14,-54 0,-54 Q14,-54 30,-30 Q40,-10 26,10Z" fill="#ffe7a6" stroke={C.ink} strokeWidth={5} />
          <rect x={-16} y={10} width={32} height={18} fill="#999" stroke={C.ink} strokeWidth={4} />
        </g>
        <g transform="translate(1330,500)" opacity={fadeIn(lf, L(0) + 36, 12)}>
          <rect x={-150} y={-120} width={300} height={220} rx={12} fill="#f4f1e8" stroke={C.ink} strokeWidth={5} />
          <path d="M-110,-40 L-110,-80 L-40,-80 L-40,-40 M-120,-80 L-75,-104 L-30,-80" stroke={C.ink} strokeWidth={5} fill="none" strokeDasharray={300} strokeDashoffset={300 * (1 - draw)} />
          {[0, 1, 2].map((i) => <g key={i} opacity={draw > 0.3 + i * 0.2 ? 1 : 0}><rect x={-10} y={-80 + i * 50} width={36} height={30} fill="#b48a5a" stroke={C.ink} strokeWidth={3} /><path d={`M40,${-66 + i * 50} l10,10 l20,-22`} stroke={C.green} strokeWidth={6} fill="none" /></g>)}
        </g>
      </>);
    }],
    // B — coding until 2 AM, night after night
    [L(1), (lf, len) => {
      const cups = Math.min(5, Math.floor(lf / 30));
      const nightFlash = Math.floor(lf / 40) % 2 === 0 ? 0 : 0.12;
      return (
        <g>
          {desk(lf, <>
            <Laptop x={1190} y={770} f={lf} />
            {Array.from({ length: cups }).map((_, i) => <g key={i} transform={`translate(${1280 + (i % 3) * 30},${768 - Math.floor(i / 3) * 0})`}><rect x={-10} y={-26} width={20} height={26} fill="#f4f1e8" stroke={C.ink} strokeWidth={3} /></g>)}
            <Stickman x={1010} y={860} pose={idle(typing(lf, { head: 10 + (lf > len * 0.6 ? 10 : 0) }), lf)} frame={lf} look={CHAR.sam} face={{ eyes: lf > len * 0.6 ? 'half' : 'open', smile: 0.2, look: [3, 2] }} shadow={false} />
            <g transform="translate(860,330)">
              <circle r={50} fill="#f4f1e8" stroke={C.ink} strokeWidth={6} />
              <line x1={0} y1={0} x2={0} y2={-38} stroke={C.ink} strokeWidth={4} transform={`rotate(${lf * 12})`} />
              <line x1={0} y1={0} x2={0} y2={-24} stroke={C.ink} strokeWidth={6} transform={`rotate(${lf})`} />
            </g>
          </>, { x: tw(lf, 0, len, 1080, 1120), y: 640, z: tw(lf, 0, len, 1.5, 1.75) })}
          <rect width={1920} height={1080} fill="#0a0c18" opacity={nightFlash} />
          <text x={1780} y={1020} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={44} fill="#f4f1e8" opacity={0.85}>{`2:0${Math.min(9, Math.floor(lf / 20))} AM`}</text>
        </g>
      );
    }],
    // C — triptych: Leo tests, Mia designs, Mom spreads the word
    [L(2), (lf, len) => {
      const pw = 1920 / 3;
      const panel = (i: number, bg: string, children: React.ReactNode) => {
        const t0 = Math.round(len * [0, 0.3, 0.6][i]);
        const y = tw(lf, t0, t0 + 14, 1080, 0, easeOut);
        return (
          <g transform={`translate(${i * pw},${y})`}>
            <defs><clipPath id={`tp${i}`}><rect width={pw - 8} height={1080} /></clipPath></defs>
            <g clipPath={`url(#tp${i})`}><rect width={pw} height={1080} fill={bg} />{children}</g>
          </g>
        );
      };
      return (
        <Frame bg="#111">
          {panel(0, '#d8cdb9', <>
            <rect y={780} width={pw} height={300} fill="#a68d70" />
            <Stickman x={300} y={800} s={1.7} pose={idle(P({ ...POSE.phoneLook, fe: 86 + Math.sin(lf) * 6 }), lf)} frame={lf} look={CHAR.leo} face={{ smile: 0.8, eyes: lf % 40 < 20 ? 'open' : 'happy' }} frontItem={<Phone glow />} />
            <Label x={pw / 2} y={1010} text="LEO TESTS" size={34} spacing={4} />
          </>)}
          {panel(1, '#c9d6d8', <>
            <rect y={780} width={pw} height={300} fill="#8aa0a6" />
            <Stickman x={240} y={800} s={1.7} pose={idle(P({ fs: 60 + Math.sin(lf / 3) * 10, fe: 60 }), lf)} frame={lf} look={CHAR.mia} face={{ smile: 0.6, look: [3, 3] }} />
            <g transform="translate(450,420)">
              <rect x={-90} y={-90} width={180} height={180} rx={20} fill="#f4f1e8" stroke={C.ink} strokeWidth={5} />
              <g opacity={fadeIn(lf, Math.round(len * 0.4), 20)}><rect x={-44} y={-30} width={88} height={70} fill={C.gold} stroke={C.ink} strokeWidth={5} /><path d="M-20,4 l14,14 l28,-30" stroke={C.ink} strokeWidth={8} fill="none" /></g>
            </g>
            <Label x={pw / 2} y={1010} text="MIA DESIGNS" size={34} spacing={4} />
          </>)}
          {panel(2, '#ddd0be', <>
            <rect y={780} width={pw} height={300} fill="#9c7f5f" />
            <path d="M380,120 L460,40 L540,120 L540,300 L380,300Z" fill="#c4b49a" stroke={C.ink} strokeWidth={5} /><line x1={460} y1={10} x2={460} y2={60} stroke={C.ink} strokeWidth={5} /><line x1={444} y1={26} x2={476} y2={26} stroke={C.ink} strokeWidth={5} />
            <Stickman x={170} y={800} s={1.5} pose={idle(talkGesture(P(), lf), lf)} frame={lf} look={CHAR.mom} face={{ talk: true, smile: 0.9 }} />
            {[0, 1, 2].map((i) => <Stickman key={i} x={360 + i * 90} y={800} s={1.1} facing={-1} pose={idle(P(), lf, i)} frame={lf} look={CHAR.extra} face={{ smile: 0.5, eyes: (lf + i * 20) % 60 < 20 ? 'happy' : 'open' }} />)}
            <Label x={pw / 2} y={1010} text="MOM TELLS EVERYONE" size={30} spacing={3} />
          </>)}
        </Frame>
      );
    }],
    // D — a whole year, nothing
    [L(3), (lf, len) => {
      return (
        <g>
          {desk(lf, <>
            <Laptop x={1190} y={770} f={lf} glow={0.6} />
            <Stickman x={1010} y={860} pose={poseKeys(lf, [[0, typing(lf)], [30, SIT({ lean: 30, head: 40, fs: 60, fe: 70, bs: 50, be: 80 })]])} frame={lf} look={CHAR.sam} face={{ eyes: 'half', smile: -0.6, brow: -0.6 }} shadow={false} />
            {Array.from({ length: 10 }).map((_, i) => {
              const t = tw(lf, 4 + i * 6, 34 + i * 6, 0, 1, easeIn);
              return t > 0 && t < 1 ? <g key={i} transform={`translate(${700 + t * 900},${380 - t * 300}) rotate(${t * 200})`} opacity={1 - t}><rect x={-40} y={-50} width={80} height={100} fill="#f4f1e8" stroke={C.ink} strokeWidth={3} /><rect x={-40} y={-50} width={80} height={20} fill={C.red} /></g> : null;
            })}
          </>, { x: 1080, y: 640, z: 1.55 }, false)}
          <g transform="translate(1500,170)">
            <rect x={-230} y={-60} width={460} height={110} rx={14} fill="#111" opacity={0.85} />
            <text y={20} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={56} fill="#f4f1e8">USERS: <tspan fill={C.red}>0</tspan></text>
          </g>
        </g>
      );
    }],
    // E — 1, 10, 1000
    [L(4), (lf, len) => {
      const n = lf < len * 0.3 ? (lf > 8 ? 1 : 0) : lf < len * 0.58 ? 10 : Math.min(1000, Math.round(10 + tw(lf, len * 0.58, len * 0.85, 0, 990, easeIn)));
      const cols = 40;
      return (
        <Frame bg="#1d2029">
          <g transform={`translate(960,520) scale(${tw(lf, 0, len, 2.4, 1, ease)})`}>
            {Array.from({ length: 1000 }).map((_, i) => {
              const order = Math.floor(rand(i, 9) * 1000);
              const on = i === 512 ? n >= 1 : order < n - 1 && i !== 512;
              return <rect key={i} x={-cols * 11 + (i % cols) * 22} y={-25 * 11 + Math.floor(i / cols) * 22} width={16} height={16} rx={3} fill={on ? C.gold : '#2b2f3b'} />;
            })}
          </g>
          <rect x={660} y={900} width={600} height={110} rx={14} fill="#111" opacity={0.85} />
          <text x={960} y={978} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={60} fill="#f4f1e8">{n.toLocaleString('en-US')} <tspan fontSize={36} fill={C.gold}>STORES</tspan></text>
        </Frame>
      );
    }],
    // F — the phone rings
    [L(5), (lf, len) => {
      const ring = lf < 36;
      const pose = poseKeys(lf, [[0, SIT({ head: 30, lean: 26, fs: 60, fe: 70 })], [30, SIT({ head: 6, fs: 60, fe: 40 })], [44, SIT({ fs: 95, fe: 100, head: 4 })]]);
      return desk(lf, <>
        <Laptop x={1190} y={770} f={lf} />
        {lf < 36 && <g transform={`translate(1110,${764}) rotate(${90 + (ring ? Math.sin(lf * 3) * 8 : 0)})`}><Phone glow s={1.2} /></g>}
        {ring && [0, 1].map((k) => <path key={k} d={`M${1070 - k * 16},${730 - k * 10} q-14,10 0,20`} stroke={C.ink} strokeWidth={4} fill="none" />)}
        <Stickman x={1010} y={860} pose={idle({ ...pose, sit: 58 }, lf)} frame={lf} look={CHAR.sam} face={lf > 50 ? { eyes: 'wide', open: tw(lf, 70, 90, 0, 0.5), browUp: 1 } : { eyes: 'half' }} frontItem={lf >= 36 ? <Phone /> : undefined} shadow={false} />
        {lf > 50 && <g transform={`translate(1180,520) scale(${pop(lf, 50) * 0.9})`}><Bubble text="We'd like to buy your app." w={460} size={26} /></g>}
      </>, { x: tw(lf, 0, len, 1080, 1060), y: 660, z: tw(lf, 40, len, 1.6, 2.1) }, false);
    }],
    // G — forty million dollars
    [L(6), (lf, len) => {
      const slam = pop(lf, 6, 10);
      const sh = shakeAt(lf, tw(lf, 6, 30, 16, 0), 2);
      return (
        <Frame bg="#16181e">
          <g transform={`translate(${sh[0]},${sh[1]})`}>
            {Array.from({ length: 40 }).map((_, i) => {
              const y = ((rand(i, 4) * 1200 + lf * (14 + rand(i, 5) * 10)) % 1300) - 150;
              return lf > 8 ? (i % 2 ? <Bill key={i} x={rand(i, 6) * 1920} y={y} rot={lf * 4 + i * 30} s={1.2} /> : <Coin key={i} x={rand(i, 6) * 1920} y={y} r={24} spin={lf / 4 + i} />) : null;
            })}
            <Stickman x={420} y={1000} s={2.2} pose={idle(P({ bs: 30, be: 30, fs: 30, fe: 30, head: -10 }), lf)} frame={lf} look={CHAR.sam} face={{ eyes: 'wide', open: 0.9, browUp: 1.5 }} />
            <g transform={`translate(1150,520) scale(${slam})`}>
              <text textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={150} fill={C.gold} stroke={C.ink} strokeWidth={6} paintOrder="stroke">$40,000,000</text>
            </g>
          </g>
        </Frame>
      );
    }],
    // H — signing, with everyone there
    [L(7), (lf, len) => {
      const sign = lf > 30 && lf < 110;
      const tremor = sign ? Math.sin(lf * 2.3) * 4 : 0;
      const cheer = lf > 120;
      const famPose = (seed: number) => cheer ? P({ bs: 160, fs: 165, be: 10, fe: 10, y: -Math.abs(Math.sin(lf / 5 + seed)) * 26 }) : idle(P(), lf, seed);
      return (
        <Frame bg="#cfcac0">
          <g transform={camT({ x: 1040, y: 680, z: tw(lf, 0, len, 1.6, 1.8) })}>
            <rect x={-600} y={-500} width={3200} height={1360} fill="#cfcac0" />
            <rect x={300} y={200} width={1320} height={360} fill="#bcb6aa" stroke={C.ink} strokeWidth={5} />
            <Skyline y={560} seed={2} n={12} x0={300} w={1320} color="#9aa0ab" lit={0} hMin={60} hMax={260} />
            <rect x={-600} y={860} width={3200} height={500} fill="#8e877b" />
            <Stickman x={1300} y={860} s={0.95} facing={-1} pose={famPose(1)} frame={lf} look={CHAR.leo} face={{ eyes: cheer ? 'happy' : 'open', smile: 1, open: cheer ? 0.6 : 0 }} />
            <Stickman x={1420} y={860} s={0.95} facing={-1} pose={famPose(2)} frame={lf} look={CHAR.mia} face={{ eyes: cheer ? 'happy' : 'open', smile: 1, open: cheer ? 0.6 : 0 }} />
            <Stickman x={1540} y={860} s={0.95} facing={-1} pose={famPose(3)} frame={lf} look={CHAR.mom} face={{ eyes: cheer ? 'happy' : 'open', smile: 1, tear: cheer }} />
            <Table x={900} y={860} w={420} />
            <rect x={860} y={752} width={110} height={8} fill="#f4f1e8" stroke={C.ink} strokeWidth={2} />
            <Stickman x={700} y={860} pose={sign ? SIT({ fs: 60 + tremor, fe: 60 + tremor, head: 18 }) : cheer ? blendPose(SIT(), P({ bs: 160, fs: 165, be: 10, fe: 10 }), tw(lf, 120, 135, 0, 1)) : SIT({ fs: 30, fe: 50 })} frame={lf} look={CHAR.sam} face={cheer ? { eyes: 'happy', smile: 1, open: 0.6 } : { smile: 0.3, sweat: sign }} shadow={false} />
            <Chair x={700} y={860} />
            <Stickman x={1110} y={860} facing={-1} pose={SIT({ fs: 40, fe: 40 })} frame={lf} look={CHAR.suit} face={{ smile: 0.6 }} shadow={false} />
            <Chair x={1110} y={860} facing={-1} />
          </g>
          {cheer && <Confetti f={lf} />}
        </Frame>
      );
    }],
    // I — one perfect night
    [L(8), (lf, len) => {
      const dance = (seed: number) => P({ lean: Math.sin(lf / 7 + seed) * 8, bs: 150 + Math.sin(lf / 5 + seed) * 20, fs: 150 - Math.sin(lf / 5 + seed) * 20, be: 20, fe: 20, fh: Math.sin(lf / 7 + seed) * 12, bh: -Math.sin(lf / 7 + seed) * 12, y: -Math.abs(Math.sin(lf / 7 + seed)) * 14 });
      return (
        <Frame bg="#28304a">
          <g transform={camT({ x: 940, y: 700, z: tw(lf, 0, len, 1.85, 1.55) })}>
            <Rooftop f={lf} />
            {[0, 1, 2, 3, 4].map((i) => <Firework key={i} x={300 + i * 330} y={200 + (i % 2) * 90} t={((lf + i * 23) % 60) / 50} color={[C.gold, C.red, '#9fd3ff', C.warm, '#f4f1e8'][i]} />)}
            {[[700, CHAR.leo], [860, CHAR.sam], [1020, CHAR.mia], [1180, CHAR.mom]].map(([x, l], i) => (
              <Stickman key={i} x={x as number} y={900} pose={dance(i)} frame={lf} look={l as Look} facing={i % 2 ? -1 : 1} face={{ eyes: 'happy', smile: 1, open: 0.4 }} hairSwing={Math.sin(lf / 7 + i)} />
            ))}
          </g>
        </Frame>
      );
    }],
  ], D);
};

// =====================================================================================  UPGRADE
const Mirror: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g><rect x={x - 110} y={y - 330} width={220} height={330} rx={100} fill="#aebfcc" stroke="#6b5636" strokeWidth={12} /></g>
);
export const Upgrade: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  return shot(f, [
    // A — the mirror
    [0, (lf, len) => {
      const p = idle(poseKeys(lf, [[0, P()], [20, P({ fs: 120, fe: 120, head: -6 })], [40, P({ fs: 110, fe: 130, head: -8 })], [len, P({ head: -8 })]]), lf);
      return (
        <Frame bg="#d6cdbd">
          <g transform={camT({ x: 960, y: 640, z: 1.7 })}>
            <Apartment f={lf} />
            <Mirror x={1080} y={840} />
            <defs><clipPath id="mir"><rect x={970} y={510} width={220} height={330} rx={100} /></clipPath></defs>
            <g clipPath="url(#mir)" opacity={0.7}><Stickman x={1150} y={860} facing={-1} pose={p} frame={lf} look={CHAR.sam} face={{ smile: 0.5 }} shadow={false} /></g>
            <Stickman x={880} y={860} pose={p} frame={lf} look={CHAR.sam} face={{ smile: 0.5 }} />
          </g>
        </Frame>
      );
    }],
    // B — suit, watch, car
    [L(1), (lf, len) => {
      const a = Math.round(len * 0.26), b = Math.round(len * 0.46);
      if (lf < a) {
        const spin = tw(lf, 4, 24, 0, Math.PI * 4);
        const facing = Math.cos(spin);
        const rich = lf > 14;
        return (
          <Frame bg="#2a2c33">
            <Spot id="sp1" x={960} y={620} rx={400} ry={500} color="#fff" o={0.3} />
            <rect y={860} width={1920} height={220} fill="#1d1f24" />
            <Stickman x={960} y={880} s={2} facing={Math.abs(facing) < 0.08 ? 0.08 : facing} pose={idle(lf > 24 ? POSE.proud : P({ bs: 60, fs: 60 }), lf)} frame={lf} look={rich ? CHAR.samCoat : CHAR.sam} face={{ smile: 0.8, eyes: lf > 24 ? 'half' : 'open' }} />
            {lf > 12 && lf < 22 && <circle cx={960} cy={600} r={(lf - 12) * 60} fill="#fff" opacity={1 - (lf - 12) / 10} />}
          </Frame>
        );
      }
      if (lf < b) {
        const k = lf - a;
        return (
          <Frame bg="#1b1d22">
            <g transform={`translate(960,560) rotate(-10) scale(${tw(k, 0, b - a, 1, 1.15)})`}>
              <line x1={-900} y1={0} x2={200} y2={0} stroke={C.ink} strokeWidth={90} strokeLinecap="round" />
              <line x1={-900} y1={0} x2={-80} y2={0} stroke="#2f333b" strokeWidth={130} />
              <rect x={-80} y={-66} width={20} height={132} fill="#f1f0ec" />
              <circle cx={240} cy={0} r={58} fill={C.ink} />
              <rect x={0} y={-62} width={70} height={124} rx={10} fill={C.goldDark} />
              <circle cx={35} cy={0} r={74} fill={C.gold} stroke={C.ink} strokeWidth={8} />
              <circle cx={35} cy={0} r={58} fill="#f4f1e8" />
              <line x1={35} y1={0} x2={35} y2={-44} stroke={C.ink} strokeWidth={4} transform={`rotate(${k * 12},35,0)`} />
              <line x1={35} y1={0} x2={60} y2={0} stroke={C.ink} strokeWidth={7} />
              <path d="M0,0 l6,18 18,6 -18,6 -6,18 -6,-18 -18,-6 18,-6z" fill="#fff" transform={`translate(80,-60) scale(${Math.abs(Math.sin(k / 5))})`} />
            </g>
          </Frame>
        );
      }
      const k = lf - b, n = len - b;
      const cx = tw(k, 0, 40, -400, 760, easeOut);
      const out = k > 46;
      const w = walker(k, 50, n, 900, 1250, 1.1);
      const turn = tw(k, 20, 34, 1, -1);
      return (
        <Frame bg="#9ea6b1">
          <g transform={camT({ x: 960, y: 640, z: 1.35 })}>
            <rect x={-600} y={-500} width={3200} height={1360} fill="#b7bdc6" />
            <Skyline y={700} seed={44} n={18} x0={-500} w={3000} color="#8d95a2" lit={0} hMin={200} hMax={600} />
            <rect x={-600} y={760} width={3200} height={600} fill="#6e7076" />
            <rect x={-600} y={880} width={3200} height={20} fill="#a7a49c" />
            <Car x={cx} y={900} kind="lux" spin={cx / 2} />
            {out && <Stickman x={w.x} y={900} s={1.1} pose={k < 50 ? POSE.stand : w.pose} frame={k} look={CHAR.samCoat} face={{ smile: 0.8, eyes: 'half' }} />}
            <Stickman x={1450} y={880} s={1.05} facing={turn} pose={idle(P({ head: turn < 0 ? -6 : 0 }), k, 1)} frame={k} look={CHAR.extra} face={k > 30 ? { eyes: 'wide', open: 0.5 } : {}} />
            <Stickman x={1600} y={880} s={1.05} facing={turn} pose={idle(P(), k, 2)} frame={k} look={{ ...CHAR.extra, hair: 'ponytail', dress: '#6d6d6d' }} face={k > 32 ? { eyes: 'wide', open: 0.4 } : {}} />
          </g>
        </Frame>
      );
    }],
    // C — up to the 42nd floor
    [L(2), (lf, len) => {
      const camY = tw(lf, 0, len - 10, 700, -2300, ease);
      const floor = Math.max(1, Math.min(42, Math.round(tw(lf, 0, len - 10, 1, 42, ease))));
      return (
        <Frame bg="#1f2331">
          <g transform={camT({ x: 960, y: camY, z: 1 })}>
            <rect x={-1000} y={-3600} width={4000} height={5000} fill="#26304a" />
            <Stars f={lf} n={60} />
            <rect x={640} y={-2700} width={640} height={3700} fill="#30323a" stroke={C.ink} strokeWidth={6} />
            {Array.from({ length: 42 }).map((_, i) => Array.from({ length: 5 }).map((__, j) => (
              <rect key={`${i}-${j}`} x={680 + j * 120} y={860 - i * 84 - 60} width={80} height={50} fill={i === 41 ? C.warm : rand(i * 5 + j, 3) > 0.6 ? '#f2c96b' : '#41455a'} opacity={i === 41 ? 1 : 0.7} />
            )))}
            <rect x={-1000} y={860} width={4000} height={600} fill="#15161b" />
            <g transform="translate(920,-2584)"><Stickman x={0} y={0} s={0.5} pose={P()} frame={lf} look={CHAR.samRich} shadow={false} /></g>
          </g>
          <g transform="translate(1660,140)">
            <rect x={-150} y={-60} width={300} height={110} rx={10} fill="#111" stroke={C.gold} strokeWidth={4} />
            <text y={20} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={52} fill={C.gold}>{`FLOOR ${floor}`}</text>
          </g>
        </Frame>
      );
    }],
    // D — incredible... for about a week
    [L(3), (lf, len) => {
      const day = Math.min(6, Math.floor(tw(lf, 4, len, 0, 7, (t) => t)));
      const glow = 1 - day / 6;
      const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      return (
        <Frame bg="#20232b">
          <g transform={camT({ x: 960, y: 620, z: 1.3 })}>
            <Penthouse f={lf} couch={false} />
            {[[620, 'watch'], [960, 'car'], [1300, 'suit']].map(([x, k], i) => (
              <g key={i} transform={`translate(${x},760)`}>
                <rect x={-80} y={0} width={160} height={100} fill="#2a2d36" stroke={C.ink} strokeWidth={4} />
                <circle cx={0} cy={-70} r={90} fill={C.gold} opacity={0.3 * glow} />
                <g opacity={0.35 + 0.65 * glow}>
                  {k === 'watch' && <g><circle cx={0} cy={-60} r={40} fill={glow > 0.3 ? C.gold : '#777'} stroke={C.ink} strokeWidth={5} /><circle cx={0} cy={-60} r={30} fill="#f4f1e8" /></g>}
                  {k === 'car' && <Car x={0} y={0} kind="lux" s={0.4} color={glow > 0.3 ? '#1c1d22' : '#555'} />}
                  {k === 'suit' && <g><path d="M-40,-110 L40,-110 L50,0 L-50,0Z" fill={glow > 0.3 ? '#2f333b' : '#666'} stroke={C.ink} strokeWidth={4} /><polygon points="-12,-110 12,-110 0,-60" fill="#f1f0ec" /><polygon points="-4,-104 4,-104 6,-60 0,-50 -6,-60" fill={glow > 0.3 ? C.red : '#888'} /></g>}
                </g>
              </g>
            ))}
            <Stickman x={1600} y={860} facing={-1} s={1.1} pose={idle(P({ head: 4 + day * 2 }), lf)} frame={lf} look={CHAR.samRich} face={{ smile: 0.9 - day * 0.3, eyes: day > 3 ? 'half' : 'open' }} />
          </g>
          <g transform="translate(960,90)">
            {days.map((d, i) => <g key={d} transform={`translate(${(i - 3) * 130},0)`}><rect x={-56} y={-34} width={112} height={60} rx={8} fill={i === day ? C.gold : '#2b2f3b'} /><text y={8} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={24} fill={i === day ? C.ink : '#8b8f97'}>{d}</text></g>)}
          </g>
        </Frame>
      );
    }],
    // E — the hedonic treadmill
    [L(4), (lf, len) => {
      const speed = tw(lf, 0, len, 10, 24);
      const ph = lf * speed * 0.022;
      const z = tw(lf, 0, len, 2.1, 1.3, ease);
      const items = ['car', 'house', 'jet'] as const;
      const cur = Math.floor(lf / 70) % 3;
      const k = lf % 70;
      const ix = 1220 + tw(k, 30, 70, 0, 320, easeIn);
      return (
        <Frame bg="#1c1e24">
          <g transform={camT({ x: 1020, y: 620, z })}>
            <Spot id="tm" x={1000} y={640} rx={600} ry={420} color={C.gold} o={0.15} />
            <rect x={-1000} y={880} width={4000} height={600} fill="#121317" />
            <Treadmill x={960} y={860} f={lf} speed={speed} />
            <Stickman x={940} y={856} s={1.1} pose={{ ...run(ph, 0.8), fs: 70 + Math.sin(lf / 4) * 10, fe: 10 }} frame={lf} look={CHAR.samRich} face={{ eyes: 'wide', smile: 0.2, sweat: lf > len / 2 }} shadow={false} />
            <g transform={`translate(${ix},${640 + Math.sin(lf / 8) * 10})`}>
              <circle r={90} fill={C.gold} opacity={0.18} />
              {items[cur] === 'car' && <Car x={0} y={50} kind="lux" s={0.42} />}
              {items[cur] === 'house' && <g><path d="M-70,40 L-70,-20 L0,-80 L70,-20 L70,40Z" fill={C.gold} stroke={C.ink} strokeWidth={5} /><rect x={-14} y={0} width={28} height={40} fill={C.ink} /></g>}
              {items[cur] === 'jet' && <g><path d="M-90,0 Q-40,-20 60,-14 L90,-4 L60,8 Q-40,14 -90,0Z" fill="#e9e7e1" stroke={C.ink} strokeWidth={5} /><path d="M-10,-6 L-40,-56 L-10,-56 L30,-8Z M-10,6 L-40,50 L-10,50 L30,8Z" fill="#c9c5bb" stroke={C.ink} strokeWidth={4} /></g>}
            </g>
            <text x={1560} y={360} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={60} fill={C.gold} opacity={0.25}>MORE</text>
          </g>
          <Label x={960} y={1010} text="THE HEDONIC TREADMILL" color={C.gold} size={34} spacing={6} o={fadeIn(lf, 20)} />
        </Frame>
      );
    }],
    // F — lottery winners study
    [L(5), (lf, len) => {
      const draw = tw(lf, 10, len - 20, 0, 1, (t) => t);
      const X0 = 380, X1 = 1560, Y0 = 820, H = 520;
      const winner = (t: number) => Y0 - H * (0.45 + 0.5 * Math.exp(-Math.pow((t - 0.12) / 0.07, 2)) * (t > 0.12 ? 1 : 1) + (t > 0.12 ? 0.04 * Math.exp(-(t - 0.12) * 6) : 0));
      const base = (t: number) => Y0 - H * (0.42 + 0.02 * Math.sin(t * 9));
      const pts = (fn: (t: number) => number) => Array.from({ length: 80 }).map((_, i) => i / 79).filter((t) => t <= draw).map((t) => `${X0 + t * (X1 - X0)},${fn(t)}`).join(' ');
      return (
        <Frame bg="#e9e7e1">
          <line x1={X0} y1={Y0} x2={X1 + 20} y2={Y0} stroke={C.ink} strokeWidth={6} />
          <line x1={X0} y1={Y0} x2={X0} y2={Y0 - H - 40} stroke={C.ink} strokeWidth={6} />
          <Label x={X0 - 30} y={Y0 - H - 60} text="HAPPINESS" size={26} anchor="start" spacing={3} />
          <Label x={X1} y={Y0 + 50} text="TIME" size={26} anchor="end" spacing={3} />
          <polyline points={pts(base)} fill="none" stroke="#8b8f97" strokeWidth={8} strokeLinecap="round" />
          <polyline points={pts(winner)} fill="none" stroke={C.gold} strokeWidth={10} strokeLinecap="round" />
          <Label x={X1 + 10} y={base(1) + 60} text="NON-WINNERS" color="#6b6f77" size={26} anchor="end" o={draw > 0.9 ? 1 : 0} />
          <Label x={X1 + 10} y={winner(1) - 30} text="LOTTERY WINNERS" color={C.goldDark} size={26} anchor="end" o={draw > 0.9 ? 1 : 0} />
          <g transform={`translate(${X0 + 0.12 * (X1 - X0)},${winner(0.12) - 40}) scale(${pop(lf, 10 + Math.round(0.12 * (len - 30)))})`}>
            <rect x={-60} y={-40} width={120} height={60} rx={6} fill={C.gold} stroke={C.ink} strokeWidth={4} />
            <text y={0} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22}>WIN!</text>
          </g>
          <Stickman x={200} y={880} s={1.2} pose={idle(P({ fs: 90, fe: 30 }), lf)} frame={lf} look={CHAR.extra} face={{ smile: 0.5, look: [3, -2] }} />
          <Label x={1880} y={1050} text="Brickman, Coates & Janoff-Bulman (1978)" size={20} weight={500} anchor="end" color="#6b6f77" />
        </Frame>
      );
    }],
    // G — and the treadmill only gets faster
    [L(6), (lf, len) => {
      const speed = tw(lf, 0, len, 24, 50);
      const ph = lf * speed * 0.022;
      const sh = shakeAt(lf, tw(lf, 0, len, 1, 7), 5);
      return (
        <Frame bg="#16171b">
          <g transform={camT({ x: 950, y: tw(lf, 0, len, 640, 560), z: tw(lf, 0, len, 1.6, 2.6) }, 1, sh)}>
            <rect x={-1000} y={880} width={4000} height={600} fill="#0f1013" />
            {Array.from({ length: 14 }).map((_, i) => <line key={i} x1={((-lf * speed * 1.5 + i * 220) % 2200) + 1400} y1={420 + i * 30} x2={((-lf * speed * 1.5 + i * 220) % 2200) + 1600} y2={420 + i * 30} stroke="#fff" strokeWidth={3} opacity={0.18} />)}
            <Treadmill x={960} y={860} f={lf} speed={speed} />
            <Stickman x={940} y={856} s={1.1} pose={run(ph, 1)} frame={lf} look={CHAR.samRich} face={{ eyes: 'wide', smile: -0.4, brow: -0.8, sweat: true, open: 0.4 }} shadow={false} />
          </g>
        </Frame>
      );
    }],
  ], D);
};

// =====================================================================================  PSYCHOLOGY
export const Psychology: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  const Lab: React.FC<{ children?: React.ReactNode; tag?: string; cite?: string; lf: number }> = ({ children, tag, cite, lf }) => (
    <Frame bg="#e4e6e8">
      <rect width={1920} height={1080} fill="#e4e6e8" />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={i * 170} y={0} width={2} height={860} fill="#000" opacity={0.05} />)}
      <rect y={860} width={1920} height={220} fill="#b9bcc1" />
      {children}
      {tag && <g opacity={fadeIn(lf, 4)}><rect x={60} y={50} width={340} height={64} fill={C.ink} /><text x={230} y={95} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill="#f4f1e8" letterSpacing={4}>{tag}</text></g>}
      {cite && <Label x={1880} y={1050} text={cite} size={20} weight={500} anchor="end" color="#555" />}
    </Frame>
  );
  return shot(f, [
    // A — inside Sam's head
    [0, (lf, len) => {
      const zin = tw(lf, 0, 50, 1.4, 9, easeIn);
      if (lf < 50) return (
        <Frame bg="#20232b"><g transform={camT({ x: 975, y: 640, z: zin })}><Penthouse f={lf} couch={false} /><Stickman x={960} y={860} s={1.2} pose={idle(P({ head: -4 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: 0.1 }} /></g></Frame>
      );
      const k = lf - 50;
      const grow = tw(k, 10, len - 50, 40, 330, ease);
      return (
        <Frame bg="#121318">
          <circle cx={960} cy={540} r={tw(k, 0, 14, 200, 520, easeOut)} fill="#1f2230" stroke="#f4f1e8" strokeWidth={10} />
          {[[-260, -160, 70, 1], [250, -180, 56, -1], [-200, 200, 60, -1], [280, 160, 80, 1]].map(([x, y, r, d], i) => (
            <g key={i} transform={`translate(${960 + x},${540 + y}) rotate(${k * 2 * d})`} opacity={0.5}>
              <circle r={r} fill="none" stroke="#6b7080" strokeWidth={14} strokeDasharray="14 12" /><circle r={r * 0.5} fill="none" stroke="#6b7080" strokeWidth={8} />
            </g>
          ))}
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2, r = Math.max(grow + 60, 150);
            return <g key={i} transform={`translate(${960 + Math.cos(a) * r},${540 + Math.sin(a) * r * 0.8}) scale(0.45)`} opacity={tw(grow, 250, 330, 1, 0.2)}><Stickman x={0} y={60} pose={P()} frame={k} look={CHAR.extra} shadow={false} face={{ smile: 0.2 }} /></g>;
          })}
          <g transform="translate(960,540)"><circle r={grow * 1.2} fill={C.gold} opacity={0.12} /><Coin r={grow} spin={k / 60} /></g>
        </Frame>
      );
    }],
    // B — money priming experiment
    [L(1), (lf, len) => {
      const flick = Math.floor(lf / 18) % 3;
      return (
        <Lab lf={lf} tag="EXPERIMENT 1">
          <g transform={camT({ x: 960, y: 620, z: 1.35 })}>
            <rect x={1050} y={360} width={420} height={280} rx={14} fill="#1f2430" stroke={C.ink} strokeWidth={8} />
            <line x1={1260} y1={640} x2={1260} y2={760} stroke={C.ink} strokeWidth={10} />
            <Table x={1260} y={860} w={380} />
            <g transform="translate(1260,500)">
              {flick === 0 && <g><Bill x={-80} y={-30} s={1.4} rot={-8} /><Bill x={70} y={20} s={1.4} rot={10} /></g>}
              {flick === 1 && <text textAnchor="middle" y={18} fontFamily={FONT} fontWeight={800} fontSize={50} fill="#9bb38a">SALARY</text>}
              {flick === 2 && <g><Coin x={-60} r={50} spin={lf / 5} /><Coin x={60} r={50} spin={lf / 5 + 1} /></g>}
            </g>
            <Stickman x={1000} y={860} pose={idle(SIT({ fs: 50, fe: 40, head: -6 }), lf)} frame={lf} look={CHAR.extra} face={{ eyes: 'open', look: [4, -3], smile: 0 }} shadow={false} />
            <Chair x={1000} y={860} />
            <Stickman x={640} y={860} pose={idle(P({ fs: 60, fe: 70, bs: 40, be: 90 }), lf)} frame={lf} look={DOC} face={{ smile: 0.1 }} frontItem={<rect x={-16} y={-30} width={36} height={50} fill="#f4f1e8" stroke={C.ink} strokeWidth={3} />} />
          </g>
        </Lab>
      );
    }],
    // C — less helpful, prefer alone, chairs farther
    [L(2), (lf, len) => {
      const a = Math.round(len * 0.36), b = Math.round(len * 0.62);
      if (lf < a) {
        return (
          <Lab lf={lf} tag="LESS HELPFUL" cite="Vohs, Mead & Goode (2006), Science">
            <g transform={camT({ x: 960, y: 640, z: 1.4 })}>
              <Stickman x={1100} y={860} facing={-1} pose={lf < 20 ? P({ fs: 40, fe: 60 }) : P({ lean: 30, head: 20, fs: 70, fe: 20, bs: 60, be: 10, bk: 20, fk: 30 })} frame={lf} look={CHAR.extra} face={{ eyes: 'wide', open: 0.4 }} />
              {Array.from({ length: 6 }).map((_, i) => { const t = tw(lf, 12, 40 + i * 4, 0, 1, easeOut); return <rect key={i} x={1000 + i * 40 - t * 80 * (i % 2 ? -1 : 1)} y={700 + t * 150} width={50} height={36} fill="#f4f1e8" stroke={C.ink} strokeWidth={3} transform={`rotate(${t * (i * 30 - 70)},${1020 + i * 40},${720 + t * 150})`} />; })}
              {(() => { const w = walker(lf, 0, a, 500, 1500, 1); return <Stickman x={w.x} y={880} pose={lf > 24 && lf < 50 ? { ...w.pose, head: -14 } : w.pose} frame={lf} look={CHAR.extra} face={{ eyes: 'half', smile: 0, look: [-2, 0] }} />; })()}
            </g>
          </Lab>
        );
      }
      if (lf < b) {
        const k = lf - a;
        const w = walker(k, 10, b - a - 10, 900, 1500, 1);
        return (
          <Lab lf={k} tag="WORKS ALONE">
            <g transform={camT({ x: 1060, y: 640, z: 1.35 })}>
              <Table x={720} y={860} w={420} />
              {[560, 880].map((x, i) => <Stickman key={i} x={x} y={860} facing={i ? -1 : 1} pose={idle(talkGesture(SIT(), k, i), k, i)} frame={k} look={CHAR.extra} face={{ talk: (k + i * 30) % 60 < 30, smile: 0.5 }} shadow={false} />)}
              {[560, 880].map((x, i) => <Chair key={i} x={x} y={860} facing={i ? -1 : 1} />)}
              <Table x={1560} y={860} w={220} />
              <Stickman x={w.x} y={860} pose={k < 10 ? SIT() : w.pose} frame={k} look={CHAR.extra} face={{ eyes: 'half', smile: 0 }} />
            </g>
          </Lab>
        );
      }
      const k = lf - b, n = len - b;
      const pull = tw(k, 10, n - 30, 0, 1, (t) => t);
      const cx = 1000 + pull * 560;
      const ph = pull * 560 / 140 * Math.PI * 2;
      return (
        <Lab lf={k} tag="SITS FARTHER AWAY">
          <g transform={camT({ x: 1100, y: 640, z: 1.3 })}>
            <Stickman x={760} y={860} pose={idle(SIT(), k)} frame={k} look={CHAR.extra} face={{ smile: 0.3, look: [3, 0] }} shadow={false} />
            <Chair x={760} y={860} />
            <Chair x={cx} y={860} facing={-1} />
            <Stickman x={cx + 60} y={860} facing={-1} pose={pull < 1 ? { ...walk(-ph, 0.6), lean: -10, fs: 50, fe: 20, bs: 40, be: 20 } : SIT()} frame={k} look={CHAR.extra} face={{ eyes: 'half', smile: -0.1 }} />
            <path d={`M800,780 L${cx - 40},780`} stroke={C.red} strokeWidth={4} strokeDasharray="12 10" opacity={pull} />
          </g>
        </Lab>
      );
    }],
    // D — the crosswalk
    [L(3), (lf, len) => {
      const s1 = Math.round(len * 0.45);
      const cheapX = tw(lf, 0, s1 - 20, -400, 620, easeOut);
      const pedWalk = lf > s1 - 30 && lf < s1 + 20;
      const luxX = tw(lf, s1 + 10, s1 + 50, -500, 2600, (t) => t);
      const jump = lf > s1 + 22 && lf < s1 + 60;
      const px = pedWalk ? tw(lf, s1 - 30, s1 + 20, 960, 1010) : 1010;
      return (
        <Frame bg="#c2c6cc">
          <g transform={camT({ x: 960, y: 640, z: 1.15 })}>
            <rect x={-600} y={-500} width={3200} height={1060} fill="#cfd3d9" />
            <Skyline y={560} seed={8} n={20} x0={-500} w={3000} color="#a5acb7" lit={0} hMin={100} hMax={360} />
            <rect x={-600} y={560} width={3200} height={240} fill="#9aa0a8" />
            <rect x={-600} y={800} width={3200} height={200} fill="#4a4c52" />
            {Array.from({ length: 6 }).map((_, i) => <polygon key={i} points={`${870 + i * 40},800 ${900 + i * 40},800 ${910 + i * 46},1000 ${880 + i * 46},1000`} fill="#f4f1e8" />)}
            <rect x={-600} y={1000} width={3200} height={200} fill="#9aa0a8" />
            <Stickman x={px} y={jump ? 1010 : 900} pose={jump ? P({ lean: -20, bs: 140, fs: 150, be: 20, fe: 20, fh: 30, fk: 60, y: -20 }) : pedWalk ? walk(lf / 4) : idle(P(), lf)} frame={lf} look={CHAR.extra} face={jump ? { eyes: 'wide', open: 0.8 } : { smile: 0.2 }} />
            {lf < s1 + 10 && <Car x={cheapX} y={940} kind="old" spin={cheapX / 2} />}
            <Car x={luxX} y={960} kind="lux" spin={luxX / 2} />
            {lf > s1 + 10 && lf < s1 + 50 && Array.from({ length: 5 }).map((_, i) => <line key={i} x1={luxX - 300 - i * 20} y1={860 + i * 18} x2={luxX - 500 - i * 40} y2={860 + i * 18} stroke="#fff" strokeWidth={4} opacity={0.7} />)}
          </g>
          <g opacity={fadeIn(lf, 4)}><rect x={60} y={50} width={340} height={64} fill={C.ink} /><text x={230} y={95} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill="#f4f1e8" letterSpacing={4}>EXPERIMENT 2</text></g>
          <Label x={1880} y={1050} text="Piff et al. (2012), PNAS" size={20} weight={500} anchor="end" color="#333" />
        </Frame>
      );
    }],
    // E — not automatically cruel
    [L(4), (lf, len) => (
      <Frame bg="#e9e7e1">
        <Spot id="ne" x={960} y={600} rx={500} ry={420} color="#fff" o={0.6} />
        <rect y={860} width={1920} height={220} fill="#d3cfc6" />
        <g transform={`translate(960,${360 + Math.sin(lf / 10) * 10})`}><Coin r={60} spin={lf / 12} /></g>
        <Stickman x={960} y={880} s={1.8} pose={idle(P({ head: -10 }), lf)} frame={lf} look={CHAR.samRich} face={{ smile: 0.1, look: [-1, -3] }} />
      </Frame>
    )],
    // F — they don't need anyone else
    [L(5), (lf, len) => {
      const h = tw(lf, 10, len - 10, 0, 9, ease);
      const n = Math.floor(h);
      const camY = 760 - h * 30;
      return (
        <Frame bg="#17181d">
          <g transform={camT({ x: 960, y: camY, z: tw(lf, 0, len, 1.3, 0.85) })}>
            <rect x={-1500} y={860} width={5000} height={900} fill="#0e0f12" />
            {Array.from({ length: 14 }).map((_, i) => <Stickman key={i} x={300 + i * 100 + (i > 6 ? 200 : 0)} y={880} s={0.8} facing={i > 6 ? -1 : 1} pose={idle(P({ head: -20, fs: i % 3 === 0 ? 150 : 10, fe: 20 }), lf, i)} frame={lf} look={CHAR.extra} face={{ smile: -0.2, look: [0, -3] }} opacity={0.6} />)}
            {Array.from({ length: n + 1 }).map((_, i) => <GoldBar key={i} x={1000} y={860 - i * 36} s={1.3} />)}
            <Spot id="ped" x={1000} y={860 - h * 36 - 120} rx={220} ry={260} color="#fff7dd" o={0.25} />
            <Stickman x={1000} y={860 - (n + 1) * 36 + 6} s={1.1} pose={idle(POSE.crossed, lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: 0.1 }} shadow={false} />
          </g>
        </Frame>
      );
    }],
  ], D);
};
