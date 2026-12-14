import React from 'react';
import { Composition } from 'remotion';
import { Episode } from './Episode';
import { EPS, FPS, H, W } from './timing';

export const MaxLeoCompositions: React.FC = () => (
  <>
    {EPS.map((ep) => (
      <Composition key={ep.id} id={ep.id} component={Episode} defaultProps={{ id: ep.id }} durationInFrames={ep.frames} fps={FPS} width={W} height={H} />
    ))}
  </>
);
