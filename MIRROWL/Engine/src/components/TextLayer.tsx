import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, FONT, Format, SAFE, TYPE } from '../lib/brand';
import { clamp, ease, textEnv } from '../lib/motion';
import type { TextLayer as TL } from '../lib/project';
import { Rule } from './Logo';

/** Editorial text over a scene: title, kicker, big number or quote. Enters with a 12 px rise; still while read. */
export const TextLayer: React.FC<{ layer: TL; t: number; t0: number; t1: number; format: Format }> = ({
  layer,
  t,
  t0,
  t1,
  format,
}) => {
  const T = TYPE[format];
  const s = SAFE[format];
  const env = textEnv(t, t0 + 0.15, t1);
  const rise = (1 - ease.outExpo(clamp((t - t0 - 0.15) / 0.4))) * 12;
  const ruleP = ease.outExpo(clamp((t - t0 - 0.35) / 0.6));
  // Shorts: editorial text sits in the upper-middle band, clear of captions.
  const centerY = format === 'short' ? 760 : 470;
  const box: React.CSSProperties = {
    position: 'absolute',
    left: s.x0,
    width: s.x1 - s.x0,
    top: centerY,
    transform: `translateY(calc(-50% + ${rise}px))`,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: T.kicker * 0.7,
    opacity: env,
  };
  const sub = (txt?: string) =>
    txt ? (
      <div style={{ fontFamily: FONT.sans, fontWeight: 600, fontSize: T.kicker, letterSpacing: '0.22em', textTransform: 'uppercase', color: C.goldAntique }}>
        {txt}
      </div>
    ) : null;
  const shadow = '0 4px 30px rgba(0,0,0,0.8)';

  let body: React.ReactNode = null;
  if (layer.kind === 'title') {
    body = (
      <>
        <div style={{ fontFamily: FONT.serif, fontWeight: 600, fontSize: T.title, lineHeight: 1.02, color: C.ivory, textShadow: shadow }}>{layer.value}</div>
        <Rule width={(s.x1 - s.x0) * 0.45} p={ruleP} />
        {sub(layer.sub)}
      </>
    );
  } else if (layer.kind === 'kicker') {
    body = (
      <>
        <Rule width={(s.x1 - s.x0) * 0.3} p={ruleP} />
        <div style={{ fontFamily: FONT.sans, fontWeight: 700, fontSize: T.kicker * 1.25, letterSpacing: '0.24em', textTransform: 'uppercase', color: C.goldWarm, textShadow: shadow }}>
          {layer.value}
        </div>
        <Rule width={(s.x1 - s.x0) * 0.3} p={ruleP} />
      </>
    );
  } else if (layer.kind === 'number') {
    body = (
      <>
        <div style={{ fontFamily: FONT.serif, fontWeight: 700, fontSize: T.number, lineHeight: 0.9, color: C.goldWarm, textShadow: shadow, fontVariantNumeric: 'lining-nums' }}>
          {layer.value}
        </div>
        {sub(layer.sub)}
      </>
    );
  } else if (layer.kind === 'quote') {
    body = (
      <>
        <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontWeight: 600, fontSize: T.quote, lineHeight: 1.12, color: C.ivory, textShadow: shadow }}>
          <span style={{ color: C.goldAntique }}>“</span>
          {layer.value}
          <span style={{ color: C.goldAntique }}>”</span>
        </div>
        <Rule width={(s.x1 - s.x0) * 0.25} p={ruleP} />
        {sub(layer.sub)}
      </>
    );
  }
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={box}>{body}</div>
    </AbsoluteFill>
  );
};
