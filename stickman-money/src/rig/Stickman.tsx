import React from 'react';
import { noise } from '../lib/anim';

/** Joint angles in degrees. Limbs: 0 = hanging straight down, + = rotated toward the facing side.
 *  Elbows bend forward (+), knees bend backward (+). lean: torso tilt forward (+). */
export type Pose = {
  lean: number; head: number;
  bs: number; be: number; fs: number; fe: number; // back/front shoulder + elbow
  bh: number; bk: number; fh: number; fk: number; // back/front hip + knee
  y: number; // extra vertical offset of the hip (negative = up)
  sit?: number; // seat height: hip is placed here instead of on the legs
};

export type Face = {
  eyes?: 'open' | 'wide' | 'half' | 'closed' | 'happy' | 'squint';
  brow?: number; // -1 sad/worried ... +1 angry
  browUp?: number; // raise brows (surprise)
  smile?: number; // -1 frown ... 1 grin
  open?: number; // mouth open 0..1
  talk?: boolean;
  tear?: boolean;
  sweat?: boolean;
  look?: [number, number];
  glow?: string; // glowing eyes color (rage)
  dollar?: boolean; // $ eyes (hypnotized by money)
};

export type Look = {
  hair?: 'tuft' | 'slick' | 'ponytail' | 'bun' | 'none';
  hat?: 'cap' | 'trucker' | 'band' | 'wide' | 'kufi' | 'helmet' | 'fedora';
  hairColor?: string; suitColor?: string; beard?: string; moustache?: string; robe?: string; coat?: string;
  capColor?: string;
  body?: string; // colored oval torso (toon style)
  headScale?: number;
  shades?: boolean;
  chain?: boolean;
  glasses?: boolean;
  suit?: boolean;
  tie?: string;
  dress?: string;
  watch?: boolean;
  hoodie?: string;
  ink?: string;
  skin?: string;
};

export const CHAR: Record<string, Look> = {
  sam: { hair: 'tuft' },
  samRich: { hair: 'slick', suit: true, tie: '#b3342b', watch: true },
  samCoat: { hair: 'slick', suit: true },
  leo: { hair: 'none', hat: 'cap' },
  mia: { hair: 'ponytail', dress: '#4e7f86' },
  mom: { hair: 'bun', glasses: true, dress: '#7a5470' },
  suit: { hair: 'slick', suit: true, tie: '#2d2f36' },
  extra: { hair: 'none', ink: '#2b2b2e' },
};

export const P = (p: Partial<Pose> = {}): Pose => ({
  lean: 0, head: 0, bs: -6, be: 8, fs: 6, fe: 10, bh: -4, bk: 4, fh: 4, fk: 4, y: 0, ...p,
});

export const blendPose = (a: Pose, b: Pose, t: number): Pose => {
  const o: any = {};
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const av = a[k] as number | undefined, bv = b[k] as number | undefined;
    if (av === undefined || bv === undefined) o[k] = t < 0.5 ? av : bv;
    else o[k] = av + (bv - av) * t;
  }
  return o as Pose;
};

const UA = 38, FA = 36, TH = 46, SH = 44, TORSO = 72, NECK = 8, R = 26;
const d2r = (d: number) => (d * Math.PI) / 180;
const dir = (a: number): [number, number] => [Math.sin(d2r(a)), Math.cos(d2r(a))];
const add = (p: [number, number], v: [number, number], l: number): [number, number] => [p[0] + v[0] * l, p[1] + v[1] * l];

export type StickProps = {
  x: number; y: number; s?: number; facing?: number; pose: Pose; face?: Face; look?: Look;
  frame: number; seed?: number; rot?: number; opacity?: number;
  frontItem?: React.ReactNode; backItem?: React.ReactNode; frontItemRot?: number; backItemRot?: number;
  shadow?: boolean; hairSwing?: number; tag?: React.ReactNode;
};

export const Stickman: React.FC<StickProps> = ({
  x, y, s = 1, facing = 1, pose, face = {}, look = {}, frame, seed = 0, rot = 0, opacity = 1,
  frontItem, backItem, frontItemRot = 0, backItemRot = 0, shadow = true, hairSwing = 0, tag,
}) => {
  const ink = look.ink ?? '#111214';
  const skin = look.skin ?? '#f4f2ec';
  const legY = (h: number, k: number) => TH * Math.cos(d2r(h)) + SH * Math.cos(d2r(h - k));
  const hipY = pose.sit !== undefined ? -pose.sit + pose.y : -Math.max(legY(pose.bh, pose.bk), legY(pose.fh, pose.fk)) - 5 + pose.y;
  const hip: [number, number] = [0, hipY];
  const neck: [number, number] = [hip[0] + Math.sin(d2r(pose.lean)) * TORSO, hip[1] - Math.cos(d2r(pose.lean)) * TORSO];
  const sh: [number, number] = add(neck, dir(pose.lean + 180), -4);
  const ha = pose.lean + pose.head;
  const hs = look.headScale ?? 1;
  const head: [number, number] = [neck[0] + Math.sin(d2r(ha)) * (NECK + R * hs), neck[1] - Math.cos(d2r(ha)) * (NECK + R * hs)];
  const arm = (sa: number, ea: number) => {
    const el = add(sh, dir(sa), UA);
    const hd = add(el, dir(sa + ea), FA);
    return { el, hd };
  };
  const leg = (h: number, k: number) => {
    const kn = add(hip, dir(h), TH);
    const shinA = h - k;
    const an = add(kn, dir(shinA), SH);
    const fa = d2r(-shinA * 0.45);
    const toe: [number, number] = [an[0] + Math.cos(fa) * 13, an[1] + Math.sin(fa) * 13];
    return { kn, an, toe };
  };
  const ba = arm(pose.bs, pose.be), fa = arm(pose.fs, pose.fe);
  const bl = leg(pose.bh, pose.bk), fl = leg(pose.fh, pose.fk);
  const W = 9;
  const poly = (pts: [number, number][]) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const limb = (a: [number, number], b: [number, number], c: [number, number], col: string, w = W) => (
    <polyline points={poly([a, b, c])} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  );
  const backInk = look.ink ? ink : '#2c2d31';
  const sleeve = look.suit ? look.suitColor ?? '#2f333b' : look.robe ?? look.coat ?? look.hoodie;
  const armWithSleeve = (A: { el: [number, number]; hd: [number, number] }, col: string) => (
    <>
      {limb(sh, A.el, A.hd, col)}
      {sleeve && <line x1={sh[0]} y1={sh[1]} x2={A.el[0]} y2={A.el[1]} stroke={sleeve} strokeWidth={15} strokeLinecap="round" />}
      {sleeve && <line x1={A.el[0]} y1={A.el[1]} x2={A.el[0] + (A.hd[0] - A.el[0]) * 0.7} y2={A.el[1] + (A.hd[1] - A.el[1]) * 0.7} stroke={sleeve} strokeWidth={13} strokeLinecap="round" />}
      <circle cx={A.hd[0]} cy={A.hd[1]} r={6.5} fill={col} />
    </>
  );

  // Torso garment polygon (suit jacket or hoodie)
  const perp: [number, number] = [Math.cos(d2r(pose.lean)), Math.sin(d2r(pose.lean))];
  const garment = (wTop: number, wBot: number, col: string) => {
    const a = add(sh, perp, -wTop), b = add(sh, perp, wTop);
    const hb = add(hip, perp, wBot), ha2 = add(hip, perp, -wBot);
    const lo = add(hb, dir(pose.lean), 6), lo2 = add(ha2, dir(pose.lean), 6);
    return <polygon points={poly([a, b, lo, lo2])} fill={col} stroke={col} strokeWidth={6} strokeLinejoin="round" />;
  };

  // ---- face
  const blink = (frame + seed * 37) % 113 < 4;
  const eyes = blink && face.eyes !== 'closed' ? 'closed' : face.eyes ?? 'open';
  const lk = face.look ?? [0, 0];
  const mouthOpen = face.talk ? 0.15 + 0.55 * Math.abs(noise(frame * 0.55, seed + 3)) : face.open ?? 0;
  const sm = face.smile ?? 0.15;
  const ex = [4, 16];
  const eyeEl = ex.map((cx, i) => {
    const X = cx + lk[0], Y = -3 + lk[1];
    if (eyes === 'closed') return <path key={i} d={`M${X - 4},${Y} Q${X},${Y + 3} ${X + 4},${Y}`} stroke={ink} strokeWidth={2.6} fill="none" strokeLinecap="round" />;
    if (eyes === 'happy') return <path key={i} d={`M${X - 4},${Y + 1} Q${X},${Y - 5} ${X + 4},${Y + 1}`} stroke={ink} strokeWidth={2.8} fill="none" strokeLinecap="round" />;
    if (eyes === 'half') return <g key={i}><circle cx={X} cy={Y + 1} r={3.3} fill={ink} /><line x1={X - 5} y1={Y - 1} x2={X + 5} y2={Y - 1} stroke={ink} strokeWidth={2.6} strokeLinecap="round" /></g>;
    if (eyes === 'squint') return <line key={i} x1={X - 4} y1={Y} x2={X + 4} y2={Y} stroke={ink} strokeWidth={3} strokeLinecap="round" />;
    if (eyes === 'wide') return <g key={i}><circle cx={X} cy={Y} r={5.4} fill="#fff" stroke={ink} strokeWidth={2} /><circle cx={X + lk[0] * 0.3} cy={Y} r={2.3} fill={ink} /></g>;
    return <circle key={i} cx={X} cy={Y} r={3.4} fill={ink} />;
  });
  const br = face.brow ?? 0, bu = (face.browUp ?? 0) * 4;
  const brows = (br !== 0 || bu !== 0) && ex.map((cx, i) => {
    const inner = i === 0 ? 1 : -1; // inner end points toward the other eye
    const yIn = -11 - bu + br * 3.2, yOut = -12 - bu - br * 2;
    const xi = cx + inner * 4.5, xo = cx - inner * 4.5;
    return <line key={i} x1={xo} y1={yOut} x2={xi} y2={yIn} stroke={ink} strokeWidth={2.6} strokeLinecap="round" />;
  });
  const mx = 10 + lk[0] * 0.5, my = 10;
  const mouth = mouthOpen > 0.05
    ? <ellipse cx={mx} cy={my + 1} rx={5 + mouthOpen * 1.5} ry={1.5 + mouthOpen * 6} fill={ink} />
    : <path d={`M${mx - 6},${my - sm * 2} Q${mx},${my + sm * 7} ${mx + 6},${my - sm * 2}`} stroke={ink} strokeWidth={2.6} fill="none" strokeLinecap="round" />;

  const hc = look.hairColor ?? ink;
  const hairEl = (() => {
    switch (look.hair) {
      case 'tuft': return <path d="M-6,-25 l-3,-9 M1,-26 l1,-10 M8,-24 l5,-8" stroke={ink} strokeWidth={4} strokeLinecap="round" />;
      case 'slick': return <path d={`M-24,-8 Q-26,-30 2,-28 Q22,-27 25,-12 Q12,-24 -4,-20 Q-16,-18 -24,-8Z`} fill={hc} stroke={ink} strokeWidth={look.hairColor ? 2.5 : 0} />;
      case 'ponytail': {
        const sw = hairSwing;
        return <g>
          <path d="M-25,-4 Q-24,-29 2,-28 Q20,-27 24,-12 Q8,-22 -10,-18 Q-20,-14 -25,-4Z" fill={ink} />
          <path d={`M-20,-18 Q${-44 - sw * 6},${-6 + sw * 2} ${-36 - sw * 10},${18 - Math.abs(sw) * 3}`} stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" />
        </g>;
      }
      case 'bun': return <g><circle cx={-16} cy={-24} r={10} fill={ink} /><path d="M-25,-5 Q-24,-29 2,-28 Q20,-27 24,-12 Q6,-22 -25,-5Z" fill={ink} /></g>;
      default: return null;
    }
  })();

  const headEl = (
    <g transform={`translate(${head[0]},${head[1]}) rotate(${ha * 0.6}) scale(${hs})`}>
      <circle r={R} fill={skin} stroke={ink} strokeWidth={6} />
      {hairEl}
      {look.hat === 'trucker' && <g><path d="M-26,-6 Q-24,-36 2,-35 Q26,-34 26,-6Z" fill="#f4f2ec" stroke={ink} strokeWidth={4} /><path d="M-26,-6 Q-25,-20 -14,-28 L-10,-6Z" fill={look.capColor ?? '#d23a3a'} /><path d="M18,-9 L46,-6 Q42,-1 22,-2Z" fill={look.capColor ?? '#d23a3a'} stroke={ink} strokeWidth={4} strokeLinejoin="round" /><circle cx={2} cy={-34} r={3} fill={look.capColor ?? '#d23a3a'} /></g>}
      {look.hat === 'cap' && <g><path d="M-26,-6 Q-24,-34 2,-33 Q26,-32 26,-6Z" fill={look.capColor ?? '#35577f'} stroke={ink} strokeWidth={4} /><path d="M18,-9 L44,-6 Q40,-1 22,-2Z" fill={look.capColor ?? '#35577f'} stroke={ink} strokeWidth={4} strokeLinejoin="round" /></g>}
      {look.hat === 'band' && <g><path d="M-26,-13 Q0,-24 26,-13 L26,-5 Q0,-16 -26,-5Z" fill={look.capColor ?? '#f4f2ec'} stroke={ink} strokeWidth={3} /><path d="M-24,-9 L-36,-2 L-30,4 Z" fill={look.capColor ?? '#f4f2ec'} stroke={ink} strokeWidth={3} strokeLinejoin="round" /></g>}
      {look.hat === 'wide' && <g><path d="M-16,-18 Q-14,-42 2,-42 Q18,-42 20,-18Z" fill={look.capColor ?? '#b48a52'} stroke={ink} strokeWidth={4} /><ellipse cx={2} cy={-17} rx={48} ry={8} fill={look.capColor ?? '#b48a52'} stroke={ink} strokeWidth={4} /><path d="M-15,-24 Q2,-21 19,-24" stroke={ink} strokeWidth={4} fill="none" /></g>}
      {look.hat === 'kufi' && <path d="M-24,-10 Q-22,-34 0,-34 Q22,-34 24,-10 Q0,-16 -24,-10Z" fill={look.capColor ?? '#f4f2ec'} stroke={ink} strokeWidth={4} />}
      {look.hat === 'helmet' && <g><path d="M-26,-6 Q-26,-40 2,-40 Q28,-40 28,-6Z" fill={look.capColor ?? '#e8b520'} stroke={ink} strokeWidth={4} /><path d="M-38,-4 L32,-4 L28,2 L-34,4Z" fill={look.capColor ?? '#e8b520'} stroke={ink} strokeWidth={4} strokeLinejoin="round" /><path d="M2,-40 L2,-8" stroke={ink} strokeWidth={3} /></g>}
      {look.hat === 'fedora' && <g><path d="M-18,-16 Q-18,-40 2,-38 Q20,-40 20,-16Z" fill={look.capColor ?? '#3a3330'} stroke={ink} strokeWidth={4} /><ellipse cx={1} cy={-15} rx={36} ry={6} fill={look.capColor ?? '#3a3330'} stroke={ink} strokeWidth={4} /><rect x={-17} y={-22} width={37} height={5} fill="#1a1a1a" /></g>}
      {look.beard && <path d="M-14,6 Q-12,30 8,30 Q26,28 25,4 Q18,14 8,14 Q-4,14 -14,6Z" fill={look.beard} stroke={ink} strokeWidth={3} strokeLinejoin="round" />}
      {look.moustache && <path d="M2,6 Q10,2 18,6 Q22,10 17,10 Q10,7 3,10 Q-2,10 2,6Z" fill={look.moustache} stroke={ink} strokeWidth={2} />}
      {face.dollar ? ex.map((cx, i) => <g key={i}><circle cx={cx} cy={-3} r={7.5} fill="#fff6c8" stroke={ink} strokeWidth={2} /><text x={cx} y={2} fontSize={12} textAnchor="middle" fontWeight={900} fontFamily="Montserrat, Arial" fill="#3d8a3a">$</text></g>)
        : face.glow ? ex.map((cx, i) => <g key={i}><circle cx={cx} cy={-3} r={11} fill={face.glow} opacity={0.35} /><circle cx={cx} cy={-3} r={5.5} fill={face.glow} stroke={ink} strokeWidth={1.5} /><circle cx={cx} cy={-3} r={2} fill="#fff" /></g>)
        : eyeEl}
      {brows}
      {look.shades && <g><path d="M-5,-9 L12,-9 L10,2 Q3,5 -3,1Z M14,-9 L28,-9 L26,1 Q20,4 15,1Z" fill="#141518" stroke={ink} strokeWidth={2} /><line x1={-5} y1={-8} x2={-24} y2={-10} stroke={ink} strokeWidth={2.5} /><path d="M-1,-7 L4,-7" stroke="#fff" strokeWidth={2} opacity={0.7} /></g>}
      {look.glasses && <g fill="none" stroke={ink} strokeWidth={2}><circle cx={4} cy={-3} r={7} /><circle cx={17} cy={-3} r={7} /><line x1={11} y1={-3} x2={10} y2={-3} /><line x1={-3} y1={-4} x2={-20} y2={-6} /></g>}
      {mouth}
      {face.tear && <path d="M4,4 q-3,6 0,9 q3,-3 0,-9Z" fill="#7fb2d9" />}
      {face.sweat && <path d="M-22,-14 q-4,7 0,10 q4,-3 0,-10Z" fill="#9cc7e6" />}
    </g>
  );

  const dress = look.dress && (() => {
    const w0 = add(hip, perp, -10), w1 = add(hip, perp, 10);
    const hemL = add(add(hip, dir(pose.bh - 8), TH * 0.95), perp, -6), hemR = add(add(hip, dir(pose.fh + 8), TH * 0.95), perp, 6);
    const up = add(hip, dir(pose.lean + 180), 26);
    return <polygon points={poly([add(up, perp, -9), add(up, perp, 9), w1, hemR, hemL, w0])} fill={look.dress} stroke={ink} strokeWidth={4} strokeLinejoin="round" />;
  })();

  return (
    <g transform={`translate(${x},${y}) scale(${s * facing},${s})`} opacity={opacity}>
      {shadow && pose.sit === undefined && <ellipse cx={0} cy={2} rx={34} ry={6} fill="#000" opacity={0.14} />}
      <g transform={`rotate(${rot},0,${hipY})`}>
        {backItem && <g transform={`translate(${ba.hd[0]},${ba.hd[1]}) rotate(${backItemRot})`}>{backItem}</g>}
        {armWithSleeve(ba, backInk)}
        {limb(hip, bl.kn, bl.an, backInk)}
        <line x1={bl.an[0]} y1={bl.an[1]} x2={bl.toe[0]} y2={bl.toe[1]} stroke={backInk} strokeWidth={8} strokeLinecap="round" />
        {limb(hip, fl.kn, fl.an, ink)}
        <line x1={fl.an[0]} y1={fl.an[1]} x2={fl.toe[0]} y2={fl.toe[1]} stroke={ink} strokeWidth={8} strokeLinecap="round" />
        <line x1={hip[0]} y1={hip[1]} x2={neck[0]} y2={neck[1]} stroke={ink} strokeWidth={W + 1} strokeLinecap="round" />
        {look.body && (() => {
          const cx = (hip[0] + neck[0]) / 2, cy = (hip[1] + neck[1]) / 2 + 4;
          return <ellipse cx={cx} cy={cy} rx={21} ry={41} transform={`rotate(${pose.lean},${cx},${cy})`} fill={look.body} stroke={ink} strokeWidth={5} />;
        })()}
        {look.chain && <path d={`M${sh[0] - 10},${sh[1] + 4} Q${sh[0]},${sh[1] + 26} ${sh[0] + 10},${sh[1] + 4}`} stroke="#e0b32e" strokeWidth={4} fill="none" />}
        {look.hoodie && garment(15, 13, look.hoodie)}
        {look.suit && garment(12, 10, look.suitColor ?? '#2f333b')}
        {(look.robe || look.coat) && (() => {
          const col = (look.robe ?? look.coat)!; const len = look.robe ? TH + SH * 0.8 : TH * 0.9;
          const a = add(sh, perp, -15), b = add(sh, perp, 15);
          const hemR = add(add(hip, dir(Math.max(pose.fh, pose.bh) * 0.5 + 6), len), perp, 10), hemL = add(add(hip, dir(Math.min(pose.fh, pose.bh) * 0.5 - 6), len), perp, -10);
          return <polygon points={poly([a, b, add(hip, perp, 14), hemR, hemL, add(hip, perp, -14)])} fill={col} stroke={ink} strokeWidth={4} strokeLinejoin="round" />;
        })()}
        {look.suit && (() => {
          const c = add(sh, dir(pose.lean), 2);
          const v = add(sh, dir(pose.lean), 30);
          return <g>
            <polygon points={poly([add(c, perp, -8), add(c, perp, 8), v])} fill="#f1f0ec" />
            {look.tie && <polygon points={poly([add(c, perp, -2.5), add(c, perp, 2.5), add(add(sh, dir(pose.lean), 34), perp, 3), add(sh, dir(pose.lean), 40), add(add(sh, dir(pose.lean), 34), perp, -3)])} fill={look.tie} />}
          </g>;
        })()}
        {dress}
        {headEl}
        {armWithSleeve(fa, ink)}
        {look.watch && <circle cx={fa.el[0] + (fa.hd[0] - fa.el[0]) * 0.8} cy={fa.el[1] + (fa.hd[1] - fa.el[1]) * 0.8} r={5} fill="#d9a72b" stroke={ink} strokeWidth={2} />}
        {frontItem && <g transform={`translate(${fa.hd[0]},${fa.hd[1]}) rotate(${frontItemRot})`}>{frontItem}</g>}
        {tag && <g transform={`translate(${head[0]},${head[1] - 70}) scale(${Math.sign(facing) || 1},1)`}>{tag}</g>}
      </g>
    </g>
  );
};
