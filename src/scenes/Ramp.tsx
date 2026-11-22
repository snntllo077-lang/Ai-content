import React from 'react';
import { Egyptian, pullPose } from '../components/Egyptian';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { C, INK_W } from '../lib/brand';
import { clamp, ease, F, lerp, prog, springAt } from '../lib/motion';
import { beat, cue } from '../lib/timeline';
import { iso, ptsStr } from './common';

const WR = 150; // ramp width
const L = 820; // ramp length (along -y)
const SLOPE = 0.42;
const STEP = 41; // stair step depth
const P = iso(820, 640);
const DEBATE_X = 2400;
// Debate view: low camera so the pyramid reads as a pyramid, not a diamond.
const Q = (x: number, y: number, z: number): [number, number] => [960 + DEBATE_X + (x - y) * 0.8, 760 + (x + y) * 0.26 - z];

const pulse = (t: number, t0: number) => (t < t0 ? 1 : 1 + 0.08 * Math.max(0, Math.sin(((t - t0) * 2 * Math.PI) / 0.5)));

const Post: React.FC<{ at: [number, number]; s?: number }> = ({ at, s = 1 }) => (
  <g transform={`translate(${at[0]} ${at[1]}) scale(1 ${Math.max(0, s)}) translate(${-at[0]} ${-at[1]})`}>
    <line x1={at[0]} y1={at[1]} x2={at[0]} y2={at[1] - 62} stroke={C.ink} strokeWidth={17} strokeLinecap="round" />
    <line x1={at[0]} y1={at[1]} x2={at[0]} y2={at[1] - 62} stroke={C.wood} strokeWidth={10} strokeLinecap="round" />
  </g>
);

const Stairs: React.FC<{ x0: number; w: number; t: number; t0: number }> = ({ x0, w, t, t0 }) => {
  const n = Math.floor(L / STEP);
  // each step rises out of the quarry floor, bottom to top, 1 frame apart (ease-out-back)
  const grow = (k: number) => ease.outBack(Math.min(1, Math.max(0, (t - (t0 + k * F(1.2))) / F(14))));
  const zk = (k: number) => (k === 0 ? 0 : k * STEP * SLOPE * grow(k - 1));
  if (t < t0) return null;
  const steps: React.ReactNode[] = [];
  for (let k = n - 1; k >= 0; k--) {
    const y0 = -k * STEP;
    const y1 = -(k + 1) * STEP;
    const riser = [P(x0, y0, zk(k)), P(x0 + w, y0, zk(k)), P(x0 + w, y0, zk(k + 1)), P(x0, y0, zk(k + 1))];
    const tread = [P(x0, y1, zk(k + 1)), P(x0 + w, y1, zk(k + 1)), P(x0 + w, y0, zk(k + 1)), P(x0, y0, zk(k + 1))];
    steps.push(
      <g key={k} stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round">
        <polygon points={ptsStr(riser)} fill={C.limestone} />
        <polygon points={ptsStr(tread)} fill={C.casing} />
      </g>,
    );
  }
  // one stepped side wall (the +x face) instead of a slat per step
  const side: [number, number][] = [P(x0 + w, 0, 0)];
  for (let k = 0; k < n; k++) {
    side.push(P(x0 + w, -k * STEP, zk(k + 1)), P(x0 + w, -(k + 1) * STEP, zk(k + 1)));
  }
  side.push(P(x0 + w, -n * STEP, 0));
  return (
    <g>
      {steps}
      <polygon points={ptsStr(side)} fill={C.limestoneShade} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
    </g>
  );
};

/** Iso cutaway of the Hatnub ramp: ropes draw over the posts, arrows pulse; then three ramp theories on the pyramid. */
export const Ramp: React.FC<{ t: number }> = ({ t }) => {
  const br = beat('ramp');
  const bd = beat('debate');
  const lt = t - br.t0;
  const tStairs = cue('ramp', 'лестниц', 0.45) - 0.15;
  const tPosts = Math.max(tStairs + 0.6, cue('ramp', 'столб', 0.56) - 0.1);
  const tRopes = Math.max(tPosts + 0.5, cue('ramp', 'канат', 0.62) - 0.2);
  const ropes = prog(t, tRopes, 1.0, ease.outQuint);
  const postS = springAt(t, tPosts);
  const crew = springAt(t, tRopes + 0.3);
  const arrowsOn = cue('ramp', 'помогали', 0.8);
  // the ramp rises out of the quarry floor on «рампу»
  const tRamp = cue('ramp', 'рамп', 0.35) - 0.1;
  const rr = ease.outBack(clamp((t - tRamp) / F(26)));
  const SR = SLOPE * rr;
  const rampOn = t >= tRamp;
  // the block only climbs once the crews are pulling the ropes (cause -> effect)
  const sledF = lerp(0.2, 0.33, prog(t, tRopes + 0.9, Math.max(1.5, bd.t0 - tRopes), ease.inOutSine));
  const ys = -L * sledF;
  const zs = -ys * SR;
  const yPost = ys - 230;
  const zPost = -yPost * SLOPE;
  const phase = Math.max(0, t - (tRopes + 0.3)) * 3;

  // ramp surface + wedge side
  const surf = [P(0, 0, 0), P(WR, 0, 0), P(WR, -L, L * SR), P(0, -L, L * SR)];
  const block = (() => {
    const x = 26;
    const w = WR - 52;
    const d = 110;
    const h = 80;
    const y0 = ys;
    const y1 = ys - d;
    const zb = zs + 14;
    const z1 = -y1 * SR + 14;
    const top = [P(x, y1, z1 + h), P(x + w, y1, z1 + h), P(x + w, y0, zb + h), P(x, y0, zb + h)];
    const front = [P(x, y0, zb), P(x + w, y0, zb), P(x + w, y0, zb + h), P(x, y0, zb + h)];
    const side = [P(x + w, y1, z1), P(x + w, y0, zb), P(x + w, y0, zb + h), P(x + w, y1, z1 + h)];
    const sled = [P(x - 8, y0 + 6, zs), P(x + w + 8, y0 + 6, zs), P(x + w + 8, y1 - 6, -(y1 - 6) * SR), P(x - 8, y1 - 6, -(y1 - 6) * SR)];
    return (
      <g stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round">
        <polygon points={ptsStr(sled)} fill={C.wood} />
        <polygon points={ptsStr(side)} fill={C.limestoneShade} />
        <polygon points={ptsStr(front)} fill={C.limestone} />
        <polygon points={ptsStr(top)} fill={C.casing} />
      </g>
    );
  })();
  const sledFront = P(WR / 2, ys - 110, -(ys - 110) * SR + 50);
  const postL = P(-40, yPost, zPost);
  const postR = P(WR + 40, yPost, zPost);
  const yW = yPost + 300;
  const stepTop = (y: number) => (Math.floor(-y / STEP) + 1) * STEP * SLOPE; // feet on the stair tread
  const workerL = P(-45, yW, stepTop(yW));
  const workerR = P(WR + 45, yW, stepTop(yW));
  const y2 = yW + 2 * STEP;
  const worker2 = [P(-45, y2, stepTop(y2)), P(WR + 45, y2, stepTop(y2))];
  const ropePath = (post: [number, number], worker: [number, number]) => `M${sledFront[0]} ${sledFront[1]} L${post[0]} ${post[1] - 50} L${worker[0] + 10} ${worker[1] - 70}`;

  const arrowUp = (() => {
    const yA = ys - 300;
    const pts = [P(WR / 2 - 22, yA, -yA * SR + 4), P(WR / 2 + 22, yA, -yA * SR + 4), P(WR / 2 + 22, yA - 90, -(yA - 90) * SR + 4), P(WR / 2 + 46, yA - 90, -(yA - 90) * SR + 4), P(WR / 2, yA - 150, -(yA - 150) * SR + 4), P(WR / 2 - 46, yA - 90, -(yA - 90) * SR + 4), P(WR / 2 - 22, yA - 90, -(yA - 90) * SR + 4)];
    const c = P(WR / 2, yA - 75, -(yA - 75) * SR);
    return { pts, c };
  })();

  // debate: pyramid with three theories
  const S = 520;
  const AP = 430;
  const tStraight = cue('debate', 'прямо', 0.35);
  const tSpiral = cue('debate', 'спирал', 0.5);
  const tInside = cue('debate', 'внутри', 0.65);
  const show = (t0: number) => prog(t, t0 - 0.1, 0.8, ease.outQuint);
  const active = t >= tInside ? 2 : t >= tSpiral ? 1 : t >= tStraight ? 0 : -1;
  const dim = (i: number) => (active === i ? 1 : 0.4);
  const half = (z: number) => (S / 2) * (1 - z / AP);
  // spiral on the faces; only the parts on the two visible faces (+x, +y) are drawn
  const spiral = (inset: number, turns: number, onlyVisible: boolean): [number, number][][] => {
    const runs: [number, number][][] = [];
    let cur: [number, number][] = [];
    const N = 220;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const z = u * AP * 0.84;
      const h = half(z) * inset;
      const th = u * turns * Math.PI * 2 - Math.PI * 0.75;
      const cx = Math.cos(th);
      const sy = Math.sin(th);
      const m = Math.max(Math.abs(cx), Math.abs(sy));
      const px = (cx / m) * h;
      const py = (sy / m) * h;
      const visible = px >= h - 0.5 || py >= h - 0.5;
      if (onlyVisible && !visible) {
        if (cur.length > 1) runs.push(cur);
        cur = [];
        continue;
      }
      cur.push(Q(px, py, z));
    }
    if (cur.length > 1) runs.push(cur);
    return runs;
  };
  const faceX = [Q(S / 2, -S / 2, 0), Q(S / 2, S / 2, 0), Q(0, 0, AP)];
  const faceY = [Q(S / 2, S / 2, 0), Q(-S / 2, S / 2, 0), Q(0, 0, AP)];
  const cutaway = show(tInside);
  const straight = [Q(-40, S / 2 + 420, 0), Q(40, S / 2 + 420, 0), Q(40, S / 2 - 40, 190), Q(-40, S / 2 - 40, 190)];
  const sp = show(tSpiral);
  const spRuns = spiral(1.02, 1.75, true);
  const inRuns = spiral(0.6, 1.75, false);
  const inPts = inRuns[0];

  const pan = prog(t, bd.t0 - 0.1, 1.0, ease.inOutQuart);
  // open high and wide on the empty quarry, crane down as the ramp appears
  const crane = prog(t, br.t0, Math.max(1, tRamp - br.t0 + 0.6), ease.inOutSine);
  const cam = addCam({ x: pan * DEBATE_X, y: lerp(-110, 0, crane), zoom: lerp(0.84, 1, crane) }, drift(lt, 12));
  return (
    <Stage cam={cam} bg={C.sand}>
      <Layer depth={0.2}>
        <rect x={-1000} y={-600} width={6000} height={2200} fill="#E7C489" />
      </Layer>
      <Layer depth={1}>
        {/* quarry walls (cutaway) */}
        <polygon points={ptsStr([P(-420, 200, 0), P(-420, -L - 300, 0), P(-420, -L - 300, 520), P(-420, 200, 520)])} fill={C.sandShade} stroke={C.ink} strokeWidth={INK_W} />
        <polygon points={ptsStr([P(-420, -L - 300, 0), P(WR + 420, -L - 300, 0), P(WR + 420, -L - 300, 520), P(-420, -L - 300, 520)])} fill="#D9A867" stroke={C.ink} strokeWidth={INK_W} />
        {Array.from({ length: 6 }, (_, i) => (
          <polyline key={i} points={ptsStr([P(-420, 200, 80 + i * 75), P(-420, -L - 300, 80 + i * 75), P(WR + 420, -L - 300, 80 + i * 75)])} fill="none" stroke={C.ink} strokeWidth={2} opacity={0.25} />
        ))}
        <polygon points={ptsStr([P(-420, 200, 0), P(WR + 420, 200, 0), P(WR + 420, -L - 300, 0), P(-420, -L - 300, 0)])} fill={C.sand} stroke={C.ink} strokeWidth={INK_W} />
        {/* left stairs, ramp, block, right stairs (back to front) */}
        <Stairs x0={-80} w={70} t={t} t0={tStairs} />
        {rampOn && <polygon points={ptsStr([P(WR, 0, 0), P(WR, -L, 0), P(WR, -L, L * SR)])} fill={C.limestoneShade} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />}
        {rampOn && <polygon points={ptsStr(surf)} fill="#EADBB6" stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />}
        {rampOn &&
          Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={P(0, -i * 70, i * 70 * SR)[0]} y1={P(0, -i * 70, i * 70 * SR)[1]} x2={P(WR, -i * 70, i * 70 * SR)[0]} y2={P(WR, -i * 70, i * 70 * SR)[1]} stroke={C.ink} strokeWidth={2} opacity={0.2} />
          ))}
        <Post at={postL} s={postS} />
        {rampOn && block}
        <g transform={`translate(${arrowUp.c[0]} ${arrowUp.c[1]}) scale(${pulse(t, arrowsOn)}) translate(${-arrowUp.c[0]} ${-arrowUp.c[1]})`} opacity={prog(t, arrowsOn - 0.3, 0.3, ease.outQuint)}>
          <polygon points={ptsStr(arrowUp.pts)} fill={C.casing} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
        </g>
        <Stairs x0={WR + 10} w={70} t={t} t0={tStairs + 0.12} />
        <Post at={postR} s={postS} />
        {[
          [postL, workerL],
          [postR, workerR],
        ].map(([post, worker], i) => (
          <path key={i} d={ropePath(post, worker)} fill="none" stroke={C.woodShade} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ropes} />
        ))}
        {[workerL, workerR].map((w, i) => (
          <g key={i}>
            {crew > 0.001 && (
              <>
                <g transform={`translate(${w[0]} ${w[1]}) scale(${crew}) translate(${-w[0]} ${-w[1]})`}>
                  <Egyptian x={w[0]} y={w[1]} s={0.42} dir={-1} kind="worker" sash={[C.nile, C.duskMid][i]} pose={pullPose(phase + i)} />
                </g>
                <g transform={`translate(${worker2[i][0]} ${worker2[i][1]}) scale(${crew}) translate(${-worker2[i][0]} ${-worker2[i][1]})`}>
                  <Egyptian x={worker2[i][0]} y={worker2[i][1]} s={0.42} dir={-1} kind="worker" sash={[C.duskMid, C.nile][i]} pose={pullPose(phase + i + 1.4)} />
                </g>
              </>
            )}
            <g transform={`translate(${w[0] - 40} ${w[1] - 150}) scale(${pulse(t, arrowsOn + 0.25)})`} opacity={prog(t, arrowsOn - 0.05, 0.3, ease.outQuint)}>
              <path d="M18 -16 L-14 12 M-14 -6 L-14 12 L4 12" fill="none" stroke={C.ink} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
              <path d="M18 -16 L-14 12 M-14 -6 L-14 12 L4 12" fill="none" stroke={C.casing} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        ))}

        {/* ---- debate: the pyramid ---- */}
        <polygon points={ptsStr([Q(-S, -S, 0), Q(S * 1.6, -S, 0), Q(S * 1.6, S * 2.2, 0), Q(-S, S * 2.2, 0)])} fill={C.sand} />
        <ellipse cx={Q(0, 0, 0)[0]} cy={Q(0, 0, 0)[1] + 30} rx={520} ry={90} fill={C.ink} opacity={0.12} />
        <g opacity={1 - 0.45 * cutaway}>
          <polygon points={ptsStr(faceX)} fill={C.limestoneShade} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
          <polygon points={ptsStr(faceY)} fill={C.limestone} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
          {Array.from({ length: 9 }, (_, i) => {
            const z = ((i + 1) * AP) / 10;
            const h = half(z);
            return <polyline key={i} points={ptsStr([Q(h, -h, z), Q(h, h, z), Q(-h, h, z)])} fill="none" stroke={C.ink} strokeWidth={2} opacity={0.25} />;
          })}
        </g>
        {/* 1: straight ramp */}
        <g opacity={show(tStraight) * dim(0)}>
          <polygon points={ptsStr(straight)} fill="#D9A867" stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
          <g transform={`translate(${Q(0, S / 2 + 200, 150)[0]} ${Q(0, S / 2 + 200, 150)[1]}) scale(${active === 0 ? pulse(t, tStraight) : 1})`}>
            <path d="M-30 30 L26 -26 M0 -26 L26 -26 L26 0" fill="none" stroke={C.ink} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M-30 30 L26 -26 M0 -26 L26 -26 L26 0" fill="none" stroke={C.casing} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
        {/* 2: spiral ramp on the faces */}
        <g opacity={dim(1) * (sp > 0 ? 1 : 0)}>
          {spRuns.map((run, k) => {
            const p = clamp(sp * spRuns.length - k);
            return (
              <g key={k}>
                <polyline points={ptsStr(run)} fill="none" stroke={C.ink} strokeWidth={20} strokeLinecap="butt" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
                <polyline points={ptsStr(run)} fill="none" stroke="#D9A867" strokeWidth={12} strokeLinecap="butt" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
              </g>
            );
          })}
        </g>
        {/* 3: internal ramp, seen through the cutaway */}
        <g opacity={dim(2) * (cutaway > 0 ? 1 : 0)}>
          <polyline points={ptsStr(inPts)} fill="none" stroke={C.ink} strokeWidth={7} strokeDasharray="16 12" strokeLinecap="round" opacity={cutaway} />
          {active === 2 && (
            <circle cx={inPts[inPts.length - 1][0]} cy={inPts[inPts.length - 1][1]} r={14 * pulse(t, tInside)} fill={C.casing} stroke={C.ink} strokeWidth={INK_W} />
          )}
        </g>
      </Layer>
    </Stage>
  );
};
