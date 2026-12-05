import React from 'react';
import { Composition } from 'remotion';
import { Intro } from './Intro';
import { FPS, TOTAL } from './config';

export const Root: React.FC = () => (
  <>
    <Composition id="HDStudioIntro" component={Intro} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{ withAudio: true }} />
    <Composition id="HDStudioIntroVertical" component={Intro} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{ withAudio: true }} />
  </>
);
