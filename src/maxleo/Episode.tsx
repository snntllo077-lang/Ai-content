import React from 'react';
import { AbsoluteFill, Audio, getStaticFiles, staticFile, useCurrentFrame } from 'remotion';
import { Defs } from './chars';
import { EP1 } from './ep1';
import { EP2 } from './ep2';
import { EP3 } from './ep3';
import { makeCtx } from './kit';
import { Banner, Captions, Tag } from './Overlay';
import { epById, FPS } from './timing';

const SCENES: Record<string, (c: ReturnType<typeof makeCtx>) => React.ReactNode> = { ...EP1, ...EP2, ...EP3 };
export const TAGS: Record<string, { text: string; color?: string }> = {
  e2s3: { text: 'YEAR 1' },
  e2s4: { text: 'YEAR 2' },
  e2s5: { text: 'YEAR 5' },
  e3s2: { text: 'FLASHBACK', color: '#F3D9AE' },
  e3s3: { text: 'FLASHBACK', color: '#F3D9AE' },
};
const SEPIA = new Set(['e3s2', 'e3s3']);

export const Episode: React.FC<{ id: string }> = ({ id }) => {
  const ep = epById(id);
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const shot = ep.shots.find((s) => t >= s.start && t < s.start + s.dur) ?? ep.shots[ep.shots.length - 1];
  const lt = t - shot.start;
  const ctx = makeCtx(shot, lt);
  // every cut lands with a tiny push-in so the hard cuts feel punchy
  const punch = 1 + 0.035 * Math.max(0, 1 - lt / 0.22);
  const tag = TAGS[shot.id];
  // audio is optional: whatever `npm run maxleo:sound` / `maxleo:voice` put in public/maxleo is played
  const files = new Set(getStaticFiles().map((f) => f.name));
  const has = (n: string) => (files.has(n) ? n : undefined);
  const a = { music: has(`maxleo/${id}-music.wav`), sfx: has(`maxleo/${id}-sfx.wav`), voice: has(`maxleo/voice/${id}.wav`) };
  return (
    <AbsoluteFill style={{ background: '#1C1A2E' }}>
      <AbsoluteFill style={{ transform: `scale(${punch})`, filter: SEPIA.has(shot.id) ? 'sepia(0.75) saturate(1.1)' : undefined }}>
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ overflow: 'hidden' }}>
          <Defs />
          {SCENES[shot.id]?.(ctx)}
        </svg>
      </AbsoluteFill>
      {tag && <Tag text={tag.text} t={lt} color={tag.color} />}
      <Banner shot={shot} t={lt} isLast={shot.index === ep.shots.length - 1} />
      <Captions shot={shot} t={lt} />
      {a.music && <Audio src={staticFile(a.music)} />}
      {a.sfx && <Audio src={staticFile(a.sfx)} />}
      {a.voice && <Audio src={staticFile(a.voice)} />}
    </AbsoluteFill>
  );
};
