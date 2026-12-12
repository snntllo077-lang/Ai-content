import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Person, WALT, INK, limbEnd } from '../components/Person';
import { Bird, Brain } from '../components/Critters';
import { Cam, Svg, StreetBack, StreetGround, GymBack, Dumbbell, CURB_X, SIDEWALK_Y, ROAD_Y } from '../components/Env';
import { Rays, Stars } from '../components/Fx';
import { LegCutaway, DarkBG, NERVE, along } from './Leg';
import { STAND, walk, flail, stepOff } from './poses';
import { prog, lerp, ease, easeIn, easeOut, pop, wobble, spring1, cutBlur } from '../lib/motion';
import { wordAt } from '../lib/time';

type P = { t: number };
const punch = (t: number, t0 = 0) => 1 + 0.07 * (1 - prog(t, t0, t0 + 0.35, easeOut));

/** Walt tipping over the curb: a single shot we reuse at the start (hook) and the end (loop). */
export const StreetShot: React.FC<{ t: number; rot: number; pose: ReturnType<typeof flail>; expr: any; zoom: number; fx: number; fy: number; birdPuff: number; birdExpr: any; shake?: number; walkX?: number; dust?: number; stars?: boolean; yOff?: number; blur?: number; roll?: number }> = ({
  t, rot, pose, expr, zoom, fx, fy, birdPuff, birdExpr, shake = 0, walkX, dust = 0, stars = false, yOff = 0, blur = 0, roll = 0,
}) => {
  const wx = walkX ?? CURB_X - 70;
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={zoom} fx={fx} fy={fy} shake={shake} blur={blur} roll={roll}>
        <StreetBack t={t} />
        <Rays t={t} from={[980, -300]} opacity={0.18} />
        <StreetGround />
        <Svg>
          <Bird x={150} y={1170} s={0.95} t={t} puff={birdPuff} expr={birdExpr} look={[1, 0.3]} />
          <Person t={t} id="walt-st" x={wx} y={SIDEWALK_Y + yOff} s={0.92} look={WALT} pose={pose} expr={expr} rot={rot} pivot={[-40, 0]} pupil={[0.6, 0.6]} shadow={rot < 30} />
          {dust > 0 && [0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={wx + 380 + (i - 2) * 90 * (0.5 + dust)} cy={ROAD_Y - 10 - dust * 40 * (1 + (i % 2))} r={40 + dust * 50} fill="#e8e1d6" opacity={(1 - dust) * 0.9} stroke={INK} strokeWidth={4 * (1 - dust)} />
          ))}
          {stars && <Stars x={wx + 520} y={ROAD_Y - 120} t={t} />}
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Threat: React.FC<P> = ({ t }) => (
  <StreetShot t={t} rot={10 + t * 4 + wobble(t, 2) * 1.5} pose={flail(t * 0.5)} expr="shock" zoom={lerp(1.28, 1.48, prog(t, 0, 1.7, ease))} fx={lerp(500, 640, prog(t, 0, 1.7, ease))} fy={1020} roll={lerp(-3, 1.5, prog(t, 0, 1.7, ease))}
    birdPuff={pop(t, 0.7, 0.5)} birdExpr={t > 0.7 ? 'shock' : 'look'} />
);

export const Cause: React.FC<P> = ({ t }) => {
  const tStep = wordAt('cause', 'step') - 0.05;
  const tWalk = 0;
  const tTiny = wordAt('cause', 'tiny');
  if (t < tStep) {
    // calm walk toward the curb, whistling
    const wx = lerp(330, 470, t / tStep);
    return <StreetShot t={t} rot={0} pose={walk(t)} expr="calm" zoom={lerp(1.12, 1.26, t / tStep) * punch(t)} fx={wx + 90} fy={1100} birdPuff={0} birdExpr="look" walkX={wx} roll={lerp(2, -1, t / tStep)} />;
  }
  const k = prog(t, tStep, tStep + 1.6, ease);
  // extreme close-up of the shoe going over the curb (the reference's "one tiny spike" shot)
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={lerp(3.0, 3.35, k) * punch(t, tStep)} fx={CURB_X + 30} px={lerp(-40, 25, k)} fy={1310} roll={lerp(-5, 0, k)} blur={cutBlur(t, tStep)}>
        <StreetBack t={t} />
        <StreetGround />
        <Svg>
          <Person t={t} id="walt-c" x={CURB_X - 70} y={SIDEWALK_Y} s={0.92} look={WALT} pose={stepOff(k)} expr="calm" />
          <Bird x={CURB_X + 190} y={1300} s={0.55 * pop(t, tTiny - 0.1)} t={t} puff={prog(t, tTiny + 0.05, tTiny + 0.3)} expr="shock" flip look={[-1, 0.3]} />
          <g opacity={prog(t, tTiny, tTiny + 0.15)}>
            <path d={`M${CURB_X + 40},1292 L${CURB_X + 40},1420`} stroke="#ffd23b" strokeWidth={5} strokeDasharray="10 8" />
            <path d={`M${CURB_X + 28},1300 L${CURB_X + 52},1300 M${CURB_X + 28},1412 L${CURB_X + 52},1412`} stroke="#ffd23b" strokeWidth={5} />
          </g>
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Gag: React.FC<P> = ({ t }) => {
  const curl = Math.sin(t * 7) * 0.5 + 0.5;
  const armA = 128;
  const armB = 40 - curl * 60;
  const hand = limbEnd(480, 1540, 1.05, [78, -235 + 10 - 125], armA, armB);
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={(1.02 + t * 0.08) * punch(t)} fx={lerp(650, 460, prog(t, 0, 1.1, ease))} fy={1000} roll={lerp(3, -2, prog(t, 0, 1.1, ease))}>
        <GymBack />
        <Rays t={t} from={[540, -200]} opacity={0.15} />
        <Svg>
          <Person t={t} id="walt-g" x={480} y={1540} s={1.05} look={{ ...WALT, band: '#e24a3b' }}
            pose={{ armL: [-40, 50], armR: [armA, armB], legL: [-22, 6], legR: [22, -6], drop: 10 }} expr="smug" />
          <Dumbbell x={hand[0]} y={hand[1]} s={0.74} rot={84 + curl * 8} />
          <g transform={`translate(780,620) rotate(${t * 120}) scale(${pop(t, 0.25)})`}>
            <path d="M0,-50 L12,-12 L50,0 L12,12 L0,50 L-12,12 L-50,0 L-12,-12 Z" fill="#fff6b0" stroke={INK} strokeWidth={5} />
          </g>
          <Bird x={850} y={1300} s={0.8} t={t} expr="shock" puff={0.2} flip look={[-1, -0.6]} />
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

/** Tall cross-section: leg at the bottom, brain at the top, joined by the nerve. */
export const SensorsScene: React.FC<P> = ({ t }) => {
  const tTiny = wordAt('sensors', 'tiny');
  const tBrain = wordAt('sensors', 'brain');
  const tExact = wordAt('sensors', 'exactly');
  const reveal = prog(t, 0.1, 0.9, ease);
  const sensorsOn = prog(t, tTiny, tTiny + 0.8, (x) => x) * 9.5;
  const pan = prog(t, tBrain - 0.35, tBrain + 0.35, ease);
  const fy = lerp(2420, 760, pan);
  const zoom = lerp(1.25, 1.0, pan) * punch(t);
  const pulses = [0, 0.18, 0.36].map((d) => (t - tBrain + 0.45 - d) / 0.7);
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={zoom} fx={lerp(600, 540, pan)} fy={fy} roll={lerp(-2, 2, pan)}>
        <DarkBG />
        <Svg h={3000}>
          <LegCutaway t={t} reveal={reveal} sensorsOn={sensorsOn} pulses={pulses} />
          <Brain x={540} y={560} s={1.05} t={t} expr={t > tBrain + 0.2 ? 'alert' : 'calm'} glow={prog(t, tBrain + 0.25, tBrain + 0.5) * (1 - prog(t, tExact + 0.8, tExact + 1.2))} />
          <g transform={`translate(830,300) scale(${pop(t, tExact)})`}>
            <path d="M-150,0 C-170,-90 -60,-130 0,-100 C60,-140 170,-90 150,0 C180,80 60,120 0,90 C-60,120 -180,80 -150,0 Z" fill="#fff" stroke={INK} strokeWidth={7} />
            <path d="M-50,30 Q-60,-30 -20,-40 Q10,-44 14,-10 Q16,20 60,26 Q80,34 60,48 L-40,48 Q-54,44 -50,30 Z" fill="#f0c29d" stroke={INK} strokeWidth={5} />
            <path d="M40,-70 a26,26 0 1 1 1,0 Z M40,-44 L40,-10" fill="#e8453c" stroke={INK} strokeWidth={5} />
            <circle cx={40} cy={-70} r={9} fill="#fff" />
          </g>
          <Bird x={860} y={2240} s={0.8} t={t} expr={t > tTiny ? 'shock' : 'look'} puff={0} flip look={[-1, 0.4]} />
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Fade: React.FC<P> = ({ t }) => {
  const tFifty = wordAt('fade', 'fifty');
  const tFade = wordAt('fade', 'fade');
  const tThose = wordAt('fade', 'those');
  const dim = prog(t, tThose, tFade + 0.5, ease);
  const flick = dim > 0.2 && dim < 0.98 ? (Math.sin(t * 40) > 0.3 ? 0.6 : 1) : 1;
  const glow = (1 - dim * 0.82) * flick;
  const pulses = [0, 0.5, 1.0, 1.5].map((d) => ((t - d) / lerp(0.6, 2.2, dim)) % 1.6);
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={lerp(1.32, 1.5, prog(t, 0, 2.3)) * punch(t)} fx={lerp(620, 520, prog(t, 0, 2.3))} fy={2300} roll={lerp(1.5, -1.5, prog(t, 0, 2.3))}>
        <DarkBG />
        <Svg h={3000}>
          <LegCutaway t={t} glow={glow} pulses={pulses} pulseBright={1 - dim * 0.75} />
          <g transform={`translate(330,1990) rotate(-10) scale(${pop(t, tFifty) * (1 - prog(t, tThose + 0.6, tThose + 0.9))})`}>
            <circle r={110} fill="#ffcf3a" stroke={INK} strokeWidth={9} />
            <circle r={88} fill="none" stroke="#e0a51c" strokeWidth={6} strokeDasharray="14 10" />
            <text x={0} y={30} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={92} fill={INK}>50+</text>
          </g>
          <Bird x={850} y={2200} s={0.85} t={t} expr={dim > 0.3 ? 'worried' : 'look'} flip look={[-1, 0.5]} />
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Late: React.FC<P> = ({ t }) => {
  const tThe = wordAt('late', 'the', 1);
  if (t < tThe) {
    const k = prog(t, 0, tThe * 0.7, easeIn);
    return (
      <AbsoluteFill>
        <Cam t={t} zoom={2.6 * punch(t)} fx={CURB_X + 90} px={lerp(-25, 30, k)} fy={1330} roll={lerp(-4, 0, k)} shake={k >= 1 ? 0.25 * (1 - prog(t, tThe * 0.7, tThe * 0.7 + 0.3)) : 0}>
          <StreetBack t={t} />
          <StreetGround />
          <Svg>
            <Person t={t} id="walt-l" x={CURB_X - 70} y={SIDEWALK_Y} s={0.92} look={WALT} pose={stepOff(1 + k * 0.25)} expr="calm" rot={k * 6} pivot={[-40, 0]} />
            {k >= 1 && [0, 1, 2].map((i) => <circle key={i} cx={CURB_X + 110 + (i - 1) * 40} cy={ROAD_Y - 5} r={16 + prog(t, tThe * 0.7, tThe) * 30} fill="#ddd5c9" opacity={1 - prog(t, tThe * 0.7, tThe)} />)}
          </Svg>
        </Cam>
      </AbsoluteFill>
    );
  }
  const lt = t - tThe;
  const pk = Math.min(1, lt / 1.6);
  const [px, py] = along([[540, 1900], [540, 1300], [540, 1050]], pk);
  return (
    <AbsoluteFill>
      <Cam t={t} zoom={(1.0 + lt * 0.07) * punch(t, tThe)} fx={540} fy={960} py={lerp(60, -20, prog(lt, 0, 1.6))} roll={lerp(0, 4, prog(lt, 0, 1.8))} blur={cutBlur(t, tThe)}>
        <DarkBG h={1920} />
        <Svg>
          <path d="M540,1920 L540,1050" stroke={INK} strokeWidth={20} />
          <path d="M540,1920 L540,1050" stroke="#a8673a" strokeWidth={11} />
          <circle cx={px} cy={py} r={40} fill="#ff9a3a" opacity={0.35} />
          <circle cx={px} cy={py} r={10} fill="#ffd8a0" opacity={0.7} />
          <Brain x={540} y={820} s={1.05} t={t} expr={pk > 0.5 ? 'late' : 'calm'} watch={prog(lt, 0.2, 0.6)} />
          <g opacity={prog(lt, 0.5, 0.8)}>
            <text x={810} y={560} fontFamily="Montserrat" fontWeight={900} fontSize={64} fill="#ff6b5a" stroke={INK} strokeWidth={4} transform="rotate(10,810,560)">TICK</text>
            <text x={150} y={500} fontFamily="Montserrat" fontWeight={900} fontSize={54} fill="#ff6b5a" stroke={INK} strokeWidth={4} opacity={prog(lt, 1.0, 1.2)} transform="rotate(-10,150,500)">TOCK</text>
          </g>
        </Svg>
      </Cam>
    </AbsoluteFill>
  );
};

export const Fall: React.FC<P> = ({ t }) => {
  const tTips = wordAt('fall', 'tips');
  const tOver = wordAt('fall', 'over', 0, 't1');
  const k = prog(t, tTips - 0.25, tOver - 0.1, easeIn);
  const hit = t - (tOver - 0.1);
  const bounce = hit > 0 ? Math.exp(-hit * 8) * Math.sin(hit * 30) * 4 : 0;
  return (
    <StreetShot t={t} rot={lerp(20, 84, k) - bounce} pose={k < 1 ? flail(t, 1.4) : { ...flail(0.3), armL: [-100, -20], armR: [100, 20] }} expr={hit > 0 ? 'pain' : 'shock'}
      zoom={lerp(1.18, 1.05, k) * (hit > 0 ? 1 + 0.06 * Math.exp(-hit * 6) : 1)} fx={lerp(590, 720, k)} fy={1120} roll={lerp(0, -7, k)} birdPuff={hit > 0 ? 1 : 0.3} birdExpr="shock"
      shake={hit > 0 ? Math.exp(-hit * 5) : 0} yOff={k * k * 64} dust={hit > 0 ? Math.min(1, hit * 1.6) : 0} stars={hit > 0.15} />
  );
};
