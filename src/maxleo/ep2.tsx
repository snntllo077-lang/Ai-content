import React from 'react';
import { Chicken, Kid, Shadow } from './chars';
import { CrewHeads } from './ep1';
import { Cam, Ctx, easeInOut, easeOut, hop, lerp, pop, prog, wob, Wash } from './kit';
import { INK, OUT, P } from './palette';
import { Book, Burst, Debris, Feathers, Plane, Smoke, SpeedLines, ToiletSeat, WashingMachine, Wrench } from './props';
import { Cloud, Fence, Garage, Ground, Hills, rnd, Sky, st as S } from './world';

const Woodshed: React.FC<{ hit?: boolean }> = ({ hit }) => (
  <g transform={hit ? 'rotate(8)' : ''}>
    <path d="M-170,0 L-170,-230 L170,-210 L170,0Z" fill="#8E5A2E" {...S} />
    <path d="M-200,-220 L190,-250 L200,-200 L-190,-180Z" fill="#5C3B20" {...S} />
    {Array.from({ length: 12 }, (_, i) => (
      <circle key={i} cx={-130 + (i % 4) * 85} cy={-40 - Math.floor(i / 4) * 55} r={28} fill="#D9A066" {...S} strokeWidth={5} />
    ))}
  </g>
);

const Pond: React.FC = () => (
  <g>
    <ellipse rx={420} ry={110} fill="#4BA8E0" {...S} />
    <ellipse cx={-60} cy={-20} rx={260} ry={50} fill="#7CC6F0" />
    {[-250, 260].map((x) => (
      <g key={x} transform={`translate(${x},-70)`}>
        <path d="M0,0 l-10,-120 M20,0 l10,-140 M-20,0 l-30,-90" stroke="#3E8E3A" strokeWidth={10} strokeLinecap="round" />
        <ellipse cx={10} cy={-140} rx={10} ry={26} fill="#7A4A2A" />
      </g>
    ))}
  </g>
);

const Splash: React.FC<{ x: number; y: number; t: number; t0: number }> = ({ x, y, t, t0 }) => {
  const el = t - t0;
  if (el < 0) return null;
  return (
    <g>
      {Array.from({ length: 18 }, (_, i) => {
        const a = -Math.PI * (0.1 + rnd(i * 3) * 0.8);
        const v = 900 + rnd(i * 5) * 900;
        const px = x + Math.cos(a) * v * el;
        const py = y + Math.sin(a) * v * el + 1800 * el * el;
        return <circle key={i} cx={px} cy={py} r={18 + rnd(i) * 26} fill="#9ED8FF" stroke={INK} strokeWidth={4} vectorEffect="non-scaling-stroke" />;
      })}
      <ellipse cx={x} cy={y} rx={120 + el * 500} ry={30 + el * 100} fill="none" stroke="#E5F6FF" strokeWidth={10} opacity={Math.max(0, 1 - el * 1.5)} />
    </g>
  );
};

const Runway: React.FC<{ t: number; speed: number }> = ({ t, speed }) => {
  const off = (t * speed) % 300;
  return (
    <g>
      <Sky sunY={420} />
      <g transform={`translate(${-((t * speed * 0.15) % 400)},0)`}>
        <Hills y={1250} />
        <g transform="translate(400,0)">
          <Hills y={1250} />
        </g>
      </g>
      <Ground y={1250} />
      <rect x={-400} y={1480} width={1880} height={200} fill={P.dirt} />
      <path d="M-400,1480 L1480,1480 M-400,1680 L1480,1680" stroke={P.dirtS} strokeWidth={8} />
      <g transform={`translate(${-((t * speed * 0.6) % 90)},0)`}>
        <Fence y={1320} x0={-200} x1={1400} />
      </g>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={i * 300 - off - 100} y={1570} width={140} height={20} rx={10} fill="#F2E3C2" />
      ))}
    </g>
  );
};

export const EP2: Record<string, (c: Ctx) => React.ReactNode> = {
  e2s1: (c) => {
    const { t } = c;
    const sh = wob(t, 0, 40, 4);
    return (
      <Cam z={lerp(1.1, 1.0, easeOut(t / 0.6))} fy={1100} x={sh * 22} y={sh * 14}>
        <Garage />
        <Shadow x={560} y={1500} w={430} />
        <Plane x={600} y={1420} s={1.0} t={t} patched rot={-3} />
        <Smoke x={760} y={1330} t={t} t0={0} n={6} dark dir={1} />
        <Shadow x={330} y={1720} w={200} />
        <Kid who="max" x={330} y={1720} s={1.15} t={t} expr="grin" beard armR={120} armL={20} holdR={<Wrench rot={-30} s={1.1} />} />
        <Kid who="leo" x={790} y={1760} s={1.1} t={t} expr="sad" stubble armL={15} look={[-0.5, 0.3]} />
        <Chicken x={150} y={1880} s={0.6} t={t} mood="angry" flip={false} look={[1, -0.4]} />
      </Cam>
    );
  },
  e2s2: (c) => {
    const { t } = c;
    const total = 212;
    const shown = Math.floor(total * easeInOut(prog(t, 0.1, c.dur * 0.8)));
    const groups = Math.ceil(total / 5);
    const pan = lerp(0, -650, easeInOut(prog(t, 0, c.dur)));
    return (
      <g>
        <rect width={1080} height={1920} fill={P.wall} />
        <Cam z={1} y={pan} fy={960}>
          {Array.from({ length: 22 }, (_, i) => (
            <path key={i} d={`M-100,${i * 160} L1180,${i * 160}`} stroke={P.wallS} strokeWidth={5} />
          ))}
          {Array.from({ length: groups }, (_, gi) => {
            const col = gi % 5;
            const row = Math.floor(gi / 5);
            const gx = 90 + col * 190 + (rnd(gi) - 0.5) * 20;
            const gy = 260 + row * 240 + (rnd(gi + 50) - 0.5) * 20;
            const n = Math.max(0, Math.min(5, shown - gi * 5));
            return (
              <g key={gi} transform={`translate(${gx},${gy}) rotate(${(rnd(gi + 9) - 0.5) * 8})`}>
                {Array.from({ length: Math.min(4, n) }, (_, k) => (
                  <path key={k} d={`M${k * 28},0 L${k * 28 + 4},150`} stroke={INK} strokeWidth={12} strokeLinecap="round" />
                ))}
                {n === 5 && <path d="M-16,110 L120,30" stroke={P.red} strokeWidth={12} strokeLinecap="round" />}
              </g>
            );
          })}
        </Cam>
        <g transform={`translate(800,1120) rotate(-6) scale(${pop(t, 0.2, 0.3)})`}>
          <circle r={150} fill={P.red} stroke={INK} strokeWidth={OUT} />
          <text y={40} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={120} fill={P.white} stroke={INK} strokeWidth={6} paintOrder="stroke">
            {shown}
          </text>
        </g>
      </g>
    );
  },
  e2s3: (c) => {
    const { t } = c;
    const hit = c.cue('hit');
    const px = t < hit ? lerp(-300, 560, easeInOut(prog(t, 0, hit))) : 560;
    const after = t > hit;
    return (
      <Cam z={1.05} fy={1200} x={wob(t, hit, 45, 5) * 30} y={wob(t, hit, 39, 5) * 20}>
        <Sky sunY={480} />
        <Hills y={1300} />
        <Ground y={1300} />
        <g transform="translate(860,1420)">
          <Woodshed hit={after} />
        </g>
        <Shadow x={px} y={1470} w={300} />
        <Plane x={px} y={1390} s={0.7} t={t} engine={after ? 0 : 0.7} wheels={after ? 0 : 3} rot={after ? -14 : 0} crew={<CrewHeads t={t} y={-140} expr={after ? 'shock' : 'grin'} exprL="shock" />} />
        <Debris x={820} y={1300} t={t} t0={hit} n={14} color="#D9A066" />
        <Burst x={780} y={1150} t={t} t0={hit} text="CRASH!" r={220} />
      </Cam>
    );
  },
  e2s4: (c) => {
    const { t } = c;
    const hit = c.cue('hit');
    const k = easeOut(prog(t, 0.05, hit));
    const px = lerp(-200, 560, k);
    const py = lerp(300, 1360, k * k);
    const after = t > hit;
    return (
      <Cam z={1} x={wob(t, hit, 40, 5) * 26} y={wob(t, hit, 33, 5) * 26}>
        <Sky sunY={420} />
        <Hills y={1300} />
        <Ground y={1300} />
        <g transform="translate(560,1450)">
          <Pond />
        </g>
        {!after && <SpeedLines t={t} dir={1} n={14} o={0.9} />}
        {!after && <Plane x={px} y={py} s={0.65} t={t} engine={1} wheels={4} rot={32} crew={<CrewHeads t={t} y={-140} expr="shock" exprL="shock" shake />} />}
        {!after &&
          Array.from({ length: 4 }, (_, i) => (
            <circle key={i} cx={px - 200 - i * 90} cy={py - 120 - i * 60} r={40 + i * 10} fill="#ECEFF4" stroke={INK} strokeWidth={4} opacity={0.8 - i * 0.18} />
          ))}
        {after && (
          <g>
            <g transform={`translate(${520},${1430 + (t - hit) * 30}) rotate(70)`}>
              <path d="M-380,-250 L-300,-250 L-250,-90 L-330,-80Z" fill="url(#gWood)" stroke={INK} strokeWidth={OUT} vectorEffect="non-scaling-stroke" transform="scale(0.65)" />
            </g>
            <Splash x={560} y={1420} t={t} t0={hit} />
          </g>
        )}
      </Cam>
    );
  },
  e2s5: (c) => {
    const { t } = c;
    const pg = c.cue('page');
    const flip = prog(t, pg, pg + 0.3);
    return (
      <g>
        <Cam z={1.5} fy={1000} x={-80}>
          <Garage />
        </Cam>
        <Wash o={0.3} />
        <Cam z={lerp(1, 1.05, t / c.dur)}>
          <Kid who="leo" x={540} y={2050} s={2.2} t={t} expr="dream" stubble look={[0, 1]} />
          <g transform="translate(540,1250) rotate(-4)">
            <Book s={1.5} />
            {flip > 0 && flip < 1 && (
              <path d={`M0,-90 L${170 * Math.cos(flip * Math.PI)},-110 L${170 * Math.cos(flip * Math.PI)},110 L0,130Z`} fill="#FFFFFF" stroke={INK} strokeWidth={5} transform="scale(1.5)" />
            )}
          </g>
          {/* little hearts: he loves teeth now */}
          {[0, 1].map((i) => {
            const ph = (t * 0.8 + i * 0.5) % 1;
            return (
              <path key={i} transform={`translate(${760 + i * 80 + ph * 40},${900 - ph * 260}) scale(${0.8 + ph * 0.4})`} opacity={1 - ph} d="M0,20 C-40,-10 -30,-40 0,-20 C30,-40 40,-10 0,20Z" fill={P.red} stroke={INK} strokeWidth={4} />
            );
          })}
        </Cam>
      </g>
    );
  },
  e2s6: (c) => {
    const { t } = c;
    const cl = c.cue('clank');
    const turn = Math.sin(t * 9) * 25 + (t > cl ? 40 : 0);
    return (
      <g>
        <Cam z={2.2} fx={700} fy={1300} x={wob(t, cl, 50, 7) * 10}>
          <Garage />
          <Plane x={520} y={1420} s={1.0} t={t} patched />
        </Cam>
        <Kid who="max" x={360} y={2120} s={2.1} t={t} expr="determined" beard talk={c.talk} armR={95} look={[1, -0.2]} holdR={<g transform={`rotate(${turn - 90})`}><Wrench s={1.2} /></g>} />
        {t > cl &&
          Array.from({ length: 8 }, (_, i) => {
            const el = t - cl;
            const a = (i / 8) * Math.PI * 2;
            return el < 0.4 ? <path key={i} d={`M${760 + Math.cos(a) * (40 + el * 400)},${900 + Math.sin(a) * (40 + el * 400)} l${Math.cos(a) * 40},${Math.sin(a) * 40}`} stroke={P.yellow} strokeWidth={10} strokeLinecap="round" /> : null;
          })}
      </g>
    );
  },
  e2s7: (c) => {
    const { t } = c;
    const speed = lerp(600, 2400, easeOut(t / c.dur));
    const cx = c.w('chicken');
    return (
      <Cam z={1.05} fy={1150} y={Math.sin(t * 40) * 4}>
        <Runway t={t} speed={speed} />
        <Shadow x={620} y={1640} w={330} />
        <Plane x={640} y={1560} s={0.75} t={t} engine={1} wheels={4} patched crew={<CrewHeads t={t} y={-140} expr="determined" exprL="shock" beard shake />} />
        <Smoke x={280} y={1560} t={t} t0={-1} n={6} dir={-1} />
        {t > cx - 0.3 && (
          <Chicken x={lerp(-200, 120, easeOut(prog(t, cx - 0.3, cx + 0.4)))} y={1650 + hop(t % 0.3, 0, 40, 0.3)} s={0.6} t={t} run={1} mood="angry" flap={Math.abs(Math.sin(t * 18))} />
        )}
        <SpeedLines t={t} dir={-1} n={10} y0={300} y1={1200} o={0.6} />
      </Cam>
    );
  },
  e2s8: (c) => {
    const { t } = c;
    const lift = c.w('left');
    const k = easeInOut(prog(t, lift, c.dur));
    const slow = t > c.w('wheels') ? 0.15 : 1;
    const tt = t * slow;
    return (
      <Cam z={1.6} fx={460} fy={1560}>
        <Runway t={tt} speed={300} />
        <Shadow x={540} y={1650} w={lerp(330, 220, k)} o={lerp(1, 0.4, k)} />
        <Plane x={560} y={1560 - k * 180} s={0.75} t={tt} engine={slow} wheels={slow * 4} rot={-k * 6} patched />
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx={300 + i * 60 + rnd(i) * 40} cy={1630 - rnd(i + 3) * 40 - k * 30} r={14 + rnd(i) * 12} fill={P.dirt} stroke={INK} strokeWidth={3} opacity={0.8} />
        ))}
        <rect x={-600} y={-600} width={2280} height={3500} fill="#000" opacity={0.18 * k} />
      </Cam>
    );
  },
  e2s9: (c) => {
    const { t } = c;
    const tl = c.w('Leo');
    const tm = c.w('Max');
    const wind = Math.sin(t * 30) * 3;
    return (
      <g>
        <Sky sun={false} top="#7EC8FF" low="#D8F0FF" />
        {[0, 1, 2, 3].map((i) => (
          <Cloud key={i} x={((1400 - ((t * 500 + i * 400) % 1800)) as number)} y={300 + i * 330} s={1.1} />
        ))}
        <Kid who="leo" headOnly x={330} y={1050 + wind} s={1.5} t={t} expr={t > tl ? 'cry' : 'shock'} stubble tears={easeOut(prog(t, tl, tl + 0.8))} />
        <Kid who="max" headOnly x={760} y={1030 - wind} s={1.5} t={t} expr={t > tm ? 'cry' : 'shock'} beard tears={easeOut(prog(t, tm, tm + 0.8))} />
        {/* cockpit wall */}
        <path d="M-50,1250 L1130,1230 L1130,1950 L-50,1950Z" fill="url(#gWood)" stroke={INK} strokeWidth={OUT} />
        {[1330, 1450, 1580].map((y) => (
          <path key={y} d={`M-50,${y} L1130,${y - 14}`} stroke={P.woodS} strokeWidth={6} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${-100 + ((t * 1500 + i * 260) % 1300)},${200 + i * 170} l-160,0`} stroke={P.white} strokeWidth={6} strokeLinecap="round" opacity={0.7} />
        ))}
      </g>
    );
  },
  e2s10: (c) => {
    const { t } = c;
    return (
      <g>
        <Sky sun={false} top="#7EC8FF" low="#D8F0FF" />
        {[0, 1, 2].map((i) => (
          <Cloud key={i} x={1400 - ((t * 400 + i * 600) % 1800)} y={420 + i * 420} s={1.3} />
        ))}
        <Cam z={lerp(1.0, 1.15, easeInOut(t / c.dur))} fy={1000}>
          <path d="M540,1960 L540,1150" stroke={INK} strokeWidth={46} strokeLinecap="round" />
          <path d="M540,1960 L540,1150" stroke="#9AA6B8" strokeWidth={30} strokeLinecap="round" />
          <g transform={`translate(540,960) rotate(${Math.sin(t * 1.6) * 35 + t * 20})`}>
            <ToiletSeat s={3.2} />
          </g>
        </Cam>
        <path d="M-50,1500 L1130,1480 L1130,1950 L-50,1950Z" fill="url(#gWood)" stroke={INK} strokeWidth={OUT} />
      </g>
    );
  },
  e2s11: (c) => {
    const { t } = c;
    const px = lerp(-200, 1250, t / c.dur);
    return (
      <g>
        <Sky top="#4A3C8C" low="#FF9E6B" sunY={1180} sunColor="#FFD27A" />
        <Cloud x={200} y={700} s={0.8} tone="#FFC9A8" shade="#F09C88" />
        <Cloud x={880} y={560} s={0.6} tone="#FFC9A8" shade="#F09C88" />
        <g transform={`translate(${px},${980 + Math.sin(t * 2) * 20}) scale(0.35)`}>
          <Plane t={t} engine={0.3} patched crew={<CrewHeads t={t} y={-140} expr="smile" exprL="smile" beard />} />
        </g>
        {/* sea of clouds */}
        {Array.from({ length: 9 }, (_, i) => (
          <Cloud key={i} x={-120 + i * 170 - ((t * 30) % 170)} y={1300 + (i % 2) * 70} s={1.2} tone="#FFD9C2" shade="#F2A58E" />
        ))}
        <rect x={-100} y={1380} width={1280} height={700} fill="#FFD9C2" />
        {Array.from({ length: 7 }, (_, i) => (
          <Cloud key={`b${i}`} x={-60 + i * 200 - ((t * 60) % 200)} y={1600 + (i % 2) * 80} s={1.4} tone="#FFE6D6" shade="#F6B9A2" />
        ))}
      </g>
    );
  },
  e2s12: (c) => {
    const { t } = c;
    const k1 = c.cue('knock');
    const k2 = c.cue('knock2');
    const ring = (t0: number) =>
      t > t0 && t < t0 + 0.6
        ? [0, 1].map((i) => <circle key={`${t0}${i}`} cx={540} cy={820} r={60 + (t - t0) * 500 + i * 50} fill="none" stroke={P.white} strokeWidth={10} opacity={1 - (t - t0) / 0.6} />)
        : null;
    const look = easeOut(prog(t, k1, k1 + 0.3));
    return (
      <g>
        <Sky sun={false} top="#7EC8FF" low="#D8F0FF" />
        {[0, 1].map((i) => (
          <Cloud key={i} x={1400 - ((t * 600 + i * 900) % 1800)} y={500 + i * 700} s={1.4} />
        ))}
        <Cam z={1} x={wob(t, k1, 40, 8) * 8 + wob(t, k2, 40, 8) * 8}>
          <g transform="translate(540,820) scale(3.6)">
            <WashingMachine t={t} spin={0.05} />
          </g>
          {/* someone's shadow behind the glass */}
          <g opacity={0.55 * prog(t, 0.2, 0.8)}>
            <circle cx={600} cy={880} r={70} fill="#1C1A2E" />
            <path d="M560,820 q10,-50 26,-10 q12,-50 28,-4" fill="#1C1A2E" />
          </g>
          {ring(k1)}
          {ring(k2)}
        </Cam>
        <Kid who="leo" headOnly x={230} y={1700} s={1.4} t={t} expr="shock" stubble look={[lerp(0, 0.6, look), lerp(0, -1, look)]} tilt={lerp(0, 10, look)} />
        <Kid who="max" headOnly x={850} y={1700} s={1.4} t={t} expr="shock" beard look={[lerp(0, -0.6, look), lerp(0, -1, look)]} tilt={lerp(0, -10, look)} />
      </g>
    );
  },
  e2s13: (c) => {
    const { t } = c;
    const flap = Math.abs(Math.sin(t * 16));
    return (
      <g>
        <Sky sun={false} top="#7EC8FF" low="#D8F0FF" />
        {[0, 1, 2].map((i) => (
          <Cloud key={i} x={1400 - ((t * 900 + i * 600) % 1800)} y={380 + i * 520} s={1.2} />
        ))}
        <SpeedLines t={t} dir={-1} n={12} o={0.7} />
        <Cam z={lerp(1.0, 1.12, easeInOut(t / c.dur))} fy={900}>
          <Chicken x={560} y={1220 + Math.sin(t * 6) * 18} s={2.3} t={t} goggles mood="smug" flap={flap} look={[-0.6, 0]} flip />
        </Cam>
        {/* edge of the porthole */}
        <circle cx={540} cy={960} r={1060} fill="none" stroke="#9AA6B8" strokeWidth={260} />
        <circle cx={540} cy={960} r={930} fill="none" stroke={INK} strokeWidth={OUT} />
      </g>
    );
  },
};
