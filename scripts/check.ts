// Layout + text checks, measured with the real Montserrat metrics.
//  1. every label is in TEXT (brand.ts); finale name tags are narration words
//  2. no label enters the subtitle band (y 900-1080) or leaves the frame
//  3. no two labels overlap while both are visible
//  4. every subtitle chunk fits on one line inside the frame
// Run: npm run check
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore no types
import opentype from 'opentype.js';
import { SUB_BAND, TEXT, W } from '../src/lib/brand';
import { HUD, HudItem } from '../src/lib/hud';
import { BEATS } from '../src/lib/timeline';

const ROOT = path.resolve(__dirname, '..');
const font = (w: number) => {
  const load = (subset: string) => opentype.parse(fs.readFileSync(path.join(ROOT, `node_modules/@fontsource/montserrat/files/montserrat-${subset}-${w}-normal.woff`)).buffer);
  return [load('cyrillic'), load('latin')];
};
const F900 = font(900);
const F800 = font(800);

const adv = (fonts: any[], ch: string, size: number) => {
  if (ch === '≈') return 0.62 * size;
  if (ch === ' ') return 0.69 * size;
  for (const f of fonts) {
    const g = f.charToGlyph(ch);
    if (g && g.index !== 0) return (g.advanceWidth / f.unitsPerEm) * size;
  }
  return 0.6 * size;
};
/** Width as the Tab component lays it out: digits in 0.69em cells, +0.02em tracking. */
const tabWidth = (s: string, size: number, tracking = 0.02) => [...s].reduce((a, ch) => a + (/[0-9 ]/.test(ch) ? 0.69 * size : adv(F900, ch, size)) + tracking * size, 0);
const plainWidth = (fonts: any[], s: string, size: number, tracking = 0) => [...s].reduce((a, ch) => a + adv(fonts, ch, size) + tracking * size, 0);

type Box = { id: string; x0: number; y0: number; x1: number; y1: number; tIn: number; tOut: number };
const boxOf = (it: HudItem): Box => {
  let w: number;
  let h: number;
  const [py, px] = it.pad ?? [14, 30];
  if (it.kind === 'chapter') {
    const [a, b] = it.text.split('\n');
    w = Math.max(plainWidth(F900, a, 28, 0.22), plainWidth(F900, b, 56)) + 2 * px;
    h = 28 * 1.1 + 6 + 56 * 1.15 + 2 * py;
  } else if (it.kind === 'stamp') {
    w = 500 * 1.04;
    h = 224 * 1.04 + 80; // rotated -8°
  } else if (it.id === 'twenty-notches') {
    w = 20 * 18 + 19 * 8 + 2 * px + 6;
    h = 30 + 2 * py;
  } else if (it.kind === 'paper') {
    w = plainWidth(F900, it.text, it.size);
    h = it.size * 1.2;
  } else if (it.kind === 'tag') {
    w = plainWidth(F900, it.text, it.size, 0.04) + 2 * px + 6;
    h = it.size * 1.25 + 2 * py + 6;
  } else {
    w = tabWidth(it.text, it.size) + 2 * px;
    h = it.size + 2 * py;
  }
  const x0 = it.anchor === 'left' ? it.x : it.anchor === 'center' ? it.x - w / 2 : it.x - w;
  const y0 = it.kind === 'stamp' ? 470 - h / 2 : it.y;
  return { id: it.id, x0, y0, x1: x0 + w, y1: y0 + h, tIn: it.tIn, tOut: it.tOut + 10 / 60 };
};

const errors: string[] = [];
const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[«»"“”„.,:;!?…()—–\s ]/g, '');

// 1. text whitelist
const allowed = new Set<string>([...TEXT.labels, ...TEXT.nameTags, ...Object.values(TEXT.chapters).map(([a, b]) => `${a}\n${b}`)]);
const finaleWords = (BEATS.find((b) => b.id === 'finale')?.words ?? []).map((w) => norm(w.w)).join(' ');
for (const it of HUD) {
  if (!it.text) continue;
  if (!allowed.has(it.text)) errors.push(`TEXT: "${it.text}" (${it.id}) is not in the TEXT block`);
}
for (const tag of TEXT.nameTags) {
  const parts = tag.split(' ').map(norm);
  if (!parts.every((p) => finaleWords.includes(p))) errors.push(`TEXT: name tag "${tag}" is not spoken in the finale narration`);
}

// 2. bounds + reserved band
const boxes = HUD.map(boxOf);
for (const b of boxes) {
  if (b.y1 > SUB_BAND.y0) errors.push(`BAND: ${b.id} bottom ${b.y1.toFixed(0)} px enters the subtitle band (${SUB_BAND.y0})`);
  if (b.x0 < 24 || b.x1 > W - 24 || b.y0 < 24) errors.push(`FRAME: ${b.id} [${b.x0.toFixed(0)}, ${b.y0.toFixed(0)}, ${b.x1.toFixed(0)}, ${b.y1.toFixed(0)}] leaves the safe frame`);
}

// 3. overlaps while both visible
const M = 8;
for (let i = 0; i < boxes.length; i++) {
  for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i];
    const b = boxes[j];
    const timeOverlap = a.tIn < b.tOut && b.tIn < a.tOut;
    const space = a.x0 < b.x1 + M && b.x0 < a.x1 + M && a.y0 < b.y1 + M && b.y0 < a.y1 + M;
    // log rows sit on one papyrus sheet by design (one per row) — still must not touch
    if (timeOverlap && space) errors.push(`OVERLAP: ${a.id} and ${b.id} (t ${Math.max(a.tIn, b.tIn).toFixed(2)}–${Math.min(a.tOut, b.tOut).toFixed(2)} s)`);
  }
}

// 4. subtitles fit on one line
const words = BEATS.flatMap((b) => b.words.map((w) => ({ ...w, beat: b.id })));
// replicate the chunker from Subtitles.tsx
const chunks: string[] = [];
{
  let cur: typeof words = [];
  const flush = () => {
    if (cur.length) chunks.push(cur.map((w) => w.w).join(' '));
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (cur.length && cur[0].beat !== w.beat) flush();
    const len = cur.reduce((a, x) => a + x.w.length + 1, 0) + w.w.length;
    if (cur.length && (cur.length >= 6 || len > 36)) flush();
    cur.push(w);
    const next = words[i + 1];
    if (/[.?!…]["»]?$/.test(w.w)) flush();
    else if (/([,:;]|—)["»]?$/.test(w.w) && cur.length >= 3 && next && next.beat === w.beat) flush();
  }
  flush();
}
let widest = 0;
for (const c of chunks) {
  const w = plainWidth(F800, c, 46) + 60 + 6;
  widest = Math.max(widest, w);
  if (w > 1680) errors.push(`SUBTITLE: "${c}" is ${w.toFixed(0)} px wide (max 1680)`);
}

console.log(`labels: ${HUD.length} · subtitle chunks: ${chunks.length} (widest ${widest.toFixed(0)} px) · reserved band y ${SUB_BAND.y0}-${SUB_BAND.y1}`);
if (errors.length) {
  console.log(`FAIL (${errors.length})`);
  for (const e of errors) console.log('  ' + e);
  process.exit(1);
}
console.log('PASS: TEXT whitelist, subtitle band clear, no label overlaps, subtitles fit');
