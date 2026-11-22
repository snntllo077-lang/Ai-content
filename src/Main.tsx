import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { ensureFonts } from './components/Fonts';
import { Grain } from './components/Grain';
import { ChapterCard } from './components/Hud';
import { Subtitles } from './components/Subtitles';
import { C, FPS, TEXT } from './lib/brand';
import { clamp, ease } from './lib/motion';
import { ALL_WORDS, beat, hasBeat, META, TOTAL_SECONDS } from './lib/timeline';
import { TRANSITIONS, TransKind } from './transitions/Transitions';
import { SEGMENTS } from './scenes';

ensureFonts();

import { HALF } from './scenes/halfTrans';
export const HALF_TRANS = HALF; // 0.4 s transitions centred on the cut

type Seg = { key: string; start: number; end: number; C: React.FC<{ t: number }>; out?: TransKind; at?: [number, number] };

export const SEGS: Seg[] = (() => {
  const list = SEGMENTS.filter((s) => s.beats.some(hasBeat)).map((s) => ({ ...s, start: beat(s.beats.find(hasBeat)!).t0 }));
  return list.map((s, i) => ({ key: s.key, C: s.C, out: s.out, at: s.at, start: s.start, end: i < list.length - 1 ? list[i + 1].start : TOTAL_SECONDS }));
})();

const SceneAt: React.FC<{ seg: Seg; t: number }> = ({ seg, t }) => {
  const S = seg.C;
  return (
    <AbsoluteFill>
      <S t={t} />
    </AbsoluteFill>
  );
};

export const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  let i = SEGS.findIndex((s) => t >= s.start && t < s.end);
  if (i < 0) i = SEGS.length - 1;
  const seg = SEGS[i];
  const next = SEGS[i + 1];
  const prev = SEGS[i - 1];

  let body: React.ReactNode = <SceneAt seg={seg} t={t} />;
  const trans = (a: Seg, b: Seg, B: number) => {
    const p = ease.inOutQuart(clamp((t - (B - HALF_TRANS)) / (2 * HALF_TRANS)));
    const T = TRANSITIONS[a.out ?? 'match'];
    return <T p={p} out={<SceneAt seg={a} t={t} />} inc={<SceneAt seg={b} t={t} />} seed={a.key} at={a.at} />;
  };
  if (next && t >= next.start - HALF_TRANS) body = trans(seg, next, next.start);
  else if (prev && t < seg.start + HALF_TRANS) body = trans(prev, seg, seg.start);

  return (
    <AbsoluteFill style={{ background: C.ink }}>
      {body}
      <Grain />
      {Object.entries(TEXT.chapters).map(([id, lines]) => (hasBeat(id) ? <ChapterCard key={id} t={t} t0={beat(id).t0} lines={lines} /> : null))}
      <Subtitles t={t} />
      {META.hasAudio && <Audio src={staticFile('narration.wav')} />}
      {META.hasScore && <Audio src={staticFile('audio/music.wav')} volume={(f) => duckAt(f, 0.32)} />}
      {META.hasScore && <Audio src={staticFile('audio/sfx.wav')} volume={(f) => duckAt(f, 0.6)} />}
    </AbsoluteFill>
  );
};

export const durationInFrames = Math.ceil(TOTAL_SECONDS * FPS);

// Ducking under the narration (only when narration.wav exists): 0.12 s attack before
// each word, 0.35 s release after it. Precomputed once per frame -> pure function of frame.
const VOICE: Float32Array = (() => {
  const a = new Float32Array(durationInFrames + 1);
  if (!META.hasAudio) return a;
  for (const w of ALL_WORDS) {
    const f0 = Math.max(0, Math.floor((w.t0 - 0.12) * FPS));
    const f1 = Math.min(durationInFrames, Math.ceil((w.t1 + 0.35) * FPS));
    for (let f = f0; f <= f1; f++) a[f] = 1;
  }
  // smooth 8 frames so the duck glides
  const out = new Float32Array(a.length);
  for (let f = 0; f < a.length; f++) {
    let s = 0;
    let n = 0;
    for (let k = -8; k <= 8; k++) {
      const v = a[f + k];
      if (v !== undefined) {
        s += v;
        n++;
      }
    }
    out[f] = s / n;
  }
  return out;
})();
const duckAt = (f: number, depth: number) => 1 - (1 - depth) * (VOICE[Math.min(VOICE.length - 1, Math.max(0, f))] ?? 0);
