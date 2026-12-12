import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FPS, scene, wordAt } from '../lib/time';
import { pop, prog } from '../lib/motion';

/** The question on screen from frame 0, so the hook reads with the sound off. */
export const HookTitle: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const s = scene('hook');
  const end = s.t1;
  if (t > end + 0.1) return null;
  const tEven = s.t0 + wordAt('hook', 'even');
  const out = 1 - prog(t, end - 0.12, end + 0.05);
  const l1 = pop(t, 0.0, 0.4) * out;
  const l2 = pop(t, tEven - 0.05, 0.4) * out;
  const shadow = '0 5px 0 rgba(0,0,0,0.35), 0 10px 26px rgba(0,0,0,0.5)';
  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <div style={{ position: 'absolute', top: 250, width: 980, textAlign: 'center', fontFamily: 'Montserrat', fontWeight: 900, color: '#fff', textShadow: shadow, lineHeight: 1.02 }}>
        <div style={{ fontSize: 66, transform: `scale(${l1})` }}>WHY DO MOST PEOPLE</div>
        <div style={{ fontSize: 66, transform: `scale(${l1})` }}>
          OVER <span style={{ color: '#ffb02e', fontSize: 120, textShadow: '0 0 2px #b85a0c, 0 6px 0 #c4620f, 0 12px 26px rgba(0,0,0,0.5)' }}>50</span> DO YOGA
        </div>
        <div style={{ fontSize: 38, marginTop: 16, whiteSpace: 'nowrap', transform: `scale(${l2})`, opacity: l2 > 0 ? 1 : 0 }}>
          <span style={{ background: '#e8453c', padding: '6px 18px', borderRadius: 14, boxShadow: '0 6px 0 #a52a22' }}>EVEN IF THEY CAN'T TOUCH THEIR TOES?</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
