import React from 'react';
import { Chicken, Kid, Shadow } from './chars';
import { CrewHeads } from './ep1';
import { Cam, Ctx, easeInOut, easeOut, hop, lerp, pop, prog, wob, Wash } from './kit';
import { INK, OUT, P } from './palette';
import { Blueprint, Gavel, Plane, TapeRoll, Zzz } from './props';
import { Cloud, Garage, Sky, st as S } from './world';

const SplitGarage: React.FC = () => (
  <g>
    <Garage split door={false} />
    <g transform="translate(330,640) rotate(-4)">
      <Blueprint kind="rocket" s={0.7} />
    </g>
    <g transform="translate(750,640) rotate(4)">
      <Blueprint kind="tank" s={0.7} />
    </g>
  </g>
);

const Chair: React.FC<{ nails?: number }> = ({ nails = 0 }) => (
  <g>
    <rect x={-130} y={-300} width={30} height={300} fill={P.woodS} {...S} />
    <rect x={100} y={-300} width={30} height={300} fill={P.woodS} {...S} />
    <rect x={-140} y={-170} width={280} height={36} rx={6} fill={P.wood} {...S} />
    <rect x={-130} y={-520} width={260} height={200} rx={16} fill={P.wood} {...S} />
    <rect x={-130} y={-340} width={30} height={180} fill={P.woodS} {...S} />
    <rect x={100} y={-340} width={30} height={180} fill={P.woodS} {...S} />
    {nails > 0 &&
      [-115, 115].map((x) => (
        <g key={x} transform={`translate(${x},${-20 - (1 - nails) * 60})`}>
          <rect x={-8} y={-70} width={16} height={80} fill={P.metalS} {...S} strokeWidth={4} />
          <rect x={-26} y={-82} width={52} height={16} rx={4} fill={P.metal} {...S} strokeWidth={4} />
        </g>
      ))}
  </g>
);

export const EP3: Record<string, (c: Ctx) => React.ReactNode> = {
  e3s1: (c) => {
    const { t } = c;
    const rip = easeInOut(prog(t, 0, 0.45));
    return (
      <g>
        <Cam z={lerp(1.08, 1.0, easeOut(t / c.dur))} fy={1080}>
          <SplitGarage />
          <Shadow x={300} y={1680} w={210} />
          <Shadow x={780} y={1680} w={210} />
          <Kid who="max" x={300} y={1680} s={1.25} t={t} expr="angry" beard flip armL={30} armR={30} look={[-1, 0]} />
          <Kid who="leo" x={780} y={1680} s={1.25} t={t} expr="angry" stubble armL={30} armR={30} look={[1, 0]} />
        </Cam>
        {rip < 1 && (
          <g>
            <path d={`M${-rip * 600},0 L${540 - rip * 600},0 L${510 - rip * 600},400 L${560 - rip * 600},800 L${505 - rip * 600},1200 L${555 - rip * 600},1600 L${520 - rip * 600},1920 L${-rip * 600},1920Z`} fill={P.paper} stroke={INK} strokeWidth={OUT} />
            <path d={`M${1080 + rip * 600},0 L${540 + rip * 600},0 L${510 + rip * 600},400 L${560 + rip * 600},800 L${505 + rip * 600},1200 L${555 + rip * 600},1600 L${520 + rip * 600},1920 L${1080 + rip * 600},1920Z`} fill={P.paper} stroke={INK} strokeWidth={OUT} />
          </g>
        )}
      </g>
    );
  },
  e3s2: (c) => {
    const { t } = c;
    const yawn = c.w('boring');
    return (
      <g>
        <Sky top="#8FD3FF" low="#E6F6FF" sunY={300} />
        {[0, 1, 2, 3].map((i) => (
          <Cloud key={i} x={1300 - ((t * 120 + i * 420) % 1700)} y={420 + i * 300} s={0.9} />
        ))}
        <Cam z={1.15} fy={1000}>
          <g transform={`translate(560,${1050 + Math.sin(t * 2) * 10}) scale(0.95)`}>
            <Plane t={t} engine={0.15} patched crew={<CrewHeads t={t} y={-140} expr={t > yawn ? 'yawn' : 'calm'} exprL="sleep" beard />} />
          </g>
        </Cam>
        {Array.from({ length: 8 }, (_, i) => (
          <Cloud key={`l${i}`} x={-80 + i * 180 - ((t * 60) % 180)} y={1520 + (i % 2) * 60} s={1.2} />
        ))}
      </g>
    );
  },
  e3s3: (c) => {
    const { t } = c;
    return (
      <g>
        <Sky top="#8FD3FF" low="#E6F6FF" sun={false} />
        {[0, 1, 2].map((i) => (
          <Cloud key={i} x={1300 - ((t * 100 + i * 600) % 1700)} y={380 + i * 420} s={1.2} />
        ))}
        <Kid who="leo" headOnly x={300} y={1080} s={1.55} t={t} expr="sleep" stubble tilt={18 + Math.sin(t * 2) * 3} />
        <Zzz x={420} y={700} t={t} />
        <Kid who="max" headOnly x={760} y={1060} s={1.55} t={t} expr={c.talk > 0 ? 'calm' : 'yawn'} talk={c.talk} beard look={[-0.3, 0]} tilt={-4} />
        <path d="M-50,1300 L1130,1280 L1130,1950 L-50,1950Z" fill="url(#gWood)" stroke={INK} strokeWidth={OUT} />
        {[1380, 1500].map((y) => (
          <path key={y} d={`M-50,${y} L1130,${y - 14}`} stroke={P.woodS} strokeWidth={6} />
        ))}
      </g>
    );
  },
  e3s4: (c) => {
    const { t } = c;
    const k = pop(t, c.cue('pop') - 0.12, 0.35);
    return (
      <g>
        <Cam z={1.6} fx={330} fy={900}>
          <SplitGarage />
        </Cam>
        <Wash o={0.3} />
        <Kid who="max" x={300} y={2120} s={2.1} t={t} expr="grin" beard armR={150} armL={60} look={[1, -0.6]} />
        <g transform={`translate(${700},${560}) rotate(${-6 + wob(t, c.cue('pop'), 14, 4) * 6}) scale(${k * 1.25})`}>
          <Blueprint kind="rocket" />
        </g>
      </g>
    );
  },
  e3s5: (c) => {
    const { t } = c;
    const k = pop(t, c.cue('pop') - 0.12, 0.35);
    return (
      <g>
        <Cam z={1.6} fx={750} fy={900}>
          <SplitGarage />
        </Cam>
        <Wash o={0.3} />
        <Kid who="leo" x={780} y={2120} s={2.1} t={t} expr="determined" stubble armL={150} armR={60} look={[-1, -0.6]} />
        <g transform={`translate(${380},${560}) rotate(${6 + wob(t, c.cue('pop'), 14, 4) * 6}) scale(${k * 1.25})`}>
          <Blueprint kind="tank" />
        </g>
      </g>
    );
  },
  e3s6: (c) => {
    const { t } = c;
    const sit = c.cue('sit');
    const drop = easeOut(prog(t, 0, sit));
    const nails = easeOut(prog(t, sit + 0.1, sit + 0.35));
    return (
      <Cam z={1.25} fx={720} fy={1250} y={wob(t, sit, 40, 8) * 14}>
        <SplitGarage />
        <Shadow x={760} y={1700} w={220} />
        <g transform="translate(760,1700)">
          <Chair nails={nails} />
        </g>
        <g transform={`translate(0,${lerp(-260, 0, drop)})`}>
          <Kid who="leo" x={760} y={1560} s={1.15} t={t} expr="determined" stubble talk={c.talk} armL={160} armR={160} look={[-0.6, 0]} bob={0} />
        </g>
      </Cam>
    );
  },
  e3s7: (c) => {
    const { t } = c;
    return (
      <g>
        <Sky top="#8FD3FF" low="#DDF3FF" sun={false} />
        <g transform={`translate(760,520) scale(${1 + 0.05 * Math.sin(t * 3)})`}>
          <circle r={190} fill="#F7F3E8" stroke={INK} strokeWidth={OUT} opacity={0.95} />
          <circle cx={-60} cy={-40} r={40} fill="#E2DCCB" />
          <circle cx={50} cy={60} r={30} fill="#E2DCCB" />
          <circle cx={70} cy={-70} r={18} fill="#E2DCCB" />
        </g>
        {/* window frame */}
        <rect x={-40} y={-40} width={1160} height={2000} fill="none" stroke={P.wall} strokeWidth={300} />
        <rect x={110} y={110} width={860} height={1150} fill="none" stroke={INK} strokeWidth={OUT} />
        <path d="M540,110 L540,1260 M110,690 L970,690" stroke={P.wall} strokeWidth={30} />
        <path d="M540,110 L540,1260 M110,690 L970,690" stroke={INK} strokeWidth={4} opacity={0.4} />
        <rect x={-40} y={1260} width={1160} height={700} fill={P.wall} />
        <Kid who="max" x={330} y={1940} s={2.0} t={t} expr={c.talk > 0 ? 'determined' : 'grin'} beard talk={c.talk} armR={150} look={[1, -1]} />
      </g>
    );
  },
  e3s8: (c) => {
    const { t } = c;
    const k = easeInOut(prog(t, 0.15, c.dur - 0.2));
    const y = lerp(-100, 2000, k);
    return (
      <g>
        <rect width={1080} height={1920} fill="#A9B0BE" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M0,${i * 300} L1080,${i * 300} M${i * 300 - 60},0 L${i * 300 - 60},1920`} stroke="#949BAA" strokeWidth={6} />
        ))}
        <rect x={505} y={-100} width={70} height={y + 100} fill={P.tape} stroke={INK} strokeWidth={5} />
        <g transform={`translate(540,${y}) rotate(${y * 0.8})`}>
          <TapeRoll s={1.4} />
        </g>
        {/* the two halves: rocket side / tank side, seen from above */}
        <g transform="translate(250,1400) scale(0.9)">
          <Blueprint kind="rocket" s={0.8} rot={-12} />
        </g>
        <g transform="translate(830,500) scale(0.9)">
          <Blueprint kind="tank" s={0.8} rot={10} />
        </g>
      </g>
    );
  },
  e3s9: (c) => {
    const { t } = c;
    const pull = Math.sin(t * 7) * 30;
    return (
      <Cam z={1.15} fy={1150} x={Math.sin(t * 31) * 5}>
        <SplitGarage />
        <Shadow x={240} y={1700} w={200} />
        <Shadow x={840} y={1700} w={200} />
        <path d={`M${330 + pull},1230 Q540,${1260 + Math.sin(t * 9) * 20} ${750 + pull},1230`} stroke={P.tape} strokeWidth={40} fill="none" />
        <path d={`M${330 + pull},1230 Q540,${1260 + Math.sin(t * 9) * 20} ${750 + pull},1230`} stroke={INK} strokeWidth={4} fill="none" opacity={0.5} />
        <g transform={`translate(${540 + pull},${1250})`}>
          <TapeRoll s={1.0} rot={t * 200} />
        </g>
        <g transform={`rotate(${-8 + pull * 0.1},240,1700)`}>
          <Kid who="max" x={240 + pull} y={1700} s={1.15} t={t} expr="angry" beard armR={80} armL={70} look={[1, 0]} />
        </g>
        <g transform={`rotate(${8 + pull * 0.1},840,1700)`}>
          <Kid who="leo" x={840 + pull} y={1700} s={1.15} t={t} expr="angry" stubble armL={80} armR={70} look={[-1, 0]} />
        </g>
      </Cam>
    );
  },
  e3s10: (c) => {
    const { t } = c;
    const g = c.cue('grab');
    const cx = t < g ? lerp(-260, 540, easeOut(prog(t, 0, g))) : lerp(540, 1450, easeInOut(prog(t, g + 0.15, c.dur)));
    const has = t > g;
    return (
      <Cam z={1.15} fy={1150}>
        <SplitGarage />
        <Kid who="max" x={240} y={1700} s={1.15} t={t} expr={has ? 'shock' : 'angry'} beard armR={has ? 40 : 80} look={[1, 0.5]} />
        <Kid who="leo" x={840} y={1700} s={1.15} t={t} expr={has ? 'shock' : 'angry'} stubble armL={has ? 40 : 80} look={[-1, 0.5]} />
        {!has && (
          <g transform="translate(540,1250)">
            <TapeRoll s={1.0} />
          </g>
        )}
        <Chicken x={cx} y={1800 + hop(t % 0.28, 0, 30, 0.28)} s={0.9} t={t} run={1} mood="smug" flap={Math.abs(Math.sin(t * 14))} peck={t > g - 0.1 && t < g + 0.15 ? 1 : 0} holdWing={has ? <TapeRoll s={0.7} /> : undefined} />
      </Cam>
    );
  },
  e3s11: (c) => {
    const { t } = c;
    const b = c.cue('bang');
    const swing = (t0: number) => (t > t0 - 0.15 && t < t0 + 0.2 ? (t < t0 ? lerp(-50, 40, prog(t, t0 - 0.15, t0)) : 40 - prog(t, t0, t0 + 0.2) * 90) : -50);
    const end = c.dur - 0.2;
    const ang = t > end - 0.2 ? swing(end) : swing(b);
    return (
      <g>
        <rect width={1080} height={1920} fill="#7B3F2A" />
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={i * 190 - 20} y={0} width={140} height={1920} fill="#8C4A32" />
        ))}
        <Cam z={1} y={wob(t, b, 40, 7) * 14 + wob(t, end, 40, 7) * 14}>
          <Chicken x={560} y={1150} s={1.5} t={t} mood="angry" look={[-0.6, 0.2]} />
          <g transform="translate(700,940)">
            <g transform={`rotate(${ang})`}>
              <Gavel s={1.2} />
            </g>
          </g>
          {/* bench */}
          <rect x={80} y={1060} width={920} height={500} rx={10} fill="url(#gWood)" stroke={INK} strokeWidth={OUT} />
          <rect x={60} y={1040} width={960} height={50} rx={10} fill={P.woodS} stroke={INK} strokeWidth={OUT} />
          <rect x={360} y={1180} width={360} height={110} rx={12} fill="#F2C14E" stroke={INK} strokeWidth={OUT} />
          <text x={540} y={1258} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={70} fill={INK}>
            JUDGE
          </text>
          <g transform="translate(250,1000)">
            <TapeRoll s={0.7} />
          </g>
          {[b, end].map((x) =>
            t > x && t < x + 0.4 ? (
              <g key={x}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <path key={i} d={`M${700 + Math.cos(-0.4 - i * 0.55) * (40 + (t - x) * 500)},${1030 + Math.sin(-0.4 - i * 0.55) * (40 + (t - x) * 500)} l${Math.cos(-0.4 - i * 0.55) * 40},${Math.sin(-0.4 - i * 0.55) * 40}`} stroke={P.yellow} strokeWidth={10} strokeLinecap="round" />
                ))}
              </g>
            ) : null,
          )}
        </Cam>
      </g>
    );
  },
  e3s12: (c) => {
    const { t } = c;
    const dec = c.w('decide');
    const confused = t < c.w('So');
    const tick = c.cue('tick');
    const left = Math.max(0, c.dur - tick);
    const ring = clamp01((t - tick) / left);
    const btn = (x: number, label: string, color: string, i: number) => {
      const k = pop(t, c.w(label.toLowerCase() === 'rocket' ? 'Rocket' : 'tank') - 0.05 - (i ? 0 : 0), 0.3);
      const pulse = t > dec ? 1 + Math.sin((t - dec) * 8 + i * Math.PI) * 0.04 : 1;
      return (
        <g transform={`translate(${x},1190) scale(${Math.max(0, k) * pulse})`}>
          <rect x={-215} y={-80} width={430} height={160} rx={36} fill={INK} transform="translate(0,14)" />
          <rect x={-215} y={-80} width={430} height={160} rx={36} fill={color} stroke={INK} strokeWidth={OUT} />
          <text y={30} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={82} fill={P.white} stroke={INK} strokeWidth={8} paintOrder="stroke">
            {label}
          </text>
        </g>
      );
    };
    return (
      <g>
        <defs>
          <radialGradient id="gVote" cx="0.5" cy="0.4" r="0.8">
            <stop offset="0" stopColor="#FFE08A" />
            <stop offset="1" stopColor="#F28B3B" />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#gVote)" />
        <Cam z={lerp(1, 1.06, easeInOut(t / c.dur))} fy={700}>
          <Chicken x={560} y={1010} s={1.7} t={t} mood={confused ? 'shock' : 'smug'} look={confused ? [0.6, 1] : [-1, 0.2]} />
          {confused && (
            <text x={830} y={380} fontFamily="Montserrat" fontWeight={900} fontSize={170} fill={P.white} stroke={INK} strokeWidth={10} paintOrder="stroke" transform={`rotate(${Math.sin(t * 6) * 8},830,330)`}>
              ?
            </text>
          )}
          {t > tick && (
            <g transform="translate(160,300)">
              <circle r={90} fill={P.white} stroke={INK} strokeWidth={OUT} />
              <circle r={64} fill="none" stroke={P.red} strokeWidth={26} strokeDasharray={`${402 * (1 - ring)} 402`} transform="rotate(-90)" />
              <text y={30} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={80} fill={INK}>
                {Math.max(1, Math.ceil(left - (t - tick)))}
              </text>
            </g>
          )}
        </Cam>
        {btn(290, 'ROCKET', '#FF7A2F', 0)}
        {btn(790, 'TANK', '#3FAE5A', 1)}
      </g>
    );
  },
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
