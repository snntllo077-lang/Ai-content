import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { FPS, sceneFrames, scene, wordAt } from './lib/time';
import { Hook, Cause, Gag, SensorsScene, Fade, Late, Fall } from './scenes/ScenesA';
import { Why, Because, Tree, Study, Stat, Outro } from './scenes/ScenesB';
import { Captions } from './components/Captions';
import { Watermark, CallToAction } from './components/Overlay';
import { Grain, Vignette } from './components/Fx';

for (const w of ['800', '900']) loadFont({ family: 'Montserrat', url: staticFile(`fonts/montserrat-latin-${w}-normal.woff2`), weight: w });

const MAP: Record<string, React.FC<{ t: number }>> = {
  hook: Hook, cause: Cause, gag: Gag, sensors: SensorsScene, fade: Fade, late: Late, fall: Fall,
  why: Why, because: Because, tree: Tree, study: Study, stat: Stat, outro: Outro,
};

const SceneRunner: React.FC<{ id: string; from: number }> = ({ id, from }) => {
  const f = useCurrentFrame();
  const C = MAP[id];
  return <C t={(f + from) / FPS - scene(id).t0} />;
};

export const Main: React.FC = () => {
  const ctaFrom = scene('outro').t0 + wordAt('outro', 'training');
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden' }}>
      {Object.keys(MAP).map((id) => {
        const { from, dur } = sceneFrames(id);
        return (
          <Sequence key={id} from={from} durationInFrames={dur} name={id}>
            <SceneRunner id={id} from={from} />
          </Sequence>
        );
      })}
      <Vignette />
      <Grain />
      <Watermark />
      <CallToAction from={ctaFrom} />
      <Captions />
      <Audio src={staticFile('audio/mix.wav')} />
    </AbsoluteFill>
  );
};
