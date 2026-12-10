import React from 'react';
import { Img, staticFile } from 'remotion';
import { C, LOGO } from '../lib/brand';
import { clamp } from '../lib/motion';

/**
 * The owl mark as two halves (gold | silver, split at the measured seam) that can travel
 * independently: the MIRROWL "mirror" reveal. gap = px between halves; 0 = closed (the real logo).
 */
export const OwlMark: React.FC<{ scale: number; gap?: number; opacity?: number; sweep?: number; glow?: number }> = ({
  scale,
  gap = 0,
  opacity = 1,
  sweep = -1,
  glow = 0,
}) => {
  const { w, h, seamX } = LOGO.owl;
  const src = staticFile('brand/owl-mark.png');
  const half = (side: 'L' | 'R') => (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        clipPath: side === 'L' ? `inset(0 ${w - seamX}px 0 0)` : `inset(0 0 0 ${seamX}px)`,
        transform: `translateX(${side === 'L' ? -gap / 2 : gap / 2}px)`,
      }}
    >
      <Img src={src} style={{ width: w, height: h, display: 'block' }} />
    </div>
  );
  return (
    <div style={{ width: w * scale, height: h * scale, position: 'relative' }}>
      <div
        style={{
          width: w,
          height: h,
          position: 'absolute',
          transform: `scale(${scale})`,
          transformOrigin: '0 0',
          opacity,
          filter: glow > 0 ? `drop-shadow(0 0 ${18 * glow}px rgba(229,167,63,${0.45 * glow}))` : undefined,
        }}
      >
        {half('L')}
        {half('R')}
        {sweep >= 0 && sweep <= 1 && <Sweep w={w} h={h} p={sweep} mask={src} />}
      </div>
    </div>
  );
};

/** Wordmark revealed outward from the MIRR|OWL split (p 0 → 1). */
export const Wordmark: React.FC<{ scale: number; p?: number; sweep?: number }> = ({ scale, p = 1, sweep = -1 }) => {
  const { w, h, splitX } = LOGO.wordmark;
  const src = staticFile('brand/wordmark.png');
  const left = splitX * (1 - clamp(p));
  const right = (w - splitX) * (1 - clamp(p));
  return (
    <div style={{ width: w * scale, height: h * scale, position: 'relative' }}>
      <div style={{ width: w, height: h, position: 'absolute', transform: `scale(${scale})`, transformOrigin: '0 0' }}>
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${right}px 0 ${left}px)` }}>
          <Img src={src} style={{ width: w, height: h, display: 'block' }} />
        </div>
        {sweep >= 0 && sweep <= 1 && <Sweep w={w} h={h} p={sweep} mask={src} />}
      </div>
    </div>
  );
};

/** Diagonal specular band, masked to the artwork's alpha. */
const Sweep: React.FC<{ w: number; h: number; p: number; mask: string }> = ({ w, h, p, mask }) => {
  const x = -0.4 * w + p * 1.8 * w;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        WebkitMaskImage: `url(${mask})`,
        WebkitMaskSize: `${w}px ${h}px`,
        maskImage: `url(${mask})`,
        maskSize: `${w}px ${h}px`,
        mixBlendMode: 'screen',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -h,
          left: x,
          width: Math.max(60, w * 0.12),
          height: h * 3,
          transform: 'rotate(22deg)',
          background: `linear-gradient(90deg, transparent, rgba(255,246,222,0.85), transparent)`,
        }}
      />
    </div>
  );
};

export const Rule: React.FC<{ width: number; p?: number; color?: string }> = ({ width, p = 1, color = C.goldAntique }) => (
  <div style={{ width, height: 2, display: 'flex', justifyContent: 'center' }}>
    <div style={{ width: width * clamp(p), height: 2, background: `linear-gradient(90deg, transparent, ${color}, transparent)` }} />
  </div>
);
