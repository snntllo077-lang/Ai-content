import React from 'react';
import { Composition } from 'remotion';
import { Moon2D, TOTAL } from './Moon2D';
export const Root: React.FC = () => (
  <Composition id="Moon2D" component={Moon2D} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />
);
