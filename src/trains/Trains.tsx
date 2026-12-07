import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { ensureFonts } from '../components/Fonts';
import { FPS, clamp } from './kit';
import * as S from './scenes';
import TL from './timeline.json';

type Word = { w: string; t0: number; t1: number };
type Beat = { id: string; t0: number; t1: number; words: Word[] };
const beats = (TL as { beats: Beat[] }).beats;
const END_PAD = 1.0;
const TOTAL = beats[beats.length - 1].t1 + END_PAD;
export const trainsDuration = Math.ceil(TOTAL * FPS);

const SCENES: Record<string, React.FC<S.SceneProps>> = {
  hook: S.Hook, race: S.Race, boss: S.Boss, yell: S.Yell, wont: S.Wont, rival: S.Rival, wobble: S.Wobble,
  news: S.News, mount: S.Mount, slide: S.Slide, steer: S.Steer, luck: S.Luck, scream: S.Scream, climb: S.Climb, crash: S.Crash,
};

const allWords = beats.flatMap((b) => b.words);

const Caption: React.FC<{ time: number }> = ({ time }) => {
  let idx = -1;
  for (let i = 0; i < allWords.length; i++) if (allWords[i].t0 <= time) idx = i;
  if (idx < 0) return null;
  const w = allWords[idx];
  const next = allWords[idx + 1];
  if (time > w.t1 + 0.5 && (!next || next.t0 > time)) return null;
  const k = clamp((time - w.t0) / 0.1);
  const scale = 0.7 + 0.3 * k + 0.08 * Math.sin(k * Math.PI);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1240, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          fontFamily: 'Montserrat',
          fontWeight: 900,
          fontSize: 96,
          color: '#fff',
          WebkitTextStroke: '14px #111',
          paintOrder: 'stroke fill',
          textShadow: '0 8px 0 rgba(0,0,0,0.35)',
          transform: `scale(${scale})`,
          letterSpacing: 1,
        }}
      >
        {w.w}
      </div>
    </div>
  );
};

export const Trains: React.FC = () => {
  ensureFonts();
  const f = useCurrentFrame();
  const time = f / FPS;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {beats.map((b, i) => {
        const from = Math.round(b.t0 * FPS);
        const to = i + 1 < beats.length ? Math.round(beats[i + 1].t0 * FPS) : trainsDuration;
        const Sc = SCENES[b.id];
        const wt = (n: number) => (b.words[Math.min(n, b.words.length - 1)]?.t0 ?? b.t0) - b.t0;
        return (
          <Sequence key={b.id} from={from} durationInFrames={to - from}>
            <SceneWrap Sc={Sc} d={(to - from) / FPS} wt={wt} />
          </Sequence>
        );
      })}
      <Caption time={time} />
      <Audio src={staticFile('trains/narration.wav')} />
      <Audio src={staticFile('trains/bed.wav')} />
    </AbsoluteFill>
  );
};

const SceneWrap: React.FC<{ Sc: React.FC<S.SceneProps>; d: number; wt: (n: number) => number }> = ({ Sc, d, wt }) => {
  const f = useCurrentFrame();
  return <Sc t={f / FPS} d={d} wt={wt} />;
};
