import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import fontUrl from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2';
import { Defs } from './art';
import { EarthEnd, Garage, Landing, Launch, Roof, Space } from './scenes';
import { SCENES, VO } from './timeline';

export const TOTAL = SCENES.end;
const CUTS = [SCENES.garage, SCENES.launch, SCENES.space, SCENES.landing, SCENES.earth];
const TITLE_AT = SCENES.earth + 128;

const Caption: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const v = VO.find((x) => x.text && frame >= x.from && frame < x.from + Math.round((x.dur + 0.5) * fps));
  if (!v || !v.text) return null;
  const words = v.text.split(' ');
  const weights = words.map((w) => w.replace(/[^A-Za-z']/g, '').length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  const t = (frame - v.from) / fps;
  let acc = 0;
  const active = words.findIndex((_, i) => { acc += weights[i]; return t < (acc / total) * v.dur; });
  const pop = spring({ frame: frame - v.from, fps, config: { damping: 12, stiffness: 200 } });
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top: 1675, textAlign: 'center', transform: `scale(${0.7 + 0.3 * pop})` }}>
      {words.map((w, i) => {
        const on = i === active;
        return (
          <span key={i} style={{
            display: 'inline-block', margin: '0 13px', fontFamily: 'Baloo', fontWeight: 800, fontSize: 76, lineHeight: 1.1,
            color: on ? '#ffd34d' : '#ffffff', WebkitTextStroke: '14px #1b1233', paintOrder: 'stroke fill',
            transform: on ? 'scale(1.06) translateY(-3px)' : 'none', textShadow: '0 8px 0 rgba(0,0,0,0.3)',
          }}>{w}</span>
        );
      })}
    </div>
  );
};

const Title: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  if (frame < TITLE_AT) return null;
  const lines = ['HE FLEW', 'TO THE', 'MOON'];
  return (
    <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center' }}>
      {lines.map((l, i) => {
        const s = spring({ frame: frame - TITLE_AT - i * 6, fps, config: { damping: 9, stiffness: 160 } });
        return (
          <div key={l} style={{
            fontFamily: 'Baloo', fontWeight: 800, fontSize: i === 2 ? 230 : 150, lineHeight: 0.95, color: i === 2 ? '#ffd34d' : '#fff',
            WebkitTextStroke: '20px #1b1233', paintOrder: 'stroke fill', transform: `scale(${s}) rotate(${(i - 1) * -3}deg)`, textShadow: '0 12px 0 rgba(0,0,0,0.35)',
          }}>{l}</div>
        );
      })}
    </div>
  );
};

export const Moon2D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [h] = useState(() => delayRender('font'));
  useEffect(() => {
    const ff = new FontFace('Baloo', `url(${fontUrl})`, { weight: '800' });
    ff.load().then((l) => { (document.fonts as any).add(l); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);

  let scene: React.ReactNode;
  if (frame < SCENES.garage) scene = <Roof f={frame} />;
  else if (frame < SCENES.launch) scene = <Garage f={frame - SCENES.garage} />;
  else if (frame < SCENES.space) scene = <Launch f={frame - SCENES.launch} />;
  else if (frame < SCENES.landing) scene = <Space f={frame - SCENES.space} />;
  else if (frame < SCENES.earth) scene = <Landing f={frame - SCENES.landing} />;
  else scene = <EarthEnd f={frame - SCENES.earth} />;

  const dip = Math.max(0, ...CUTS.map((c) => 1 - Math.min(1, Math.abs(frame - c + 0.5) / 5)));
  const black = Math.max(dip, interpolate(frame, [0, 8], [1, 0], { extrapolateRight: 'clamp' }), interpolate(frame, [TOTAL - 12, TOTAL - 1], [0, 1], { extrapolateLeft: 'clamp', easing: Easing.in(Easing.quad) }));

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <Defs />
        {scene}
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,0.35) 100%)' }} />
      <Caption frame={frame} fps={fps} />
      <Title frame={frame} fps={fps} />
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: black }} />
      <Audio src={staticFile('music.wav')} volume={(f) => (VO.some((v) => f >= v.from - 4 && f < v.from + v.dur * fps + 4) ? 0.35 : 0.8)} />
      {VO.map((v) => (
        <Sequence key={v.id} from={v.from} durationInFrames={Math.ceil(v.dur * fps) + 10}>
          <Audio src={staticFile(`vo/${v.id}.wav`)} volume={1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
