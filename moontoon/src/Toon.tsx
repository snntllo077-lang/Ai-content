import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import fontUrl from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2';
import tl from './timeline.json';
import { END, shotAt } from './shots';
import { NOW } from './toon';

/* one word at a time, centred — the reference style */
const Word: React.FC<{ t: number }> = ({ t }) => {
  const ws = tl.words;
  let idx = -1;
  for (let i = 0; i < ws.length; i++) {
    const next = i + 1 < ws.length ? ws[i + 1].t0 : ws[i].t1 + 0.4;
    const until = Math.min(next, ws[i].t1 + 0.45);
    if (t >= ws[i].t0 && t < until) { idx = i; break; }
  }
  if (idx < 0) return null;
  const w = ws[idx];
  const age = t - w.t0;
  const s = interpolate(age, [0, 0.05, 0.11], [0.82, 1.06, 1], { extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1130, textAlign: 'center', transform: `scale(${s})` }}>
      <span style={{ fontFamily: 'Baloo', fontWeight: 800, fontSize: 108, color: '#fff', WebkitTextStroke: '16px #111', paintOrder: 'stroke fill', textShadow: '0 7px 0 rgba(0,0,0,0.55)', letterSpacing: 1 }}>{w.w}</span>
    </div>
  );
};

export const Toon: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  NOW.t = t;
  const [h] = useState(() => delayRender('font'));
  useEffect(() => {
    const ff = new FontFace('Baloo', `url(${fontUrl})`, { weight: '800' });
    ff.load().then((l) => { (document.fonts as any).add(l); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const { C, k } = shotAt(t);
  const fade = Math.max(interpolate(t, [0, 0.25], [1, 0], { extrapolateRight: 'clamp' }), interpolate(t, [END - 0.5, END], [0, 1], { extrapolateLeft: 'clamp' }));
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill style={{ filter: 'saturate(1.12) contrast(1.05)' }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 45, position: [0, 2, 6] }}>
        <C t={t} k={k} />
      </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 60% at 50% 48%, rgba(0,0,0,0) 62%, rgba(10,6,30,0.38) 100%)' }} />
      <Word t={t} />
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: fade }} />
      <Audio src={staticFile('narration.wav')} />
      <Audio src={staticFile('music.wav')} volume={0.55} />
    </AbsoluteFill>
  );
};
