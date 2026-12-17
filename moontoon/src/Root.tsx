import React from 'react';
import { Composition } from 'remotion';
import { Toon } from './Toon';
import { END } from './shots';
export const FPS = 24;
export const Root: React.FC = () => (
  <Composition id="Toon" component={Toon} width={1080} height={1920} fps={FPS} durationInFrames={Math.ceil(END * FPS)} />
);
