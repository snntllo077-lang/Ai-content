import React from 'react';
import { Composition } from 'remotion';
import { durationInFrames, FaktVideo, FPS, H, W } from './Video';

export const Root: React.FC = () => (
  <Composition id="FaktVideo" component={FaktVideo} durationInFrames={durationInFrames} fps={FPS} width={W} height={H} />
);
