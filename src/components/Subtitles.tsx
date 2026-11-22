import React from 'react';
import { C, FONT, SUB_Y } from '../lib/brand';
import { clamp } from '../lib/motion';
import { ALL_WORDS, Word } from '../lib/timeline';

type Chunk = { words: Word[]; t0: number; t1: number };

const MAX_WORDS = 6;
const MAX_CHARS = 36;

const endsSentence = (w: string) => /[.?!…]["»]?$/.test(w);
const endsClause = (w: string) => /([,:;]|—)["»]?$/.test(w);

/** Split narration into one-line chunks, breaking at punctuation and beat changes. */
export const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  let cur: (Word & { beat: string })[] = [];
  const flush = () => {
    if (!cur.length) return;
    out.push({ words: cur, t0: cur[0].t0, t1: cur[cur.length - 1].t1 });
    cur = [];
  };
  for (let i = 0; i < ALL_WORDS.length; i++) {
    const w = ALL_WORDS[i];
    if (cur.length && cur[0].beat !== w.beat) flush();
    const len = cur.reduce((a, x) => a + x.w.length + 1, 0) + w.w.length;
    if (cur.length && (cur.length >= MAX_WORDS || len > MAX_CHARS)) flush();
    cur.push(w);
    const next = ALL_WORDS[i + 1];
    if (endsSentence(w.w)) flush();
    else if (endsClause(w.w) && cur.length >= 3 && next && next.beat === w.beat) flush();
  }
  flush();
  // visibility windows: from first word to just before the next chunk (max 0.6 s tail)
  for (let i = 0; i < out.length; i++) {
    const next = out[i + 1];
    out[i].t0 = out[i].t0 - 0.06;
    out[i].t1 = next ? Math.min(out[i].t1 + 0.6, next.t0 - 0.08) : out[i].t1 + 0.6;
  }
  return out;
})();

export const Subtitles: React.FC<{ t: number }> = ({ t }) => {
  const chunk = CHUNKS.find((c) => t >= c.t0 && t < c.t1);
  if (!chunk) return null;
  // text spring damping 1.0: opacity only, no movement while read
  const op = clamp((t - chunk.t0) / 0.1) * clamp((chunk.t1 - t) / 0.08);
  let active = -1;
  chunk.words.forEach((w, i) => {
    if (t >= w.t0 - 0.02) active = i;
  });
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: SUB_Y,
        display: 'flex',
        justifyContent: 'center',
        transform: 'translateY(-50%)',
        opacity: op,
      }}
    >
      <div
        style={{
          background: 'rgba(26,20,16,0.92)',
          border: `3px solid ${C.accent}`,
          borderRadius: 14,
          padding: '12px 30px 14px',
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 46,
          lineHeight: 1.22,
          color: C.casing,
          whiteSpace: 'nowrap',
          maxWidth: 1680,
        }}
      >
        {chunk.words.map((w, i) => (
          <span key={i} style={{ color: i === active ? C.accent : C.casing }}>
            {w.w.replace(/ /g, ' ')}
            {i < chunk.words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    </div>
  );
};
