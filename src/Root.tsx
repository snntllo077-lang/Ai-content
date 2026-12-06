import React from 'react';
import { Composition } from 'remotion';
import { FPS, H, W } from './lib/brand';
import { durationInFrames, Main } from './Main';
import { Lab } from './scenes/Lab';
import { S_FPS, S_FRAMES, S_H, S_W, Samarkand } from './samarkand/Samarkand';
import { P_FPS, P_FRAMES, P_H, P_W, Phone } from './phone/Phone';
import { D_FPS, D_FRAMES, D_H, D_W, Dreams } from './dreams/Dreams';

export const Root: React.FC = () => (
  <>
    <Composition id="Giza" component={Main} durationInFrames={durationInFrames} fps={FPS} width={W} height={H} />
    <Composition id="Dreams" component={Dreams} durationInFrames={D_FRAMES} fps={D_FPS} width={D_W} height={D_H} />
    <Composition id="Samarkand" component={Samarkand} durationInFrames={S_FRAMES} fps={S_FPS} width={S_W} height={S_H} />
    <Composition id="Phone" component={Phone} durationInFrames={P_FRAMES} fps={P_FPS} width={P_W} height={P_H} />
    <Composition id="Lab" component={Lab} durationInFrames={600} fps={FPS} width={W} height={H} />
  </>
);
