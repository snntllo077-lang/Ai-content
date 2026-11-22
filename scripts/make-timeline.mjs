// Builds a PROVISIONAL timeline.json from narration/script.ru.txt by estimating
// word durations from syllable counts. Replace it with the real timeline that
// matches narration.wav (or run scripts/elevenlabs-to-timeline.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { parseScript, syllables } from './lib/script.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const beats = parseScript(path.join(ROOT, 'narration/script.ru.txt'));

const SYL = 0.148; // s per syllable (calm documentary read)
const WORD = 0.05; // s per word onset
const PAUSE = { ',': 0.18, '—': 0.24, ':': 0.26, ';': 0.26, '.': 0.42, '!': 0.42, '?': 0.5, '…': 0.5, '»': 0.0 };
const BEAT_GAP = 0.55;
const START = 0.35;

let t = START;
const out = [];
for (const [i, b] of beats.entries()) {
  const t0 = i === 0 ? 0 : out[i - 1].t1;
  if (i > 0) t = t0 + BEAT_GAP / 2;
  const words = [];
  for (const tok of b.tokens) {
    const spokenWords = tok.spoken.split(/\s+/).filter((x) => x && x !== '—');
    const dur = spokenWords.reduce((a, s) => a + WORD + SYL * syllables(s), 0);
    const w0 = t;
    const w1 = t + dur;
    words.push({ w: tok.w, t0: +w0.toFixed(3), t1: +w1.toFixed(3) });
    t = w1;
    const last = tok.w.replace(/[»"]+$/, '').slice(-1);
    const lastTwo = tok.w.slice(-1);
    t += PAUSE[lastTwo] ?? PAUSE[last] ?? 0.035;
  }
  const t1 = +(t + BEAT_GAP / 2).toFixed(3);
  out.push({ id: b.id, t0: +t0.toFixed(3), t1, text: b.text.replace(/\{([^|}]+)\|[^}]+\}/g, '$1'), words });
}

const narration = out[out.length - 1].t1;
const timeline = {
  provisional: true,
  note: 'Estimated word times (no narration.wav yet). Replace with the real timeline of narration.wav.',
  fps: 60,
  narration_duration: +narration.toFixed(3),
  beats: out,
};
fs.writeFileSync(path.join(ROOT, 'timeline.json'), JSON.stringify(timeline, null, 1) + '\n');

// ElevenLabs-ready text (spoken forms), one paragraph per beat.
const el = beats
  .map((b) => b.tokens.map((x) => x.spoken).join(' ').replace(/ /g, ' '))
  .join('\n\n');
fs.writeFileSync(path.join(ROOT, 'narration/elevenlabs.txt'), el + '\n');

for (const b of out) console.log(b.id.padEnd(8), b.t0.toFixed(2).padStart(7), b.t1.toFixed(2).padStart(7), (b.t1 - b.t0).toFixed(2).padStart(6));
console.log('narration', narration.toFixed(2), 's  total', (narration + 15).toFixed(2), 's');
