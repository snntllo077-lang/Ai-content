import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import fontUrl from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2';
import tl from './timeline.json';
import { END, FREEZE, LN, SWISH, shotAt } from './shots';
import { NOW } from './toon';

const KEY = new Set(['three', 'seconds', 'small', 'smallest', 'nobody', 'shorty', 'night', 'rain', 'snow', 'ten', 'thousand', 'swish', 'jumps', 'kid', 'watching', 'year', 'laughed', 'practiced']);
const clean = (w: string) => w.toLowerCase().replace(/[^a-z]/g, '');

/* one word at a time, keywords bigger and yellow */
const Word: React.FC<{ t: number }> = ({ t }) => {
  const ws = tl.words;
  let idx = -1;
  for (let i = 0; i < ws.length; i++) {
    const next = i + 1 < ws.length ? ws[i + 1].t0 : ws[i].t1 + 0.4;
    if (t >= ws[i].t0 && t < Math.min(next, ws[i].t1 + 0.45)) { idx = i; break; }
  }
  if (idx < 0) return null;
  const w = ws[idx]; const key = KEY.has(clean(w.w));
  const age = t - w.t0;
  const s = interpolate(age, [0, 0.05, 0.12], [0.7, key ? 1.16 : 1.06, 1], { extrapolateRight: 'clamp' });
  const rot = key ? interpolate(age, [0, 0.12], [-6, -2], { extrapolateRight: 'clamp' }) : 0;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1110, textAlign: 'center', transform: `scale(${s}) rotate(${rot}deg)` }}>
      <span style={{ fontFamily: 'Baloo', fontWeight: 800, fontSize: key ? 132 : 108, color: key ? '#ffd23a' : '#fff', WebkitTextStroke: '18px #111', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.6)', letterSpacing: 1, textTransform: key ? 'uppercase' : 'none' }}>{w.w}</span>
    </div>
  );
};

/* shot counter in the montage */
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const a = LN(8) - 0.05, b = LN(9);
  if (t < a || t > b) return null;
  const u = interpolate(t, [a, b - 0.35], [0, 1], { extrapolateRight: 'clamp' });
  const n = Math.round(Math.pow(u, 2.2) * 10000);
  const pop = interpolate(t, [b - 0.4, b - 0.3, b - 0.2], [1, 1.25, 1.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', transform: `scale(${pop})` }}>
      <div style={{ fontFamily: 'Baloo', fontWeight: 800, fontSize: 200, color: '#fff', WebkitTextStroke: '22px #111', paintOrder: 'stroke fill', textShadow: '0 10px 0 rgba(0,0,0,0.6)' }}>{n.toLocaleString('en-US')}</div>
      <div style={{ fontFamily: 'Baloo', fontWeight: 800, fontSize: 70, color: '#ffd23a', WebkitTextStroke: '12px #111', paintOrder: 'stroke fill', marginTop: -40 }}>SHOTS</div>
    </div>
  );
};

export const HoopFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const frozen = t >= FREEZE[0] && t < FREEZE[1];
  const ts = frozen ? FREEZE[0] : t;
  NOW.t = ts;
  const [h] = useState(() => delayRender('font'));
  useEffect(() => {
    const ff = new FontFace('Baloo', `url(${fontUrl})`, { weight: '800' });
    ff.load().then((l) => { (document.fonts as any).add(l); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const { C, k } = shotAt(ts);
  const slow = t > LN(10) - 0.1 && t < SWISH;
  const gray = frozen ? interpolate(t, [FREEZE[0], FREEZE[0] + 0.12], [0, 1], { extrapolateRight: 'clamp' }) : 0;
  const zoom = frozen ? interpolate(t, FREEZE, [1, 1.08]) : 1;
  const flash = Math.max(
    interpolate(t, [FREEZE[1] - 0.04, FREEZE[1], FREEZE[1] + 0.25], [0, 0.9, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(t, [SWISH + 0.03, SWISH + 0.08, SWISH + 0.4], [0, 0.75, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
  );
  const fadeOut = interpolate(t, [END - 0.35, END], [0, 1], { extrapolateLeft: 'clamp' });
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill style={{ filter: `saturate(${(1.15 - (slow ? 0.35 : 0)) * (1 - gray)}) contrast(${1.06 + gray * 0.1}) ${frozen ? 'sepia(0.25)' : ''}`, transform: `scale(${zoom})` }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 45, position: [0, 2, 6] }}>
          <C t={ts} k={k} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 50% 46%, rgba(0,0,0,0) ${slow ? 45 : 62}%, rgba(8,4,24,${slow ? 0.6 : 0.36}) 100%)` }} />
      {frozen && <AbsoluteFill style={{ background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 3px, rgba(0,0,0,0) 3px 7px)' }} />}
      <Counter t={t} />
      <Word t={t} />
      <AbsoluteFill style={{ backgroundColor: '#fff', opacity: flash }} />
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: fadeOut }} />
      <Audio src={staticFile('narration.wav')} />
      <Audio src={staticFile('music.wav')} volume={0.6} />
    </AbsoluteFill>
  );
};
