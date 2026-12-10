import React from 'react';
import { Composition } from 'remotion';
import { Sting, STING_S } from './compositions/Sting';
import { Video } from './compositions/Video';
import { FPS, FRAME } from './lib/brand';
import { PROJECT, projectDurationFrames } from './lib/project';

export const Root: React.FC = () => (
  <>
    <Composition id="Sting-16x9" component={Sting} defaultProps={{ format: 'long' as const }} durationInFrames={Math.round(STING_S * FPS)} fps={FPS} width={1920} height={1080} />
    <Composition id="Sting-9x16" component={Sting} defaultProps={{ format: 'short' as const }} durationInFrames={Math.round(STING_S * FPS)} fps={FPS} width={1080} height={1920} />
    <Composition id="Video" component={Video} durationInFrames={projectDurationFrames()} fps={FPS} width={FRAME[PROJECT.format].w} height={FRAME[PROJECT.format].h} />
  </>
);
