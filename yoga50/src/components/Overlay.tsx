import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FPS } from '../lib/time';
import { prog, easeOut, pop } from '../lib/motion';
import { HANDLE, CTA } from '../brand';

export const Watermark: React.FC = () => (
  <div style={{ position: 'absolute', left: 66, top: 130, display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'Montserrat', fontWeight: 800, fontSize: 22, letterSpacing: 2, color: 'rgba(255,255,255,0.62)', textTransform: 'uppercase', textShadow: '0 1px 3px rgba(0,0,0,0.4)' }}>
    <svg width={22} height={22} viewBox="0 0 22 22"><circle cx={11} cy={11} r={9} fill="none" stroke="rgba(255,255,255,0.62)" strokeWidth={3} /><circle cx={11} cy={11} r={3} fill="rgba(255,255,255,0.62)" /></svg>
    {HANDLE}
  </div>
);

/** "COMMENT <WORD>" call to action over the last seconds, styled like the reference's end card. */
export const CallToAction: React.FC<{ from: number }> = ({ from }) => {
  const t = useCurrentFrame() / FPS - from;
  if (t < 0) return null;
  const a = pop(t, 0, 0.5);
  const b = pop(t, 0.12, 0.5);
  const c = prog(t, 0.3, 0.6, easeOut);
  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <div style={{ position: 'absolute', top: 700, textAlign: 'center', fontFamily: 'Montserrat', textShadow: '0 6px 18px rgba(0,0,0,0.45)' }}>
        <div style={{ fontWeight: 900, fontSize: 78, color: '#fff', letterSpacing: 2, transform: `scale(${a})` }}>{CTA.top}</div>
        <div style={{ position: 'relative', fontWeight: 900, fontSize: 168, lineHeight: 1, marginTop: -6, transform: `scale(${b})` }}>
          <div style={{ position: 'absolute', inset: 0, color: 'rgba(40,20,0,0.55)', transform: 'translate(0,7px)', filter: 'blur(5px)' }}>{CTA.word}</div>
          <div style={{ position: 'relative', background: 'linear-gradient(180deg,#ffe08a 0%,#ffb23a 50%,#f07c1c 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{CTA.word}</div>
        </div>
        <div style={{ fontWeight: 800, fontSize: 40, color: '#fff', marginTop: 14, opacity: c }}>{CTA.sub}</div>
      </div>
    </AbsoluteFill>
  );
};
