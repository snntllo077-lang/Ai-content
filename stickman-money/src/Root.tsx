import React from 'react';
import { Composition } from 'remotion';
import { V11, V11_FRAMES } from './odd/v11';
import { V10, V10_FRAMES } from './odd/v10';
import { V09, V09_FRAMES } from './odd/v09';
import { V08, V08_FRAMES } from './odd/v08';
import { V07, V07_FRAMES } from './odd/v07';
import { V06, V06_FRAMES } from './odd/v06';
import { V05, V05_FRAMES } from './odd/v05';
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
    <Composition id="Odd05" component={V05} durationInFrames={V05_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd06" component={V06} durationInFrames={V06_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd07" component={V07} durationInFrames={V07_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd08" component={V08} durationInFrames={V08_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd09" component={V09} durationInFrames={V09_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd10" component={V10} durationInFrames={V10_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Odd11" component={V11} durationInFrames={V11_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RigTest" component={RigTest} durationInFrames={60} fps={30} width={1920} height={1080} />
  </>
);
