import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { World } from './scenes/World';
import { Credit, Title, Finish } from './overlay';
import { SHOTS, TEXT, TOTAL } from './config';
import { range } from './lib/anim';
import { loadFonts } from './fonts';

loadFonts();

// kesimlarda qorong'ilik (dip to black)
const cutDarkness = (f: number) => {
  let d = 0;
  for (const s of Object.values(SHOTS)) {
    const end = s.from + s.dur;
    if (f < s.from || f >= end) continue;
    const fadeIn = s === SHOTS.camera ? 6 : 14; // diafragmadan uchib o'tish — tez
    d = Math.max(d, 1 - range(f, s.from, s.from + fadeIn));
    if (end < TOTAL && s !== SHOTS.iris) d = Math.max(d, range(f, end - 10, end));
  }
  return d;
};

export const Intro: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  const S = SHOTS;
  const L = (s: { from: number }) => frame - s.from;
  // sarlavha zarbasidagi bitta yumshoq chaqnash
  const flash = (1 - range(frame, S.title.from, S.title.from + 12)) * (frame >= S.title.from ? 0.55 : 0);
  // iris oxirida oq-binafsha nurga kirish
  const irisEnd = S.iris.from + S.iris.dur;
  const irisWhite = frame < irisEnd ? range(frame, irisEnd - 14, irisEnd) * 0.7 : (1 - range(frame, irisEnd, irisEnd + 10)) * 0.7;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <ThreeCanvas width={width} height={height} linear={false} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <World frame={frame} />
      </ThreeCanvas>

      {/* sarlavha ostida qorong'ilashtirish */}
      <AbsoluteFill style={{ background: '#000', opacity: range(frame, S.title.from + 20, S.title.from + 70, 0, 0.45) }} />

      {/* titrlar */}
      <Credit f={L(S.light)} inAt={78} outAt={170} label={TEXT.presents} name={TEXT.studio} x={vertical ? 0.5 : 0.74} y={vertical ? 0.74 : 0.56} align="center" />
      <Credit f={L(S.lens)} inAt={20} outAt={126} label={TEXT.operatorLabel} name={TEXT.operatorName} x={vertical ? 0.5 : 0.07} y={vertical ? 0.78 : 0.62} align={vertical ? 'center' : 'left'} />
      <Credit f={L(S.film)} inAt={40} outAt={168} label={TEXT.tagline} x={0.5} y={vertical ? 0.84 : 0.86} italic />
      <Credit f={L(S.iris)} inAt={12} outAt={70} label={TEXT.craftLabel} name={TEXT.craftName} x={vertical ? 0.5 : 0.93} y={vertical ? 0.8 : 0.74} align={vertical ? 'center' : 'right'} />
      <Credit f={L(S.camera)} inAt={14} outAt={128} label={TEXT.operator2Label} name={TEXT.operator2Name} x={vertical ? 0.5 : 0.07} y={vertical ? 0.8 : 0.76} align={vertical ? 'center' : 'left'} />
      {frame >= S.title.from && <Title f={L(S.title)} studio={TEXT.studio} sub={TEXT.titleSub} dur={S.title.dur} />}

      <AbsoluteFill style={{ background: '#e7dcff', opacity: Math.max(flash, irisWhite), mixBlendMode: 'screen' }} />
      <Finish frame={frame} />
      {!vertical && <><div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: (height - width / 2.39) / 2, background: '#000' }} /><div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: (height - width / 2.39) / 2, background: '#000' }} /></>}
      <AbsoluteFill style={{ background: '#000', opacity: cutDarkness(frame) }} />
      {withAudio && <Audio src={staticFile('music.wav')} />}
    </AbsoluteFill>
  );
};
