import React from 'react';
import { rng } from './lib';

export const INK = '#1b1233';
export const SW = 6;
const SKIN = '#f6bd95';
const SKIN_D = '#e49a74';
const HAIR = '#e0592c';
const HAIR_D = '#b8401c';
const BLUE = '#2f6fd6';
const YEL = '#ffd34d';

const o = { stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

export type Pose = {
  armL?: number; armR?: number; lookX?: number; lookY?: number; blink?: number;
  mouth?: 'smile' | 'grin' | 'o' | 'flat'; soot?: number; goggles?: 'up' | 'down'; tilt?: number;
  legL?: number; legR?: number; hammer?: boolean; flag?: boolean; squash?: number; brow?: number;
};

export const Head: React.FC<Pose> = ({ lookX = 0, lookY = 0, blink = 0, mouth = 'smile', soot = 0, goggles = 'up', brow = 0 }) => {
  const ey = Math.max(0.08, 1 - blink);
  return (
    <g>
      {[[-58, -38, 34], [-28, -66, 38], [12, -74, 40], [50, -52, 36], [70, -16, 28], [-74, -4, 26], [-6, -88, 18]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? HAIR : HAIR_D} {...o} />
      ))}
      <circle cx={-78} cy={4} r={17} fill={SKIN} {...o} />
      <circle cx={78} cy={4} r={17} fill={SKIN} {...o} />
      <circle cx={0} cy={0} r={78} fill={SKIN} {...o} />
      {[[-40, -58, 24], [-12, -68, 25], [18, -66, 23], [46, -50, 20]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={HAIR} stroke="none" />
      ))}
      <path d="M -64 -44 Q -40 -30 -16 -46 Q 6 -32 30 -46 Q 50 -34 66 -40" fill="none" {...o} strokeWidth={5} />
      {/* brows */}
      <path d={`M -42 ${-34 - brow * 6} Q -28 ${-42 - brow * 8} -14 ${-34 - brow * 4}`} fill="none" {...o} strokeWidth={5} />
      <path d={`M 14 ${-34 - brow * 4} Q 28 ${-42 - brow * 8} 42 ${-34 - brow * 6}`} fill="none" {...o} strokeWidth={5} />
      {[-1, 1].map((k) => (
        <g key={k} transform={`translate(${28 * k} -2) scale(1 ${ey})`}>
          <ellipse rx={20} ry={25} fill="#fff" {...o} strokeWidth={5} />
          {ey > 0.3 && <>
            <circle cx={lookX * 8} cy={lookY * 10} r={11} fill="#3b2416" />
            <circle cx={lookX * 8 + 4} cy={lookY * 10 - 5} r={4} fill="#fff" />
          </>}
        </g>
      ))}
      <ellipse cx={0} cy={16} rx={9} ry={7} fill={SKIN_D} />
      <ellipse cx={-50} cy={22} rx={13} ry={8} fill="#ff8080" opacity={0.55} />
      <ellipse cx={50} cy={22} rx={13} ry={8} fill="#ff8080" opacity={0.55} />
      {mouth === 'smile' && <path d="M -20 34 Q 0 52 20 34" fill="none" {...o} strokeWidth={5} />}
      {mouth === 'grin' && <path d="M -26 30 Q 0 66 26 30 Z" fill="#7a2230" {...o} strokeWidth={5} />}
      {mouth === 'o' && <ellipse cx={0} cy={42} rx={10} ry={13} fill="#7a2230" {...o} strokeWidth={5} />}
      {mouth === 'flat' && <path d="M -14 42 Q 0 36 14 42" fill="none" {...o} strokeWidth={5} />}
      {soot > 0 && <g opacity={soot}>
        <ellipse cx={-34} cy={30} rx={20} ry={11} fill="#3a3a3a" opacity={0.7} />
        <ellipse cx={40} cy={-20} rx={16} ry={9} fill="#3a3a3a" opacity={0.6} />
        <ellipse cx={10} cy={58} rx={14} ry={7} fill="#3a3a3a" opacity={0.6} />
      </g>}
      {goggles === 'up' ? (
        <g>
          <path d="M -76 -40 Q 0 -64 76 -40" fill="none" stroke="#6b4325" strokeWidth={12} strokeLinecap="round" />
          {[-1, 1].map((k) => (
            <g key={k} transform={`translate(${24 * k} -54)`}>
              <circle r={19} fill="#d9a63f" {...o} strokeWidth={5} />
              <circle r={11} fill="#9fe6ff" />
              <circle cx={-4} cy={-4} r={3} fill="#fff" />
            </g>
          ))}
        </g>
      ) : (
        <g>
          <path d="M -78 -6 Q 0 -18 78 -6" fill="none" stroke="#6b4325" strokeWidth={12} strokeLinecap="round" />
          {[-1, 1].map((k) => (
            <g key={k} transform={`translate(${28 * k} -2)`}>
              <circle r={28} fill="#9fe6ff" fillOpacity={0.35} stroke="#d9a63f" strokeWidth={9} />
              <circle r={28} fill="none" {...o} strokeWidth={3} />
              <path d="M -14 -12 L -6 -18" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};

export const Flag: React.FC<{ wave?: number; pole?: number }> = ({ wave = 0, pole = 230 }) => (
  <g>
    <line x1={0} y1={0} x2={0} y2={-pole} {...o} strokeWidth={14} />
    <line x1={0} y1={0} x2={0} y2={-pole} stroke="#e8e8e8" strokeWidth={6} strokeLinecap="round" />
    <circle cx={0} cy={-pole - 6} r={10} fill={YEL} {...o} strokeWidth={4} />
    <g transform={`translate(0 ${-pole + 6})`}>
      <path d={`M 0 0 Q 50 ${-12 + Math.sin(wave) * 10} 110 ${Math.sin(wave + 1) * 6} L 110 ${78 + Math.sin(wave + 1) * 6} Q 50 ${66 + Math.sin(wave) * 10} 0 78 Z`} fill="#e8413a" {...o} strokeWidth={5} />
      <circle cx={55} cy={38} r={20} fill={YEL} />
      <circle cx={48} cy={33} r={3} fill={INK} /><circle cx={62} cy={33} r={3} fill={INK} />
      <path d="M 45 42 Q 55 52 65 42" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
    </g>
  </g>
);

const Arm: React.FC<{ hammer?: boolean; flag?: boolean; wave?: number }> = ({ hammer, flag, wave }) => (
  <g>
    <rect x={-14} y={-6} width={28} height={88} rx={14} fill={YEL} {...o} />
    {hammer && (
      <g transform="translate(0 92) rotate(90)">
        <rect x={-6} y={-10} width={12} height={90} rx={5} fill="#8a5a2b" {...o} strokeWidth={4} />
        <rect x={-26} y={70} width={52} height={26} rx={5} fill="#a9b2bc" {...o} strokeWidth={5} />
      </g>
    )}
    {flag && <g transform="translate(0 92) rotate(180)"><Flag wave={wave} pole={200} /></g>}
    <circle cx={0} cy={92} r={17} fill={SKIN} {...o} />
  </g>
);

export const Boy: React.FC<Pose & { x: number; y: number; s?: number; flip?: boolean; wave?: number }> = (p) => {
  const { x, y, s = 1, flip, armL = 8, armR = 8, legL = 0, legR = 0, tilt = 0, squash = 0, wave = 0 } = p;
  return (
    <g transform={`translate(${x} ${y}) scale(${(flip ? -s : s) * (1 + squash * 0.12)} ${s * (1 - squash * 0.15)})`}>
      <ellipse cx={0} cy={4} rx={70} ry={12} fill="#000" opacity={0.18} />
      {[[-24, legL], [24, legR]].map(([lx, a], i) => (
        <g key={i} transform={`translate(${lx} -105) rotate(${a})`}>
          <rect x={-17} y={0} width={34} height={92} rx={14} fill={BLUE} {...o} />
          <ellipse cx={i ? 8 : -8} cy={98} rx={28} ry={15} fill="#3a2a22" {...o} />
        </g>
      ))}
      <rect x={-50} y={-222} width={100} height={56} rx={26} fill={YEL} {...o} />
      <rect x={-56} y={-196} width={112} height={102} rx={34} fill={BLUE} {...o} />
      <rect x={-26} y={-168} width={52} height={36} rx={8} fill="#2a5fb8" {...o} strokeWidth={4} />
      <circle cx={-34} cy={-180} r={7} fill={YEL} {...o} strokeWidth={3} />
      <circle cx={34} cy={-180} r={7} fill={YEL} {...o} strokeWidth={3} />
      <g transform={`translate(-52 -200) rotate(${armL})`}><Arm /></g>
      <g transform={`translate(52 -200) rotate(${-armR})`}><Arm hammer={p.hammer} flag={p.flag} wave={wave} /></g>
      <g transform={`translate(0 -292) rotate(${tilt})`}><Head {...p} /></g>
    </g>
  );
};

/* Boy seen from behind (for over-the-shoulder shots) */
export const BoyBack: React.FC<{ x: number; y: number; s?: number; armR?: number; tilt?: number; armL?: number }> = ({ x, y, s = 1, armR = 8, armL = 8, tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g transform={`translate(-52 -200) rotate(${armL})`}><Arm /></g>
    <g transform={`translate(52 -200) rotate(${-armR})`}><Arm /></g>
    <rect x={-56} y={-196} width={112} height={110} rx={34} fill={BLUE} {...o} />
    <path d="M -34 -196 L -26 -120 M 34 -196 L 26 -120" stroke="#2a5fb8" strokeWidth={10} />
    <rect x={-50} y={-222} width={100} height={40} rx={20} fill={YEL} {...o} />
    <g transform={`translate(0 -292) rotate(${tilt})`}>
      <circle cx={-78} cy={6} r={17} fill={SKIN} {...o} />
      <circle cx={78} cy={6} r={17} fill={SKIN} {...o} />
      <circle cx={0} cy={0} r={80} fill={HAIR} {...o} />
      {[[-50, -50, 30], [0, -70, 34], [46, -48, 30], [-56, 20, 26], [54, 22, 26], [0, 30, 40], [-20, -20, 30], [26, -10, 30]].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 ? HAIR : HAIR_D} stroke="none" />
      ))}
      <path d="M -80 -38 Q 0 -60 80 -38" fill="none" stroke="#6b4325" strokeWidth={14} strokeLinecap="round" />
    </g>
  </g>
);

export const Rocket: React.FC<{ x: number; y: number; s?: number; rot?: number; flame?: number; t?: number; boy?: Pose | null; body?: number; fins?: number; bottles?: number; fan?: number; umbrella?: number; dome?: number }> = ({ x, y, s = 1, rot = 0, flame = 0, t = 0, boy = null, body = 1, fins = 1, bottles = 1, fan = 1, umbrella = 1, dome = 1 }) => {
  const fl = flame * (1 + 0.15 * Math.sin(t * 2.3) + 0.08 * Math.sin(t * 5.1));
  const pop = (v: number) => `scale(${Math.max(0.0001, v)})`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {fl > 0.02 && (
        <g transform={`scale(${0.9 + fl * 0.1} ${fl})`}>
          <path d="M -70 0 Q -60 150 0 300 Q 60 150 70 0 Z" fill="#ff7a1a" {...o} />
          <path d="M -42 0 Q -34 100 0 200 Q 34 100 42 0 Z" fill="#ffe066" />
          <path d="M -18 0 Q -12 50 0 100 Q 12 50 18 0 Z" fill="#fff" />
        </g>
      )}
      <g transform={pop(fins)}>
        <path d="M -90 -230 L -170 -40 L -150 10 L -80 -60 Z" fill="#e8413a" {...o} />
        <path d="M 90 -230 L 170 -40 L 150 10 L 80 -60 Z" fill="#e8413a" {...o} />
      </g>
      <g transform={`translate(0 ${-(1 - body) * 900})`} opacity={body > 0 ? 1 : 0}>
        <path d="M -60 -70 L -72 0 L 72 0 L 60 -70 Z" fill="#555d68" {...o} />
        {[-1, 1].map((k) => (
          <g key={k} transform={`translate(${118 * k} -90) ${pop(bottles)}`}>
            <path d="M -26 0 L -26 -150 Q -26 -175 -10 -185 L -10 -210 L 10 -210 L 10 -185 Q 26 -175 26 -150 L 26 0 Z" fill={k < 0 ? '#5ec7e8' : '#8be07f'} {...o} strokeWidth={5} />
            <rect x={-12} y={-224} width={24} height={16} rx={3} fill="#e8413a" {...o} strokeWidth={4} />
            <rect x={-28} y={-100} width={56} height={26} fill="#fff" opacity={0.8} />
            <path d="M -14 -140 L -14 -30" stroke="#fff" strokeWidth={6} opacity={0.5} strokeLinecap="round" />
            <path d={`M ${-k * 26} -40 L ${-k * 40} -40`} stroke="#b9bec4" strokeWidth={14} />
          </g>
        ))}
        <rect x={-95} y={-470} width={190} height={420} rx={46} fill="#79cf86" {...o} />
        <rect x={-72} y={-440} width={22} height={350} rx={11} fill="#fff" opacity={0.35} />
        <rect x={-95} y={-320} width={190} height={60} fill="#e8413a" {...o} strokeWidth={5} />
        <rect x={-95} y={-294} width={190} height={8} fill="#fff" />
        <path d="M -98 -140 L 98 -126 L 98 -104 L -98 -118 Z" fill="#b9bec4" {...o} strokeWidth={4} />
        <path d="M -98 -420 L 98 -432 L 98 -410 L -98 -398 Z" fill="#b9bec4" {...o} strokeWidth={4} />
        <circle cx={0} cy={-200} r={30} fill="#9fe6ff" {...o} />
        <circle cx={-8} cy={-208} r={8} fill="#fff" />
        <g transform={`translate(96 -360) ${pop(fan)}`}>
          <rect x={0} y={-14} width={26} height={28} rx={6} fill={YEL} {...o} strokeWidth={4} />
          <g transform={`translate(34 0) rotate(${t * 25})`}>
            {[0, 120, 240].map((a) => <ellipse key={a} transform={`rotate(${a})`} cx={0} cy={-26} rx={11} ry={26} fill="#3aa0e8" {...o} strokeWidth={4} />)}
            <circle r={8} fill="#fff" {...o} strokeWidth={4} />
          </g>
        </g>
        <g transform={`translate(0 -470) ${pop(dome)}`}>
          {boy && <g transform="translate(0 -60) scale(0.7)"><Head {...boy} goggles="down" /></g>}
          <path d="M -95 0 A 95 95 0 0 1 95 0 Z" fill="#cdefff" fillOpacity={0.3} {...o} />
          <path d="M -60 -50 Q -40 -75 -10 -82" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={0.8} />
          <rect x={-104} y={-8} width={208} height={22} rx={11} fill="#f08a24" {...o} strokeWidth={5} />
        </g>
        <g transform={`translate(0 -565) ${pop(umbrella)}`}>
          <line x1={0} y1={0} x2={0} y2={-70} {...o} strokeWidth={10} />
          <line x1={0} y1={0} x2={0} y2={-70} stroke="#333" strokeWidth={4} />
          <path d="M -110 -60 Q 0 -170 110 -60 Q 82 -78 55 -60 Q 28 -80 0 -60 Q -28 -80 -55 -60 Q -82 -78 -110 -60 Z" fill="#e8413a" {...o} />
          <path d="M -55 -60 Q -40 -120 0 -140 Q 40 -120 55 -60 Q 28 -80 0 -60 Q -28 -80 -55 -60 Z" fill="#fff" />
          <circle cx={0} cy={-142} r={8} fill={YEL} {...o} strokeWidth={4} />
        </g>
      </g>
    </g>
  );
};

export const Smoke: React.FC<{ f: number; start: number; dur?: number; n?: number; x: number; y: number; spread?: number; size?: number; color?: string; seed?: number; up?: number }> = ({ f, start, dur = 40, n = 12, x, y, spread = 200, size = 60, color = '#e9e4dc', seed = 1, up = 0.3 }) => {
  const r = rng(seed);
  const parts = Array.from({ length: n }, () => ({ a: (r() - 0.5) * Math.PI * 1.1, d: 0.5 + r() * 0.5, s: 0.6 + r() * 0.8, delay: r() * dur * 0.3, u: r() }));
  return (
    <g>
      {parts.map((p, i) => {
        const t = (f - start - p.delay) / dur;
        if (t < 0 || t > 1) return null;
        const e = 1 - Math.pow(1 - t, 3);
        const side = Math.sin(p.a) > 0 ? 1 : -1;
        return <circle key={i} cx={x + Math.sin(p.a) * spread * p.d * e + side * 10} cy={y - p.u * up * spread * e} r={size * p.s * (0.4 + e)} fill={color} stroke={INK} strokeWidth={5} opacity={Math.min(1, (1 - t) * 1.6)} />;
      })}
    </g>
  );
};

export const Stars: React.FC<{ f: number; n?: number; seed?: number; w?: number; h?: number; dy?: number }> = ({ f, n = 120, seed = 3, w = 1080, h = 1920, dy = 0 }) => {
  const r = rng(seed);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const x = r() * w, y = (((r() * h + dy) % h) + h) % h, s = 1.5 + r() * 3.5, ph = r() * 6;
        const tw = 0.55 + 0.45 * Math.sin(f * 0.12 + ph);
        return s > 4.3 ? (
          <path key={i} d={`M ${x} ${y - s * 2.2} L ${x + s * 0.5} ${y} L ${x} ${y + s * 2.2} L ${x - s * 0.5} ${y} Z M ${x - s * 2.2} ${y} L ${x} ${y - s * 0.5} L ${x + s * 2.2} ${y} L ${x} ${y + s * 0.5} Z`} fill="#fff6c8" opacity={tw} />
        ) : <circle key={i} cx={x} cy={y} r={s * 0.7} fill="#fff" opacity={tw} />;
      })}
    </g>
  );
};

export const MoonDisc: React.FC<{ x: number; y: number; r: number; glow?: boolean }> = ({ x, y, r, glow = true }) => (
  <g transform={`translate(${x} ${y})`}>
    {glow && <><circle r={r * 1.9} fill="url(#moonGlow)" /></>}
    <circle r={r} fill="#fff4d1" {...o} />
    {[[-0.35, -0.3, 0.2], [0.3, -0.1, 0.14], [-0.1, 0.35, 0.17], [0.4, 0.4, 0.1], [0.05, -0.55, 0.09], [-0.55, 0.15, 0.1]].map(([cx, cy, cr], i) => (
      <circle key={i} cx={cx * r} cy={cy * r} r={cr * r} fill="#eedfae" stroke="#d8c88f" strokeWidth={4} />
    ))}
  </g>
);

export const EarthDisc: React.FC<{ x: number; y: number; r: number; spin?: number }> = ({ x, y, r, spin = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r * 1.25} fill="url(#earthGlow)" />
    <clipPath id={`ec${Math.round(r)}`}><circle r={r} /></clipPath>
    <circle r={r} fill="#2f7fe0" />
    <g clipPath={`url(#ec${Math.round(r)})`}>
      <g transform={`translate(${((spin * r) % (r * 4)) - r * 2} 0)`}>
        {[0, 1].map((k) => (
          <g key={k} transform={`translate(${k * r * 4} 0)`}>
            <path d={`M ${-r * 0.7} ${-r * 0.4} q ${r * 0.3} ${-r * 0.4} ${r * 0.6} ${-r * 0.1} q ${r * 0.2} ${r * 0.3} ${-r * 0.1} ${r * 0.6} q ${-r * 0.3} ${r * 0.2} ${-r * 0.5} ${-r * 0.5} Z`} fill="#58c25f" />
            <path d={`M ${r * 0.2} ${r * 0.1} q ${r * 0.4} ${-r * 0.2} ${r * 0.6} ${r * 0.2} q ${-r * 0.1} ${r * 0.5} ${-r * 0.5} ${r * 0.5} q ${-r * 0.2} ${-r * 0.3} ${-r * 0.1} ${-r * 0.7} Z`} fill="#58c25f" />
            <path d={`M ${-r * 1.6} ${r * 0.3} q ${r * 0.3} ${-r * 0.3} ${r * 0.5} 0 q 0 ${r * 0.4} ${-r * 0.4} ${r * 0.3} Z`} fill="#58c25f" />
            <ellipse cx={-r * 0.2} cy={-r * 0.75} rx={r * 0.35} ry={r * 0.08} fill="#fff" opacity={0.85} />
            <ellipse cx={r * 0.5} cy={r * 0.55} rx={r * 0.3} ry={r * 0.07} fill="#fff" opacity={0.85} />
          </g>
        ))}
      </g>
      <circle cx={r * 0.35} cy={r * 0.35} r={r} fill="#0b2a66" opacity={0.25} />
    </g>
    <circle r={r} fill="none" {...o} />
    <path d={`M ${-r * 0.6} ${-r * 0.55} Q ${-r * 0.3} ${-r * 0.85} ${r * 0.05} ${-r * 0.85}`} fill="none" stroke="#fff" strokeWidth={r * 0.06} strokeLinecap="round" opacity={0.7} />
  </g>
);

export const House: React.FC<{ x: number; y: number; s?: number; wall?: string; roof?: string; lit?: boolean }> = ({ x, y, s = 1, wall = '#3a3f78', roof = '#2a2456', lit = true }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-80} y={-120} width={160} height={120} fill={wall} {...o} />
    <path d="M -100 -116 L 0 -200 L 100 -116 Z" fill={roof} {...o} />
    <rect x={40} y={-190} width={22} height={44} fill={roof} {...o} strokeWidth={4} />
    <rect x={-55} y={-95} width={34} height={36} fill={lit ? '#ffcf6a' : '#1d2048'} {...o} strokeWidth={4} />
    <rect x={21} y={-95} width={34} height={36} fill={lit ? '#ffcf6a' : '#1d2048'} {...o} strokeWidth={4} />
    <rect x={-14} y={-50} width={28} height={50} fill="#5b3a22" {...o} strokeWidth={4} />
  </g>
);

export const Cloud: React.FC<{ x: number; y: number; s?: number; op?: number; color?: string }> = ({ x, y, s = 1, op = 1, color = '#ffffff' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
    <path d="M -150 40 Q -170 -10 -110 -20 Q -100 -80 -30 -70 Q 10 -120 70 -70 Q 140 -80 140 -10 Q 180 10 150 40 Z" fill={color} {...o} />
    <path d="M -110 30 Q 0 40 120 30" stroke="#d7e3f5" strokeWidth={14} fill="none" strokeLinecap="round" />
  </g>
);

export const Defs: React.FC = () => (
  <defs>
    <radialGradient id="moonGlow"><stop offset="0.45" stopColor="#fff2c0" stopOpacity={0.5} /><stop offset="1" stopColor="#fff2c0" stopOpacity={0} /></radialGradient>
    <radialGradient id="earthGlow"><stop offset="0.75" stopColor="#7fc3ff" stopOpacity={0.6} /><stop offset="1" stopColor="#7fc3ff" stopOpacity={0} /></radialGradient>
    <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081030" /><stop offset="0.7" stopColor="#1f2f6a" /><stop offset="1" stopColor="#3d4a8a" /></linearGradient>
    <linearGradient id="garage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a3a26" /><stop offset="1" stopColor="#8a5c3a" /></linearGradient>
    <radialGradient id="bulb" cx="0.5" cy="0.25" r="0.75"><stop offset="0" stopColor="#ffd890" stopOpacity={0.55} /><stop offset="1" stopColor="#ffd890" stopOpacity={0} /></radialGradient>
    <linearGradient id="space" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#03040c" /><stop offset="1" stopColor="#0e1440" /></linearGradient>
  </defs>
);
