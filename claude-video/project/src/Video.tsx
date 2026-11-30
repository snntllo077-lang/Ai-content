import React from 'react';
import { loadFont } from '@remotion/fonts';
import {
  AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import TL from './timeline.json';

export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const durationInFrames = Math.ceil(TL.total * FPS);

// ---------- fonts (Montserrat, full Cyrillic) ----------
const RANGES: Record<string, string> = {
  cyrillic: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
  'cyrillic-ext': 'U+0460-052F, U+1C80-1C88, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F',
  latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
  'latin-ext': 'U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
};
const FONT = 'Montserrat';
for (const [subset, unicodeRange] of Object.entries(RANGES)) {
  for (const weight of ['800', '900']) {
    loadFont({ family: FONT, url: staticFile(`fonts/montserrat-${subset}-${weight}-normal.woff2`), weight, unicodeRange, format: 'woff2' });
  }
}
for (const weight of ['800', '900']) {
  loadFont({ family: FONT, url: staticFile('fonts/montserrat-symbols.woff2'), weight, unicodeRange: 'U+00BD, U+00D7, U+2248', format: 'woff2' });
}

// ---------- palette ----------
const C = {
  leo: '#FF8A1F',
  kai: '#F6E6CC',
  blue: '#19D3FF',
  ink: '#0B0A14',
};

type Word = { w: string; t0: number; t1: number };
type Tag = { big: string; small: string; t: number };
type Line = { i: number; speaker: 'kai' | 'leo'; cue: string; start: number; end: number; words: Word[]; tag: Tag | null };
const LINES = TL.lines as unknown as Line[];

// ---------- helpers ----------
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const lineAt = (t: number): Line | null => LINES.find((l) => t >= l.start && t <= l.end) ?? null;
const lastLineBefore = (t: number): Line => [...LINES].reverse().find((l) => t >= l.start - 0.2) ?? LINES[0];

// ---------- stage layout (stage coords = 1080x1920 at zoom 1) ----------
const FEET_Y = 1500;
const LEO = { x: 300, h: 490, src: 'chars/leo.png', iw: 350, ih: 460 };
const KAI = { x: 772, h: 900, src: 'chars/kai.png', iw: 420, ih: 853 };

// ---------- camera: one shot per line ----------
type Shot = { z: number; fx: number; fy: number };
const SHOTS: Shot[] = [
  { z: 1.38, fx: 760, fy: 820 },  // 0 hook: close on Kai
  { z: 1.0, fx: 540, fy: 960 },   // 1 Leo: wide, sky for the tag
  { z: 1.16, fx: 700, fy: 1080 }, // 2 Kai
  { z: 1.06, fx: 420, fy: 1040 }, // 3 Leo (tag)
  { z: 1.12, fx: 700, fy: 1060 }, // 4 Kai
  { z: 1.0, fx: 540, fy: 900 },   // 5 Leo: tilt up, "how high"
  { z: 1.2, fx: 720, fy: 1000 },  // 6 Kai
  { z: 1.0, fx: 540, fy: 960 },   // 7 Leo: wide (tag)
  { z: 1.16, fx: 700, fy: 1060 }, // 8 Kai
  { z: 1.06, fx: 420, fy: 1040 }, // 9 Leo (tag)
  { z: 1.12, fx: 680, fy: 1040 }, // 10 Kai
  { z: 1.0, fx: 540, fy: 880 },   // 11 Leo: sky, ISS pass
  { z: 1.08, fx: 560, fy: 1000 }, // 12 Kai CTA
];
const clampShot = (s: Shot): Shot => {
  const hw = W / (2 * s.z);
  const hh = H / (2 * s.z);
  return { z: s.z, fx: clamp(s.fx, hw, W - hw), fy: clamp(s.fy, hh, H - hh) };
};

const cameraAt = (t: number): Shot => {
  let idx = 0;
  for (let i = 0; i < LINES.length; i++) if (t >= LINES[i].start - 0.25) idx = i;
  const cur = clampShot(SHOTS[idx]);
  const prev = clampShot(SHOTS[Math.max(0, idx - 1)]);
  const t0 = LINES[idx].start - 0.25;
  const k = idx === 0 ? 1 : ease(clamp((t - t0) / 0.7, 0, 1));
  // slow push-in during the line
  const drift = 1 + 0.025 * clamp((t - LINES[idx].start) / Math.max(1, LINES[idx].end - LINES[idx].start), 0, 1.4);
  // hook: start a touch closer and pull to rest
  const hookPush = idx === 0 ? interpolate(t, [0, 1.2], [1.08, 1], { extrapolateRight: 'clamp', easing: ease }) : 1;
  const s = {
    z: (prev.z + (cur.z - prev.z) * k) * drift * hookPush,
    fx: prev.fx + (cur.fx - prev.fx) * k,
    fy: prev.fy + (cur.fy - prev.fy) * k,
  };
  return clampShot(s);
};

const camTransform = (s: Shot, depth: number) => {
  // depth 1 = character plane, <1 = farther layers move less
  const z = 1 + (s.z - 1) * depth;
  const fx = W / 2 + (s.fx - W / 2) * depth;
  const fy = H / 2 + (s.fy - H / 2) * depth;
  return `translate(${W / 2}px, ${H / 2}px) scale(${z}) translate(${-fx}px, ${-fy}px)`;
};

// ---------- background ----------
const BG_SCALE = (W / 1536) * 1.14; // margin for parallax
const BG_W = 1536 * BG_SCALE;
const BG_H = 2752 * BG_SCALE;
const BG_X = (W - BG_W) / 2;
const BG_Y = (H - BG_H) / 2 - 140; // plate raised: telescope above Kai's head
const bgPt = (x: number, y: number) => [BG_X + x * BG_SCALE, BG_Y + y * BG_SCALE]; // source px -> stage

const Stars: React.FC<{ t: number }> = ({ t }) => {
  const stars = Array.from({ length: 80 }, (_, i) => {
    const x = rand(i + 1) * W;
    const y = 40 + rand(i + 101) * 1050;
    if (x > 680 && y > 340) return null; // dome area
    const s = 1.4 + rand(i + 201) * 2.4;
    const o = 0.25 + 0.75 * Math.abs(Math.sin(t * (0.6 + rand(i + 301) * 1.6) + i));
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: s, background: '#fff', opacity: o, boxShadow: `0 0 ${s * 3}px rgba(200,220,255,${o * 0.8})` }} />;
  });
  // one shooting star
  const st = (t - 7.2) / 0.9;
  const shoot = st > 0 && st < 1 ? (
    <div style={{ position: 'absolute', left: 140 + st * 520, top: 160 + st * 240, width: 190, height: 2.5, transform: 'rotate(24.8deg)', transformOrigin: 'right center', marginLeft: -190, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.95))', opacity: Math.sin(st * Math.PI), borderRadius: 2 }} />
  ) : null;
  return <>{stars}{shoot}</>;
};

const LampAndCity: React.FC<{ t: number }> = ({ t }) => {
  const [lx, ly] = bgPt(170, 1470);
  const flick = 0.85 + 0.1 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 17.1);
  const bokeh = Array.from({ length: 16 }, (_, i) => {
    const [x, y] = bgPt(420 + rand(i + 501) * 700, 1690 + rand(i + 601) * 120);
    const col = ['#ffb35c', '#ffd27a', '#ff7a6b', '#7fd6ff', '#9dff9a'][i % 5];
    const o = 0.15 + 0.35 * Math.abs(Math.sin(t * (0.5 + rand(i + 701)) + i * 1.7));
    const r = 10 + rand(i + 801) * 12;
    return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: col, opacity: o, filter: 'blur(5px)', mixBlendMode: 'screen' }} />;
  });
  return (
    <>
      {bokeh}
      <div style={{ position: 'absolute', left: lx - 260, top: ly - 260, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,110,0.55) 0%, rgba(255,150,70,0.18) 35%, rgba(255,140,60,0) 70%)', opacity: flick, mixBlendMode: 'screen' }} />
    </>
  );
};

// ISS: bright dot crossing the sky during line 11, label at "вот она"
const ISS: React.FC<{ t: number }> = ({ t }) => {
  const L = LINES.find((l) => l.cue === 'iss_pass');
  if (!L) return null;
  const a = L.start + 0.6;
  const b = L.end + 3.2;
  if (t < a || t > b) return null;
  const p = (t - a) / (b - a);
  const x = -40 + p * (W + 80);
  const y = 620 - Math.sin(p * Math.PI) * 330 - p * 120;
  const fade = clamp(Math.min(p / 0.08, (1 - p) / 0.08), 0, 1);
  const vot = L.words.find((w) => w.w.toLowerCase().startsWith('вот'));
  const labelOn = vot ? clamp((t - vot.t0) / 0.3, 0, 1) : 0;
  const trail = Array.from({ length: 14 }, (_, i) => {
    const q = p - (i + 1) * 0.006;
    const tx = -40 + q * (W + 80);
    const ty = 620 - Math.sin(q * Math.PI) * 330 - q * 120;
    return <div key={i} style={{ position: 'absolute', left: tx - 3, top: ty - 3, width: 6, height: 6, borderRadius: 6, background: '#fff', opacity: 0.35 * (1 - i / 14) * fade }} />;
  });
  return (
    <>
      {trail}
      <div style={{ position: 'absolute', left: x - 7, top: y - 7, width: 14, height: 14, borderRadius: 14, background: '#fff', opacity: fade, boxShadow: '0 0 18px 6px rgba(255,255,255,0.8), 0 0 50px 16px rgba(25,211,255,0.45)' }} />
      <div style={{ position: 'absolute', left: x - 46, top: y - 46, width: 92, height: 92, borderRadius: 92, border: `4px solid ${C.blue}`, opacity: labelOn * fade, transform: `scale(${1.4 - 0.4 * labelOn})`, boxShadow: `0 0 20px ${C.blue}` }} />
      <div style={{ position: 'absolute', left: x - 80, top: y + 56, width: 160, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 46, color: '#fff', opacity: labelOn * fade, textShadow: `0 0 16px ${C.blue}, 0 3px 6px #000` }}>МКС</div>
    </>
  );
};

// ---------- characters ----------
const speakingState = (who: 'kai' | 'leo', t: number) => {
  const L = lineAt(t);
  const talking = !!L && L.speaker === who;
  let bounce = 0;
  if (L && talking) {
    for (const w of L.words) {
      const d = t - w.t0;
      if (d >= 0 && d < 0.22) bounce = Math.max(bounce, Math.sin((d / 0.22) * Math.PI));
    }
  }
  // smooth "is talking" envelope
  const near = LINES.filter((l) => l.speaker === who).map((l) => clamp(Math.min((t - l.start + 0.25) / 0.25, (l.end + 0.3 - t) / 0.3), 0, 1));
  const on = Math.max(0, ...near);
  return { on, bounce };
};

const Character: React.FC<{ who: 'kai' | 'leo'; t: number }> = ({ who, t }) => {
  const c = who === 'kai' ? KAI : LEO;
  const w = (c.h * c.iw) / c.ih;
  const { on, bounce } = speakingState(who, t);
  const breathe = 1 + 0.007 * Math.sin((2 * Math.PI * t) / 3.1 + (who === 'kai' ? 0 : 1.3));
  const sway = (on ? 1.3 : 0.45) * Math.sin(t * (on ? 2.2 : 0.8) + (who === 'kai' ? 0.5 : 2));
  const scale = 1 + 0.035 * on;
  // Kai hops on "Ого!" (CTA line)
  const cta = LINES.find((l) => l.cue === 'cta');
  const hop = who === 'kai' && cta && t > cta.start && t < cta.start + 0.45 ? Math.sin(((t - cta.start) / 0.45) * Math.PI) * 34 : 0;
  const lift = bounce * (who === 'kai' ? 7 : 9) + hop;
  const bright = 0.86 + 0.14 * on;
  const rim = who === 'kai'
    ? 'drop-shadow(0 0 1.6px rgba(8,6,18,0.95)) drop-shadow(-7px -3px 10px rgba(255,170,90,0.28)) drop-shadow(6px 0 14px rgba(110,140,255,0.38))'
    : 'drop-shadow(-6px -3px 10px rgba(255,180,100,0.3)) drop-shadow(6px 0 14px rgba(25,180,255,0.35))';
  const left = c.x - w / 2;
  const top = FEET_Y - c.h;
  return (
    <>
      {/* ground shadow */}
      <div style={{ position: 'absolute', left: c.x - w * 0.42, top: FEET_Y - 22, width: w * 0.84, height: 44, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0) 72%)', transform: `scaleX(${1 - lift / 160})`, opacity: 1 - lift / 120 }} />
      {/* floor reflection */}
      <Img src={staticFile(c.src)} style={{ position: 'absolute', left, top: FEET_Y - 6 + lift, width: w, height: c.h, transform: 'scaleY(-1)', transformOrigin: 'center top', opacity: 0.15, filter: 'blur(3px) brightness(0.8)', WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0) 55%, rgba(0,0,0,1) 100%)' }} />
      {/* Leo screen glow while talking (light only, character untouched) */}
      {who === 'leo' ? (
        <div style={{ position: 'absolute', left: c.x - 170 + 8, top: top - 60 - lift, width: 340, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(25,211,255,0.38) 0%, rgba(25,211,255,0) 65%)', opacity: 0.35 + 0.45 * on + 0.3 * bounce, mixBlendMode: 'screen' }} />
      ) : null}
      <div style={{ position: 'absolute', left, top, width: w, height: c.h, transformOrigin: '50% 100%', transform: `translateY(${-lift}px) rotate(${sway}deg) scale(${scale}) scaleY(${breathe})` }}>
        <Img src={staticFile(c.src)} style={{ width: '100%', height: '100%', filter: `${rim} brightness(${bright})` }} />
      </div>
    </>
  );
};

// ---------- infographic tag ----------
const TagCard: React.FC<{ t: number; fps: number; frame: number }> = ({ t, fps, frame }) => {
  const L = [...LINES].reverse().find((l) => l.tag && t >= l.tag.t - 0.05 && t <= l.end + 0.9);
  if (!L || !L.tag) return null;
  const tag = L.tag;
  const sp = spring({ frame: frame - Math.round(tag.t * fps), fps, config: { damping: 11, stiffness: 140, mass: 0.7 } });
  const out = clamp((L.end + 0.9 - t) / 0.35, 0, 1);
  return (
    <div style={{ position: 'absolute', top: 150, left: 0, width: W, display: 'flex', justifyContent: 'center', opacity: Math.min(1, sp * 1.4) * out }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * sp}) translateY(${(1 - sp) * -30}px)`, padding: '26px 54px 30px', borderRadius: 40, background: 'linear-gradient(180deg, rgba(14,18,48,0.72), rgba(8,8,24,0.72))', border: `3px solid rgba(25,211,255,0.55)`, boxShadow: '0 20px 60px rgba(0,0,0,0.55), 0 0 40px rgba(25,211,255,0.25)', textAlign: 'center' }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 150, lineHeight: 1, letterSpacing: -2, color: '#fff', textShadow: `0 0 30px rgba(25,211,255,0.7), 0 6px 0 rgba(0,0,0,0.35)`, whiteSpace: 'nowrap' }}>{tag.big}</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 44, marginTop: 10, color: C.blue, textTransform: 'uppercase', letterSpacing: 2, whiteSpace: 'nowrap' }}>{tag.small}</div>
      </div>
    </div>
  );
};

// ---------- subtitles (karaoke) ----------
type Page = { words: Word[]; start: number; end: number };
const MAX_CHARS = 38;
const paginate = (L: Line): Page[] => {
  const pages: Page[] = [];
  let cur: Word[] = [];
  let len = 0;
  for (const w of L.words) {
    if (cur.length && len + w.w.length + 1 > MAX_CHARS) {
      pages.push({ words: cur, start: cur[0].t0, end: 0 });
      cur = [];
      len = 0;
    }
    cur.push(w);
    len += w.w.length + 1;
    if (/[.!?]$/.test(w.w) && len > 14 && L.words[L.words.length - 1] !== w) {
      pages.push({ words: cur, start: cur[0].t0, end: 0 });
      cur = [];
      len = 0;
    }
  }
  if (cur.length) pages.push({ words: cur, start: cur[0].t0, end: 0 });
  pages.forEach((p, i) => (p.end = i < pages.length - 1 ? pages[i + 1].start : L.end + 0.2));
  pages[0].start = Math.min(pages[0].start, L.start);
  return pages;
};
const PAGES = LINES.map(paginate);

const Subtitles: React.FC<{ t: number }> = ({ t }) => {
  const li = LINES.findIndex((l) => t >= l.start - 0.05 && t <= l.end + 0.2);
  if (li < 0) return null;
  const L = LINES[li];
  const page = PAGES[li].find((p) => t >= p.start - 0.05 && t < p.end) ?? PAGES[li][0];
  const col = L.speaker === 'leo' ? C.leo : C.kai;
  const pin = clamp((t - (page.start - 0.05)) / 0.12, 0, 1);
  return (
    <div style={{ position: 'absolute', left: 0, top: 1545, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 30, letterSpacing: 4, color: C.ink, background: col, padding: '6px 20px 5px', borderRadius: 14, marginBottom: 18, boxShadow: '0 4px 14px rgba(0,0,0,0.5)' }}>
        {L.speaker === 'leo' ? 'ЛЕО' : 'КАЙ'}
      </div>
      <div style={{ width: 960, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 64, lineHeight: 1.22, opacity: pin, transform: `translateY(${(1 - pin) * 12}px)` }}>
        {page.words.map((w, i) => {
          const active = t >= w.t0 && t < Math.max(w.t1, w.t0 + 0.12);
          const said = t >= w.t0;
          const num = /\d/.test(w.w);
          const k = active ? clamp((t - w.t0) / 0.08, 0, 1) : 0;
          const color = num ? C.blue : said ? (active ? '#FFFFFF' : col) : 'rgba(255,255,255,0.5)';
          return (
            <span key={i} style={{ display: 'inline-block', margin: '0 13px', color, transform: `scale(${1 + 0.06 * k})`, WebkitTextStroke: '11px rgba(6,5,14,0.92)', paintOrder: 'stroke fill', textShadow: active ? `0 0 22px ${num ? C.blue : col}, 0 5px 10px rgba(0,0,0,0.6)` : '0 5px 10px rgba(0,0,0,0.6)' }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ---------- header + CTA ----------
const Header: React.FC<{ t: number }> = ({ t }) => {
  const o = clamp(Math.min(t / 0.3, (3.4 - t) / 0.4), 0, 1);
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', top: 120, width: W, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, letterSpacing: 6, color: '#fff', padding: '12px 30px', borderRadius: 22, background: 'rgba(10,12,40,0.6)', border: `2px solid ${C.leo}` }}>
        КОСМОС <span style={{ color: C.leo }}>•</span> ФАКТЫ
      </div>
    </div>
  );
};

const Subscribe: React.FC<{ t: number; frame: number; fps: number }> = ({ t, frame, fps }) => {
  const L = LINES.find((l) => l.cue === 'cta');
  if (!L) return null;
  const w = L.words.find((x) => x.w.toLowerCase().startsWith('подпис'));
  const t0 = w ? w.t0 : L.start + 1;
  if (t < t0 - 0.05) return null;
  const sp = spring({ frame: frame - Math.round(t0 * fps), fps, config: { damping: 10, stiffness: 150 } });
  const pulse = 1 + 0.04 * Math.sin((t - t0) * 7);
  return (
    <div style={{ position: 'absolute', top: 210, width: W, display: 'flex', justifyContent: 'center' }}>
      <div style={{ transform: `scale(${(0.5 + 0.5 * sp) * pulse})`, opacity: Math.min(1, sp * 1.5), fontFamily: FONT, fontWeight: 900, fontSize: 58, color: '#fff', letterSpacing: 2, padding: '24px 50px', borderRadius: 60, background: `linear-gradient(180deg, #FF9F45, ${C.leo})`, boxShadow: `0 14px 40px rgba(255,138,31,0.55), 0 0 0 6px rgba(255,255,255,0.12)`, display: 'flex', alignItems: 'center', gap: 22 }}>
        <svg width="56" height="56" viewBox="0 0 24 24"><path fill="#fff" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" /></svg>
        ПОДПИСЫВАЙСЯ
      </div>
    </div>
  );
};

// ---------- main ----------
export const FaktVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cam = cameraAt(t);
  const endFade = clamp((TL.total - t) / 0.5, 0, 1);
  const startFade = clamp(t / 0.25, 0, 1);
  return (
    <AbsoluteFill style={{ background: '#05040c' }}>
      <Audio src={staticFile('audio/mix.wav')} />
      {/* far layer: sky plate + stars + ISS */}
      <AbsoluteFill style={{ transform: camTransform(cam, 0.55), transformOrigin: '0 0' }}>
        <Img src={staticFile('bg/observatory.png')} style={{ position: 'absolute', left: BG_X, top: BG_Y, width: BG_W, height: BG_H, transform: `scale(${1 + 0.02 * Math.sin(t / 9)})` }} />
        <Stars t={t} />
        <ISS t={t} />
        <LampAndCity t={t} />
      </AbsoluteFill>
      {/* character plane */}
      <AbsoluteFill style={{ transform: camTransform(cam, 1), transformOrigin: '0 0' }}>
        <Character who="leo" t={t} />
        <Character who="kai" t={t} />
      </AbsoluteFill>
      {/* grade + vignette */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(3,2,12,0.6) 100%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(40,20,90,0.12) 0%, rgba(0,0,0,0) 40%, rgba(5,4,14,0.0) 72%, rgba(5,4,14,0.78) 100%)' }} />
      {/* screen-space graphics */}
      <Header t={t} />
      <TagCard t={t} fps={fps} frame={frame} />
      <Subscribe t={t} frame={frame} fps={fps} />
      <Subtitles t={t} />
      <AbsoluteFill style={{ background: '#000', opacity: 1 - Math.min(endFade, startFade) }} />
    </AbsoluteFill>
  );
};
