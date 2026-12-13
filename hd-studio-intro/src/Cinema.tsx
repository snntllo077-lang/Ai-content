import React from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Credit, HiddenCredit, Finish } from './overlay';
import { TEXT } from './config';
import { range } from './lib/anim';
import { loadFonts } from './fonts';

loadFonts();

// Blender plastinkasi (2.39:1) ustiga titrlar. 24 fps. Kadr raqamlari soniya*24.
const s = (sec: number) => Math.round(sec * 24);
export const CINEMA_FRAMES = 744 + 36;

export const Cinema: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const plateH = Math.round(width / 2.39);
  const top = (height - plateH) / 2;
  const fadeOut = 1 - range(f, 744, CINEMA_FRAMES - 6);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <div style={{ position: 'absolute', left: 0, top, width, height: plateH, overflow: 'hidden', opacity: fadeOut }}>
        <OffthreadVideo src={staticFile('plate.mp4')} style={{ width: '100%', height: '100%' }} muted />
        <Finish frame={f} />
      </div>
      <div style={{ position: 'absolute', left: 0, top, width, height: plateH }}>
        <Credit f={f} inAt={s(2.2)} outAt={s(4.75)} label={TEXT.presents} name={TEXT.studio} x={0.73} y={0.5} />
        <Credit f={f} inAt={s(5.6)} outAt={s(9.2)} label={TEXT.operatorLabel} name={TEXT.operatorName} x={0.07} y={0.7} align="left" scale={1.25} />
        <HiddenCredit f={f} inAt={s(10.6)} outAt={s(13.6)} label="op." name={TEXT.operator2Name} x={0.955} y={0.17} />
        <Credit f={f} inAt={s(14.6)} outAt={s(18.2)} label="kamera · svet · ovoz · montaj" name={TEXT.craftName} x={0.5} y={0.84} />
        <Credit f={f} inAt={s(18.8)} outAt={s(21.2)} label={TEXT.tagline} x={0.5} y={0.86} italic />
      </div>
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
