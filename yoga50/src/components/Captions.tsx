import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FPS, SCENES, Word } from '../lib/time';
import { prog, easeOut } from '../lib/motion';

const GLUE = new Set(['a', 'the', 'to', 'of', 'in', 'on', 'and', 'is', 'so', 'his', 'he', 'are', 'that', 'for', 'your', 'one', 'all', 'off', 'at']);
type Chunk = { text: string; t0: number; t1: number };

/** 1–2 words at a time, exactly like the reference: break at punctuation, glue short words to the next one. */
const chunks: Chunk[] = (() => {
  const words: Word[] = SCENES.flatMap((s) => s.words);
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => { if (cur.length) out.push({ text: cur.map((w) => w.w).join(' '), t0: cur[0].t0, t1: cur[cur.length - 1].t1 }); cur = []; };
  words.forEach((w, i) => {
    cur.push(w);
    const bare = w.w.toLowerCase().replace(/[^a-z']/g, '');
    const punct = /[.,?!…]$/.test(w.w) || w.w.endsWith('...');
    const glue = GLUE.has(bare);
    if (punct || cur.length >= 2 || (cur.length === 1 && !glue && bare.length >= 7)) flush();
  });
  flush();
  // each chunk stays until the next one starts (no gaps in speech flow, hidden in long pauses)
  return out.map((c, i) => ({ ...c, t1: out[i + 1] ? Math.min(out[i + 1].t0, c.t1 + 0.6) : c.t1 + 0.4 }));
})();

export const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const c = chunks.find((x) => t >= x.t0 - 0.02 && t < x.t1);
  if (!c) return null;
  const k = prog(t, c.t0 - 0.02, c.t0 + 0.1, easeOut);
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'center' }}>
      <div style={{
        position: 'absolute', top: 1268, width: 1000, textAlign: 'center', fontFamily: 'Montserrat', fontWeight: 800, fontSize: 74,
        color: '#fff', letterSpacing: -0.5, transform: `scale(${0.88 + 0.12 * k})`, opacity: 0.4 + 0.6 * k,
        textShadow: '0 4px 10px rgba(0,0,0,0.55), 0 0 3px rgba(0,0,0,0.6)', WebkitTextStroke: '1px rgba(0,0,0,0.15)',
      }}>{c.text}</div>
    </AbsoluteFill>
  );
};
export const CAPTION_CHUNKS = chunks;
