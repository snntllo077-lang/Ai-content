import React from 'react';
import { Composition } from 'remotion';
import { FPS, H, W } from './lib/brand';
import { durationInFrames, Main } from './Main';
import { Lab } from './scenes/Lab';
import { Trains, trainsDuration } from './trains/Trains';

export const Root: React.FC = () => (
  <>
    <Composition id="Giza" component={Main} durationInFrames={durationInFrames} fps={FPS} width={W} height={H} />
    <Composition id="Lab" component={Lab} durationInFrames={600} fps={FPS} width={W} height={H} />
    <Composition id="Trains" component={Trains} durationInFrames={trainsDuration} fps={30} width={1080} height={1920} />
  </>
);
