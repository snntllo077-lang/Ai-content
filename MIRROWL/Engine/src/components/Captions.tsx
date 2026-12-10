import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, FONT, Format, SAFE, TYPE } from '../lib/brand';
import { A } from '../lib/look';
import { clamp } from '../lib/motion';
import type { TimedScene, Word } from '../lib/project';

type Chunk = { words: (Word & { gold: boolean })[]; t0: number; t1: number };

const LIMIT: Record<Format, { words: number; chars: number }> = {
  short: { words: 4, chars: 18 },
  long: { words: 8, chars: 42 },
};

const clean = (w: string) => w.replace(/\[[A-Z]+\d+\]/g, '');
const key = (w: string) => w.toLowerCase().replace(/[^a-z0-9$%.,']/g, '').replace(/[.,]$/, '');

/** One-line caption chunks: break at sentence/clause ends, word and character limits, scene changes. */
export const buildChunks = (scenes: TimedScene[], format: Format): Chunk[] => {
  const out: Chunk[] = [];
  const { words: MW, chars: MC } = LIMIT[format];
  for (const sc of scenes) {
    const gold = new Set((sc.keywords ?? []).map(key));
    let cur: Chunk['words'] = [];
    const flush = () => {
      if (cur.length) out.push({ words: cur, t0: cur[0].t0, t1: cur[cur.length - 1].t1 });
      cur = [];
    };
    sc.words.forEach((w0) => {
      const w = { ...w0, w: clean(w0.w) };
      if (!w.w) return;
      const len = cur.reduce((a, x) => a + x.w.length + 1, 0) + w.w.length;
      if (cur.length && (cur.length >= MW || len > MC)) flush();
      cur.push({ ...w, gold: gold.has(key(w.w)) });
      if (/[.?!]["”]?$/.test(w.w)) flush();
      else if (/[,;:—]$/.test(w.w) && cur.length >= 2) flush();
    });
    flush();
  }
  // visibility: from 60 ms before the first word until just before the next chunk (≤ 0.5 s tail)
  out.forEach((c, i) => {
    const next = out[i + 1];
    c.t0 -= 0.06;
    c.t1 = next ? Math.min(c.t1 + 0.5, next.t0 - 0.1) : c.t1 + 0.5;
  });
  return out;
};

export const Captions: React.FC<{ chunks: Chunk[]; t: number; format: Format }> = ({ chunks, t, format }) => {
  const c = chunks.find((x) => t >= x.t0 && t < x.t1);
  if (!c) return null;
  const op = clamp((t - c.t0) / 0.08) * clamp((c.t1 - t) / 0.08);
  const safe = SAFE[format];
  const size = TYPE[format].caption;
  const y = TYPE[format].captionY;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* soft scrim so captions read on bright plates (marble, sky, paper) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: y - size * 2.6,
          height: size * 4.2,
          background: 'radial-gradient(ellipse 70% 50% at 50% 50%, rgba(5,5,5,0.62) 0%, rgba(5,5,5,0.3) 55%, transparent 100%)',
          opacity: op,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: safe.x0,
          width: safe.x1 - safe.x0,
          top: TYPE[format].captionY - size,
          textAlign: 'center',
          fontFamily: FONT.sans,
          fontWeight: 800,
          fontSize: size,
          lineHeight: 1.15,
          letterSpacing: '-0.01em',
          opacity: op,
          textShadow: '0 2px 18px rgba(0,0,0,0.85), 0 0 4px rgba(0,0,0,0.9)',
          whiteSpace: 'nowrap',
        }}
      >
        {c.words.map((w, i) => {
          const spoken = t >= w.t0 - 0.03;
          return (
            // upcoming words: translucent colour, not opacity, so the dark shadow stays at full strength
            // and they still read on bright plates
            <span key={i} style={{ color: spoken ? (w.gold ? A.hi : C.ivory) : w.gold ? A.hiDim : 'rgba(232,227,216,0.6)' }}>
              {w.w}
              {i < c.words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
