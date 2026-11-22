import React from 'react';
import { C, FONT } from '../lib/brand';
import { clamp, ease, F, inOut } from '../lib/motion';

/**
 * Screen-space HUD element: never affected by the camera, never moves while
 * readable. Entrance = mask reveal (ease-out-expo 18 f), exit = mask wipe (ease-in 10 f).
 */
export const Plate: React.FC<{
  t: number;
  tIn: number;
  tOut: number;
  x: number;
  y: number;
  anchor?: 'left' | 'center' | 'right';
  children: React.ReactNode;
  pad?: [number, number];
  bg?: string;
  border?: string;
  radius?: number;
}> = ({ t, tIn, tOut, x, y, anchor = 'left', children, pad = [16, 28], bg = C.ink, border, radius = 14 }) => {
  if (t < tIn - 0.01 || t > tOut + F(11)) return null;
  const pin = ease.outExpo(clamp((t - tIn) / F(18)));
  const pout = ease.in(clamp((t - tOut) / F(10)));
  const tr = anchor === 'left' ? '0%' : anchor === 'center' ? '-50%' : '-100%';
  // reveal from left edge, exit wipes to the right
  const clip = `inset(0 ${(1 - pin) * 100}% 0 ${pout * 100}% round ${radius}px)`;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(${tr}, 0)`,
        clipPath: clip,
        background: bg,
        border: border ? `3px solid ${border}` : undefined,
        borderRadius: radius,
        padding: `${pad[0]}px ${pad[1]}px`,
        fontFamily: FONT,
        whiteSpace: 'nowrap',
        boxShadow: '0 6px 0 rgba(26,20,16,0.25)',
      }}
    >
      {children}
    </div>
  );
};

/** Digits in fixed-width cells so counters tick without jitter (tabular figures). */
export const Tab: React.FC<{ s: string; size: number; color?: string; weight?: number }> = ({ s, size, color = C.accent, weight = 900 }) => (
  <span style={{ fontFamily: FONT, fontWeight: weight, fontSize: size, color, fontVariantNumeric: 'tabular-nums', letterSpacing: '0.02em', lineHeight: 1 }}>
    {[...s].map((ch, i) =>
      /[0-9\u2007]/.test(ch) ? (
        <span key={i} style={{ display: 'inline-block', width: '0.69em', textAlign: 'center' }}>
          {ch}
        </span>
      ) : (
        <span key={i}>{ch}</span>
      ),
    )}
  </span>
);

/** Counter label on an ink plate: accent figures that tick from 0 to the final value. */
export const Counter: React.FC<{
  t: number;
  tIn: number;
  tOut: number;
  x: number;
  y: number;
  anchor?: 'left' | 'center' | 'right';
  size?: number;
  render: (p: number) => string; // p 0..1 tick progress
  tickFrom: number;
  tickDur: number;
}> = ({ t, tIn, tOut, x, y, anchor, size = 84, render, tickFrom, tickDur }) => {
  const p = ease.inOutQuart(clamp((t - tickFrom) / tickDur));
  return (
    <Plate t={t} tIn={tIn} tOut={tOut} x={x} y={y} anchor={anchor} pad={[14, 30]}>
      <Tab s={render(p)} size={size} />
    </Plate>
  );
};

export const ChapterCard: React.FC<{ t: number; t0: number; lines: [string, string] }> = ({ t, t0, lines }) => {
  const tIn = t0 + 0.25;
  const tOut = t0 + 3.0;
  return (
    <Plate t={t} tIn={tIn} tOut={tOut} x={96} y={78} pad={[18, 34]}>
      <div style={{ fontWeight: 900, fontSize: 28, letterSpacing: '0.22em', color: C.accent, lineHeight: 1.1 }}>{lines[0]}</div>
      <div style={{ fontWeight: 900, fontSize: 56, color: C.casing, lineHeight: 1.15, marginTop: 6 }}>{lines[1]}</div>
    </Plate>
  );
};

export const fade = (t: number, tIn: number, tOut: number) => inOut(t, tIn, tOut);

// ---- registry-driven HUD (src/lib/hud.ts) ----
import type { HudItem } from '../lib/hud';

export const HudCounter: React.FC<{ t: number; item: HudItem; render: (p: number) => string }> = ({ t, item, render }) => (
  <Counter t={t} tIn={item.tIn} tOut={item.tOut} x={item.x} y={item.y} anchor={item.anchor} size={item.size} render={render} tickFrom={item.tickFrom ?? item.tIn} tickDur={item.tickDur ?? 1} />
);

export const HudLabel: React.FC<{ t: number; item: HudItem; color?: string }> = ({ t, item, color = C.accent }) => (
  <Plate t={t} tIn={item.tIn} tOut={item.tOut} x={item.x} y={item.y} anchor={item.anchor} pad={item.pad ?? [14, 30]}>
    <Tab s={item.text} size={item.size} color={color} />
  </Plate>
);

/** Thousands with a thin space, Russian decimal comma. */
export const fmtInt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
