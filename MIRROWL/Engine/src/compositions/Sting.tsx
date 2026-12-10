import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Atmosphere } from '../components/Atmosphere';
import { useBrandFonts } from '../components/Fonts';
import { Grain } from '../components/Grain';
import { LogoReveal } from '../components/LogoReveal';
import { C, Format } from '../lib/brand';
import { PROJECT } from '../lib/project';

export const STING_S = 4.5;

export const Sting: React.FC<{ format: Format }> = ({ format }) => {
  useBrandFonts();
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 50% at 50% 45%, ${C.charcoal} 0%, ${C.black} 75%)` }}>
      <Atmosphere dust={format === 'short' ? 30 : 36} shaft seed={`sting-${format}`} />
      <LogoReveal t={t} format={format} tagline="Look closer" dur={STING_S} />
      <Grain />
      {PROJECT.stingAudio && <Audio src={staticFile('brand/sting.wav')} />}
    </AbsoluteFill>
  );
};
