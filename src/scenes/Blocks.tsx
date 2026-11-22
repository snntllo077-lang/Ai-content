import React from 'react';
import { HudCounter } from '../components/Hud';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { Shadow } from '../components/World';
import { C, INK_W } from '../lib/brand';
import { clamp, ease, F, lerp, prog, springAt, squash } from '../lib/motion';
import { hud } from '../lib/hud';
import { beat, cue } from '../lib/timeline';
import { iso, IsoBox, ptsStr } from './common';

const ROWS = 5;
const COLS = 8;
const S = 70; // block size in iso units
const P = iso(700, 380);
const SCALE_X = 1920 + 960; // world x of the balance scale

const Car: React.FC<{ x: number; y: number; color: string; dir?: 1 | -1 }> = ({ x, y, color, dir = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
    <path d="M-78 -18 L-74 -44 Q-70 -52 -58 -54 L-34 -56 L-16 -84 Q-12 -90 -2 -90 L34 -90 Q44 -90 50 -82 L64 -56 L74 -54 Q82 -52 82 -42 L82 -18 Z" fill={color} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
    <path d="M-10 -80 L-2 -80 L-2 -58 L-26 -58 Z M6 -80 L34 -80 Q38 -80 42 -74 L52 -58 L6 -58 Z" fill={C.casing} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
    <path d="M-78 -30 L82 -30" stroke={C.ink} strokeWidth={2} opacity={0.3} />
    {[-48, 52].map((wx) => (
      <g key={wx}>
        <circle cx={wx} cy={-16} r={16} fill={C.ink} />
        <circle cx={wx} cy={-16} r={6} fill={C.casing} />
      </g>
    ))}
  </g>
);

/** Blocks drop row by row onto a grid, counter to «2,3 МЛН БЛОКОВ»; two cars weigh one block on a scale. */
export const Blocks: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('blocks');
  const lt = t - b.t0;
  const item = hud('blocks');
  const dur = b.t1 - b.t0;

  // --- part A: grid ---
  const rowGap = Math.min(0.42, (item.tickDur! * 0.8) / ROWS);
  const tiles: React.ReactNode[] = [];
  for (let r = ROWS - 1; r >= 0; r--) {
    for (let c = 0; c < COLS; c++) {
      const tl = b.t0 + 0.35 + (ROWS - 1 - r) * rowGap + c * F(2);
      if (t < tl) continue;
      const k = clamp((t - tl) / F(16));
      const zDrop = (1 - k * k) * 420; // gravity: ease-in fall
      const [qx, qy] = squash(t, tl + F(16));
      const x = c * (S + 8);
      const y = r * (S + 8);
      const base = P(x + S / 2, y + S / 2, 0);
      tiles.push(
        <g key={`${r}-${c}`} transform={`translate(${base[0]} ${base[1]}) scale(${qx} ${qy}) translate(${-base[0]} ${-base[1]})`}>
          <IsoBox P={P} x={x} y={y} z={zDrop} w={S} d={S} h={S * 0.62} />
        </g>,
      );
    }
  }
  const gridEnd = P(COLS * (S + 8), ROWS * (S + 8), 0);

  // zoom out to imply millions, then pan to the scale
  const zoomOut = prog(t, b.t0 + 0.35 + ROWS * rowGap + 0.2, 1.1, ease.inOutQuart);
  const panT0 = item.tOut - 0.15;
  const pan = prog(t, panT0, 0.9, ease.inOutQuart);
  const zoom = lerp(lerp(1, 0.55, zoomOut), 1, pan);
  const camX = lerp(0, SCALE_X - 960, pan);

  // --- part B: the scale ---
  const tBlock = panT0 + 0.75;
  const tCar1 = Math.max(tBlock + 0.6, cue('blocks', ['две', 'легков'], 0.72) - 0.1);
  const tCar2 = Math.max(tCar1 + 0.35, cue('blocks', ['машин'], 0.85) - 0.1);
  const tilt = (() => {
    const a1 = springAt(t, tBlock) * -13;
    const a2 = springAt(t, tCar1) * 7;
    const a3 = springAt(t, tCar2) * 6;
    return a1 + a2 + a3;
  })();
  const PIV = { x: SCALE_X, y: 470 };
  const ARM = 430;
  const rad = (tilt * Math.PI) / 180;
  const endL = { x: PIV.x - Math.cos(rad) * ARM, y: PIV.y - Math.sin(rad) * ARM };
  const endR = { x: PIV.x + Math.cos(rad) * ARM, y: PIV.y + Math.sin(rad) * ARM };
  const PAN_DROP = 250;
  const panL = { x: endL.x, y: endL.y + PAN_DROP };
  const panR = { x: endR.x, y: endR.y + PAN_DROP };
  const drop = (t0: number, h = 360) => {
    const k = clamp((t - t0) / F(16));
    return (1 - k * k) * h;
  };
  const PIso = iso(0, 0);
  const blockY = drop(tBlock - F(16));
  const car1Y = drop(tCar1 - F(16));
  const car2Y = drop(tCar2 - F(16));

  const cam = addCam({ x: camX, y: 0, zoom }, drift(lt, 4));
  return (
    <Stage cam={cam} bg={C.sand}>
      <Layer depth={1}>
        {/* floor with iso grid + pattern field implying millions */}
        <defs>
          <pattern id="blockField" width={S * 1.732 * 0.5 + 8} height={(S + 8) * 0.5 * 2} patternUnits="userSpaceOnUse" patternTransform="translate(700 380)">
            <polygon points={`0,${S * 0.25} ${S * 0.433},0 ${S * 0.866},${S * 0.25} ${S * 0.433},${S * 0.5}`} fill={C.casing} stroke={C.ink} strokeWidth={2} />
            <polygon points={`0,${S * 0.25} ${S * 0.433},${S * 0.5} ${S * 0.433},${S * 0.75} 0,${S * 0.5}`} fill={C.limestone} stroke={C.ink} strokeWidth={2} />
            <polygon points={`${S * 0.866},${S * 0.25} ${S * 0.433},${S * 0.5} ${S * 0.433},${S * 0.75} ${S * 0.866},${S * 0.5}`} fill={C.limestoneShade} stroke={C.ink} strokeWidth={2} />
          </pattern>
          <clipPath id="fieldClip">
            <rect x={-2600} y={-1600} width={4300} height={4600} />
          </clipPath>
        </defs>
        <rect x={-3000} y={-2000} width={4900} height={6000} fill={C.sand} />
        <g opacity={zoomOut * (1 - pan)} clipPath="url(#fieldClip)">
          <rect x={-2600} y={-1600} width={5200} height={4600} fill="url(#blockField)" />
        </g>
        <polygon points={ptsStr([P(-12, -12, 0), P(COLS * (S + 8) + 4, -12, 0), P(COLS * (S + 8) + 4, ROWS * (S + 8) + 4, 0), P(-12, ROWS * (S + 8) + 4, 0)])} fill={C.sandShade} opacity={1 - zoomOut} />
        {tiles}
        <circle cx={gridEnd[0]} cy={gridEnd[1]} r={0} />

        {/* the balance scale */}
        <rect x={SCALE_X - 2000} y={880} width={4000} height={600} fill={C.sandShade} />
        <Shadow x={PIV.x} y={884} rx={160} ry={18} o={0.25} />
        <path d={`M${PIV.x - 120} 884 L${PIV.x + 120} 884 L${PIV.x + 60} 850 L${PIV.x - 60} 850 Z`} fill={C.woodShade} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
        <rect x={PIV.x - 16} y={PIV.y} width={32} height={850 - PIV.y} fill={C.wood} stroke={C.ink} strokeWidth={INK_W} />
        <line x1={endL.x} y1={endL.y} x2={endR.x} y2={endR.y} stroke={C.ink} strokeWidth={26} strokeLinecap="round" />
        <line x1={endL.x} y1={endL.y} x2={endR.x} y2={endR.y} stroke={C.wood} strokeWidth={18} strokeLinecap="round" />
        <circle cx={PIV.x} cy={PIV.y} r={20} fill={C.casing} stroke={C.ink} strokeWidth={INK_W} />
        {[
          [endL, panL],
          [endR, panR],
        ].map(([e, p], i) => (
          <g key={i}>
            <line x1={e.x} y1={e.y} x2={p.x - 150} y2={p.y} stroke={C.ink} strokeWidth={3} />
            <line x1={e.x} y1={e.y} x2={p.x + 150} y2={p.y} stroke={C.ink} strokeWidth={3} />
            <path d={`M${p.x - 175} ${p.y} L${p.x + 175} ${p.y} L${p.x + 150} ${p.y + 22} L${p.x - 150} ${p.y + 22} Z`} fill={C.limestoneShade} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
          </g>
        ))}
        {t >= tBlock - F(16) && (
          <g transform={`translate(${panL.x} ${panL.y - blockY}) scale(${squash(t, tBlock)[0]} ${squash(t, tBlock)[1]})`}>
            <IsoBox P={PIso} x={-62} y={-62} z={0} w={124} d={124} h={92} />
          </g>
        )}
        {t >= tCar1 - F(16) && (
          <g transform={`translate(${panR.x - 82} ${panR.y - car1Y}) scale(${squash(t, tCar1)[0]} ${squash(t, tCar1)[1]})`}>
            <Car x={0} y={0} color={C.nile} />
          </g>
        )}
        {t >= tCar2 - F(16) && (
          <g transform={`translate(${panR.x + 86} ${panR.y - car2Y}) scale(${squash(t, tCar2)[0]} ${squash(t, tCar2)[1]})`}>
            <Car x={0} y={0} color={C.duskMid} dir={-1} />
          </g>
        )}
      </Layer>
      <HudCounter t={t} item={item} render={(p) => `${(2.3 * p).toFixed(1).replace('.', ',')} МЛН БЛОКОВ`} />
      {dur < 0 && null}
    </Stage>
  );
};
