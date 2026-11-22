import React from 'react';
import { Composition } from 'remotion';
import { FPS, H, W } from './lib/brand';
import { durationInFrames, Main } from './Main';
import { Lab } from './scenes/Lab';

export const Root: React.FC = () => (
  <>
    <Composition id="Giza" component={Main} durationInFrames={durationInFrames} fps={FPS} width={W} height={H} />
    <Composition id="Lab" component={Lab} durationInFrames={600} fps={FPS} width={W} height={H} />
  </>
);
