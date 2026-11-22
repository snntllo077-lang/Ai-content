import React from 'react';
import { HudLabel, Plate } from '../components/Hud';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { Dunes, Ground, Pyramid, Sun } from '../components/World';
import { C } from '../lib/brand';
import { clamp, ease, prog } from '../lib/motion';
import { hud, twentyCycles } from '../lib/hud';
import { beat } from '../lib/timeline';
import { mix, Stars } from './common';

const GY = 820;

/**
 * Day–night cycles, 20 times (≤ 2.5 per second, under the 3 flashes/s limit),
 * while the courses climb. «≈ 20 ЛЕТ».
 */
export const Twenty: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('twenty');
  const lt = t - b.t0;
  const c = twentyCycles();
  const phi = clamp((t - c.start) / c.period, 0, c.n);
  const done = Math.floor(phi);
  // daylight: 1 at noon (integer phase), 0 at midnight
  const L = phi <= 0 || phi >= c.n ? 1 : 0.5 + 0.5 * Math.cos(2 * Math.PI * phi);
  // night -> dusk -> day, so the in-between frames are warm, never grey
  const tri = (n: string, d: string, dy: string) => (L < 0.5 ? mix(n, d, L * 2) : mix(d, dy, (L - 0.5) * 2));
  const sky = tri(C.night, C.duskMid, C.haze);
  const ground = tri('#2A2C52', C.sandShade, C.sand);
  const lit = tri(C.nightLift, C.duskLow, C.limestone);
  const shade = tri('#18244A', C.duskMid, C.limestoneShade);
  const built = 0.06 + 0.94 * clamp((done + ease.inOutSine(phi - done)) / c.n);
  const a = 2 * Math.PI * phi;
  const sun = { x: 960 + 820 * Math.sin(a), y: 820 - 560 * Math.cos(a) };
  const moon = { x: 960 - 820 * Math.sin(a), y: 820 + 560 * Math.cos(a) };

  const notch = hud('twenty-notches');
  const cam = addCam({ x: 0, y: 0, zoom: 1 + 0.04 * prog(t, b.t0, b.t1 - b.t0, ease.inOutSine), ox: 960, oy: 640 }, drift(lt, 5));
  return (
    <Stage cam={cam} bg={sky}>
      <Layer depth={0.2}>
        <rect x={-1000} y={-1000} width={4000} height={3000} fill={sky} />
        <g opacity={1 - L}>
          <Stars seed="twenty" n={50} yMax={600} />
        </g>
        {sun.y < GY + 40 && <Sun x={sun.x} y={sun.y} r={56} glow={L} />}
        {moon.y < GY + 40 && <circle cx={moon.x} cy={moon.y} r={36} fill={C.casing} />}
        <Dunes y={800} amp={12} color={tri('#1B2650', C.duskTop, C.sandShade)} seed="twenty-far" />
      </Layer>
      <Layer depth={0.5}>
        <Ground y={GY} color={ground} />
        <Pyramid cx={960} gy={GY} half={470} built={built} lit={lit} shade={shade} courses={40} />
      </Layer>
      <Plate t={t} tIn={notch.tIn} tOut={notch.tOut} x={notch.x} y={notch.y} anchor="center" pad={[14, 22]}>
        <div style={{ display: 'flex', gap: 8 }}>
          {Array.from({ length: 20 }, (_, i) => {
            const filled = i < Math.round((done / c.n) * 20) || (phi >= c.n && i < 20);
            return <div key={i} style={{ width: 18, height: 30, borderRadius: 4, background: filled ? C.accent : 'transparent', border: `3px solid ${filled ? C.accent : C.casing}`, opacity: filled ? 1 : 0.45 }} />;
          })}
        </div>
      </Plate>
      <HudLabel t={t} item={hud('twenty')} />
    </Stage>
  );
};
