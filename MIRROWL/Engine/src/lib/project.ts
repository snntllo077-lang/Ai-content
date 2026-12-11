// Typed access to src/generated/project.json (written by scripts/prepare.mjs).
import gen from '../generated/project.json';
import { FPS, Format } from './brand';

export type Move = 'pushIn' | 'pullOut' | 'panLeft' | 'panRight' | 'rise' | 'fall' | 'static';
export type Grade = 'nightGold' | 'mono' | 'natural' | 'film';
export type ParallaxMove = 'dolly' | 'pull' | 'truckLeft' | 'truckRight' | 'rise' | 'fall' | 'orbit';

/** Where the picture comes from. 'ai' requires label ILLUSTRATION / AI RECONSTRUCTION (QC enforces it). */
export type Origin = 'archival' | 'ai' | 'own' | 'stock';

/** Rack focus: the shot starts out of focus and snaps sharp on a narrated word (or `at` s into the scene). */
export type Pull = { word?: string; at?: number; blur?: number };

export type Visual =
  | {
      type: 'image';
      src: string;
      origin?: Origin;
      move?: Move;
      focus?: [number, number];
      grade?: Grade;
      fit?: 'cover' | 'contain';
      pull?: Pull;
      zoom?: number; // extra magnification on top of the camera move (e.g. a tiny raw frame)
      pixelated?: boolean; // enlarge pixels as blocks, never smooth them: honest for a tiny original
      /** 2.5D: the still with a depth-separated camera move, pre-rendered by scripts/parallax.py to
       *  assets/px/<scene id>.mp4 (played instead of the still; grade, spotlight and pull still apply). */
      parallax?: { move?: ParallaxMove; amount?: number };
    }
  | {
      type: 'video';
      src: string;
      origin?: Origin;
      grade?: Grade;
      startFrom?: number; // seconds into the clip
      muted?: boolean;
      rate?: number; // playback rate, e.g. 0.8 for a slower, heavier move
      fit?: 'cover' | 'contain'; // contain: whole frame over a blurred fill of itself (for 4:3 / SD archive)
      zoom?: number; // contain only: >1 enlarges the frame (crops its sides), 1 = full width
      move?: Move;
      focus?: [number, number];
    }
  /** Before/after: `before` fills the frame, then the mirror seam enters from the right and reveals `after`.
   *  It holds at the centre (before | after side by side), then completes. Both images get the same grade. */
  | {
      type: 'compare';
      before: string;
      after: string;
      origin?: Origin;
      grade?: Grade;
      focus?: [number, number];
      word?: string; // start the seam on this narrated word (default: `at`)
      at?: number; // seconds into the scene (default 0.5)
      hold?: number; // seconds at the centre (default 1.2)
      labels?: [string, string]; // default ['BEFORE', 'AFTER']
    }
  | { type: 'split'; src: string; origin?: Origin; focus?: [number, number] } // one image, left half gold / right half silver: the mirror
  /** A page or figure from a document, shown as paper on the dark plate, with gold marker highlights.
   *  `focus` is the point of the image (0..1) brought to the frame's centre of interest; `zoom` is the
   *  image width as a multiple of the frame width. Each mark's boxes (0..1 of the image) are swept in
   *  order, starting on `word` (or `at` s into the scene; a negative `at` means already marked). */
  | {
      type: 'document';
      src: string;
      origin?: Origin;
      focus?: [number, number];
      zoom?: number;
      focusTo?: [number, number]; // camera travels focus -> focusTo over the scene
      zoomTo?: number; // and zoom -> zoomTo (default: a 7% push)
      tone?: 'paper' | 'photo';
      marks?: { boxes: [number, number, number, number][]; word?: string; at?: number }[];
    }
  | { type: 'type'; bg?: string } // typographic scene on the dark plate (optional darkened image behind)
  | { type: 'logo' };

export type TextLayer =
  | { kind: 'title'; value: string; sub?: string }
  | { kind: 'kicker'; value: string }
  | { kind: 'number'; value: string; sub?: string; count?: boolean; focusIn?: boolean } // count: digits run up from 0; focusIn: arrives out of focus
  /** Kinetic scale: a wide band (`big`, e.g. a human hair) beside a line `ratio` times its width (`small`, the error). */
  | { kind: 'scale'; value: string; sub?: string; ratio: number; big: string; small: string; word?: string }
  | { kind: 'quote'; value: string; sub?: string }
  /** Ratio bars: the first bar is the reference; on `word` the last one stretches to its value while
   *  `value` (e.g. "×4.45") counts up from ×1. */
  | { kind: 'bars'; value: string; sub?: string; bars: { label: string; value: number }[]; word?: string }
  /** Altitudes over the rendered limb (scripts/planet.py): each line is drawn `km` above the surface at
   *  true scale, left to right, on its narrated `word`. kmPx / limbY / radiusKm must match the render. */
  | {
      kind: 'pass';
      lines: { km: number; label: string; word?: string; at?: number; tone?: 'gold' | 'silver' | 'ivory' | 'cool' | 'hot' }[];
      kmPx?: number;
      limbY?: number;
      radiusKm?: number;
    }
  /** Telemetry trace that flatlines on `word`; `note` appears after the loss. `clock` counts to the
   *  documented time of loss (UTC) at the cue. */
  | { kind: 'signal'; word?: string; at?: number; note?: string; clock?: string; label?: string };

export type Scene = {
  id: string;
  narration?: string;
  spoken?: string;
  pauseAfter?: number;
  /** false: no captions during this scene (e.g. a closing title that already shows the spoken words). */
  captions?: boolean;
  duration?: number;
  visual: Visual;
  text?: TextLayer;
  source?: string;        // shown as SOURCE chip
  label?: 'ILLUSTRATION' | 'AI RECONSTRUCTION' | 'ARCHIVAL' | string;
  keywords?: string[];    // caption words to set in gold
  transition?: 'cut' | 'fade' | 'mirror' | 'sweep';
  sfx?: (Sfx | `${Sfx}@${string}`)[]; // "shimmer@glasses": on that narrated word, not at the scene start
  shot?: { angle?: string; movement?: string; lighting?: string; aiPrompt?: string; notes?: string };
  /** Cuts inside the scene: the picture changes on each shot's narrated `word` (or `at` s into the scene). */
  shots?: Shot[];
};

/** One cut inside a scene. `visual` is merged onto the scene's visual when the type is the same (a tighter framing
 *  of the same page or photo) and replaces it otherwise. Text, captions and the source chip carry on across the cut;
 *  `label` replaces the provenance chip's text from the cut on. A shot never re-uses the scene's parallax clip. */
export type Shot = {
  word?: string;
  at?: number;
  visual: Partial<Visual> & { type?: Visual['type'] };
  label?: string;
  source?: string;
  punch?: boolean; // default true: the shot lands 5 % tight and settles in 0.3 s
};

type Sfx = 'hit' | 'whoosh' | 'shimmer' | 'riser' | 'drop'; // drop: a carrier tone cut dead on its @word
export type Word = { w: string; t0: number; t1: number };
export type TimedScene = Scene & { t0: number; t1: number; words: Word[] };

/** Absolute time of the first narrated word starting with `word` (case and punctuation ignored); else t0 + at. */
export const wordTime = (scene: TimedScene, word?: string, at = 0) => {
  const k = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (word) {
    const w = scene.words.find((x) => k(x.w).startsWith(k(word)));
    if (w) return w.t0;
  }
  return scene.t0 + at;
};

/** Cuts land this much before the cue word starts: the eye arrives with the word. */
export const CUT_LEAD = 0.06;

/** Start time of every shot of a scene (the scene's own visual is shot 0). */
export const shotStarts = (scene: TimedScene): number[] => {
  const s = [scene.t0];
  for (const sh of scene.shots ?? []) s.push(Math.max(s[s.length - 1], wordTime(scene, sh.word, sh.at ?? 0) - CUT_LEAD));
  return s;
};

export type ShotState = { scene: TimedScene; k: number; t0: number; label?: string; source?: string; punch: boolean };

/** The shot on screen at time t: a TimedScene whose visual and t0/t1 are the shot's (Plate renders it unchanged). */
export const shotAt = (scene: TimedScene, t: number): ShotState => {
  const shots = scene.shots ?? [];
  if (!shots.length) return { scene, k: 0, t0: scene.t0, label: scene.label, source: scene.source, punch: false };
  const starts = shotStarts(scene);
  let k = 0;
  for (let i = 1; i < starts.length; i++) if (t >= starts[i]) k = i;
  const t0 = starts[k];
  const t1 = k + 1 < starts.length ? starts[k + 1] : scene.t1;
  if (k === 0) return { scene: { ...scene, t1 }, k, t0, label: scene.label, source: scene.source, punch: false };
  const sh = shots[k - 1];
  const base = scene.visual as Record<string, unknown>;
  const same = !sh.visual.type || sh.visual.type === scene.visual.type;
  const merged = (same ? { ...base, ...sh.visual } : { ...sh.visual }) as Record<string, unknown>;
  if (same && merged.parallax && !('parallax' in sh.visual)) {
    delete merged.parallax; // the 2.5D clip belongs to shot 0: later shots are the still with a 2D move
    merged.move = merged.move ?? 'pushIn';
  }
  if (same && !('pull' in sh.visual)) delete merged.pull; // so does a rack focus
  const label = sh.label ?? (k > 1 ? shots.slice(0, k - 1).reverse().find((x) => x.label)?.label : undefined) ?? scene.label;
  return {
    scene: { ...scene, visual: merged as unknown as Visual, t0, t1 },
    k,
    t0,
    label,
    source: sh.source ?? scene.source,
    punch: sh.punch !== false,
  };
};

type Gen = {
  slug: string | null;
  format: Format;
  storyboard: { slug: string; title?: string; format: Format; endCard?: boolean; look?: 'brand' | 'film'; captions?: boolean; scenes: Scene[] } | null;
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
