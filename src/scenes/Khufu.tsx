import React from 'react';
import { Egyptian, pointPose } from '../components/Egyptian';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { Block, DUSK, Dunes, Ground, Pyramid, pyrGeom, Sky, Sun } from '../components/World';
import { C } from '../lib/brand';
import { clamp, ease, F, lerp, prog, springAt, squash } from '../lib/motion';
import { beat, cue } from '../lib/timeline';

const P = { cx: 1190, gy: 800, half: 430, courses: 26 };
const BASE_BUILT = 0.5;
const PER_WAVE = 9;

/** Sun rises behind a half-built pyramid; the king points, blocks fly onto the course in a stagger wave. */
export const Khufu: React.FC<{ t: number }> = ({ t }) => {
  const b = beat('khufu');
  const lt = t - b.t0;
  const tPoint = Math.max(b.t0 + 0.9, cue('khufu', 'задумал', 0.15) - 0.2);
  const pointP = springAt(t, tPoint);

  // match cut: the flame's colour fills the frame, shrinks into the sun
  const m = ease.outExpo(clamp(lt / 0.75));
  const sunR = lerp(1400, 78, m);
  const sunX = lerp(1130, 1240, m);
  const sunY = lerp(405, 560, m) - 150 * prog(t, b.t0 + 0.8, b.t1 - b.t0 - 0.8, ease.inOutSine);

  // block waves
  const waveGap = 1.45;
  const w0 = tPoint + 0.45;
  const waves = Math.max(1, Math.floor((b.t1 - 0.9 - w0) / waveGap) + 1);
  const g = pyrGeom(P.cx, P.gy, P.half);
  const courseH = g.h / P.courses;
  let built = BASE_BUILT;
  const flying: React.ReactNode[] = [];
  for (let w = 0; w < waves; w++) {
    const tw = w0 + w * waveGap;
    const doneAt = tw + F(4) * (PER_WAVE - 1) + F(36) + 0.12;
    if (t >= doneAt) {
      built += 1 / P.courses;
      continue;
    }
    if (t < tw) continue;
    const f = built;
    const Lt = [g.L[0] + (g.A[0] - g.L[0]) * f, g.L[1] + (g.A[1] - g.L[1]) * f];
    const Rt = [g.R[0] + (g.A[0] - g.R[0]) * f, g.R[1] + (g.A[1] - g.R[1]) * f];
    for (let i = 0; i < PER_WAVE; i++) {
      const tl = tw + i * F(4);
      const k = clamp((t - tl) / F(36));
      if (t < tl) continue;
      const sx = lerp(Lt[0], Rt[0], (i + 0.5) / PER_WAVE);
      const sy = lerp(Lt[1], Rt[1], (i + 0.5) / PER_WAVE);
      const x0 = 1560 + (i % 3) * 30; // launched from the quarry stockpile at the foot
      const y0 = P.gy + 10;
      const e = ease.outQuint(k);
      const x = lerp(x0, sx, e);
      const y = lerp(y0, sy, e) - Math.sin(Math.PI * Math.min(1, k * 1.05)) * 160;
      const [qx, qy] = squash(t, tl + F(36));
      const bw = 46;
      flying.push(
        <g key={`${w}-${i}`} transform={`translate(${x} ${y}) scale(${qx} ${qy})`}>
          <Block x={-bw / 2} y={0} w={bw} h={courseH} d={0.25} ink={3} />
        </g>,
      );
    }
  }

  const cam = addCam({ x: 0, y: 0, zoom: 1 + 0.035 * prog(t, b.t0, b.t1 - b.t0, ease.inOutSine), ox: 1000, oy: 600 }, drift(lt, 2));
  return (
    <Stage cam={cam} bg={C.duskTop}>
      <Layer depth={0.2}>
        <Sky bands={DUSK} />
        <Sun x={sunX} y={sunY} r={sunR} />
        <Dunes y={790} amp={14} color={C.sandShade} seed="khufu-far" />
      </Layer>
      <Layer depth={0.5}>
        <Ground y={P.gy} color={C.sand} shade={C.sandShade} />
        <Pyramid cx={P.cx} gy={P.gy} half={P.half} built={built} courses={P.courses} />
        {flying}
        {/* quarry stockpile at the foot of the pyramid */}
        <Block x={1520} y={P.gy + 40} w={70} h={40} />
        <Block x={1590} y={P.gy + 50} w={70} h={40} />
        <Block x={1550} y={P.gy + 10} w={70} h={40} />
      </Layer>
      <Layer depth={1}>
        <Egyptian x={360} y={905} s={1.45} kind="king" pose={pointPose(pointP)} />
      </Layer>
    </Stage>
  );
};
