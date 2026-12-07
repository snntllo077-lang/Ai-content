import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { tw, ease, easeOut, easeIn, back, noise, rand } from '../lib/anim';
import { Stickman, Look, Face } from '../rig/Stickman';
import { FONT } from '../world/World';

/** ODD REASON shorts kit: 1080x1920 shared building blocks (channel bible: toon characters in lit "3D-ish" sets,
 *  mustard Why-tag #F2B632 that flips ? -> !, Montserrat captions at ~68% height, mustard key words). */
export const W = 1080, H = 1920;
export const INK = '#1A1A1E';
export const MUSTARD = '#F2B632';
export const TEAL = '#14505C';
export { tw, ease, easeOut, easeIn, back, noise, rand, FONT };

// ------------------------------------------------------------------ timing
type Word = { w: string; t0: number; t1: number };
type Ln = { text: string; t0: number; t1: number; words: Word[] };
export type TLData = { duration: number; lines: Ln[] };
export type Spec = { cuts: [number, number][]; tag?: [number, number][]; highlight?: string; tag_dt?: [number, number] };

export const clock = (tl: TLData, spec: Spec) => {
  const FR = Math.round(tl.duration * 30);
  const Wd = (i: number, k = 0) => Math.round(tl.lines[i].words[Math.min(k, tl.lines[i].words.length - 1)].t0 * 30);
  const L = (i: number) => Math.round(tl.lines[i].t0 * 30);
  const E = (i: number) => Math.round(tl.lines[i].t1 * 30);
  const at = (a: [number, number]) => Wd(a[0], a[1]);
  const cutF = spec.cuts.map((c, i) => (i === 0 ? 0 : at(c)));
  const tagF = (spec.tag ?? []).map((t, i) => at(t) + Math.round(((spec.tag_dt ?? [0, 0])[i] ?? 0) * 30));
  return { FR, L, E, Wd, at, cutF, tagF };
};

/** Run shot i of a list whose start frames come from the JSON cuts. */
export const runShots = (f: number, starts: number[], fns: ((lf: number, len: number) => JSX.Element)[], end: number) => {
  let i = 0;
  for (let k = 0; k < starts.length; k++) if (f >= starts[k]) i = k;
  const s = starts[i], e = i + 1 < starts.length ? starts[i + 1] : end;
  return fns[Math.min(i, fns.length - 1)](f - s, e - s);
};

// ------------------------------------------------------------------ stage
export const Svg: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = '#000' }) => (
  <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ position: 'absolute', inset: 0, background: bg }}>{children}</svg>
);
export const Cam: React.FC<{ z?: number; x?: number; y?: number; r?: number; sh?: number; f?: number; children: React.ReactNode }> = ({ z = 1, x = 540, y = 960, r = 0, sh = 0, f = 0, children }) => (
  <g transform={`translate(${540 + noise(f * 0.8, 1) * sh},${960 + noise(f * 0.8, 7) * sh}) rotate(${r}) scale(${z}) translate(${-x},${-y})`}>{children}</g>
);
export type GradeKind = 'day' | 'warm' | 'dusk' | 'night' | 'cold' | 'fire' | 'interior' | 'gold' | 'desat';
export const Grade: React.FC<{ kind: GradeKind; v?: number }> = ({ kind, v = 1 }) => {
  const g = {
    day: ['#fff5d6', 0.06, 0.35], warm: ['#ffb54a', 0.12, 0.42], dusk: ['#ff7a4a', 0.16, 0.55], night: ['#0a1430', 0.25, 0.8],
    cold: ['#7fb4ff', 0.16, 0.5], fire: ['#ff6a1a', 0.18, 0.6], interior: ['#ffcf8a', 0.08, 0.5], gold: ['#ffc861', 0.16, 0.45], desat: ['#808080', 0.35, 0.6],
  }[kind] as [string, number, number];
  return (
    <g pointerEvents="none">
      <defs><radialGradient id={`vig${kind}`} cx="50%" cy="46%" r="75%"><stop offset="0.5" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={g[2] * v} /></radialGradient></defs>
      <rect width={W} height={H} fill={g[0]} opacity={g[1] * v} style={{ mixBlendMode: kind === 'desat' ? ('saturation' as any) : ('soft-light' as any) }} />
      <rect width={W} height={H} fill={`url(#vig${kind})`} />
    </g>
  );
};
let gid = 0;
export const Glow: React.FC<{ x: number; y: number; r: number; o?: number; color?: string; id?: string }> = ({ x, y, r, o = 0.5, color = '#ffb347', id }) => {
  const k = id ?? `g${Math.round(x)}_${Math.round(y)}_${Math.round(r)}_${color.replace('#', '')}`;
  return (
    <g opacity={o} style={{ mixBlendMode: 'screen' as any }}>
      <defs><radialGradient id={k}><stop offset="0" stopColor={color} stopOpacity={0.95} /><stop offset="0.35" stopColor={color} stopOpacity={0.35} /><stop offset="1" stopColor={color} stopOpacity={0} /></radialGradient></defs>
      <circle cx={x} cy={y} r={r} fill={`url(#${k})`} />
    </g>
  );
};
export const pop = (f: number, f0: number, len = 10) => tw(f, f0, f0 + len, 0, 1, back);

/** Vertical gradient sky + optional sun disc. */
export const Sky: React.FC<{ id: string; top: string; bot: string; hz?: number; sun?: [number, number, number?]; sunColor?: string }> = ({ id, top, bot, hz = 1000, sun, sunColor = '#fff3c4' }) => (
  <g>
    <defs><linearGradient id={`sk${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset={hz / H} stopColor={bot} /></linearGradient></defs>
    <rect x={-400} y={-800} width={W + 800} height={H + 1600} fill={`url(#sk${id})`} />
    {sun && <><Glow x={sun[0]} y={sun[1]} r={(sun[2] ?? 90) * 5} o={0.7} color={sunColor} id={`sg${id}`} /><circle cx={sun[0]} cy={sun[1]} r={sun[2] ?? 90} fill={sunColor} /></>}
  </g>
);
/** Ground plane from horizon down (gradient = fake depth). */
export const Ground: React.FC<{ id: string; hz: number; near: string; far: string; x0?: number; x1?: number }> = ({ id, hz, near, far, x0 = -600, x1 = W + 600 }) => (
  <g>
    <defs><linearGradient id={`gr${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={far} /><stop offset="1" stopColor={near} /></linearGradient></defs>
    <rect x={x0} y={hz} width={x1 - x0} height={H * 2} fill={`url(#gr${id})`} />
  </g>
);
/** Soft atmospheric haze band (depth). */
export const Haze: React.FC<{ y: number; h?: number; color?: string; o?: number }> = ({ y, h = 300, color = '#fff', o = 0.35 }) => {
  const k = `hz${Math.round(y)}${color.replace('#', '')}`;
  return (
    <g opacity={o}>
      <defs><linearGradient id={k} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0} /><stop offset="0.5" stopColor={color} stopOpacity={1} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient></defs>
      <rect x={-600} y={y - h / 2} width={W + 1200} height={h} fill={`url(#${k})`} />
    </g>
  );
};
/** Layered silhouette ridge (mountains / hills / dunes). */
export const Ridge: React.FC<{ y: number; amp?: number; color: string; seed?: number; freq?: number; x0?: number; x1?: number }> = ({ y, amp = 120, color, seed = 1, freq = 1, x0 = -600, x1 = W + 600 }) => {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += 30) pts.push(`${x},${(y - Math.abs(noise((x / 400) * freq, seed)) * amp - noise((x / 130) * freq, seed + 3) * amp * 0.15).toFixed(1)}`);
  return <polygon points={`${x0},${H * 2} ${pts.join(' ')} ${x1},${H * 2}`} fill={color} />;
};
/** Drifting motes: dust, embers, snow, ash, sparkles. */
export const Motes: React.FC<{ f: number; n?: number; color?: string; seed?: number; rise?: number; drift?: number; r?: [number, number]; o?: number; area?: [number, number, number, number] }> = ({ f, n = 30, color = '#fff6d0', seed = 1, rise = 0.6, drift = 0.3, r = [2, 5], o = 0.7, area = [0, 0, W, H] }) => (
  <g opacity={o}>
    {Array.from({ length: n }).map((_, i) => {
      const [ax, ay, aw, ah] = area;
      const y = ay + ((((rand(i, seed) * ah - f * rise * (0.5 + rand(i, seed + 1))) % ah) + ah) % ah);
      const x = ax + ((rand(i, seed + 2) * aw + f * drift + noise(f / 40 + i, seed) * 30) % aw + aw) % aw;
      return <circle key={i} cx={x} cy={y} r={r[0] + rand(i, seed + 3) * (r[1] - r[0])} fill={color} opacity={0.4 + 0.6 * Math.abs(Math.sin(f / 9 + i))} />;
    })}
  </g>
);
export const RainFx: React.FC<{ f: number; n?: number; o?: number; ang?: number }> = ({ f, n = 120, o = 0.5, ang = 10 }) => (
  <g opacity={o} stroke="#cfe3ff" strokeWidth={3} strokeLinecap="round">
    {Array.from({ length: n }).map((_, i) => {
      const y = ((rand(i, 3) * 2200 + f * 60) % 2200) - 200, x = (rand(i, 5) * 1400 - 150 + y * Math.tan((ang * Math.PI) / 180) * 0.3) % 1300;
      return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 60} />;
    })}
  </g>
);
/** Flames: stacked teardrops flickering. */
export const Flames: React.FC<{ x: number; y: number; w: number; h: number; f: number; seed?: number; n?: number; o?: number }> = ({ x, y, w, h, f, seed = 1, n = 7, o = 1 }) => (
  <g transform={`translate(${x},${y})`} opacity={o} style={{ mixBlendMode: 'screen' as any }}>
    <Glow x={0} y={-h * 0.4} r={Math.max(w, h) * 0.9} o={0.6} color="#ff8a2a" id={`fg${seed}`} />
    {[['#ff5a1a', 1], ['#ffa41f', 0.75], ['#ffe27a', 0.45]].map(([col, k], li) => (
      <g key={li}>{Array.from({ length: n }).map((_, i) => {
        const px = (i / (n - 1) - 0.5) * w * 0.8 * (k as number);
        const hh = h * (k as number) * (0.55 + 0.45 * Math.abs(noise(f / 5 + i * 1.7, seed + li))) * (1 - Math.abs(i / (n - 1) - 0.5) * 0.8);
        const ww = (w / n) * 1.6 * (k as number);
        const sway = noise(f / 7 + i, seed + 9) * ww * 0.6;
        return <path key={i} d={`M${px - ww},0 Q${px - ww * 0.8},${-hh * 0.5} ${px + sway},${-hh} Q${px + ww * 0.8},${-hh * 0.5} ${px + ww},0Z`} fill={col as string} />;
      })}</g>
    ))}
  </g>
);
/** Puffs of smoke / steam rising. */
export const Smoke: React.FC<{ x: number; y: number; f: number; n?: number; color?: string; o?: number; spread?: number; rise?: number; size?: number; seed?: number }> = ({ x, y, f, n = 10, color = '#d9d9d9', o = 0.5, spread = 80, rise = 3, size = 60, seed = 2 }) => (
  <g opacity={o}>
    {Array.from({ length: n }).map((_, i) => {
      const life = 60 + rand(i, seed) * 40, t = ((f + rand(i, seed + 1) * life) % life) / life;
      return <circle key={i} cx={x + noise(f / 30 + i, seed) * spread + (rand(i, seed + 2) - 0.5) * spread} cy={y - t * life * rise} r={size * (0.4 + t)} fill={color} opacity={(1 - t) * 0.8} />;
    })}
  </g>
);

// ------------------------------------------------------------------ characters
export const Toon: React.FC<{ f: number; x: number; y: number; s?: number; pose: any; face?: Face; look: Look; facing?: number; rot?: number; front?: React.ReactNode; back?: React.ReactNode; frontRot?: number; seed?: number; opacity?: number }> = ({ f, x, y, s = 2.6, pose, face = {}, look, facing = 1, rot = 0, front, back, frontRot = 0, seed = 1, opacity = 1 }) => (
  <Stickman x={x} y={y} s={s} pose={pose} face={face} look={{ headScale: 1.4, ...look }} facing={facing} frame={f} seed={seed} rot={rot} frontItem={front} backItem={back} frontItemRot={frontRot} opacity={opacity} />
);

// ------------------------------------------------------------------ overlays (HTML)
const parseKeys = (t: string) => t.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p, i) =>
  p.startsWith('**') ? <span key={i} style={{ color: MUSTARD }}>{p.slice(2, -2)}</span> : <span key={i}>{p}</span>);

/** Big on-screen text (storyboard "on-screen text"). **word** = mustard. */
export const TopText: React.FC<{ f: number; f0: number; f1?: number; text: string; y?: number; size?: number; sub?: string }> = ({ f, f0, f1 = 1e9, text, y = 250, size = 78, sub }) => {
  if (f < f0 || f > f1) return null;
  const k = tw(f, f0, f0 + 8, 0.6, 1, back), o = Math.min(tw(f, f0, f0 + 4, 0, 1), tw(f, f1 - 5, f1, 1, 0));
  return (
    <div style={{ position: 'absolute', top: y, left: 60, right: 60, textAlign: 'center', transform: `scale(${k})`, opacity: o }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.05, color: '#fff', WebkitTextStroke: `${Math.round(size / 7)}px #000`, paintOrder: 'stroke fill', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: 1 }}>{parseKeys(text)}</div>
      {sub && <div style={{ marginTop: 14, fontFamily: FONT, fontWeight: 700, fontSize: 36, color: '#fff', WebkitTextStroke: '7px #000', paintOrder: 'stroke fill' }}>{sub}</div>}
    </div>
  );
};
/** Small honesty chip ("Illustration" / "Stylized depiction"). */
export const Chip: React.FC<{ f: number; f0: number; f1: number; text: string }> = ({ f, f0, f1, text }) => {
  if (f < f0 || f > f1) return null;
  return <div style={{ position: 'absolute', left: 40, top: 150, padding: '8px 16px', borderRadius: 10, background: 'rgba(0,0,0,0.55)', color: '#fff', fontFamily: FONT, fontWeight: 600, fontSize: 26, opacity: Math.min(tw(f, f0, f0 + 6, 0, 1), tw(f, f1 - 6, f1, 1, 0)) }}>{text}</div>;
};

/** The signature Why-tag: mustard badge, "?" until the reveal, then flips to "!". */
export const WhyTag: React.FC<{ f: number; appear: number; flip?: number; x?: number; y?: number }> = ({ f, appear, flip = 1e9, x = 905, y = 175 }) => {
  if (f < appear) return null;
  const inK = tw(f, appear, appear + 9, 0, 1, back);
  const flipping = f >= flip && f < flip + 10;
  const sx = flipping ? Math.abs(Math.cos(((f - flip) / 10) * Math.PI)) : 1;
  const ch = f >= flip + 5 ? '!' : '?';
  const bob = Math.sin(f / 9) * 4;
  const burst = f >= flip + 5 ? tw(f, flip + 5, flip + 18, 0, 1, easeOut) : 0;
  return (
    <svg style={{ position: 'absolute', left: x - 110, top: y - 110 + bob }} width={220} height={220} viewBox="-110 -110 220 220">
      {burst > 0 && burst < 1 && Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return <line key={i} x1={Math.cos(a) * (60 + burst * 20)} y1={Math.sin(a) * (60 + burst * 20)} x2={Math.cos(a) * (70 + burst * 40)} y2={Math.sin(a) * (70 + burst * 40)} stroke={MUSTARD} strokeWidth={8} strokeLinecap="round" opacity={1 - burst} />;
      })}
      <g transform={`rotate(-8) scale(${inK * sx},${inK})`}>
        <rect x={-62} y={-62} width={124} height={124} rx={28} fill={MUSTARD} stroke="#000" strokeWidth={8} />
        <rect x={-50} y={-52} width={100} height={18} rx={9} fill="#fff" opacity={0.3} />
        <text y={34} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={100} fill="#000">{ch}</text>
      </g>
    </svg>
  );
};
/** Tag Wipe transition: a mustard band sweeps diagonally across the frame. */
export const TagWipe: React.FC<{ f: number; at: number }> = ({ f, at }) => {
  const t = (f - at + 7) / 14;
  if (t < 0 || t > 1) return null;
  const x = -1600 + t * 3400;
  return (
    <svg style={{ position: 'absolute', inset: 0 }} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <g transform={`translate(${x},0) rotate(-18,540,960)`}>
        <rect x={0} y={-800} width={900} height={3600} fill={MUSTARD} />
        <rect x={-40} y={-800} width={30} height={3600} fill="#000" />
        <rect x={910} y={-800} width={30} height={3600} fill="#000" />
      </g>
    </svg>
  );
};
export const Flash: React.FC<{ f: number; at: number; len?: number; color?: string }> = ({ f, at, len = 6, color = '#fff' }) => {
  const o = f >= at && f < at + len ? 1 - (f - at) / len : 0;
  return o > 0 ? <AbsoluteFill style={{ background: color, opacity: o }} /> : null;
};

/** Karaoke captions (1–2 words), mustard for highlighted words. */
export const Captions: React.FC<{ f: number; tl: TLData; hl?: string; y?: number }> = ({ f, tl, hl, y = 1290 }) => {
  const chunks = React.useMemo(() => {
    const out: { text: string; t0: number; t1: number }[] = [];
    for (const ln of tl.lines) {
      const ws = ln.words; let i = 0;
      while (i < ws.length) {
        const a = ws[i], b = ws[i + 1];
        const join = b && (a.w.replace(/[^A-Za-z0-9']/g, '').length <= 3 || b.w.replace(/[^A-Za-z0-9']/g, '').length <= 2) && !/[,.!?:]$/.test(a.w);
        const words = join ? [a, b] : [a];
        out.push({ text: words.map((w) => w.w).join(' '), t0: Math.round(words[0].t0 * 30), t1: Math.round(words[words.length - 1].t1 * 30) });
        i += words.length;
      }
    }
    for (let k = 0; k < out.length - 1; k++) out[k].t1 = Math.min(out[k + 1].t0, out[k].t1 + 8);
    return out;
  }, [tl]);
  const re = React.useMemo(() => (hl ? new RegExp(`^(${hl})\\b`, 'i') : null), [hl]);
  const c = chunks.find((k) => f >= k.t0 && f < k.t1);
  if (!c) return null;
  const k = tw(f, c.t0, c.t0 + 5, 0.75, 1, back);
  const words = c.text.split(' ');
  const clean = (w: string) => w.replace(/\.\.\.$/, '…').replace(/[.,:;]+$/, '');
  return (
    <div style={{ position: 'absolute', top: y, width: '100%', textAlign: 'center', transform: `scale(${k})`, fontFamily: FONT, fontWeight: 800, fontSize: 92, letterSpacing: 1, WebkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.55)', textTransform: 'uppercase' }}>
      {words.map((w, i) => <span key={i} style={{ color: re && re.test(w.replace(/^[^A-Za-z0-9]+/, '')) ? MUSTARD : '#fff' }}>{clean(w)}{i < words.length - 1 ? ' ' : ''}</span>)}
    </div>
  );
};

/** Standard wrapper: shots + captions + Why-tag + Tag Wipe + mix. */
export const Short: React.FC<{ f: number; vid: string; tl: TLData; spec: Spec; children: React.ReactNode; wipe?: boolean; captions?: boolean }> = ({ f, vid, tl, spec, children, wipe = true, captions = true }) => {
  const c = clock(tl, spec);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {children}
      {captions && <Captions f={f} tl={tl} hl={spec.highlight} />}
      {c.tagF.length > 0 && <WhyTag f={f} appear={c.tagF[0]} flip={c.tagF[1]} />}
      {wipe && c.tagF.length > 1 && <TagWipe f={f} at={c.tagF[1]} />}
      <Audio src={staticFile(`odd/${vid}/mix.wav`)} />
    </AbsoluteFill>
  );
};
