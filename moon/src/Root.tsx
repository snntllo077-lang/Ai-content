import React from 'react';
import { Composition } from 'remotion';
import { Moon } from './Moon';
export const FPS = 30;
export const Root: React.FC = () => (
  <Composition id="Moon" component={Moon} width={1080} height={1920} fps={FPS} durationInFrames={900} />
);
