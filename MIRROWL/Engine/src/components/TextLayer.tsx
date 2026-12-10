import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, FONT, Format, SAFE, TYPE } from '../lib/brand';
import { clamp, ease, textEnv } from '../lib/motion';
import type { TextLayer as TL } from '../lib/project';
import { Rule } from './Logo';

/** Editorial text over a scene: title, kicker, big number or quote. Enters with a 12 px rise; still while read. */
/** "2.2 µm" at progress e (0..1): the digits run up from zero, keeping their decimals and suffix. */
const countUp = (value: string, e: number) => {
  const m = value.match(/^([^\d]*)(\d+(?:[.,]\d+)?)(.*)$/);
  if (!m) return value;
  const dec = (m[2].split(/[.,]/)[1] ?? '').length;
  return `${m[1]}${(parseFloat(m[2].replace(',', '.')) * e).toFixed(dec)}${m[3]}`;
};

/** Kinetic scale: a wide band (the familiar thing) drawn in, then a line `ratio` as wide (the tiny thing) strikes beside it. */
const Scale: React.FC<{ layer: Extract<TL, { kind: 'scale' }>; t: number; t0: number; t1: number; cue: number }> = ({ layer, t, t0, t1, cue }) => {
  const out = 1 - ease.in(clamp((t - (t1 - 0.25)) / 0.25));
  const band = ease.outExpo(clamp((t - t0 - 0.2) / 0.9));
  const line = ease.outExpo(clamp((t - cue) / 0.45));
  const flash = Math.exp(-Math.max(0, t - cue) * 5) * (t >= cue ? 1 : 0);
  const numIn = ease.outExpo(clamp((t - cue + 0.1) / 0.6));
  const W = 420;
  const top = 560;
  const H = 560;
  const bandX = 230;
  const lineX = 800;
  const lw = Math.max(2, W * layer.ratio);
  const label = (txt: string, cx: number, color: string, op: number) => (
    <div style={{ position: 'absolute', top: top + H + 34, left: cx, transform: 'translateX(-50%)', fontFamily: FONT.sans, fontWeight: 700, fontSize: 28, letterSpacing: '0.24em', color, opacity: op * out, whiteSpace: 'nowrap', textShadow: '0 2px 16px rgba(0,0,0,0.9)' }}>
      {txt}
    </div>
  );
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* the number, arriving in focus */}
      <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', opacity: numIn * out, filter: `blur(${(1 - numIn) * 16}px)` }}>
        <div style={{ fontFamily: FONT.serif, fontWeight: 700, fontSize: 200, lineHeight: 1, color: C.goldWarm, textShadow: '0 4px 30px rgba(0,0,0,0.8)' }}>{layer.value}</div>
        {layer.sub && (
          <div style={{ marginTop: 14, fontFamily: FONT.sans, fontWeight: 600, fontSize: 30, letterSpacing: '0.22em', textTransform: 'uppercase', color: C.goldAntique }}>{layer.sub}</div>
        )}
      </div>
      {/* the hair: a lit cylinder with faint cuticle scales */}
      <div
        style={{
          position: 'absolute',
          top,
          left: bandX,
          width: W,
          height: H,
          opacity: out,
          clipPath: `inset(0 0 ${(1 - band) * 100}% 0)`,
          background: `repeating-linear-gradient(172deg, rgba(0,0,0,0.16) 0 2px, transparent 2px 30px), linear-gradient(90deg, #1d1a16 0%, #6f685d 22%, #cfc6b6 48%, #8d8577 70%, #1d1a16 100%)`,
          borderRadius: 6,
          boxShadow: '0 0 50px rgba(0,0,0,0.6)',
        }}
      />
      {/* the error: a gold line 1/50 as wide */}
      <div
        style={{
          position: 'absolute',
          top,
          left: lineX - lw / 2,
          width: lw,
          height: H * line,
          opacity: out,
          background: `linear-gradient(180deg, ${C.logoGold}, ${C.goldWarm})`,
          boxShadow: `0 0 ${18 + 40 * flash}px rgba(229,167,63,${0.7 + 0.3 * flash})`,
        }}
      />
      {label(layer.big, bandX + W / 2, C.logoSilver, band)}
      {label(layer.small, lineX, C.goldWarm, line)}
    </AbsoluteFill>
  );
};

export const TextLayer: React.FC<{ layer: TL; t: number; t0: number; t1: number; format: Format; cue?: number }> = ({
  layer,
  t,
  t0,
  t1,
  format,
  cue,
}) => {
  if (layer.kind === 'scale') return <Scale layer={layer} t={t} t0={t0} t1={t1} cue={cue ?? t0 + 0.9} />;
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
      <div style={{ fontFamily: FONT.sans, fontWeight: 600, fontSize: T.kicker, letterSpacing: '0.22em', textTransform: 'uppercase', color: C.goldAntique, textShadow: '0 2px 14px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.85)' }}>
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
    const e = ease.outExpo(clamp((t - t0 - 0.15) / 0.9));
    const f = layer.focusIn ? 1 - ease.outQuint(clamp((t - t0 - 0.1) / 0.7)) : 0;
    body = (
      <>
        <div
          style={{
            fontFamily: FONT.serif,
            fontWeight: 700,
            fontSize: T.number,
            lineHeight: 0.9,
            color: C.goldWarm,
            textShadow: shadow,
            fontVariantNumeric: layer.count ? 'lining-nums tabular-nums' : 'lining-nums',
            filter: f > 0.01 ? `blur(${(f * 18).toFixed(2)}px)` : undefined,
            letterSpacing: layer.focusIn ? `${(f * 0.12).toFixed(3)}em` : undefined,
            whiteSpace: 'nowrap',
          }}
        >
          {layer.count ? countUp(layer.value, e) : layer.value}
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
