import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { ensureFonts } from '../components/Fonts';
import { FONT } from '../lib/brand';
import { MapLayer } from './MapLayer';
import { C, Card, cl, Dome, ease, fall, Ground, GROUND, Minaret, mix, Mode, OFF, pop, Portal, rise, rnd, S_FPS, S_FRAMES, S_H, S_W, Scene, Sky, Stars, Txt, Wall } from './parts';
import WORDS from './words.json';
import { BAR, BODY, Clouds, Embers, ensureCineFonts, GodRays, GRADE, Haze, Letterbox, MilkyWay, Mountains, Poplars, Post, SERIF } from './cinema';

export { S_FPS, S_FRAMES, S_H, S_W };

type W = { w: string; s: number; e: number };
const words = WORDS as W[];

// ---------- city skylines ----------
type Item = { k: 'dome' | 'minaret' | 'portal' | 'wall'; x: number; w: number; h: number; drum?: number; ribbed?: boolean; arches?: number; d: number };

const ANCIENT: Item[] = [
  { k: 'wall', x: 120, w: 1680, h: 70, arches: 0, d: 0 },
  { k: 'portal', x: 300, w: 200, h: 220, d: 0.4 },
  { k: 'dome', x: 640, w: 170, h: 120, drum: 60, d: 0.8 },
  { k: 'wall', x: 760, w: 420, h: 150, arches: 5, d: 1.1 },
  { k: 'portal', x: 1200, w: 240, h: 260, d: 1.5 },
  { k: 'dome', x: 1580, w: 150, h: 100, drum: 50, d: 1.9 },
];

const TIMURID: Item[] = [
  { k: 'wall', x: 60, w: 1800, h: 90, arches: 14, d: 0 },
  // Bibi-Khanym (left): huge portal + great dome + minarets
  { k: 'dome', x: 420, w: 300, h: 230, drum: 120, ribbed: true, d: 0.5 },
  { k: 'minaret', x: 180, w: 50, h: 420, d: 0.3 },
  { k: 'portal', x: 230, w: 330, h: 420, d: 0.2 },
  { k: 'minaret', x: 620, w: 50, h: 420, d: 0.35 },
  // Shah-i-Zinda (centre): row of small domes
  { k: 'dome', x: 800, w: 110, h: 90, drum: 90, d: 1.0 },
  { k: 'dome', x: 920, w: 100, h: 80, drum: 110, d: 1.15 },
  { k: 'dome', x: 1030, w: 110, h: 90, drum: 80, d: 1.3 },
  { k: 'portal', x: 860, w: 140, h: 200, d: 1.1 },
  // Gur-e-Amir (right): ribbed melon dome on a tall drum
  { k: 'minaret', x: 1330, w: 46, h: 330, d: 1.6 },
  { k: 'dome', x: 1530, w: 260, h: 220, drum: 210, ribbed: true, d: 1.5 },
  { k: 'minaret', x: 1730, w: 46, h: 330, d: 1.7 },
  { k: 'portal', x: 1390, w: 170, h: 250, minarets: false, d: 1.8 } as Item,
];

const Skyline: React.FC<{ items: Item[]; mode: Mode; t: number; start: number; domeStart?: number; dur?: number; collapse?: number; tint?: string }> = ({ items, mode, t, start, domeStart, dur = 1.2, collapse = 0, tint }) => (
  <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
    {items.map((it, i) => {
      const p = rise(t, (it.k === 'dome' && domeStart !== undefined ? domeStart : start) + it.d * (it.k === 'dome' || domeStart === undefined ? 1 : 4), dur);
      const c = collapse * (0.55 + 0.4 * rnd(i + 3));
      const sy = (p * (1 - c)).toFixed(4);
      return (
        <g key={i} transform={`translate(0 ${GROUND}) scale(1 ${sy}) translate(0 ${-GROUND})`}>
          {it.k === 'dome' && <Dome cx={it.x} y0={GROUND} w={it.w} h={it.h} drum={it.drum} mode={mode} ribbed={it.ribbed} />}
          {it.k === 'minaret' && <Minaret cx={it.x} y0={GROUND} w={it.w} h={it.h} mode={mode} />}
          {it.k === 'portal' && <Portal x={it.x} y0={GROUND} w={it.w} h={it.h} mode={mode} minarets={(it as Item & { minarets?: boolean }).minarets !== false} />}
          {it.k === 'wall' && <Wall x={it.x} y0={GROUND} w={it.w} h={it.h} mode={mode} arches={it.arches} />}
        </g>
      );
    })}
    {tint && <rect width={S_W} height={GROUND} fill={tint} style={{ mixBlendMode: 'multiply' }} />}
  </svg>
);

// ---------- HUD: year + timeline ----------
const ERAS: [number, string, number][] = [
  [-1, 'c. 700 BC', -700],
  [17.1, '329 BC', -329],
  [26.7, '4th – 8th c.', 500],
  [37.6, '712', 712],
  [51.4, '1220', 1220],
  [63.6, '1370', 1370],
  [91.7, '1420s', 1420],
  [104.6, '1600s', 1620],
  [108.6, '16th c.', 1560],
  [115.2, '1868', 1868],
  [119.3, '1925', 1925],
  [125.8, '2001', 2001],
  [133.1, 'TODAY', 2026],
];
const Hud: React.FC<{ t: number }> = ({ t }) => {
  if (t > 137.6 || t < 12.6) return null;
  let i = 0;
  ERAS.forEach((e, k) => {
    if (t >= e[0]) i = k;
  });
  const [at, label, year] = ERAS[i];
  const prevYear = i > 0 ? ERAS[i - 1][2] : year;
  const y = mix(prevYear, year, rise(t, at, 0.8));
  const frac = (y + 750) / (2026 + 750);
  const p = rise(t, at, 0.4);
  const o = rise(t, 12.6, 0.6) * fall(t, 137.0, 0.5);
  return (
    <div style={{ position: 'absolute', left: 90, right: 90, top: 0, height: BAR, display: 'flex', alignItems: 'center', gap: 40, opacity: o * 0.92 }}>
      <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 22, letterSpacing: 10, color: 'rgba(247,240,227,0.6)' }}>SAMARKAND</div>
      <div style={{ position: 'relative', flex: 1, height: 20 }}>
        <div style={{ position: 'absolute', top: 9, left: 0, right: 0, height: 1, background: 'rgba(247,240,227,0.35)' }} />
        {[-500, 0, 500, 1000, 1500, 2000].map((yy) => (
          <div key={yy} style={{ position: 'absolute', top: 5, left: `${((yy + 750) / 2776) * 100}%`, width: 1, height: 9, background: 'rgba(247,240,227,0.35)' }} />
        ))}
        <div style={{ position: 'absolute', top: 5, left: `calc(${frac * 100}% - 5px)`, width: 10, height: 10, transform: 'rotate(45deg)', background: C.gold, boxShadow: '0 0 12px rgba(232,176,75,0.9)' }} />
      </div>
      <div style={{ width: 320, whiteSpace: 'nowrap', textAlign: 'right', fontFamily: SERIF, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: C.gold, opacity: p, transform: `translateY(${(1 - p) * -10}px)` }}>{label}</div>
    </div>
  );
};

// ---------- captions ----------
const CHUNKS: W[][] = (() => {
  const out: W[][] = [];
  let cur: W[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const chars = cur.reduce((a, b) => a + b.w.length + 1, 0);
    const brk = /[.?!:]$/.test(w.w) || (/,$/.test(w.w) && chars > 22) || chars > 46 || !next || next.s - w.e > 0.6;
    if (brk) {
      out.push(cur);
      cur = [];
    }
  });
  return out;
})();

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const idx = CHUNKS.findIndex((c, i) => {
    const end = CHUNKS[i + 1] ? Math.min(CHUNKS[i + 1][0].s, c[c.length - 1].e + 1.2) : c[c.length - 1].e + 0.8;
    return t >= c[0].s - 0.1 && t < end;
  });
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  return (
    <div style={{ position: 'absolute', bottom: 0, height: BAR, left: 160, right: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', opacity: rise(t, chunk[0].s - 0.12, 0.18) }}>
      <span style={{ fontFamily: BODY, fontWeight: 600, fontSize: 44, lineHeight: 1.2, color: '#EDE5D2', letterSpacing: 0.4 }}>
        {chunk.map((w, i) => (
          <span key={i} style={{ color: t >= w.s - 0.02 ? '#EDE5D2' : 'rgba(237,229,210,0.5)' }}>
            {w.w}
            {i < chunk.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </div>
  );
};

// ---------- scenes ----------
const Opening: React.FC<{ t: number; raw: number }> = ({ t, raw }) => {
  const title = rise(raw, 11.6, 1.2);
  const stamp = (at: number) => ({ opacity: rise(t, at, 0.3) * fall(t, 11.2, 0.4), transform: `scale(${mix(1.3, 1, rise(t, at, 0.3))})` });
  return (
    <>
      <Sky top="#141e3d" mid="#b4704c" low="#f0b878" />
      <div style={{ position: 'absolute', left: 860, top: 540, width: 200, height: 200, borderRadius: 100, background: '#fff0c8', transform: `translateY(${(1 - rise(t, -1, 9)) * 160}px)`, boxShadow: '0 0 120px 40px rgba(255,200,120,0.55)' }} />
      <GodRays x={960} y={640 + (1 - rise(t, -1, 9)) * 160} t={t} o={0.55} />
      <Mountains t={t} far="#8c6a73" near="#6a4c58" y={GROUND - 110} drift={2.5} />
      <Haze color="rgba(255,190,140,0.65)" y={GROUND - 260} h={300} o={0.7} />
      <div style={{ position: 'absolute', inset: 0, filter: 'brightness(0.55) saturate(0.7)' }}>
        <Skyline items={ANCIENT} mode="ancient" t={t} start={5.0} dur={1.6} />
      </div>
      <Ground color="#2f3f2a" edge="#4d6040" />
      <Haze color="rgba(255,200,150,0.35)" y={GROUND - 60} h={160} o={0.8} />
      {/* Zeravshan */}
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        <path d="M0 960 C400 900 700 1010 1000 950 C1300 890 1600 980 1920 930 L1920 975 C1600 1020 1300 940 1000 995 C700 1050 400 945 0 1005 Z" fill="#3f78a0" opacity={rise(t, 2.2, 1.5)} />
      </svg>
      <Poplars t={t} drift={3} />
      <div style={{ position: 'absolute', top: 250, width: '100%', display: 'flex', justifyContent: 'center', gap: 60 }}>
        {[
          ['CONQUERED', 7.4],
          ['BURNED', 8.3],
          ['REBUILT', 9.0],
        ].map(([w, at]) => (
          <div key={w as string} style={stamp(at as number)}>
            <Txt size={50} color={w === 'BURNED' ? '#ffcf9a' : C.ink} style={{ letterSpacing: 14, textShadow: '0 2px 18px rgba(0,0,0,0.6)' }}>
              {w}
            </Txt>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', top: 250, width: '100%', textAlign: 'center', opacity: title, transform: `scale(${mix(1.06, 1, rise(raw, 11.6, 3.5))})`, filter: `blur(${(1 - title) * 8}px)` }}>
        <Txt size={150} color={C.ink} style={{ letterSpacing: 36, textShadow: '0 6px 40px rgba(20,10,30,0.7)' }}>
          SAMARKAND
        </Txt>
        <div style={{ width: 520 * rise(raw, 12.2, 1.4), height: 1, margin: '22px auto 18px', background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)` }} />
        <Txt size={40} font="body" color={C.ink} style={{ fontStyle: 'italic', letterSpacing: 3, opacity: rise(raw, 12.6, 1.2) }}>
          A history in twenty-seven centuries
        </Txt>
      </div>
    </>
  );
};

const Rider: React.FC<{ x: number; y: number; ph: number; s?: number }> = ({ x, y, ph, s = 1 }) => {
  const leg = Math.sin(ph) * 22;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#1b0f12" stroke="#1b0f12" strokeLinecap="round">
      <ellipse cx={0} cy={-60} rx={62} ry={24} />
      <path d="M45 -72 L78 -112 L98 -104 L70 -62 Z" />
      <line x1={-40} y1={-44} x2={-52 - leg} y2={0} strokeWidth={10} />
      <line x1={-24} y1={-44} x2={-20 + leg} y2={0} strokeWidth={10} />
      <line x1={30} y1={-44} x2={44 - leg} y2={0} strokeWidth={10} />
      <line x1={44} y1={-44} x2={60 + leg} y2={0} strokeWidth={10} />
      <path d="M-58 -66 Q-90 -60 -96 -36" fill="none" strokeWidth={9} />
      <path d="M-8 -80 L2 -128 L20 -128 L16 -80 Z" />
      <circle cx={10} cy={-142} r={15} />
      <path d="M-4 -150 L10 -172 L24 -150 Z" />
      <line x1={-30} y1={-90} x2={90} y2={-190} strokeWidth={5} />
    </g>
  );
};

const Mongols: React.FC<{ t: number }> = ({ t }) => {
  const burn = rise(t, 55.0, 1.2);
  const collapse = interpolate(t, [57.0, 58.8], [0, 1], { ...cl, easing: ease });
  return (
    <>
      <Sky top="#1a0a0e" mid="#6a2218" low="#d9622f" />
      <Mountains t={t} far="#4a1c1a" near="#33140f" y={GROUND - 120} drift={2} />
      <Haze color="rgba(230,110,60,0.5)" y={GROUND - 280} h={320} />
      <Skyline items={ANCIENT} mode="ancient" t={t} start={-30} collapse={collapse} tint={burn > 0 ? `rgba(229,85,58,${0.35 * burn})` : undefined} />
      {/* fires */}
      <svg width={S_W} height={S_H} style={{ position: 'absolute', opacity: burn * fall(t, 59.4, 0.6) }}>
        {[380, 700, 980, 1300, 1640].map((x, i) => {
          const f = 0.8 + 0.2 * Math.sin(t * 14 + i * 2);
          return (
            <g key={i}>
              <ellipse cx={x} cy={GROUND - 120 + i * 8} rx={70 * f} ry={130 * f} fill="#ffb347" opacity={0.55} />
              <ellipse cx={x} cy={GROUND - 90 + i * 8} rx={40 * f} ry={80 * f} fill="#fff1b0" opacity={0.6} />
              <circle cx={x + Math.sin(t + i) * 40} cy={GROUND - 300 - ((t * 60 + i * 50) % 300)} r={70} fill="#3a2a2a" opacity={0.35} />
            </g>
          );
        })}
      </svg>
      <Ground color="#24130f" edge="#3a2017" />
      <Embers t={t} o={rise(t, 54.5, 1)} />
      <svg width={S_W} height={S_H} style={{ position: 'absolute', filter: 'drop-shadow(0 0 18px rgba(255,120,60,0.45))' }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const x = interpolate(t, [52.5 + i * 0.25, 58 + i * 0.25], [-300, 2200], cl) - i * 90;
          return <Rider key={i} x={x} y={GROUND + 40 + (i % 2) * 36} ph={t * 16 + i} s={1 + (i % 2) * 0.2} />;
        })}
      </svg>
      <Card t={t} at={52.8} until={56.4} x={90} y={170} title="THE MONGOL SIEGE" sub="GENGHIS KHAN · 1220" />
      <div style={{ position: 'absolute', top: 360, width: '100%', textAlign: 'center', ...pop(t, 58.6), opacity: pop(t, 58.6).opacity * fall(t, 59.8) }}>
        <Txt size={110} color="#f3d3c2" style={{ letterSpacing: 40, textShadow: '0 4px 30px rgba(0,0,0,0.8)' }}>
          RUINS
        </Txt>
      </div>
    </>
  );
};

const Icon: React.FC<{ kind: 'build' | 'paint' | 'tile' }> = ({ kind }) => (
  <svg width={96} height={96} viewBox="0 0 96 96">
    {kind === 'build' && (
      <g>
        {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={8 + c * 28 + (r % 2) * 10} y={56 - r * 22} width={24} height={18} rx={2} fill={C.brick} />))}
      </g>
    )}
    {kind === 'paint' && (
      <g>
        <path d="M70 8 L84 22 L40 66 L26 52 Z" fill={C.sandDark} />
        <path d="M26 52 L40 66 Q30 84 10 86 Q12 66 26 52 Z" fill={C.lapis} />
      </g>
    )}
    {kind === 'tile' && (
      <g>
        <rect x={8} y={8} width={80} height={80} rx={6} fill={C.lapis} />
        <path d="M48 14 L58 38 L82 48 L58 58 L48 82 L38 58 L14 48 L38 38 Z" fill={C.turq} />
        <circle cx={48} cy={48} r={9} fill={C.gold} />
      </g>
    )}
  </svg>
);

const Timur: React.FC<{ t: number }> = ({ t }) => {
  const day = rise(t, 59.9, 3);
  const highlight = (from: number, to: number) => rise(t, from, 0.4) * fall(t, to, 0.4);
  return (
    <>
      <Sky top={day > 0.5 ? '#2f6aa8' : '#2a3c70'} mid={day > 0.5 ? '#8fbfdc' : '#b98a6a'} low="#f2dcae" />
      <GodRays x={260} y={120} t={t} o={0.35 * day} />
      <Clouds t={t} o={0.45} />
      <Mountains t={t - 60} far="#9db3c6" near="#8aa0b0" y={GROUND - 120} drift={3} />
      <Haze color="rgba(240,225,195,0.8)" y={GROUND - 250} h={300} o={0.7} />
      {/* ruins first, city rises over them */}
      <Skyline items={ANCIENT} mode="ancient" t={t} start={-30} collapse={mix(0.85, 1, rise(t, 61.5, 1.2))} />
      <Skyline items={TIMURID} mode="timurid" t={t} start={64.0} domeStart={75.4} dur={1.6} />
      <Ground color={C.sandDark} edge={C.sand} />
      <Haze color="rgba(240,220,180,0.5)" y={GROUND - 90} h={180} o={0.6} />
      <Poplars t={t - 60} color="#1d1a14" drift={1.5} blur={4} xs={[-70, 0, 1900, 1975]} />
      {/* spotlights on the three monuments */}
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        {[
          [420, 78.0, 80.0],
          [920, 80.1, 82.5],
          [1530, 82.8, 86.4],
        ].map(([x, a, b], i) => (
          <ellipse key={i} cx={x} cy={GROUND + 30} rx={250} ry={34} fill={C.gold} opacity={0.45 * highlight(a, b)} />
        ))}
      </svg>
      {/* Timur card with his three-ring sign */}
      {t < 75.6 && (
        <div style={{ position: 'absolute', left: 90, top: 170, display: 'flex', alignItems: 'center', gap: 24, ...pop(t, 65.1), opacity: pop(t, 65.1).opacity * fall(t, 70.2) }}>
          <svg width={110} height={100} viewBox="0 0 110 100">
            {[
              [55, 28],
              [30, 70],
              [80, 70],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={20} fill="none" stroke={C.gold} strokeWidth={8} />
            ))}
          </svg>
          <div style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.55), rgba(0,0,0,0))', padding: '16px 30px', textShadow: '0 2px 14px rgba(0,0,0,0.7)' }}>
            <Txt size={50}>TIMUR (TAMERLANE)</Txt>
            <Txt size={22} font="sans" color={C.gold} weight={800} style={{ marginTop: 12, letterSpacing: 5 }}>
              1336 – 1405 · MAKES SAMARKAND HIS CAPITAL
            </Txt>
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', top: 250, width: '100%', display: 'flex', justifyContent: 'center', gap: 70, opacity: fall(t, 75.2) }}>
        {(
          [
            ['build', 'BUILDERS', 71.8],
            ['paint', 'PAINTERS', 72.8],
            ['tile', 'TILE MAKERS', 73.8],
          ] as const
        ).map(([k, label, at]) => (
          <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, ...pop(t, at) }}>
            <div style={{ width: 150, height: 150, borderRadius: 75, background: 'rgba(10,12,24,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${C.gold}`, boxShadow: '0 0 30px rgba(232,176,75,0.35)' }}>
              <Icon kind={k} />
            </div>
            <Txt size={30} style={{ letterSpacing: 6, textShadow: '0 2px 12px rgba(0,0,0,0.7)' }}>{label}</Txt>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', top: 170, width: '100%', textAlign: 'center', ...pop(t, 70.5), opacity: pop(t, 70.5).opacity * fall(t, 75.2) }}>
        <Txt size={42} font="body" color={C.ink} style={{ fontStyle: 'italic', letterSpacing: 2, textShadow: '0 2px 14px rgba(0,0,0,0.7)' }}>
          Artisans from every conquered land
        </Txt>
      </div>
      <Card t={t} at={78.0} until={80.0} x={420} y={140} align="center" title="BIBI-KHANYM MOSQUE" sub="1399 – 1404" />
      <Card t={t} at={80.1} until={82.5} x={940} y={140} align="center" title="SHAH-I-ZINDA" sub="NECROPOLIS · 11TH – 15TH C." />
      <Card t={t} at={82.8} until={86.6} x={1480} y={140} align="center" title="GUR-E-AMIR" sub="TIMUR’S MAUSOLEUM · 1404" />
    </>
  );
};

const UlughBeg: React.FC<{ t: number }> = ({ t }) => {
  const arc = interpolate(t, [93.3, 94.8], [0, 1], { ...cl, easing: ease });
  const count = Math.round(interpolate(t, [95.5, 97.6], [0, 1018], { ...cl, easing: ease }));
  const starsShown = interpolate(t, [95.5, 97.6], [0, 1], cl);
  return (
    <>
      <Sky top="#050b20" mid="#0f1f4a" low="#24386b" />
      <MilkyWay o={rise(t, 86.4, 2)} />
      <Stars t={t} n={160} o={rise(t, 86.4, 1)} />
      <Mountains t={t - 86} far="#141a38" near="#0f1430" y={GROUND - 80} drift={1.5} />
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        {Array.from({ length: 220 }, (_, i) => {
          if (i / 220 > starsShown) return null;
          return <circle key={i} cx={100 + rnd(i + 3000) * 1720} cy={80 + rnd(i + 4000) * 520} r={2.5} fill={C.gold} />;
        })}
        {/* hill + observatory */}
        <path d={`M0 ${GROUND} Q500 ${GROUND - 70} 960 ${GROUND - 90} Q1400 ${GROUND - 70} 1920 ${GROUND} V1080 H0 Z`} fill="#1a1530" />
        <g opacity={rise(t, 93.2, 0.8)}>
          <rect x={760} y={GROUND - 260} width={400} height={180} fill="#3b2f4a" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${790 + i * 62} ${GROUND - 90} V${GROUND - 200} Q${812 + i * 62} ${GROUND - 232} ${834 + i * 62} ${GROUND - 200} V${GROUND - 90} Z`} fill="#211a33" />
          ))}
          <rect x={760} y={GROUND - 270} width={400} height={14} fill={C.turq} />
          {/* meridian arc (cut-away) */}
          <path d={`M960 ${GROUND - 90} m-300 0 a300 300 0 0 1 300 -300`} fill="none" stroke={C.gold} strokeWidth={10} pathLength={1} strokeDasharray={`${arc} 1`} transform={`translate(0 -170)`} />
          {Array.from({ length: 19 }, (_, i) => {
            const a = (Math.PI / 2) * (i / 18);
            if (i / 18 > arc) return null;
            const r1 = 300;
            const r2 = 280;
            return <line key={i} x1={960 - Math.cos(a) * r1} y1={GROUND - 260 - Math.sin(a) * r1} x2={960 - Math.cos(a) * r2} y2={GROUND - 260 - Math.sin(a) * r2} stroke={C.gold} strokeWidth={4} />;
          })}
        </g>
      </svg>
      <Card t={t} at={87.5} until={92.0} x={90} y={170} title="ULUGH BEG" sub="1394 – 1449 · TIMUR’S GRANDSON, ASTRONOMER" />
      <div style={{ position: 'absolute', top: 400, width: '100%', textAlign: 'center', ...pop(t, 89.2), opacity: pop(t, 89.2).opacity * fall(t, 92.6) }}>
        <Txt size={70} font="body" style={{ fontStyle: 'italic', letterSpacing: 2, textShadow: '0 0 30px rgba(140,160,255,0.5)' }}>
          He chose the stars over the sword
        </Txt>
      </div>
      <Card t={t} at={93.4} until={95.3} x={90} y={170} title="ULUGH BEG OBSERVATORY" sub="1420S · GIANT MERIDIAN ARC" />
      <div style={{ position: 'absolute', left: 90, top: 170, ...pop(t, 95.5), opacity: pop(t, 95.5).opacity * fall(t, 98.2) }}>
        <Txt size={130} color={C.gold}>
          {count.toLocaleString('en-US')}
        </Txt>
        <Txt size={22} font="sans" weight={800} color={C.ink} style={{ letterSpacing: 5, marginTop: 6 }}>
          CATALOGUE ENTRIES · ZIJ-I SULTANI (1437)
        </Txt>
      </div>
    </>
  );
};

const Madrasa: React.FC<{ x: number; w: number; h: number; skew: number; p: number; domeLeft?: boolean }> = ({ x, w, h, skew, p, domeLeft }) => (
  <g transform={`translate(${x + w / 2} ${GROUND}) skewY(${skew}) scale(1 ${p}) translate(${-x - w / 2} ${-GROUND})`} opacity={p > 0 ? 1 : 0}>
    {domeLeft && <Dome cx={x + w * 0.05} y0={GROUND - h * 0.2} w={w * 0.4} h={w * 0.3} drum={h * 0.2} mode="timurid" ribbed />}
    <Wall x={x - w * 0.35} y0={GROUND} w={w * 1.7} h={h * 0.45} mode="timurid" arches={6} />
    <Minaret cx={x - w * 0.35} y0={GROUND} w={w * 0.13} h={h * 1.15} mode="timurid" />
    <Minaret cx={x + w * 1.35} y0={GROUND} w={w * 0.13} h={h * 1.15} mode="timurid" />
    <Portal x={x} y0={GROUND} w={w} h={h} mode="timurid" minarets={false} />
  </g>
);

const Registan: React.FC<{ t: number }> = ({ t }) => {
  const first = rise(t, 99.6, 1.2);
  const two = rise(t, 103.3, 1.2);
  const three = rise(t, 103.8, 1.2);
  return (
    <>
      <Sky top="#3b74ad" mid="#a6cbe2" low="#f4dfb4" />
      <GodRays x={1700} y={150} t={t} o={0.4} />
      <Clouds t={t} o={0.35} />
      <Mountains t={t - 98} far="#a8bccb" near="#98aab6" y={GROUND - 160} drift={2} />
      <Haze color="rgba(244,225,190,0.8)" y={GROUND - 300} h={330} o={0.7} />
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        <Madrasa x={835} w={250} h={300} skew={0} p={three} domeLeft />
        <Madrasa x={250} w={290} h={420} skew={6} p={first} />
        <Madrasa x={1380} w={290} h={420} skew={-6} p={two} />
      </svg>
      {/* the square */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: GROUND, bottom: 0, background: `repeating-linear-gradient(90deg, ${C.sandDark} 0 60px, ${C.sand} 60px 64px)` }} />
      <Card t={t} at={100.0} until={108.4} x={395} y={150} align="center" title="ULUGH BEG MADRASA" sub="1417 – C. 1421" size={36} />
      <Card t={t} at={103.4} until={108.4} x={1525} y={150} align="center" title="SHER-DOR MADRASA" sub="1619 – 1636" size={36} />
      <Card t={t} at={103.9} until={108.4} x={960} y={330} align="center" title="TILLA-KARI MADRASA" sub="1646 – 1660" size={32} />
      <Poplars t={t - 98} color="#1d1a14" drift={2} blur={4} xs={[-70, 0, 1900, 1975]} />
      <div style={{ position: 'absolute', top: 420, width: '100%', textAlign: 'center', ...pop(t, 101.3), opacity: pop(t, 101.3).opacity * fall(t, 103.2) }}>
        <Txt size={64} style={{ letterSpacing: 22, textShadow: '0 3px 20px rgba(0,0,0,0.55)' }}>
          REGISTAN SQUARE
        </Txt>
      </div>
    </>
  );
};

const Finale: React.FC<{ t: number }> = ({ t }) => {
  const title = rise(t, 135.0, 1.2);
  return (
    <>
      <Sky top="#1d1f4a" mid="#b35e4c" low="#f4ae64" />
      <div style={{ position: 'absolute', left: 1160, top: 560, width: 180, height: 180, borderRadius: 90, background: '#ffe2a8', transform: `translateY(${rise(t, 125, 18) * 160}px)`, boxShadow: '0 0 140px 50px rgba(255,170,90,0.55)' }} />
      <GodRays x={1250} y={650 + rise(t, 125, 18) * 160} t={t} o={0.5} color="255,200,140" />
      <Mountains t={t - 125} far="#8a5a66" near="#6a4250" y={GROUND - 110} drift={2} />
      <Haze color="rgba(255,170,110,0.6)" y={GROUND - 260} h={300} o={0.7} />
      <div style={{ position: 'absolute', inset: 0, filter: `brightness(${mix(0.9, 0.5, rise(t, 128, 10))}) saturate(0.85)` }}>
        <Skyline items={TIMURID} mode="timurid" t={t} start={-30} />
      </div>
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        <rect width={S_W} height={GROUND} fill="rgba(255,150,80,0.18)" style={{ mixBlendMode: 'multiply' }} />
      </svg>
      <Ground color="#3a2418" edge="#5a3520" />
      <Poplars t={t - 125} drift={1.5} xs={[-70, 0, 1900, 1975]} />
      <Card t={t} at={127.4} until={133.0} x={90} y={170} title="UNESCO WORLD HERITAGE SITE" sub="“SAMARKAND – CROSSROAD OF CULTURES” · 2001" />
      <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', opacity: title * fall(t, 142.4, 1.2), transform: `scale(${mix(1.08, 1, title)})` }}>
        <Txt size={150} style={{ letterSpacing: 36, textShadow: '0 6px 40px rgba(20,10,30,0.7)' }}>
          SAMARKAND
        </Txt>
        <div style={{ width: 520 * rise(t, 135.6, 1.4), height: 1, margin: '22px auto 18px', background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)` }} />
        <Txt size={40} font="body" color={C.ink} style={{ fontStyle: 'italic', letterSpacing: 3 }}>
          Twenty-seven centuries. Still standing.
        </Txt>
      </div>
    </>
  );
};

export const HOLD_AT = 12.6;
export const HOLD = 2.5;
export const Samarkand: React.FC = () => {
  ensureFonts();
  ensureCineFonts();
  const frame = useCurrentFrame();
  const raw = frame / S_FPS - OFF;
  // narration time: frozen for HOLD seconds after "This is Samarkand." so the title can breathe
  const t = raw < HOLD_AT ? raw : raw < HOLD_AT + HOLD ? HOLD_AT : raw - HOLD;
  const fadeOut = interpolate(raw, [141.6 + HOLD, 143.0 + HOLD], [0, 1], cl);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ filter: GRADE }}>
      <Scene t={t} from={-1} to={12.6}>
        <Opening t={t} raw={raw} />
      </Scene>
      <Scene t={t} from={13.45} to={50.4} push={0}>
        <MapLayer t={t} />
      </Scene>
      <Scene t={t} from={50.8} to={59.6}>
        <Mongols t={t} />
      </Scene>
      <Scene t={t} from={59.9} to={86.3} push={0.03}>
        <Timur t={t} />
      </Scene>
      <Scene t={t} from={86.5} to={98.3}>
        <UlughBeg t={t} />
      </Scene>
      <Scene t={t} from={98.6} to={108.3}>
        <Registan t={t} />
      </Scene>
      <Scene t={t} from={108.6} to={125.4} push={0}>
        <MapLayer t={t} />
      </Scene>
      <Scene t={t} from={125.6} to={150}>
        <Finale t={t} />
      </Scene>
      </AbsoluteFill>
      <Post />
      <AbsoluteFill style={{ background: '#000', opacity: Math.max(fadeOut, 1 - rise(raw, -1, 2.2)) }} />
      <Letterbox />
      <Hud t={t} />
      {(raw < HOLD_AT + 0.1 || raw > HOLD_AT + HOLD) && <Captions t={t} />}
      <Audio src={staticFile('samarkand/mix.wav')} />
    </AbsoluteFill>
  );
};
