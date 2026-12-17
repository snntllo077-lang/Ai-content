// Sound events for the three Max & Leo episodes, from the same timing that drives the picture.
import fs from 'node:fs';
import path from 'node:path';
import { EPS } from '../src/maxleo/timing';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = EPS.map((ep) => ({
  id: ep.id,
  music: ep.music,
  total: ep.total,
  cuts: ep.shots.map((s) => s.start),
  voice: ep.shots.map((s) => ({ shot: s.id, t: +(s.start + (s.lead ?? 0.12)).toFixed(3) })),
  events: ep.shots.flatMap((s) => s.sfxAt.map((e) => ({ k: e.k, t: +(s.start + e.t).toFixed(3), vol: e.vol, until: +(s.start + s.dur).toFixed(3), shot: s.id }))),
}));
fs.mkdirSync(path.join(ROOT, 'out/ml'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'out/ml/events.json'), JSON.stringify(out, null, 1));
console.log(out.map((e) => `${e.id}: ${e.events.length} events, ${e.total.toFixed(2)} s`).join('\n'));
