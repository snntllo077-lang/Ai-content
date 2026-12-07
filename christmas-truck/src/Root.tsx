import React from 'react';
import {Composition} from 'remotion';
import {Commercial} from './Commercial';
import {DURATION_S, FPS} from './scene/path';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="WhiteTruck"
    component={Commercial}
    durationInFrames={Math.round(DURATION_S * FPS)}
    fps={FPS}
    width={3840}
    height={2160}
  />
);
