import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, staticFile } from 'remotion';
import { C } from '../lib/brand';
import { clamp, ease, lerp } from '../lib/motion';
import type { Grade, Move, TimedScene } from '../lib/project';

const FILTER: Record<Grade, string> = {
  nightGold: 'saturate(0.7) contrast(1.08) brightness(0.9) sepia(0.16)',
  mono: 'grayscale(1) sepia(0.14) contrast(1.12) brightness(0.92)',
  natural: 'contrast(1.03) brightness(0.96)',
};

/** "Night Gold" grade layers over any plate: warm highlights, bronze shadows. */
const GradeOverlay: React.FC<{ grade: Grade }> = ({ grade }) =>
  grade === 'natural' ? null : (
    <>
      <AbsoluteFill style={{ background: C.goldWarm, mixBlendMode: 'soft-light', opacity: grade === 'mono' ? 0.12 : 0.22 }} />
      <AbsoluteFill style={{ background: C.bronze, mixBlendMode: 'multiply', opacity: 0.18 }} />
    </>
  );

/** Low-key "spotlight": the subject stays lit, the studio backdrop falls off to near-black. */
const Spotlight: React.FC<{ focus: [number, number] }> = ({ focus }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 62% 48% at ${focus[0] * 100}% ${focus[1] * 100 + 4}%, transparent 30%, rgba(5,5,5,0.55) 72%, rgba(5,5,5,0.9) 100%)`,
    }}
  />
);

/** Camera on a still: never static unless asked. p = 0..1 through the shot. */
const cameraFor = (move: Move, p: number, focus: [number, number]) => {
  const e = ease.inOutSine(clamp(p));
  const [fx, fy] = focus;
  switch (move) {
    case 'pushIn':
      return { s: lerp(1.02, 1.1, e), x: 0, y: 0, ox: fx, oy: fy };
    case 'pullOut':
      return { s: lerp(1.12, 1.03, e), x: 0, y: 0, ox: fx, oy: fy };
    case 'panLeft':
      return { s: 1.12, x: lerp(3.5, -3.5, e), y: 0, ox: 0.5, oy: fy };
    case 'panRight':
      return { s: 1.12, x: lerp(-3.5, 3.5, e), y: 0, ox: 0.5, oy: fy };
    case 'rise':
      return { s: 1.12, x: 0, y: lerp(3.5, -3.5, e), ox: fx, oy: 0.5 };
    case 'fall':
      return { s: 1.12, x: 0, y: lerp(-3.5, 3.5, e), ox: fx, oy: 0.5 };
    default:
      return { s: 1.0, x: 0, y: 0, ox: 0.5, oy: 0.5 };
  }
};

/** The picture of one scene at time t (seconds, absolute). */
export const Plate: React.FC<{ scene: TimedScene; t: number }> = ({ scene, t }) => {
  const v = scene.visual;
  const p = (t - scene.t0) / Math.max(0.1, scene.t1 - scene.t0);
  if (v.type === 'image') {
    const grade = v.grade ?? 'nightGold';
    const cam = cameraFor(v.move ?? 'pushIn', p, v.focus ?? [0.5, 0.45]);
    const fit = v.fit ?? 'cover';
    return (
      <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
        {fit === 'contain' && (
          <Img
            src={staticFile(`project/assets/${v.src}`)}
            style={{ position: 'absolute', inset: -80, width: 'calc(100% + 160px)', height: 'calc(100% + 160px)', objectFit: 'cover', filter: `${FILTER[grade]} blur(40px) brightness(0.45)` }}
          />
        )}
        <AbsoluteFill
          style={{
            transform: `translate(${cam.x}%, ${cam.y}%) scale(${cam.s})`,
            transformOrigin: `${cam.ox * 100}% ${cam.oy * 100}%`,
          }}
        >
          <Img
            src={staticFile(`project/assets/${v.src}`)}
            style={{ width: '100%', height: '100%', objectFit: fit, objectPosition: `${(v.focus?.[0] ?? 0.5) * 100}% ${(v.focus?.[1] ?? 0.45) * 100}%`, filter: FILTER[grade] }}
          />
        </AbsoluteFill>
        <GradeOverlay grade={grade} />
        {grade !== 'natural' && <Spotlight focus={v.focus ?? [0.5, 0.45]} />}
      </AbsoluteFill>
    );
  }
  if (v.type === 'split') {
    const f = v.focus ?? [0.5, 0.42];
    const cam = cameraFor('pushIn', p, f);
    const img = (filter: string) => (
      <AbsoluteFill style={{ transform: `scale(${cam.s})`, transformOrigin: `${f[0] * 100}% ${f[1] * 100}%` }}>
        <Img src={staticFile(`project/assets/${v.src}`)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${f[0] * 100}% ${f[1] * 100}%`, filter }} />
      </AbsoluteFill>
    );
    const seam = ease.outExpo(clamp((t - scene.t0 - 0.5) / 0.8));
    return (
      <AbsoluteFill style={{ background: C.black, overflow: 'hidden' }}>
        <AbsoluteFill style={{ clipPath: 'inset(0 50% 0 0)' }}>
          {img(FILTER.nightGold + ' brightness(0.95)')}
          <AbsoluteFill style={{ background: C.goldWarm, mixBlendMode: 'soft-light', opacity: 0.45 }} />
          <AbsoluteFill style={{ background: C.bronze, mixBlendMode: 'multiply', opacity: 0.25 }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ clipPath: 'inset(0 0 0 50%)' }}>
          {img('grayscale(1) contrast(1.15) brightness(0.95)')}
          <AbsoluteFill style={{ background: '#9FB3C8', mixBlendMode: 'soft-light', opacity: 0.25 }} />
        </AbsoluteFill>
        <Spotlight focus={f} />
        <div style={{ position: 'absolute', left: '50%', top: `${50 - 50 * seam}%`, height: `${100 * seam}%`, width: 2, marginLeft: -1, background: `linear-gradient(180deg, transparent, ${C.goldWarm} 20%, ${C.logoSilver} 80%, transparent)`, boxShadow: '0 0 18px rgba(212,175,106,0.6)' }} />
      </AbsoluteFill>
    );
  }
  if (v.type === 'video') {
    const grade = v.grade ?? 'nightGold';
    return (
      <AbsoluteFill style={{ background: C.black }}>
        <OffthreadVideo src={staticFile(`project/assets/${v.src}`)} muted={v.muted ?? true} startFrom={v.startFrom ?? 0} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: FILTER[grade] }} />
        <GradeOverlay grade={grade} />
      </AbsoluteFill>
    );
  }
  // 'type' and 'logo': the dark plate with a faint warm pool of light (+ optional darkened image)
  const bg = v.type === 'type' ? v.bg : undefined;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 55% at 50% 42%, ${C.charcoal} 0%, ${C.black} 70%)` }}>
      {bg && (
        <AbsoluteFill style={{ transform: `scale(${lerp(1.04, 1.1, ease.inOutSine(clamp(p)))})`, opacity: 0.22 }}>
          <Img src={staticFile(`project/assets/${bg}`)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) sepia(0.3) blur(3px) brightness(0.7)' }} />
        </AbsoluteFill>
      )}
      {bg && <Spotlight focus={[0.5, 0.45]} />}
    </AbsoluteFill>
  );
};
