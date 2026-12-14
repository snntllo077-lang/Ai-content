import React from 'react';
import { INK, OUT, P } from './palette';
import { rnd, st as S } from './world';

// ---------------------------------------------------------------- the junk plane, side view (nose = right)
export type PlaneProps = {
  x?: number; y?: number; s?: number; t?: number; rot?: number;
  engine?: number; // 0..1 drum spin + rattle
  patched?: boolean; wheels?: number; // wheel spin speed
  crew?: React.ReactNode; // drawn behind the cockpit wall
  steerSpin?: number;
};

export const WashingMachine: React.FC<{ t?: number; spin?: number; s?: number }> = ({ t = 0, spin = 0, s = 1 }) => (
  <g transform={`scale(${s})`}>
    <rect x={-90} y={-100} width={180} height={200} rx={14} fill="url(#gMetal)" {...S} />
    <rect x={-90} y={-100} width={180} height={42} rx={10} fill={P.metalS} {...S} />
    <circle cx={50} cy={-79} r={9} fill={P.red} {...S} strokeWidth={4} />
    <circle cx={20} cy={-79} r={9} fill={P.green} {...S} strokeWidth={4} />
    <circle cx={0} cy={22} r={62} fill="#9AA6B8" {...S} />
    <circle cx={0} cy={22} r={46} fill="#5FB7F0" {...S} strokeWidth={5} />
    <g transform={`translate(0,22) rotate(${t * spin * 900})`}>
      <path d="M-30,0 L30,0 M0,-30 L0,30" stroke={P.white} strokeWidth={8} strokeLinecap="round" opacity={0.8} />
      <circle cx={18} cy={-14} r={10} fill="#FF6FA8" />
    </g>
    <path d="M-20,8 Q0,-10 24,0" stroke={P.white} strokeWidth={6} fill="none" opacity={0.7} strokeLinecap="round" />
  </g>
);

export const Door: React.FC<{ w?: number; h?: number; color?: string }> = ({ w = 120, h = 260, color = '#4FA3D9' }) => (
  <g>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={color} {...S} />
    <rect x={-w / 2 + 16} y={-h / 2 + 16} width={w - 32} height={h * 0.38} rx={4} fill="none" {...S} strokeWidth={5} />
    <rect x={-w / 2 + 16} y={8} width={w - 32} height={h * 0.38} rx={4} fill="none" {...S} strokeWidth={5} />
    <circle cx={w / 2 - 18} cy={0} r={9} fill={P.yellow} {...S} strokeWidth={4} />
  </g>
);

export const ToiletSeat: React.FC<{ s?: number; rot?: number }> = ({ s = 1, rot = 0 }) => (
  <g transform={`rotate(${rot}) scale(${s})`}>
    <ellipse rx={62} ry={74} fill={P.white} {...S} />
    <ellipse rx={32} ry={44} fill={P.metalS} {...S} strokeWidth={5} />
    <rect x={-40} y={-92} width={80} height={22} rx={8} fill={P.metal} {...S} strokeWidth={5} />
  </g>
);

export const Patch: React.FC<{ x: number; y: number; r?: number; c?: string }> = ({ x, y, r = 0, c = '#F2C14E' }) => (
  <g transform={`translate(${x},${y}) rotate(${r})`}>
    <rect x={-34} y={-22} width={68} height={44} rx={4} fill={c} {...S} strokeWidth={5} />
    <path d="M-26,-14 l8,0 M-26,14 l8,0 M18,-14 l8,0 M18,14 l8,0" stroke={INK} strokeWidth={4} />
  </g>
);

export const Plane: React.FC<PlaneProps> = ({ x = 0, y = 0, s = 1, t = 0, rot = 0, engine = 0, patched, wheels = 0, crew, steerSpin = 0 }) => {
  const rattle = engine ? Math.sin(t * 70) * 3 * engine : 0;
  return (
    <g transform={`translate(${x},${y + rattle}) rotate(${rot + (engine ? Math.sin(t * 53) * 0.8 * engine : 0)}) scale(${s})`}>
      {/* far wing (door) */}
      <g transform="translate(-40,-130) rotate(-8) scale(1.15,0.55)">
        <Door color="#3B86BD" />
      </g>
      {/* tail */}
      <path d="M-330,-80 L-380,-250 L-300,-250 L-250,-90Z" fill="url(#gWood)" {...S} />
      {patched && <Patch x={-320} y={-180} r={-20} c="#7FD1B9" />}
      {/* crew behind the cockpit wall */}
      {crew}
      {/* steering seat on a stick */}
      <path d="M90,-120 L60,-60" {...S} strokeWidth={10} />
      <g transform="translate(96,-140) scale(0.55,0.8)">
        <ToiletSeat rot={steerSpin} />
      </g>
      {/* fuselage: planks */}
      <path d="M-340,-90 L130,-110 L150,40 L-300,20Z" fill="url(#gWood)" {...S} />
      {[-60, -30, 0].map((yy, i) => (
        <path key={i} d={`M-330,${yy + i * 2} L140,${yy - 16 + i * 6}`} stroke={P.woodS} strokeWidth={5} />
      ))}
      {[-260, -120, 20].map((xx) => (
        <g key={xx}>
          <circle cx={xx} cy={-80} r={5} fill={INK} />
          <circle cx={xx} cy={10} r={5} fill={INK} />
        </g>
      ))}
      {patched && (
        <g>
          <Patch x={-200} y={-30} r={12} />
          <Patch x={-30} y={0} r={-8} c="#F28FA8" />
          <Patch x={60} y={-60} r={20} c="#9BD36B" />
        </g>
      )}
      {/* near wing (door) */}
      <g transform="translate(-60,-10) rotate(6) scale(1.3,0.55)">
        <Door />
      </g>
      {/* engine */}
      <g transform="translate(230,-40)">
        <WashingMachine t={t} spin={engine} />
      </g>
      {patched && <Patch x={260} y={40} r={-14} c="#7FD1B9" />}
      {/* wheels */}
      {[-200, 120].map((wx) => (
        <g key={wx} transform={`translate(${wx},70)`}>
          <path d="M0,-50 L0,0" {...S} strokeWidth={10} />
          <g transform={`rotate(${t * wheels * 600})`}>
            <circle r={46} fill="#2E2E38" {...S} />
            <circle r={18} fill="#9AA6B8" {...S} strokeWidth={5} />
            <path d="M-30,0 L30,0" stroke="#55556A" strokeWidth={6} />
          </g>
        </g>
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- effects drawn in world space
export const Smoke: React.FC<{ x: number; y: number; t: number; t0?: number; n?: number; dark?: boolean; dir?: number }> = ({ x, y, t, t0 = 0, n = 7, dark, dir = -1 }) => {
  const el = t - t0;
  if (el < 0) return null;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const life = (el * 0.9 + i / n) % 1.4;
        const r = 30 + life * 70 + rnd(i) * 20;
        return (
          <circle
            key={i}
            cx={x + dir * life * 160 + (rnd(i + 9) - 0.5) * 60}
            cy={y - life * 160 - rnd(i + 3) * 30}
            r={r}
            fill={dark ? '#6B6E7A' : '#ECEFF4'}
            stroke={INK}
            strokeWidth={4}
            vectorEffect="non-scaling-stroke"
            opacity={Math.max(0, 1 - life / 1.4)}
          />
        );
      })}
    </g>
  );
};

export const Feathers: React.FC<{ x: number; y: number; t: number; t0: number; n?: number; spread?: number }> = ({ x, y, t, t0, n = 16, spread = 520 }) => {
  const el = t - t0;
  if (el < 0) return null;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const a = rnd(i * 3) * Math.PI * 2;
        const sp = spread * (0.4 + rnd(i * 7) * 0.6);
        const burst = 1 - Math.exp(-el * 5);
        const px = x + Math.cos(a) * sp * burst + Math.sin(el * 3 + i) * 30;
        const py = y + Math.sin(a) * sp * 0.7 * burst + el * 120;
        return (
          <g key={i} transform={`translate(${px},${py}) rotate(${i * 40 + el * 160 * (i % 2 ? 1 : -1)})`}>
            <path d="M0,-30 Q18,0 0,30 Q-18,0 0,-30Z" fill={P.chick} stroke={INK} strokeWidth={4} vectorEffect="non-scaling-stroke" />
            <path d="M0,-26 L0,26" stroke={P.chickS} strokeWidth={3} />
          </g>
        );
      })}
    </g>
  );
};

export const Debris: React.FC<{ x: number; y: number; t: number; t0: number; n?: number; color?: string; g?: number }> = ({ x, y, t, t0, n = 10, color = P.wood, g = 1400 }) => {
  const el = t - t0;
  if (el < 0) return null;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const vx = (rnd(i * 5) - 0.5) * 1300;
        const vy = -500 - rnd(i * 11) * 700;
        return (
          <rect
            key={i}
            x={-40}
            y={-12}
            width={80}
            height={24}
            rx={4}
            fill={color}
            stroke={INK}
            strokeWidth={4}
            vectorEffect="non-scaling-stroke"
            transform={`translate(${x + vx * el},${y + vy * el + 0.5 * g * el * el}) rotate(${el * (rnd(i) - 0.5) * 900})`}
          />
        );
      })}
    </g>
  );
};

export const Burst: React.FC<{ x: number; y: number; t: number; t0: number; text?: string; r?: number; color?: string }> = ({ x, y, t, t0, text, r = 200, color = P.yellow }) => {
  const el = t - t0;
  if (el < 0 || el > 0.7) return null;
  const k = el < 0.08 ? el / 0.08 : 1 - Math.max(0, el - 0.45) / 0.25;
  const pts = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const rr = i % 2 ? r * 0.6 : r;
    return `${Math.cos(a) * rr},${Math.sin(a) * rr}`;
  }).join(' ');
  return (
    <g transform={`translate(${x},${y}) scale(${Math.max(0, k)}) rotate(${el * 20})`}>
      <polygon points={pts} fill={color} stroke={INK} strokeWidth={OUT} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      {text && (
        <text y={r * 0.14} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={r * 0.42} fill={P.red} stroke={INK} strokeWidth={6} paintOrder="stroke">
          {text}
        </text>
      )}
    </g>
  );
};

export const SpeedLines: React.FC<{ t: number; dir?: number; n?: number; y0?: number; y1?: number; o?: number }> = ({ t, dir = -1, n = 16, y0 = 200, y1 = 1700, o = 0.8 }) => (
  <g opacity={o}>
    {Array.from({ length: n }, (_, i) => {
      const y = y0 + rnd(i * 13) * (y1 - y0);
      const len = 180 + rnd(i * 17) * 320;
      const x = ((rnd(i * 19) * 1600 + t * 2600) % 1700) - 300;
      const xx = dir < 0 ? 1080 - x : x;
      return <path key={i} d={`M${xx},${y} l${-dir * len},0`} stroke={P.white} strokeWidth={8 + rnd(i) * 8} strokeLinecap="round" />;
    })}
  </g>
);

export const ThoughtBubble: React.FC<{ x: number; y: number; k: number; children?: React.ReactNode; from?: [number, number] }> = ({ x, y, k, children, from = [0, 0] }) => {
  if (k <= 0) return null;
  const pop = k < 1 ? 1.12 * Math.sin((k * Math.PI) / 1.8) : 1;
  return (
    <g>
      {[0.25, 0.5].map((f, i) => (
        <circle key={f} cx={from[0] + (x - from[0]) * f} cy={from[1] + (y + 140 - from[1]) * f} r={14 + i * 12} fill={P.white} stroke={INK} strokeWidth={5} vectorEffect="non-scaling-stroke" opacity={k > f ? 1 : 0} />
      ))}
      <g transform={`translate(${x},${y}) scale(${pop})`}>
        <path d="M-200,40 Q-260,-40 -170,-100 Q-150,-190 -40,-170 Q40,-240 130,-160 Q240,-160 220,-60 Q280,30 190,90 Q160,170 40,140 Q-60,200 -130,130 Q-240,140 -200,40Z" fill={P.white} stroke={INK} strokeWidth={OUT} vectorEffect="non-scaling-stroke" />
        {children}
      </g>
    </g>
  );
};

export const PlaneIcon: React.FC<{ s?: number; rot?: number }> = ({ s = 1, rot = 0 }) => (
  <g transform={`rotate(${rot}) scale(${s})`}>
    <path d="M-110,0 Q-110,-24 -60,-24 L90,-20 Q130,-10 130,6 Q120,22 80,22 L-70,22 Q-110,22 -110,0Z" fill="#E9F2FF" {...S} />
    <path d="M-20,-14 L-60,-90 L-20,-90 L40,-14Z" fill={P.blue} {...S} />
    <path d="M-20,10 L-70,80 L-30,80 L40,12Z" fill={P.blue} {...S} />
    <path d="M-100,-10 L-125,-60 L-90,-60 L-70,-14Z" fill={P.red} {...S} />
    {[0, 30, 60].map((wx) => (
      <circle key={wx} cx={wx} cy={-4} r={7} fill="#7FC8FF" stroke={INK} strokeWidth={3} />
    ))}
  </g>
);

export const Zzz: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const ph = (t * 0.7 + i / 3) % 1;
      return (
        <text key={i} x={x + ph * 90} y={y - ph * 200} fontFamily="Montserrat" fontWeight={900} fontSize={40 + ph * 50} fill={P.blue} stroke={INK} strokeWidth={5} paintOrder="stroke" opacity={1 - ph}>
          Z
        </text>
      );
    })}
  </g>
);

export const Blueprint: React.FC<{ kind: 'rocket' | 'tank'; s?: number; rot?: number; w?: number; h?: number }> = ({ kind, s = 1, rot = 0, w = 320, h = 400 }) => (
  <g transform={`rotate(${rot}) scale(${s})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={P.blueprint} {...S} />
    {Array.from({ length: 7 }, (_, i) => (
      <path key={i} d={`M${-w / 2},${-h / 2 + (i + 1) * (h / 8)} L${w / 2},${-h / 2 + (i + 1) * (h / 8)}`} stroke="#4C7FD0" strokeWidth={2} />
    ))}
    {Array.from({ length: 5 }, (_, i) => (
      <path key={`v${i}`} d={`M${-w / 2 + (i + 1) * (w / 6)},${-h / 2} L${-w / 2 + (i + 1) * (w / 6)},${h / 2}`} stroke="#4C7FD0" strokeWidth={2} />
    ))}
    <g stroke={P.white} strokeWidth={6} fill="none" strokeLinejoin="round" strokeLinecap="round">
      {kind === 'rocket' ? (
        <g>
          <path d="M0,-150 Q60,-90 50,60 L-50,60 Q-60,-90 0,-150Z" />
          <circle cx={0} cy={-50} r={22} />
          <path d="M-50,20 L-90,90 L-50,70 M50,20 L90,90 L50,70" />
          <path d="M-26,70 L0,130 L26,70" />
        </g>
      ) : (
        <g>
          <path d="M-120,40 L120,40 L100,100 L-100,100Z" />
          <path d="M-80,40 L-60,-20 L60,-20 L80,40" />
          <path d="M40,-0 L150,-20" />
          {[-80, -30, 20, 70].map((cx) => (
            <circle key={cx} cx={cx} cy={74} r={14} />
          ))}
        </g>
      )}
    </g>
    <text y={h / 2 - 22} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={40} fill={P.white}>
      {kind.toUpperCase()}
    </text>
  </g>
);

export const TapeRoll: React.FC<{ s?: number; rot?: number }> = ({ s = 1, rot = 0 }) => (
  <g transform={`rotate(${rot}) scale(${s})`}>
    <circle r={58} fill={P.tape} {...S} />
    <circle r={28} fill="#F3EBD8" {...S} strokeWidth={5} />
    <path d="M-40,-30 A50,50 0 0 1 30,-40" stroke="#F6DA92" strokeWidth={8} fill="none" />
  </g>
);

export const Gavel: React.FC<{ rot?: number; s?: number }> = ({ rot = 0, s = 1 }) => (
  <g transform={`rotate(${rot}) scale(${s})`}>
    <path d="M0,0 L0,-150" {...S} strokeWidth={14} stroke={P.woodD} />
    <path d="M0,0 L0,-150" stroke={P.woodS} strokeWidth={8} />
    <rect x={-60} y={-190} width={120} height={56} rx={14} fill={P.wood} {...S} />
    <path d="M-36,-190 L-36,-134 M36,-190 L36,-134" stroke={P.woodD} strokeWidth={6} />
  </g>
);

export const Wrench: React.FC<{ rot?: number; s?: number }> = ({ rot = 0, s = 1 }) => (
  <g transform={`rotate(${rot}) scale(${s})`}>
    <path d="M-10,0 L-10,-120 L10,-120 L10,0Z" fill={P.metal} {...S} />
    <path d="M-34,-120 Q-40,-170 -10,-176 L-10,-146 L10,-146 L10,-176 Q40,-170 34,-120Z" fill={P.metal} {...S} />
  </g>
);

export const Book: React.FC<{ s?: number; title?: string; open?: number }> = ({ s = 1, title = 'DENTISTRY' }) => (
  <g transform={`scale(${s})`}>
    <path d="M-170,-110 L0,-90 L170,-110 L170,110 L0,130 L-170,110Z" fill="#F7F3E8" {...S} />
    <path d="M0,-90 L0,130" {...S} strokeWidth={5} />
    {[0, 1, 2, 3, 4].map((i) => (
      <g key={i}>
        <path d={`M-140,${-60 + i * 32} L-30,${-50 + i * 32}`} stroke="#B9B2A0" strokeWidth={6} strokeLinecap="round" />
        <path d={`M30,${-50 + i * 32} L140,${-60 + i * 32}`} stroke="#B9B2A0" strokeWidth={6} strokeLinecap="round" />
      </g>
    ))}
    {/* tooth diagram */}
    <path d="M60,20 Q50,-30 90,-24 Q130,-30 120,20 Q118,70 104,60 Q90,20 76,60 Q62,70 60,20Z" fill={P.white} {...S} strokeWidth={5} />
    <path d="M-170,110 L-170,140 L0,160 L170,140 L170,110" fill="#C0392B" {...S} />
    <text x={0} y={150} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={22} fill={P.white}>
      {title}
    </text>
  </g>
);
