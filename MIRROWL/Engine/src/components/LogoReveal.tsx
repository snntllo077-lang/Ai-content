import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, FONT, Format, LOGO } from '../lib/brand';
import { clamp, ease, lerp } from '../lib/motion';
import { OwlMark, Rule, Wordmark } from './Logo';

/**
 * Signature reveal. The owl's gold and silver halves travel in from opposite sides and close into one face
 * (the mirror), then the wordmark opens outward from the MIRR|OWL split.
 * Beat times (s) are shared with the sting sound design (Engine/scripts/sound.py: STING_BEATS).
 */
export const STING_BEATS = { halvesIn: 0.35, close: 1.25, owlSweep: 1.35, settle: 1.35, word: 1.8, wordSweep: 2.55, tagline: 2.8 };

export const LogoReveal: React.FC<{ t: number; format: Format; tagline: string; dur: number; fadeOut?: boolean; compact?: boolean }> = ({
  t,
  format,
  tagline,
  dur,
  fadeOut = true,
  compact = false,
}) => {
  const B = STING_BEATS;
  const travel = ease.inOutQuart(clamp((t - B.halvesIn) / (B.close - B.halvesIn)));
  const gap = lerp(format === 'short' ? 560 : 760, 0, travel);
  const owlOp = ease.outQuint(clamp((t - B.halvesIn) / 0.5));
  const glow = 0.35 + 0.65 * Math.exp(-Math.max(0, t - B.close) * 3) * (t >= B.close ? 1 : 0);
  const owlSweep = clamp((t - B.owlSweep) / 0.7);
  const wordP = ease.outExpo(clamp((t - B.word) / 0.8));
  const wordSweep = clamp((t - B.wordSweep) / 0.7);
  const tagOp = ease.outQuint(clamp((t - B.tagline) / 0.6)) * (fadeOut ? 1 - clamp((t - (dur - 0.45)) / 0.45) : 1);
  const push = lerp(1, 1.035, ease.inOutSine(clamp(t / dur)));
  const out = fadeOut ? 1 - ease.in(clamp((t - (dur - 0.45)) / 0.45)) : 1;

  // vertical frames: a long tagline ("A · B · C") stacks one phrase per line
  const lines = format === 'short' && tagline.length > 22 ? tagline.split(/\s*·\s*/) : [tagline];
  const tag = (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, opacity: tagOp }}>
      {lines.map((l, i) => (
        <div
          key={i}
          style={{
            fontFamily: FONT.sans,
            fontWeight: 600,
            fontSize: format === 'short' ? 34 : 30,
            letterSpacing: '0.42em',
            textTransform: 'uppercase',
            color: C.goldWarm,
            paddingLeft: '0.42em',
            whiteSpace: 'nowrap',
          }}
        >
          {l}
        </div>
      ))}
    </div>
  );

  if (format === 'short') {
    const owlScale = compact ? 0.95 : 1.2;
    const wordScale = compact ? 0.78 : 0.9;
    // below-owl stack height (gap + wordmark + gap + rule + gap + tagline) ≈ centring offset
    const below = 64 + LOGO.wordmark.h * wordScale + 64 + 2 + 64 + 44;
    const settle = ease.inOutQuart(clamp((t - B.settle) / 0.75));
    return (
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `scale(${push})`, opacity: out }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 64, marginTop: -120, transform: `translateY(${(below / 2) * (1 - settle)}px)` }}>
          <OwlMark scale={owlScale} gap={gap} opacity={owlOp} glow={glow} sweep={owlSweep} />
          <Wordmark scale={wordScale} p={wordP} sweep={wordSweep} />
          <Rule width={LOGO.wordmark.w * wordScale * 0.7} p={ease.outExpo(clamp((t - B.tagline + 0.2) / 0.8))} />
          {tag}
        </div>
      </AbsoluteFill>
    );
  }
  const owlScale = compact ? 0.62 : 0.85;
  const wordScale = compact ? 0.62 : 0.86;
  const rowGap = compact ? 40 : 60;
  const rowW = LOGO.owl.w * owlScale + rowGap * 2 + 2 + LOGO.wordmark.w * wordScale;
  const settle = ease.inOutQuart(clamp((t - B.settle) / 0.75));
  const shiftX = (rowW / 2 - (LOGO.owl.w * owlScale) / 2) * (1 - settle); // owl centred until the lockup forms
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: compact ? 'flex-start' : 'center', paddingTop: compact ? 120 : 0, transform: `scale(${push})`, opacity: out }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: compact ? 26 : 44 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: rowGap, transform: `translateX(${shiftX}px)` }}>
          <OwlMark scale={owlScale} gap={gap} opacity={owlOp} glow={glow} sweep={owlSweep} />
          <div style={{ width: 2, height: LOGO.owl.h * owlScale * 0.9, background: `linear-gradient(180deg, transparent, ${C.goldAntique}, transparent)`, opacity: wordP }} />
          <Wordmark scale={wordScale} p={wordP} sweep={wordSweep} />
        </div>
        {tag}
      </div>
    </AbsoluteFill>
  );
};
