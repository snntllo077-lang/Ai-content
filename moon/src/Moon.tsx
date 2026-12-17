import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import fontUrl from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2';
import { SceneEarth, SceneGarage, SceneLanding, SceneLaunch, SceneRoof, SceneSpace } from './scenes';

export const CUTS = [0, 150, 300, 450, 630, 780, 900];

type Cap = { from: number; to: number; text: string; big?: boolean; title?: boolean; y?: number };
export const CAPTIONS: Cap[] = [
  { from: 6, to: 140, text: 'Everyone said the moon was too far.' },
  { from: 156, to: 236, text: 'So he built a rocket… out of junk.' },
  { from: 240, to: 298, text: 'Nine nights it only coughed smoke.' },
  { from: 302, to: 315, text: '3', big: true },
  { from: 315, to: 330, text: '2', big: true },
  { from: 330, to: 345, text: '1', big: true },
  { from: 348, to: 446, text: 'On the tenth night… it ROARED!' },
  { from: 456, to: 538, text: 'Past the clouds…' },
  { from: 542, to: 626, text: '…into the silent stars.' },
  { from: 636, to: 700, text: 'He landed softly…' },
  { from: 706, to: 776, text: '…and planted his little flag.' },
  { from: 784, to: 838, text: 'Then he looked back at the tiny blue Earth.' },
  { from: 842, to: 900, text: 'HE FLEW\nTO THE MOON', title: true },
];

const Caption: React.FC<{ c: Cap; frame: number; fps: number }> = ({ c, frame, fps }) => {
  const local = frame - c.from;
  const pop = spring({ frame: local, fps, config: { damping: 11, stiffness: 180 } });
  const out = interpolate(frame, [c.to - 5, c.to], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const scale = (0.6 + 0.4 * pop) * (c.big ? 1 + local * 0.01 : 1);
  const size = c.title ? 150 : c.big ? 380 : 78;
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: c.title ? '30%' : c.big ? '28%' : '68%', textAlign: 'center', transform: `scale(${scale})`, opacity: out * Math.min(1, pop * 1.5) }}>
      <span style={{
        fontFamily: 'Baloo', fontWeight: 800, fontSize: size, lineHeight: 1.0, whiteSpace: 'pre-line',
        color: c.title ? '#ffd34d' : '#ffffff',
        WebkitTextStroke: `${c.title ? 14 : c.big ? 18 : 10}px #1a1030`, paintOrder: 'stroke fill',
        textShadow: '0 10px 0 rgba(0,0,0,0.35)', letterSpacing: c.title ? 4 : 0,
      }}>{c.text}</span>
    </div>
  );
};

export const Moon: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const [handle] = useState(() => delayRender('font'));
  useEffect(() => {
    const ff = new FontFace('Baloo', `url(${fontUrl})`, { weight: '800' });
    ff.load().then((l) => { (document.fonts as any).add(l); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);

  let scene: React.ReactNode;
  if (frame < 150) scene = <SceneRoof f={frame} />;
  else if (frame < 300) scene = <SceneGarage f={frame - 150} />;
  else if (frame < 450) scene = <SceneLaunch f={frame - 300} />;
  else if (frame < 630) scene = <SceneSpace f={frame - 450} />;
  else if (frame < 780) scene = <SceneLanding f={frame - 630} />;
  else scene = <SceneEarth f={frame - 780} />;

  // dip-to-black at scene cuts; hard cut inside scene 1 (shot change) stays clean
  const dip = Math.max(...CUTS.slice(1, -1).map((c) => 1 - Math.min(1, Math.abs(frame - c + 0.5) / 6)));
  const fadeIn = interpolate(frame, [0, 10], [1, 0], { extrapolateRight: 'clamp' });
  const fadeOut = interpolate(frame, [888, 899], [0, 1], { extrapolateLeft: 'clamp', easing: Easing.in(Easing.quad) });
  const black = Math.max(dip, fadeIn, fadeOut);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 50, position: [0, 2, 8] }}>
        {scene}
      </ThreeCanvas>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)' }} />
      {CAPTIONS.filter((c) => frame >= c.from && frame < c.to).map((c) => <Caption key={c.from} c={c} frame={frame} fps={fps} />)}
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: black }} />
      <Audio src={staticFile('music.wav')} />
    </AbsoluteFill>
  );
};
