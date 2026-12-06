import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { ensureFonts } from '../components/Fonts';
import { Grain } from '../components/Grain';
import { FONT } from '../lib/brand';
import { back, Bg, C, Captions, Center, cl, ease, Era, Flash, mix, Odometer, pop, rise, rnd, shake, Shot, Txt, Vignette, W } from '../phone/kit';
import WORDS from './words.json';

// "How the Internet was born" — 1080×1920, 60 fps, ~68 s, fast cuts pinned to word times (src/internet/words.json).
export const I_W = 1080;
export const I_H = 1920;
export const I_FPS = 60;
const OFF = 0.3;
export const I_FRAMES = Math.round(68.2 * I_FPS);
const words = WORDS as W[];

const MONO = 'JetBrains Mono';
let monoLoaded = false;
const ensureMono = () => {
  if (monoLoaded) return;
  monoLoaded = true;
  for (const w of ['700', '800']) loadFont({ family: MONO, url: staticFile(`fonts/mono/jetbrains-mono-latin-${w}-normal.woff2`), weight: w, format: 'woff2' });
};

const K = { cyan: '#3DF2FF', mag: '#FF3DCB', green: '#39FF88', red: '#FF3B5C', hot: C.hot };
const E: Record<string, Era> = {
  hook: { a: '#0f2a5c', b: '#02040c', ray: 'rgba(61,242,255,0.07)' },
  crash: { a: '#5c0f1c', b: '#0c0204', ray: 'rgba(255,60,90,0.08)' },
  y1969: { a: '#0b3d24', b: '#010a05', ray: 'rgba(57,255,136,0.07)' },
  y1971: { a: '#103a5e', b: '#020812', ray: 'rgba(61,242,255,0.07)' },
  y1974: { a: '#3a1a6b', b: '#070214', ray: 'rgba(180,120,255,0.08)' },
  y1983: { a: '#6b1a50', b: '#12030d', ray: 'rgba(255,61,203,0.08)' },
  y1989: { a: '#123a7a', b: '#020818', ray: 'rgba(120,170,255,0.08)' },
  y1993: { a: '#0f5a52', b: '#02100e', ray: 'rgba(80,255,220,0.07)' },
  y1998: { a: '#2a3550', b: '#05070c', ray: 'rgba(200,210,255,0.06)' },
  y2005: { a: '#6a1515', b: '#100303', ray: 'rgba(255,90,90,0.08)' },
  end: { a: '#1a2a7a', b: '#03040f', ray: 'rgba(61,242,255,0.09)' },
};

// ---------- shared pieces ----------
const Mono: React.FC<{ size: number; color?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ size, color = K.green, style, children }) => (
  <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: size, color, lineHeight: 1.1, textShadow: `0 0 22px ${color}88`, ...style }}>{children}</div>
);

const Label: React.FC<{ t: number; at: number; top: number; children: React.ReactNode; color?: string; size?: number }> = ({ t, at, top, children, color = K.hot, size = 92 }) => (
  <Center top={top} style={pop(t, at)}>
    <Txt size={size} color={color} style={{ textShadow: '0 8px 0 rgba(0,0,0,0.55)' }}>
      {children}
    </Txt>
  </Center>
);

const Chip: React.FC<{ t: number; at: number; children: React.ReactNode; bg?: string; color?: string; size?: number }> = ({ t, at, children, bg = K.hot, color = '#111', size = 56 }) => (
  <div style={{ ...pop(t, at), display: 'inline-block', padding: '14px 32px', borderRadius: 20, background: bg, color, fontFamily: FONT, fontWeight: 900, fontSize: size, boxShadow: '0 12px 0 rgba(0,0,0,0.45)', whiteSpace: 'nowrap' }}>{children}</div>
);

const Name: React.FC<{ t: number; at: number; top: number; first: string; last: string; sub: string; left?: number }> = ({ t, at, top, first, last, sub, left = 70 }) => (
  <div style={{ position: 'absolute', left, top, ...pop(t, at) }}>
    <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 96, color: '#fff', lineHeight: 0.95, textShadow: '0 8px 0 rgba(0,0,0,0.5)' }}>
      {first}
      <br />
      <span style={{ color: K.hot }}>{last}</span>
    </div>
    <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 36, color: 'rgba(255,255,255,0.85)', letterSpacing: 6, marginTop: 12 }}>{sub}</div>
  </div>
);

const Scanlines: React.FC<{ o?: number }> = ({ o = 0.25 }) => <AbsoluteFill style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0 2px, transparent 2px 5px)', opacity: o }} />;

// Glitch bands: displaced colored slices for a short window after `at`.
const Glitch: React.FC<{ t: number; at: number[]; dur?: number }> = ({ t, at, dur = 0.35 }) => {
  const a = at.find((x) => t >= x && t < x + dur);
  if (a === undefined) return null;
  const f = Math.floor((t - a) * 30);
  const k = 1 - (t - a) / dur;
  return (
    <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
      {Array.from({ length: 9 }, (_, i) => {
        const r = rnd(i * 17 + f * 3 + a * 10);
        return <div key={i} style={{ position: 'absolute', left: (r - 0.5) * 160 * k, top: rnd(i + f * 7 + a) * 1900, width: 1080, height: 8 + rnd(i + f) * 70, background: i % 3 === 0 ? K.red : i % 3 === 1 ? K.cyan : 'rgba(255,255,255,0.8)', opacity: 0.45 * k }} />;
      })}
    </AbsoluteFill>
  );
};

// Network of glowing nodes and links.
type Node = { x: number; y: number; label?: string };
const Net: React.FC<{ t: number; nodes: Node[]; links: [number, number, number][]; color?: string; r?: number; labelSize?: number }> = ({ t, nodes, links, color = K.cyan, r = 26, labelSize = 40 }) => (
  <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
    {links.map(([a, b, at], i) => {
      const p = rise(t, at, 0.5);
      if (p <= 0) return null;
      const A = nodes[a];
      const B = nodes[b];
      const k = ((t - at) * 0.9 + rnd(i)) % 1;
      return (
        <g key={i}>
          <line x1={A.x} y1={A.y} x2={mix(A.x, B.x, p)} y2={mix(A.y, B.y, p)} stroke={color} strokeWidth={6} opacity={0.75} />
          {p >= 1 && <circle cx={mix(A.x, B.x, k)} cy={mix(A.y, B.y, k)} r={10} fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${color})` }} />}
        </g>
      );
    })}
    {nodes.map((n, i) => (
      <g key={i}>
        <circle cx={n.x} cy={n.y} r={r + 10 + 6 * Math.sin(t * 4 + i)} fill={color} opacity={0.18} />
        <circle cx={n.x} cy={n.y} r={r} fill={color} />
        <circle cx={n.x} cy={n.y} r={r * 0.45} fill="#fff" />
        {n.label && (
          <text x={n.x} y={n.y + r + labelSize + 8} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={labelSize} fill="#fff" stroke="rgba(0,0,0,0.7)" strokeWidth={8} paintOrder="stroke">
            {n.label}
          </text>
        )}
      </g>
    ))}
  </svg>
);

// Dot globe (orthographic sphere of dots), rotating.
const Globe: React.FC<{ t: number; size?: number; p?: number; color?: string }> = ({ t, size = 760, p = 1, color = K.cyan }) => {
  const pts: React.ReactNode[] = [];
  const R = size / 2;
  let i = 0;
  for (let la = -80; la <= 80; la += 10) {
    const n = Math.max(6, Math.round(36 * Math.cos((la * Math.PI) / 180)));
    for (let k = 0; k < n; k++) {
      const lo = (k / n) * 360 + t * 22;
      const phi = (la * Math.PI) / 180;
      const lam = (lo * Math.PI) / 180;
      const z = Math.cos(phi) * Math.cos(lam);
      if (z < -0.05) continue;
      const x = R + R * Math.cos(phi) * Math.sin(lam);
      const y = R - R * Math.sin(phi);
      const on = rnd(i++) < p;
      pts.push(<circle key={`${la}-${k}`} cx={x} cy={y} r={3 + 4 * z} fill={on ? color : 'rgba(255,255,255,0.15)'} opacity={0.35 + 0.65 * z} />);
    }
  }
  return (
    <svg width={size} height={size}>
      <circle cx={R} cy={R} r={R} fill="rgba(61,242,255,0.06)" stroke="rgba(61,242,255,0.35)" strokeWidth={3} />
      {pts}
    </svg>
  );
};

const Terminal: React.FC<{ w?: number; h?: number; title?: string; children: React.ReactNode; border?: string }> = ({ w = 920, h = 760, title = 'UCLA · SDS SIGMA 7', children, border = K.green }) => (
  <div style={{ width: w, height: h, borderRadius: 26, background: '#020a05', border: `6px solid ${border}`, boxShadow: `0 0 60px ${border}55, 0 30px 60px rgba(0,0,0,0.6)`, overflow: 'hidden', position: 'relative' }}>
    <div style={{ height: 70, background: border, display: 'flex', alignItems: 'center', padding: '0 28px', fontFamily: MONO, fontWeight: 800, fontSize: 32, color: '#021' }}>{title}</div>
    <div style={{ padding: 40 }}>{children}</div>
    <Scanlines o={0.35} />
  </div>
);

const Cursor: React.FC<{ t: number; color?: string }> = ({ t, color = K.green }) => <span style={{ display: 'inline-block', width: '0.55em', height: '0.95em', background: color, verticalAlign: 'text-bottom', opacity: Math.floor(t * 3) % 2 ? 1 : 0 }} />;

// ---------- year slams ----------
type Y = { lab: number; at: number; y: number; label: string; era: Era; to: number };
const YEARS: Y[] = [
  { lab: 4.73, at: 5.83, y: 1969, label: 'OCTOBER 29', era: E.y1969, to: 7.08 },
  { lab: 21.86, at: 21.86, y: 1971, label: 'THE FIRST EMAIL', era: E.y1971, to: 23.02 },
  { lab: 29.04, at: 29.04, y: 1974, label: 'A COMMON LANGUAGE', era: E.y1974, to: 30.23 },
  { lab: 35.79, at: 36.69, y: 1983, label: 'JANUARY 1', era: E.y1983, to: 37.86 },
  { lab: 42.53, at: 42.53, y: 1989, label: 'CERN · GENEVA', era: E.y1989, to: 43.55 },
  { lab: 49.32, at: 49.32, y: 1993, label: 'APRIL 30', era: E.y1993, to: 50.42 },
  { lab: 54.01, at: 54.01, y: 1998, label: 'SEPTEMBER', era: E.y1998, to: 55.06 },
  { lab: 57.0, at: 57.0, y: 2005, label: 'APRIL 23', era: E.y2005, to: 57.96 },
];
const IMPACT = 0.28;

const YearSlam: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const Yr = YEARS[i];
  const prev = i === 0 ? 1900 : YEARS[i - 1].y;
  const p = rise(t, Yr.at - 0.04, IMPACT + 0.04);
  const s = shake(t, Yr.at + IMPACT, 26);
  const z = mix(1.25, 1, rise(t, Yr.at + IMPACT - 0.05, 0.25, back));
  return (
    <>
      <Bg t={t} era={Yr.era} spin={14} />
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.05) 2px, transparent 2px)', backgroundSize: '90px 90px' }} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <Center top={560} style={pop(t, Yr.lab + 0.05)}>
          <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 50, letterSpacing: 6, color: K.cyan, padding: '10px 28px', border: `4px solid ${K.cyan}`, borderRadius: 14, whiteSpace: 'nowrap' }}>{Yr.label}</div>
        </Center>
        <Center top={690} style={{ transform: `scale(${z})`, opacity: t >= Yr.at - 0.04 ? 1 : 0 }}>
          <Odometer from={prev} to={Yr.y} p={p} style={{ fontSize: 330, color: '#fff', textShadow: `0 16px 0 rgba(0,0,0,0.5), 0 0 50px ${K.cyan}55`, letterSpacing: -8 }} />
        </Center>
        <div style={{ position: 'absolute', top: 1080, left: 180, right: 180, height: 10, borderRadius: 5, background: K.cyan, transform: `scaleX(${rise(t, Yr.at + IMPACT, 0.4)})` }} />
      </div>
    </>
  );
};

const Timeline: React.FC<{ t: number }> = ({ t }) => {
  if (t < 5.83) return null;
  const x = (y: number) => 110 + ((y - 1969) / (2005 - 1969)) * 860;
  let cur = 1969;
  let prevY = 1969;
  let k = 1;
  YEARS.forEach((Yr, i) => {
    if (t >= Yr.at) {
      cur = Yr.y;
      prevY = i ? YEARS[i - 1].y : Yr.y;
      k = rise(t, Yr.at, 0.5);
    }
  });
  const mx = mix(x(prevY), x(cur), k);
  const o = rise(t, 5.83, 0.4) * (1 - rise(t, 61.3, 0.3));
  return (
    <div style={{ position: 'absolute', top: 150, left: 0, width: 1080, height: 80, opacity: o }}>
      <div style={{ position: 'absolute', left: 110, width: 860, top: 30, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.25)' }} />
      <div style={{ position: 'absolute', left: 110, width: mx - 110, top: 30, height: 6, borderRadius: 3, background: K.cyan }} />
      {YEARS.map((Yr) => (
        <div key={Yr.y} style={{ position: 'absolute', left: x(Yr.y) - 7, top: 26, width: 14, height: 14, borderRadius: 7, background: t >= Yr.at ? K.cyan : 'rgba(255,255,255,0.45)' }} />
      ))}
      <div style={{ position: 'absolute', left: mx - 70, top: -28, width: 140, textAlign: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 34, color: '#fff', textShadow: '0 3px 0 rgba(0,0,0,0.6)' }}>{cur}</div>
      <div style={{ position: 'absolute', left: mx - 16, top: 17, width: 32, height: 32, borderRadius: 16, background: K.cyan, boxShadow: `0 0 24px ${K.cyan}` }} />
    </div>
  );
};

// ---------- shots ----------
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const n = interpolate(t, [0.2, 1.4], [0, 5_000_000_000], { ...cl, easing: ease });
  return (
    <>
      <Bg t={t} era={E.hook} />
      <Center top={420}>
        <Globe t={t} size={760} p={rise(t, 0, 1.6)} />
      </Center>
      <Center top={300} style={pop(t, 0.1)}>
        <Mono size={92} color={K.hot} style={{ textShadow: '0 8px 0 rgba(0,0,0,0.6)' }}>
          {Math.round(n).toLocaleString('en-US')}+
        </Mono>
      </Center>
      <Label t={t} at={1.3} top={1210} size={70} color="#fff">
        PEOPLE ONLINE
      </Label>
    </>
  );
};

const Born: React.FC<{ t: number }> = ({ t }) => {
  const p = rise(t, 2.24, 1.2);
  const pts = Array.from({ length: 60 }, (_, i) => {
    const x = (i / 59) * 1080;
    const beat = Math.abs(i - 30) < 4 ? (i % 2 ? -260 : 220) * (1 - Math.abs(i - 30) / 4) : 0;
    return `${x},${900 + beat}`;
  }).join(' ');
  return (
    <>
      <Bg t={t} era={E.hook} spin={20} />
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <polyline points={pts} fill="none" stroke={K.green} strokeWidth={10} strokeDasharray={3000} strokeDashoffset={3000 * (1 - p)} style={{ filter: `drop-shadow(0 0 14px ${K.green})` }} />
      </svg>
      <Label t={t} at={2.54} top={420} size={110}>
        THE INTERNET
      </Label>
      <Label t={t} at={3.04} top={1150} size={120} color="#fff">
        WAS BORN…
      </Label>
    </>
  );
};

const Crash: React.FC<{ t: number }> = ({ t }) => {
  const s = shake(t, 3.82, 40);
  return (
    <>
      <Bg t={t} era={E.crash} spin={40} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px) skewX(${Math.sin(t * 50) * 4 * (1 - rise(t, 3.82, 0.6))}deg)` }}>
        <Center top={560} style={pop(t, 3.82)}>
          <div style={{ padding: '40px 60px', border: `10px solid ${K.red}`, borderRadius: 24, background: 'rgba(0,0,0,0.6)', textAlign: 'center' }}>
            <Mono size={150} color={K.red}>
              ✖
            </Mono>
            <Mono size={96} color={K.red}>
              CRASH
            </Mono>
          </div>
        </Center>
      </div>
      <Scanlines o={0.4} />
    </>
  );
};

const Ucla: React.FC<{ t: number }> = ({ t }) => {
  const nodes: Node[] = [
    { x: 300, y: 1100, label: 'UCLA' },
    { x: 780, y: 620, label: 'SRI' },
  ];
  return (
    <>
      <Bg t={t} era={E.y1969} />
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(57,255,136,0.08) 2px, transparent 2px), linear-gradient(90deg, rgba(57,255,136,0.08) 2px, transparent 2px)', backgroundSize: '90px 90px' }} />
      <Net t={t} nodes={t > 9.88 ? nodes : [nodes[0]]} links={[[0, 1, 9.98]]} color={K.green} r={34} labelSize={56} />
      <Label t={t} at={7.18} top={330} size={84}>
        A STUDENT
        <br />
        <span style={{ color: '#fff' }}>AT UCLA</span>
      </Label>
      <div style={{ position: 'absolute', left: 520, top: 760, width: 500, ...pop(t, 10.68) }}>
        <Txt size={44} style={{ textAlign: 'left' }}>
          STANFORD
          <br />
          RESEARCH INSTITUTE
        </Txt>
      </div>
      <Center top={1240} style={pop(t, 9.18)}>
        <Chip t={t} at={9.18} bg={K.green}>
          SEND 1 WORD →
        </Chip>
      </Center>
    </>
  );
};

const Login: React.FC<{ t: number }> = ({ t }) => {
  // the screen at SRI: letters arrive one by one, then the crash
  const crashed = t >= 15.42;
  const s = shake(t, 15.42, 36);
  const typed = t < 13.0 ? '' : t < 13.51 ? '' : t < 14.41 ? 'L' : 'LO';
  return (
    <>
      <Bg t={t} era={crashed ? E.crash : E.y1969} spin={crashed ? 40 : 6} />
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <Center top={330} style={pop(t, 12.39)}>
          <Mono size={64} color="#fff" style={{ textShadow: '0 6px 0 rgba(0,0,0,0.6)' }}>
            GOAL: <span style={{ color: K.hot }}>LOGIN</span>
          </Mono>
        </Center>
        <Center top={480}>
          <Terminal border={crashed ? K.red : K.green} title={crashed ? 'SRI · SDS 940 — ERROR' : 'SRI · SDS 940'}>
            <Mono size={210} color={crashed ? K.red : K.green} style={{ letterSpacing: 20 }}>
              {'> '}
              {typed}
              {!crashed && <Cursor t={t} />}
            </Mono>
            {crashed && (
              <div style={pop(t, 15.42)}>
                <Mono size={84} color={K.red} style={{ marginTop: 30 }}>
                  SYSTEM CRASHED
                </Mono>
              </div>
            )}
            <div style={{ position: 'absolute', left: 40, bottom: 34, display: 'flex', gap: 30 }}>
              {['L', 'O', 'G', 'I', 'N'].map((ch, i) => {
                const ok = (i === 0 && t >= 13.51) || (i === 1 && t >= 14.41);
                return (
                  <div key={ch} style={{ width: 120, height: 120, borderRadius: 16, border: `5px solid ${ok ? K.green : crashed && i > 1 ? K.red : 'rgba(255,255,255,0.3)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 70, color: ok ? K.green : crashed && i > 1 ? K.red : 'rgba(255,255,255,0.35)', textDecoration: crashed && i > 1 ? 'line-through' : undefined }}>
                    {ch}
                  </div>
                );
              })}
            </div>
          </Terminal>
        </Center>
      </div>
    </>
  );
};

const Arpanet: React.FC<{ t: number }> = ({ t }) => {
  // the four original ARPANET sites (end of 1969)
  const nodes: Node[] = [
    { x: 250, y: 1150, label: 'UCLA' },
    { x: 300, y: 650, label: 'SRI' },
    { x: 760, y: 1220, label: 'UCSB' },
    { x: 820, y: 740, label: 'UTAH' },
  ];
  return (
    <>
      <Bg t={t} era={E.y1969} />
      <Net t={t} nodes={nodes} links={[[0, 1, 16.3], [0, 2, 16.6], [1, 3, 16.9], [1, 2, 17.2]]} color={K.green} r={30} labelSize={48} />
      <Label t={t} at={17.35} top={330} size={120}>
        ARPANET
      </Label>
      <Center top={480} style={pop(t, 18.43)}>
        <Chip t={t} at={18.43} bg={K.green}>
          THE INTERNET&apos;S ANCESTOR
        </Chip>
      </Center>
    </>
  );
};

const Lo: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1969} spin={24} />
    <Center top={260} style={pop(t, 19.95)}>
      <Mono size={60} color="#fff">
        MESSAGE #1:
      </Mono>
    </Center>
    <Center top={400} style={{ ...pop(t, 19.87), transform: `${pop(t, 19.87).transform} scale(${1 + 0.02 * Math.sin(t * 8)})` }}>
      <Mono size={480} color={K.green} style={{ letterSpacing: 30, textShadow: `0 0 80px ${K.green}, 0 20px 0 rgba(0,0,0,0.5)` }}>
        LO
      </Mono>
    </Center>
    <Label t={t} at={21.0} top={1030} size={92} color="#fff">
      …AND BEHOLD 👀
    </Label>
  </>
);

const Envelope: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <svg width={260 * s} height={180 * s} viewBox="0 0 260 180">
    <rect x={5} y={5} width={250} height={170} rx={16} fill="#fff" />
    <path d="M10 14 L130 100 L250 14" fill="none" stroke="#1b2a44" strokeWidth={10} strokeLinejoin="round" />
  </svg>
);

const Computer: React.FC<{ color?: string }> = ({ color = K.cyan }) => (
  <svg width={260} height={260} viewBox="0 0 260 260">
    <rect x={20} y={20} width={220} height={160} rx={18} fill="#0d1726" stroke={color} strokeWidth={8} />
    <rect x={44} y={44} width={172} height={112} rx={8} fill={color} opacity={0.25} />
    <rect x={100} y={180} width={60} height={34} fill="#2a3446" />
    <rect x={50} y={214} width={160} height={22} rx={8} fill="#2a3446" />
  </svg>
);

const Tomlinson: React.FC<{ t: number }> = ({ t }) => {
  const k = rise(t, 24.5, 1.1);
  return (
    <>
      <Bg t={t} era={E.y1971} />
      <Name t={t} at={23.02} top={320} first="RAY" last="TOMLINSON" sub="ENGINEER · BBN" />
      <div style={{ position: 'absolute', left: 60, top: 980 }}>
        <Computer />
      </div>
      <div style={{ position: 'absolute', right: 60, top: 980 }}>
        <Computer />
      </div>
      <div style={{ position: 'absolute', left: mix(140, 700, k), top: 1020 - Math.sin(k * Math.PI) * 260, transform: `rotate(${mix(-15, 15, k)}deg)`, opacity: t > 24.5 ? 1 : 0 }}>
        <Envelope s={0.9} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 820, display: 'flex', justifyContent: 'center' }}>
        <Chip t={t} at={24.52} bg={K.cyan}>
          FIRST EMAIL ✉
        </Chip>
      </div>
    </>
  );
};

const AtSign: React.FC<{ t: number }> = ({ t }) => {
  const keys = ['!', '"', '#', '$', '%', '&', '@', '*', '(', ')'];
  const big = rise(t, 28.32, 0.45, back);
  return (
    <>
      <Bg t={t} era={E.y1971} spin={18} />
      <Label t={t} at={26.32} top={300} size={80}>
        A LITTLE-USED KEY
      </Label>
      <div style={{ position: 'absolute', left: 40, right: 40, top: 520, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 22 }}>
        {keys.map((k, i) => {
          const isAt = k === '@';
          const lit = isAt && t > 26.92;
          return (
            <div key={i} style={{ height: 170, borderRadius: 22, background: lit ? K.hot : '#e9edf3', boxShadow: `inset 0 -12px 0 rgba(0,0,0,0.25)${lit ? `, 0 0 50px ${K.hot}` : ''}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 90, color: '#18202c', transform: lit ? `translateY(${Math.sin(t * 14) * 4}px) scale(1.06)` : undefined, opacity: isAt ? 1 : mix(1, 0.35, rise(t, 26.92, 0.3)) }}>
              {k}
            </div>
          );
        })}
      </div>
      <Center top={930} style={{ opacity: big, transform: `scale(${mix(0.2, 1, big)}) rotate(${mix(-180, 0, big)}deg)` }}>
        <Mono size={360} color={K.hot} style={{ textShadow: `0 0 60px ${K.hot}, 0 16px 0 rgba(0,0,0,0.5)`, lineHeight: 1 }}>
          @
        </Mono>
      </Center>
    </>
  );
};

const CerfKahn: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1974} />
    <Name t={t} at={30.23} top={320} first="VINT" last="CERF" sub="COMPUTER SCIENTIST" />
    <div style={{ position: 'absolute', right: 70, top: 640, textAlign: 'right', ...pop(t, 30.93) }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 96, color: '#fff', lineHeight: 0.95, textShadow: '0 8px 0 rgba(0,0,0,0.5)' }}>
        BOB
        <br />
        <span style={{ color: K.hot }}>KAHN</span>
      </div>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 36, color: 'rgba(255,255,255,0.85)', letterSpacing: 6, marginTop: 12 }}>ENGINEER</div>
    </div>
    <Center top={980} style={{ ...pop(t, 31.93) }}>
      <div style={{ padding: '30px 70px', borderRadius: 30, border: `8px solid ${K.cyan}`, background: 'rgba(0,0,0,0.45)', boxShadow: `0 0 60px ${K.cyan}66` }}>
        <Mono size={200} color={K.cyan}>
          TCP
        </Mono>
      </div>
    </Center>
  </>
);

const AnyNetwork: React.FC<{ t: number }> = ({ t }) => {
  const groups = [
    { cx: 260, cy: 700, c: K.mag, shape: 'circle' },
    { cx: 820, cy: 760, c: K.green, shape: 'square' },
    { cx: 540, cy: 1250, c: K.hot, shape: 'tri' },
  ];
  const hub = { x: 540, y: 920 };
  const link = rise(t, 34.33, 0.5);
  return (
    <>
      <Bg t={t} era={E.y1974} spin={12} />
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        {groups.map((g, gi) => (
          <g key={gi}>
            <line x1={hub.x} y1={hub.y} x2={mix(hub.x, g.cx, link)} y2={mix(hub.y, g.cy, link)} stroke="#fff" strokeWidth={8} strokeDasharray="18 14" strokeDashoffset={-t * 120} opacity={link} />
            {Array.from({ length: 5 }, (_, i) => {
              const a = (i / 5) * Math.PI * 2 + t * 0.6 + gi;
              const x = g.cx + Math.cos(a) * 110;
              const y = g.cy + Math.sin(a) * 110;
              const q = rise(t, 32.9 + gi * 0.25 + i * 0.04, 0.3, back);
              return (
                <g key={i} transform={`translate(${x} ${y}) scale(${q})`}>
                  <line x1={0} y1={0} x2={g.cx - x} y2={g.cy - y} stroke={g.c} strokeWidth={4} opacity={0.6} />
                  {g.shape === 'circle' && <circle r={26} fill={g.c} />}
                  {g.shape === 'square' && <rect x={-24} y={-24} width={48} height={48} rx={6} fill={g.c} />}
                  {g.shape === 'tri' && <path d="M0 -30 L28 22 L-28 22 Z" fill={g.c} />}
                </g>
              );
            })}
            <circle cx={g.cx} cy={g.cy} r={40} fill={g.c} opacity={rise(t, 32.9 + gi * 0.25, 0.3)} />
          </g>
        ))}
        <circle cx={hub.x} cy={hub.y} r={86 * link} fill="#fff" />
      </svg>
      <div style={{ position: 'absolute', left: hub.x - 90, top: hub.y - 30, width: 180, textAlign: 'center', opacity: link }}>
        <Mono size={52} color="#111" style={{ textShadow: 'none' }}>
          TCP
        </Mono>
      </div>
      <Label t={t} at={33.33} top={300} size={84}>
        ANY NETWORK
        <br />
        <span style={{ color: '#fff' }}>↔ ANY OTHER</span>
      </Label>
    </>
  );
};

const Switch: React.FC<{ t: number }> = ({ t }) => {
  const k = rise(t, 38.76, 0.35, back);
  const s = shake(t, 38.95, 22);
  return (
    <>
      <Bg t={t} era={E.y1983} />
      <Label t={t} at={37.86} top={300} size={110}>
        ARPANET
      </Label>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <Center top={560}>
          <div style={{ position: 'relative', width: 700, height: 640, borderRadius: 40, background: 'linear-gradient(160deg,#2b2f3a,#11131a)', boxShadow: '0 30px 60px rgba(0,0,0,0.6), inset 0 0 0 6px rgba(255,255,255,0.12)' }}>
            <div style={{ position: 'absolute', left: 60, top: 60, fontFamily: MONO, fontWeight: 800, fontSize: 60, color: k < 0.5 ? K.red : 'rgba(255,255,255,0.25)', textDecoration: k > 0.5 ? 'line-through' : undefined }}>OLD: NCP</div>
            <div style={{ position: 'absolute', left: 60, bottom: 60, fontFamily: MONO, fontWeight: 800, fontSize: 74, color: k > 0.5 ? K.green : 'rgba(255,255,255,0.25)', textShadow: k > 0.5 ? `0 0 30px ${K.green}` : undefined }}>NEW: TCP/IP</div>
            <div style={{ position: 'absolute', right: 90, top: 150, width: 90, height: 340, borderRadius: 45, background: '#07080c' }} />
            <div style={{ position: 'absolute', right: 75, top: mix(150, 370, k), width: 120, height: 120, borderRadius: 60, background: k > 0.5 ? K.green : K.red, boxShadow: `0 0 40px ${k > 0.5 ? K.green : K.red}` }} />
          </div>
        </Center>
      </div>
      <Center top={1260} style={pop(t, 38.76)}>
        <Chip t={t} at={38.76} bg={K.green}>
          SWITCHED ✓
        </Chip>
      </Center>
    </>
  );
};

const Birthday: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1983} spin={20} />
    {Array.from({ length: 50 }, (_, i) => {
      const k = t - 41.4 - rnd(i) * 0.3;
      if (k < 0) return null;
      return <div key={i} style={{ position: 'absolute', left: rnd(i + 3) * 1080, top: -40 + k * (500 + rnd(i + 9) * 600), width: 18, height: 30, background: [K.hot, K.mag, K.cyan, K.green][i % 4], transform: `rotate(${k * 400 + i * 40}deg)` }} />;
    })}
    <Center top={520} style={pop(t, 41.13)}>
      <div style={{ fontSize: 380, lineHeight: 1 }}>🎂</div>
    </Center>
    <Label t={t} at={41.43} top={330} size={86}>
      HAPPY BIRTHDAY,
    </Label>
    <Label t={t} at={41.93} top={1000} size={110} color="#fff">
      INTERNET!
    </Label>
  </>
);

const Tim: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.y1989} />
    <Name t={t} at={44.35} top={320} first="TIM" last="BERNERS-LEE" sub="SCIENTIST AT CERN" />
    <div style={{ position: 'absolute', top: 760, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 30 }}>
      {[45.75, 46.05, 46.35].map((at, i) => (
        <div key={i} style={{ ...pop(t, at), width: 260, height: 300, borderRadius: 30, background: [K.cyan, K.hot, K.mag][i], display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 230, color: '#111', boxShadow: '0 16px 0 rgba(0,0,0,0.45)' }}>
          W
        </div>
      ))}
    </div>
    <Center top={1110} style={pop(t, 45.05)}>
      <Mono size={56} color="#fff">
        WORLD · WIDE · WEB
      </Mono>
    </Center>
  </>
);

const FirstSite: React.FC<{ t: number }> = ({ t }) => {
  const url = 'info.cern.ch';
  const n = Math.floor(interpolate(t, [47.2, 47.9], [0, url.length], cl));
  const live = t >= 48.83;
  return (
    <>
      <Bg t={t} era={E.y1989} spin={10} />
      <Center top={300} style={pop(t, 46.83)}>
        <Chip t={t} at={46.83} bg={K.cyan} size={64}>
          1991
        </Chip>
      </Center>
      <Center top={480} style={{ transform: `scale(${mix(0.9, 1, rise(t, 46.73, 0.3))})` }}>
        <div style={{ width: 940, height: 780, borderRadius: 24, background: '#f3f3f3', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,0.6)' }}>
          <div style={{ height: 90, background: '#c9ccd2', display: 'flex', alignItems: 'center', gap: 16, padding: '0 26px' }}>
            {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
              <div key={c} style={{ width: 26, height: 26, borderRadius: 13, background: c }} />
            ))}
            <div style={{ flex: 1, marginLeft: 20, height: 56, borderRadius: 12, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 20px', fontFamily: MONO, fontWeight: 700, fontSize: 38, color: '#222' }}>
              {url.slice(0, n)}
              {n < url.length && <Cursor t={t} color="#222" />}
            </div>
          </div>
          <div style={{ padding: '40px 50px', fontFamily: 'serif', color: '#111', opacity: rise(t, 47.9, 0.25) }}>
            <div style={{ fontSize: 66, fontWeight: 700 }}>World Wide Web</div>
            <div style={{ fontSize: 36, marginTop: 20, lineHeight: 1.4 }}>
              The WorldWideWeb (W3) is a wide-area <span style={{ color: '#0000ee', textDecoration: 'underline' }}>hypermedia</span> information retrieval initiative…
            </div>
            {['What’s out there?', 'Help', 'Software Products', 'Technical'].map((l) => (
              <div key={l} style={{ fontSize: 38, marginTop: 18, color: '#0000ee', textDecoration: 'underline' }}>
                {l}
              </div>
            ))}
          </div>
        </div>
      </Center>
      <Center top={1300} style={pop(t, 48.83)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '14px 36px', borderRadius: 20, background: K.red, fontFamily: FONT, fontWeight: 900, fontSize: 60, color: '#fff', boxShadow: '0 12px 0 rgba(0,0,0,0.45)' }}>
          <div style={{ width: 30, height: 30, borderRadius: 15, background: '#fff', opacity: live && Math.floor(t * 3) % 2 ? 0.4 : 1 }} />
          LIVE
        </div>
      </Center>
    </>
  );
};

const Free: React.FC<{ t: number }> = ({ t }) => {
  const st = rise(t, 51.72, 0.22);
  return (
    <>
      <Bg t={t} era={E.y1993} />
      <Center top={330} style={pop(t, 50.72)}>
        <div style={{ position: 'relative', width: 560, height: 420, borderRadius: 40, background: K.hot, boxShadow: '0 18px 0 rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(-6deg)' }}>
          <div style={{ position: 'absolute', left: 40, top: 40, width: 50, height: 50, borderRadius: 25, background: E.y1993.b }} />
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 240, color: '#111' }}>$0</div>
        </div>
      </Center>
      <Center top={560} style={{ opacity: st, transform: `rotate(-14deg) scale(${mix(2.6, 1, st)})` }}>
        <div style={{ padding: '10px 40px', border: `12px solid ${K.red}`, borderRadius: 20, fontFamily: FONT, fontWeight: 900, fontSize: 130, color: K.red, background: 'rgba(0,0,0,0.25)' }}>FREE</div>
      </Center>
      <div style={{ position: 'absolute', top: 900, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34 }}>
        {[
          [52.38, 'PATENTS'],
          [53.38, 'FEES'],
        ].map(([at, l]) => (
          <div key={l as string} style={{ ...pop(t, at as number), position: 'relative', fontFamily: FONT, fontWeight: 900, fontSize: 120, color: '#fff' }}>
            {l}
            <div style={{ position: 'absolute', left: -20, right: -20, top: '48%', height: 18, background: K.red, transform: `scaleX(${rise(t, (at as number) + 0.15, 0.2)}) rotate(-4deg)` }} />
          </div>
        ))}
      </div>
    </>
  );
};

const Search: React.FC<{ t: number }> = ({ t }) => {
  const q = 'how does the internet work?';
  const n = Math.floor(interpolate(t, [55.5, 56.8], [0, q.length], cl));
  return (
    <>
      <Bg t={t} era={E.y1998} />
      <Label t={t} at={55.06} top={330} size={84}>
        TWO STANFORD
        <br />
        <span style={{ color: '#fff' }}>STUDENTS</span>
      </Label>
      <Center top={720} style={pop(t, 55.3)}>
        <div style={{ width: 940, height: 140, borderRadius: 70, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 46px', gap: 26, boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
          <svg width={60} height={60} viewBox="0 0 60 60">
            <circle cx={25} cy={25} r={17} fill="none" stroke="#555" strokeWidth={7} />
            <line x1={38} y1={38} x2={54} y2={54} stroke="#555" strokeWidth={8} strokeLinecap="round" />
          </svg>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 44, color: '#222', whiteSpace: 'nowrap', overflow: 'hidden' }}>
            {q.slice(0, n)}
            <Cursor t={t} color="#222" />
          </div>
        </div>
      </Center>
      <Center top={960} style={pop(t, 56.46)}>
        <Chip t={t} at={56.46} bg={K.hot} size={64}>
          GOOGLE LAUNCHES
        </Chip>
      </Center>
    </>
  );
};

const Video: React.FC<{ t: number }> = ({ t }) => {
  const prog = interpolate(t, [58.2, 61.3], [0, 0.85], cl);
  return (
    <>
      <Bg t={t} era={E.y2005} />
      <Label t={t} at={57.96} top={300} size={84}>
        THE FIRST VIDEO
      </Label>
      <Center top={520} style={{ transform: `scale(${mix(0.85, 1, rise(t, 57.96, 0.35, back))})` }}>
        <div style={{ width: 960, borderRadius: 24, overflow: 'hidden', background: '#111', boxShadow: '0 30px 60px rgba(0,0,0,0.6)' }}>
          <div style={{ position: 'relative', height: 540, background: 'linear-gradient(180deg,#7bb3d9 0%,#a9d18e 62%,#6f9a4c 100%)' }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 300, height: 30, background: '#8a6a44' }} />
            {[0, 1].map((i) => (
              <div key={i} style={{ position: 'absolute', left: 420 + i * 220 + Math.sin(t * 1.2 + i) * 10, top: 140 + i * 40, fontSize: 200 - i * 40, transform: 'scaleX(-1)' }}>
                🐘
              </div>
            ))}
            <div style={{ position: 'absolute', left: 60, top: 220, fontSize: 210 }}>🧍</div>
            <div style={{ position: 'absolute', left: '50%', top: '50%', width: 150, height: 150, marginLeft: -75, marginTop: -75, borderRadius: 75, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: t < 58.6 ? 1 : 0 }}>
              <div style={{ width: 0, height: 0, borderLeft: '56px solid #fff', borderTop: '34px solid transparent', borderBottom: '34px solid transparent', marginLeft: 12 }} />
            </div>
          </div>
          <div style={{ height: 12, background: '#444' }}>
            <div style={{ width: `${prog * 100}%`, height: '100%', background: K.red }} />
          </div>
          <div style={{ padding: '26px 34px', fontFamily: FONT, fontWeight: 900, fontSize: 52, color: '#fff' }}>Me at the zoo</div>
        </div>
      </Center>
    </>
  );
};

const Billions: React.FC<{ t: number }> = ({ t }) => {
  const k = rise(t, 62.45, 0.9);
  const n = interpolate(t, [62.5, 63.4], [2, 5_000_000_000], { ...cl, easing: (x) => x * x * x });
  return (
    <>
      <Bg t={t} era={E.end} spin={16} />
      <Center top={mix(700, 300, k)} style={{ transform: `scale(${mix(1, 0.45, k)})` }}>
        <Mono size={300} color={K.green} style={{ letterSpacing: 20 }}>
          LO
        </Mono>
      </Center>
      <Center top={560} style={{ opacity: k, transform: `scale(${mix(0.3, 1, k)})` }}>
        <Globe t={t} size={700} p={1} color={K.cyan} />
      </Center>
      <Center top={1260} style={{ opacity: rise(t, 62.5, 0.2) }}>
        <Mono size={86} color={K.hot} style={{ textShadow: '0 8px 0 rgba(0,0,0,0.6)' }}>
          {t < 62.5 ? '2 LETTERS' : `${Math.round(n).toLocaleString('en-US')}`}
        </Mono>
      </Center>
    </>
  );
};

const Next: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Bg t={t} era={E.end} spin={30} />
    <Center top={420} style={pop(t, 63.8)}>
      <Terminal w={940} h={600} title="~ / next" border={K.cyan}>
        <Mono size={92} color={K.cyan}>
          {'> what will'}
          <br />
          {'  we build'}
          <br />
          {'  next?'}
          <Cursor t={t} color={K.cyan} />
        </Mono>
      </Terminal>
    </Center>
    <Center top={1640} style={pop(t, 65.3)}>
      <div style={{ padding: '20px 44px', borderRadius: 60, background: K.red, fontFamily: FONT, fontWeight: 900, fontSize: 48, color: '#fff', letterSpacing: 2, boxShadow: '0 10px 0 rgba(0,0,0,0.45)' }}>FOLLOW FOR MORE TECH HISTORY</div>
    </Center>
  </>
);

// ---------- edit ----------
type Cut = { from: number; to: number; C: React.FC<{ t: number }>; enter?: 'whipL' | 'whipR' | 'whipU' | 'punch' | 'cut' };
const yearShot = (i: number): Cut => ({ from: YEARS[i].lab - 0.08, to: YEARS[i].to, C: ({ t }) => <YearSlam t={t} i={i} />, enter: 'cut' });
const CUTS: Cut[] = [
  { from: -1, to: 2.24, C: Hook, enter: 'cut' },
  { from: 2.24, to: 3.62, C: Born, enter: 'whipL' },
  { from: 3.62, to: 4.65, C: Crash, enter: 'punch' },
  yearShot(0),
  { from: 7.08, to: 12.39, C: Ucla, enter: 'whipU' },
  { from: 12.39, to: 16.25, C: Login, enter: 'punch' },
  { from: 16.25, to: 19.87, C: Arpanet, enter: 'whipL' },
  { from: 19.87, to: 21.78, C: Lo, enter: 'punch' },
  yearShot(1),
  { from: 23.02, to: 25.82, C: Tomlinson, enter: 'whipR' },
  { from: 25.82, to: 28.96, C: AtSign, enter: 'punch' },
  yearShot(2),
  { from: 30.23, to: 32.83, C: CerfKahn, enter: 'whipL' },
  { from: 32.83, to: 35.71, C: AnyNetwork, enter: 'punch' },
  yearShot(3),
  { from: 37.86, to: 40.43, C: Switch, enter: 'whipU' },
  { from: 40.43, to: 42.45, C: Birthday, enter: 'punch' },
  yearShot(4),
  { from: 43.55, to: 46.73, C: Tim, enter: 'whipR' },
  { from: 46.73, to: 49.24, C: FirstSite, enter: 'whipU' },
  yearShot(5),
  { from: 50.42, to: 53.93, C: Free, enter: 'punch' },
  yearShot(6),
  { from: 55.06, to: 56.92, C: Search, enter: 'whipL' },
  yearShot(7),
  { from: 57.96, to: 61.37, C: Video, enter: 'whipU' },
  { from: 61.37, to: 63.69, C: Billions, enter: 'punch' },
  { from: 63.69, to: 99, C: Next, enter: 'punch' },
];
const IMPACTS = [...YEARS.map((Yr) => Yr.at + IMPACT), 3.82, 15.42, 28.32, 38.76, 51.72];
const GLITCH = [3.82, 15.42, 12.39, 19.87, 61.37, 63.69];

export const Internet: React.FC = () => {
  ensureFonts();
  ensureMono();
  const f = useCurrentFrame();
  const t = f / I_FPS - OFF;
  return (
    <AbsoluteFill style={{ background: C.dark }}>
      {CUTS.map((c, i) => (
        <Shot key={i} t={t} from={c.from} to={c.to} enter={c.enter}>
          <c.C t={t} />
        </Shot>
      ))}
      <Timeline t={t} />
      <Captions t={t} ws={words} hot={K.cyan} hideAt={[[63.69, 99]]} />
      <Glitch t={t} at={GLITCH} />
      <Flash t={t} at={IMPACTS} />
      <Vignette />
      <Grain strength={1.5} />
      <div style={{ position: 'absolute', top: 0, left: 0, height: 10, width: `${(f / I_FRAMES) * 100}%`, background: K.cyan }} />
      <Audio src={staticFile('internet/mix.wav')} />
    </AbsoluteFill>
  );
};
