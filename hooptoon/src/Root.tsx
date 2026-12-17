import React from 'react';
import { Composition } from 'remotion';
import { HoopFilm } from './Hoop';
import { END } from './shots';
export const FPS = 30;
export const Root: React.FC = () => (
  <Composition id="Hoop" component={HoopFilm} width={1080} height={1920} fps={FPS} durationInFrames={Math.ceil(END * FPS)} />
);
