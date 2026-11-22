import React from 'react';
import { Egyptian, Pose, walkPose } from '../components/Egyptian';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { DAY, Dunes, Pyramid, Shadow, Sky } from '../components/World';
import { C, INK_W, SASH } from '../lib/brand';
import { clamp, ease, F, rnd, springAt } from '../lib/motion';
import { beat, cue } from '../lib/timeline';
import { monotone } from './common';

const MID_GY = 760;
const FG_GY = 905;
const MUD = '#C9924F';
const MUD_LIGHT = '#D9A867';
const MUD_DARK = '#8C6A44';

// mid-layer x of each place (centred on screen when 0.5 * camX = x - 960)
const AT = { bakery: 960, silos: 120, barracks: -760, tombs: -1760 };
const camFor = (midX: number) => 2 * (midX - 960);

const Bakery: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${MID_GY})`}>
    <Shadow x={0} y={4} rx={320} ry={16} o={0.18} />
    <rect x={-290} y={-170} width={580} height={170} fill={MUD} stroke={C.ink} strokeWidth={INK_W} />
    <rect x={-290} y={-170} width={580} height={20} fill={MUD_LIGHT} stroke={C.ink} strokeWidth={INK_W} />
    <rect x={-250} y={-130} width={500} height={130} fill={MUD_DARK} stroke={C.ink} strokeWidth={INK_W} />
    {[-160, 0, 160].map((ox) => (
      <g key={ox}>
        <path d={`M${ox - 62} 0 Q${ox - 62} -92 ${ox} -96 Q${ox + 62} -92 ${ox + 62} 0 Z`} fill={MUD_LIGHT} stroke={C.ink} strokeWidth={INK_W} />
        <path d={`M${ox - 24} 0 Q${ox - 24} -38 ${ox} -40 Q${ox + 24} -38 ${ox + 24} 0 Z`} fill={C.ink} />
        <path d={`M${ox - 16} 0 Q${ox - 14} -22 ${ox} -24 Q${ox + 14} -22 ${ox + 16} 0 Z`} fill={C.accent} />
      </g>
    ))}
    {/* conical bread moulds stacked on the wall */}
    {[-230, -200, -170, 170, 200, 230].map((ox, i) => (
      <path key={i} d={`M${ox - 12} -170 L${ox} -205 L${ox + 12} -170 Z`} fill={MUD_LIGHT} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
    ))}
  </g>
);

const Silos: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${MID_GY})`}>
    <Shadow x={0} y={4} rx={260} ry={14} o={0.18} />
    {[-150, 0, 150].map((ox, i) => {
      const h = [180, 210, 170][i];
      return (
        <g key={ox}>
          <path d={`M${ox - 60} 0 L${ox - 60} ${-h} Q${ox - 60} ${-h - 70} ${ox} ${-h - 74} Q${ox + 60} ${-h - 70} ${ox + 60} ${-h} L${ox + 60} 0 Z`} fill={MUD_LIGHT} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
          <path d={`M${ox + 18} 0 L${ox + 18} ${-h} Q${ox + 30} ${-h - 60} ${ox + 6} ${-h - 72} Q${ox + 60} ${-h - 70} ${ox + 60} ${-h} L${ox + 60} 0 Z`} fill={MUD} />
          <rect x={ox - 14} y={-h - 30} width={28} height={30} rx={6} fill={C.ink} />
        </g>
      );
    })}
  </g>
);

const Barracks: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${MID_GY})`}>
    <Shadow x={0} y={4} rx={400} ry={16} o={0.18} />
    <rect x={-380} y={-150} width={760} height={150} fill={MUD_DARK} stroke={C.ink} strokeWidth={INK_W} />
    {Array.from({ length: 8 }, (_, i) => (
      <rect key={i} x={-370 + i * 104} y={-150} width={26} height={150} fill={MUD_LIGHT} stroke={C.ink} strokeWidth={INK_W} />
    ))}
    <rect x={-400} y={-182} width={800} height={34} fill={MUD} stroke={C.ink} strokeWidth={INK_W} />
    <rect x={-380} y={-30} width={760} height={30} fill={MUD} stroke={C.ink} strokeWidth={3} />
  </g>
);

const Tombs: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${MID_GY})`}>
    <path d="M700 0 Q300 -20 -100 -130 Q-500 -230 -900 -250 L-900 60 L700 60 Z" fill={C.sandShade} stroke={C.ink} strokeWidth={INK_W} />
    {[
      [380, -40, 120, 70],
      [120, -105, 140, 80],
      [-180, -170, 120, 74],
      [-480, -215, 150, 84],
    ].map(([ox, oy, w, h], i) => (
      <g key={i}>
        <Shadow x={ox} y={oy + 2} rx={w * 0.7} ry={10} o={0.2} />
        <path d={`M${ox - w / 2} ${oy} L${ox - w / 2 + 14} ${oy - h} L${ox + w / 2 - 14} ${oy - h} L${ox + w / 2} ${oy} Z`} fill={C.limestone} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
        <path d={`M${ox + w / 2 - 34} ${oy} L${ox + w / 2 - 22} ${oy - h} L${ox + w / 2 - 14} ${oy - h} L${ox + w / 2} ${oy} Z`} fill={C.limestoneShade} />
        <rect x={ox - 12} y={oy - 38} width={24} height={38} fill={C.ink} />
        {i % 2 === 1 && <path d={`M${ox - w / 2 + 20} ${oy - h} Q${ox} ${oy - h - 56} ${ox + w / 2 - 20} ${oy - h} Z`} fill={MUD_LIGHT} stroke={C.ink} strokeWidth={INK_W} />}
      </g>
    ))}
  </g>
);

const Jar: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <path d="M-20 0 Q-36 -40 -22 -74 L-12 -84 L12 -84 L22 -74 Q36 -40 20 0 Z" fill="#B9774A" stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
    <path d="M6 -84 L12 -84 L22 -74 Q36 -40 20 0 L6 0 Q20 -40 6 -84 Z" fill="#96593A" />
    <rect x={-14} y={-92} width={28} height={10} rx={3} fill={C.ink} />
  </g>
);
const Bread: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <path d="M-44 0 L44 0 L36 -22 L-36 -22 Z" fill={C.wood} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
    <path d="M-34 -22 Q-26 -50 -10 -22 Z M-12 -22 Q2 -56 16 -22 Z M12 -22 Q26 -46 36 -22 Z" fill={C.sand} stroke={C.ink} strokeWidth={INK_W} strokeLinejoin="round" />
  </g>
);

/** Camera path (truck left): bakery -> silos -> barracks -> tombs, monotone through cue-timed keys. */
export const villageCamX = (t: number) => {
  const bv = beat('village');
  const bt = beat('tombs');
  const bc = beat('crews');
  const keys: [number, number][] = [
    [bv.t0, camFor(AT.bakery + 240)],
    [Math.max(bv.t0 + 1.2, cue('village', 'пекарн', 0.3, 'end')), camFor(AT.bakery)],
    [Math.max(bv.t0 + 2.0, cue('village', 'зерн', 0.38, 'end')), camFor(AT.silos)],
    [Math.max(bv.t0 + 2.8, cue('village', 'барак', 0.46, 'end')), camFor(AT.barracks)],
    [bv.t1, camFor(AT.barracks - 260)],
    [Math.max(bt.t0 + 0.8, cue('tombs', 'гробниц', 0.35)), camFor(AT.tombs)],
    [bt.t1, camFor(AT.tombs - 120)],
    [bc.t1 + 0.3, camFor(AT.tombs - 200)],
  ];
  for (let i = 1; i < keys.length; i++) keys[i][0] = Math.max(keys[i][0], keys[i - 1][0] + 0.6);
  return monotone(keys)(t);
};
/** x of each foreground prop (jars / bread); they pop in as they enter the frame. */
export const VILLAGE_PROPS = Array.from({ length: 26 }, (_, i) => 1700 - i * 330 + rnd(`vp${i}`) * 80).filter((fx) => fx >= -3400);

/** Camera trucks left along bakeries, silos, barracks and the tombs; the crowd fills the frame in waves. */
export const Village: React.FC<{ t: number }> = ({ t }) => {
  const bv = beat('village');
  const bt = beat('tombs');
  const bc = beat('crews');
  const lt = t - bv.t0;

  const camX = villageCamX(t);

  // foreground props: jars and bread pop in as they enter the frame
  const props: React.ReactNode[] = [];
  for (let i = 0; i < 26; i++) {
    const fx = 1700 - i * 330 + rnd(`vp${i}`) * 80;
    if (fx < -3400) break; // keep the crowd's ground clear (no character/prop overlaps)
    const screenX = fx - camX;
    if (screenX < 0 || screenX > 2150) continue;
    // the camera trucks left, so props enter from the LEFT edge: pop as they come in
    const pop = ease.outBack(clamp((screenX - 40) / 260));
    const kind = i % 3;
    props.push(
      <g key={i} transform={`translate(${fx} ${FG_GY}) scale(${pop})`}>
        <Shadow x={0} y={2} rx={46} ry={8} o={0.22} />
        {kind === 0 && <Jar s={1.1} />}
        {kind === 1 && <Bread s={1.1} />}
        {kind === 2 && (
          <g>
            <g transform="translate(-26 0)">
              <Jar s={0.9} />
            </g>
            <g transform="translate(26 0)">
              <Jar s={1.05} />
            </g>
          </g>
        )}
      </g>,
    );
  }

  // two porters walking right in the mid layer
  const porters = [0, 1].map((i) => {
    const speed = 95;
    const x0 = AT.bakery - 300 - i * 140;
    const dist = Math.max(0, t - bv.t0) * speed;
    const x = x0 + dist;
    const pose: Pose = walkPose((dist / 62) * Math.PI + i * 1.3, 0.9);
    return <Egyptian key={i} x={x} y={MID_GY + 30} s={0.62} kind={i ? 'baker' : 'worker'} sash={SASH[i + 1]} pose={i ? { ...pose, aF: [22, 64] } : pose} />;
  });

  // crowd in waves (crews)
  const crowdCam = camFor(AT.tombs - 120);
  const rows = [
    { n: 13, s: 0.6, gy: 800, wave: 0 },
    { n: 10, s: 0.78, gy: 850, wave: 1 },
    { n: 7, s: 1.0, gy: FG_GY, wave: 2 },
  ];
  const tFriends = cue('crews', ['друзья'], 0.82);
  const crowd = rows.map((r, ri) => {
    const tw = bc.t0 + 0.25 + r.wave * 0.55;
    return Array.from({ length: r.n }, (_, i) => {
      const x = 960 + (i - (r.n - 1) / 2) * (1800 / r.n) + (rnd(`cx${ri}${i}`) - 0.5) * 40 + crowdCam;
      const tl = tw + i * F(2);
      const p = springAt(t, tl);
      if (p <= 0.001) return null;
      const gang = ri === 2;
      const cheer = gang ? springAt(t, tFriends + i * F(2)) : 0;
      const pose: Pose = { aF: [8 + 150 * cheer, 10], aB: [-6 + 140 * cheer, 10], lF: [5, 0], lB: [-5, 0], nod: -6 * cheer };
      return (
        <g key={`${ri}-${i}`} transform={`translate(${x} ${r.gy}) scale(${p}) translate(${-x} ${-r.gy})`}>
          <Egyptian x={x} y={r.gy} s={r.s} dir={i % 2 ? -1 : 1} kind={gang ? 'worker' : i % 4 === 0 ? 'mason' : 'worker'} sash={gang ? C.nile : SASH[(i + ri) % SASH.length]} pose={pose} />
        </g>
      );
    });
  });

  // tombs: offerings appear at each door on «с хлебом и пивом»; slow push toward the slope
  const tOffer = cue('tombs', ['хлеб'], 0.72);
  const TOMB_DOORS: [number, number][] = [[380, -40], [120, -105], [-180, -170], [-480, -215]];
  const offerings = TOMB_DOORS.map(([ox, oy], i) => {
    const p = springAt(t, tOffer + i * F(5));
    if (p <= 0.001) return null;
    const x = AT.tombs + ox + 36;
    const y = MID_GY + oy;
    return (
      <g key={i} transform={`translate(${x} ${y}) scale(${p * 0.8})`}>
        <Shadow x={0} y={2} rx={46} ry={8} o={0.22} />
        <g transform="translate(-22 0)"><Jar /></g>
        <g transform="translate(30 0) scale(0.8)"><Bread /></g>
      </g>
    );
  });
  const push = 0.05 * ease.inOutSine(clamp((t - bt.t0) / Math.max(0.5, bt.t1 - bt.t0)));
  const cam = addCam({ x: camX, y: 0, zoom: 1 + push + 0.03 * clamp((t - bc.t0) / 4), oy: 600 }, drift(lt, 7));
  return (
    <Stage cam={cam} bg={C.haze}>
      <Layer depth={0.2}>
        <Sky bands={DAY} x0={-3000} w={9000} />
        <Pyramid cx={-200} gy={640} half={230} lit={C.limestone} shade={C.limestoneShade} courses={0} ink={3} />
        <Pyramid cx={260} gy={640} half={190} lit={C.limestone} shade={C.limestoneShade} courses={0} ink={3} />
        <Pyramid cx={640} gy={640} half={110} lit={C.limestone} shade={C.limestoneShade} courses={0} ink={3} />
        <Dunes y={650} amp={14} color={C.limestoneShade} seed="village-far" x0={-3000} w={9000} />
      </Layer>
      <Layer depth={0.5}>
        <rect x={-4000} y={700} width={9000} height={800} fill={C.sand} />
        <Tombs x={AT.tombs} />
        {offerings}
        <Barracks x={AT.barracks} />
        <Silos x={AT.silos} />
        <Bakery x={AT.bakery} />
        {porters}
      </Layer>
      <Layer depth={1}>
        <rect x={-9000} y={FG_GY - 30} width={14000} height={600} fill={C.sandShade} opacity={0.35} />
        {props}
        {crowd}
      </Layer>
    </Stage>
  );
};
