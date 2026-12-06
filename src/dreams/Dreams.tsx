import React from 'react';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { ensureFonts } from '../components/Fonts';
import { FONT } from '../lib/brand';
import WORDS from './words.json';

// "Why you can't remember your dreams" — 1080×1920, 30 fps, 45 s.
// Every cue is pinned to a word time in the ElevenLabs voice track (words.json, seconds).
export const D_FPS = 30;
export const D_W = 1080;
export const D_H = 1920;
export const D_FRAMES = 45 * D_FPS;
const OFF = 0.4; // voice starts 0.4 s into the video

const C = {
  bgTop: '#060A1C',
  bgLow: '#13204A',
  ink: '#F3F0FF',
  dim: '#8C97C7',
  moon: '#FFE6A8',
  accent: '#FFD36B',
  cyan: '#6FE3FF',
  red: '#FF5D73',
  green: '#6CF0A8',
  panel: 'rgba(255,255,255,0.06)',
  line: 'rgba(255,255,255,0.18)',
};

type W = { w: string; s: number; e: number };
const words = WORDS as W[];

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const rise = (t: number, a: number, d = 0.45) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: ease });
const fall = (t: number, a: number, d = 0.3) => 1 - interpolate(t, [a, a + d], [0, 1], { ...cl, easing: Easing.in(Easing.quad) });
const pop = (t: number, a: number) => {
  const p = rise(t, a, 0.5);
  return { opacity: p, transform: `translateY(${(1 - p) * 40}px) scale(${0.9 + 0.1 * p})` };
};
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

const useT = () => useCurrentFrame() / D_FPS - OFF;

// ---------- shared pieces ----------
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: rnd(i) * D_W, y: rnd(i + 500) * D_H * 0.85, r: 1 + rnd(i + 900) * 2.2, ph: rnd(i + 1300) * 6.28 }));

const Sky: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.bgTop} 0%, ${C.bgLow} 100%)` }}>
    <svg width={D_W} height={D_H} style={{ position: 'absolute' }}>
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.3 + s.ph))} />
      ))}
    </svg>
  </AbsoluteFill>
);

const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  if (t < from - 0.3 || t > to + 0.35) return null;
  const o = rise(t, from - 0.3, 0.3) * fall(t, to, 0.3);
  const z = mix(0.97, 1, rise(t, from - 0.3, 0.5)) * mix(1, 1.04, interpolate(t, [to, to + 0.3], [0, 1], cl));
  return <AbsoluteFill style={{ opacity: o, transform: `scale(${z})` }}>{children}</AbsoluteFill>;
};

const Txt: React.FC<{ size: number; color?: string; weight?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ size, color = C.ink, weight = 900, style, children }) => (
  <div style={{ fontFamily: FONT, fontWeight: weight, fontSize: size, color, lineHeight: 1.05, textAlign: 'center', letterSpacing: -0.5, ...style }}>{children}</div>
);

const Chip: React.FC<{ t: number; at: number; n: string; label: string }> = ({ t, at, n, label }) => (
  <div style={{ position: 'absolute', top: 250, width: '100%', display: 'flex', justifyContent: 'center', ...pop(t, at) }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '14px 30px', borderRadius: 60, background: C.panel, border: `2px solid ${C.line}` }}>
      <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: C.accent }}>{n}</span>
      <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 40, color: C.ink, letterSpacing: 4 }}>{label}</span>
    </div>
  </div>
);

const Center: React.FC<{ top: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ top, children, style }) => (
  <div style={{ position: 'absolute', top, left: 0, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', ...style }}>{children}</div>
);

// ---------- 1. hook ----------
const Cloud: React.FC<{ fill: string }> = ({ fill }) => (
  <path d="M120 300 C40 300 30 200 110 190 C100 110 210 80 260 140 C290 60 430 60 450 160 C540 150 570 260 490 300 Z" fill={fill} />
);

const Hook: React.FC<{ t: number }> = ({ t }) => {
  const hrs = interpolate(t, [1.0, 2.6], [0, 2], { ...cl, easing: ease });
  const gone = rise(t, 4.4, 1.6);
  const why = rise(t, 6.35, 0.35);
  return (
    <>
      {/* moon */}
      <svg width={D_W} height={600} style={{ position: 'absolute', top: 120, opacity: rise(t, -0.4, 0.8) }}>
        <defs>
          <radialGradient id="mg">
            <stop offset="0%" stopColor={C.moon} stopOpacity={0.35} />
            <stop offset="100%" stopColor={C.moon} stopOpacity={0} />
          </radialGradient>
          <mask id="crescent">
            <rect width={D_W} height={600} fill="#fff" />
            <circle cx={600} cy={190} r={110} fill="#000" />
          </mask>
        </defs>
        <circle cx={540} cy={230} r={230} fill="url(#mg)" />
        <circle cx={540} cy={230} r={130} fill={C.moon} mask="url(#crescent)" />
        {/* zzz */}
        {[0, 1, 2].map((i) => {
          const p = ((t * 0.5 + i / 3) % 1 + 1) % 1;
          return (
            <text key={i} x={700 + p * 120} y={140 - p * 120} fontFamily={FONT} fontWeight={900} fontSize={34 + p * 24} fill={C.ink} opacity={Math.sin(p * Math.PI) * 0.8}>
              z
            </text>
          );
        })}
      </svg>
      {/* dream cloud with the 2-hour counter */}
      <div style={{ position: 'absolute', top: 640, left: 0, width: '100%', display: 'flex', justifyContent: 'center', ...pop(t, 0.8) }}>
        <div style={{ position: 'relative', width: 600, height: 380, filter: `blur(${gone * 26}px)`, opacity: 1 - gone * 0.9, transform: `scale(${1 + gone * 0.25})` }}>
          <svg width={600} height={380} style={{ position: 'absolute' }}>
            <Cloud fill="rgba(255,255,255,0.10)" />
          </svg>
          <div style={{ position: 'absolute', top: 120, width: 600 }}>
            <Txt size={120} color={C.accent}>
              ≈{hrs.toFixed(1).replace('.0', '')} HRS
            </Txt>
            <Txt size={40} color={C.ink} weight={800} style={{ marginTop: 10, letterSpacing: 6 }}>
              OF DREAMS
            </Txt>
          </div>
        </div>
      </div>
      {/* by breakfast → gone */}
      <Center top={1100} style={{ ...pop(t, 3.15), opacity: pop(t, 3.15).opacity * fall(t, 6.2, 0.2) }}>
        <Txt size={44} color={C.dim} weight={800} style={{ letterSpacing: 6 }}>
          BY BREAKFAST
        </Txt>
      </Center>
      <Center top={1170} style={{ ...pop(t, 5.5), opacity: pop(t, 5.5).opacity * fall(t, 6.2, 0.2) }}>
        <Txt size={110} color={C.red}>
          GONE.
        </Txt>
      </Center>
      {/* WHY? */}
      <Center top={760} style={{ opacity: why, transform: `scale(${mix(1.6, 1, why)})` }}>
        <Txt size={260} color={C.ink}>
          WHY?
        </Txt>
      </Center>
    </>
  );
};

// ---------- 2. chemistry ----------
const Lock: React.FC<{ open: number; color: string }> = ({ open, color }) => (
  <svg width={90} height={110} viewBox="0 0 90 110">
    <path d={`M22 50 V32 a23 23 0 0 1 46 0 V${mix(50, 30, open)}`} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" transform={`translate(0 ${-open * 14})`} />
    <rect x={10} y={48} width={70} height={56} rx={12} fill={color} />
  </svg>
);

const Chemistry: React.FC<{ t: number }> = ({ t }) => {
  const level = interpolate(t, [12.5, 13.8], [0.9, 0.04], { ...cl, easing: Easing.inOut(Easing.cubic) });
  const meterIn = pop(t, 10.0);
  const off = rise(t, 13.6, 0.3);
  const lockTry = t > 15.5 ? Math.sin((t - 15.5) * 30) * Math.exp(-(t - 15.5) * 4) * 12 : 0;
  return (
    <>
      <Chip t={t} at={7.35} n="01" label="CHEMISTRY" />
      {/* REM sleep: closed eye with flicking lashes */}
      <Center top={410} style={pop(t, 9.3)}>
        <svg width={360} height={120}>
          <path d="M30 40 Q180 140 330 40" fill="none" stroke={C.ink} strokeWidth={10} strokeLinecap="round" />
          {[60, 120, 180, 240, 300].map((x, i) => (
            <line key={i} x1={x} y1={70 + (x === 180 ? 18 : 8)} x2={x + (x - 180) * 0.15} y2={100 + Math.sin(t * 22 + i) * 6} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
          ))}
        </svg>
        <Txt size={64} color={C.cyan} style={{ marginTop: 8 }}>
          REM SLEEP
        </Txt>
        <Txt size={34} color={C.dim} weight={800} style={{ marginTop: 10, letterSpacing: 3 }}>
          MOST VIVID DREAMS
        </Txt>
      </Center>
      {/* noradrenaline meter */}
      <div style={{ position: 'absolute', top: 760, left: 150, width: 780, height: 330, display: 'flex', gap: 60, alignItems: 'center', ...meterIn }}>
        <div style={{ width: 120, height: 320, borderRadius: 30, border: `5px solid ${C.line}`, position: 'relative', overflow: 'hidden', background: C.panel }}>
          <div style={{ position: 'absolute', bottom: 0, width: '100%', height: `${level * 100}%`, background: `linear-gradient(0deg, ${C.red}, ${off > 0.5 ? C.red : C.accent})`, borderRadius: 22 }} />
        </div>
        <div style={{ flex: 1 }}>
          <Txt size={52} style={{ textAlign: 'left' }}>
            NORADRENALINE
          </Txt>
          <Txt size={30} color={C.dim} weight={800} style={{ textAlign: 'left', marginTop: 12, letterSpacing: 2 }}>
            THE “SAVE IT” CHEMICAL
          </Txt>
          <div style={{ marginTop: 26, display: 'inline-block', padding: '10px 26px', borderRadius: 14, background: C.red, opacity: off, transform: `scale(${mix(1.4, 1, off)})` }}>
            <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 56, color: '#fff', letterSpacing: 4 }}>OFF</span>
          </div>
        </div>
      </div>
      {/* memories cannot be locked in */}
      <Center top={1140} style={pop(t, 14.3)}>
        <div style={{ display: 'flex', gap: 44, alignItems: 'center' }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ transform: `translateX(${lockTry * (i === 1 ? -1 : 1)}px)`, opacity: rise(t, 14.3 + i * 0.12, 0.4) }}>
              <Lock open={1 - 0.35 * rise(t, 15.5, 0.12) * fall(t, 15.75, 0.2)} color={t > 15.7 ? C.red : C.ink} />
            </div>
          ))}
        </div>
      </Center>
    </>
  );
};

// ---------- 3. timing ----------
const BRAIN = 'M180 330 C90 330 60 250 90 200 C50 150 90 80 160 80 C190 30 280 20 330 50 C390 20 480 40 500 100 C570 110 590 200 550 250 C570 310 520 360 460 340 C430 380 360 380 330 350 C300 380 230 370 210 340 C200 336 190 332 180 330 Z';
const LOBES = [
  { cx: 160, cy: 180, r: 140, at: 22.2 },
  { cx: 340, cy: 110, r: 150, at: 22.5 },
  { cx: 500, cy: 200, r: 130, at: 22.8 },
  { cx: 330, cy: 330, r: 110, at: 23.1 },
];

const Brain: React.FC<{ t: number }> = ({ t }) => {
  const hippoHi = rise(t, 18.95, 0.4) * fall(t, 21.9, 0.4);
  const hippoBlink = t > 24.5 ? 0.5 + 0.5 * Math.sin(t * 10) : 0;
  return (
    <svg width={640} height={420} viewBox="0 0 640 420">
      <defs>
        <clipPath id="brainClip">
          <path d={BRAIN} />
        </clipPath>
      </defs>
      <path d={BRAIN} fill="rgba(140,151,199,0.15)" />
      <g clipPath="url(#brainClip)">
        {LOBES.map((l, i) => (
          <circle key={i} cx={l.cx} cy={l.cy} r={l.r} fill={C.accent} opacity={0.75 * rise(t, l.at, 0.35)} />
        ))}
      </g>
      {/* sulci */}
      <g fill="none" stroke={C.bgTop} strokeWidth={7} strokeLinecap="round" opacity={0.55}>
        <path d="M150 140 Q200 170 180 230" />
        <path d="M270 90 Q260 160 300 200" />
        <path d="M380 80 Q400 140 370 190" />
        <path d="M470 140 Q450 200 500 240" />
        <path d="M200 280 Q290 250 400 290" />
      </g>
      <path d={BRAIN} fill="none" stroke={C.ink} strokeWidth={8} />
      {/* hippocampus */}
      <path d="M260 250 C290 220 350 220 370 250 C385 275 360 295 340 280" fill="none" stroke={hippoHi > 0.01 ? C.cyan : '#5A6390'} strokeWidth={22} strokeLinecap="round" opacity={1} />
      <circle cx={315} cy={245} r={60} fill="none" stroke={C.cyan} strokeWidth={4} opacity={hippoHi * 0.8} />
      {/* sleeping hippocampus once the rest is awake */}
      <circle cx={315} cy={245} r={52} fill="none" stroke={C.red} strokeWidth={5} strokeDasharray="10 10" opacity={rise(t, 23.4, 0.3) * fall(t, 27.3) * (0.6 + 0.4 * hippoBlink)} />
    </svg>
  );
};

const Timing: React.FC<{ t: number }> = ({ t }) => {
  const recOff = rise(t, 26.2, 0.3);
  return (
    <>
      <Chip t={t} at={17.25} n="02" label="TIMING" />
      <Center top={420} style={pop(t, 18.2)}>
        <Brain t={t} />
      </Center>
      {/* labels under the brain, swapped per phrase */}
      <Center top={880} style={{ ...pop(t, 18.95), opacity: pop(t, 18.95).opacity * fall(t, 21.9) }}>
        <Txt size={70} color={C.cyan}>
          HIPPOCAMPUS
        </Txt>
        <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 20, ...pop(t, 20.6) }}>
          <svg width={64} height={64} viewBox="0 0 64 64">
            <rect x={4} y={4} width={56} height={56} rx={8} fill={C.accent} />
            <rect x={16} y={4} width={30} height={18} fill={C.bgTop} />
            <rect x={14} y={34} width={36} height={22} rx={3} fill={C.bgTop} />
          </svg>
          <Txt size={46} weight={800}>
            = MEMORY’S SAVE BUTTON
          </Txt>
        </div>
      </Center>
      <Center top={880} style={{ ...pop(t, 22.2), opacity: pop(t, 22.2).opacity * fall(t, 24.2) }}>
        <Txt size={42} color={C.dim} weight={800} style={{ letterSpacing: 4 }}>
          BRAIN WAKES UP…
        </Txt>
        <Txt size={84} color={C.red} style={{ marginTop: 14, ...pop(t, 23.4) }}>
          SAVE BUTTON LAST
        </Txt>
      </Center>
      {/* dream plays, nothing records */}
      <Center top={880} style={{ ...pop(t, 24.45), opacity: pop(t, 24.45).opacity * fall(t, 27.4) }}>
        <div style={{ display: 'flex', gap: 34 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '18px 34px', borderRadius: 20, background: C.panel, border: `3px solid ${C.green}` }}>
            <svg width={40} height={44}>
              <path d="M4 2 L38 22 L4 42 Z" fill={C.green} />
            </svg>
            <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 52, color: C.green }}>DREAM</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '18px 34px', borderRadius: 20, background: C.panel, border: `3px solid ${mix(0, 1, recOff) > 0.5 ? C.red : C.line}`, opacity: rise(t, 25.85, 0.3), position: 'relative' }}>
            <svg width={40} height={40}>
              <circle cx={20} cy={20} r={17} fill={recOff > 0.5 ? '#555C80' : C.red} />
            </svg>
            <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 52, color: recOff > 0.5 ? '#555C80' : C.ink }}>REC</span>
            <div style={{ position: 'absolute', left: 10, right: 10, top: '50%', height: 8, borderRadius: 4, background: C.red, transform: `rotate(-14deg) scaleX(${recOff})` }} />
          </div>
        </div>
      </Center>
    </>
  );
};

// ---------- 4. 2019 ----------
const NODES = [
  [140, 120], [330, 60], [520, 150], [250, 260], [450, 330], [100, 380], [600, 330], [340, 450],
] as const;
const EDGES = [[0, 1], [1, 2], [0, 3], [1, 3], [2, 4], [3, 4], [3, 5], [4, 6], [4, 7], [5, 7], [2, 6]] as const;

const Network: React.FC<{ t: number }> = ({ t }) => {
  const firing = t > 31.25;
  return (
    <svg width={700} height={520} viewBox="0 0 700 520">
      {EDGES.map(([a, b], i) => {
        const [x1, y1] = NODES[a];
        const [x2, y2] = NODES[b];
        const p = ((t - 31.25) * 1.6 + i * 0.37) % 1;
        return (
          <g key={i} opacity={rise(t, 29.9 + i * 0.04, 0.4)}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.line} strokeWidth={6} />
            {firing && <circle cx={mix(x1, x2, p)} cy={mix(y1, y2, p)} r={11} fill={C.accent} />}
          </g>
        );
      })}
      {NODES.map(([x, y], i) => {
        const pulse = firing ? 0.5 + 0.5 * Math.sin(t * 9 + i * 1.7) : 0;
        return (
          <g key={i} opacity={rise(t, 29.88 + i * 0.05, 0.35)}>
            <circle cx={x} cy={y} r={26 + pulse * 10} fill={C.accent} opacity={0.18 * pulse} />
            <circle cx={x} cy={y} r={22} fill={firing ? C.accent : C.dim} />
          </g>
        );
      })}
    </svg>
  );
};

const Mouse: React.FC = () => (
  <svg width={150} height={100} viewBox="0 0 150 100">
    <path d="M20 80 Q20 30 75 30 Q125 30 130 75 Z" fill={C.dim} />
    <circle cx={110} cy={36} r={16} fill={C.dim} />
    <circle cx={118} cy={56} r={5} fill={C.bgTop} />
    <path d="M20 78 Q0 70 6 50" fill="none" stroke={C.dim} strokeWidth={5} strokeLinecap="round" />
  </svg>
);

const Forget: React.FC<{ t: number }> = ({ t }) => {
  const erase = interpolate(t, [33.2, 34.9], [0, 1], { ...cl, easing: Easing.inOut(Easing.quad) });
  return (
    <>
      <Center top={230} style={pop(t, 27.85)}>
        <Txt size={200} color={C.accent}>
          2019
        </Txt>
        <Txt size={28} color={C.dim} weight={800} style={{ marginTop: 8, letterSpacing: 3 }}>
          IZAWA ET AL., SCIENCE
        </Txt>
      </Center>
      <Center top={560} style={{ opacity: fall(t, 33.0, 0.3) }}>
        <Network t={t} />
      </Center>
      <div style={{ position: 'absolute', top: 520, right: 90, ...pop(t, 30.65), opacity: pop(t, 30.65).opacity * fall(t, 33.0, 0.3) }}>
        <Mouse />
      </div>
      <Center top={1100} style={{ ...pop(t, 31.2), opacity: pop(t, 31.2).opacity * fall(t, 33.0, 0.3) }}>
        <Txt size={52} color={C.ink}>
          NEURONS FIRE IN REM
        </Txt>
      </Center>
      {/* active forgetting: the word DREAM wiped away */}
      <Center top={700} style={pop(t, 33.1)}>
        <div style={{ position: 'relative' }}>
          <Txt size={180} color={C.ink} style={{ clipPath: `inset(0 0 0 ${erase * 100}%)`, letterSpacing: 6 }}>
            DREAM
          </Txt>
          <div style={{ position: 'absolute', top: -10, bottom: -10, left: `${erase * 100}%`, width: 14, borderRadius: 7, background: C.red, opacity: erase > 0 && erase < 1 ? 1 : 0 }} />
        </div>
        <Txt size={64} color={C.red} style={{ marginTop: 50, ...pop(t, 34.2) }}>
          ACTIVE FORGETTING
        </Txt>
      </Center>
    </>
  );
};

// ---------- 5. tips ----------
const Tip: React.FC<{ t: number; at: number; n: number; text: string }> = ({ t, at, n, text }) => {
  const p = rise(t, at, 0.45);
  const check = rise(t, at + 0.35, 0.35);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 34, padding: '30px 40px', width: 820, borderRadius: 28, background: C.panel, border: `3px solid ${check > 0.5 ? C.green : C.line}`, opacity: p, transform: `translateX(${(1 - p) * -80}px)` }}>
      <div style={{ width: 84, height: 84, borderRadius: 42, background: check > 0.5 ? C.green : C.line, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {check > 0 ? (
          <svg width={50} height={50}>
            <path d="M8 26 L20 38 L42 12" fill="none" stroke={C.bgTop} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={60} strokeDashoffset={60 * (1 - check)} />
          </svg>
        ) : (
          <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 44, color: C.ink }}>{n}</span>
        )}
      </div>
      <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 62, color: C.ink }}>{text}</span>
    </div>
  );
};

const Tips: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Center top={300} style={pop(t, 35.25)}>
      <Txt size={92} color={C.accent}>
        WANT THEM
        <br />
        BACK?
      </Txt>
    </Center>
    <Center top={640} style={{ gap: 36 }}>
      <Tip t={t} at={37.45} n={1} text="DON’T MOVE" />
      <Tip t={t} at={38.5} n={2} text="REPLAY IT" />
      <Tip t={t} at={40.0} n={3} text="WRITE IT DOWN" />
    </Center>
  </>
);

// ---------- 6. end card ----------
const End: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Center top={560} style={pop(t, 41.7)}>
      <svg width={220} height={220} viewBox="0 0 220 220">
        <mask id="c2">
          <rect width={220} height={220} fill="#fff" />
          <circle cx={140} cy={85} r={80} fill="#000" />
        </mask>
        <circle cx={110} cy={110} r={95} fill={C.moon} mask="url(#c2)" />
      </svg>
    </Center>
    <Center top={850} style={pop(t, 41.9)}>
      <Txt size={96}>
        SWEET
        <br />
        DREAMS.
      </Txt>
    </Center>
    <Center top={1110} style={pop(t, 42.4)}>
      <Txt size={40} color={C.accent} weight={800} style={{ letterSpacing: 4 }}>
        FOLLOW FOR MORE BRAIN FACTS
      </Txt>
    </Center>
  </>
);

// ---------- captions ----------
const CHUNKS: W[][] = (() => {
  const out: W[][] = [];
  let cur: W[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const brk = /[.,?!…]$/.test(w.w) || cur.length >= 3 || !next || next.s - w.e > 0.25;
    if (brk) {
      out.push(cur);
      cur = [];
    }
  });
  return out;
})();

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const idx = CHUNKS.findIndex((c, i) => {
    const end = CHUNKS[i + 1] ? CHUNKS[i + 1][0].s : c[c.length - 1].e + 0.4;
    return t >= c[0].s - 0.05 && t < end - 0.05;
  });
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  const p = rise(t, chunk[0].s - 0.05, 0.18);
  return (
    <div style={{ position: 'absolute', top: 1400, left: 60, right: 60, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 22px', transform: `scale(${mix(0.92, 1, p)})`, opacity: p }}>
      {chunk.map((w, i) => {
        const on = t >= w.s - 0.03;
        return (
          <span key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 76, color: on ? C.accent : C.ink, textShadow: '0 6px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.6)', WebkitTextStroke: '3px rgba(0,0,0,0.35)', textTransform: 'uppercase' }}>
            {w.w.replace(/\.\.\.$/, '…')}
          </span>
        );
      })}
    </div>
  );
};

// ---------- main ----------
export const Dreams: React.FC = () => {
  ensureFonts();
  const t = useT();
  return (
    <AbsoluteFill>
      <Sky t={t} />
      <Scene t={t} from={-0.4} to={7.15}>
        <Hook t={t} />
      </Scene>
      <Scene t={t} from={7.3} to={17.1}>
        <Chemistry t={t} />
      </Scene>
      <Scene t={t} from={17.25} to={27.5}>
        <Timing t={t} />
      </Scene>
      <Scene t={t} from={27.65} to={35.15}>
        <Forget t={t} />
      </Scene>
      <Scene t={t} from={35.25} to={41.45}>
        <Tips t={t} />
      </Scene>
      <Scene t={t} from={41.6} to={50}>
        <End t={t} />
      </Scene>
      <Captions t={t} />
      {/* progress bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, height: 8, width: `${(useCurrentFrame() / D_FRAMES) * 100}%`, background: C.accent }} />
      <Audio src={staticFile('dreams/mix.wav')} />
    </AbsoluteFill>
  );
};
