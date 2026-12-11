// Render one project end to end.
//   node scripts/render.mjs ../Projects/<slug>            full quality
//   node scripts/render.mjs ../Projects/<slug> --draft    half resolution, fast (for review)
//
// 1. prepare (brand + project into public/)  2. Remotion render (H.264, CRF 16, yuv420p bt709)
// 3. loudness: two-pass EBU R128 to -14 LUFS / -1 dBTP, AAC 320k 48 kHz (video stream copied)
// 4. captions.srt + description-credits.txt next to the MP4
// Output: ../Final_Exports/<slug>/<slug>-<format>.mp4
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const proj = path.resolve(process.argv[2] ?? '');
const draft = process.argv.includes('--draft');
if (!fs.existsSync(path.join(proj, 'storyboard.json'))) throw new Error(`no storyboard.json in ${proj}`);
const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'), 'utf8'));
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', cwd: ENGINE, ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.slice(0, 3).join(' ')} … failed (${r.status})`);
  return r;
};

run('node', ['scripts/prepare.mjs', proj]);
const outDir = path.resolve(ENGINE, '../Final_Exports', sb.slug);
fs.mkdirSync(outDir, { recursive: true });
const raw = path.join(ENGINE, 'out', `${sb.slug}-raw.mp4`);
fs.mkdirSync(path.dirname(raw), { recursive: true });
run('npx', ['remotion', 'render', 'src/index.ts', 'Video', raw, '--codec=h264', '--crf=16', '--pixel-format=yuv420p', '--color-space=bt709', '--audio-codec=aac', ...(draft ? ['--scale=0.5'] : [])]);

// loudness, pass 1: measure
const meas = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
const m = JSON.parse(meas.stderr.slice(meas.stderr.lastIndexOf('{'), meas.stderr.lastIndexOf('}') + 1));
// pass 2: apply (linear when possible), copy video
const final = path.join(outDir, `${sb.slug}-${sb.format ?? 'short'}${draft ? '-draft' : ''}.mp4`);
const ln = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-c:v', 'copy', '-af', `${ln},aresample=48000`, '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', final]);

// captions.srt (script spelling, spoken timing)
const tlPath = path.join(proj, 'timeline.json');
if (fs.existsSync(tlPath)) {
  const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
  const ts = (s) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 23).replace('.', ',');
  const cues = [];
  for (const sc of tl.scenes) {
    let cur = [];
    const flush = () => { if (cur.length) cues.push(cur); cur = []; };
    for (const w of sc.words) {
      cur.push(w);
      if (/[.?!]$/.test(w.w) || cur.map((x) => x.w).join(' ').length > 38) flush();
    }
    flush();
  }
  const srt = cues.map((c, i) => `${i + 1}\n${ts(c[0].t0)} --> ${ts(c[c.length - 1].t1 + 0.2)}\n${c.map((x) => x.w.replace(/\[[A-Z]+\d+\]/g, '')).join(' ')}\n`).join('\n');
  fs.writeFileSync(path.join(outDir, 'captions.srt'), srt);
}
// media credits for the description
const cr = path.join(proj, 'assets/CREDITS.json');
if (fs.existsSync(cr)) {
  const list = JSON.parse(fs.readFileSync(cr, 'utf8'));
  const day = (d) => String(d || '').replace(/[ T]\d\d:\d\d(:\d\d)?.*$/, ''); // drop upload times
  // only media the storyboard uses, once per original item (crops and cuts share their source's URL)
  // every picture on screen: each scene's visual and every cut inside it (`shots`)
  const vis = (v) => [v?.src, v?.before, v?.after, v?.bg];
  const used = new Set(sb.scenes.flatMap((s) => [...vis(s.visual), ...(s.shots ?? []).flatMap((sh) => vis(sh.visual))]).filter(Boolean));
  const seen = new Set();
  const lines = list.filter((c) => used.has(c.file) && !seen.has(c.url) && seen.add(c.url)).map((c) => {
    const who = c.creator && !String(c.credit).includes(c.creator) ? `${c.creator}, ` : '';
    return `• ${c.title}${c.date ? ` (${day(c.date)})` : ''}, ${who}${c.credit}. ${c.url}`;
  });
  fs.writeFileSync(path.join(outDir, 'description-credits.txt'), `🖼 MEDIA CREDITS\n${lines.join('\n')}\n`);
}
console.log(`\nfinal -> ${path.relative(path.resolve(ENGINE, '..'), final)}  (loudness in: ${m.input_i} LUFS, ${m.input_tp} dBTP)`);
