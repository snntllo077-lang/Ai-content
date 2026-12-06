import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { ensureFonts } from '../components/Fonts';
import { Grain } from '../components/Grain';
import { FONT } from '../lib/brand';
import { back, Bg, ease, C, Captions, Center, cl, Era, Flash, mix, Odometer, OFF, P_FPS, P_FRAMES, P_H, P_W, pop, rise, rnd, shake, Shot, Txt, Vignette } from './kit';
import { Brick, Car, Clock, Paper, Simon, Smartphone, Switchboard, Transmitter } from './props';

export { P_FPS, P_FRAMES, P_H, P_W };

// "When was the phone created?" — 1080×1920, 60 fps, ~70 s, fast cuts pinned to word times (src/phone/words.json).

const E: Record<string, Era> = {
  hook: { a: '#1d2150', b: '#04050b', ray: 'rgba(61,242,255,0.07)' },
  y1876: { a: '#6a3d17', b: '#140904', ray: 'rgba(255,200,120,0.08)' },
  y1878: { a: '#4b2f10', b: '#100904', ray: 'rgba(255,210,120,0.07)' },
  y1915: { a: '#173a72', b: '#030915', ray: 'rgba(120,180,255,0.08)' },
  y1946: { a: '#106a61', b: '#021412', ray: 'rgba(120,255,230,0.07)' },
  y1973: { a: '#8a420c', b: '#1a0a02', ray: 'rgba(255,170,60,0.08)' },
  y1983: { a: '#7a1066', b: '#14031a', ray: 'rgba(255,80,200,0.09)' },
  y1992: { a: '#1d5512', b: '#031003', ray: 'rgba(160,255,90,0.08)' },
  y1994: { a: '#33405a', b: '#06080d', ray: 'rgba(180,200,255,0.07)' },
  y2007: { a: '#2a2a33', b: '#000000', ray: 'rgba(255,255,255,0.06)' },
  end: { a: '#3a1d7a', b: '#05030f', ray: 'rgba(200,150,255,0.09)' },
};

// Year slams: time the narrator says the year.
const YEARS: { at: number; y: number; label: string; era: Era; to: number }[] = [
  { at: 4.3, y: 1876, label: 'MARCH 10', era: E.y1876, to: 6.59 },
  { at: 18.35, y: 1878, label: 'NEW HAVEN, USA', era: E.y1878, to: 19.65 },
  { at: 23.5, y: 1915, label: 'JANUARY 25', era: E.y1915, to: 24.55 },
  { at: 27.99, y: 1946, label: 'ST. LOUIS, USA', era: E.y1946, to: 29.39 },
  { at: 34.81, y: 1973, label: 'APRIL 3', era: E.y1973, to: 36.05 },
  { at: 43.6, y: 1983, label: 'THE FIRST ONE FOR SALE', era: E.y1983, to: 44.73 },
  { at: 50.55, y: 1992, label: 'DECEMBER 3', era: E.y1992, to: 51.7 },
  { at: 54.13, y: 1994, label: 'THE FIRST SMARTPHONE', era: E.y1994, to: 55.43 },
  { at: 60.99, y: 2007, label: 'JANUARY 9', era: E.y2007, to: 62.02 },
];
const IMPACT = 0.28; // digits land this long after the word starts

const YearSlam: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const Y = YEARS[i];
  const prev = i === 0 ? 1800 : YEARS[i - 1].y;
  const p = rise(t, Y.at - 0.04, IMPACT + 0.04);
  const s = shake(t, Y.at + IMPACT, 26);
  const z = mix(1.25, 1, rise(t, Y.at + IMPACT - 0.05, 0.25, back));
  return (
    <>
      <Bg t={t} era={Y.era} spin={14} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <Center top={560} style={pop(t, Y.at + 0.1)}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 52, letterSpacing: 10, color: C.hot, padding: '10px 28px', border: `4px solid ${C.hot}`, borderRadius: 14 }}>{Y.label}</div>
        </Center>
        <Center top={690} style={{ transform: `scale(${z})` }}>
          <Odometer from={prev} to={Y.y} p={p} style={{ fontSize: 330, color: '#fff', textShadow: '0 16px 0 rgba(0,0,0,0.5)', letterSpacing: -8 }} />
        </Center>
        <div style={{ position: 'absolute', top: 1080, left: 180, right: 180, height: 10, borderRadius: 5, background: C.hot, transform: `scaleX(${rise(t, Y.at + IMPACT, 0.4)})` }} />
      </div>
    </>
  );
};

// Timeline HUD across the top: 1876 → 2007.
const Timeline: React.FC<{ t: number }> = ({ t }) => {
  if (t < 4.3) return null;
  const x = (y: number) => 110 + ((y - 1876) / (2007 - 1876)) * 860;
  let cur = YEARS[0].y;
  let prevY = YEARS[0].y;
  let k = 1;
  YEARS.forEach((Y, i) => {
    if (t >= Y.at) {
      cur = Y.y;
      prevY = i ? YEARS[i - 1].y : Y.y;
      k = rise(t, Y.at, 0.5);
    }
  });
  const mx = mix(x(prevY), x(cur), k);
  const o = rise(t, 4.3, 0.4) * (1 - rise(t, 66.1, 0.3));
  return (
    <div style={{ position: 'absolute', top: 150, left: 0, width: P_W, height: 80, opacity: o }}>
      <div style={{ position: 'absolute', left: 110, width: 860, top: 30, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.25)' }} />
      <div style={{ position: 'absolute', left: 110, width: mx - 110, top: 30, height: 6, borderRadius: 3, background: C.hot }} />
      {YEARS.map((Y) => (
        <div key={Y.y} style={{ position: 'absolute', left: x(Y.y) - 7, top: 26, width: 14, height: 14, borderRadius: 7, background: t >= Y.at ? C.hot : 'rgba(255,255,255,0.45)' }} />
      ))}
      <div style={{ position: 'absolute', left: mx - 70, top: -26, width: 140, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 34, color: '#fff', textShadow: '0 3px 0 rgba(0,0,0,0.6)' }}>{cur}</div>
      <div style={{ position: 'absolute', left: mx - 16, top: 17, width: 32, height: 32, borderRadius: 16, background: C.hot, boxShadow: `0 0 24px ${C.hot}` }} />
    </div>
  );
};

const Label: React.FC<{ t: number; at: number; top: number; children: React.ReactNode; color?: string; size?: number }> = ({ t, at, top, children, color = C.hot, size = 92 }) => (
  <Center top={top} style={pop(t, at)}>
    <Txt size={size} color={color} style={{ textShadow: '0 8px 0 rgba(0,0,0,0.55)' }}>
      {children}
    </Txt>
  </Center>
);

const Chip: React.FC<{ t: number; at: number; children: React.ReactNode; bg?: string; color?: string }> = ({ t, at, children, bg = C.hot, color = '#111' }) => (
  <div style={{ ...pop(t, at), display: 'inline-block', padding: '16px 34px', borderRadius: 20, background: bg, color, fontFamily: FONT, fontWeight: 900, fontSize: 60, boxShadow: '0 12px 0 rgba(0,0,0,0.45)' }}>{children}</div>
);

// Shockwave rings for sound / impact.
const Rings: React.FC<{ t: number; x: number; y: number; at: number; color?: string; n?: number; every?: number }> = ({ t, x, y, at, color = C.hot, n = 4, every = 0.28 }) => (
  <svg width={P_W} height={P_H} style={{ position: 'absolute', left: 0, top: 0 }}>
    {Array.from({ length: n }, (_, i) => {
      const k = (((t - at - i * every) % (n * every)) + n * every) % (n * every);
      if (t < at + i * every) return null;
      const r = 40 + k * 520;
      return <circle key={i} cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={10 * (1 - k / (n * every))} opacity={1 - k / (n * every)} />;
    })}
  </svg>
);

// ---------- shots ----------
const HookPhone: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.hook} />
    <Center top={330} style={{ transform: `rotate(${mix(-8, 4, rise(t, -0.3, 1.4))}deg)` }}>
      <Smartphone w={420} t={t} grid={t + 0.2} />
    </Center>
  </>
);

const HookWire: React.FC<{ t: number }> = ({ t }) => {
  const p = rise(t, 1.16, 0.9);
  const path = 'M-40 900 C200 700 300 1100 540 900 S880 700 1120 880';
  return (
    <>
      <Bg t={t} era={E.y1876} />
      <svg width={P_W} height={P_H} style={{ position: 'absolute' }}>
        <path d={path} stroke="#C98A3E" strokeWidth={14} fill="none" strokeDasharray={1600} strokeDashoffset={1600 * (1 - p)} strokeLinecap="round" />
        <path d={path} stroke="#FFE7B0" strokeWidth={4} fill="none" strokeDasharray={1600} strokeDashoffset={1600 * (1 - p)} />
      </svg>
      {/* spark that rides the wire */}
      <div style={{ position: 'absolute', left: mix(-40, 1120, p) - 40, top: 880 - 40 + Math.sin(p * 6.28) * -120, width: 80, height: 80, borderRadius: 40, background: 'radial-gradient(circle, #fff 0%, #FFE14D 30%, rgba(255,225,77,0) 70%)' }} />
    </>
  );
};

const HookShout: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1876} spin={20} />
    <Rings t={t} x={320} y={840} at={2.85} color={C.hot} n={4} every={0.22} />
    <Center top={560} style={{ transform: `scale(${1 + 0.03 * Math.sin(t * 40) * rise(t, 2.89, 0.1)})` }}>
      <Transmitter s={1.25} />
    </Center>
    <Label t={t} at={2.89} top={380} size={130}>
      HEY!!
    </Label>
  </>
);

const BellName: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1876} />
    <div style={{ position: 'absolute', top: 470, left: 0, width: P_W }}>
      <div style={pop(t, 6.59)}>
        <Txt size={120}>ALEXANDER</Txt>
      </div>
      <div style={pop(t, 7.29)}>
        <Txt size={150} color={C.hot}>
          GRAHAM
        </Txt>
      </div>
      <div style={pop(t, 7.49)}>
        <Txt size={290} style={{ letterSpacing: 6 }}>
          BELL
        </Txt>
      </div>
      <div style={{ ...pop(t, 7.89), marginTop: 30 }}>
        <Txt size={44} weight={800} color="rgba(255,255,255,0.8)" style={{ letterSpacing: 8 }}>
          INVENTOR · 29 YEARS OLD
        </Txt>
      </div>
    </div>
  </>
);

const FirstWords: React.FC<{ t: number }> = ({ t }) => {
  const p = rise(t, 8.5, 1.4);
  return (
    <>
      <Bg t={t} era={E.y1876} />
      <div style={{ position: 'absolute', left: -60, top: 640, transform: 'scale(0.82)' }}>
        <Transmitter />
      </div>
      <svg width={P_W} height={P_H} style={{ position: 'absolute' }}>
        <path d="M430 1000 C600 1000 640 760 1100 760" stroke="#C98A3E" strokeWidth={10} fill="none" />
        {[0, 0.33, 0.66].map((o, i) => {
          const k = (t * 1.6 + o) % 1;
          const x = mix(430, 1100, k);
          const y = mix(1000, 760, Math.min(1, Math.max(0, (k - 0.2) / 0.6)));
          return <circle key={i} cx={x} cy={y} r={16} fill={C.hot} opacity={p} />;
        })}
      </svg>
      <Label t={t} at={8.29} top={360} size={86}>
        FIRST WORDS
        <br />
        <span style={{ color: '#fff' }}>EVER SENT</span>
      </Label>
    </>
  );
};

const Quote: React.FC<{ t: number }> = ({ t }) => {
  const full = '“Mr. Watson, come here. I want to see you.”';
  const n = Math.floor(interpolate(t, [10.35, 12.55], [0, full.length], cl));
  return (
    <>
      <Bg t={t} era={E.y1876} spin={3} />
      <Center top={470} style={{ transform: `rotate(-2deg) scale(${mix(0.9, 1, rise(t, 10.35, 0.3))})` }}>
        <div style={{ width: 860, padding: '60px 56px', background: 'linear-gradient(170deg, #F6EBCF, #E1CC9A)', borderRadius: 10, boxShadow: '0 30px 60px rgba(0,0,0,0.6)' }}>
          <div style={{ fontFamily: 'serif', fontSize: 80, lineHeight: 1.15, color: '#2a1c0c', fontWeight: 700, minHeight: 370 }}>
            {full.slice(0, n)}
            <span style={{ opacity: Math.floor(t * 4) % 2 ? 1 : 0 }}>|</span>
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 36, color: '#7a5a2c', letterSpacing: 6, marginTop: 24 }}>— A. G. BELL, MARCH 10, 1876</div>
        </div>
      </Center>
    </>
  );
};

const Patent: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1876} />
    <Center top={400} style={{ transform: `translateY(${(1 - rise(t, 12.69, 0.35)) * 400}px)` }}>
      <Paper w={720} h={880} tilt={-3} title="UNITED STATES PATENT" lines={['No. 174,465', 'GRANTED MARCH 7, 1876']} stamp="GRANTED" stampP={rise(t, 13.6, 0.18)} />
    </Center>
  </>
);

const SameDay: React.FC<{ t: number }> = ({ t }) => {
  const s = shake(t, 15.5, 22);
  return (
    <>
      <Bg t={t} era={E.y1876} spin={18} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <div style={{ position: 'absolute', left: 40, top: 420, transform: `translateX(${(1 - rise(t, 14.3, 0.3)) * -700}px)` }}>
          <Paper w={470} h={620} tilt={-5} title="BELL" lines={['FILED', 'FEB 14, 1876']} />
        </div>
        <div style={{ position: 'absolute', right: 40, top: 470, transform: `translateX(${(1 - rise(t, 15.9, 0.3)) * 700}px)` }}>
          <Paper w={470} h={620} tilt={5} title="GRAY" lines={['FILED', 'FEB 14, 1876']} />
        </div>
        <Center top={640} style={pop(t, 15.5)}>
          <div style={{ width: 200, height: 200, borderRadius: 100, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 92, color: '#fff', boxShadow: '0 12px 0 rgba(0,0,0,0.45)' }}>VS</div>
        </Center>
        <Label t={t} at={15.2} top={330} size={88}>
          SAME DAY
        </Label>
      </div>
    </>
  );
};

const Timing: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1876} spin={40} />
    <Center top={470} style={pop(t, 17.18)}>
      <Clock t={t} at={17.18} size={560} />
    </Center>
  </>
);

const Exchange: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1878} />
    <Center top={420}>
      <Switchboard t={t} at={19.7} />
    </Center>
    <Label t={t} at={22.55} top={300} size={84}>
      CONNECTED BY HAND
    </Label>
  </>
);

const Coast: React.FC<{ t: number }> = ({ t }) => {
  const NY = { x: 880, y: 840 };
  const SF = { x: 200, y: 930 };
  const p = rise(t, 26.3, 1.2);
  const d = `M${NY.x} ${NY.y} Q540 520 ${SF.x} ${SF.y}`;
  return (
    <>
      <Bg t={t} era={E.y1915} />
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(120,180,255,0.12) 2px, transparent 2px), linear-gradient(90deg, rgba(120,180,255,0.12) 2px, transparent 2px)', backgroundSize: '90px 90px' }} />
      <svg width={P_W} height={P_H} style={{ position: 'absolute' }}>
        <path d={d} stroke={C.hot} strokeWidth={10} fill="none" strokeDasharray="1000" strokeDashoffset={1000 * (1 - p)} strokeLinecap="round" />
        {[NY, SF].map((c, i) => (
          <g key={i} opacity={i === 0 ? rise(t, 26.5, 0.2) : rise(t, 27.1, 0.2)}>
            <circle cx={c.x} cy={c.y} r={26} fill={C.red} />
            <circle cx={c.x} cy={c.y} r={26 + ((t * 80) % 60)} fill="none" stroke={C.red} strokeWidth={4} opacity={1 - ((t * 80) % 60) / 60} />
          </g>
        ))}
      </svg>
      <div style={{ position: 'absolute', left: 700, top: 890, ...pop(t, 26.53) }}>
        <Txt size={60}>NEW YORK</Txt>
      </div>
      <div style={{ position: 'absolute', left: 60, top: 980, ...pop(t, 27.13) }}>
        <Txt size={60}>SAN FRANCISCO</Txt>
      </div>
      <Label t={t} at={24.75} top={330} size={86}>
        BELL CALLS
        <br />
        <span style={{ color: '#fff' }}>WATSON AGAIN</span>
      </Label>
      <Center top={1170} style={pop(t, 27.6)}>
        <Chip t={t} at={27.6}>COAST TO COAST</Chip>
      </Center>
    </>
  );
};

const CarShot: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1946} />
    <div style={{ position: 'absolute', top: 1180, left: 0, right: 0, height: 12, background: 'repeating-linear-gradient(90deg, #fff 0 80px, transparent 80px 160px)', backgroundPosition: `${-t * 900}px 0`, opacity: 0.5 }} />
    <div style={{ position: 'absolute', left: 90, top: 640, transform: `translateY(${Math.sin(t * 22) * 3}px)` }}>
      <Car w={900} t={t} />
    </div>
    <Label t={t} at={29.49} top={360} size={90}>
      FIRST MOBILE
      <br />
      <span style={{ color: '#fff' }}>PHONE SERVICE</span>
    </Label>
  </>
);

const Weight: React.FC<{ t: number }> = ({ t }) => {
  const kg = Math.round(interpolate(t, [32.3, 33.2], [0, 36], { ...cl, easing: ease }));
  const drop = rise(t, 32.14, 0.35, back);
  const s = shake(t, 32.5, 24);
  return (
    <>
      <Bg t={t} era={E.y1946} spin={16} />
      <Label t={t} at={31.04} top={300} size={110}>
        THE CATCH?
      </Label>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        {/* the "phone": a trunk-sized radio box with a handset */}
        <div style={{ position: 'absolute', left: 260, top: mix(-500, 560, drop), width: 560, height: 380, borderRadius: 22, background: 'linear-gradient(160deg,#5a6168,#2a2f35)', boxShadow: '0 30px 60px rgba(0,0,0,0.6)' }}>
          <div style={{ position: 'absolute', left: 40, top: 40, right: 40, height: 120, borderRadius: 12, background: 'repeating-linear-gradient(90deg, #1a1d21 0 14px, #3a3f45 14px 28px)' }} />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ position: 'absolute', left: 60 + i * 120, top: 210, width: 70, height: 70, borderRadius: 35, background: '#c9ced3', boxShadow: 'inset 0 -6px 0 rgba(0,0,0,0.3)' }} />
          ))}
          <div style={{ position: 'absolute', left: 120, top: -70, width: 320, height: 70, borderRadius: '40px 40px 10px 10px', background: '#15171a' }} />
        </div>
        {/* scale */}
        <div style={{ position: 'absolute', left: 200, top: 940, width: 680, height: 40, borderRadius: 10, background: '#cfd8dc' }} />
        <div style={{ position: 'absolute', left: 330, top: 980, width: 420, height: 190, borderRadius: 18, background: '#1b1e22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'monospace', fontWeight: 700, fontSize: 130, color: C.lime, textShadow: `0 0 24px ${C.lime}` }}>
          {kg} KG
        </div>
      </div>
      <Center top={1220} style={pop(t, 33.94)}>
        <Chip t={t} at={33.94} bg={C.red} color="#fff">
          LIVES IN YOUR CAR
        </Chip>
      </Center>
    </>
  );
};

const Skyline: React.FC = () => (
  <svg width={P_W} height={700} style={{ position: 'absolute', left: 0, top: 820 }}>
    {Array.from({ length: 14 }, (_, i) => {
      const w = 60 + rnd(i) * 70;
      const h = 200 + rnd(i + 5) * 420;
      const x = i * 80 - 20;
      return (
        <g key={i}>
          <rect x={x} y={700 - h} width={w} height={h} fill="#1f0d03" />
          {Array.from({ length: Math.floor(h / 50) }, (_, k) => (
            <rect key={k} x={x + 12} y={700 - h + 20 + k * 50} width={w - 24} height={10} fill="rgba(255,190,90,0.35)" />
          ))}
        </g>
      );
    })}
  </svg>
);

const Cooper: React.FC<{ t: number }> = ({ t }) => {
  const up = rise(t, 37.75, 0.5, back);
  return (
    <>
      <Bg t={t} era={E.y1973} />
      <Skyline />
      <Center top={mix(1500, 560, up)} style={{ transform: `rotate(${mix(20, -6, up)}deg)` }}>
        <Brick h={680} lcd={t > 39.55 ? 'CALLING' : ''} />
      </Center>
      <Rings t={t} x={590} y={570} at={39.85} color={C.hot} n={3} every={0.3} />
      <div style={{ position: 'absolute', left: 60, top: 330, ...pop(t, 36.05) }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 92, color: '#fff', lineHeight: 0.95, textShadow: '0 8px 0 rgba(0,0,0,0.5)' }}>
          MARTIN
          <br />
          <span style={{ color: C.hot }}>COOPER</span>
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 38, color: 'rgba(255,255,255,0.85)', letterSpacing: 6, marginTop: 12 }}>MOTOROLA ENGINEER</div>
      </div>
      <div style={{ position: 'absolute', right: 60, top: 1260, ...pop(t, 39.85) }}>
        <Chip t={t} at={39.85}>1ST HANDHELD CALL</Chip>
      </div>
    </>
  );
};

const Rival: React.FC<{ t: number }> = ({ t }) => {
  const ring = t > 42.3 ? Math.sin(t * 60) * 5 : 0;
  return (
    <>
      <Bg t={t} era={E.y1973} spin={22} />
      <Center top={360} style={{ transform: `rotate(${ring}deg)` }}>
        <div style={{ width: 760, padding: '50px 40px 60px', borderRadius: 40, background: 'rgba(0,0,0,0.55)', border: '4px solid rgba(255,255,255,0.2)', textAlign: 'center' }}>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 44, letterSpacing: 10, color: 'rgba(255,255,255,0.75)' }}>
            CALLING{'.'.repeat(1 + (Math.floor(t * 4) % 3))}
          </div>
          <div style={{ ...pop(t, 42.34), marginTop: 30 }}>
            <Txt size={120} color={C.red}>
              HIS RIVAL
            </Txt>
          </div>
          <div style={{ ...pop(t, 42.84), marginTop: 14 }}>
            <Txt size={80}>@ BELL LABS</Txt>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 120, marginTop: 50 }}>
            <div style={{ width: 130, height: 130, borderRadius: 65, background: '#ff3b3b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 70 }}>✆</div>
            <div style={{ width: 130, height: 130, borderRadius: 65, background: '#2fd36b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 70, transform: `scale(${1 + 0.08 * Math.sin(t * 12)})` }}>✆</div>
          </div>
        </div>
      </Center>
      <Label t={t} at={41.33} top={1180} size={100} color="#fff">
        😏
      </Label>
    </>
  );
};

const Price: React.FC<{ t: number }> = ({ t }) => {
  const usd = Math.round(interpolate(t, [46.6, 47.5], [0, 3995], { ...cl, easing: ease }) / 5) * 5;
  const s = shake(t, 47.5, 20);
  return (
    <>
      <Bg t={t} era={E.y1983} spin={20} />
      <AbsoluteFill style={{ background: `conic-gradient(from ${t * 90}deg at 50% 60%, rgba(255,80,200,0.0), rgba(255,80,200,0.25), rgba(61,242,255,0.0), rgba(61,242,255,0.25), rgba(255,80,200,0.0))`, mixBlendMode: 'screen' }} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <Center top={mix(900, 380, rise(t, 44.73, 0.4, back))}>
          <Brick h={560} lcd="ON SALE" />
        </Center>
        <div style={{ position: 'absolute', left: 240, right: 240, top: 1130, height: 60, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,255,255,0.45), rgba(255,255,255,0) 70%)' }} />
        <Center top={1160} style={{ opacity: rise(t, 46.46, 0.15) }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 190, color: C.hot, textShadow: '0 12px 0 rgba(0,0,0,0.55)', fontVariantNumeric: 'tabular-nums' }}>${usd.toLocaleString('en-US')}</div>
        </Center>
      </div>
      <Label t={t} at={45.23} top={250} size={78} color="#fff">
        FIRST CELLPHONE
        <br />
        <span style={{ color: C.hot }}>FOR SALE</span>
      </Label>
    </>
  );
};

const Stats: React.FC<{ t: number }> = ({ t }) => {
  const batt = interpolate(t, [48.2, 48.9], [1, 0.1], cl) * (1 - rise(t, 49.2, 1.0)) + rise(t, 49.2, 1.0) * mix(0.1, 1, rise(t, 49.2, 1.0));
  return (
    <>
      <Bg t={t} era={E.y1983} spin={10} />
      <div style={{ position: 'absolute', top: 360, left: 0, width: P_W }}>
        <div style={pop(t, 48.11)}>
          <Txt size={260} color={C.hot}>
            30
          </Txt>
          <Txt size={80}>MIN OF TALK</Txt>
        </div>
        <Center top={430}>
          <div style={{ ...pop(t, 49.0), width: 360, height: 150, borderRadius: 24, border: '10px solid #fff', padding: 12, boxSizing: 'border-box', position: 'relative' }}>
            <div style={{ height: '100%', width: `${batt * 100}%`, borderRadius: 10, background: batt < 0.3 ? C.red : C.lime }} />
            <div style={{ position: 'absolute', right: -34, top: 40, width: 22, height: 50, borderRadius: 6, background: '#fff' }} />
          </div>
        </Center>
        <div style={{ ...pop(t, 49.15), position: 'absolute', top: 640, left: 0, width: P_W }}>
          <Txt size={200} color={C.red}>
            10 H
          </Txt>
          <Txt size={80}>TO CHARGE</Txt>
        </div>
      </div>
    </>
  );
};

const Sms: React.FC<{ t: number }> = ({ t }) => {
  const typing = t < 52.95;
  return (
    <>
      <Bg t={t} era={E.y1992} />
      <Label t={t} at={51.8} top={300} size={86}>
        THE FIRST
        <br />
        <span style={{ color: '#fff' }}>TEXT MESSAGE</span>
      </Label>
      <Center top={620}>
        <div style={{ width: 820, height: 560, borderRadius: 40, background: '#9DB98A', boxShadow: 'inset 0 0 0 14px #2b3a22, 0 30px 60px rgba(0,0,0,0.5)', padding: 60, boxSizing: 'border-box', position: 'relative' }}>
          <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 40, color: '#24301c', letterSpacing: 4 }}>✉ 1 NEW MESSAGE</div>
          <div style={{ ...pop(t, 52.0), marginTop: 50, display: 'inline-block', padding: '34px 46px', borderRadius: '40px 40px 40px 8px', background: '#24301c', color: '#C8E6B0', fontFamily: 'monospace', fontWeight: 700, fontSize: 84 }}>
            {typing ? '•'.repeat(1 + (Math.floor(t * 6) % 3)) : 'Merry Christmas'.slice(0, Math.floor((t - 52.95) * 40))}
          </div>
        </div>
      </Center>
      <Label t={t} at={53.33} top={1240} size={140}>
        🎄
      </Label>
    </>
  );
};

const SimonShot: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1994} />
    <div style={{ position: 'absolute', left: 120, top: mix(1400, 350, rise(t, 55.43, 0.4, back)), transform: 'rotate(-6deg)' }}>
      <Simon h={900} icons={t - 55.7} />
    </div>
    <div style={{ position: 'absolute', right: 70, top: 480, width: 460, textAlign: 'right' }}>
      <div style={pop(t, 55.43)}>
        <Txt size={70} style={{ textAlign: 'right' }}>
          IBM
        </Txt>
        <Txt size={130} color={C.hot} style={{ textAlign: 'right' }}>
          SIMON
        </Txt>
      </div>
      <div style={{ ...pop(t, 56.86), marginTop: 50 }}>
        <Txt size={58} style={{ textAlign: 'right' }}>
          THE FIRST
          <br />
          <span style={{ color: C.cyan }}>SMART</span>
          <br />
          <span style={{ color: C.cyan }}>PHONE</span>
        </Txt>
      </div>
    </div>
  </>
);

const Features: React.FC<{ t: number }> = ({ t }) => {
  const items: [number, string, string][] = [
    [57.54, '☝', 'TOUCHSCREEN'],
    [58.14, '✉', 'EMAIL'],
    [58.64, '▦', 'APPS'],
  ];
  return (
    <>
      <Bg t={t} era={E.y1994} spin={12} />
      <div style={{ position: 'absolute', top: 330, left: 110, right: 110 }}>
        {items.map(([at, icon, label], i) => (
          <div key={i} style={{ ...pop(t, at), display: 'flex', alignItems: 'center', gap: 36, marginBottom: 40, padding: '26px 40px', borderRadius: 30, background: 'rgba(255,255,255,0.08)', border: '4px solid rgba(255,255,255,0.25)' }}>
            <div style={{ width: 130, height: 130, borderRadius: 30, background: [C.cyan, C.hot, C.lime][i], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80, color: '#111' }}>{icon}</div>
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 76, color: '#fff' }}>{label}</div>
          </div>
        ))}
      </div>
      <Center top={1060} style={pop(t, 59.94)}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 66, whiteSpace: 'nowrap', color: C.hot, padding: '14px 36px', border: `6px dashed ${C.hot}`, borderRadius: 24 }}>
          “SMARTPHONE” = ???
        </div>
      </Center>
    </>
  );
};

const Slab: React.FC<{ t: number }> = ({ t }) => {
  const k = rise(t, 62.93, 0.4, back);
  return (
    <>
      <Bg t={t} era={E.y2007} spin={30} />
      <Rings t={t} x={540} y={820} at={62.93} color="#fff" n={3} every={0.3} />
      <Center top={mix(1500, 300, rise(t, 62.02, 0.45, back))} style={{ transform: `scale(${mix(1, 1.08, k)})` }}>
        <Smartphone w={500} t={t} glow={1 + k} grid={(t - 62.3) * 1.2} screen="linear-gradient(170deg, #0b1a3a 0%, #142b66 60%, #0b1a3a 100%)" />
      </Center>
    </>
  );
};

const Billions: React.FC<{ t: number }> = ({ t }) => {
  const p = rise(t, 64.85, 0.9);
  const cols = 9;
  return (
    <>
      <Bg t={t} era={E.end} spin={12} />
      {Array.from({ length: cols * 9 }, (_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const d = Math.hypot(c - 4, r) / 9;
        const q = rise(p, d * 0.8, 0.2);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 52 + c * 110,
              top: 540 + r * 98,
              width: 46,
              height: 82,
              borderRadius: 10,
              background: `linear-gradient(160deg, ${['#3b2cff', '#ff2d8a', '#ffb13d', '#3DF2FF'][i % 4]}, #111)`,
              border: '3px solid #222',
              opacity: q * (r > 7 ? 0.35 : 1),
              transform: `scale(${mix(0, 1, q)})`,
            }}
          />
        );
      })}
      <Label t={t} at={64.88} top={330} size={110}>
        BILLIONS
      </Label>
    </>
  );
};

const Next: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.end} spin={30} />
    <Center top={340} style={{ ...pop(t, 66.68), transform: `${pop(t, 66.68).transform} rotate(${Math.sin(t * 3) * 6}deg)` }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 620, lineHeight: 1, color: C.hot, textShadow: `0 0 80px rgba(255,225,77,0.6), 0 20px 0 rgba(0,0,0,0.5)` }}>?</div>
    </Center>
    <Center top={1080} style={pop(t, 67.3)}>
      <Txt size={110}>WHAT COMES NEXT?</Txt>
    </Center>
    <Center top={1640} style={pop(t, 68.2)}>
      <div style={{ padding: '20px 44px', borderRadius: 60, background: C.red, fontFamily: FONT, fontWeight: 900, fontSize: 48, color: '#fff', letterSpacing: 2, boxShadow: '0 10px 0 rgba(0,0,0,0.45)' }}>FOLLOW FOR MORE TECH HISTORY</div>
    </Center>
  </>
);

// ---------- edit ----------
type Cut = { from: number; to: number; C: React.FC<{ t: number }>; enter?: 'whipL' | 'whipR' | 'whipU' | 'punch' | 'cut' };
const yearShot = (i: number): Cut => ({ from: YEARS[i].at - 0.08, to: YEARS[i].to, C: ({ t }) => <YearSlam t={t} i={i} />, enter: 'cut' });
const CUTS: Cut[] = [
  { from: -1, to: 1.16, C: HookPhone, enter: 'cut' },
  { from: 1.16, to: 2.39, C: HookWire, enter: 'whipL' },
  { from: 2.39, to: 4.22, C: HookShout, enter: 'punch' },
  yearShot(0),
  { from: 6.59, to: 8.19, C: BellName, enter: 'punch' },
  { from: 8.19, to: 10.35, C: FirstWords, enter: 'whipL' },
  { from: 10.35, to: 12.69, C: Quote, enter: 'whipU' },
  { from: 12.69, to: 14.3, C: Patent, enter: 'cut' },
  { from: 14.3, to: 17.18, C: SameDay, enter: 'punch' },
  { from: 17.18, to: 18.27, C: Timing, enter: 'punch' },
  yearShot(1),
  { from: 19.65, to: 23.42, C: Exchange, enter: 'whipR' },
  yearShot(2),
  { from: 24.55, to: 27.91, C: Coast, enter: 'whipL' },
  yearShot(3),
  { from: 29.39, to: 30.94, C: CarShot, enter: 'whipR' },
  { from: 30.94, to: 34.73, C: Weight, enter: 'punch' },
  yearShot(4),
  { from: 36.05, to: 41.23, C: Cooper, enter: 'whipU' },
  { from: 41.23, to: 43.52, C: Rival, enter: 'punch' },
  yearShot(5),
  { from: 44.73, to: 48.11, C: Price, enter: 'whipU' },
  { from: 48.11, to: 50.47, C: Stats, enter: 'punch' },
  yearShot(6),
  { from: 51.7, to: 54.05, C: Sms, enter: 'whipL' },
  yearShot(7),
  { from: 55.43, to: 57.54, C: SimonShot, enter: 'whipR' },
  { from: 57.54, to: 60.91, C: Features, enter: 'punch' },
  yearShot(8),
  { from: 62.02, to: 63.91, C: Slab, enter: 'cut' },
  { from: 63.91, to: 66.18, C: Billions, enter: 'punch' },
  { from: 66.18, to: 99, C: Next, enter: 'punch' },
];
const FLASHES = [...YEARS.map((Y) => Y.at + IMPACT), 15.5, 47.5, 62.93, 66.68];

export const Phone: React.FC = () => {
  ensureFonts();
  const f = useCurrentFrame();
  const t = f / P_FPS - OFF;
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      {CUTS.map((c, i) => (
        <Shot key={i} t={t} from={c.from} to={c.to} enter={c.enter}>
          <c.C t={t} />
        </Shot>
      ))}
      <Timeline t={t} />
      <Captions t={t} hideAt={[[66.6, 99]]} />
      <Flash t={t} at={FLASHES} />
      <Vignette />
      <Grain strength={1.6} />
      <div style={{ position: 'absolute', top: 0, left: 0, height: 10, width: `${(f / P_FRAMES) * 100}%`, background: C.hot }} />
      <Audio src={staticFile('phone/mix.wav')} />
    </AbsoluteFill>
  );
};
