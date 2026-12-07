import React from 'react';
import { Composition } from 'remotion';
import { RigTest } from './RigTest';
import { Film } from './Film';
import { TL } from './lib/anim';

export const Root: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={Math.round(TL.duration * 30)} fps={30} width={1920} height={1080} />
    <Composition id="RigTest" component={RigTest} durationInFrames={60} fps={30} width={1920} height={1080} />
  </>
);
