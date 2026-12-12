import timeline from '../timeline.json';

export const FPS = 60;
export const W = 1080;
export const H = 1920;
export type Word = { w: string; t0: number; t1: number };
export type Scene = { id: string; t0: number; t1: number; words: Word[] };
export const SCENES: Scene[] = timeline.scenes;
export const TOTAL_FRAMES = Math.ceil(timeline.duration * FPS);

export const scene = (id: string): Scene => {
  const s = SCENES.find((x) => x.id === id);
  if (!s) throw new Error(`no scene ${id}`);
  return s;
};
/** Scene start/end in frames. The last scene runs to the end of the video. */
export const sceneFrames = (id: string) => {
  const i = SCENES.findIndex((x) => x.id === id);
  const from = i === 0 ? 0 : Math.round(SCENES[i].t0 * FPS);
  const to = i === SCENES.length - 1 ? TOTAL_FRAMES : Math.round(SCENES[i + 1].t0 * FPS);
  return { from, dur: to - from };
};
const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9-']/g, '');
/** Local time (s, from scene start) of the n-th word matching `needle` in scene `id`. */
export const wordAt = (id: string, needle: string, n = 0, edge: 't0' | 't1' = 't0') => {
  const s = scene(id);
  const hits = s.words.filter((w) => clean(w.w).startsWith(needle.toLowerCase()));
  const hit = hits[Math.min(n, hits.length - 1)];
  if (!hit) throw new Error(`no word ${needle} in ${id}`);
  return hit[edge] - s.t0;
};
