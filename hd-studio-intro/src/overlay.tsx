import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig, interpolate } from 'remotion';
import { COLORS } from './config';
import { SERIF, BOOK, SANS, MONO } from './fonts';
import { range, hash } from './lib/anim';

/* Titr: kichik yozuv + katta ism (thriller uslubidagi toza, keng harfli shrift) */
export const Credit: React.FC<{ f: number; inAt: number; outAt: number; label: string; name?: string; x: number; y: number; align?: 'left' | 'center' | 'right'; italic?: boolean; scale?: number }> = ({ f, inAt, outAt, label, name, x, y, align = 'center', scale = 1 }) => {
  const { width, height } = useVideoConfig();
  const k = Math.min(width, height) / 1080 * scale;
  const a = range(f, inAt, inAt + 18) * (1 - range(f, outAt - 14, outAt));
  if (a <= 0) return null;
  const blur = (1 - range(f, inAt, inAt + 22)) * 6 + range(f, outAt - 14, outAt) * 4;
  const track = interpolate(f, [inAt, outAt], [0.18, 0.23]);
  const tx = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0';
  const shadow = `0 0 ${10 * k}px rgba(0,0,0,0.85), 0 ${2 * k}px ${3 * k}px rgba(0,0,0,0.9)`;
  return (
    <div style={{ position: 'absolute', left: x * width, top: y * height, transform: `translate(${tx}, -50%)`, textAlign: align, opacity: a, filter: `blur(${blur}px)`, color: '#ece8e1', whiteSpace: 'nowrap' }}>
      <div style={{ fontFamily: SANS, fontWeight: 300, fontSize: (name ? 24 : 34) * k, letterSpacing: name ? '0.55em' : '0.42em', marginRight: name ? '-0.55em' : '-0.42em', textTransform: 'uppercase', color: '#b9b2c9', marginBottom: 10 * k, textShadow: shadow }}>{label}</div>
      {name && (
        <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 70 * k, lineHeight: 1, letterSpacing: `${track}em`, marginRight: `-${track}em`, textShadow: shadow }}>{name}</div>
      )}
    </div>
  );
};

/* Yashirin titr: kichik, xira, chetda, yozuv mashinkasi kabi paydo bo'ladi (detektiv uslubi) */
export const HiddenCredit: React.FC<{ f: number; inAt: number; outAt: number; label: string; name: string; x: number; y: number }> = ({ f, inAt, outAt, label, name, x, y }) => {
  const { width, height } = useVideoConfig();
  const k = Math.min(width, height) / 1080;
  if (f < inAt || f > outAt) return null;
  const full = `${label} ${name}`;
  const n = Math.floor(range(f, inAt, inAt + full.length * 1.6) * full.length);
  const out = 1 - range(f, outAt - 10, outAt);
  const flick = 0.85 + 0.15 * hash(f * 13);
  const shown = full.slice(0, n);
  const cursor = n < full.length || Math.floor(f / 6) % 2 === 0;
  return (
    <div style={{ position: 'absolute', left: x * width, top: y * height, transform: 'translate(-100%, -50%)', fontFamily: MONO, fontWeight: 400, fontSize: 17 * k, letterSpacing: '0.12em', color: '#cfc9bd', opacity: 0.42 * out * flick, whiteSpace: 'pre', textShadow: `0 0 ${6 * k}px rgba(0,0,0,0.9)` }}>
      <span style={{ opacity: 0.7 }}>{shown.slice(0, Math.min(n, label.length))}</span>{shown.slice(label.length)}<span style={{ opacity: cursor ? 1 : 0 }}>▌</span>
    </div>
  );
};

/* Yakuniy sarlavha */
export const Title: React.FC<{ f: number; studio: string; sub: string; dur: number }> = ({ f, studio, sub, dur }) => {
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  const k = Math.min(width, height) / 1080;
  const size = (vertical ? 150 : 190) * k;
  const letters = studio.split('');
  const sweep = range(f, 40, 110, -30, 130);
  const line = range(f, 55, 95);
  const subA = range(f, 75, 100);
  const out = 1 - range(f, dur - 28, dur - 4);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: out }}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1.0 + range(f, 0, dur) * 0.04})` }}>
        <div style={{ display: 'flex', fontFamily: SERIF, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: '0.08em' }}>
          {letters.map((ch, i) => {
            const st = 6 + i * 3 + hash(i) * 6;
            const p = range(f, st, st + 26);
            return (
              <span key={i} style={{
                display: 'inline-block', width: ch === ' ' ? size * 0.35 : undefined,
                opacity: p, filter: `blur(${(1 - p) * 14 * k}px)`, transform: `translateY(${(1 - p) * 24 * k}px)`,
                backgroundImage: `linear-gradient(100deg, #6f52e0 0%, #cbbcff 35%, #ffffff ${Math.max(36, sweep)}%, #b8a4ff ${Math.max(40, sweep + 8)}%, #5b3fd1 100%)`,
                WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
                textShadow: 'none',
              }}>{ch}</span>
            );
          })}
        </div>
        {/* nur halosi */}
        <div style={{ position: 'absolute', inset: `-${40 * k}px`, background: 'radial-gradient(closest-side, rgba(143,107,255,0.22), rgba(143,107,255,0) 70%)', opacity: range(f, 10, 60), zIndex: -1 }} />
        <div style={{ marginTop: 26 * k, height: 2 * k, width: 520 * k * line, background: 'linear-gradient(90deg, transparent, #a58bff, transparent)' }} />
        <div style={{ marginTop: 22 * k, fontFamily: BOOK, fontStyle: 'italic', fontWeight: 500, fontSize: 46 * k, letterSpacing: '0.12em', color: COLORS.ink, opacity: subA, filter: `blur(${(1 - subA) * 6}px)`, textShadow: '0 0 20px rgba(143,107,255,0.6)' }}>{sub}</div>
      </div>
    </AbsoluteFill>
  );
};

/* Kino plyonkasi donadorligi, vinyetka, rang */
export const Finish: React.FC<{ frame: number }> = ({ frame }) => {
  const g = frame % 8;
  const ox = Math.floor(hash(frame) * 512), oy = Math.floor(hash(frame + 7) * 512);
  return (
    <>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 80%, rgba(0,0,0,0.9) 100%)' }} />
      <AbsoluteFill style={{ background: '#3b2380', mixBlendMode: 'soft-light', opacity: 0.35 }} />
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile(`grain/g${g}.png`)})`, backgroundPosition: `${ox}px ${oy}px`, backgroundSize: '512px 512px', mixBlendMode: 'overlay', opacity: 0.22 }} />
    </>
  );
};
