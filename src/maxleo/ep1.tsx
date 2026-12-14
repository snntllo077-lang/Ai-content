import React from 'react';
import { Chicken, Kid, Sandwich, Shadow } from './chars';
import { Cam, Ctx, easeInOut, easeOut, hop, lerp, pop, prog, wob, Wash } from './kit';
import { INK, OUT, P } from './palette';
import { Burst, Debris, Door, Feathers, Plane, PlaneIcon, Smoke, ThoughtBubble, ToiletSeat, WashingMachine } from './props';
import { Coop, Fence, Garage, Ground, Hills, House, Sky, st as S } from './world';

// ---------------------------------------------------------------- top-down build (shots 4–7)
const Concrete: React.FC = () => (
  <g>
    <rect x={-600} y={-600} width={2280} height={3120} fill="#A9B0BE" />
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d={`M-600,${-600 + i * 300} L1680,${-600 + i * 300}`} stroke="#949BAA" strokeWidth={6} />
    ))}
    {Array.from({ length: 9 }, (_, i) => (
      <path key={`v${i}`} d={`M${-600 + i * 300},-600 L${-600 + i * 300},2520`} stroke="#949BAA" strokeWidth={6} />
    ))}
    <circle cx={180} cy={1500} r={60} fill="#8C93A3" opacity={0.5} />
    <path d="M820,300 l60,30 l-20,40" stroke="#8C93A3" strokeWidth={6} fill="none" />
  </g>
);

const Frame: React.FC = () => (
  <g>
    <ellipse cx={540} cy={1000} rx={260} ry={560} fill="#000" opacity={0.12} />
    {/* rails */}
    <path d="M400,560 L440,1500 M680,560 L640,1500" stroke={INK} strokeWidth={50} strokeLinecap="round" />
    <path d="M400,560 L440,1500 M680,560 L640,1500" stroke={P.wood} strokeWidth={36} strokeLinecap="round" />
    {[600, 760, 920, 1080, 1240, 1400].map((y, i) => {
      const inset = (y - 560) * 0.042;
      return (
        <g key={y}>
          <rect x={380 + inset} y={y - 18} width={320 - inset * 2} height={36} rx={6} fill={i % 2 ? P.wood : '#C98D55'} {...S} />
          <circle cx={404 + inset} cy={y} r={5} fill={INK} />
          <circle cx={676 - inset} cy={y} r={5} fill={INK} />
        </g>
      );
    })}
    {/* tail plank */}
    <rect x={480} y={1480} width={120} height={160} rx={8} fill="url(#gWood)" {...S} />
  </g>
);

const TopBuild: React.FC<{ c: Ctx; stage: number }> = ({ c, stage }) => {
  const { t } = c;
  // machine falls from the camera
  const mT = stage === 5 ? c.cue('pop') : -10;
  const mk = stage > 5 ? 1 : stage === 5 ? easeOut(prog(t, mT - 0.25, mT)) : 0;
  const squash = stage === 5 ? wob(t, mT, 30, 8) * 0.12 : 0;
  const doorL = stage > 6 ? 1 : stage === 6 ? easeOut(prog(t, c.cue('pop') - 0.22, c.cue('pop'))) : 0;
  const doorR = stage > 6 ? 1 : stage === 6 ? easeOut(prog(t, c.cue('pop2') - 0.22, c.cue('pop2'))) : 0;
  const seat = stage === 7 ? pop(t, c.cue('pop'), 0.35) : 0;
  return (
    <g>
      <Concrete />
      <Frame />
      {(doorL > 0 || stage > 6) && (
        <g transform={`translate(${lerp(-400, 290, doorL)},960) rotate(${lerp(-40, -4, doorL)})`}>
          <g transform="rotate(90)"><Door w={150} h={380} /></g>
        </g>
      )}
      {(doorR > 0 || stage > 6) && (
        <g transform={`translate(${lerp(1480, 790, doorR)},960) rotate(${lerp(40, 4, doorR)})`}>
          <g transform="rotate(-90)"><Door w={150} h={380} color="#E8735A" /></g>
        </g>
      )}
      {mk > 0 && (
        <g transform={`translate(540,${470}) scale(${lerp(2.6, 1, mk) * (1 + squash)},${lerp(2.6, 1, mk) * (1 - squash)})`} opacity={clamp01(mk * 3)}>
          <rect x={-130} y={-130} width={260} height={260} rx={20} fill="url(#gMetal)" {...S} />
          <circle r={86} fill="#9AA6B8" {...S} />
          <circle r={64} fill="#7FC8F5" {...S} strokeWidth={5} />
          <circle cx={90} cy={-100} r={10} fill={P.red} {...S} strokeWidth={4} />
        </g>
      )}
      {stage === 5 && t > mT && <Smoke x={540} y={560} t={t} t0={mT} n={6} dir={1} />}
      {seat > 0 && (
        <g transform={`translate(540,900) scale(${seat * 1.3})`}>
          <ToiletSeat />
        </g>
      )}
      {stage === 7 && t > c.cue('pop') + 0.3 && <g transform={`translate(540,900) rotate(${wob(t, c.cue('pop') + 0.3, 20, 3) * 25})`}><ToiletSeat s={1.3} /></g>}
    </g>
  );
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// ---------------------------------------------------------------- shots
export const EP1: Record<string, (c: Ctx) => React.ReactNode> = {
  e1s1: (c) => {
    const { t } = c;
    const z = lerp(1.0, 1.07, easeInOut(t / c.dur));
    return (
      <Cam z={z} fy={1100}>
        <Garage />
        <Shadow x={350} y={1600} w={200} />
        <Shadow x={740} y={1600} w={200} />
        <g transform={`translate(0,${hop(t, c.w('Max'), 70)})`}>
          <Kid who="max" x={350} y={1600} s={1.25} t={t} expr="grin" armR={t > c.w('Max') ? 130 + Math.sin(t * 14) * 18 : 10} />
        </g>
        <g transform={`translate(0,${hop(t, c.w('Leo'), 70)})`}>
          <Kid who="leo" x={740} y={1600} s={1.25} t={t} expr="smile" sandwich armR={40} look={[-0.6, 0]} />
        </g>
      </Cam>
    );
  },
  e1s2: (c) => {
    const { t } = c;
    const k = prog(t, c.cue('pop') - 0.15, c.cue('pop') + 0.25);
    return (
      <g>
        <Cam z={1.7} fy={900} x={0}>
          <Garage />
        </Cam>
        <Wash o={0.25} />
        <Cam z={lerp(1.0, 1.04, t / c.dur)}>
          <Kid who="max" x={540} y={2020} s={2.3} t={t} expr="dream" tilt={-4} look={[0.4, -1]} />
          <ThoughtBubble x={560} y={400} k={k} from={[430, 640]}>
            <g transform={`translate(0,${Math.sin(t * 5) * 12}) rotate(${-8 + Math.sin(t * 3) * 6})`}>
              <PlaneIcon s={1.3} />
            </g>
          </ThoughtBubble>
        </Cam>
      </g>
    );
  },
  e1s3: (c) => {
    const { t } = c;
    const k = prog(t, c.cue('pop') - 0.15, c.cue('pop') + 0.25);
    return (
      <g>
        <Cam z={1.7} fy={900} x={-200}>
          <Garage />
        </Cam>
        <Wash o={0.25} />
        <Cam z={lerp(1.0, 1.04, t / c.dur)}>
          <Kid who="leo" x={540} y={2020} s={2.3} t={t} expr="dream" tilt={4} />
          <ThoughtBubble x={520} y={400} k={k} from={[650, 640]}>
            <g transform={`rotate(${Math.sin(t * 4) * 5}) scale(${1 + Math.sin(t * 8) * 0.04})`}>
              <Sandwich s={2.4} />
            </g>
          </ThoughtBubble>
        </Cam>
      </g>
    );
  },
  e1s4: (c) => {
    const k = easeOut(c.t / c.dur);
    return (
      <Cam z={lerp(1.35, 1.0, k)} rot={lerp(10, 0, k)}>
        <TopBuild c={c} stage={4} />
      </Cam>
    );
  },
  e1s5: (c) => (
    <Cam z={1} x={wob(c.t, c.cue('pop'), 40, 9) * 12}>
      <TopBuild c={c} stage={5} />
    </Cam>
  ),
  e1s6: (c) => (
    <Cam z={1}>
      <TopBuild c={c} stage={6} />
    </Cam>
  ),
  e1s7: (c) => (
    <Cam z={lerp(1, 1.12, easeInOut(c.t / c.dur))} fy={900}>
      <TopBuild c={c} stage={7} />
    </Cam>
  ),
  e1s8: (c) => {
    const { t } = c;
    const tremble = Math.sin(t * 60) * 4;
    return (
      <g>
        <Cam z={1.5} fy={1000} x={160}>
          <Garage />
          <Plane x={560} y={1330} s={0.9} t={t} />
        </Cam>
        <Wash o={0.3} />
        <Kid who="leo" x={540} y={2020} s={2.3} t={t} expr="worried" talk={c.talk} look={[0.6, 0]} armR={70} holdR={<g transform={`translate(${tremble},0) rotate(${tremble * 2})`}><Sandwich s={1.1} /></g>} />
        <path d={`M${320},${760 + ((t * 120) % 60)} q-18,30 0,40 q18,-10 0,-40Z`} fill="#8FD3FF" stroke={INK} strokeWidth={4} />
      </g>
    );
  },
  e1s9: (c) => {
    const { t } = c;
    const g = c.cue('gleam');
    const sp = pop(t, g, 0.25) * (1 - prog(t, g + 0.4, g + 0.7));
    return (
      <g>
        <Cam z={1.5} fy={1000} x={-160}>
          <Garage />
          <Plane x={560} y={1330} s={0.9} t={t} />
        </Cam>
        <Wash o={0.3} />
        <Kid who="max" x={540} y={2020} s={2.3} t={t} expr="calm" talk={c.talk} look={[-0.3, 0]} armR={110} holdR={<path d="M-10,-30 l0,-50" stroke={INK} strokeWidth={22} strokeLinecap="round" />} />
        {sp > 0 && (
          <g transform={`translate(${540 + 38 * 2.3 + 30},${2020 - 440 * 2.3 - 30}) scale(${sp}) rotate(${t * 90})`}>
            <path d="M0,-60 L14,-14 L60,0 L14,14 L0,60 L-14,14 L-60,0 L-14,-14Z" fill={P.white} stroke={INK} strokeWidth={4} />
          </g>
        )}
      </g>
    );
  },
  e1s10: (c) => {
    const { t } = c;
    const st0 = c.cue('start');
    if (t < st0 - 0.15) {
      const flip = easeOut(prog(t, 0.05, 0.35));
      return (
        <Cam z={lerp(1.1, 1.0, t / st0)}>
          <rect width={1080} height={1920} fill={P.wall} />
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M${i * 120},0 L${i * 120},1920`} stroke={P.wallS} strokeWidth={6} />
          ))}
          <circle cx={540} cy={420} r={16} fill={INK} />
          <g transform={`translate(540,960) rotate(${-3 + wob(t, 0.1, 12, 4) * 4})`}>
            <rect x={-300} y={-440} width={600} height={760} rx={16} fill={P.paper} {...S} />
            <rect x={-300} y={-440} width={600} height={170} rx={16} fill={P.red} {...S} />
            <text x={0} y={-330} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={92} fill={P.white}>FRIDAY</text>
            <g transform={`scale(1,${flip})`}>
              <text x={0} y={140} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={400} fill={INK}>13</text>
            </g>
            <ellipse cx={0} cy={20} rx={250} ry={190} fill="none" stroke={P.red} strokeWidth={14} opacity={prog(t, 0.4, 0.6)} strokeDasharray="1600" strokeDashoffset={1600 * (1 - prog(t, 0.4, 0.8))} />
          </g>
        </Cam>
      );
    }
    const eng = prog(t, st0, st0 + 0.3);
    return (
      <Cam z={1.25} fy={1250} x={wob(t, st0, 50, 2) * 10}>
        <Garage />
        <Shadow x={540} y={1460} w={420} />
        <Plane x={520} y={1380} s={1.05} t={t} engine={eng} crew={<CrewHeads t={t} y={-140} expr="grin" exprL="worried" />} />
        <Smoke x={210} y={1300} t={t} t0={st0} n={8} dark dir={-1} />
      </Cam>
    );
  },
  e1s11: (c) => {
    const { t } = c;
    return (
      <Cam z={1.25} fy={1250} x={Math.sin(t * 47) * 12} y={Math.sin(t * 61) * 10}>
        <Garage />
        <Shadow x={540} y={1460} w={420} />
        <Plane x={520} y={1380 - Math.abs(Math.sin(t * 9)) * 14} s={1.05} t={t} engine={1} wheels={2} crew={<CrewHeads t={t} y={-140} expr="determined" exprL="shock" shake />} />
        <Smoke x={210} y={1300} t={t} t0={-1} n={9} dark dir={-1} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={300 + i * 250} cy={1480 + Math.sin(t * 30 + i) * 6} r={30 + ((t * 3 + i) % 1) * 30} fill="#C8CDD8" opacity={1 - ((t * 3 + i) % 1)} />
        ))}
      </Cam>
    );
  },
  e1s12: (c) => {
    const { t } = c;
    const z = lerp(2.4, 1.0, easeInOut(prog(t, 0, 0.9)));
    const m = c.cue('move');
    const tilt = t < m ? Math.sin(t * 40) * 0.6 : lerp(0, 5, easeOut(prog(t, m, m + 0.4))) + wob(t, m, 22, 4) * 3;
    return (
      <Cam z={z} fx={650} fy={1330} x={0} y={Math.sin(t * 50) * 4}>
        <Sky />
        <Hills y={1360} />
        <Ground y={1360} />
        <g transform="translate(560,1360)">
          <House tilt={tilt} />
        </g>
        <Smoke x={760} y={1150} t={t} t0={-0.5} n={8} dark dir={1} />
        <g transform="translate(960,1460) scale(0.6)">
          <Coop />
        </g>
        <Fence y={1700} x0={-100} x1={360} />
      </Cam>
    );
  },
  e1s13: (c) => {
    const { t } = c;
    const hit = c.cue('hit');
    const px = t < hit ? lerp(-260, 700, easeInOut(prog(t, 0, hit))) : 700 + easeOut(prog(t, hit, hit + 0.2)) * 30;
    const after = t > hit;
    return (
      <Cam z={1.1} fy={1180} x={wob(t, hit, 45, 5) * 30} y={wob(t, hit, 39, 5) * 20}>
        <Sky sunY={500} />
        <Hills y={1300} />
        <Ground y={1300} />
        <Fence y={1340} />
        <g transform={`translate(860,1560) scale(0.95) rotate(${after ? 6 : 0})`}>
          <Coop broken={after ? 1 : 0} />
        </g>
        <Shadow x={px} y={1690} w={360} />
        <Plane x={px} y={1600} s={0.85} t={t} engine={after ? 0.2 : 0.7} wheels={after ? 0 : 3} rot={after ? -8 : 0} crew={<CrewHeads t={t} y={-140} expr={after ? 'shock' : 'grin'} exprL={after ? 'shock' : 'worried'} />} />
        {!after && <Smoke x={px - 300} y={1560} t={t} t0={-1} n={6} dir={-1} />}
        <Debris x={860} y={1450} t={t} t0={hit} n={12} color="#D45A3A" />
        <Feathers x={860} y={1400} t={t} t0={hit} n={22} />
        <Burst x={820} y={1300} t={t} t0={hit} text="BAM!" r={230} />
        {after &&
          [0, 1, 2].map((i) => (
            <Chicken key={i} x={860 + (i - 1) * 260 + (t - hit) * (i - 1) * 500} y={1700 + hop(t, hit + i * 0.1, 160, 0.5)} s={0.5} t={t} run={1} flip={i === 0} mood="shock" flap={Math.abs(Math.sin(t * 20))} />
          ))}
      </Cam>
    );
  },
  e1s14: (c) => {
    const { t } = c;
    const z = lerp(1, 1.12, easeInOut(t / c.dur));
    const ck = c.cue('cluck');
    return (
      <g>
        <defs>
          <radialGradient id="gStare" cx="0.5" cy="0.5" r="0.7">
            <stop offset="0" stopColor="#FFD86B" />
            <stop offset="1" stopColor="#E85A3A" />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#gStare)" />
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d={`M540,960 L${540 + Math.cos((i / 18) * Math.PI * 2) * 1600},${960 + Math.sin((i / 18) * Math.PI * 2) * 1600}`} stroke="#FFFFFF" strokeOpacity={0.12} strokeWidth={60} />
        ))}
        <Cam z={z}>
          <Kid who="max" headOnly x={250} y={900} s={2.2} t={t} expr="shock" look={[1, 0]} />
          <g transform="translate(250,620) rotate(25)">
            <path d="M0,-34 Q20,0 0,34 Q-20,0 0,-34Z" fill={P.chick} stroke={INK} strokeWidth={4} />
          </g>
          <Chicken x={1080} y={1420} s={2.4} t={t} flip mood="angry" peck={hop(t, ck, -0.5, 0.3)} open={t > ck && t < ck + 0.25 ? 1 : 0} look={[1, 0]} />
        </Cam>
      </g>
    );
  },
  e1s15: (c) => {
    const { t } = c;
    const z = lerp(1, 1.35, easeInOut(t / c.dur));
    return (
      <g>
        <rect width={1080} height={1920} fill="#2A1F3D" />
        <Cam z={z} fx={540} fy={950}>
          <Chicken x={-15} y={2855} s={7.5} t={t * 0.2} flip={false} mood="angry" look={[1, 0.1]} />
        </Cam>
        <rect width={1080} height={1920} fill="url(#gVignette)" />
      </g>
    );
  },
};

export const CrewHeads: React.FC<{ t: number; y: number; expr: any; exprL?: any; shake?: boolean; beard?: boolean; talkMax?: number }> = ({ t, y, expr, exprL, shake, beard, talkMax = 0 }) => {
  const j = shake ? Math.sin(t * 55) * 6 : 0;
  return (
    <g>
      <Kid who="leo" headOnly x={-170} y={y + j} s={0.62} t={t} expr={exprL ?? expr} look={[0.8, 0]} />
      <Kid who="max" headOnly x={-20} y={y - j} s={0.62} t={t} expr={expr} look={[1, 0]} beard={beard} talk={talkMax} />
    </g>
  );
};
