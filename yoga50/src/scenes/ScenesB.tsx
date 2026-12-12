import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Person, WALT, ROSA, DOC, extras, INK } from '../components/Person';
import { Bird } from '../components/Critters';
import { Cam, Svg, LivingBack, StudioBack, LabBack, Mat } from '../components/Env';
import { Rays } from '../components/Fx';
import { LegCutaway, DarkBG } from './Leg';
import { STAND, tree, treeArmsOut } from './poses';
import { StreetShot } from './ScenesA';
import { flail, walk, stepOff } from './poses';
import { CURB_X } from '../components/Env';
import { prog, lerp, ease, easeOut, pop, wobble, cutBlur } from '../lib/motion';
import { wordAt } from '../lib/time';

type P = { t: number };
const punch = (t: number, t0 = 0) => 1 + 0.07 * (1 - prog(t, t0, t0 + 0.35, easeOut));

export const Crowd: React.FC<{ t: number; zoom: number; fx: number; fy: number; blur?: number; roll?: number }> = ({ t, zoom, fx, fy, blur = 0, roll = 0 }) => {
  const people = [
    { x: 170, look: extras[0], s: 0.62, y: 1520 }, { x: 900, look: extras[1], s: 0.62, y: 1520 },
    { x: 370, look: ROSA, s: 0.74, y: 1640 }, { x: 720, look: extras[2], s: 0.74, y: 1640 },
    { x: 540, look: WALT, s: 0.9, y: 1800 },
  ];
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={zoom} fx={fx} fy={fy} blur={blur} roll={roll}>
        <StudioBack />
        <Rays t={t} from={[800, 100]} opacity={0.3} />
        <Svg>
          {people.map((p, i) => (
            <g key={i}>
              <Mat x={p.x} y={p.y} w={280 * p.s / 0.74} color={['#2fb5a5', '#7b5cc4', '#e06a5a', '#f2b733', '#2fb5a5'][i]} />
              <Person t={t} id={`p${i}`} x={p.x} y={p.y} s={p.s} look={p.look} pose={tree(t + i, 0.6)} expr="calm" rot={wobble(t, 1.5, i) * 1.5} />
            </g>
          ))}
          <Bird x={1000} y={1260} s={0.6} t={t} expr="happy" flip />
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const HookQ: React.FC<P> = ({ t }) => {
  const tEven = wordAt('hook', 'even');
  if (t < tEven) return <Crowd t={t} zoom={lerp(1.06, 1.22, prog(t, 0, tEven, ease))} fx={lerp(440, 640, prog(t, 0, tEven, ease))} fy={lerp(1000, 1080, prog(t, 0, tEven))} roll={lerp(-2.5, 2, prog(t, 0, tEven, ease))} />;
  const tToes = wordAt('hook', 'toes');
  const reach = prog(t, tEven + 0.1, tToes + 0.2, ease);
  const shake = reach > 0.9 ? Math.sin(t * 60) * 1.5 : 0;
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={lerp(1.1, 1.28, prog(t, tEven, tToes + 0.5)) * punch(t, tEven)} fx={lerp(640, 520, prog(t, tEven, tToes + 0.5, ease))} fy={1080} roll={lerp(2, -2, prog(t, tEven, tToes + 0.5))} blur={cutBlur(t, tEven)}>
        <LivingBack />
        <Rays t={t} from={[820, 300]} opacity={0.16} />
        <Svg>
          <Person t={t} id="walt-w" x={470} y={1600} s={1.0} look={{ ...WALT, band: '#e24a3b' }}
            pose={{ lean: 48 * reach + shake, armL: [-10 + 30 * reach, 10], armR: [10 - 40 * reach, -6], legL: [-24, 2], legR: [30, -4], headTilt: 8 * reach }}
            expr={reach > 0.6 ? 'strain' : 'neutral'} />
          {reach > 0.85 && [0, 1].map((i) => <path key={i} d={`M${740 + i * 50},${1030 + ((t * 300 + i * 80) % 160)} q10,18 0,28 q-10,-10 0,-28 z`} fill="#8fd3ff" stroke={INK} strokeWidth={4} />)}
          <Bird x={140} y={1010} s={0.9} t={t} expr={reach > 0.7 ? 'laugh' : 'look'} look={[1, 0.6]} />
          <g transform={`translate(560,${400}) scale(${pop(t, tToes)})`} opacity={1 - prog(t, tToes + 0.9, tToes + 1.1)}>
            <text x={0} y={0} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={140} fill="#ffd23b" stroke={INK} strokeWidth={8} paintOrder="stroke">?!</text>
          </g>
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Because: React.FC<P> = ({ t }) => {
  const tBend = wordAt('because', 'bending');
  const wag = Math.sin(t * 16) * 18;
  const look = prog(t, tBend - 0.5, tBend - 0.1, ease);
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={lerp(1.15, 1.32, look) * punch(t)} fx={lerp(620, 420, prog(t, 0, 1.0) * 0.3 + look * 0.7)} fy={lerp(1050, 820, look)} roll={lerp(-2, 1.5, look)}>
        <StudioBack poster />
        <Rays t={t} from={[800, 100]} opacity={0.25} />
        <Svg>
          <Mat x={620} y={1640} color="#7b5cc4" />
          <Person t={t} id="rosa-b" x={640} y={1640} s={1.0} look={ROSA} pose={{ armL: [-14, 8], armR: [118, 52 + wag], legL: [-4, 0], legR: [4, 0] }} expr="calm" talk={0} />
          <g transform={`translate(300,520) scale(${pop(t, tBend, 0.3)}) rotate(-6)`} opacity={t > tBend ? 1 : 0}>
            <path d="M-170,-190 L170,190 M170,-190 L-170,190" stroke={INK} strokeWidth={70} strokeLinecap="round" />
            <path d="M-170,-190 L170,190 M170,-190 L-170,190" stroke="#e8453c" strokeWidth={50} strokeLinecap="round" />
          </g>
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Tree: React.FC<P> = ({ t }) => {
  const tThose = wordAt('tree', 'those');
  const tFire = wordAt('tree', 'fire');
  const tTrain = wordAt('tree', 'training');
  if (t < tThose) {
    const steady = prog(t, 0.2, tThose, ease);
    const pose = steady < 0.5 ? treeArmsOut(t) : tree(t, 1 - steady);
    return (
      <AbsoluteFill>
        <Cam t={t} zoom={lerp(1.08, 1.24, steady) * punch(t)} fx={lerp(430, 600, steady)} fy={1060} roll={lerp(-3, 2, steady)}>
          <StudioBack />
          <Rays t={t} from={[800, 100]} opacity={0.28} />
          <Svg>
            <Mat x={540} y={1640} color="#2fb5a5" />
            <Person t={t} id="walt-t" x={540} y={1640} s={1.0} look={WALT} pose={pose} expr={steady < 0.5 ? 'worried' : 'calm'} rot={wobble(t, 2.5) * 6 * (1 - steady)} />
            <Bird x={900} y={1500} s={0.85} t={t} expr="look" flip look={[-1, -0.3]} />
          </Svg>
        </Cam>
      </AbsoluteFill>
    );
  }
  const lt = t - tThose;
  const rate = lt < tFire - tThose ? 0.9 : 0.32;
  const pulses = Array.from({ length: 10 }, (_, i) => ((lt - i * rate) / 0.55));
  const strength = prog(t, tTrain - 0.2, tTrain + 1.4, ease);
  const glow = 0.45 + 0.55 * prog(t, tFire, tFire + 0.6);
  const flash = t > tFire ? 0.5 + 0.5 * Math.abs(Math.sin(lt * 10)) : 0.6;
  return (
    <AbsoluteFill>
      <Cam t={t} roll={lerp(2, -1, strength)} px={lerp(40, -20, prog(t, tThose, tTrain + 1))} blur={cutBlur(t, tThose)} zoom={lerp(1.3, 1.12, prog(t, tThose, tTrain + 1.2)) * punch(t, tThose)} fx={560} fy={lerp(2330, 2150, strength)}>
        <DarkBG />
        <Svg h={3000}>
          <LegCutaway t={t} glow={glow * flash} pulses={pulses} pulseBright={0.7 + 0.3 * strength} />
          <Bird x={860} y={2180} s={0.85} t={t} expr={strength > 0.3 ? 'happy' : 'shock'} flip look={[-1, 0.4]} />
          {/* signal meter */}
          <g transform={`translate(150,${1720}) scale(${pop(t, tTrain - 0.15)})`}>
            <rect x={-70} y={-200} width={240} height={250} rx={30} fill="#0b1d2c" stroke={INK} strokeWidth={8} />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={-40 + i * 40} y={20 - 30 - i * 30} width={26} height={40 + i * 30} rx={6}
                fill={strength * 5 > i + 0.2 ? '#c8ff3d' : '#28465a'} stroke={INK} strokeWidth={4} />
            ))}
          </g>
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Study: React.FC<P> = ({ t }) => {
  const tSixty = wordAt('study', 'sixty');
  const tBal = wordAt('study', 'balance');
  const tMob = wordAt('study', 'mobility');
  const b1 = prog(t, tBal, tBal + 0.6, easeOut);
  const b2 = prog(t, tMob, tMob + 0.6, easeOut);
  const tY = wordAt('study', 'yoga');
  const close = t >= tY;
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={close ? lerp(1.42, 1.5, prog(t, tY, tY + 2)) * punch(t, tY) : lerp(1.08, 1.16, prog(t, 0, tY)) * punch(t)} fx={close ? lerp(720, 650, prog(t, tY, tY + 2)) : lerp(470, 600, prog(t, 0, tY, ease))} fy={close ? 820 : 1000} roll={close ? lerp(-1.5, 1.5, prog(t, tY, tY + 2)) : lerp(2, 0, prog(t, 0, tY))} blur={cutBlur(t, tY)}>
        <LabBack />
        <Svg>
          {/* whiteboard */}
          <g transform="translate(330,300)">
            <rect x={0} y={0} width={680} height={760} rx={14} fill="#fbfdff" stroke="#5f6c78" strokeWidth={18} />
            <text x={340} y={110} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={62} fill="#24476b">YOGA STUDIES</text>
            <g transform={`translate(340,190) scale(${pop(t, tSixty)})`}>
              <rect x={-150} y={-46} width={300} height={80} rx={40} fill="#ffcf3a" stroke={INK} strokeWidth={6} />
              <text x={0} y={18} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={44} fill={INK}>ADULTS 60+</text>
            </g>
            <line x1={70} y1={640} x2={620} y2={640} stroke="#24476b" strokeWidth={8} />
            {[[150, b1, 'BALANCE', '#2fb5a5'], [430, b2, 'MOBILITY', '#7b5cc4']].map(([x, b, label, c]) => (
              <g key={label as string}>
                <rect x={(x as number) - 10} y={640 - 110} width={60} height={110} fill="#c9d3dc" stroke={INK} strokeWidth={5} />
                <rect x={(x as number) + 60} y={640 - 110 - 230 * (b as number)} width={60} height={110 + 230 * (b as number)} fill={c as string} stroke={INK} strokeWidth={5} />
                <path d={`M${(x as number) + 90},${640 - 380 * (b as number) - 30} l-30,40 h60 z`} fill="#3ccf5e" stroke={INK} strokeWidth={5} opacity={b as number} />
                <text x={(x as number) + 55} y={700} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={34} fill="#24476b">{label as string}</text>
              </g>
            ))}
          </g>
          <Person t={t} id="doc" x={250} y={1640} s={1.0} look={DOC}
            pose={{ armL: [-14, 8], armR: [125 + Math.sin(t * 3) * 6, 20], legL: [-4, 0], legR: [4, 0], headTilt: 6 }}
            expr={b1 > 0.5 ? 'happy' : 'neutral'} pupil={[0.8, -0.4]} />
          <Bird x={900} y={1480} s={0.8} t={t} expr={b2 > 0.5 ? 'happy' : 'look'} flip look={[-1, -0.6]} />
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Stat: React.FC<P> = ({ t }) => {
  const tSixty = wordAt('stat', 'sixty');
  const tFalls = wordAt('stat', 'falls');
  const tNum = wordAt('stat', 'number');
  const hit = t - (tNum + 0.05);
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={lerp(1.45, 1.06, prog(t, 0, 1.0, ease)) * lerp(1, 1.1, prog(t, 1, 3.2)) * (hit > 0 ? 1 + 0.05 * Math.exp(-hit * 7) : 1)} fx={540} fy={lerp(780, 960, prog(t, 0, 1.0, ease))} roll={lerp(-12, 0, prog(t, 0, 1.0, ease))} shake={hit > 0 ? 0.6 * Math.exp(-hit * 6) : 0}>
        <Svg>
          <defs>
            <pattern id="wood" width="1080" height="160" patternUnits="userSpaceOnUse">
              <rect width="1080" height="160" fill="#8a5a33" /><path d="M0,40 Q270,20 540,50 T1080,40" stroke="#7a4d2a" strokeWidth={6} fill="none" /><path d="M0,110 Q300,130 600,100 T1080,120" stroke="#9b6a40" strokeWidth={6} fill="none" /><rect y="156" width="1080" height="4" fill="#5e3a1d" />
            </pattern>
          </defs>
          <rect width={1080} height={1920} fill="url(#wood)" />
          <g transform="translate(540,960) rotate(-3)">
            <rect x={-390} y={-560} width={780} height={1040} fill="rgba(0,0,0,0.3)" transform="translate(14,18)" />
            <rect x={-390} y={-560} width={780} height={1040} fill="#fbf7ee" stroke="#cfc6b4" strokeWidth={4} />
            <text x={0} y={-440} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={52} fill="#2a2a2a">CAUSES OF INJURY</text>
            <g opacity={prog(t, tSixty - 0.1, tSixty + 0.2)}>
              <text x={0} y={-370} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={40} fill="#5b6470">ADULTS 65+</text>
            </g>
            <line x1={-320} y1={-320} x2={320} y2={-320} stroke="#2a2a2a" strokeWidth={5} />
            <g opacity={prog(t, tFalls - 0.1, tFalls + 0.15)}>
              <rect x={-330} y={-270} width={660} height={110} rx={10} fill="#ffe9a8" />
              <text x={-290} y={-195} fontFamily="Montserrat" fontWeight={900} fontSize={60} fill="#2a2a2a">1</text>
              <text x={-220} y={-195} fontFamily="Montserrat" fontWeight={900} fontSize={60} fill="#2a2a2a">FALLS</text>
            </g>
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <text x={-290} y={-60 + i * 120} fontFamily="Montserrat" fontWeight={800} fontSize={48} fill="#9aa3ad">{i + 2}</text>
                <rect x={-220} y={-96 + i * 120} width={360 - i * 50} height={36} rx={18} fill="#d9dde2" />
              </g>
            ))}
            <text x={300} y={440} textAnchor="end" fontFamily="Montserrat" fontWeight={800} fontSize={26} fill="#8a919a">Source: CDC</text>
            {hit > 0 && (
              <g transform={`translate(170,-170) rotate(-14) scale(${lerp(1.8, 1, Math.min(1, hit / 0.12))})`} opacity={Math.min(1, hit / 0.08)}>
                <circle r={150} fill="none" stroke="#d8352a" strokeWidth={18} />
                <circle r={122} fill="none" stroke="#d8352a" strokeWidth={6} />
                <text x={0} y={52} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={150} fill="#d8352a">#1</text>
              </g>
            )}
          </g>
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Outro: React.FC<P> = ({ t }) => {
  const tTrain = wordAt('outro', 'training');
  const tStep = wordAt('outro', 'step');
  const tCurb = wordAt('outro', 'curb', 0, 't1');
  if (t < tTrain) return <Crowd t={t} roll={lerp(2, -2, prog(t, 0, tTrain))} zoom={lerp(1.06, 1.18, prog(t, 0, tTrain)) * punch(t)} fx={lerp(470, 610, prog(t, 0, tTrain))} fy={lerp(1010, 1060, prog(t, 0, tTrain))} />;
  if (t < tStep) {
    const k = (t - tTrain) / (tStep - tTrain);
    return <StreetShot t={t} rot={0} pose={walk(t)} expr="calm" zoom={lerp(1.12, 1.24, k) * punch(t, tTrain)} fx={lerp(300, CURB_X - 70, k) + 90} fy={1100} roll={lerp(2, -1, k)} birdPuff={0} birdExpr="look" walkX={lerp(300, CURB_X - 70, k)} blur={cutBlur(t, tTrain)} />;
  }
  // final beat: lands exactly on the hook's first frame so the video loops
  const k = prog(t, tStep, tCurb, ease);
  return (
    <StreetShot t={t} rot={lerp(0, 10, k)} pose={k < 0.6 ? stepOff(k / 0.6) : flail(0)} expr={k > 0.7 ? 'shock' : 'calm'} zoom={lerp(1.2, 1.4, k)} fx={lerp(540, 610, k)} fy={lerp(1060, 1020, k)} roll={lerp(0, -3, k)}
      birdPuff={0} birdExpr="look" />
  );
};
