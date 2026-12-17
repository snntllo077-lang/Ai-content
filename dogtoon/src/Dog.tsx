import React, { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import fontUrl from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2';
import tl from './timeline.json';
import { END, LN, shotAt } from './shots';
import { NOW } from './toon';

const KEY = new Set(['seven', 'years', 'half', 'sandwich', 'biscuit', 'scarf', 'red', 'rain', 'snow', 'moved', 'away', 'ran', 'waited', 'spring', 'summer', 'autumn', 'winter', 'young', 'slowly', 'tail', 'wagging', 'still', 'street', 'stray']);
const clean = (w: string) => w.toLowerCase().replace(/[^a-z]/g, '');

const Word: React.FC<{ t: number }> = ({ t }) => {
  const ws = tl.words;
  let idx = -1;
  for (let i = 0; i < ws.length; i++) {
    const next = i + 1 < ws.length ? ws[i + 1].t0 : ws[i].t1 + 0.5;
    if (t >= ws[i].t0 && t < Math.min(next, ws[i].t1 + 0.5)) { idx = i; break; }
  }
  if (idx < 0) return null;
  const w = ws[idx]; const key = KEY.has(clean(w.w));
  const age = t - w.t0;
  const s = interpolate(age, [0, 0.06, 0.14], [0.75, key ? 1.12 : 1.04, 1], { extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1120, textAlign: 'center', transform: `scale(${s})` }}>
      <span style={{ fontFamily: 'Baloo', fontWeight: 800, fontSize: key ? 124 : 104, color: key ? '#ffd86a' : '#fff', WebkitTextStroke: '17px #121018', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.55)', textTransform: key ? 'uppercase' : 'none' }}>{w.w}</span>
    </div>
  );
};

/* film grain tile */
const useGrain = () => useMemo(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d')!; const d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return cv.toDataURL();
}, []);

export const DogFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  NOW.t = t;
  const [h] = useState(() => delayRender('font'));
  useEffect(() => {
    const ff = new FontFace('Baloo', `url(${fontUrl})`, { weight: '800' });
    ff.load().then((l) => { (document.fonts as any).add(l); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const grain = useGrain();
  const { C, k } = shotAt(t);
  const present = t < LN(1) || t >= LN(10);
  const flash = interpolate(t, [LN(1) - 0.05, LN(1), LN(1) + 0.35], [0, 0.85, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    + interpolate(t, [LN(10) - 0.05, LN(10), LN(10) + 0.3], [0, 0.5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const fadeIn = interpolate(t, [0, 0.4], [1, 0], { extrapolateRight: 'clamp' });
  const fadeOut = interpolate(t, [END - 0.8, END], [0, 1], { extrapolateLeft: 'clamp' });
  const grade = present ? 'saturate(0.9) contrast(1.06) hue-rotate(-4deg)' : 'saturate(1.12) contrast(1.05) sepia(0.08)';
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill style={{ filter: grade }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 45, position: [0, 2, 6] }}>
          <C t={t} k={k} />
          <EffectComposer multisampling={4}>
            <Bloom luminanceThreshold={0.96} luminanceSmoothing={0.08} intensity={0.55} mipmapBlur />
          </EffectComposer>
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: present ? 'radial-gradient(ellipse 72% 58% at 50% 46%, rgba(0,0,0,0) 55%, rgba(6,8,30,0.5) 100%)' : 'radial-gradient(ellipse 75% 60% at 50% 46%, rgba(0,0,0,0) 62%, rgba(40,16,0,0.3) 100%)' }} />
      <AbsoluteFill style={{ backgroundImage: `url(${grain})`, backgroundPosition: `${(frame * 97) % 256}px ${(frame * 53) % 256}px`, opacity: 0.05, mixBlendMode: 'overlay' }} />
      <Word t={t} />
      <AbsoluteFill style={{ backgroundColor: '#fff', opacity: flash }} />
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: Math.max(fadeIn, fadeOut) }} />
      <Audio src={staticFile('narration.wav')} />
      <Audio src={staticFile('music.wav')} volume={0.62} />
    </AbsoluteFill>
  );
};
