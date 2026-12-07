import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { FPS, TL, tw, easeOut, ease } from './lib/anim';
import { C, FONT, Coin } from './world/World';
import { SCENES } from './scenes';
import meta from './generated/meta.json';

const TRANS: Record<string, 'fade' | 'flash' | 'iris' | 'coin' | 'whip'> = {
  before: 'flash', relationships: 'fade', rise: 'iris', upgrade: 'coin', psychology: 'whip', priorities: 'fade',
  suspicion: 'iris', mia: 'fade', consequences: 'whip', turning: 'fade', message: 'flash',
};
const W = 12;

const Transition: React.FC<{ kind: string; d: number }> = ({ kind, d }) => {
  const a = 1 - Math.min(1, Math.abs(d) / W);
  if (a <= 0) return null;
  if (kind === 'fade' || kind === 'flash') return <AbsoluteFill style={{ background: kind === 'flash' ? '#f4f1e8' : '#000', opacity: a }} />;
  if (kind === 'iris') {
    const r = Math.max(0, Math.abs(d) / W) * 1150;
    return <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}><path fillRule="evenodd" fill="#000" d={`M-10,-10H1930V1090H-10Z M${960 - r},540 a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`} /></svg>;
  }
  if (kind === 'coin') {
    const x = tw(d, -W, W, -1500, 3400, (t) => t);
    return <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}><g transform={`translate(${x},540) rotate(${d * 6})`}><Coin r={1250} spin={0} /></g></svg>;
  }
  // whip: streaks + gray
  return (
    <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
      <rect width={1920} height={1080} fill="#202228" opacity={a * 0.85} />
      {Array.from({ length: 18 }).map((_, i) => <rect key={i} x={((i * 377 + d * 260) % 2600) - 400} y={i * 60} width={600 + (i % 4) * 200} height={6 + (i % 3) * 8} fill="#fff" opacity={a * 0.25} />)}
    </svg>
  );
};

const ChapterCard: React.FC<{ text: string; f: number }> = ({ text, f }) => {
  if (!text) return null;
  const [num, title] = text.split(': ');
  const o = Math.min(tw(f, 18, 36, 0, 1), tw(f, 130, 155, 1, 0));
  if (o <= 0) return null;
  const x = tw(f, 18, 40, -30, 0, easeOut);
  return (
    <div style={{ position: 'absolute', left: 70 + x, top: 60, opacity: o, fontFamily: FONT }}>
      <div style={{ color: C.gold, fontWeight: 800, fontSize: 22, letterSpacing: 6 }}>{num.toUpperCase()}</div>
      <div style={{ color: '#f4f1e8', fontWeight: 800, fontSize: 40, letterSpacing: 1, background: 'rgba(17,18,20,0.72)', padding: '6px 18px', marginTop: 6 }}>{title}</div>
    </div>
  );
};

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {TL.scenes.map((sc) => {
        const from = Math.round(sc.t0 * FPS), dur = Math.round((sc.t1 - sc.t0) * FPS);
        const S = SCENES[sc.id];
        return (
          <Sequence key={sc.id} from={from} durationInFrames={dur} name={sc.id}>
            <S sc={sc} />
            <ChapterCardWrap text={sc.chapter} />
          </Sequence>
        );
      })}
      {TL.scenes.slice(1).map((sc) => <Transition key={sc.id} kind={TRANS[sc.id]} d={f - Math.round(sc.t0 * FPS)} />)}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)' }} />
      {meta.mix && <Audio src={staticFile('mix.wav')} />}
    </AbsoluteFill>
  );
};

const ChapterCardWrap: React.FC<{ text: string }> = ({ text }) => <ChapterCard text={text} f={useCurrentFrame()} />;
