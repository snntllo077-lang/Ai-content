import React from 'react';
import { Composition } from 'remotion';
import { DogFilm } from './Dog';
import { END } from './shots';
export const FPS = 30;
export const Root: React.FC = () => (
  <Composition id="Dog" component={DogFilm} width={1080} height={1920} fps={FPS} durationInFrames={Math.ceil(END * FPS)} />
);
