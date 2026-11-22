import React from 'react';
import { HudCounter } from '../components/Hud';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { DAY, Dunes, Ground, Pyramid, pyrGeom, Shadow, Sky } from '../components/World';
import { C, INK_W } from '../lib/brand';
import { clamp, ease, lerp, prog, springAt } from '../lib/motion';
import { hud } from '../lib/hud';
import { beat, cue } from '../lib/timeline';

const GY = 860;
const P = { cx: 640, half: 460 };
const TAPE_X = 1180;
const TOWER = { x: 1500, w: 190 };

/** A measuring tape unrolls up the pyramid while «146 М» counts; a 50-storey tower slides in beside it. */
export const Height: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('height');
  const lt = t - b.t0;
  const item = hud('height');
  const g = pyrGeom(P.cx, GY, P.half);
  const apexY = g.A[1];
  const tp = ease.inOutQuart(clamp((t - item.tickFrom!) / item.tickDur!));
  const tapeTop = lerp(GY - 34, apexY, tp);
  const dash = clamp((t - (item.tickFrom! + item.tickDur! - 0.15)) / 0.35);
  const tTower = Math.max(item.tickFrom! + item.tickDur! + 0.1, cue('height', 'пятидесят', 0.6) - 0.15);
  const sp = springAt(t, tTower);
  const towerX = lerp(2200, TOWER.x, sp);
  const towerH = GY - apexY;
  const floors = 50;

  const cam = addCam({ x: 0, y: 0, zoom: 1.05 - 0.05 * prog(t, b.t0, 2.6, ease.inOutSine), ox: 960, oy: 620 }, drift(lt, 3));
  return (
    <Stage cam={cam} bg={C.haze}>
      <Layer depth={0.2}>
        <Sky bands={DAY} />
        <Dunes y={835} amp={12} color={C.limestoneShade} seed="height-far" />
      </Layer>
      <Layer depth={0.5}>
        <Ground y={GY} color={C.sand} shade={C.sandShade} />
        <Shadow x={P.cx + 60} y={GY + 6} rx={520} ry={18} o={0.16} />
        <Pyramid cx={P.cx} gy={GY} half={P.half} courses={30} />
        {/* tape */}
        <rect x={TAPE_X - 13} y={tapeTop} width={26} height={GY - 34 - tapeTop} fill={C.casing} stroke={C.ink} strokeWidth={3} />
        {Array.from({ length: 60 }, (_, i) => {
          const y = GY - 34 - i * ((GY - 34 - apexY) / 58);
          if (y < tapeTop + 2) return null;
          return <line key={i} x1={TAPE_X - 13} x2={TAPE_X - 13 + (i % 5 === 0 ? 16 : 8)} y1={y} y2={y} stroke={C.ink} strokeWidth={2} />;
        })}
        <rect x={TAPE_X - 34} y={GY - 40} width={68} height={42} rx={10} fill={C.ink} />
        <circle cx={TAPE_X} cy={GY - 19} r={11} fill={C.casing} />
        {dash > 0 && (
          <line x1={g.A[0]} y1={apexY} x2={lerp(g.A[0], TAPE_X - 13, dash)} y2={apexY} stroke={C.ink} strokeWidth={3} strokeDasharray="12 10" />
        )}
        {/* 50-storey tower */}
        <g>
          <Shadow x={towerX + TOWER.w / 2 + 20} y={GY + 4} rx={150} ry={12} o={0.18} />
          <polygon points={`${towerX + TOWER.w},${GY} ${towerX + TOWER.w + 40},${GY - 22} ${towerX + TOWER.w + 40},${apexY - 22} ${towerX + TOWER.w},${apexY}`} fill="#2C2F62" stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
          <polygon points={`${towerX},${apexY} ${towerX + 40},${apexY - 22} ${towerX + TOWER.w + 40},${apexY - 22} ${towerX + TOWER.w},${apexY}`} fill="#5A5E98" stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
          <rect x={towerX} y={apexY} width={TOWER.w} height={towerH} fill={C.duskTop} stroke={C.ink} strokeWidth={INK_W} />
          {Array.from({ length: floors - 1 }, (_, i) => (
            <line key={i} x1={towerX + 4} x2={towerX + TOWER.w - 4} y1={apexY + ((i + 1) * towerH) / floors} y2={apexY + ((i + 1) * towerH) / floors} stroke={C.casing} strokeWidth={1.6} opacity={0.32} />
          ))}
          {[1, 2, 3].map((k) => (
            <line key={k} x1={towerX + (k * TOWER.w) / 4} x2={towerX + (k * TOWER.w) / 4} y1={apexY + 4} y2={GY - 4} stroke={C.ink} strokeWidth={2} opacity={0.35} />
          ))}
        </g>
      </Layer>
      <HudCounter t={t} item={item} render={(p) => `${String(Math.round(146 * p)).padStart(3, '\u2007')} М`} />
    </Stage>
  );
};
