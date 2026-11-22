// Syncs the user-facing inputs into the Remotion project before every render:
//   timeline.json        -> src/generated/timeline.json (normalised)
//   narration.wav        -> public/narration.wav (+ exact duration)
//   public/nox/poses/*   -> list of available NOX cut-outs
// Writes src/generated/meta.json, which the composition reads for its length.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const GEN = path.join(ROOT, 'src/generated');
fs.mkdirSync(GEN, { recursive: true });

function wavDuration(file) {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error('narration.wav is not a RIFF/WAVE file');
  let off = 12;
  let byteRate = 0;
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4);
    let size = b.readUInt32LE(off + 4);
    if (id === 'fmt ') byteRate = b.readUInt32LE(off + 16);
    if (id === 'data') {
      if (size === 0xffffffff || off + 8 + size > b.length) size = b.length - off - 8;
      return size / byteRate;
    }
    off += 8 + size + (size % 2);
  }
  throw new Error('narration.wav has no data chunk');
}

// ---------- timeline ----------
const tlPath = path.join(ROOT, 'timeline.json');
if (!fs.existsSync(tlPath)) throw new Error('timeline.json missing: run `npm run timeline:provisional` or add the real one');
const raw = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
const rawBeats = Array.isArray(raw) ? raw : Array.isArray(raw.beats) ? raw.beats : Object.entries(raw.beats || raw).filter(([, v]) => v && typeof v === 'object' && 't0' in v).map(([id, v]) => ({ id, ...v }));
const num = (...v) => { for (const x of v) if (typeof x === 'number' && Number.isFinite(x)) return x; return undefined; };
const beats = rawBeats.map((b) => ({
  id: String(b.id ?? b.beat ?? b.name),
  t0: num(b.t0, b.start, b.from),
  t1: num(b.t1, b.end, b.to),
  words: (b.words || []).map((w) => ({ w: String(w.w ?? w.word ?? w.text).trim(), t0: num(w.t0, w.start), t1: num(w.t1, w.end) })).filter((w) => w.w && w.t0 !== undefined),
}));
beats.sort((a, b) => a.t0 - b.t0);
for (const [i, b] of beats.entries()) {
  if (b.t0 === undefined) throw new Error(`beat ${b.id} has no t0`);
  if (b.t1 === undefined) b.t1 = beats[i + 1]?.t0 ?? (b.words.at(-1)?.t1 ?? b.t0 + 5);
  for (const w of b.words) if (w.t1 === undefined) w.t1 = w.t0 + 0.3;
}
const EXPECTED = ['intro', 'khufu', 'height', 'blocks', 'twenty', 'myth', 'village', 'tombs', 'crews', 'papyrus', 'log', 'nile', 'granite', 'mural', 'water', 'physics', 'ramp', 'debate', 'white', 'record', 'finale', 'outro'];
const missing = EXPECTED.filter((id) => !beats.find((b) => b.id === id));
if (missing.length) console.warn(`[prepare] WARNING: timeline.json lacks beats: ${missing.join(', ')} (their scenes are skipped)`);

// ---------- narration ----------
let hasAudio = false;
let narrationSeconds = num(raw.narration_duration) ?? Math.max(...beats.map((b) => b.t1), ...beats.flatMap((b) => b.words.map((w) => w.t1)));
const wavSrc = path.join(ROOT, 'narration.wav');
const wavDst = path.join(ROOT, 'public/narration.wav');
if (fs.existsSync(wavSrc)) {
  fs.mkdirSync(path.dirname(wavDst), { recursive: true });
  fs.copyFileSync(wavSrc, wavDst);
  narrationSeconds = wavDuration(wavSrc);
  hasAudio = true;
} else if (fs.existsSync(wavDst)) {
  fs.rmSync(wavDst);
}

// ---------- NOX cut-outs ----------
const posesDir = path.join(ROOT, 'public/nox/poses');
const manifestPath = path.join(posesDir, 'manifest.json');
const noxManifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const noxPoses = fs.existsSync(posesDir) ? fs.readdirSync(posesDir).filter((f) => f.endsWith('.png') && !f.startsWith('_')).map((f) => f.replace(/\.png$/, '')).sort() : [];

const hasScore = ['music', 'sfx'].every((k) => fs.existsSync(path.join(ROOT, `public/audio/${k}.wav`)));
const meta = {
  provisional: Boolean(raw.provisional),
  hasAudio,
  hasScore,
  narrationSeconds: +narrationSeconds.toFixed(4),
  endScreenSeconds: 15,
  noxPoses,
  noxManifest,
};
fs.writeFileSync(path.join(GEN, 'timeline.json'), JSON.stringify({ beats }, null, 0));
fs.writeFileSync(path.join(GEN, 'meta.json'), JSON.stringify(meta, null, 1));
console.log(`[prepare] beats ${beats.length} · narration ${meta.narrationSeconds.toFixed(2)} s${hasAudio ? '' : ' (no narration.wav: silent, timeline length)'} · total ${(meta.narrationSeconds + 15).toFixed(2)} s · NOX poses: ${noxPoses.length ? noxPoses.join(', ') : 'none (put ref/nox_sheet.png and run scripts/cut_nox.py)'}${meta.provisional ? ' · PROVISIONAL timeline' : ''}`);
