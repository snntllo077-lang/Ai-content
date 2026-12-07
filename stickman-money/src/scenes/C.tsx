import React from 'react';
import { SceneT, shot, tw, keys, noise, ease, easeOut, easeIn, clamp01, rand } from '../lib/anim';
import { CHAR, Stickman, P, blendPose, Look } from '../rig/Stickman';
import { POSE, walker, idle, poseKeys, talkGesture, walk } from '../rig/motion';
import { Frame, camT, C, Phone, Coin, GoldBar, Spot, Skyline, Table, Chair, Bubble, Gift, Necklace, Note, Check, Calendar, PriceTag, Door, Rain, StreetLamp, Win, FONT, shakeAt } from '../world/World';
import { useScene, pop, fadeIn, Label, Penthouse, Apartment, Rooftop, MomKitchen } from './common';

const SIT = (extra = {}) => P({ ...POSE.sit, sit: 58, ...extra });
const Glass: React.FC = () => <g><path d="M-8,-30 L8,-30 L4,-8 L-4,-8Z" fill="#f2e3a8" stroke={C.ink} strokeWidth={2} /><line x1={0} y1={-8} x2={0} y2={4} stroke={C.ink} strokeWidth={2} /></g>;

const PhoneUI: React.FC<{ children: React.ReactNode; x?: number; y?: number; s?: number }> = ({ children, x = 960, y = 540, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-210} y={-420} width={420} height={840} rx={56} fill={C.ink} />
    <rect x={-188} y={-392} width={376} height={784} rx={38} fill="#eef0f4" />
    {children}
  </g>
);

// =====================================================================================  PRIORITIES
export const Priorities: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  return shot(f, [
    // A — calendar fills; the party
    [0, (lf, len) => {
      const a = Math.round(len * 0.3);
      if (lf < a) return (
        <Frame bg="#1d2029">
          <g transform={`translate(960,540) scale(${tw(lf, 0, a, 1.6, 1.9)})`}><Calendar fill={tw(lf, 0, a - 6, 0, 0.95)} seed={3} /></g>
        </Frame>
      );
      const k = lf - a;
      const laugh = (i: number) => P({ lean: -14 - Math.abs(Math.sin(k / 4 + i)) * 10, head: -16, fs: 60, fe: 70, bs: 30 + Math.abs(Math.sin(k / 4 + i)) * 30, be: 60 });
      return (
        <Frame bg="#251f2e">
          <g transform={camT({ x: 960, y: 660, z: tw(k, 0, len - a, 1.45, 1.6) })}>
            <rect x={-1000} y={-600} width={4000} height={1460} fill="#2a2433" />
            {[0, 1, 2].map((i) => <polygon key={i} points={`${600 + i * 400},-200 ${560 + i * 400 + Math.sin(k / 20 + i) * 400},900 ${700 + i * 400 + Math.sin(k / 20 + i) * 400},900`} fill={[C.gold, '#9a7fd0', '#f4f1e8'][i]} opacity={0.08} />)}
            <rect x={-1000} y={860} width={4000} height={600} fill="#1a1620" />
            {[620, 760, 1160, 1300].map((x, i) => <Stickman key={i} x={x} y={880} facing={x < 960 ? 1 : -1} s={0.98} pose={laugh(i)} frame={k} look={i % 2 ? CHAR.suit : { ...CHAR.extra, hair: 'ponytail', dress: '#5a3f5f' }} face={{ eyes: 'happy', smile: 1, open: 0.5 + Math.abs(Math.sin(k / 4 + i)) * 0.5 }} frontItem={<Glass />} />)}
            <Stickman x={960} y={880} s={1.08} pose={idle(talkGesture(P({ bs: 30, be: 60 }), k), k)} frame={k} look={CHAR.samRich} face={{ talk: true, smile: 0.7 }} frontItem={<Glass />} />
            {[0, 1, 2].map((i) => { const t = ((k + i * 25) % 75) / 75; return <text key={i} x={[640, 1180, 1320][i]} y={600 - t * 120} fontFamily={FONT} fontWeight={800} fontSize={36} fill="#f4f1e8" opacity={(1 - t) * 0.7} textAnchor="middle">HA HA</text>; })}
          </g>
        </Frame>
      );
    }],
    // B — Mom calls; voicemail; Mom alone
    [L(1), (lf, len) => {
      const a = Math.round(len * 0.42);
      if (lf < a) {
        const tx = tw(lf, 14, 30, 120, -100), ty = tw(lf, 14, 30, 700, 290);
        const declined = lf > 34;
        return (
          <Frame bg="#251f2e">
            <PhoneUI s={1.1} y={560}>
              {!declined ? <>
                <circle cy={-200} r={70} fill="#c9b9a3" /><Stickman x={0} y={-160} s={0.45} pose={P()} frame={lf} look={CHAR.mom} shadow={false} face={{ smile: 0.8 }} />
                <text y={-80} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={44} fill={C.ink}>Mom</text>
                <text y={-34} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={24} fill="#666">incoming call...</text>
                <circle cx={-100} cy={260} r={50} fill="#d6453a" /><circle cx={100} cy={260} r={50} fill="#3fae5a" opacity={0.5 + 0.5 * Math.abs(Math.sin(lf / 4))} />
                <rect x={-120} y={248} width={40} height={24} rx={6} fill="#fff" transform="rotate(135,-100,260)" />
              </> : <>
                <text y={-40} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill={C.ink}>Call declined</text>
                <text y={10} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={24} fill="#666">Mom · Sunday</text>
              </>}
            </PhoneUI>
            {!declined && <g transform={`translate(${960 + tx},${560 + ty})`}><circle r={34} fill="#f4f2ec" stroke={C.ink} strokeWidth={8} opacity={0.95} /></g>}
          </Frame>
        );
      }
      const k = lf - a;
      const put = tw(k, 30, 70, 0, 1);
      return (
        <Frame bg="#6d6253">
          <g transform={camT({ x: 960, y: 680, z: tw(k, 0, len - a, 1.7, 1.95) })}>
            <MomKitchen f={lf} lonely />
            <Table x={1050} y={860} w={280} />
            <Chair x={880} y={860} />
            <Stickman x={880} y={860} pose={idle(blendPose(SIT({ fs: 26, fe: 86, head: 16 }), SIT({ fs: 50, fe: 50, head: 24, lean: 8 }), put), k)} frame={k} look={CHAR.mom} face={{ eyes: 'half', smile: -0.3, brow: -0.6 }} frontItem={put < 0.95 ? <Phone glow={put < 0.5} /> : undefined} shadow={false} />
            {put >= 0.95 && <g transform="translate(1000,764) rotate(90)"><Phone /></g>}
          </g>
        </Frame>
      );
    }],
    // C — Leo's text: "Busy."
    [L(2), (lf, len) => {
      const reply = Math.round(len * 0.78);
      const sad = lf > reply + 10;
      return (
        <Frame bg="#28304a">
          <defs><clipPath id="lroof"><rect width={1000} height={1080} /></clipPath></defs>
          <g clipPath="url(#lroof)">
            <g transform={camT({ x: 1000 + 460 / 1.7, y: 760, z: 1.7 })}>
              <Rooftop f={lf} />
              <g transform="translate(1180,900)"><rect x={-60} y={-50} width={120} height={50} fill="#7b6a57" /></g>
              <g transform="translate(1180,850)"><g transform="scale(0.8)"><rect x={-80} y={-10} width={160} height={14} fill="#c79a5e" stroke={C.ink} strokeWidth={4} /></g></g>
              <Stickman x={1080} y={900} pose={idle(sad ? SIT({ fs: 30, fe: 60, head: 24, lean: 10 }) : SIT({ fs: 26, fe: 86, head: 16 }), lf)} frame={lf} look={CHAR.leo} face={sad ? { eyes: 'half', smile: -0.5, brow: -0.7 } : { smile: 0.9, look: [3, 3] }} frontItem={<Phone glow />} shadow={false} />
            </g>
          </g>
          <rect x={998} width={6} height={1080} fill="#f4f1e8" />
          <PhoneUI x={1460} y={560} s={0.95}>
            <rect x={-188} y={-392} width={376} height={80} fill="#dfe2e8" />
            <text y={-340} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.ink}>Leo</text>
            <g transform={`translate(-30,-200) scale(${pop(lf, 8)})`}><rect x={-140} y={-56} width={300} height={112} rx={26} fill="#fff" stroke="#ccc" strokeWidth={2} /><text x={-120} y={-8} fontFamily={FONT} fontWeight={600} fontSize={26} fill={C.ink}>Roof on Friday?</text><text x={-120} y={30} fontFamily={FONT} fontWeight={600} fontSize={26} fill={C.ink}>Pizza's on me</text></g>
            <g transform={`translate(80,-40) scale(${pop(lf, reply)})`}><rect x={-80} y={-36} width={160} height={72} rx={24} fill="#2e7cf6" /><text y={12} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={32} fill="#fff">Busy.</text></g>
            {lf > reply + 20 && <text x={140} y={20} textAnchor="end" fontFamily={FONT} fontWeight={500} fontSize={18} fill="#888">Read</text>}
          </PhoneUI>
        </Frame>
      );
    }],
    // D — everything gets a price tag
    [L(3), (lf, len) => {
      const t1 = Math.round(len * 0.3), t2 = Math.round(len * 0.55), t3 = Math.round(len * 0.8);
      const w = walker(lf, t2 - 40, len, 1900, 300, 1);
      return (
        <Frame bg="#cfcfcd">
          <g transform={camT({ x: 1000, y: 620, z: 1.4 })}>
            <rect x={-600} y={-500} width={3200} height={1360} fill="#c9cacb" />
            <rect x={-600} y={860} width={3200} height={500} fill="#8f9093" />
            <g transform="translate(560,480)">
              <circle r={70} fill="#f4f1e8" stroke={C.ink} strokeWidth={8} />
              <line x1={0} y1={0} x2={0} y2={-50} stroke={C.ink} strokeWidth={5} transform={`rotate(${lf * 6})`} />
              <g transform={`translate(0,-110) scale(${pop(lf, t1)})`}><PriceTag text="TIME = $" swing={Math.sin(lf / 10) * 6} /></g>
            </g>
            <Table x={1000} y={860} w={360} color="#4a4038" />
            <g transform="translate(1100,752)"><rect x={-40} y={-80} width={80} height={80} fill="#7b6a57" stroke={C.ink} strokeWidth={4} /><rect x={-30} y={-70} width={60} height={60} fill="#3a4050" /><circle cx={-8} cy={-48} r={8} fill="#f4f1e8" /><circle cx={12} cy={-48} r={8} fill="#f4f1e8" /></g>
            <g transform={`translate(1100,600) scale(${pop(lf, t3)})`}><PriceTag text="ROI?" swing={Math.sin(lf / 9) * 6} /></g>
            <Stickman x={820} y={860} pose={idle(SIT({ fs: 60, fe: 50 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: 0 }} shadow={false} />
            <Chair x={820} y={860} />
            {lf > t2 - 40 && <Stickman x={w.x} y={900} pose={w.pose} frame={lf} look={CHAR.extra} face={{ smile: 0.5 }} tag={lf > t2 ? <g transform={`scale(${pop(lf, t2)})`}><PriceTag text="CONTACT" /></g> : undefined} />}
          </g>
        </Frame>
      );
    }],
    // E — the scale tips
    [L(4), (lf, len) => {
      const bars = Math.min(14, Math.floor(tw(lf, 6, len - 10, 0, 15, (t) => t)));
      const th = keys(lf, [[0, -6], [len - 30, 14], [len - 8, 26]], ease);
      return <Balance lf={lf} theta={th} bars={bars} cam={{ x: 960, y: 560, z: 1 }} />;
    }],
    // F — mountain of gold vs the people who loved him
    [L(5), (lf, len) => {
      const cam = { x: tw(lf, 0, len * 0.5, 1360, 560, ease), y: tw(lf, 0, len * 0.5, 760, 360, ease), z: tw(lf, 0, len, 1.9, 1.6) };
      return <Balance lf={lf} theta={26} bars={30} cam={cam} fade={tw(lf, len * 0.5, len, 0, 0.75)} />;
    }],
  ], D);
};

const Balance: React.FC<{ lf: number; theta: number; bars: number; cam: { x: number; y: number; z: number }; fade?: number }> = ({ lf, theta, bars, cam, fade = 0 }) => {
  const r = (theta * Math.PI) / 180, B = 480;
  const L = [960 - B * Math.cos(r), 300 - B * Math.sin(r)], R = [960 + B * Math.cos(r), 300 + B * Math.sin(r)];
  const pan = (p: number[], children: React.ReactNode) => (
    <g>
      <line x1={p[0]} y1={p[1]} x2={p[0] - 150} y2={p[1] + 220} stroke="#777" strokeWidth={4} /><line x1={p[0]} y1={p[1]} x2={p[0] + 150} y2={p[1] + 220} stroke="#777" strokeWidth={4} />
      {children}
      <path d={`M${p[0] - 170},${p[1] + 220} Q${p[0]},${p[1] + 300} ${p[0] + 170},${p[1] + 220}Z`} fill="#4a4d57" stroke={C.ink} strokeWidth={6} />
    </g>
  );
  return (
    <Frame bg="#1b1d23">
      <g transform={camT(cam)}>
        <Spot id="bal" x={960} y={500} rx={900} ry={600} color="#fff" o={0.08} />
        <rect x={-1000} y={1000} width={4000} height={800} fill="#121317" />
        <polygon points="900,1000 1020,1000 980,300 940,300" fill="#3a3d46" stroke={C.ink} strokeWidth={6} />
        <line x1={L[0]} y1={L[1]} x2={R[0]} y2={R[1]} stroke="#3a3d46" strokeWidth={22} strokeLinecap="round" />
        <circle cx={960} cy={300} r={20} fill={C.gold} stroke={C.ink} strokeWidth={5} />
        {pan(L, <>
          {[[-80, CHAR.leo], [0, CHAR.mia], [80, CHAR.mom]].map(([dx, l], i) => <Stickman key={i} x={L[0] + (dx as number)} y={L[1] + 236} s={0.55} pose={idle(P({ head: theta > 10 ? 14 : 0, fs: theta > 20 ? 120 : 10, fe: 30 }), lf, i)} frame={lf} look={l as Look} face={{ smile: theta > 10 ? -0.4 : 0.6, brow: theta > 10 ? -0.6 : 0, look: [2, 2] }} shadow={false} />)}
        </>)}
        {pan(R, <>
          {Array.from({ length: bars }).map((_, i) => { const row = Math.floor(i / 4), c = i % 4; return <GoldBar key={i} x={R[0] - 110 + c * 72 + (row % 2) * 30} y={R[1] + 244 - row * 30} s={0.7} />; })}
          {bars > 16 && <circle cx={R[0]} cy={R[1] + 160} r={240} fill={C.gold} opacity={0.12} />}
        </>)}
        {fade > 0 && <rect x={L[0] - 250} y={L[1] - 20} width={500} height={300} fill="#1b1d23" opacity={fade * 0.6} />}
      </g>
    </Frame>
  );
};

// =====================================================================================  SUSPICION
export const Suspicion: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  const room = (lf: number, cam: any, children: React.ReactNode, door = 0) => (
    <Frame bg="#20232b">
      <g transform={camT(cam)}>
        <Penthouse f={lf} />
        <rect x={1880} y={540} width={170} height={330} fill="#20232b" />
        <Door x={1890} y={860} open={door} color="#3a3328" />
        {children}
      </g>
    </Frame>
  );
  return shot(f, [
    // A — paranoia through the blinds
    [0, (lf, len) => {
      const look = noise(lf / 8, 2) * 5;
      return (
        <Frame bg="#121318">
          <g transform={camT({ x: 960, y: 560, z: 2.4 })}>
            <rect x={0} y={0} width={1920} height={1080} fill="#16181e" />
            <Stickman x={900} y={800} pose={idle(P({ head: 4, fs: 120, fe: 60 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'wide', look: [look, 0], brow: 0.6, sweat: true, smile: -0.3 }} />
            {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={950} y={380 + i * 30} width={400} height={18} fill="#2a2d36" stroke="#0d0e11" strokeWidth={2} />)}
            {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={760} y={392 + i * 30} width={190} height={8} fill="#f2e6c0" opacity={0.12} />)}
          </g>
        </Frame>
      );
    }],
    // B — everyone is so nice to him now
    [L(1), (lf, len) => {
      const x = tw(lf, 0, len, 400, 1500, (t) => t);
      const ph = ((x - 400) / 176) * Math.PI * 2;
      return (
        <Frame bg="#a5acb7">
          <g transform={camT({ x: x + 100, y: 640, z: 1.5 })}>
            <rect x={-600} y={-500} width={3200} height={1360} fill="#b4bac3" />
            <Skyline y={760} seed={5} n={20} x0={-600} w={3400} color="#8d95a2" lit={0} hMin={260} hMax={700} />
            <rect x={-600} y={760} width={3200} height={600} fill="#7c7f86" />
            {[700, 1000, 1350, 1700].map((px, i) => {
              const near = Math.abs(px - x) < 260;
              return <Stickman key={i} x={px} y={900} facing={px > x ? -1 : 1} pose={idle(near ? P({ fs: 150 + Math.sin(lf / 3) * 15, fe: 20, lean: 6 }) : P(), lf, i)} frame={lf} look={i % 2 ? CHAR.suit : { ...CHAR.extra, hair: i === 2 ? 'ponytail' : 'none', dress: i === 2 ? '#6d6d6d' : undefined }} face={{ smile: 1, eyes: near ? 'happy' : 'open' }} />;
            })}
            <Stickman x={x} y={910} s={1.1} pose={walk(ph, 0.9)} frame={lf} look={CHAR.samRich} face={{ eyes: 'squint', smile: -0.2, brow: 0.7, look: [-2, 0] }} />
          </g>
        </Frame>
      );
    }],
    // C — a price tag above every head
    [L(2), (lf, len) => {
      const tags = ['$500', 'A FAVOR', '$10K', 'LOAN?', '$2M', 'JOB?'];
      return (
        <Frame bg="#2a2c33">
          <g transform={camT({ x: 960, y: 640, z: tw(lf, 0, len, 1.45, 1.6) })}>
            <rect x={-600} y={-500} width={3200} height={1360} fill="#33363e" />
            <rect x={-600} y={860} width={3200} height={500} fill="#24262c" />
            {tags.map((t, i) => {
              const px = 430 + i * 212 + Math.sin(i) * 20;
              return <Stickman key={i} x={px} y={880} s={1} facing={i % 2 ? -1 : 1} pose={idle(walk(lf / 6 + i, 0.3), lf, i)} frame={lf} look={i % 3 === 1 ? CHAR.suit : CHAR.extra} face={{ smile: 0.9 }}
                tag={<g transform={`scale(${pop(lf, 6 + i * 9)})`}><PriceTag text={t} swing={Math.sin(lf / 8 + i) * 8} /></g>} />;
            })}
          </g>
          <rect width={1920} height={1080} fill="#4a2a10" opacity={0.15} />
        </Frame>
      );
    }],
    // D — Leo arrives, nervous and smiling
    [L(3), (lf, len) => {
      const w = walker(lf, 30, 100, 1960, 1250, 1);
      return room(lf, { x: tw(lf, 0, len, 1350, 1000), y: 640, z: 1.55 }, <>
        <Stickman x={600} y={860} pose={idle(SIT({ head: lf > 30 ? -6 : 14, fs: 26, fe: 86 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: 0, look: [3, 0] }} frontItem={lf < 40 ? <Phone glow /> : undefined} shadow={false} />
        {lf > 20 && <Stickman x={w.x} y={880} facing={-1} pose={lf > 100 ? idle(P({ bs: 50, be: 80, fs: 50 + Math.sin(lf / 3) * 10, fe: 80, head: 4 }), lf) : w.pose} frame={lf} look={CHAR.leo} face={{ smile: 0.7, sweat: true, look: [0, 1] }} />}
      </>, tw(lf, 10, 30, 0, 1));
    }],
    // E — "I'm getting married..."
    [L(4), (lf, len) => room(lf, { x: 930, y: 660, z: 1.7 }, <>
      <Stickman x={600} y={860} pose={idle(SIT({ head: -6 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: 0 }} shadow={false} />
      <Stickman x={1080} y={880} facing={-1} pose={idle(talkGesture(P({ bs: 30, be: 40 }), lf, 2), lf)} frame={lf} look={CHAR.leo} face={{ talk: lf < len - 10, smile: 1, eyes: 'happy' }} />
      {[0, 1].map((k) => { const p = pop(lf, Math.round(len * (0.2 + k * 0.45))); return <g key={k} transform={`translate(${1000 - k * 60},${520 - k * 60}) scale(${p})`}><path d="M0,12 C-30,-8 -16,-30 0,-14 C16,-30 30,-8 0,12Z" fill={C.red} stroke={C.ink} strokeWidth={3} transform="scale(1.4)" /></g>; })}
    </>)],
    // F — waiting for the catch
    [L(5), (lf, len) => room(lf, { x: tw(lf, 0, len, 760, 700), y: 600, z: tw(lf, 0, len, 1.9, 2.4) }, <>
      <Stickman x={600} y={860} pose={idle(SIT({ head: -6, fs: 20, fe: 110, bs: 16, be: 110 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'squint', smile: -0.2, brow: 0.8 }} shadow={false} />
      <Stickman x={1080} y={880} facing={-1} pose={idle(P({ fs: 40, fe: 60 }), lf)} frame={lf} look={CHAR.leo} face={{ smile: 0.8 }} tag={<g transform={`scale(${pop(lf, 20) * 1.3})`}><PriceTag text="$ ?" color="#c9c5bb" swing={Math.sin(lf / 9) * 6} /></g>} />
    </>)],
    // G — the checkbook
    [L(6), (lf, len) => {
      const stand = tw(lf, 10, 30, 0, 1);
      const hold = tw(lf, 40, 60, 0, 1);
      return room(lf, { x: 860, y: 660, z: 1.75 }, <>
        <Stickman x={tw(lf, 30, 60, 600, 780)} y={860} pose={hold > 0 ? blendPose(POSE.stand, P({ fs: 82, fe: 6 }), hold) : blendPose(SIT({ fs: 60, fe: 70 }), POSE.stand, stand)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: 0.1 }} frontItem={lf > 8 ? <g transform="scale(0.7) translate(70,0)"><Check amount="$ 50,000" /></g> : undefined} />
        <Stickman x={1080} y={880} facing={-1} pose={idle(P({ fs: 20, fe: 20, head: 6 }), lf)} frame={lf} look={CHAR.leo} face={{ smile: tw(lf, 40, 80, 0.8, -0.6), brow: tw(lf, 40, 80, 0, -0.8), eyes: lf > 60 ? 'open' : 'open' }} />
      </>);
    }],
    // H — he tears it in half and walks out
    [L(7), (lf, len) => {
      const a = Math.round(len * 0.52);
      if (lf < a) {
        const torn = tw(lf, Math.round(a * 0.62), Math.round(a * 0.78), 0, 1, easeOut);
        return (
          <Frame bg="#1b1d23">
            <Spot id="ck" x={960} y={560} rx={700} ry={460} color="#fff" o={0.15} />
            <g transform={`translate(960,540) scale(${tw(lf, 0, a, 3.6, 4.1)})`}>
              <Check amount="$ 50,000" torn={torn} />
              <circle cx={-92 - torn * 40} cy={6} r={9} fill="#f4f2ec" stroke={C.ink} strokeWidth={3} />
              <circle cx={92 + torn * 40} cy={6} r={9} fill="#f4f2ec" stroke={C.ink} strokeWidth={3} />
            </g>
            {torn > 0.2 && torn < 1 && <rect width={1920} height={1080} fill="#fff" opacity={(1 - torn) * 0.15} />}
          </Frame>
        );
      }
      const k = lf - a;
      const w = walker(k, 20, len - a - 30, 1080, 1950, 1, { style: 'trudge' });
      return room(lf, { x: 1150, y: 640, z: 1.35 }, <>
        <g transform="translate(980,800)"><rect x={-120} y={0} width={240} height={14} fill="#3a3e48" stroke={C.ink} strokeWidth={4} /><line x1={-100} y1={14} x2={-100} y2={60} stroke={C.ink} strokeWidth={6} /><line x1={100} y1={14} x2={100} y2={60} stroke={C.ink} strokeWidth={6} /><g transform="translate(0,-8) scale(0.6)"><Check torn={1} amount="$ 50,000" /></g></g>
        <Stickman x={780} y={860} pose={idle(P({ fs: 30, fe: 30, head: 6 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'open', smile: -0.2, brow: -0.3 }} />
        {w.x < 1940 && <Stickman x={w.x} y={880} facing={k < 20 ? -1 : 1} pose={k < 20 ? idle(P({ head: 18, lean: 8 }), k) : w.pose} frame={lf} look={CHAR.leo} face={{ eyes: 'half', smile: -0.5, brow: -0.7 }} />}
      </>, tw(k, len - a - 70, len - a - 40, 1, 0));
    }],
    // I — the friend, not the money
    [L(8), (lf, len) => room(lf, { x: tw(lf, 0, len, 900, 960), y: tw(lf, 0, len, 700, 760), z: tw(lf, 0, len, 1.3, 2.6) }, <>
      <g transform="translate(980,800)"><rect x={-120} y={0} width={240} height={14} fill="#3a3e48" stroke={C.ink} strokeWidth={4} /><line x1={-100} y1={14} x2={-100} y2={60} stroke={C.ink} strokeWidth={6} /><line x1={100} y1={14} x2={100} y2={60} stroke={C.ink} strokeWidth={6} /><g transform="translate(0,-8) scale(0.6)"><Check torn={1} amount="$ 50,000" /></g></g>
      <Stickman x={780} y={860} pose={idle(P({ fs: 4, fe: 4, head: 22, lean: 6 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: -0.5, brow: -0.6 }} />
    </>)],
  ], D);
};

// =====================================================================================  MIA
export const Mia: React.FC<{ sc: SceneT }> = ({ sc }) => {
  const { f, L, E, D, at } = useScene(sc);
  return shot(f, [
    // A — waiting
    [0, (lf, len) => (
      <Frame bg="#20232b">
        <g transform={camT({ x: 1100, y: 640, z: 1.8 })}>
          <Penthouse f={lf} couch={false} />
          <g transform="translate(1260,300)"><circle r={50} fill="#f4f1e8" stroke={C.ink} strokeWidth={6} /><line x1={0} y1={0} x2={0} y2={-36} stroke={C.ink} strokeWidth={4} transform={`rotate(${lf * 6})`} /><line x1={0} y1={0} x2={22} y2={6} stroke={C.ink} strokeWidth={6} /></g>
          <Stickman x={1100} y={860} pose={idle(lf % 70 < 35 ? POSE.phoneLook : POSE.crossed, lf)} frame={lf} look={CHAR.mia} face={{ eyes: 'half', smile: -0.3, brow: -0.4, look: [2, 2] }} frontItem={lf % 70 < 35 ? <Phone glow /> : undefined} />
        </g>
      </Frame>
    )],
    // B — dinners at home vs private tables
    [L(1), (lf, len) => {
      const a = Math.round(len * 0.42);
      if (lf < a) return (
        <Frame bg="#241f1c">
          <g transform={`translate(960,520) scale(${tw(lf, 0, 12, 0.6, 1, easeOut)})`} opacity={tw(lf, a - 10, a, 1, 0)}>
            <ellipse rx={640} ry={400} fill="#e3cfae" stroke={C.ink} strokeWidth={8} />
            <defs><clipPath id="dream"><ellipse rx={630} ry={390} /></clipPath></defs>
            <g clipPath="url(#dream)">
              <g transform="translate(-960,-640)">
                <Spot id="cnd" x={960} y={640} rx={420} ry={300} color={C.warm} o={0.5} />
                <Table x={960} y={860} w={300} />
                <rect x={950} y={720} width={14} height={40} fill="#f4f1e8" /><ellipse cx={957} cy={712} rx={6} ry={12} fill={C.warm} />
                <Stickman x={770} y={860} pose={idle(SIT({ fs: 70, fe: 60 }), lf)} frame={lf} look={CHAR.sam} face={{ eyes: 'happy', smile: 1 }} shadow={false} />
                <Stickman x={1150} y={860} facing={-1} pose={idle(SIT({ fs: 70, fe: 60 }), lf, 3)} frame={lf} look={CHAR.mia} face={{ eyes: 'happy', smile: 1 }} shadow={false} />
              </g>
            </g>
          </g>
          {[0, 1, 2].map((i) => <circle key={i} cx={420 - i * 60} cy={900 + i * 40} r={30 - i * 8} fill="#e3cfae" stroke={C.ink} strokeWidth={5} />)}
        </Frame>
      );
      const k = lf - a;
      return (
        <Frame bg="#1c1a22">
          <g transform={camT({ x: 960, y: 640, z: tw(k, 0, len - a, 1.5, 1.6) })}>
            <rect x={-600} y={-500} width={3200} height={1360} fill="#2a2530" />
            <g transform="translate(960,150)">{[-160, -80, 0, 80, 160].map((dx, i) => <g key={i}><line x1={dx} y1={0} x2={dx} y2={60} stroke={C.gold} strokeWidth={3} /><circle cx={dx} cy={70} r={10} fill={C.warm} /></g>)}<path d="M-180,40 Q0,90 180,40" stroke={C.gold} strokeWidth={6} fill="none" /></g>
            <rect x={-600} y={860} width={3200} height={500} fill="#18151c" />
            <rect x={560} y={760} width={800} height={14} fill="#f4f1e8" stroke={C.ink} strokeWidth={4} /><rect x={560} y={774} width={800} height={60} fill="#e8e3d8" />
            <Stickman x={500} y={860} pose={idle(SIT({ fs: 70, fe: 70, head: 14 }), k)} frame={k} look={CHAR.mia} face={{ eyes: 'half', smile: -0.4, brow: -0.5 }} shadow={false} />
            <Stickman x={1420} y={860} facing={-1} pose={idle(SIT({ fs: 26, fe: 86, head: 16 }), k)} frame={k} look={CHAR.samRich} face={{ eyes: 'half', smile: 0, look: [2, 3] }} frontItem={<Phone glow />} shadow={false} />
          </g>
        </Frame>
      );
    }],
    // C — put the phone down / here's a necklace
    [L(2), (lf, len) => {
      const a = Math.round(len * 0.5);
      const open = tw(lf, a + 30, a + 45, 0, 1);
      return (
        <Frame bg="#20232b">
          <g transform={camT({ x: 960, y: 640, z: 1.8 })}>
            <Penthouse f={lf} couch={false} />
            <Stickman x={840} y={860} pose={idle(lf < a ? talkGesture(P({ fs: 70, fe: 20 }), lf) : P({ ...POSE.hold, head: 10 }), lf)} frame={lf} look={CHAR.mia} face={lf < a ? { talk: true, smile: -0.2, brow: -0.6 } : { smile: -0.4, eyes: 'half' }}
              frontItem={lf > a + 20 ? (open < 1 ? <Gift x={20} y={30} s={0.5} color="#2c3e5c" /> : <g transform="translate(16,0)"><Necklace s={1.4} sparkle={Math.abs(Math.sin(lf / 4))} /></g>) : undefined} />
            <Stickman x={1080} y={860} facing={lf < a ? 1 : -1} pose={idle(lf < a ? POSE.phoneLook : P({ fs: tw(lf, a, a + 20, 20, 80), fe: 10 }), lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: lf < a ? 0 : 0.5 }} frontItem={lf < a ? <Phone glow /> : lf < a + 20 ? <Gift x={20} y={30} s={0.5} color="#2c3e5c" /> : undefined} />
          </g>
        </Frame>
      );
    }],
    // D — a wall of gifts
    [L(3), (lf, len) => {
      const n = Math.min(40, Math.floor(tw(lf, 0, len, 0, 41, (t) => t)));
      return (
        <Frame bg="#1b1d23">
          <g transform={camT({ x: 960, y: tw(lf, 0, len, 700, 560), z: tw(lf, 0, len, 1.9, 1.3) })}>
            <rect x={-1000} y={860} width={4000} height={800} fill="#121317" />
            <Stickman x={640} y={860} s={1.2} pose={idle(P({ head: -14, fs: lf > len * 0.8 ? 90 : 10, fe: 20 }), lf)} frame={lf} look={CHAR.mia} face={{ eyes: 'half', smile: -0.6, brow: -0.7, tear: lf > len * 0.6 }} />
            <Stickman x={1290} y={860} s={1.2} facing={-1} pose={idle(POSE.phoneLook, lf)} frame={lf} look={CHAR.samRich} face={{ eyes: 'half', smile: 0 }} frontItem={<Phone glow />} />
            {Array.from({ length: n }).map((_, i) => {
              const row = Math.floor(i / 4), c = i % 4;
              const drop = tw(lf, i * (len / 41), i * (len / 41) + 8, -800, 0, easeIn);
              return <Gift key={i} x={850 + c * 72 + (row % 2) * 36} y={860 - row * 80 + drop} s={0.9} color={[C.red, '#2c3e5c', C.gold, '#4e7f86'][(i * 7) % 4]} />;
            })}
          </g>
        </Frame>
      );
    }],
    // E — home late; quiet
    [L(4), (lf, len) => {
      const door = tw(lf, 4, 20, 0, 1);
      const w = walker(lf, 22, 80, 1960, 1500, 1);
      return (
        <Frame bg="#0f1015">
          <g transform={camT({ x: 1500, y: 640, z: 1.6 })}>
            <Penthouse f={lf} couch dim={0.55} />
            <rect x={1880} y={540} width={170} height={330} fill="#0f1015" />
            {door > 0 && <polygon points={`1890,560 2030,560 ${1600},${860} ${1300},${860}`} fill={C.warm} opacity={0.12 * door} />}
            <Door x={1890} y={860} open={door} color="#3a3328" />
            <Stickman x={w.x} y={880} facing={-1} pose={lf > 80 ? idle(P({ head: -6 }), lf) : w.pose} frame={lf} look={CHAR.samRich} face={lf > 84 ? { talk: lf < 110, smile: 0.2 } : { eyes: 'half' }} />
            {lf > 84 && lf < 120 && <g transform="translate(1380,520)"><Bubble text="Mia?" w={140} size={30} s={pop(lf, 84)} /></g>}
          </g>
        </Frame>
      );
    }],
    // F — necklace and a note on the counter
    [L(5), (lf, len) => (
      <Frame bg="#16171c">
        <Spot id="cnt" x={960} y={600} rx={700} ry={360} color="#fff" o={0.12} />
        <rect y={700} width={1920} height={380} fill="#2a2c33" />
        <rect y={690} width={1920} height={20} fill="#3a3d46" />
        <g transform="translate(700,640)"><Necklace s={3} sparkle={Math.abs(Math.sin(lf / 6)) * 0.8} /></g>
        <g transform={`translate(${tw(lf, 50, len, 1180, 1120)},${tw(lf, 50, len, 640, 560)}) rotate(${tw(lf, 50, len, 8, -3)}) scale(1.2)`}><Note lines={['Sam,', '...']} /></g>
        <g transform={`translate(${tw(lf, 30, 50, 1900, 1300)},${tw(lf, 30, 50, 760, 600)})`}><circle r={24} fill="#f4f2ec" stroke={C.ink} strokeWidth={8} /><line x1={0} y1={0} x2={300} y2={200} stroke={C.ink} strokeWidth={16} /><rect x={40} y={20} width={300} height={60} fill="#2f333b" transform="rotate(34)" /></g>
      </Frame>
    )],
    // G — the note; then the floor
    [L(6), (lf, len) => {
      const lines = ["I didn't fall in love", 'with your money.', 'I fell in love with you.', 'I miss him.'];
      const span = E(6) - L(6);
      const a = span + 6;
      if (lf < a) return (
        <Frame bg="#16171c">
          <g transform={`translate(960,540) scale(${tw(lf, 0, a, 3.6, 3.9)}) rotate(-3)`}>
            <rect x={-200} y={-120} width={400} height={240} fill="#f4f0e2" stroke={C.ink} strokeWidth={2} />
            {lines.map((l, i) => <text key={i} x={-180} y={-62 + i * 50} fontSize={i === 3 ? 30 : 24} fontFamily={FONT} fontStyle="italic" fontWeight={i === 3 ? 700 : 500} fill="#2a2a2a" opacity={fadeIn(lf, Math.round(span * [0, 0.22, 0.46, 0.82][i]), 12)}>{l}</text>)}
          </g>
        </Frame>
      );
      const k = lf - a;
      return (
        <Frame bg="#121318">
          <g transform={camT({ x: 960, y: 700, z: tw(k, 0, len - a, 1.8, 1.6) })}>
            <rect x={-500} y={-500} width={3000} height={1400} fill="#181a20" />
            <Win id="rw" x={360} y={260} w={320} h={300} sky="#232838"><Rain f={lf} n={60} o={0.5} wind={0.1} /></Win>
            <rect x={1000} y={640} width={700} height={220} fill="#2a2c33" stroke={C.ink} strokeWidth={6} />
            <rect x={-500} y={860} width={3000} height={600} fill="#101115" />
            <Stickman x={960} y={860} pose={P({ ...POSE.sitSlump, sit: 14, bh: 60, bk: 120, fh: 70, fk: 130, lean: -4, head: 30, fs: 60, fe: 40, bs: 50, be: 50 })} frame={lf} look={CHAR.samRich} face={{ eyes: 'closed', smile: -0.6, brow: -0.8 }} frontItem={<g transform="scale(0.25)"><Note /></g>} shadow={false} />
          </g>
        </Frame>
      );
    }],
  ], D);
};
