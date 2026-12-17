import React from 'react';
import { Composition } from 'remotion';
import { FPS, H, W } from './lib/brand';
import { durationInFrames, Main } from './Main';
import { Lab } from './scenes/Lab';
import { MaxLeoLab } from './maxleo/Lab';
import { Lab3D } from './maxleo/three/Lab3D';
import { MaxLeoCompositions } from './maxleo/Compositions';

export const Root: React.FC = () => (
  <>
    <Composition id="Giza" component={Main} durationInFrames={durationInFrames} fps={FPS} width={W} height={H} />
    <Composition id="Lab" component={Lab} durationInFrames={600} fps={FPS} width={W} height={H} />
    <Composition id="MaxLeoLab" component={MaxLeoLab} durationInFrames={90} fps={30} width={1080} height={1920} />
    <Composition id="Lab3D" component={Lab3D} durationInFrames={90} fps={30} width={1080} height={1920} defaultProps={{ set: 'garage' as const }} />
    <MaxLeoCompositions />
  </>
);
