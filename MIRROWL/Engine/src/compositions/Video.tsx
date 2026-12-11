import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Atmosphere } from '../components/Atmosphere';
import { buildChunks, Captions } from '../components/Captions';
import { Chips } from '../components/Chips';
import { useBrandFonts } from '../components/Fonts';
import { Grain } from '../components/Grain';
import { LogoReveal } from '../components/LogoReveal';
import { FilmDefs, Plate } from '../components/Plate';
import { TextLayer } from '../components/TextLayer';
import { C } from '../lib/brand';
import { clamp, ease } from '../lib/motion';
import { endCardSeconds, PROJECT, shotAt, timedScenes, TimedScene, wordTime } from '../lib/project';

const TRANS = { mirror: 0.6, fade: 0.5, sweep: 0.7, cut: 0 } as const;

/** Signature mirror wipe: the outgoing shot splits at the centre line and the halves part (gold edge | silver edge). */
const MirrorWipe: React.FC<{ prev: TimedScene; t: number; p: number }> = ({ prev, t, p }) => {
  const { width: W } = useVideoConfig();
  const e = ease.inOutQuart(p);
  const half = (side: 'L' | 'R') => (
    <AbsoluteFill
      style={{
        clipPath: side === 'L' ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)',
        transform: `translateX(${(side === 'L' ? -1 : 1) * e * (W / 2 + 8)}px)`,
      }}
    >
      <Plate scene={shotAt(prev, t).scene} t={t} />
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: side === 'L' ? W / 2 - 3 : W / 2,
          width: 3,
          background: side === 'L' ? C.goldWarm : C.logoSilver,
          boxShadow: `0 0 24px ${side === 'L' ? 'rgba(212,175,106,0.8)' : 'rgba(226,224,221,0.7)'}`,
        }}
      />
    </AbsoluteFill>
  );
  return (
    <>
      {half('L')}
      {half('R')}
    </>
  );
};

const LightSweepCut: React.FC<{ p: number }> = ({ p }) => {
  const { width: W } = useVideoConfig();
  return (
    <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none', opacity: Math.sin(Math.PI * p) * 0.8 }}>
      <div
        style={{
          position: 'absolute',
          top: '-50%',
          height: '200%',
          width: W * 0.35,
          left: -W * 0.5 + p * W * 1.6,
          transform: 'rotate(18deg)',
          background: 'linear-gradient(90deg, transparent, rgba(212,175,106,0.55), rgba(255,240,210,0.7), rgba(212,175,106,0.55), transparent)',
          filter: 'blur(12px)',
        }}
      />
    </AbsoluteFill>
  );
};

export const Video: React.FC = () => {
  useBrandFonts();
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const format = PROJECT.format;
  const scenes = useMemo(() => timedScenes(), []);
  const chunks = useMemo(() => buildChunks(scenes, format), [scenes, format]);
  const showCaptions = PROJECT.storyboard?.captions ?? format === 'short';
  const endStart = scenes.length ? scenes[scenes.length - 1].t1 : 0;
  const hasEnd = PROJECT.storyboard?.endCard !== false;

  const i = scenes.findIndex((s) => t >= s.t0 && t < s.t1);
  const sc = i >= 0 ? scenes[i] : null;
  const prev = i > 0 ? scenes[i - 1] : null;
  const tr = sc?.transition ?? 'cut';
  const trDur = TRANS[tr];
  const trP = sc && prev && trDur > 0 ? clamp((t - sc.t0) / trDur) : 1;
  const cur = sc ? shotAt(sc, t) : null;
  // a cut inside a scene lands 5 % tight and settles: the punch-in that keeps a fast edit physical
  const punch = cur?.punch ? 1 + 0.05 * (1 - ease.outCubic(clamp((t - cur.t0) / 0.3))) : 1;

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <FilmDefs />
      {cur && (
        <AbsoluteFill style={{ transform: punch !== 1 ? `scale(${punch})` : undefined }}>
          <Plate scene={cur.scene} t={t} />
        </AbsoluteFill>
      )}
      {sc && prev && tr === 'fade' && trP < 1 && (
        <AbsoluteFill style={{ opacity: 1 - ease.inOutSine(trP) }}>
          <Plate scene={shotAt(prev, t).scene} t={t} />
        </AbsoluteFill>
      )}
      {sc && prev && tr === 'mirror' && trP < 1 && <MirrorWipe prev={prev} t={t} p={trP} />}
      <Atmosphere dust={format === 'short' ? 22 : 30} seed={`v-${sc?.id ?? 'end'}`} />
      {sc && tr === 'sweep' && trP < 1 && <LightSweepCut p={trP} />}
      {sc?.text && (
        <TextLayer layer={sc.text} t={t} t0={sc.t0} t1={sc.t1} format={format} scene={sc} cue={sc.text.kind === 'scale' ? wordTime(sc, sc.text.word, 0.9) : undefined} />
      )}
      {sc && <Chips source={cur?.source} label={cur?.label} t={t} t0={sc.t0} t1={sc.t1} format={format} />}
      {showCaptions && sc?.captions !== false && <Captions chunks={chunks} t={t} format={format} />}
      {hasEnd && t >= endStart && (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 50% at 50% 45%, ${C.charcoal} 0%, ${C.black} 75%)` }}>
          <Atmosphere dust={24} shaft seed="end" />
          <LogoReveal
            t={t - endStart}
            format={format}
            tagline="Stay curious · Think deeper · Know more"
            dur={endCardSeconds(format)}
            fadeOut={format === 'short'}
            compact={format === 'long'}
          />
        </AbsoluteFill>
      )}
      <Grain />
      {/* no end card: the last 0.4 s dips to black, so the Short's loop restarts from a clean frame */}
      {!hasEnd && <AbsoluteFill style={{ background: '#000', opacity: ease.in(clamp((t - (endStart - 0.4)) / 0.4)) }} />}
      {PROJECT.narration && <Audio src={staticFile(PROJECT.narration)} />}
      {PROJECT.music && <Audio src={staticFile(PROJECT.music)} volume={(f) => (hasEnd ? 1 : clamp((durationInFrames - f) / (0.9 * fps)))} />}
      {PROJECT.sfx && <Audio src={staticFile(PROJECT.sfx)} />}
      {hasEnd && PROJECT.stingAudio && (
        <Sequence from={Math.round(endStart * fps)}>
          <Audio src={staticFile('brand/sting.wav')} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
