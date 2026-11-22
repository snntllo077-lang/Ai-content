// Single source of truth for every on-screen label (besides subtitles).
// Scenes render from here; scripts/check.ts measures these boxes for overlaps,
// the reserved subtitle band and the TEXT whitelist.
import { TEXT } from './brand';
import { beat, cue, hasBeat } from './timeline';

export type HudItem = {
  id: string;
  kind: 'counter' | 'label' | 'chapter' | 'tag' | 'stamp' | 'paper';
  text: string; // final text (for counters: the value they land on)
  x: number;
  y: number; // top of the plate
  anchor: 'left' | 'center' | 'right';
  size: number; // font px (main line)
  tIn: number;
  tOut: number;
  tickFrom?: number;
  tickDur?: number;
  pad?: [number, number];
};

const items: HudItem[] = [];
const add = (it: HudItem) => {
  items.push(it);
  return it;
};

// ---- chapter cards (two lines) ----
for (const [id, lines] of Object.entries(TEXT.chapters)) {
  if (!hasBeat(id)) continue;
  const b = beat(id);
  add({ id: `chapter-${id}`, kind: 'chapter', text: `${lines[0]}\n${lines[1]}`, x: 96, y: 78, anchor: 'left', size: 56, tIn: b.t0 + 0.25, tOut: b.t0 + 3.0, pad: [18, 34] });
}

// ---- height ----
{
  const b = beat('height');
  add({ id: 'height', kind: 'counter', text: '146 М', x: 1180, y: 132, anchor: 'center', size: 84, tIn: b.t0 + 0.3, tOut: b.t1 - 0.3, tickFrom: b.t0 + 0.45, tickDur: 2.2 });
}
// ---- blocks ----
{
  const b = beat('blocks');
  add({ id: 'blocks', kind: 'counter', text: '2,3 МЛН БЛОКОВ', x: 700, y: 96, anchor: 'center', size: 72, tIn: b.t0 + 0.3, tOut: b.t0 + Math.min(3.9, (b.t1 - b.t0) * 0.5), tickFrom: b.t0 + 0.4, tickDur: Math.min(3.0, (b.t1 - b.t0) * 0.4) });
}
// ---- twenty ----
export const twentyCycles = () => {
  const b = beat('twenty');
  const dur = b.t1 - b.t0;
  const start = b.t0 + 0.5;
  const period = Math.max(1 / 2.5, (dur - 2.2) / 20); // never faster than 2.5 cycles/s (< 3 flashes/s)
  const n = Math.min(20, Math.floor((dur - 0.9) / period));
  return { start, period, n, end: start + n * period };
};
{
  const b = beat('twenty');
  const c = twentyCycles();
  add({ id: 'twenty-notches', kind: 'paper', text: '', x: 960, y: 60, anchor: 'center', size: 22, tIn: b.t0 + 0.3, tOut: b.t1 - 0.3, pad: [14, 22] });
  add({ id: 'twenty', kind: 'label', text: '≈ 20 ЛЕТ', x: 960, y: 136, anchor: 'center', size: 72, tIn: c.end - 0.1, tOut: b.t1 - 0.3 });
}
// ---- myth ----
export const mythStampTime = () => cue('myth', 'миф', 0.85);
add({ id: 'myth', kind: 'stamp', text: 'МИФ', x: 960, y: 330, anchor: 'center', size: 170, tIn: mythStampTime() - 0.1, tOut: beat('myth').t1 + 0.25 });

// ---- log rows ----
export const LOG_DAYS = [24, 25, 26, 27, 28, 29];
export const logRowY = (i: number) => 238 + i * 82;
export const logFlipTime = (i: number) => beat('log').t0 + 0.35 + i * 0.14;
LOG_DAYS.forEach((d, i) => {
  add({ id: `log-${d}`, kind: 'paper', text: `ДЕНЬ ${d}`, x: 500, y: logRowY(i) + 20, anchor: 'left', size: 42, tIn: logFlipTime(i) + 0.08, tOut: beat('log').t1 + 0.2, pad: [0, 0] });
});

// ---- nile / granite ----
export const nileBoat = () => {
  const from = cue('nile', ['гранит'], 0.62);
  const to = Math.max(from + 1.6, cue('nile', ['800', 'восемьсот'], 0.92, 'end'));
  return { from, to };
};
{
  const b = beat('nile');
  const nb = nileBoat();
  add({ id: 'nile', kind: 'counter', text: '800+ КМ', x: 260, y: 420, anchor: 'left', size: 80, tIn: nb.from - 0.2, tOut: b.t1 - 0.3, tickFrom: nb.from, tickDur: nb.to - nb.from });
  const g = beat('granite');
  const land = g.t0 + 1.25;
  add({ id: 'granite', kind: 'counter', text: 'ДО 80 ТОНН', x: 960, y: 96, anchor: 'center', size: 80, tIn: land - 0.1, tOut: g.t1 - 0.3, tickFrom: land, tickDur: Math.max(0.6, Math.min(1.6, cue('granite', ['80', 'восьмидесяти'], 0.8, 'end') - land)) });
}
// ---- physics ----
export const halfTime = () => cue('physics', 'вдвое', 0.3);
add({ id: 'physics', kind: 'label', text: '×½', x: 1640, y: 300, anchor: 'center', size: 110, tIn: halfTime() + 0.25, tOut: beat('physics').t1 - 0.3 });

// ---- record ----
{
  const b = beat('record');
  add({ id: 'record', kind: 'counter', text: '3 800+ ЛЕТ', x: 960, y: 96, anchor: 'center', size: 84, tIn: b.t0 + 0.3, tOut: b.t1 - 0.3, tickFrom: b.t0 + 0.45, tickDur: Math.max(1.5, b.t1 - b.t0 - 1.6) });
}

// ---- finale name tags ----
export const FINALE_X = [280, 600, 935, 1275, 1640];
const TAG_STEMS = [['мерер'], ['пекар'], ['лодочн'], ['каменщ'], ['друзья']];
/** Walk-in: worker i starts at t0 + 0.2 + 0.12 i and arrives WALK_DUR later. */
export const WALK_DUR = 2.7;
export const finaleArrival = (i: number) => beat('finale').t0 + 0.2 + i * 0.12 + WALK_DUR;
export const tagTime = (i: number) => Math.max(finaleArrival(i) + 0.1, cue('finale', TAG_STEMS[i], 0.3 + i * 0.13));
TEXT.nameTags.forEach((txt, i) => {
  add({ id: `tag-${i}`, kind: 'tag', text: txt, x: FINALE_X[i], y: 410, anchor: 'center', size: 34, tIn: tagTime(i) - 0.05, tOut: beat('finale').t1 - 0.3, pad: [10, 20] });
});

export const HUD = items;
export const hud = (id: string) => {
  const it = items.find((i) => i.id === id);
  if (!it) throw new Error(`hud item ${id} not found`);
  return it;
};
