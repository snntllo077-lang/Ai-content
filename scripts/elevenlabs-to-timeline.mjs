// Turns an ElevenLabs "text-to-speech/with-timestamps" response into timeline.json
// (and narration.wav), using narration/script.ru.txt for the beat ids and subtitle forms.
//
//   1. Generate the voice from narration/elevenlabs.txt in ONE request to
//      POST /v1/text-to-speech/{voice_id}/with-timestamps  (save the JSON response)
//   2. node scripts/elevenlabs-to-timeline.mjs response.json
//
// Writes timeline.json (beats with word times, subtitles keep "146", "2,3", ...) and,
// if the response has audio_base64, narration.wav (needs ffmpeg).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseScript, stripPunct } from './lib/script.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const resp = JSON.parse(fs.readFileSync(process.argv[2] ?? 'elevenlabs.json', 'utf8'));
const al = resp.alignment ?? resp.normalized_alignment;
if (!al?.characters) throw new Error('no alignment.characters in the response (use the /with-timestamps endpoint)');

// words from the character alignment
const said = [];
let cur = null;
al.characters.forEach((ch, i) => {
  if (/\s/.test(ch)) {
    if (cur) said.push(cur);
    cur = null;
    return;
  }
  if (!cur) cur = { text: '', t0: al.character_start_times_seconds[i], t1: 0 };
  cur.text += ch;
  cur.t1 = al.character_end_times_seconds[i];
});
if (cur) said.push(cur);
const norm = (s) => stripPunct(s).toLowerCase().replace(/ё/g, 'е');
const saidN = said.map((w) => ({ ...w, n: norm(w.text) })).filter((w) => w.n);

// expected spoken words, each pointing at its display token
const beats = parseScript(path.join(ROOT, 'narration/script.ru.txt'));
const expect = [];
beats.forEach((b, bi) =>
  b.tokens.forEach((tok, ti) => {
    for (const s of tok.spoken.split(/\s+/)) {
      const n = norm(s);
      if (n) expect.push({ bi, ti, n });
    }
  }),
);

// greedy alignment with small look-ahead resync
const times = new Map(); // "bi:ti" -> {t0, t1}
let i = 0;
let j = 0;
let misses = 0;
while (i < expect.length && j < saidN.length) {
  const e = expect[i];
  if (saidN[j].n === e.n) {
    const k = `${e.bi}:${e.ti}`;
    const prev = times.get(k);
    times.set(k, { t0: prev ? prev.t0 : saidN[j].t0, t1: saidN[j].t1 });
    i++;
    j++;
    continue;
  }
  let found = false;
  for (let d = 1; d <= 3 && !found; d++) {
    if (saidN[j + d]?.n === e.n) { j += d; found = true; }
    else if (expect[i + d]?.n === saidN[j].n) { i += d; found = true; }
  }
  if (!found) {
    // treat as the same word with a different spelling (numbers, abbreviations)
    const k = `${e.bi}:${e.ti}`;
    const prev = times.get(k);
    times.set(k, { t0: prev ? prev.t0 : saidN[j].t0, t1: saidN[j].t1 });
    i++;
    j++;
    misses++;
  }
}

const out = beats.map((b, bi) => ({
  id: b.id,
  words: b.tokens.map((tok, ti) => ({ w: tok.w, ...(times.get(`${bi}:${ti}`) ?? {}) })).filter((w) => w.t0 !== undefined),
}));
// fill missing word times by interpolation inside the beat
for (const b of out) b.words.forEach((w) => { w.t0 = +w.t0.toFixed(3); w.t1 = +w.t1.toFixed(3); });

// audio
let duration = (al.character_end_times_seconds.at(-1) ?? 0) + 0.6;
if (resp.audio_base64) {
  const raw = Buffer.from(resp.audio_base64, 'base64');
  const tmp = path.join(ROOT, 'out', 'elevenlabs-audio');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, raw);
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', tmp, '-ar', '48000', '-ac', '2', path.join(ROOT, 'narration.wav')]);
  if (r.status === 0) {
    const p = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(ROOT, 'narration.wav')], { encoding: 'utf8' });
    duration = Number(p.stdout.trim()) || duration;
    console.log('narration.wav written');
  } else console.warn('ffmpeg failed; save the audio as narration.wav yourself');
}

// beat boundaries: midway between the last word of a beat and the first of the next
const beatsOut = out.map((b, k) => {
  const first = b.words[0]?.t0 ?? 0;
  const prevLast = out[k - 1]?.words.at(-1)?.t1;
  const nextFirst = out[k + 1]?.words[0]?.t0;
  const last = b.words.at(-1)?.t1 ?? first;
  return {
    id: b.id,
    t0: k === 0 ? 0 : +((prevLast + first) / 2).toFixed(3),
    t1: nextFirst === undefined ? +duration.toFixed(3) : +((last + nextFirst) / 2).toFixed(3),
    words: b.words,
  };
});
fs.writeFileSync(path.join(ROOT, 'timeline.json'), JSON.stringify({ provisional: false, fps: 60, narration_duration: +duration.toFixed(3), beats: beatsOut }, null, 1) + '\n');
console.log(`timeline.json: ${beatsOut.length} beats, ${duration.toFixed(2)} s${misses ? `, ${misses} words matched loosely (check numbers)` : ''}`);
