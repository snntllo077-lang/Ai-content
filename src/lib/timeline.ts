import tl from '../generated/timeline.json';
import meta from '../generated/meta.json';

export type Word = { w: string; t0: number; t1: number };
export type Beat = { id: string; t0: number; t1: number; words: Word[] };

export const META = meta as {
  provisional: boolean;
  hasAudio: boolean;
  hasScore?: boolean;
  narrationSeconds: number;
  endScreenSeconds: number;
  noxPoses: string[];
  noxManifest?: Record<string, { w: number; h: number; footX: number }>;
};

export const BEATS: Beat[] = (tl as { beats: Beat[] }).beats;
export const TOTAL_SECONDS = META.narrationSeconds + META.endScreenSeconds;

const byId = new Map(BEATS.map((b) => [b.id, b]));
export const hasBeat = (id: string) => byId.has(id);

/** Beat by id. Missing beats collapse to zero length at the previous beat end so scenes never crash. */
export const beat = (id: string): Beat => {
  const b = byId.get(id);
  if (b) return b;
  return { id, t0: TOTAL_SECONDS, t1: TOTAL_SECONDS, words: [] };
};

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[«»"“”„.,:;!?…()—–\s ]/g, '');

/**
 * Time a word is spoken inside a beat (first match of any candidate stem).
 * Falls back to a fraction of the beat so the cue still fires with a different script.
 */
export const cue = (id: string, stems: string | string[], fallbackFrac = 0.5, which: 'start' | 'end' = 'start'): number => {
  const b = beat(id);
  const list = (Array.isArray(stems) ? stems : [stems]).map(norm);
  for (const w of b.words) {
    const n = norm(w.w);
    if (list.some((s) => n.startsWith(s))) return which === 'start' ? w.t0 : w.t1;
  }
  return b.t0 + (b.t1 - b.t0) * fallbackFrac;
};

/** All words with global times, for subtitles. */
export const ALL_WORDS: (Word & { beat: string })[] = BEATS.flatMap((b) => b.words.map((w) => ({ ...w, beat: b.id })));

/** Narration end (last spoken word). */
export const NARRATION_END = META.narrationSeconds;
