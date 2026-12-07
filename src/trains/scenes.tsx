import React from 'react';
import {
  C, FrontRails, H, INK, Loco, LocoFront, Mesas, Person, SideTrack, Sky, Sparks, SpeedLines, W, Wheel,
  clamp, easeIO, easeOut, inv, lerp, mixHex, rnd, wob,
} from './kit';

export type SceneProps = { t: number; d: number; wt: (i: number) => number };

const Cam: React.FC<{ z?: number; x?: number; y?: number; shake?: number; t: number; children: React.ReactNode }> = ({ z = 1, x = 0, y = 0, shake = 0, t, children }) => {
  const sx = shake * wob(t * 9, 1) * 18;
  const sy = shake * wob(t * 9, 4) * 18;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
      <g transform={`translate(${W / 2 + sx},${H / 2 + sy}) scale(${z}) translate(${-W / 2 + x},${-H / 2 + y})`}>{children}</g>
    </svg>
  );
};

// ---------- workshop ----------
const Workshop: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#6b3a24" />
    {/* brick wall */}
    {Array.from({ length: 30 }, (_, r) =>
      Array.from({ length: 12 }, (_, c) => (
        <rect key={`${r}-${c}`} x={-300 + c * 150 + (r % 2) * 75} y={-200 + r * 56} width={142} height={48} fill={mixHex(C.brick, '#7a3020', rnd(`b${r}-${c}`) * 0.5)} />
      )),
    )}
    {/* windows with light */}
    {[120, 600].map((x) => (
      <g key={x}>
        <rect x={x} y={180} width={360} height={520} rx={180} fill="#ffe7a8" stroke={INK} strokeWidth={8} />
        <line x1={x + 180} y1={180} x2={x + 180} y2={700} stroke={INK} strokeWidth={8} />
        <line x1={x} y1={460} x2={x + 360} y2={460} stroke={INK} strokeWidth={8} />
      </g>
    ))}
    <polygon points={`150,700 450,700 ${700 + Math.sin(t) * 10},1700 -200,1700`} fill="#fff3c4" opacity={0.15} />
    <rect x={-400} y={1300} width={W + 800} height={900} fill="#4a3a30" />
    <rect x={-400} y={1300} width={W + 800} height={14} fill="#2b221d" />
    {/* hanging chain */}
    <line x1={900} y1={-200} x2={900} y2={500} stroke="#333" strokeWidth={8} strokeDasharray="22 10" />
    <path d="M 880 500 Q 900 560 930 520" stroke="#333" strokeWidth={10} fill="none" />
  </g>
);

/** A huge wheel on a lathe, tread visibly conical (seen 3/4). */
const ConeWheel: React.FC<{ x: number; y: number; s: number; rot: number; cut: number }> = ({ x, y, s, rot, cut }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {/* lathe bed */}
    <rect x={-380} y={300} width={760} height={90} rx={10} fill="#3b4350" stroke={INK} strokeWidth={6} />
    <rect x={-360} y={-60} width={120} height={360} fill="#4c5563" stroke={INK} strokeWidth={6} />
    <rect x={-250} y={-26} width={500} height={52} fill="#8a8f98" stroke={INK} strokeWidth={5} />
    {/* wheel: back face, cone tread, front face */}
    <ellipse cx={30} cy={0} rx={110} ry={270} fill="#2b2d33" stroke={INK} strokeWidth={6} />
    <path d="M 30 -270 L -40 -230 L -40 230 L 30 270 Z" fill="url(#tread)" stroke={INK} strokeWidth={6} />
    <defs>
      <linearGradient id="tread" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5b616c" />
        <stop offset="0.45" stopColor="#e8ecf0" />
        <stop offset="1" stopColor="#4a4f58" />
      </linearGradient>
    </defs>
    {/* flange lip */}
    <ellipse cx={46} cy={0} rx={112} ry={296} fill="none" stroke="#2b2d33" strokeWidth={22} />
    <ellipse cx={-40} cy={0} rx={92} ry={230} fill="#3a3d44" stroke={INK} strokeWidth={6} />
    <g transform="translate(-40,0) scale(0.4,1)">
      <g transform={`rotate(${rot})`}>
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={0} y1={0} x2={Math.cos((i * Math.PI) / 6) * 210} y2={Math.sin((i * Math.PI) / 6) * 210} stroke="#c9a54a" strokeWidth={22} />
        ))}
      </g>
    </g>
    <ellipse cx={-40} cy={0} rx={24} ry={52} fill="#8a8f98" stroke={INK} strokeWidth={5} />
    {/* cutting tool */}
    <g transform={`translate(${lerp(-10, 10, cut)},0)`}>
      <rect x={-120} y={272} width={130} height={40} fill="#6a7180" stroke={INK} strokeWidth={5} />
      <path d="M -10 272 L 10 242 L 20 272 Z" fill="#ddd" stroke={INK} strokeWidth={4} />
    </g>
  </g>
);

export const Hook: React.FC<SceneProps> = ({ t, d }) => {
  const p = t / d;
  return (
    <Cam t={t} z={lerp(1.05, 1.22, easeIO(p))} y={lerp(0, -60, p)}>
      <Workshop t={t} />
      <ConeWheel x={610} y={1010} s={1.15} rot={t * 400} cut={(Math.sin(t * 6) + 1) / 2} />
      <Sparks x={610 - 0} y={1010 + 290 * 1.15} t={t} n={22} dir={-150} spread={80} len={300} />
      <Person x={240} y={1500} s={1.25} expr="smirk" arms="point" look={1} />
    </Cam>
  );
};

// ---------- landscape with factories + mountain line ----------
const Factory: React.FC<{ x: number; y: number; color: string; t: number; flip?: boolean; flag: string }> = ({ x, y, color, t, flip, flag }) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -0.78 : 0.78},0.78)`}>
    {[0, 1].map((i) => {
      const life = ((t * 0.6 + i * 0.5) % 1 + 1) % 1;
      return <circle key={i} cx={-120 + life * 60} cy={-520 - life * 240} r={40 + life * 70} fill="#d8d8de" opacity={(1 - life) * 0.9} />;
    })}
    <rect x={-150} y={-520} width={60} height={260} fill="#7a3324" stroke={INK} strokeWidth={6} />
    <rect x={-220} y={-280} width={440} height={280} fill={C.brick} stroke={INK} strokeWidth={7} />
    <path d="M -240 -280 L -150 -360 L -60 -280 L 30 -360 L 120 -280 L 240 -280" fill={color} stroke={INK} strokeWidth={7} />
    <rect x={-70} y={-150} width={140} height={150} fill="#3a2a20" stroke={INK} strokeWidth={6} />
    {[-170, 110].map((wx) => (
      <rect key={wx} x={wx} y={-230} width={60} height={70} fill="#ffe7a8" stroke={INK} strokeWidth={5} />
    ))}
    <line x1={160} y1={-280} x2={160} y2={-480} stroke={INK} strokeWidth={8} />
    <path d={`M 160 -480 Q ${210 + Math.sin(t * 6) * 8} ${-470 + Math.cos(t * 5) * 6} 260 -455 L 160 -420 Z`} fill={flag} stroke={INK} strokeWidth={4} />
  </g>
);

/** winding track receding in perspective; returns centre point for parameter u (0 near .. 1 far) */
const trackPt = (u: number, ox = 540) => {
  const y = lerp(1900, 780, Math.pow(u, 0.7));
  const sc = lerp(1, 0.08, Math.pow(u, 0.7));
  const x = ox + Math.sin(u * 9) * 380 * sc + Math.sin(u * 3.3) * 160 * (1 - u);
  return { x, y, sc };
};
const Winding: React.FC<{ ox?: number }> = ({ ox = 540 }) => {
  const N = 140;
  const L: string[] = [];
  const R: string[] = [];
  const ties: React.ReactNode[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const a = trackPt(u, ox);
    const b = trackPt(Math.min(1, u + 0.003), ox);
    const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
    const g = 120 * a.sc;
    L.push(`${a.x + Math.cos(ang) * g},${a.y + Math.sin(ang) * g * 0.35}`);
    R.push(`${a.x - Math.cos(ang) * g},${a.y - Math.sin(ang) * g * 0.35}`);
    if (i % 2 === 0)
      ties.push(
        <line key={i} x1={a.x + Math.cos(ang) * g * 1.4} y1={a.y + Math.sin(ang) * g * 0.5} x2={a.x - Math.cos(ang) * g * 1.4} y2={a.y - Math.sin(ang) * g * 0.5} stroke={C.tie} strokeWidth={Math.max(2, 26 * a.sc)} />,
      );
  }
  const bed: string[] = [];
  for (let i = 0; i <= N; i++) {
    const a = trackPt(i / N, ox);
    bed.push(`${a.x},${a.y}`);
  }
  return (
    <g>
      <polyline points={bed.join(' ')} fill="none" stroke={C.ballast} strokeWidth={0} />
      {Array.from({ length: N }, (_, i) => {
        const a = trackPt(i / N, ox);
        const b = trackPt((i + 1) / N, ox);
        return <line key={`bd${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.ballast} strokeWidth={400 * a.sc} strokeLinecap="round" />;
      })}
      {ties}
      <polyline points={L.join(' ')} fill="none" stroke={C.rail} strokeWidth={8} />
      <polyline points={R.join(' ')} fill="none" stroke={C.rail} strokeWidth={8} />
    </g>
  );
};

const Canyon: React.FC<{ t: number; warm?: number }> = ({ t, warm = 0 }) => (
  <g>
    <Sky t={t} warm={warm} />
    <Mesas y={620} t={t} />
    <rect x={-400} y={900} width={W + 800} height={1400} fill={C.sand} />
    <path d="M -400 900 Q 300 860 1480 920 L 1480 1000 L -400 1000 Z" fill={C.rock3} opacity={0.5} />
    {/* canyon walls near */}
    <path d="M -400 600 L 120 760 L 60 1300 L 200 2300 L -400 2300 Z" fill={C.rock1} stroke={INK} strokeWidth={6} />
    <path d="M -400 760 L 80 860 L 20 1100 L -400 1150 Z" fill={C.rockDark} opacity={0.35} />
    <path d="M 1480 560 L 980 720 L 1040 1280 L 920 2300 L 1480 2300 Z" fill={C.rock2} stroke={INK} strokeWidth={6} />
    {[0, 1, 2, 3, 4].map((k) => (
      <path key={k} d={`M 1480 ${700 + k * 120} L ${1000 + k * 4} ${760 + k * 120}`} stroke="#f7b26a" strokeWidth={10} opacity={0.5} />
    ))}
  </g>
);

export const Race: React.FC<SceneProps> = ({ t, d, wt }) => {
  // first half: factories; at "mountain" pan to the mountain line
  const tM = wt(12) - 0.2;
  const pan = easeIO(inv(tM, tM + 1.2, t));
  const zoom = lerp(1, 1.12, t / d);
  return (
    <Cam t={t} z={zoom}>
      <g transform={`translate(0,${lerp(-2100, 0, pan)})`}>
        {/* mountain line (upper world) */}
        <g transform="translate(0,0)">
          <Canyon t={t} />
          <Winding />
        </g>
        {/* factories (lower world) */}
        <svg x={-200} y={2100} width={W + 400} height={H} viewBox={`-200 0 ${W + 400} ${H}`} overflow="hidden">
          <Sky t={t} />
          <Mesas y={720} t={t} />
          <rect x={-400} y={1000} width={W + 800} height={1400} fill={C.sand} />
          <g transform={`translate(0,${-lerp(0, 1, pan) * 0})`}>
            <Factory x={250} y={1330} color={C.green} t={t} flag={C.green} />
            <Factory x={830} y={1330} color={C.red} t={t + 0.4} flip flag={C.red} />
          </g>
          <g transform="translate(0,1400)">
            <SideTrack />
          </g>
          {/* versus */}
          <g transform={`translate(540,${1100}) scale(${1 + 0.06 * Math.sin(t * 6)})`}>
            <circle r={70} fill={C.brass} stroke={INK} strokeWidth={7} />
            <text x={0} y={22} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={64} fill={INK}>VS</text>
          </g>
          <Person x={150} y={1650} s={1} expr="smirk" arms="hips" />
          <Person x={930} y={1650} s={1} hat="top" vest="#7b2a2a" expr="smirk" arms="crossed" mustache flip />
        </svg>
      </g>
      {/* trophy pop at "trial" */}
      {(() => {
        const tt = wt(23);
        const k = clamp((t - tt) * 4);
        if (t < tt) return null;
        return (
          <g transform={`translate(540,520) scale(${easeOut(k) * (1 + 0.04 * Math.sin(t * 5))})`}>
            <path d="M -110 -140 L 110 -140 L 90 0 Q 0 70 -90 0 Z" fill={C.brass} stroke={INK} strokeWidth={8} />
            <path d="M -110 -120 Q -180 -100 -120 -30" stroke={INK} strokeWidth={10} fill="none" />
            <path d="M 110 -120 Q 180 -100 120 -30" stroke={INK} strokeWidth={10} fill="none" />
            <rect x={-20} y={30} width={40} height={60} fill={C.brass} stroke={INK} strokeWidth={6} />
            <rect x={-80} y={90} width={160} height={40} rx={6} fill="#6a3b22" stroke={INK} strokeWidth={6} />
            <path d="M -60 -110 L -40 -40" stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={0.6} />
          </g>
        );
      })()}
    </Cam>
  );
};

// ---------- boss in workshop with wheelset on stand ----------
const WheelsetSide: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  // wheelset seen from front (axle across), cones exaggerated
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-300} y={-14} width={600} height={28} fill="#8a8f98" stroke={INK} strokeWidth={5} />
    {[-1, 1].map((sd) => (
      <g key={sd} transform={`translate(${sd * 230},0) scale(${sd},1)`}>
        {/* inside (toward centre) is fatter: flange on inner side */}
        <path d="M -40 -190 L -26 -190 L -26 -165 L 50 -135 L 50 135 L -26 165 L -26 190 L -40 190 Z" fill="#4a4f58" stroke={INK} strokeWidth={6} />
        <path d="M -26 -165 L 50 -135 L 50 -100 L -26 -120 Z" fill="#e8ecf0" opacity={0.6} />
      </g>
    ))}
    <rect x={-60} y={200} width={120} height={160} fill="#4c5563" stroke={INK} strokeWidth={6} />
  </g>
);

export const Boss: React.FC<SceneProps> = ({ t, d, wt }) => {
  const tWalk = 0.2;
  const tPurple = wt(25); // "purple"
  const tSees = wt(11);
  const bx = lerp(1300, 820, easeOut(inv(tWalk, tSees, t)));
  const purple = inv(tPurple - 0.3, tPurple + 0.4, t);
  const walking = t < tSees;
  const zoom = lerp(1, 1.1, t / d) + purple * 0.25;
  return (
    <Cam t={t} z={zoom} x={purple * -280} y={purple * -290} shake={purple * 0.4}>
      <Workshop t={t} />
      <WheelsetSide x={500} y={1100} s={1} />
      <Person x={180} y={1560} s={1.1} expr={purple > 0.5 ? 'shock' : 'happy'} arms="hips" look={1} />
      <Person
        x={bx}
        y={1560}
        s={1.25}
        hat="top"
        vest="#7b2a2a"
        mustache
        flip
        step={walking ? t * 10 : undefined}
        expr={purple > 0.3 ? 'angry' : 'squint'}
        face={mixHex('#fbfbfb', '#8d4fd6', purple)}
        arms={purple > 0.3 ? 'down' : 'crossed'}
        bob={walking ? Math.abs(Math.sin(t * 10)) * -10 : 0}
      />
      {purple > 0.6 &&
        [0, 1].map((i) => {
          const life = ((t * 2 + i * 0.5) % 1 + 1) % 1;
          return <circle key={i} cx={820 + (i ? 70 : -70) + (i ? 1 : -1) * life * 60} cy={1560 - 420 - life * 120} r={20 + life * 40} fill="#fff" opacity={1 - life} />;
        })}
    </Cam>
  );
};

export const Yell: React.FC<SceneProps> = ({ t }) => (
  <Cam t={t} z={2.3} y={-230} shake={1}>
    <Workshop t={t} />
    <Person x={540} y={1560} s={1.4} hat="top" vest="#7b2a2a" mustache expr="yell" face="#8d4fd6" arms="up" />
    {[0, 1, 2].map((i) => {
      const life = ((t * 2.4 + i / 3) % 1 + 1) % 1;
      return <circle key={i} cx={540 + (i - 1) * 90} cy={1560 - 520 - life * 140} r={18 + life * 40} fill="#fff" opacity={1 - life} />;
    })}
  </Cam>
);

export const Wont: React.FC<SceneProps> = ({ t, d }) => (
  <Cam t={t} z={lerp(2.0, 2.2, t / d)} x={40} y={-260}>
    <Workshop t={t} />
    <Person x={500} y={1560} s={1.3} expr="smirk" arms="crossed" look={-1} bob={Math.sin(t * 6) * 3} />
  </Cam>
);

// ---------- straight test track ----------
export const Rival: React.FC<SceneProps> = ({ t, d, wt }) => {
  const tFly = wt(10); // "engine"
  const x = lerp(1500, -600, inv(tFly - 0.6, tFly + 3.6, t));
  const dist = t * 900;
  return (
    <Cam t={t} z={1.05} shake={0.15}>
      <Canyon t={t} />
      <rect x={-400} y={1250} width={W + 800} height={900} fill={C.sand} />
      {/* crowd */}
      {[0, 1, 2, 3].map((i) => (
        <Person key={i} x={120 + i * 110} y={1240} s={0.45} hat={i % 2 ? 'top' : 'cap'} vest={i % 2 ? '#7b2a2a' : '#d07a2a'} expr="grin" arms="up" bob={Math.abs(Math.sin(t * 8 + i)) * -14} />
      ))}
      <g transform="translate(0,1500)">
        <SideTrack offset={0} />
      </g>
      <SpeedLines t={t} opacity={0.5 * inv(tFly - 0.5, tFly, t)} />
      <Loco x={x} y={1500} s={1.2} body={C.red} dark={C.redDark} dist={-dist} t={t} flip />
      {/* stopwatch */}
      <g transform={`translate(830,420) scale(${easeOut(clamp(t * 3))})`}>
        <circle r={110} fill="#fff" stroke={INK} strokeWidth={10} />
        <rect x={-20} y={-150} width={40} height={36} fill={INK} />
        <line x1={0} y1={0} x2={Math.sin(t * 8) * 80} y2={-Math.cos(t * 8) * 80} stroke={C.red} strokeWidth={10} strokeLinecap="round" />
      </g>
    </Cam>
  );
};

export const Wobble: React.FC<SceneProps> = ({ t, d }) => {
  const roll = Math.sin(t * 5) * 7;
  const dx = Math.sin(t * 5) * 40;
  const z = lerp(1, 1.12, t / d);
  return (
    <Cam t={t} z={z}>
      <Canyon t={t} />
      {/* perspective straight track */}
      <polygon points="540,820 560,820 1300,2000 -220,2000" fill={C.ballast} />
      {Array.from({ length: 22 }, (_, i) => {
        const u = ((i + (t * 3) % 1) / 22);
        const y = lerp(830, 2000, u * u);
        const hw = lerp(12, 700, u * u);
        return <rect key={i} x={550 - hw} y={y} width={hw * 2} height={lerp(2, 40, u * u)} fill={C.tie} />;
      })}
      <line x1={545} y1={820} x2={290} y2={2000} stroke={C.rail} strokeWidth={22} />
      <line x1={555} y1={820} x2={810} y2={2000} stroke={C.rail} strokeWidth={22} />
      <LocoFront x={550} y={1560} s={1.05} t={t} roll={roll} dx={dx} />
      {/* driver in cab */}
      <g transform={`translate(${550 + dx * 1.05},${1560}) rotate(${roll},0,-40)`}>
        <Person x={150} y={-520} s={0.55} expr="happy" arms="up" />
      </g>
    </Cam>
  );
};

export const News: React.FC<SceneProps> = ({ t }) => {
  const k = easeOut(clamp(t / 0.6));
  return (
    <Cam t={t} z={1}>
      <rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#3b2a22" />
      {/* readers in the background */}
      {[0, 1, 2].map((i) => (
        <Person key={i} x={180 + i * 360} y={1840} s={1} hat={i === 1 ? 'top' : 'cap'} vest={['#d07a2a', '#7b2a2a', '#2f6fa8'][i]} expr="grin" arms="up" bob={Math.abs(Math.sin(t * 7 + i)) * -16} />
      ))}
      <g transform={`translate(540,860) rotate(${lerp(-540, -4, k)}) scale(${lerp(0.1, 1, k)})`}>
        <rect x={-400} y={-560} width={800} height={1060} fill="#f1e8d2" stroke={INK} strokeWidth={8} />
        <text x={0} y={-460} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={66} fill={INK}>THE DAILY STEAM</text>
        <rect x={-360} y={-430} width={720} height={8} fill={INK} />
        <text x={0} y={-320} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={92} fill={C.redDark}>THE DRUNKEN</text>
        <text x={0} y={-215} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={92} fill={C.redDark}>ENGINE!</text>
        <rect x={-360} y={-170} width={720} height={380} fill="#d9cfb6" stroke={INK} strokeWidth={5} />
        <g transform="translate(0,140) rotate(-8) scale(0.85)">
          <Loco x={0} y={0} s={0.9} dist={0} t={0} smoke={0} />
        </g>
        {[0, 1].map((col) =>
          Array.from({ length: 7 }, (_, r) => (
            <rect key={`${col}-${r}`} x={-360 + col * 380} y={250 + r * 32} width={340 - (r === 6 ? 120 : 0)} height={12} fill="#9a8f7a" />
          )),
        )}
      </g>
    </Cam>
  );
};

export const Mount: React.FC<SceneProps> = ({ t, d }) => {
  const z = lerp(1.0, 1.35, easeIO(t / d));
  const u1 = lerp(0.16, 0.3, t / d);
  const a = trackPt(u1);
  const u2 = lerp(0.07, 0.2, t / d);
  const b = trackPt(u2);
  return (
    <Cam t={t} z={z} y={lerp(0, 200, t / d)}>
      <Canyon t={t} warm={0.25} />
      <Winding />
      <Loco x={a.x} y={a.y} s={a.sc * 1.3} dist={t * 300} t={t} />
      <Loco x={b.x} y={b.y} s={b.sc * 1.3} body={C.red} dark={C.redDark} dist={t * 300} t={t + 0.3} />
    </Cam>
  );
};

// ---------- the physics diagram ----------
const Diagram: React.FC<{ t: number; shift: number; showBig: number; bigP: number; smallP: number }> = ({ t, shift, showBig, bigP, smallP }) => {
  const G = 260; // half gauge
  const R0 = 178.5;
  const k = 0.77; // radius change per px shift
  const dx = shift * 50;
  const rR = R0 + k * dx;
  const rL = R0 - k * dx;
  const tilt = (Math.atan2(rR - rL, 2 * G) * 180) / Math.PI;
  const cy = -(rR + rL) / 2;
  const wheel = (sd: number) => (
    <g transform={`translate(${sd * G},0) scale(${sd},1)`}>
      <path d="M -60 -250 L -44 -250 L -44 -220 L 60 -140 L 60 140 L -44 220 L -44 250 L -60 250 Z" fill="#4a4f58" stroke={INK} strokeWidth={7} />
      <path d="M -44 210 L 60 132 L 60 140 L -44 220 Z" fill="#ffd45a" />
    </g>
  );
  return (
    <g>
      <rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#1e4f86" />
      {/* blueprint grid */}
      {Array.from({ length: 40 }, (_, i) => (
        <g key={i} opacity={0.18}>
          <line x1={-400 + i * 60} y1={-400} x2={-400 + i * 60} y2={H + 400} stroke="#cfe4ff" strokeWidth={2} />
          <line x1={-400} y1={-400 + i * 60} x2={W + 400} y2={-400 + i * 60} stroke="#cfe4ff" strokeWidth={2} />
        </g>
      ))}
      {/* curve direction arrow */}
      <g transform="translate(540,380)" opacity={0.95}>
        <path d="M -260 80 Q 60 -40 260 -170" stroke="#fff" strokeWidth={16} fill="none" strokeDasharray="34 22" strokeDashoffset={-t * 120} />
        <path d="M 260 -170 L 196 -168 L 238 -120 Z" fill="#fff" />
      </g>
      <g transform={`translate(540,1420)`}>
        <FrontRails x={0} y={0} s={1} gauge={G + 10} />
        <g transform={`translate(${dx},${cy}) rotate(${-tilt})`}>
          <rect x={-G - 40} y={-18} width={2 * G + 80} height={36} fill="#9aa0aa" stroke={INK} strokeWidth={6} />
          {wheel(-1)}
          {wheel(1)}
        </g>
        {/* contact highlights */}
        <circle cx={G + 10} cy={-4} r={26} fill="none" stroke={C.brass} strokeWidth={8} opacity={shift > 0.1 ? 1 : 0} />
        <circle cx={-G - 10} cy={-4} r={26} fill="none" stroke={C.brass} strokeWidth={8} opacity={shift > 0.1 ? 1 : 0} />
      </g>
      {/* rolling-size inset */}
      <g opacity={showBig}>
        <g transform={`translate(300,${700}) scale(${lerp(1, 0.75, smallP)})`}>
          <Wheel x={0} y={0} r={120} rot={t * 300} />
        </g>
        <g transform={`translate(780,${700}) scale(${lerp(1, 1.3, bigP)})`}>
          <Wheel x={0} y={0} r={120} rot={t * 300} />
        </g>
        <text x={300} y={900} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={44} fill="#fff">INSIDE</text>
        <text x={780} y={930} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={44} fill="#fff">OUTSIDE</text>
      </g>
    </g>
  );
};

export const Slide: React.FC<SceneProps> = ({ t, wt, d }) => {
  const s = easeIO(inv(wt(5), wt(6) + 0.4, t)); // "slide outward"
  return (
    <Cam t={t} z={lerp(1.15, 1.25, t / d)} y={-140}>
      <Diagram t={t} shift={s} showBig={0} bigP={0} smallP={0} />
    </Cam>
  );
};

/** top-down curve with a train following it */
const TopCurve: React.FC<{ t: number; body: string; dark: string; sparks?: boolean; jitter?: number }> = ({ t, body, dark, sparks, jitter = 0 }) => {
  const cx = 1100;
  const cy = 1150;
  const R = 640;
  const arc = (r: number) => `M ${cx - r} ${cy - 1400} L ${cx - r} ${cy} A ${r} ${r} 0 0 0 ${cx} ${cy + r} L ${cx + 900} ${cy + r}`;
  // train parameter along arc (angle from 180deg to 90deg)
  const pos = (s: number) => {
    // s in px along path, path: straight down then arc then straight right
    const straight = 1400;
    if (s < straight) return { x: cx - R, y: cy - straight + s, a: 90 };
    const arcLen = (Math.PI / 2) * R;
    if (s < straight + arcLen) {
      const th = Math.PI - (s - straight) / R; // from pi down to pi/2
      return { x: cx + Math.cos(th) * R, y: cy + Math.sin(th) * R, a: (th * 180) / Math.PI - 90 + 180 - 180 + 0 };
    }
    return { x: cx + (s - straight - arcLen), y: cy + R, a: 0 };
  };
  const head = 1550 + t * 380;
  return (
    <g>
      <rect x={-400} y={-400} width={W + 800} height={H + 800} fill={C.sand} />
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={rnd(`rk${i}`) * 1080} cy={rnd(`rky${i}`) * 1920} r={10 + rnd(`rkr${i}`) * 30} fill={C.rock2} opacity={0.5} />
      ))}
      <path d={arc(R)} stroke={C.ballast} strokeWidth={260} fill="none" />
      <path d={arc(R)} stroke={C.tie} strokeWidth={200} fill="none" strokeDasharray="22 34" />
      <path d={arc(R - 72)} stroke={C.rail} strokeWidth={18} fill="none" />
      <path d={arc(R + 72)} stroke={C.rail} strokeWidth={18} fill="none" />
      {[0, 1, 2, 3].map((i) => {
        const p = pos(head - i * 250);
        const j = jitter * wob(t * 30 + i, i) * 4;
        // heading angle: derivative
        const p2 = pos(head - i * 250 + 5);
        const ang = (Math.atan2(p2.y - p.y, p2.x - p.x) * 180) / Math.PI;
        return (
          <g key={i} transform={`translate(${p.x},${p.y}) rotate(${ang + j})`}>
            <rect x={-115} y={-95} width={230} height={190} rx={18} fill={i === 0 ? dark : body} stroke={INK} strokeWidth={7} />
            {i === 0 ? (
              <g>
                <rect x={-40} y={-50} width={130} height={100} rx={50} fill={body} stroke={INK} strokeWidth={6} />
                <circle cx={60} cy={0} r={26} fill="#2a2a30" stroke={INK} strokeWidth={5} />
              </g>
            ) : (
              <rect x={-95} y={-75} width={190} height={150} rx={12} fill={mixHex(body, '#ffffff', 0.2)} stroke={INK} strokeWidth={4} />
            )}
          </g>
        );
      })}
      {sparks && (() => {
        const p = pos(head - 60);
        return <Sparks x={p.x + 80} y={p.y + 60} t={t} n={20} dir={30} spread={120} len={260} />;
      })()}
    </g>
  );
};

export const Steer: React.FC<SceneProps> = ({ t, wt, d }) => {
  const tBig = wt(4); // "bigger"
  const tSmall = wt(9); // "smaller"
  const tSteer = wt(13) - 0.15; // "steers"
  if (t < tSteer)
    return (
      <Cam t={t} z={1.05} y={60}>
        <Diagram t={t} shift={1} showBig={clamp((t - 0.05) * 4)} bigP={easeOut(inv(tBig, tBig + 0.5, t))} smallP={easeOut(inv(tSmall, tSmall + 0.5, t))} />
      </Cam>
    );
  const lt = t - tSteer;
  return (
    <Cam t={t} z={lerp(1.0, 1.08, lt / (d - tSteer))}>
      <TopCurve t={lt} body={C.green} dark={C.greenDark} />
    </Cam>
  );
};

export const Luck: React.FC<SceneProps> = ({ t }) => (
  <Cam t={t} z={2.2} y={-250}>
    <Canyon t={t} />
    <Person x={540} y={1560} s={1.35} hat="top" vest="#7b2a2a" mustache expr="squint" arms="crossed" face="#f2ecf6" />
  </Cam>
);

export const Scream: React.FC<SceneProps> = ({ t, d, wt }) => {
  const tClose = wt(13) - 0.1; // "every bend"
  if (t < tClose)
    return (
      <Cam t={t} z={1.05} shake={0.25}>
        <TopCurve t={t} body={C.red} dark={C.redDark} sparks jitter={1} />
      </Cam>
    );
  const lt = t - tClose;
  return (
    <Cam t={t} z={lerp(1.1, 1.2, lt / (d - tClose))} shake={0.6} y={-120}>
      <Canyon t={t} warm={0.4} />
      <rect x={-400} y={1300} width={W + 800} height={900} fill={C.sand} />
      <g transform="translate(0,1500)">
        <SideTrack offset={-t * 900} />
      </g>
      <Loco x={560} y={1500} s={1.5} body={C.red} dark={C.redDark} dist={-t * 900} t={t} flip />
      {[-90, 30, 150].map((wx) => (
        <Sparks key={wx} x={560 - wx * 1.5} y={1500} t={t + wx} n={14} dir={-60} spread={60} len={260} />
      ))}
      <rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#ff6a00" opacity={0.08 + 0.05 * Math.sin(t * 30)} />
    </Cam>
  );
};

export const Climb: React.FC<SceneProps> = ({ t, d, wt }) => {
  const tUp = wt(11); // "climbs"
  const up = easeIO(inv(tUp - 0.3, d, t));
  const rot = t * 500;
  return (
    <Cam t={t} z={lerp(1.0, 1.1, t / d)} shake={0.3 + up * 0.6}>
      <Canyon t={t} warm={0.5} />
      <rect x={-400} y={1300} width={W + 800} height={900} fill={C.sand} />
      <g transform="translate(0,1500) scale(2.2)">
        <SideTrack x0={-200} x1={700} offset={-t * 300} />
      </g>
      <g transform={`translate(${540 + up * 60},${1500 - 330 - up * 170}) rotate(${up * -10})`}>
        <Wheel x={0} y={0} r={330} rot={rot} />
        {/* flange rim, drawn outside the tread */}
        <circle r={352} fill="none" stroke="#2b2d33" strokeWidth={22} strokeDasharray={`${up > 0.05 ? 2200 : 0} 3000`} opacity={0.9} />
      </g>
      <Sparks x={540} y={1500} t={t} n={30} dir={-150} spread={100} len={420} />
      <Sparks x={540} y={1500} t={t + 0.5} n={20} dir={-30} spread={80} len={360} />
      <rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#ff5a00" opacity={0.06 + up * 0.1} />
    </Cam>
  );
};

export const Crash: React.FC<SceneProps> = ({ t, d }) => {
  const off = easeIO(inv(0.3, 1.8, t));
  const boom = inv(1.6, 2.1, t);
  return (
    <Cam t={t} z={lerp(1.0, 1.15, t / d)} shake={boom > 0 ? 1 : 0.4}>
      <Canyon t={t} warm={0.6} />
      <rect x={-400} y={1300} width={W + 800} height={900} fill={C.sand} />
      <g transform="translate(0,1450)">
        <SideTrack />
      </g>
      <Loco x={lerp(700, 180, off)} y={1450 + off * 140} s={1.1} body={C.red} dark={C.redDark} dist={-off * 600} t={t} flip tilt={-off * 38} />
      {/* explosion */}
      {boom > 0 &&
        Array.from({ length: 18 }, (_, i) => {
          const a = rnd(`ex${i}`) * Math.PI * 2;
          const r = (80 + rnd(`exr${i}`) * 260) * easeOut(clamp((t - 1.6) * 1.6));
          const sz = (120 + rnd(`exs${i}`) * 160) * (0.5 + boom);
          return <circle key={i} cx={220 + Math.cos(a) * r} cy={1450 + Math.sin(a) * r * 0.7 - 80} r={sz} fill={['#ffb02e', '#ff7a1a', '#ffe08a', '#e04a12'][i % 4]} opacity={clamp(1.2 - (t - 2.4) * 0.6)} />;
        })}
      {boom > 0 && <rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff4d0" opacity={clamp(1 - (t - 1.6) * 3) * 0.7} />}
    </Cam>
  );
};
