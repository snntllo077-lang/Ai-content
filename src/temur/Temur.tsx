import React, { createContext, useContext } from 'react';
import { AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { ensureFonts } from '../components/Fonts';
import { Grain } from '../components/Grain';
import { FONT } from '../lib/brand';
import { back, Captions, Center, cl, Flash, mix, Odometer, pop, rise, rnd, shake, Shot, W } from '../phone/kit';
import { ensureCineFonts } from '../samarkand/cinema';
import { CITY, LL, line, poly, SEAS, MOUNTAINS, RIVERS, wx, wy } from '../samarkand/geo';
import { Dome, Minaret, Portal } from '../samarkand/parts';
import WORDS from './words.json';

// "Amir Temur" — 1080×1920, 60 fps, ~66 s. Timur's likeness follows M. Gerasimov's 1941 skull-based reconstruction.
export const T_W = 1080;
export const T_H = 1920;
export const T_FPS = 60;
const OFF = 0.3;
export const T_FRAMES = Math.round(66.4 * T_FPS);
const words = WORDS as W[];

const G = { gold: '#E8B04B', goldL: '#F6D58A', red: '#E5453A', jade: '#1F5C45', ink: '#F7F0E3', turq: '#2FB8B0', night: '#0B0A10' };
const SERIF = 'Cinzel';
// Cartoon edition: same edit, cartoon stills (temur/toon/*), outlined type, no film grain.
const ToonCtx = createContext(false);
const useToon = () => useContext(ToonCtx);
const OUTLINE = '0 6px 0 #120b04, 3px 3px 0 #120b04, -3px 3px 0 #120b04, 3px -3px 0 #120b04, -3px -3px 0 #120b04';

// ---------- helpers ----------
const Serif: React.FC<{ size: number; color?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ size, color = G.ink, style, children }) => {
  const toon = useToon();
  return (
    <div style={{ fontFamily: SERIF, fontWeight: toon ? 900 : 700, fontSize: size, color, lineHeight: 1.0, textAlign: 'center', letterSpacing: 3, textShadow: toon ? OUTLINE : '0 6px 24px rgba(0,0,0,0.85), 0 2px 0 rgba(0,0,0,0.6)', ...style }}>{children}</div>
  );
};
const Label: React.FC<{ t: number; at: number; top: number; size?: number; color?: string; children: React.ReactNode }> = ({ t, at, top, size = 90, color = G.gold, children }) => (
  <Center top={top} style={pop(t, at)}>
    <Serif size={size} color={color}>
      {children}
    </Serif>
  </Center>
);
const Chip: React.FC<{ t: number; at: number; children: React.ReactNode; bg?: string; color?: string; size?: number }> = ({ t, at, children, bg = G.gold, color = '#140d05', size = 48 }) => (
  <div style={{ ...pop(t, at), display: 'inline-block', padding: '14px 30px', background: bg, color, fontFamily: FONT, fontWeight: 900, fontSize: size, letterSpacing: 3, boxShadow: '0 10px 0 rgba(0,0,0,0.45)', whiteSpace: 'nowrap', ...(useToon() ? { borderRadius: 22, border: '5px solid #120b04', boxShadow: '0 9px 0 #120b04' } : {}) }}>{children}</div>
);
const Tag: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 1330 }) => (
  <div style={{ position: 'absolute', left: 40, top, padding: '8px 16px', background: 'rgba(0,0,0,0.6)', border: '2px solid rgba(255,255,255,0.35)', fontFamily: FONT, fontWeight: 800, fontSize: 24, letterSpacing: 3, color: 'rgba(255,255,255,0.85)' }}>{children}</div>
);

// A still with a slow, directed camera move (Ken Burns) and a grade.
const Still: React.FC<{ t: number; from: number; to: number; src: string; z0?: number; z1?: number; x0?: number; x1?: number; y0?: number; y1?: number; filter?: string }> = ({ t, from, to, src, z0 = 1.05, z1 = 1.18, x0 = 0, x1 = 0, y0 = 0, y1 = 0, filter = 'contrast(1.08) saturate(1.05)' }) => {
  const p = interpolate(t, [from, to], [0, 1], cl);
  const toon = useToon();
  const file = toon ? src.replace('temur/', 'temur/toon/') : src;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Img src={staticFile(file)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${mix(x0, x1, p)}px, ${mix(y0, y1, p)}px) scale(${mix(z0, z1, p)})`, filter }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.75) 100%)' }} />
    </AbsoluteFill>
  );
};

const Dark: React.FC<{ a?: string; b?: string }> = ({ a = '#2a1a0c', b = '#07050a' }) => <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${a} 0%, ${b} 75%)` }} />;

const Embers: React.FC<{ t: number; o?: number }> = ({ t, o = 1 }) => (
  <svg width={1080} height={1920} style={{ position: 'absolute', opacity: o, mixBlendMode: 'screen' }}>
    {Array.from({ length: 45 }, (_, i) => {
      const life = (t * (0.18 + rnd(i) * 0.25) + rnd(i + 7)) % 1;
      const x = rnd(i + 20) * 1080 + Math.sin(t * 1.5 + i) * 30;
      const y = 1900 - life * 1700;
      return <circle key={i} cx={x} cy={y} r={1.5 + rnd(i + 3) * 3} fill="#ffb15a" opacity={Math.sin(life * Math.PI) * 0.8} />;
    })}
  </svg>
);

// ---------- map ----------
const EMPIRE: LL[] = [[32, 40], [36, 41.3], [41, 41.6], [44, 43], [47.5, 44], [51, 47], [55, 46.5], [60, 46.5], [66, 46.5], [69, 44], [72, 43], [75.5, 42], [77, 40], [75.5, 37], [74, 35], [76.5, 32], [77.8, 29], [76.5, 28], [73, 27], [69, 25], [64, 25.5], [58, 25.5], [54, 26.5], [51, 28.5], [48, 30], [46, 31], [43, 31.5], [39, 33], [36.3, 33], [35.5, 35.5], [36, 36.8], [33, 36.5], [30, 37]];
const PL: Record<string, LL> = { kesh: [66.83, 39.05], samarkand: CITY.samarkand, delhi: [77.21, 28.61], damascus: CITY.damascus, ankara: [32.86, 39.93], otrar: [68.3, 42.85], china: [84, 42.5] };
type Cam = { lon: number; lat: number; z: number };
const MapView: React.FC<{ t: number; cam: Cam; children?: React.ReactNode; empire?: number }> = ({ t, cam, children, empire = 0 }) => {
  // world px of the camera centre; the frame shows 1080 px of world at z = 1, centred at y = 820
  const cx = wx(cam.lon);
  const cy = wy(cam.lat);
  const k = cam.z;
  return (
    <AbsoluteFill style={{ background: '#0b1622', overflow: 'hidden' }}>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <defs>
          <radialGradient id="land" cx="50%" cy="45%" r="70%">
            <stop offset="0" stopColor="#6a5232" />
            <stop offset="1" stopColor="#2c2114" />
          </radialGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        <g transform={`translate(540 ${820}) scale(${k}) translate(${-cx} ${-cy})`}>
          <rect x={-500} y={-500} width={3000} height={2200} fill="url(#land)" />
          {MOUNTAINS.map((m, i) => (
            <path key={i} d={poly(m)} fill="#4a3a26" opacity={0.75} />
          ))}
          {RIVERS.map((r, i) => (
            <path key={i} d={line(r)} stroke="#3c7aa0" strokeWidth={3 / k} fill="none" />
          ))}
          {SEAS.map((s, i) => (
            <path key={i} d={poly(s)} fill="#0e2233" stroke="#2c5570" strokeWidth={2 / k} />
          ))}
          {empire > 0 && (
            <g opacity={empire}>
              <path d={poly(EMPIRE)} fill="rgba(232,176,75,0.28)" stroke={G.gold} strokeWidth={5 / k} strokeDasharray={`${4000 * empire} 4000`} />
            </g>
          )}
          {children}
        </g>
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 55% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.75) 100%)' }} />
    </AbsoluteFill>
  );
};
const Pin: React.FC<{ t: number; at: number; p: LL; label: string; k: number; color?: string; below?: boolean }> = ({ t, at, p, label, k, color = G.gold, below }) => {
  const q = rise(t, at, 0.4, back);
  if (q <= 0) return null;
  const x = wx(p[0]);
  const y = wy(p[1]);
  const ring = ((t - at) * 1.2) % 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${q / k})`}>
      <circle r={22 + ring * 50} fill="none" stroke={color} strokeWidth={4} opacity={1 - ring} />
      <circle r={16} fill={color} stroke="#140d05" strokeWidth={4} />
      <text y={below ? 66 : -34} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={46} fill="#fff" stroke="rgba(0,0,0,0.8)" strokeWidth={9} paintOrder="stroke">
        {label}
      </text>
    </g>
  );
};
const Arc: React.FC<{ a: LL; b: LL; p: number; k: number; color?: string; bend?: number }> = ({ a, b, p, k, color = G.red, bend = 0.25 }) => {
  const ax = wx(a[0]);
  const ay = wy(a[1]);
  const bx = wx(b[0]);
  const by = wy(b[1]);
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2 - Math.hypot(bx - ax, by - ay) * bend;
  const L = Math.hypot(bx - ax, by - ay) * 1.15;
  return <path d={`M${ax} ${ay} Q${mx} ${my} ${bx} ${by}`} stroke={color} strokeWidth={7 / k} fill="none" strokeLinecap="round" strokeDasharray={`${L * p} ${L * 2}`} />;
};

// ---------- year slam ----------
type Y = { lab: number; at: number; y: number; label: string; to: number };
const YEARS: Y[] = [
  { lab: 3.06, at: 3.82, y: 1336, label: 'APRIL 9', to: 5.22 },
  { lab: 19.38, at: 19.38, y: 1370, label: 'THE RISE', to: 20.39 },
  { lab: 26.25, at: 26.25, y: 1398, label: 'INDIA', to: 27.35 },
  { lab: 28.29, at: 28.29, y: 1402, label: 'JULY 20', to: 29.36 },
  { lab: 36.38, at: 36.38, y: 1405, label: 'FEBRUARY 18', to: 37.51 },
  { lab: 45.05, at: 45.05, y: 1941, label: 'SAMARKAND · JUNE', to: 46.22 },
];
const IMPACT = 0.28;
const YearSlam: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const Yr = YEARS[i];
  const prev = i === 0 ? 1000 : YEARS[i - 1].y;
  const p = rise(t, Yr.at - 0.04, IMPACT + 0.04);
  const s = shake(t, Yr.at + IMPACT, 26);
  const z = mix(1.25, 1, rise(t, Yr.at + IMPACT - 0.05, 0.25, back));
  return (
    <>
      <Dark a={i === 5 ? '#2a2a2a' : '#3a240e'} b="#050407" />
      <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${t * 8}deg at 50% 45%, rgba(232,176,75,0.07) 0deg 6deg, rgba(0,0,0,0) 6deg 16deg)` }} />
      <Embers t={t} o={0.7} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <Center top={560} style={pop(t, Yr.lab + 0.05)}>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 44, letterSpacing: 10, color: G.gold, padding: '10px 28px', borderTop: `3px solid ${G.gold}`, borderBottom: `3px solid ${G.gold}`, whiteSpace: 'nowrap' }}>{Yr.label}</div>
        </Center>
        <Center top={690} style={{ transform: `scale(${z})`, opacity: t >= Yr.at - 0.04 ? 1 : 0 }}>
          {p < 1 ? (
            <Odometer from={prev} to={Yr.y} p={p} style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 300, color: G.ink, textShadow: '0 14px 30px rgba(0,0,0,0.8)', letterSpacing: 0 }} />
          ) : (
            <Serif size={300} style={{ letterSpacing: 0, lineHeight: 1 }}>
              {Yr.y}
            </Serif>
          )}
        </Center>
      </div>
    </>
  );
};

// ---------- shots ----------
const Title: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Still t={t} from={-0.3} to={0.8} src="temur/timur.png" z0={1.25} z1={1.12} y0={60} y1={40} />
    <Center top={1080} style={pop(t, -0.1)}>
      <div>
        <Serif size={124} color={G.goldL}>
          AMIR TEMUR
        </Serif>
        <Serif size={40} style={{ marginTop: 16, letterSpacing: 12 }}>
          1336 – 1405
        </Serif>
      </div>
    </Center>
  </>
);

const HookMap: React.FC<{ t: number }> = ({ t }) => {
  const cam = { lon: 56, lat: 33, z: mix(0.82, 0.9, rise(t, 0.8, 1.2)) };
  return (
    <MapView t={t} cam={cam}>
      <Arc a={PL.delhi} b={PL.damascus} p={rise(t, 1.0, 0.8)} k={cam.z} color={G.red} bend={0.3} />
      <Pin t={t} at={0.8} p={PL.delhi} label="DELHI" k={cam.z} below />
      <Pin t={t} at={1.2} p={PL.damascus} label="DAMASCUS" k={cam.z} below />
    </MapView>
  );
};

const Leg: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Still t={t} from={2.01} to={3.06} src="temur/young.png" z0={1.7} z1={1.85} x0={60} x1={60} y0={-330} y1={-360} />
    <Label t={t} at={2.31} top={360} size={96} color={G.red}>
      A CRIPPLED LEG
    </Label>
  </>
);

const Kesh: React.FC<{ t: number }> = ({ t }) => {
  const cam = { lon: 66.9, lat: 39.4, z: mix(2.2, 2.7, rise(t, 5.22, 3)) };
  return (
    <>
      <MapView t={t} cam={cam}>
        <Pin t={t} at={5.42} p={PL.kesh} label="KESH" k={cam.z} below />
        <Pin t={t} at={5.9} p={PL.samarkand} label="SAMARKAND" k={cam.z} color="#cfc4ad" />
      </MapView>
      <Label t={t} at={6.42} top={330} size={60} color={G.ink}>
        TODAY: SHAHRISABZ,
        <br />
        <span style={{ color: G.gold }}>UZBEKISTAN</span>
      </Label>
      <Center top={1180} style={pop(t, 7.31)}>
        <Chip t={t} at={7.31}>A BOY IS BORN</Chip>
      </Center>
    </>
  );
};

const Iron: React.FC<{ t: number }> = ({ t }) => {
  const hit = rise(t, 10.88, 0.3, back);
  return (
    <>
      <Dark a="#2b2b30" b="#050507" />
      <Embers t={t} o={hit} />
      <Center top={520} style={pop(t, 8.8)}>
        <Serif size={190} color={G.ink} style={{ letterSpacing: 18 }}>
          TEMÜR
        </Serif>
      </Center>
      <Center top={760} style={pop(t, 9.58)}>
        <Serif size={46} color="rgba(255,255,255,0.75)" style={{ letterSpacing: 10 }}>
          IN TURKIC MEANS
        </Serif>
      </Center>
      <Center top={880} style={{ opacity: Math.min(1, hit * 2), transform: `scale(${mix(1.8, 1, hit)})` }}>
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 230, letterSpacing: 16, background: 'linear-gradient(180deg, #f4f6f8 0%, #8d949c 45%, #e6e9ec 55%, #5d636a 100%)', WebkitBackgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.9))' }}>IRON</div>
      </Center>
    </>
  );
};

const Arrows: React.FC<{ t: number }> = ({ t }) => {
  const hits = [12.65, 13.55, 14.25];
  const red = hits.reduce((m, h) => Math.max(m, t >= h && t < h + 0.25 ? 1 - (t - h) / 0.25 : 0), 0);
  const s = hits.reduce((acc, h) => {
    const k = shake(t, h, 22);
    return { x: acc.x + k.x, y: acc.y + k.y };
  }, { x: 0, y: 0 });
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <Still t={t} from={11.45} to={16.63} src="temur/young.png" z0={1.08} z1={1.22} y0={20} y1={-40} />
      </div>
      <AbsoluteFill style={{ background: G.red, opacity: red * 0.35, mixBlendMode: 'multiply' }} />
      <Label t={t} at={11.55} top={300} size={70} color={G.ink}>
        IN HIS 20s
      </Label>
      <div style={{ position: 'absolute', left: 60, top: 1180, display: 'flex', gap: 20 }}>
        <Chip t={t} at={13.55} bg={G.red} color="#fff">
          RIGHT LEG
        </Chip>
        <Chip t={t} at={14.25} bg={G.red} color="#fff">
          RIGHT HAND
        </Chip>
      </div>
      <Center top={420} style={pop(t, 15.27)}>
        <Chip t={t} at={15.27} size={54}>
          LIMPS FOR LIFE
        </Chip>
      </Center>
    </>
  );
};

const Lame: React.FC<{ t: number }> = ({ t }) => {
  const m = rise(t, 18.6, 0.5);
  return (
    <>
      <Dark a="#3a1a10" b="#060305" />
      <Embers t={t} o={0.6} />
      <Label t={t} at={16.83} top={420} size={52} color={G.ink}>
        HIS ENEMIES CALL HIM
      </Label>
      <Center top={620} style={{ ...pop(t, 17.63), opacity: (1 - m) * Math.min(1, rise(t, 17.63, 0.12)) }}>
        <div>
          <Serif size={130} color={G.gold}>
            TIMUR-I LANG
          </Serif>
          <Serif size={40} style={{ marginTop: 18, letterSpacing: 8 }}>
            “TIMUR THE LAME”
          </Serif>
        </div>
      </Center>
      <Center top={660} style={{ opacity: m, transform: `scale(${mix(1.5, 1, m)})` }}>
        <Serif size={150} color={G.goldL}>
          TAMERLANE
        </Serif>
      </Center>
    </>
  );
};

const City: React.FC<{ t: number }> = ({ t }) => {
  const up = rise(t, 20.39, 1.2);
  return (
    <>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #1a2140 0%, #6a3d4a 45%, #e59a5a 72%, #f3c27a 80%)' }} />
      <div style={{ position: 'absolute', left: 540 - 960 * 0.75, top: 1400 - 1080 * 0.75 - 260 + (1 - up) * 200, width: 1920, height: 1080, transform: 'scale(0.75)', transformOrigin: '0 0' }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080">
          <Portal x={560} y0={860} w={300} h={420} mode="timurid" />
          <Portal x={1060} y0={860} w={300} h={420} mode="timurid" />
          <Dome cx={960} y0={860} w={300} h={260} drum={140} mode="timurid" ribbed />
          <Minaret cx={430} y0={860} w={60} h={520} mode="timurid" />
          <Minaret cx={1490} y0={860} w={60} h={520} mode="timurid" />
          <rect x={0} y={860} width={1920} height={220} fill="#3a2414" />
        </svg>
      </div>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(0,0,0,0.85) 100%)' }} />
      <Label t={t} at={21.79} top={330} size={110} color={G.ink}>
        SAMARKAND
      </Label>
      <Center top={470} style={pop(t, 22.69)}>
        <Chip t={t} at={22.69}>HIS CAPITAL</Chip>
      </Center>
    </>
  );
};

const NotKhan: React.FC<{ t: number }> = ({ t }) => {
  const x = rise(t, 24.35, 0.25);
  return (
    <>
      <Still t={t} from={23.17} to={26.25} src="temur/timur.png" z0={1.1} z1={1.2} y0={80} y1={60} filter="contrast(1.1) saturate(0.9) brightness(0.8)" />
      <Center top={980} style={pop(t, 24.27)}>
        <div style={{ position: 'relative' }}>
          <Serif size={150} color="rgba(255,255,255,0.9)">
            KHAN
          </Serif>
          <div style={{ position: 'absolute', left: -30, right: -30, top: '45%', height: 16, background: G.red, transform: `scaleX(${x}) rotate(-6deg)` }} />
        </div>
      </Center>
      <Center top={1180} style={pop(t, 25.01)}>
        <div>
          <Serif size={130} color={G.goldL}>
            AMIR
          </Serif>
          <Serif size={40} style={{ marginTop: 10, letterSpacing: 10 }}>
            = COMMANDER
          </Serif>
        </div>
      </Center>
    </>
  );
};

const Delhi: React.FC<{ t: number }> = ({ t }) => {
  const cam = { lon: 72, lat: 32, z: 1.7 };
  return (
    <>
      <MapView t={t} cam={cam}>
        <Arc a={PL.samarkand} b={PL.delhi} p={rise(t, 27.35, 0.6)} k={cam.z} />
        <Pin t={t} at={27.2} p={PL.samarkand} label="SAMARKAND" k={cam.z} color="#cfc4ad" />
        <Pin t={t} at={27.4} p={PL.delhi} label="DELHI" k={cam.z} color={G.red} below />
      </MapView>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${540 + (wx(PL.delhi[0]) - wx(cam.lon)) * cam.z}px ${820 + (wy(PL.delhi[1]) - wy(cam.lat)) * cam.z}px, rgba(255,90,40,${0.55 * rise(t, 27.85, 0.2)}) 0%, rgba(0,0,0,0) 30%)`, mixBlendMode: 'screen' }} />
    </>
  );
};

const Ankara: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Still t={t} from={29.36} to={33.59} src="temur/battle.png" z0={1.25} z1={1.06} y0={-120} y1={0} />
    <Label t={t} at={29.46} top={300} size={100} color={G.ink}>
      ANKARA
    </Label>
    <Center top={1200} style={pop(t, 32.46)}>
      <Chip t={t} at={32.46} bg={G.red} color="#fff">
        SULTAN BAYEZID I — CAPTURED
      </Chip>
    </Center>
  </>
);

const Empire: React.FC<{ t: number }> = ({ t }) => {
  const cam = { lon: 54, lat: 35.5, z: mix(0.95, 0.88, rise(t, 33.59, 2.5)) };
  return (
    <>
      <MapView t={t} cam={cam} empire={rise(t, 33.69, 1.4)}>
        <Pin t={t} at={33.8} p={PL.samarkand} label="SAMARKAND" k={cam.z} />
        <Pin t={t} at={35.09} p={PL.ankara} label="ANATOLIA" k={cam.z} color="#cfc4ad" />
        <Pin t={t} at={35.89} p={PL.delhi} label="INDIA" k={cam.z} color="#cfc4ad" below />
      </MapView>
      <Label t={t} at={34.19} top={300} size={80} color={G.goldL}>
        THE TIMURID EMPIRE
      </Label>
      <div style={{ position: 'absolute', right: 40, top: 1290, fontFamily: FONT, fontWeight: 800, fontSize: 24, letterSpacing: 3, color: 'rgba(255,255,255,0.6)' }}>≈ MAXIMUM EXTENT</div>
    </>
  );
};

const Otrar: React.FC<{ t: number }> = ({ t }) => {
  const cam = { lon: 70, lat: 41, z: 2.2 };
  const p = rise(t, 38.41, 2.4);
  return (
    <>
      <MapView t={t} cam={cam}>
        <Arc a={PL.samarkand} b={PL.china} p={p * 0.95} k={cam.z} color="rgba(232,176,75,0.35)" bend={0.12} />
        <Arc a={PL.samarkand} b={PL.otrar} p={rise(t, 38.41, 2.3)} k={cam.z} color={G.gold} bend={0.12} />
        <Pin t={t} at={37.6} p={PL.samarkand} label="SAMARKAND" k={cam.z} below />
        <Pin t={t} at={40.91} p={PL.otrar} label="OTRAR" k={cam.z} color={G.red} />
      </MapView>
      <Label t={t} at={38.91} top={320} size={88} color={G.ink}>
        → CHINA
      </Label>
      <Center top={460} style={pop(t, 37.71)}>
        <Chip t={t} at={37.71}>AGE 68</Chip>
      </Center>
      <AbsoluteFill style={{ background: '#000', opacity: 0.45 * rise(t, 40.91, 0.5) }} />
      <Center top={1120} style={pop(t, 41.0)}>
        <Serif size={80} color={G.red}>
          DIES ON THE WAY
        </Serif>
      </Center>
    </>
  );
};

const Mausoleum: React.FC<{ t: number }> = ({ t }) => {
  const jade = rise(t, 43.41, 0.6);
  return (
    <>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #0a1030 0%, #1b2552 55%, #3a3050 80%)' }} />
      <svg width={1080} height={1920} style={{ position: 'absolute', opacity: 1 - jade * 0.85 }}>
        {Array.from({ length: 80 }, (_, i) => (
          <circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 99) * 700} r={1 + rnd(i + 5) * 2} fill="#fff" opacity={0.5 + 0.4 * Math.sin(t * 2 + i)} />
        ))}
        <g transform="translate(-420 120) scale(1)">
          <Dome cx={960} y0={1060} w={420} h={380} drum={240} mode="timurid" ribbed />
          <rect x={700} y={1060} width={520} height={420} fill="#C9A46A" />
          <rect x={700} y={1060} width={520} height={40} fill={G.turq} />
          <path d="M840 1480 V1240 Q960 1140 1080 1240 V1480 Z" fill="#1D3F8E" />
          <Minaret cx={640} y0={1480} w={70} h={560} mode="timurid" />
          <Minaret cx={1280} y0={1480} w={70} h={560} mode="timurid" />
          <rect x={0} y={1480} width={1920} height={500} fill="#20160e" />
        </g>
      </svg>
      <Label t={t} at={41.81} top={300} size={74} color={G.ink}>
        GUR-E-AMIR
        <br />
        <span style={{ fontSize: 44, color: G.gold }}>SAMARKAND</span>
      </Label>
      {/* the jade slab */}
      <Center top={mix(1900, 780, jade)}>
        <div style={{ width: 340, height: 560, background: 'linear-gradient(135deg, #0f2a20 0%, #1F5C45 35%, #0c241b 60%, #24684f 100%)', boxShadow: '0 40px 80px rgba(0,0,0,0.8), inset 0 0 40px rgba(0,0,0,0.6)', border: '6px solid #0a1d16', position: 'relative' }}>
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} style={{ position: 'absolute', left: 40, right: 40, top: 40 + i * 58, height: 14, borderRadius: 7, background: 'rgba(170,220,190,0.18)', width: `${55 + rnd(i) * 30}%` }} />
          ))}
          <div style={{ position: 'absolute', left: '50%', top: '42%', width: 4, height: 300, background: 'rgba(0,0,0,0.6)', transform: 'rotate(18deg)' }} />
        </div>
      </Center>
      <Center top={1320} style={pop(t, 44.21)}>
        <Chip t={t} at={44.21} bg="#2c8a66" color="#fff">
          DARK GREEN JADE
        </Chip>
      </Center>
    </>
  );
};

const Tomb41: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Still t={t} from={46.22} to={50.02} src="temur/tomb1941.png" z0={1.05} z1={1.2} y0={0} y1={-40} filter="contrast(1.15) brightness(0.95)" />
    <Label t={t} at={46.72} top={300} size={64} color={G.ink}>
      SOVIET SCIENTISTS
      <br />
      OPEN THE TOMB
    </Label>
    <Center top={1100} style={pop(t, 48.25)}>
      <div style={{ padding: '18px 34px', background: 'rgba(0,0,0,0.75)', border: `3px solid ${G.red}`, textAlign: 'center' }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 28, letterSpacing: 8, color: G.red }}>LEGEND</div>
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 64, color: '#fff', marginTop: 8 }}>A CURSE?</div>
      </div>
    </Center>
    <Tag>ILLUSTRATION · NOT AN ARCHIVE PHOTO</Tag>
  </>
);

const Invasion: React.FC<{ t: number }> = ({ t }) => {
  const s = shake(t, 50.92, 30);
  return (
    <>
      <Dark a="#3a0c0c" b="#050203" />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <Center top={420} style={pop(t, 50.02)}>
          <div style={{ width: 520, background: '#f2ece0', boxShadow: '0 30px 60px rgba(0,0,0,0.7)', textAlign: 'center', transform: 'rotate(-3deg)' }}>
            <div style={{ background: G.red, color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 56, padding: '16px 0', letterSpacing: 6 }}>JUNE 1941</div>
            <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 280, color: '#1a1410', lineHeight: 1.1 }}>22</div>
            <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 38, color: '#555', paddingBottom: 24, letterSpacing: 4 }}>SUNDAY</div>
          </div>
        </Center>
        <Label t={t} at={50.92} top={1060} size={70} color={G.red}>
          GERMANY INVADES
          <br />
          THE USSR
        </Label>
      </div>
    </>
  );
};

const Bones: React.FC<{ t: number }> = ({ t }) => {
  const k = rise(t, 52.72, 0.8);
  const knee = rise(t, 55.78, 0.3);
  return (
    <>
      <Dark a="#10233a" b="#02050a" />
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(120,190,255,0.08) 2px, transparent 2px), linear-gradient(90deg, rgba(120,190,255,0.08) 2px, transparent 2px)', backgroundSize: '60px 60px' }} />
      <svg width={1080} height={1920} style={{ position: 'absolute', opacity: k }}>
        {/* stylised X-ray of the legs: right leg (viewer's left) fused at the knee */}
        {[
          { x: 420, bad: true },
          { x: 660, bad: false },
        ].map(({ x, bad }) => (
          <g key={x} stroke="#cfe6ff" strokeWidth={6} fill="rgba(200,230,255,0.25)">
            <path d={`M${x - 24} 520 Q${x - 40} 600 ${x - 26} 700 L${x - 30} 940 Q${x} 975 ${x + 30} 940 L${x + 26} 700 Q${x + 40} 600 ${x + 24} 520 Z`} />
            <ellipse cx={x} cy={510} rx={44} ry={36} />
            <ellipse cx={x} cy={985} rx={50} ry={34} fill={bad ? `rgba(229,69,58,${0.3 + 0.5 * knee})` : 'rgba(200,230,255,0.25)'} />
            <path d={`M${x - 26} 1020 L${x - 22} 1380 Q${x} 1400 ${x + 22} 1380 L${x + 26} 1020 Z`} />
            <path d={`M${x + 34} 1030 L${x + 40} 1370`} strokeWidth={10} />
          </g>
        ))}
        <circle cx={420} cy={985} r={70 + 10 * Math.sin(t * 8)} fill="none" stroke={G.red} strokeWidth={8} opacity={knee} />
        {/* height ruler */}
        <g opacity={rise(t, 54.22, 0.3)}>
          <line x1={880} y1={300} x2={880} y2={1400} stroke={G.gold} strokeWidth={5} />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={860} x2={900} y1={300 + i * 100} y2={300 + i * 100} stroke={G.gold} strokeWidth={4} />
          ))}
        </g>
      </svg>
      <div style={{ position: 'absolute', right: 30, top: 1250, ...pop(t, 54.22) }}>
        <Serif size={70} color={G.goldL}>
          ≈ 172 CM
        </Serif>
      </div>
      <div style={{ position: 'absolute', left: 60, top: 1250, ...pop(t, 55.78) }}>
        <Chip t={t} at={55.78} bg={G.red} color="#fff">
          RIGHT LEG: LAME
        </Chip>
      </div>
      <Label t={t} at={52.92} top={260} size={60} color={G.ink}>
        THE BONES TOLD THE TRUTH
      </Label>
    </>
  );
};

const Skull: React.FC<{ o: number }> = ({ o }) => (
  <svg width={600} height={760} viewBox="0 0 300 380" style={{ opacity: o }}>
    <g fill="none" stroke="#e9dcc2" strokeWidth={4}>
      <path d="M150 20 C70 20 40 90 45 160 C48 200 60 220 70 240 L80 290 C90 300 110 300 120 296 L180 296 C190 300 210 300 220 290 L230 240 C240 220 252 200 255 160 C260 90 230 20 150 20 Z" fill="rgba(233,220,194,0.12)" />
      <ellipse cx={108} cy={178} rx={30} ry={26} fill="rgba(0,0,0,0.6)" />
      <ellipse cx={192} cy={178} rx={30} ry={26} fill="rgba(0,0,0,0.6)" />
      <path d="M150 200 L136 238 L164 238 Z" fill="rgba(0,0,0,0.6)" />
      <path d="M95 296 L95 330 Q150 352 205 330 L205 296" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={104 + i * 12} y1={300} x2={104 + i * 12} y2={322} />
      ))}
      <path d="M60 120 Q150 100 240 120" strokeDasharray="6 8" opacity={0.6} />
    </g>
  </svg>
);

const Rebuild: React.FC<{ t: number }> = ({ t }) => {
  const r = rise(t, 58.65, 1.0);
  return (
    <>
      <Dark a="#2a2216" b="#050407" />
      <div style={{ position: 'absolute', inset: 0, opacity: r }}>
        <Still t={t} from={58.65} to={59.91} src="temur/timur.png" z0={1.2} z1={1.15} y0={40} y1={30} />
      </div>
      <Center top={440} style={{ transform: `scale(${mix(1, 1.08, rise(t, 56.65, 2))})` }}>
        <Skull o={1 - r * 0.85} />
      </Center>
      {/* reconstruction grid lines */}
      <svg width={1080} height={1920} style={{ position: 'absolute', opacity: (1 - r) * 0.5 }}>
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1={240 + i * 46} y1={420} x2={240 + i * 46} y2={1200} stroke={G.gold} strokeWidth={1.5} strokeDasharray="6 10" />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: 60, top: 1160, ...pop(t, 57.65) }}>
        <Serif size={60} color={G.goldL} style={{ textAlign: 'left' }}>
          MIKHAIL GERASIMOV
        </Serif>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 28, letterSpacing: 6, color: 'rgba(255,255,255,0.8)', marginTop: 10 }}>ANTHROPOLOGIST · 1941</div>
      </div>
    </>
  );
};

const Face: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Still t={t} from={59.91} to={61.28} src="temur/timur.png" z0={1.32} z1={1.4} y0={170} y1={170} />
    <Tag top={300}>LIKENESS BASED ON GERASIMOV&apos;S RECONSTRUCTION</Tag>
  </>
);

const Finale: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Still t={t} from={61.28} to={66.2} src="temur/timur.png" z0={1.08} z1={1.0} y0={40} y1={20} filter="contrast(1.1) saturate(0.9) brightness(0.75)" />
    <Embers t={t} o={0.8} />
    <Center top={1000} style={pop(t, 61.28)}>
      <Serif size={96} color={G.ink}>
        IRON BY NAME.
      </Serif>
    </Center>
    <Center top={1130} style={pop(t, 62.2)}>
      <Serif size={96} color={G.goldL}>
        IRON BY WILL.
      </Serif>
    </Center>
    <Center top={1640} style={pop(t, 63.6)}>
      <div style={{ padding: '18px 40px', background: G.gold, fontFamily: FONT, fontWeight: 900, fontSize: 44, color: '#140d05', letterSpacing: 3, boxShadow: '0 10px 0 rgba(0,0,0,0.45)' }}>FOLLOW FOR MORE LEGENDS</div>
    </Center>
  </>
);

// ---------- edit ----------
type Cut = { from: number; to: number; C: React.FC<{ t: number }>; enter?: 'whipL' | 'whipR' | 'whipU' | 'punch' | 'cut' };
const yearShot = (i: number): Cut => ({ from: YEARS[i].lab - 0.08, to: YEARS[i].to, C: ({ t }) => <YearSlam t={t} i={i} />, enter: 'cut' });
const CUTS: Cut[] = [
  { from: -1, to: 0.8, C: Title, enter: 'cut' },
  { from: 0.8, to: 2.01, C: HookMap, enter: 'whipL' },
  { from: 2.01, to: 2.98, C: Leg, enter: 'punch' },
  yearShot(0),
  { from: 5.22, to: 8.2, C: Kesh, enter: 'whipU' },
  { from: 8.2, to: 11.45, C: Iron, enter: 'punch' },
  { from: 11.45, to: 16.63, C: Arrows, enter: 'whipR' },
  { from: 16.63, to: 19.3, C: Lame, enter: 'punch' },
  yearShot(1),
  { from: 20.39, to: 23.17, C: City, enter: 'whipU' },
  { from: 23.17, to: 26.17, C: NotKhan, enter: 'punch' },
  yearShot(2),
  { from: 27.35, to: 28.21, C: Delhi, enter: 'whipL' },
  yearShot(3),
  { from: 29.36, to: 33.59, C: Ankara, enter: 'punch' },
  { from: 33.59, to: 36.3, C: Empire, enter: 'whipR' },
  yearShot(4),
  { from: 37.51, to: 41.51, C: Otrar, enter: 'whipL' },
  { from: 41.51, to: 44.97, C: Mausoleum, enter: 'whipU' },
  yearShot(5),
  { from: 46.22, to: 50.02, C: Tomb41, enter: 'punch' },
  { from: 50.02, to: 52.72, C: Invasion, enter: 'punch' },
  { from: 52.72, to: 56.65, C: Bones, enter: 'whipR' },
  { from: 56.65, to: 59.91, C: Rebuild, enter: 'punch' },
  { from: 59.91, to: 61.28, C: Face, enter: 'cut' },
  { from: 61.28, to: 99, C: Finale, enter: 'punch' },
];
const FLASHES = [...YEARS.map((Yr) => Yr.at + IMPACT), 10.88, 12.65, 13.55, 14.25, 27.85, 50.92, 58.65];

// Thin top bar: era progress 1336 → 1405 (and the epilogue).
const Progress: React.FC<{ f: number }> = ({ f }) => <div style={{ position: 'absolute', top: 0, left: 0, height: 8, width: `${(f / T_FRAMES) * 100}%`, background: G.gold }} />;

export const Temur: React.FC = () => {
  ensureFonts();
  ensureCineFonts();
  const f = useCurrentFrame();
  const t = f / T_FPS - OFF;
  return (
    <AbsoluteFill style={{ background: G.night }}>
      {CUTS.map((c, i) => (
        <Shot key={i} t={t} from={c.from} to={c.to} enter={c.enter} push={0.04}>
          <c.C t={t} />
        </Shot>
      ))}
      <Captions t={t} ws={words} hot={G.gold} hideAt={[[61.2, 99]]} />
      <Flash t={t} at={FLASHES} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,60,80,0.08), rgba(255,170,90,0.10))', mixBlendMode: 'soft-light' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)' }} />
      {useToon() ? null : <Grain strength={1.8} />}
      <Progress f={f} />
      <Audio src={staticFile('temur/mix.wav')} />
    </AbsoluteFill>
  );
};


export const TemurToon: React.FC = () => (
  <ToonCtx.Provider value>
    <Temur />
  </ToonCtx.Provider>
);
