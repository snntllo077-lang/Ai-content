import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { FPS, sceneFrames, scene, wordAt } from './lib/time';
import { Threat, Cause, Gag, SensorsScene, Fade, Late, Fall } from './scenes/ScenesA';
import { HookQ, Because, Tree, Study, Stat, Outro } from './scenes/ScenesB';
import { HookTitle } from './components/HookTitle';
import { bump, prog } from './lib/motion';
import { Captions } from './components/Captions';
import { Watermark, CallToAction } from './components/Overlay';
import { Grain, Vignette } from './components/Fx';

for (const w of ['800', '900']) loadFont({ family: 'Montserrat', url: staticFile(`fonts/montserrat-latin-${w}-normal.woff2`), weight: w });

const MAP: Record<string, React.FC<{ t: number }>> = {
  hook: HookQ, threat: Threat, cause: Cause, gag: Gag, sensors: SensorsScene, fade: Fade, late: Late, fall: Fall,
  because: Because, tree: Tree, study: Study, stat: Stat, outro: Outro,
};

const TR = 0.13; // overlap: each scene whips in over the previous one

const SceneRunner: React.FC<{ id: string; from: number; first: boolean }> = ({ id, from, first }) => {
  const f = useCurrentFrame();
  const C = MAP[id];
  const lt = f / FPS; // time since this sequence began
  const k = first ? 1 : prog(lt, 0, TR);
  const style: React.CSSProperties = k >= 1 ? {} : {
    opacity: Math.min(1, k * 1.6), filter: `blur(${(1 - k) * 22}px)`, transform: `translateX(${(1 - k) * 90}px) scale(${1 + (1 - k) * 0.06})`,
  };
  return <AbsoluteFill style={style}><C t={(f + from) / FPS - scene(id).t0} /></AbsoluteFill>;
};

/** Words that get a quick camera punch (scale bump), like the reference's emphasis zooms. */
const EMPH: [string, string, number?][] = [
  ['hook', 'most'], ['hook', 'fifty'], ['hook', 'toes'], ['threat', 'floor'], ['cause', 'tiny'], ['gag', 'weak'],
  ['sensors', 'tiny'], ['sensors', 'brain'], ['fade', 'fifty'], ['fade', 'fade'], ['late', 'late'], ['fall', 'over'],
  ['because', 'secret'], ['because', 'bending'], ['tree', 'again', 1], ['study', 'balance'], ['study', 'mobility'],
  ['stat', 'number'], ['outro', 'millions'], ['outro', 'curb'],
];
const EMPH_T = EMPH.map(([id, w, n]) => scene(id).t0 + wordAt(id, w, n ?? 0));
const Punch: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const t = useCurrentFrame() / FPS;
  const k = EMPH_T.reduce((m, te) => Math.max(m, bump(t - te + 0.03)), 0);
  return <AbsoluteFill style={{ transform: `scale(${1 + 0.035 * k})` }}>{children}</AbsoluteFill>;
};

export const Main: React.FC = () => {
  const ctaFrom = scene('outro').t0 + wordAt('outro', 'training');
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden' }}>
      <Punch>
        {Object.keys(MAP).map((id, i) => {
          const { from, dur } = sceneFrames(id);
          const pre = i === 0 ? 0 : Math.round(TR * FPS);
          return (
            <Sequence key={id} from={from - pre} durationInFrames={dur + pre} name={id}>
              <SceneRunner id={id} from={from - pre} first={i === 0} />
            </Sequence>
          );
        })}
      </Punch>
      <Vignette />
      <Grain />
      <Watermark />
      <HookTitle />
      <CallToAction from={ctaFrom} />
      <Captions />
      <Audio src={staticFile('audio/mix.wav')} />
    </AbsoluteFill>
  );
};
