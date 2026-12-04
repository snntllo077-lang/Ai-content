import React from 'react';
import {
  AbsoluteFill, Freeze, Img, interpolate, OffthreadVideo, spring, staticFile,
  useCurrentFrame, useVideoConfig, continueRender, delayRender, Easing,
} from 'remotion';
import clips from './clips.json';

// ---------- Shriftlar (Inter, mahalliy fayllardan) ----------
const weights: [string, number][] = [['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800], ['Black', 900]];
if (typeof document !== 'undefined') {
  const h = delayRender('fonts');
  Promise.all(weights.map(([n, w]) => new FontFace('Inter', `url(${staticFile(`fonts/Inter-${n}.otf`)})`, { weight: String(w) }).load()
    .then((f) => (document as any).fonts.add(f)))).then(() => continueRender(h)).catch(() => continueRender(h));
}
export const FONT = 'Inter, Arial, sans-serif';

export const C = {
  bg: '#07080d', text: '#f5f7fb', muted: 'rgba(235,240,255,0.62)',
  fire: '#ff453a', fire2: '#ff9f0a', police: '#0a84ff', police2: '#5e5ce6', amb: '#30d158', amb2: '#00c7be',
};

// ---------- Animatsiya yordamchilari ----------
export const useSpring = (delay = 0, cfg: any = { damping: 16, stiffness: 120, mass: 0.8 }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: cfg });
};
export const ease = (f: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.22, 1, 0.36, 1) });

// ---------- Fon ----------
export const Background: React.FC<{ hue?: 'red' | 'blue' | 'green' | 'mix' }> = ({ hue = 'mix' }) => {
  const f = useCurrentFrame();
  const a = hue === 'blue' ? '10,132,255' : hue === 'green' ? '48,209,88' : '255,69,58';
  const b = hue === 'red' ? '255,159,10' : hue === 'green' ? '0,199,190' : '94,92,230';
  const x1 = 20 + Math.sin(f / 90) * 10, y1 = 25 + Math.cos(f / 110) * 10;
  const x2 = 80 + Math.cos(f / 100) * 10, y2 = 75 + Math.sin(f / 80) * 10;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 700px at ${x1}% ${y1}%, rgba(${a},0.30), transparent 60%), radial-gradient(900px 700px at ${x2}% ${y2}%, rgba(${b},0.26), transparent 60%)` }} />
      <AbsoluteFill style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
        backgroundSize: '64px 64px', backgroundPosition: `${(f * 0.3) % 64}px ${(f * 0.3) % 64}px`,
        maskImage: 'radial-gradient(circle at 50% 50%, black 30%, transparent 80%)', WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 30%, transparent 80%)',
      }} />
    </AbsoluteFill>
  );
};

// ---------- Shaffof karta ----------
export const Glass: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div style={{
    background: 'rgba(30,32,44,0.45)', backdropFilter: 'blur(28px) saturate(180%)', WebkitBackdropFilter: 'blur(28px) saturate(180%)',
    border: '1.5px solid rgba(255,255,255,0.16)', borderRadius: 32,
    boxShadow: '0 30px 80px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.18)', ...style,
  }}>{children}</div>
);

// ---------- Klip (oxirida muzlaydi) ----------
export const Clip: React.FC<{ name: keyof typeof clips; from?: number; style?: React.CSSProperties; rate?: number }> = ({ name, from = 0, style, rate = 1 }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const max = Math.floor((clips[name] - 0.15) * fps);
  const start = Math.round(from * fps);
  const v = <OffthreadVideo src={staticFile(`clips/${name}.mp4`)} startFrom={start} muted playbackRate={rate} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }} />;
  if (start + f * rate >= max) return <Freeze frame={Math.floor((max - start) / rate)}>{v}</Freeze>;
  return v;
};

// ---------- Telefon ramkasi ----------
export const Phone: React.FC<{ h?: number; children: React.ReactNode; style?: React.CSSProperties; glow?: string }> = ({ h = 900, children, style, glow }) => {
  const w = h * 0.462 + 28;
  return (
    <div style={{ width: w, height: h + 28, borderRadius: h * 0.075, padding: 14, background: 'linear-gradient(145deg,#2c2f3a,#0d0e13)',
      boxShadow: `0 0 0 2px rgba(255,255,255,0.12), 0 50px 120px rgba(0,0,0,0.6)${glow ? `, 0 0 120px ${glow}` : ''}`, position: 'relative', ...style }}>
      <div style={{ width: '100%', height: '100%', borderRadius: h * 0.062, overflow: 'hidden', position: 'relative', background: '#000' }}>
        {children}
        <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', width: w * 0.3, height: 30, borderRadius: 20, background: '#000' }} />
      </div>
    </div>
  );
};

// ---------- Noutbuk ramkasi ----------
export const Laptop: React.FC<{ w?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ w = 1240, children, style }) => {
  const h = w * 0.625;
  return (
    <div style={{ width: w + 40, ...style }}>
      <div style={{ width: w + 40, height: h + 40, borderRadius: 28, padding: 20, background: 'linear-gradient(160deg,#2a2d38,#101117)', boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 50px 120px rgba(0,0,0,0.6)' }}>
        <div style={{ width: w, height: h, borderRadius: 10, overflow: 'hidden', background: '#000', position: 'relative' }}>{children}</div>
      </div>
      <div style={{ width: w + 220, height: 22, marginLeft: -90, borderRadius: '0 0 30px 30px', background: 'linear-gradient(#cfd3dc,#7d828e)', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }} />
    </div>
  );
};

// ---------- Sarlavha (so'zma-so'z) ----------
export const Title: React.FC<{ kicker?: string; text: string; size?: number; delay?: number; color?: string; align?: 'left' | 'center' }> = ({ kicker, text, size = 76, delay = 0, color, align = 'left' }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  return (
    <div style={{ fontFamily: FONT, textAlign: align }}>
      {kicker && <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 4, textTransform: 'uppercase', color: color || C.fire, marginBottom: 14,
        opacity: ease(f, delay, delay + 12), transform: `translateY(${ease(f, delay, delay + 12, 20, 0)}px)` }}>{kicker}</div>}
      <div style={{ fontSize: size, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5, color: C.text }}>
        {text.split(' ').map((w, i) => {
          const s = spring({ frame: f - delay - 4 - i * 3, fps, config: { damping: 14, stiffness: 140 } });
          return <span key={i} style={{ display: 'inline-block', marginRight: size * 0.25, opacity: s, transform: `translateY(${(1 - s) * 40}px)`, filter: `blur(${(1 - s) * 8}px)` }}>{w}</span>;
        })}
      </div>
    </div>
  );
};

// ---------- Belgilar (chip) ----------
export const Chip: React.FC<{ icon: string; text: string; delay: number; color?: string; sub?: string }> = ({ icon, text, delay, color = 'rgba(255,255,255,0.1)', sub }) => {
  const s = useSpring(delay);
  return (
    <Glass style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px', borderRadius: 26, opacity: s, transform: `translateX(${(1 - s) * -60}px) scale(${0.9 + s * 0.1})` }}>
      <div style={{ width: 66, height: 66, borderRadius: 20, background: color, display: 'grid', placeItems: 'center', fontSize: 34, flex: 'none' }}>{icon}</div>
      <div style={{ fontFamily: FONT }}>
        <div style={{ fontSize: 32, fontWeight: 700, color: C.text }}>{text}</div>
        {sub && <div style={{ fontSize: 22, color: C.muted, marginTop: 4 }}>{sub}</div>}
      </div>
    </Glass>
  );
};

// ---------- Subtitrlar ----------
export const Subs: React.FC<{ subs: { t0: number; t1: number; text: string }[]; offset: number }> = ({ subs, offset }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const t = f / fps - offset;
  const cur = subs.find((s, i) => t >= s.t0 - 0.05 && t < (subs[i + 1]?.t0 ?? s.t1 + 0.6));
  if (!cur) return null;
  const a = ease(t * fps, cur.t0 * fps - 2, cur.t0 * fps + 6);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 44, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div style={{ maxWidth: 1500, padding: '14px 30px', borderRadius: 22, background: 'rgba(8,10,16,0.62)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(255,255,255,0.12)', fontFamily: FONT, fontSize: 34, fontWeight: 600, color: '#fff', textAlign: 'center', lineHeight: 1.3,
        opacity: a, transform: `translateY(${(1 - a) * 12}px)` }}>{cur.text}</div>
    </div>
  );
};

export const Logo: React.FC<{ size: number; style?: React.CSSProperties }> = ({ size, style }) => (
  <Img src={staticFile('icon.svg')} style={{ width: size, height: size, borderRadius: size * 0.22, boxShadow: `0 ${size * 0.15}px ${size * 0.4}px rgba(229,22,43,0.5)`, ...style }} />
);

// Ekranga chiqish (spring + tilt)
export const Enter: React.FC<{ delay?: number; from?: 'right' | 'left' | 'bottom'; children: React.ReactNode; style?: React.CSSProperties }> = ({ delay = 0, from = 'right', children, style }) => {
  const s = useSpring(delay, { damping: 18, stiffness: 90, mass: 1 });
  const f = useCurrentFrame();
  const dx = from === 'right' ? 300 : from === 'left' ? -300 : 0, dy = from === 'bottom' ? 300 : 0;
  const float = Math.sin(f / 40) * 6;
  return <div style={{ opacity: s, transform: `translate(${(1 - s) * dx}px, ${(1 - s) * dy + float}px) perspective(1600px) rotateY(${(1 - s) * (from === 'left' ? 25 : -25)}deg) scale(${0.85 + s * 0.15})`, ...style }}>{children}</div>;
};
