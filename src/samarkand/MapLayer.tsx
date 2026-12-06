import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { FONT } from '../lib/brand';
import { ALEXANDER, ARAB, along, CITY, LL, line, MOUNTAINS, poly, RIVERS, RUSSIA, SEA_ROUTE, SEAS, SILK_ROAD, SOGDIANA, wx, wy } from './geo';
import { C, Card, cl, ease, fall, mix, rise, S_H, S_W, Txt } from './parts';

type Cam = { t: number; lon: number; lat: number; z: number };
const CAM: Cam[] = [
  { t: 12.0, lon: 64.5, lat: 40, z: 2.3 },
  { t: 18.9, lon: 64.5, lat: 40, z: 2.5 },
  { t: 20.4, lon: 45, lat: 36.5, z: 1.05 },
  { t: 26.0, lon: 46, lat: 36.5, z: 1.1 },
  { t: 27.4, lon: 69, lat: 37.5, z: 0.95 },
  { t: 36.8, lon: 69, lat: 37.5, z: 1.0 },
  { t: 38.2, lon: 52, lat: 36, z: 1.4 },
  { t: 50.5, lon: 52, lat: 36, z: 1.5 },
  // decline chapter
  { t: 108.0, lon: 70, lat: 29, z: 0.92 },
  { t: 110.9, lon: 70, lat: 29, z: 0.95 },
  { t: 112.0, lon: 65.5, lat: 40, z: 2.2 },
  { t: 114.8, lon: 65.5, lat: 40.5, z: 2.0 },
  { t: 116.0, lon: 62, lat: 44, z: 1.1 },
  { t: 119.0, lon: 62, lat: 44, z: 1.15 },
  { t: 120.0, lon: 66, lat: 40, z: 2.4 },
  { t: 126.0, lon: 66, lat: 40, z: 2.6 },
];

const camAt = (t: number) => {
  let i = CAM.findIndex((c) => c.t > t);
  if (i === -1) return CAM[CAM.length - 1];
  if (i === 0) return CAM[0];
  const a = CAM[i - 1];
  const b = CAM[i];
  // jump cuts between chapters (gap > 20 s) hold the first key
  if (b.t - a.t > 20) return a;
  const p = ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
  return { t, lon: mix(a.lon, b.lon, p), lat: mix(a.lat, b.lat, p), z: mix(a.z, b.z, p) };
};

const Route: React.FC<{ pts: readonly LL[]; p: number; color: string; w?: number; o?: number; dash?: boolean }> = ({ pts, p, color, w = 5, o = 1, dash }) => (
  <path d={line(pts)} filter="url(#glow)" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray={dash ? undefined : `${p} 1`} opacity={o * (p > 0 ? 1 : 0)} />
);

export const MapLayer: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t);
  const fx = wx(cam.lon);
  const fy = wy(cam.lat);
  const P = (ll: LL) => ({ x: S_W / 2 + (wx(ll[0]) - fx) * cam.z, y: S_H / 2 + (wy(ll[1]) - fy) * cam.z });
  const Pw = (x: number, y: number) => ({ x: S_W / 2 + (x - fx) * cam.z, y: S_H / 2 + (y - fy) * cam.z });

  const chapterA = t < 60; // antiquity → paper
  const sogd = rise(t, 15.4, 0.8) * (chapterA ? fall(t, 26.4, 0.6) : 0);
  const alex = interpolate(t, [19.6, 22.0], [0, 1], { ...cl, easing: ease });
  const silk = interpolate(t, [26.8, 29.2], [0, 1], { ...cl, easing: ease });
  const arab = interpolate(t, [38.6, 40.6], [0, 1], { ...cl, easing: ease });
  const talas = interpolate(t, [43.4, 44.8], [0, 1], { ...cl, easing: ease });
  const paper = interpolate(t, [47.6, 49.8], [0, 1], { ...cl, easing: ease });
  const decline = t > 100;
  const sea = interpolate(t, [109.2, 111.0], [0, 1], { ...cl, easing: ease });
  const buk = interpolate(t, [111.3, 112.4], [0, 1], { ...cl, easing: ease });
  const rus = rise(t, 115.2, 1.2);
  const ssr = rise(t, 119.4, 0.6);

  const sam = P(CITY.samarkand);
  const samDim = decline ? mix(1, 0.35, rise(t, 113.3, 0.8)) * mix(1, 1 / 0.35, ssr) : 1;
  const samPulse = t > 34.2 && t < 37 ? 1 + 0.5 * Math.abs(Math.sin((t - 34.2) * 4)) : 1;

  const Dot: React.FC<{ ll: LL; label?: string; o?: number; color?: string; size?: number; below?: boolean }> = ({ ll, label, o = 1, color = C.ink, size = 30, below }) => {
    const p = P(ll);
    if (o <= 0) return null;
    return (
      <div style={{ position: 'absolute', left: p.x, top: p.y, opacity: o }}>
        <div style={{ position: 'absolute', left: -9, top: -9, width: 18, height: 18, borderRadius: 9, background: color, border: '3px solid #10203f' }} />
        {label && (
          <div style={{ position: 'absolute', left: 0, top: below ? 18 : -size - 26, transform: 'translateX(-50%)', whiteSpace: 'nowrap', fontFamily: 'Cinzel', fontWeight: 700, fontSize: size, color: C.ink, textShadow: '0 2px 6px rgba(0,0,0,0.8)', letterSpacing: 1 }}>{label}</div>
        )}
      </div>
    );
  };

  const caravan = (k: number) => {
    const f = ((t - 28.6) * 0.06 + k * 0.035) % 1;
    const q = along(SILK_ROAD, f);
    return Pw(q.x, q.y);
  };
  const ship = along(SEA_ROUTE, interpolate(t, [109.2, 114], [0, 1], cl));
  const shipP = Pw(ship.x, ship.y);

  return (
    <AbsoluteFill style={{ background: '#13293f', overflow: 'hidden' }}>
      <svg width={S_W} height={S_H} style={{ position: 'absolute' }}>
        <g transform={`translate(${S_W / 2} ${S_H / 2}) scale(${cam.z}) translate(${-fx} ${-fy})`}>
          <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <rect x={-2000} y={-2000} width={6000} height={6000} fill="#c7a873" />
          {MOUNTAINS.map((m, i) => (
            <path key={i} d={poly(m)} fill={C.sandDark} opacity={0.55} />
          ))}
          {SEAS.map((s, i) => (
            <path key={i} d={poly(s)} fill="#163049" stroke="#8a7550" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          ))}
          {RIVERS.map((r, i) => (
            <path key={i} d={line(r)} fill="none" stroke="#3B6C96" strokeWidth={3} vectorEffect="non-scaling-stroke" />
          ))}
          <path d={poly(SOGDIANA)} fill={C.gold} opacity={0.45 * sogd} stroke={C.gold} strokeWidth={3} vectorEffect="non-scaling-stroke" />
          <path d={poly(RUSSIA)} fill={C.ember} opacity={0.32 * rus} stroke={C.ember} strokeWidth={3} vectorEffect="non-scaling-stroke" />
          {chapterA && <Route pts={ALEXANDER} p={alex} color="#7B2E2E" w={6} o={fall(t, 26.3, 0.6)} />}
          <Route pts={SILK_ROAD} p={silk} color={decline ? '#8b7d66' : C.gold} w={7} o={chapterA ? mix(1, 0.45, rise(t, 37.5, 0.6)) : mix(1, 0.3, sea)} />
          {chapterA && <Route pts={ARAB} p={arab} color={C.green} w={6} />}
          {chapterA && <Route pts={[CITY.talas, CITY.samarkand]} p={talas} color="#9E3B3B" w={5} />}
          {chapterA &&
            [CITY.baghdad, CITY.damascus, CITY.cairo].map((c, i) => <Route key={i} pts={[CITY.samarkand, [mix(CITY.samarkand[0], c[0], 0.5), mix(CITY.samarkand[1], c[1], 0.5) + 3], c]} p={interpolate(paper, [i * 0.15, 0.7 + i * 0.15], [0, 1], cl)} color={C.ink} w={4} />)}
          {decline && <Route pts={SEA_ROUTE} p={sea} color={C.turqLight} w={6} />}
          {decline && <Route pts={[CITY.samarkand, CITY.bukhara]} p={buk} color={C.gold} w={7} />}
        </g>
      </svg>

      {/* antiquity labels */}
      {chapterA && (
        <>
          <Dot ll={CITY.samarkand} label={t < 26.6 ? 'MARAKANDA' : 'SAMARKAND'} o={rise(t, 13.7, 0.5)} color={C.gold} size={34} />
          {sogd > 0 && (
            <div style={{ position: 'absolute', left: P([66.5, 40.4]).x, top: P([66.5, 40.4]).y + 20, transform: 'translateX(-50%)', opacity: sogd, fontFamily: FONT, fontWeight: 800, fontSize: 30, letterSpacing: 10, color: '#5a3d12' }}>SOGDIANA</div>
          )}
          <Dot ll={CITY.pella} label="MACEDONIA" o={alex > 0 ? rise(t, 19.8, 0.5) * fall(t, 26.3) : 0} size={26} below />
          <Dot ll={CITY.changan} label="CHANG’AN" o={rise(t, 26.9, 0.5) * fall(t, 37.6)} size={26} below />
          <Dot ll={CITY.constantinople} label="CONSTANTINOPLE" o={rise(t, 28.8, 0.5) * fall(t, 37.6)} size={26} />
          <Dot ll={CITY.kashgar} label="KASHGAR" o={rise(t, 27.8, 0.5) * fall(t, 37.6)} size={22} below />
          <Dot ll={CITY.merv} label="MERV" o={rise(t, 28.2, 0.5) * fall(t, 37.6)} size={22} below />
          <Dot ll={CITY.damascus} label="DAMASCUS" o={rise(t, 38.6, 0.5) * fall(t, 50.6)} size={24} below />
          <Dot ll={CITY.talas} label="TALAS · 751" o={rise(t, 43.4, 0.5) * fall(t, 50.6)} size={24} />
          <Dot ll={CITY.baghdad} label="BAGHDAD" o={rise(t, 48.3, 0.5) * fall(t, 50.6)} size={24} />
          <Dot ll={CITY.cairo} label="CAIRO" o={rise(t, 48.8, 0.5) * fall(t, 50.6)} size={24} below />
          {/* caravan */}
          {t > 28.4 &&
            t < 37.8 &&
            [0, 1, 2].map((k) => {
              const c = caravan(k);
              return (
                <svg key={k} width={60} height={46} viewBox="0 0 60 46" style={{ position: 'absolute', left: c.x - 30, top: c.y - 44, opacity: rise(t, 28.4, 0.5) * fall(t, 37.2) }}>
                  <path d="M6 22 Q10 14 18 18 Q22 6 30 14 Q36 8 42 16 L48 12 Q54 10 54 16 L50 18 L46 28 L44 44 M40 28 L40 44 M20 28 L18 44 M14 28 L12 44 M8 24 L6 30" fill={C.brickDark} stroke={C.brickDark} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              );
            })}
          {t > 34.1 && t < 37.6 && (
            <div style={{ position: 'absolute', left: sam.x - 40 * samPulse, top: sam.y - 40 * samPulse, width: 80 * samPulse, height: 80 * samPulse, borderRadius: '50%', border: `4px solid ${C.gold}`, opacity: fall(t, 37.0) }} />
          )}
        </>
      )}

      {/* decline labels */}
      {decline && (
        <>
          <Dot ll={CITY.samarkand} label="SAMARKAND" o={samDim} color={C.gold} size={30} />
          <Dot ll={CITY.bukhara} label="BUKHARA" o={rise(t, 111.4, 0.5)} size={28} below />
          {sea > 0 && t < 114.5 && (
            <svg width={70} height={40} viewBox="0 0 70 40" style={{ position: 'absolute', left: shipP.x - 35, top: shipP.y - 34, opacity: fall(t, 114) }}>
              <path d="M4 26 L66 26 L56 38 L12 38 Z" fill={C.brickDark} />
              <path d="M34 2 L34 26 M34 4 L54 22 L34 22 Z" fill={C.ink} stroke={C.ink} strokeWidth={3} />
            </svg>
          )}
          {rus > 0 && (
            <div style={{ position: 'absolute', left: P([60, 49]).x, top: P([60, 49]).y, transform: 'translateX(-50%)', opacity: rus * fall(t, 119.6, 0.5), fontFamily: FONT, fontWeight: 900, fontSize: 40, letterSpacing: 6, color: '#7a1f12' }}>RUSSIAN EMPIRE</div>
          )}
        </>
      )}

      {/* chapter cards on the map */}
      <Card t={t} at={19.6} until={26.2} x={90} y={170} title="ALEXANDER THE GREAT" sub="CAPTURES MARAKANDA · 329 BC" />
      {t > 22.2 && t < 26.6 && (
        <div style={{ position: 'absolute', right: 70, top: 520, width: 660, padding: '22px 28px', background: 'linear-gradient(270deg, rgba(0,0,0,0.6), rgba(0,0,0,0))', opacity: rise(t, 22.3, 0.7) * fall(t, 26.1), transform: `translateY(${(1 - rise(t, 22.3, 0.7)) * 20}px)` }}>
          <Txt size={42} font="body" style={{ fontStyle: 'italic', textShadow: '0 2px 10px rgba(0,0,0,0.7)' }}>
            “Everything I have heard about Marakanda is true, except that it is more beautiful than I imagined.”
          </Txt>
          <Txt size={22} weight={800} color={C.gold} style={{ marginTop: 14, letterSpacing: 3 }}>
            — ATTRIBUTED TO ALEXANDER (LEGEND)
          </Txt>
        </div>
      )}
      {/* silk road goods */}
      <div style={{ position: 'absolute', top: 175, width: '100%', display: 'flex', justifyContent: 'center', gap: 28, opacity: fall(t, 34.0) }}>
        {[
          ['SILK', 29.4],
          ['SILVER', 30.4],
          ['SPICES', 31.4],
        ].map(([label, at]) => (
          <div key={label as string} style={{ padding: '10px 30px', borderRadius: 40, background: 'rgba(10,10,20,0.55)', border: `1.5px solid ${C.gold}`, opacity: rise(t, at as number, 0.4), transform: `scale(${mix(0.7, 1, rise(t, at as number, 0.4))})` }}>
            <Txt size={36} color={C.gold}>
              {label}
            </Txt>
          </div>
        ))}
      </div>
      <Card t={t} at={34.2} until={37.2} x={sam.x} y={sam.y + 50} align="center" title="CROSSROADS" sub="CHINA ⇄ PERSIA ⇄ MEDITERRANEAN" size={40} />
      <Card t={t} at={38.8} until={42.3} x={90} y={170} title="ARAB CONQUEST" sub="712 · ISLAM ARRIVES" />
      <Card t={t} at={42.5} until={50.3} x={90} y={170} title="SAMARKAND PAPER" sub="TRADITION: PAPERMAKING AFTER TALAS, 751" />
      <Card t={t} at={111.4} until={114.8} x={90} y={170} title="CAPITAL MOVES TO BUKHARA" sub="16TH CENTURY" />
      <Card t={t} at={109.2} until={111.2} x={90} y={170} title="SEA ROUTES REPLACE THE SILK ROAD" sub="15TH–16TH CENTURY" />
      <Card t={t} at={115.3} until={119.2} x={90} y={170} title="RUSSIAN EMPIRE" sub="CAPTURES SAMARKAND · 1868" />
      <Card t={t} at={119.4} until={125.4} x={sam.x} y={sam.y + 50} align="center" title="CAPITAL OF THE UZBEK SSR" sub="1925 – 1930" />
      {/* parchment light: warm centre, dark edges */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 65% 60% at 50% 50%, rgba(255,230,180,0.12), rgba(40,20,0,0.45) 100%)', pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
