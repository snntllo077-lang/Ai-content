// Typed access to src/generated/project.json (written by scripts/prepare.mjs).
import gen from '../generated/project.json';
import { FPS, Format } from './brand';

export type Move = 'pushIn' | 'pullOut' | 'panLeft' | 'panRight' | 'rise' | 'fall' | 'static';
export type Grade = 'nightGold' | 'mono' | 'natural';

/** Where the picture comes from. 'ai' requires label ILLUSTRATION / AI RECONSTRUCTION (QC enforces it). */
export type Origin = 'archival' | 'ai' | 'own' | 'stock';

export type Visual =
  | { type: 'image'; src: string; origin?: Origin; move?: Move; focus?: [number, number]; grade?: Grade; fit?: 'cover' | 'contain' }
  | { type: 'video'; src: string; origin?: Origin; grade?: Grade; startFrom?: number; muted?: boolean }
  | { type: 'split'; src: string; origin?: Origin; focus?: [number, number] } // one image, left half gold / right half silver: the mirror
  | { type: 'type'; bg?: string } // typographic scene on the dark plate (optional darkened image behind)
  | { type: 'logo' };

export type TextLayer =
  | { kind: 'title'; value: string; sub?: string }
  | { kind: 'kicker'; value: string }
  | { kind: 'number'; value: string; sub?: string }
  | { kind: 'quote'; value: string; sub?: string };

export type Scene = {
  id: string;
  narration?: string;
  spoken?: string;
  pauseAfter?: number;
  duration?: number;
  visual: Visual;
  text?: TextLayer;
  source?: string;        // shown as SOURCE chip
  label?: 'ILLUSTRATION' | 'AI RECONSTRUCTION' | 'ARCHIVAL' | string;
  keywords?: string[];    // caption words to set in gold
  transition?: 'cut' | 'fade' | 'mirror' | 'sweep';
  sfx?: ('hit' | 'whoosh' | 'shimmer' | 'riser')[];
  shot?: { angle?: string; movement?: string; lighting?: string; aiPrompt?: string; notes?: string };
};

export type Word = { w: string; t0: number; t1: number };
export type TimedScene = Scene & { t0: number; t1: number; words: Word[] };

type Gen = {
  slug: string | null;
  format: Format;
  storyboard: { slug: string; title?: string; format: Format; endCard?: boolean; captions?: boolean; scenes: Scene[] } | null;
  timeline: { duration: number; scenes: { id: string; t0: number; t1: number; words: Word[] }[] } | null;
  music: string | null;
  narration?: string | null;
  sfx?: string | null;
  stingAudio?: boolean;
};

export const PROJECT = gen as unknown as Gen;

/** End card length: Shorts = the sting; Long = room for YouTube end-screen elements (5–20 s allowed). */
export const endCardSeconds = (format: Format) => (format === 'short' ? 4.5 : 12);

/** Scenes with absolute times. Without a timeline, each scene uses its `duration` (default 3 s). */
export const timedScenes = (): TimedScene[] => {
  const sb = PROJECT.storyboard;
  if (!sb) return [];
  const tl = PROJECT.timeline;
  let t = 0;
  return sb.scenes.map((s) => {
    const m = tl?.scenes.find((x) => x.id === s.id);
    const t0 = m ? m.t0 : t;
    const t1 = m ? m.t1 : t + (s.duration ?? 3);
    t = t1;
    return { ...s, t0, t1, words: m?.words ?? [] };
  });
};

export const projectDurationFrames = () => {
  const sc = timedScenes();
  const end = sc.length ? sc[sc.length - 1].t1 : 1;
  const card = PROJECT.storyboard?.endCard === false ? 0 : endCardSeconds(PROJECT.format);
  return Math.ceil((end + card) * FPS);
};
