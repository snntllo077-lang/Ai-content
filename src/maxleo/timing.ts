// Turns the shot list into frame-exact timing: words, shots, cues, subtitles.
// Without real narration the word times are estimated from syllables; when
// src/maxleo/generated/voice.json holds real per-shot word timings (from
// `npm run maxleo:voice`), those win and every cue follows the voice.
import { EPISODES, EpisodeDef, ShotDef } from './episodes';
import voice from './generated/voice.json';

export const FPS = 30;
export const W = 1080;
export const H = 1920;

export type Word = { w: string; t0: number; t1: number; quoted: boolean };
export type Shot = ShotDef & { index: number; start: number; dur: number; words: Word[]; cues: Record<string, number>; sfxAt: { k: string; t: number; vol: number; id?: string }[] };
export type Episode = Omit<EpisodeDef, 'shots'> & { shots: Shot[]; total: number; frames: number };

const SYL_PER_SEC = 4.8;

export const syllables = (raw: string) => {
  const w = raw.toLowerCase().replace(/[^a-z']/g, '');
  if (!w) return 1;
  if (w.length <= 3) return 1;
  let s = (w.replace(/e$/, '').match(/[aeiouy]+/g) || []).length;
  if (/le$/.test(w) && !/[aeiouy]le$/.test(w)) s += 1;
  return Math.max(1, s);
};

const pauseAfter = (w: string) => (/\.\.\.$/.test(w) ? 0.55 : /[.?!]"?$/.test(w) ? 0.28 : /[,:;]"?$/.test(w) ? 0.16 : 0);

type VoiceShot = { words: { w: string; t0: number; t1: number }[]; dur?: number };
const VOICE = voice as Record<string, VoiceShot>;

const estimateWords = (text: string, lead: number) => {
  const toks = text.split(/\s+/).filter(Boolean);
  let t = lead;
  let inQuote = false;
  const out: Word[] = [];
  for (const tok of toks) {
    const opens = tok.startsWith('"');
    if (opens) inQuote = true;
    const d = syllables(tok) / SYL_PER_SEC + 0.04;
    out.push({ w: tok, t0: t, t1: t + d, quoted: inQuote });
    if (/"[,.?!]?$/.test(tok) && !(opens && tok.length < 3)) inQuote = false;
    t += d + pauseAfter(tok);
  }
  return out;
};

const quoteFlags = (toks: string[]) => {
  let inQ = false;
  return toks.map((tok) => {
    if (tok.startsWith('"')) inQ = true;
    const q = inQ;
    if (/"[,.?!]?$/.test(tok)) inQ = false;
    return q;
  });
};

const build = (ep: EpisodeDef): Episode => {
  let start = 0;
  const shots: Shot[] = ep.shots.map((def, index) => {
    const lead = def.lead ?? 0.12;
    let words: Word[];
    const v = VOICE[def.id];
    if (v && v.words?.length) {
      const flags = quoteFlags(def.text.split(/\s+/).filter(Boolean));
      words = v.words.map((x, i) => ({ ...x, t0: x.t0 + lead, t1: x.t1 + lead, quoted: flags[i] ?? false }));
    } else words = estimateWords(def.text, lead);
    const last = words[words.length - 1];
    const rawDur = last.t1 + 0.32 + (def.hold ?? 0);
    const dur = Math.max(1.4, Math.round(rawDur * FPS) / FPS);
    const resolve = (at: number | string): number => {
      if (typeof at === 'number') return at;
      if (at.startsWith('w:')) {
        const key = at.slice(2);
        const hit = words.find((x) => x.w === key) ?? words.find((x) => x.w.replace(/[^\w']/g, '') === key.replace(/[^\w']/g, ''));
        if (!hit) throw new Error(`${def.id}: cue word "${key}" not in "${def.text}"`);
        return hit.t0;
      }
      if (at.startsWith('end')) return dur + parseFloat(at.slice(3));
      throw new Error(`bad cue ${at}`);
    };
    const sfxAt = (def.sfx ?? []).map((s) => ({ k: s.k, t: resolve(s.at), vol: s.vol ?? 1, id: s.id }));
    const cues: Record<string, number> = {};
    for (const s of sfxAt) if (s.id) cues[s.id] = s.t;
    const shot: Shot = { ...def, index, start, dur, words, cues, sfxAt };
    start += dur;
    return shot;
  });
  return { ...ep, shots, total: start, frames: Math.round(start * FPS) };
};

export const EPS: Episode[] = EPISODES.map(build);
export const epById = (id: string) => EPS.find((e) => e.id === id)!;

// ---- subtitles: 1–2 words per card, never across a sentence break ----
export type Chunk = { text: string; t0: number; t1: number; quoted: boolean };
export const chunksFor = (shot: Shot): Chunk[] => {
  const out: Chunk[] = [];
  const ws = shot.words;
  let i = 0;
  while (i < ws.length) {
    const a = ws[i];
    const b = ws[i + 1];
    const clean = (x: string) => x.replace(/"/g, '');
    const short = (x: string) => clean(x).replace(/[^\w']/g, '').length <= 4;
    const canPair = b && !pauseAfter(a.w) && (short(a.w) || short(b.w)) && clean(a.w).length + clean(b.w).length <= 13;
    const group = canPair ? [a, b] : [a];
    out.push({ text: group.map((g) => clean(g.w)).join(' '), t0: group[0].t0 - 0.03, t1: group[group.length - 1].t1, quoted: group[0].quoted });
    i += group.length;
  }
  for (let k = 0; k < out.length; k++) {
    const next = out[k + 1];
    out[k].t1 = next ? next.t0 : Math.min(shot.dur - 0.05, out[k].t1 + 0.35);
  }
  return out;
};
