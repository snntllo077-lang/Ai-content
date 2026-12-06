import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { ensureFonts } from '../components/Fonts';
import { FONT } from '../lib/brand';
import { MapLayer } from './MapLayer';
import { C, Card, cl, Dome, ease, fall, Ground, GROUND, Minaret, mix, Mode, OFF, pop, Portal, rise, rnd, S_FPS, S_FRAMES, S_H, S_W, Scene, Sky, Stars, Txt, Wall } from './parts';
import WORDS from './words.json';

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
    <div style={{ position: 'absolute', right: 56, top: 44, width: 560, padding: '12px 22px 14px', background: 'rgba(10,20,48,0.6)', borderRadius: 8, opacity: o }}>
      <div style={{ textAlign: 'right', fontFamily: FONT, fontWeight: 900, fontSize: 46, color: C.gold, textShadow: '0 2px 10px rgba(0,0,0,0.7)', opacity: p, transform: `translateY(${(1 - p) * -14}px)` }}>{label}</div>
      <div style={{ position: 'relative', height: 26, marginTop: 10 }}>
        <div style={{ position: 'absolute', top: 11, left: 0, right: 0, height: 3, background: 'rgba(247,240,227,0.55)' }} />
        {[-500, 0, 500, 1000, 1500, 2000].map((yy) => (
          <div key={yy} style={{ position: 'absolute', top: 6, left: `${((yy + 750) / 2776) * 100}%`, width: 2, height: 13, background: 'rgba(247,240,227,0.55)' }} />
        ))}
        <div style={{ position: 'absolute', top: 3, left: `calc(${frac * 100}% - 10px)`, width: 20, height: 20, borderRadius: 10, background: C.gold, border: '3px solid #10203f' }} />
      </div>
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
    <div style={{ position: 'absolute', bottom: 64, left: 200, right: 200, textAlign: 'center' }}>
      <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 46, lineHeight: 1.35, color: C.ink, background: 'rgba(8,14,34,0.62)', padding: '6px 22px', borderRadius: 8, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>
        {chunk.map((w, i) => (
          <span key={i} style={{ color: t >= w.s - 0.02 ? C.ink : 'rgba(247,240,227,0.55)' }}>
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
      <Sky top="#20335f" mid="#c98c5c" low="#f1c68a" />
      <div style={{ position: 'absolute', left: 860, top: 520, width: 200, height: 200, borderRadius: 100, background: '#ffe3a3', opacity: 0.9, transform: `translateY(${(1 - rise(t, -1, 8)) * 140}px)`, filter: 'blur(1px)' }} />
      <Skyline items={ANCIENT} mode="ancient" t={t} start={5.0} dur={1.4} />
      <Ground color="#5f8a4d" edge="#7ba664" />
      {/* Zeravshan */}
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        <path d="M0 960 C400 900 700 1010 1000 950 C1300 890 1600 980 1920 930 L1920 975 C1600 1020 1300 940 1000 995 C700 1050 400 945 0 1005 Z" fill="#3f78a0" opacity={rise(t, 2.2, 1.5)} />
      </svg>
      <div style={{ position: 'absolute', top: 210, width: '100%', display: 'flex', justifyContent: 'center', gap: 60 }}>
        {[
          ['CONQUERED', 7.4],
          ['BURNED', 8.3],
          ['REBUILT', 9.0],
        ].map(([w, at]) => (
          <div key={w as string} style={stamp(at as number)}>
            <Txt size={56} color={w === 'BURNED' ? '#7a1f12' : '#1c2340'} style={{ letterSpacing: 8 }}>
              {w}
            </Txt>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', top: 190, width: '100%', textAlign: 'center', opacity: title, transform: `scale(${mix(1.12, 1, title)})` }}>
        <Txt size={170} color={C.ink} style={{ letterSpacing: 24, textShadow: '0 6px 30px rgba(20,20,50,0.6)' }}>
          SAMARKAND
        </Txt>
        <Txt size={34} color={C.ink} weight={800} style={{ letterSpacing: 14, marginTop: 12, opacity: rise(raw, 12.4, 0.8) }}>
          A HISTORY IN 27 CENTURIES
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
      <Sky top="#2a0f14" mid="#7d2a1c" low="#d9622f" />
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
      <Ground color="#3a2017" edge="#5a3020" />
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const x = interpolate(t, [52.5 + i * 0.25, 58 + i * 0.25], [-300, 2200], cl) - i * 90;
          return <Rider key={i} x={x} y={GROUND + 120 + (i % 2) * 50} ph={t * 16 + i} s={1 + (i % 2) * 0.15} />;
        })}
      </svg>
      <Card t={t} at={52.8} until={56.4} x={90} y={170} title="THE MONGOL SIEGE" sub="GENGHIS KHAN · 1220" />
      <div style={{ position: 'absolute', top: 360, width: '100%', textAlign: 'center', ...pop(t, 58.6), opacity: pop(t, 58.6).opacity * fall(t, 59.8) }}>
        <Txt size={110} color="#f3d3c2" style={{ letterSpacing: 20 }}>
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
      <Sky top={day > 0.5 ? '#3d7fc4' : '#2a3c70'} mid={day > 0.5 ? '#8fc3e6' : '#b98a6a'} low="#f2dfb5" />
      {/* ruins first, city rises over them */}
      <Skyline items={ANCIENT} mode="ancient" t={t} start={-30} collapse={mix(0.85, 1, rise(t, 61.5, 1.2))} />
      <Skyline items={TIMURID} mode="timurid" t={t} start={64.0} domeStart={75.4} dur={1.6} />
      <Ground color={C.sandDark} edge={C.sand} />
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
          <div style={{ background: 'rgba(10,20,48,0.72)', padding: '16px 26px', borderRadius: 6 }}>
            <Txt size={50}>TIMUR (TAMERLANE)</Txt>
            <Txt size={26} color={C.gold} weight={800} style={{ marginTop: 8, letterSpacing: 2 }}>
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
            <div style={{ width: 150, height: 150, borderRadius: 75, background: 'rgba(10,20,48,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `4px solid ${C.gold}` }}>
              <Icon kind={k} />
            </div>
            <Txt size={34}>{label}</Txt>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', top: 170, width: '100%', textAlign: 'center', ...pop(t, 70.5), opacity: pop(t, 70.5).opacity * fall(t, 75.2) }}>
        <Txt size={40} color={C.ink} weight={800} style={{ letterSpacing: 8, textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
          ARTISANS FROM EVERY CONQUERED LAND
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
      <Stars t={t} n={80} o={rise(t, 86.4, 1)} />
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
        <Txt size={84} style={{ letterSpacing: 10 }}>
          STARS <span style={{ color: C.gold }}>›</span> SWORDS
        </Txt>
      </div>
      <Card t={t} at={93.4} until={95.3} x={90} y={170} title="ULUGH BEG OBSERVATORY" sub="1420S · GIANT MERIDIAN ARC" />
      <div style={{ position: 'absolute', left: 90, top: 170, ...pop(t, 95.5), opacity: pop(t, 95.5).opacity * fall(t, 98.2) }}>
        <Txt size={130} color={C.gold}>
          {count.toLocaleString('en-US')}
        </Txt>
        <Txt size={32} weight={800} style={{ letterSpacing: 4 }}>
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
      <Sky top="#4f8fcb" mid="#a8d2ec" low="#f4e2bb" />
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
      <div style={{ position: 'absolute', top: 70, left: 90, ...pop(t, 101.3), opacity: pop(t, 101.3).opacity * fall(t, 103.0) }}>
        <Txt size={60} style={{ letterSpacing: 12, textShadow: '0 3px 12px rgba(0,0,0,0.4)' }}>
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
      <Sky top="#2a2d63" mid="#c7705a" low="#f4b56a" />
      <Skyline items={TIMURID} mode="timurid" t={t} start={-30} />
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        <rect width={S_W} height={GROUND} fill="rgba(255,150,80,0.18)" style={{ mixBlendMode: 'multiply' }} />
      </svg>
      <Ground color={C.brickDark} edge={C.brick} />
      <Card t={t} at={127.4} until={133.0} x={90} y={170} title="UNESCO WORLD HERITAGE SITE" sub="“SAMARKAND – CROSSROAD OF CULTURES” · 2001" />
      <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', opacity: title * fall(t, 142.4, 1.2), transform: `scale(${mix(1.08, 1, title)})` }}>
        <Txt size={170} style={{ letterSpacing: 24, textShadow: '0 6px 30px rgba(20,20,50,0.6)' }}>
          SAMARKAND
        </Txt>
        <Txt size={34} weight={800} color={C.ink} style={{ letterSpacing: 14, marginTop: 12 }}>
          2,750 YEARS · STILL STANDING
        </Txt>
      </div>
    </>
  );
};

export const HOLD_AT = 12.6;
export const HOLD = 2.5;
export const Samarkand: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const raw = frame / S_FPS - OFF;
  // narration time: frozen for HOLD seconds after "This is Samarkand." so the title can breathe
  const t = raw < HOLD_AT ? raw : raw < HOLD_AT + HOLD ? HOLD_AT : raw - HOLD;
  const fadeOut = interpolate(raw, [141.6 + HOLD, 143.0 + HOLD], [0, 1], cl);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Scene t={t} from={-1} to={12.6}>
        <Opening t={t} raw={raw} />
      </Scene>
      <Scene t={t} from={13.25} to={50.4} push={0}>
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
      <Hud t={t} />
      {(raw < HOLD_AT + 0.1 || raw > HOLD_AT + HOLD) && <Captions t={t} />}
      <AbsoluteFill style={{ background: '#000', opacity: fadeOut }} />
      <Audio src={staticFile('samarkand/mix.wav')} />
    </AbsoluteFill>
  );
};
