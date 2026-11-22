import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Egyptian, POSE_STAND } from '../components/Egyptian';
import { HudCounter } from '../components/Hud';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { DAY, Shadow, Sky } from '../components/World';
import { C, INK_W } from '../lib/brand';
import { clamp, ease, lerp, prog, rnd, springAt } from '../lib/motion';
import { HALF } from './halfTrans';
import { hud, nileBoat } from '../lib/hud';
import { beat, cue } from '../lib/timeline';
import { SlidingBlock } from '../transitions/Transitions';
import { polyAt, ptsStr, spline } from './common';

// Map (north up). South -> north control points: Aswan ... Giza.
const NILE: [number, number][] = spline([
  [1180, 850],
  [1120, 790],
  [1060, 735],
  [1010, 690],
  [985, 610],
  [940, 540],
  [905, 470],
  [880, 400],
  [850, 330],
  [830, 262],
]);
const GIZA: [number, number] = [790, 250];
const TURA: [number, number] = [880, 300];
const ASWAN: [number, number] = [1180, 850];
const DELTA = [
  'M830 262 Q800 180 720 80',
  'M830 262 Q860 170 940 80',
  'M830 262 Q830 170 830 70',
];
// Gulf of Suez opening into a wide Red Sea at the right edge (reads as sea, not a river).
const RED_SEA: [number, number][] = [
  [1150, 130], [1200, 130], [1330, 300], [1560, 430], [1980, 560], [1980, 1240], [1760, 1240], [1560, 900], [1400, 640], [1270, 420], [1180, 260],
];

const MapView: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('nile');
  const lt = t - b.t0;
  const draw = prog(t, b.t0 + 0.3, 2.3, ease.inOutQuart);
  const delta = prog(t, b.t0 + 2.3, 0.6, ease.outQuint);
  const tCanal = cue('nile', 'канал', 0.45);
  const canal = prog(t, tCanal, 0.8, ease.outQuint);
  const nb = nileBoat();
  const zoomOutAt = Math.max(tCanal + 0.9, nb.from - 0.25); // hold on the canals while they are named
  const zoomIn = prog(t, tCanal - 0.55, 0.75, ease.inOutQuart) * (1 - prog(t, zoomOutAt, 0.7, ease.inOutQuart));
  const boatF = ease.inOutQuart(clamp((t - nb.from) / (nb.to - nb.from)));
  const along = polyAt(NILE, boatF);
  const showBoat = t >= nb.from - 0.3;

  const cam = addCam({ x: lerp(0, GIZA[0] + 60 - 960, zoomIn), y: lerp(0, GIZA[1] + 40 - 540, zoomIn), zoom: lerp(1, 2.0, zoomIn) }, drift(lt, 9));
  const nilePts = ptsStr(NILE);
  return (
    <Stage cam={cam} bg={C.sand}>
      <Layer depth={1}>
        <rect x={-1200} y={-800} width={4400} height={2800} fill={C.sand} />
        {Array.from({ length: 70 }, (_, i) => (
          <path key={i} d={`M${rnd(`dx${i}`) * 2000 - 40} ${rnd(`dy${i}`) * 1100} q18 -10 36 0`} stroke={C.sandShade} strokeWidth={3} fill="none" opacity={0.6} />
        ))}
        {/* Mediterranean + Red Sea */}
        <path d="M-200 -200 L2200 -200 L2200 60 Q1600 90 1100 74 Q900 66 700 84 Q300 96 -200 70 Z" fill={C.nile} stroke={C.ink} strokeWidth={INK_W} />
        <polygon points={ptsStr(RED_SEA)} fill={C.nile} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
        {/* fertile strip */}
        <polyline points={nilePts} fill="none" stroke={C.sandShade} strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" opacity={draw > 0 ? 0.7 : 0} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        {/* the Nile draws itself */}
        <polyline points={nilePts} fill="none" stroke={C.ink} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        <polyline points={nilePts} fill="none" stroke={C.nile} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        {DELTA.map((d, i) => (
          <g key={i}>
            <path d={d} fill="none" stroke={C.ink} strokeWidth={16} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - delta} />
            <path d={d} fill="none" stroke={C.nile} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - delta} />
          </g>
        ))}
        {/* canals + harbour to the plateau */}
        <path d={`M842 300 Q812 296 800 272`} fill="none" stroke={C.nile} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - canal} />
        <path d={`M836 236 Q812 244 804 262`} fill="none" stroke={C.nile} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - canal} />
        <ellipse cx={800} cy={268} rx={16 * canal} ry={8 * canal} fill={C.nile} stroke={C.ink} strokeWidth={2.5} />
        {/* markers */}
        <g transform={`translate(${GIZA[0] - 24} ${GIZA[1] - 2}) scale(${ease.outBack(prog(t, b.t0 + 2.4, 0.4, (x) => x))})`}>
          <path d="M-22 0 L0 -30 L22 0 Z" fill={C.limestone} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
          <path d="M0 -30 L22 0 L6 0 Z" fill={C.limestoneShade} />
        </g>
        <g transform={`translate(${TURA[0] + 22} ${TURA[1]}) scale(${ease.outBack(prog(t, b.t0 + 2.6, 0.4, (x) => x))})`}>
          <path d="M-16 6 L-10 -14 L6 -18 L18 6 Z" fill={C.limestone} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
        </g>
        <g transform={`translate(${ASWAN[0] + 34} ${ASWAN[1] - 6}) scale(${ease.outBack(prog(t, b.t0 + 0.4, 0.4, (x) => x))})`}>
          <rect x={-18} y={-14} width={36} height={22} fill={C.granite} stroke={C.ink} strokeWidth={3} />
        </g>
        {showBoat && (
          <g transform={`translate(${along.p[0]} ${along.p[1]}) rotate(${(along.ang * 180) / Math.PI + 180}) scale(${1.9 * clamp((t - (nb.from - 0.3)) / 0.3)})`}>
            <path d="M-26 0 Q0 16 26 0 L20 -6 L-20 -6 Z" fill={C.wood} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
            <rect x={-14} y={-16} width={22} height={10} fill={C.granite} stroke={C.ink} strokeWidth={2.5} />
          </g>
        )}
      </Layer>
      <HudCounter t={t} item={hud('nile')} render={(p) => `${String(Math.round(800 * p)).padStart(3, ' ')}+ КМ`} />
    </Stage>
  );
};

const GraniteView: React.FC<{ t: number }> = ({ t }) => {
  const g = beat('granite');
  const lt = t - g.t0;
  const item = hud('granite');
  const land = item.tickFrom!;
  const slide = prog(t, land - 0.75, 0.75, ease.inOutQuart);
  const beamX = lerp(140, 800, slide);
  const sink = 16 * springAt(t, land);
  const DECK = 690;
  const speck = Array.from({ length: 40 }, (_, i) => [rnd(`gs${i}`) * 420, rnd(`gt${i}`) * 100]);
  const wave = (k: number) => Math.sin(lt * 2 + k) * 4;
  const cam = addCam({ x: 0, y: 0, zoom: 1.02 + 0.03 * prog(t, g.t0, g.t1 - g.t0, ease.inOutSine) }, drift(lt, 10));
  return (
    <Stage cam={cam} bg={C.haze}>
      <Layer depth={0.2}>
        <Sky bands={DAY} />
        <rect x={-400} y={600} width={2800} height={60} fill={C.sand} />
        {[300, 520, 1500, 1700].map((x, i) => (
          <g key={i} transform={`translate(${x} 610)`}>
            <path d="M-4 0 L-2 -110 L4 -110 L6 0 Z" fill={C.wood} stroke={C.ink} strokeWidth={3} />
            <path d="M0 -110 Q-40 -120 -60 -90 M0 -110 Q40 -124 62 -92 M0 -110 Q-20 -150 -44 -150 M0 -110 Q24 -150 48 -146" stroke="#5E8C4A" strokeWidth={10} fill="none" strokeLinecap="round" />
          </g>
        ))}
      </Layer>
      <Layer depth={0.5}>
        <rect x={-600} y={660} width={3200} height={800} fill={C.nile} />
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${-200 + i * 170} ${760 + (i % 3) * 60 + wave(i)} q30 -10 60 0`} stroke={C.casing} strokeWidth={4} fill="none" opacity={0.55} />
        ))}
      </Layer>
      <Layer depth={1}>
        {/* stone quay */}
        <rect x={-300} y={DECK - 10} width={560} height={500} fill={C.limestone} stroke={C.ink} strokeWidth={INK_W} />
        <rect x={-300} y={DECK - 10} width={560} height={24} fill={C.casing} stroke={C.ink} strokeWidth={INK_W} />
        {/* barge */}
        <g transform={`translate(0 ${sink})`}>
          <path d={`M640 ${DECK} L1460 ${DECK} Q1420 ${DECK + 90} 1320 ${DECK + 96} L760 ${DECK + 96} Q660 ${DECK + 90} 640 ${DECK} Z`} fill={C.wood} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
          <path d={`M640 ${DECK} L1460 ${DECK} L1452 ${DECK + 16} L650 ${DECK + 16} Z`} fill={C.woodShade} />
          <Egyptian x={1400} y={DECK} s={0.95} dir={-1} kind="boatman" sash={C.nile} pose={POSE_STAND} />
          <Egyptian x={1300} y={DECK} s={0.9} dir={-1} kind="worker" sash={C.duskMid} pose={{ aF: [40, 40], aB: [30, 50], lF: [10, 0], lB: [-8, 0], lean: 6 }} />
        </g>
        <Shadow x={beamX + 210} y={DECK + (slide >= 1 ? sink : 0) + 2} rx={230} ry={10} o={0.25} />
        <g transform={`translate(${beamX} ${DECK - 108 + (t >= land ? sink : 0)})`}>
          <rect x={0} y={0} width={420} height={108} fill={C.granite} stroke={C.ink} strokeWidth={INK_W} />
          <rect x={0} y={0} width={420} height={22} fill="#CC8790" stroke={C.ink} strokeWidth={INK_W} />
          {speck.map(([x, y], i) => (
            <circle key={i} cx={6 + x * 0.97} cy={26 + y * 0.78} r={2.2} fill={i % 3 ? C.graniteShade : C.ink} opacity={0.7} />
          ))}
        </g>
        {/* rollers under the beam while it slides */}
        {slide < 1 &&
          [0, 1, 2].map((i) => <circle key={i} cx={beamX + 70 + i * 140} cy={DECK - 6} r={8} fill={C.woodShade} stroke={C.ink} strokeWidth={3} />)}
      </Layer>
      <HudCounter t={t} item={item} render={(p) => `ДО ${String(Math.round(80 * p)).padStart(2, ' ')} ТОНН`} />
    </Stage>
  );
};

/** The Nile draws itself, a boat follows the line, «800+ КМ»; then a granite beam slides onto a barge. */
export const Nile: React.FC<{ t: number }> = ({ t }) => {
  const g = beat('granite');
  if (t < g.t0 - HALF) return <MapView t={t} />;
  if (t >= g.t0 + HALF) return <GraniteView t={t} />;
  const p = ease.inOutQuart(clamp((t - (g.t0 - HALF)) / (2 * HALF)));
  return (
    <AbsoluteFill>
      <SlidingBlock p={p} out={<MapView t={t} />} inc={<GraniteView t={t} />} seed="granite" />
    </AbsoluteFill>
  );
};

