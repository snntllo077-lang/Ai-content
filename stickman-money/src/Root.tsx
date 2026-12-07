import React from 'react';
import { Composition } from 'remotion';
import { V04, V04_FRAMES } from './odd/v04';
import { V03, V03_FRAMES } from './odd/v03';
import { RigTest } from './RigTest';
import { Film } from './Film';
import { TL } from './lib/anim';
import { MoneyShort, SHORT_FRAMES } from './short/MoneyShort';
import { V01, V01_FRAMES } from './odd/v01';
import { V02, V02_FRAMES } from './odd/v02';

export const Root: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={Math.round(TL.duration * 30)} fps={30} width={1920} height={1080} />
    <Composition id="MoneyShort" component={MoneyShort} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd01" component={V01} durationInFrames={V01_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd02" component={V02} durationInFrames={V02_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd03" component={V03} durationInFrames={V03_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd04" component={V04} durationInFrames={V04_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RigTest" component={RigTest} durationInFrames={60} fps={30} width={1920} height={1080} />
  </>
);
