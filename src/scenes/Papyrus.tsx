import React from 'react';
import { Egyptian } from '../components/Egyptian';
import { addCam, drift, Layer, Stage } from '../components/Stage';
import { C, FONT, H, INK_W, W } from '../lib/brand';
import { clamp, ease, F, prog, rnd } from '../lib/motion';
import { hud, LOG_DAYS, logFlipTime, logRowY } from '../lib/hud';
import { beat, cue } from '../lib/timeline';

const CX = 1060;
const SHEET_W = 1240;
const TOP = 186;
const BOT = 760;
const ROW_H = 82;

// Invented glyph-like pictograms (drawings, not text), 48x48 boxes.
const GLYPHS: string[][] = [
  ['M0 26 L8 18 L16 26 L24 18 L32 26 L40 18 L48 26'],
  ['M22 46 Q18 20 30 2', 'M30 4 Q36 16 26 26'],
  ['M6 30 Q20 14 36 22 L46 18', 'M18 27 L14 44', 'M28 27 L30 44'],
  ['M2 30 Q24 44 46 30', 'M24 32 L24 6', 'M24 8 L38 26'],
  ['M8 10 L40 10 L40 40 L8 40 Z'],
  ['M14 12 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0', 'M20 18 L20 36 L36 36', 'M20 24 L34 20'],
  ['M12 24 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0', 'M23 24 L25 24'],
  ['M6 42 L6 12 L42 12 L42 42', 'M18 42 L18 28 L30 28 L30 42'],
  ['M4 24 Q24 6 44 24 Q24 40 4 24', 'M20 24 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0'],
  ['M24 4 L24 44'],
  ['M4 30 L30 30 Q40 30 42 20'],
  ['M6 40 L24 8 L42 40 Z'],
];

type Stroke = { d: string; x: number; y: number; t0: number };
const strokesFor = (t0: number, t1: number): Stroke[] => {
  const out: Omit<Stroke, 't0'>[] = [];
  LOG_DAYS.forEach((_, row) => {
    const y = logRowY(row) + 14;
    for (let c = 0; c < 13; c++) {
      const g = GLYPHS[Math.floor(rnd(`gl${row}-${c}`) * GLYPHS.length)];
      const x = CX + SHEET_W / 2 - 120 - c * 72; // right-to-left, like the scribe
      for (const d of g) out.push({ d, x, y });
    }
  });
  const per = (t1 - t0) / out.length;
  return out.map((s, i) => ({ ...s, t0: t0 + i * per }));
};

const Icon: React.FC<{ day: number }> = ({ day }) => {
  const st = { stroke: C.ink, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const boat = (loaded: boolean, x: number) => (
    <g transform={`translate(${x} 0)`}>
      <path d="M-60 6 Q0 34 60 6 L50 -2 L-50 -2 Z" fill={C.papyrusShade} {...st} />
      <path d="M0 -2 L0 -46 M0 -44 L30 -10" fill="none" {...st} />
      {loaded && <rect x={-40} y={-26} width={34} height={24} fill={C.limestone} {...st} />}
    </g>
  );
  const block = (x: number) => <rect x={x - 22} y={-30} width={44} height={30} fill={C.limestone} {...st} />;
  const pyr = (x: number) => <path d={`M${x - 40} 4 L${x} -42 L${x + 40} 4 Z`} fill={C.limestone} {...st} />;
  const arrow = (x: number, dir: 1 | -1) => <path d={`M${x - 34 * dir} -14 L${x + 34 * dir} -14 M${x + 20 * dir} -26 L${x + 34 * dir} -14 L${x + 20 * dir} -2`} fill="none" {...st} />;
  const moon = (x: number) => <path d={`M${x} -44 a20 20 0 1 0 0 40 a14 14 0 1 1 0 -40 Z`} fill={C.papyrusShade} {...st} />;
  const rock = (x: number) => <path d={`M${x - 50} 4 L${x - 38} -40 L${x - 6} -50 L${x + 26} -34 L${x + 44} 4 Z`} fill={C.limestoneShade} {...st} />;
  switch (day) {
    case 24:
      return (<g>{rock(0)}{block(110)}</g>);
    case 25:
      return (<g>{block(0)}<path d="M-34 4 L40 4" {...st} />{arrow(110, -1)}</g>);
    case 26:
      return (<g>{boat(true, 0)}{arrow(120, 1)}</g>);
    case 27:
      return (<g>{boat(true, 0)}{pyr(130)}{moon(220)}</g>);
    case 28:
      return (<g>{pyr(0)}{block(90)}{boat(false, 200)}</g>);
    default:
      return (<g>{arrow(-10, -1)}{boat(false, 110)}</g>);
  }
};

/** The scroll unrolls (mask), signs ink in stroke by stroke, then flip into «ДЕНЬ 24»–«ДЕНЬ 29» rows. */
export const Papyrus: React.FC<{ t: number }> = ({ t }) => {
  const bp = beat('papyrus');
  const bl = beat('log');
  const lt = t - bp.t0;
  const unroll = prog(t, bp.t0 + 0.35, 1.15, ease.inOutQuart);
  const w = Math.max(6, SHEET_W * unroll);
  const x0 = CX - w / 2;
  const x1 = CX + w / 2;
  const strokes = strokesFor(bp.t0 + 1.6, bp.t1 - 0.3);

  const rowCues: number[] = [
    cue('log', 'тянули', 0.4),
    cue('log', 'тянули', 0.4) + 0.5,
    cue('log', 'отчалили', 0.55),
    cue('log', 'ночевк', 0.68),
    cue('log', 'разгрузил', 0.8),
    cue('log', 'обратно', 0.92),
  ];
  const activeRow = rowCues.reduce((a, c, i) => (t >= c ? i : a), -1);
  const pointAt = prog(t, bl.t0 + 0.1, 0.5, ease.outQuint);

  const cam = addCam({ x: 0, y: 0, zoom: 1 + 0.03 * prog(t, bp.t0, bl.t1 - bp.t0, ease.inOutSine) }, drift(lt, 8));
  return (
    <Stage cam={cam} bg={C.ink}>
      <Layer depth={0.2}>
        <rect x={-400} y={-300} width={2800} height={1700} fill="#211913" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={-400} y={-300 + i * 190} width={2800} height={4} fill="#2B211A" />
        ))}
      </Layer>
      <Layer depth={1}>
        <rect x={-600} y={890} width={3200} height={400} fill="#2B211A" />
        <Egyptian x={210} y={900} s={1.3} kind="scribe" pose={{ aF: [20 + 60 * pointAt, 30 - 20 * pointAt], aB: [-6, 10], lF: [6, 0], lB: [-6, 0] }} />
      </Layer>
      {/* the scroll is camera-locked so its text never moves while read */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <clipPath id="sheetClip">
            <rect x={x0} y={TOP} width={w} height={BOT - TOP} />
          </clipPath>
        </defs>
        <rect x={x0 + 10} y={TOP + 14} width={w} height={BOT - TOP} fill={C.ink} opacity={0.5} />
        <g clipPath="url(#sheetClip)">
          <rect x={CX - SHEET_W / 2} y={TOP} width={SHEET_W} height={BOT - TOP} fill={C.papyrus} />
          {Array.from({ length: 30 }, (_, i) => (
            <line key={`h${i}`} x1={CX - SHEET_W / 2} x2={CX + SHEET_W / 2} y1={TOP + 10 + i * 19} y2={TOP + 10 + i * 19} stroke={C.papyrusShade} strokeWidth={2} opacity={0.5} />
          ))}
          {Array.from({ length: 22 }, (_, i) => (
            <line key={`v${i}`} x1={CX - SHEET_W / 2 + 30 + i * 57} x2={CX - SHEET_W / 2 + 30 + i * 57} y1={TOP} y2={BOT} stroke={C.papyrusShade} strokeWidth={2} opacity={0.35} />
          ))}
          {LOG_DAYS.map((day, row) => {
            const y = logRowY(row);
            const tf = logFlipTime(row);
            const fp = clamp((t - tf) / F(18));
            const sy = Math.abs(Math.cos(Math.PI * fp));
            const showLog = fp >= 0.5;
            const cyRow = y + ROW_H / 2;
            const hp = activeRow === row ? ease.outExpo(clamp((t - rowCues[row]) / F(18))) : 0;
            return (
              <g key={day} transform={`translate(0 ${cyRow}) scale(1 ${sy}) translate(0 ${-cyRow})`}>
                {hp > 0 && <rect x={CX - SHEET_W / 2 + 30} y={y + 4} width={(SHEET_W - 60) * hp} height={ROW_H - 8} rx={10} fill={C.sand} opacity={0.55} />}
                {!showLog &&
                  strokes
                    .filter((s) => s.y === logRowY(row) + 14)
                    .map((s, i) => {
                      const p = clamp((t - s.t0) / F(5));
                      if (p <= 0) return null;
                      return <path key={i} d={s.d} transform={`translate(${s.x} ${s.y})`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} fill="none" stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />;
                    })}
                {showLog && (
                  <g>
                    <text x={hud(`log-${day}`).x} y={y + 56} fontFamily={FONT} fontWeight={900} fontSize={hud(`log-${day}`).size} fill={C.ink}>
                      {hud(`log-${day}`).text}
                    </text>
                    <g transform={`translate(${CX + 60} ${y + 58})`}>
                      <Icon day={day} />
                    </g>
                  </g>
                )}
                <line x1={CX - SHEET_W / 2 + 30} x2={CX + SHEET_W / 2 - 30} y1={y + ROW_H} y2={y + ROW_H} stroke={C.papyrusShade} strokeWidth={3} />
              </g>
            );
          })}
        </g>
        {/* rods */}
        {[x0, x1].map((x, i) => (
          <g key={i}>
            <rect x={x - 16} y={TOP - 26} width={32} height={BOT - TOP + 52} rx={14} fill={C.wood} stroke={C.ink} strokeWidth={INK_W} />
            <rect x={x - 16} y={TOP - 26} width={12} height={BOT - TOP + 52} rx={6} fill={C.woodShade} />
          </g>
        ))}
      </svg>
    </Stage>
  );
};
