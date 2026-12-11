// Automated QC gate for one project (Templates/QC_CHECKLIST.md, automated part).
//   node scripts/qc.mjs ../Projects/<slug>
// Exit code 1 if any check FAILS (WARN does not fail).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const proj = path.resolve(process.argv[2] ?? '');
const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'), 'utf8'));
const fmt = sb.format ?? 'short';
const results = [];
const add = (status, check, detail = '') => results.push({ status, check, detail });

// 1. narration: Whisper heard what the script says
const rep = path.join(proj, 'qc/narration_report.txt');
if (fs.existsSync(rep)) {
  const lines = fs.readFileSync(rep, 'utf8').split('\n');
  for (const l of lines) {
    const m = l.match(/^(\S+)\s+[\d.]+s\s+match\s+([\d.]+)%/);
    if (m && +m[2] < 95) add('WARN', `narration ${m[1]}`, `${m[2]}% matched; listen to this scene`);
  }
  const miss = lines.filter((l) => l.includes('NOT HEARD'));
  const extra = lines.filter((l) => l.includes('EXTRA HEARD'));
  if (!miss.length && !extra.length) add('PASS', 'narration', 'every script word heard, nothing added');
  miss.forEach((l) => add('WARN', 'narration', l.trim()));
  extra.forEach((l) => add('WARN', 'narration', `${l.trim()} (filler or invented word: listen, re-narrate)`));
  lines.filter((l) => l.includes('TAKE ISSUES')).forEach((l) => add('WARN', 'narration', `${l.trim()} (best of all takes: listen; change the line or its style)`));
} else add('FAIL', 'narration', 'no qc/narration_report.txt (run narrate.py)');

// 2. sources: any scene stating numbers or quotes needs a source chip
for (const sc of sb.scenes) {
  const chipText = (sc.source || '').replace(/^\s*source\s*[·:|-]\s*/i, '');
  if (chipText.length > 26) add('WARN', `chip ${sc.id}`, `source chip "${chipText}" is ${chipText.length} chars: over 26 it is cut off with an ellipsis on Shorts`);
  if ((sc.label || '').length > 46) add('WARN', `chip ${sc.id}`, `label "${sc.label}" is ${sc.label.length} chars: may be cut off`);
  const text = `${sc.narration ?? ''} ${sc.text?.value ?? ''}`;
  const needs = /\d/.test(text.replace(/\[[A-Z]+\d+\]/g, '')) || /["“”]/.test(text) || sc.text?.kind === 'number' || sc.text?.kind === 'quote';
  if (needs && !sc.source) add('FAIL', `source ${sc.id}`, 'number/quote on screen or in narration without `source`');
}
if (!results.some((r) => r.check.startsWith('source'))) add('PASS', 'sources', 'every number/quote scene has a source');

// 3. media licences
const credits = fs.existsSync(path.join(proj, 'assets/CREDITS.json')) ? JSON.parse(fs.readFileSync(path.join(proj, 'assets/CREDITS.json'), 'utf8')) : [];
const own = new Set(sb.ownAssets ?? []);
const tlAll = fs.existsSync(path.join(proj, 'timeline.json')) ? JSON.parse(fs.readFileSync(path.join(proj, 'timeline.json'), 'utf8')) : null;
const key = (w) => String(w).toLowerCase().replace(/[^a-z0-9]/g, '');
for (const sc of sb.scenes) {
  const m = tlAll?.scenes.find((x) => x.id === sc.id);
  // the scene's visual is shot 0; every cut (`shots`) shows its own picture, merged like the engine does
  const shots = [{ v: sc.visual ?? {}, label: sc.label, k: 0 }];
  let label = sc.label;
  (sc.shots ?? []).forEach((sh, i) => {
    const same = !sh.visual?.type || sh.visual.type === sc.visual?.type;
    label = sh.label ?? label;
    shots.push({ v: same ? { ...sc.visual, ...sh.visual } : { ...sh.visual }, label, k: i + 1, word: sh.word });
    if (m && sh.word && !m.words.some((w) => key(w.w).startsWith(key(sh.word)))) add('FAIL', `shot ${sc.id}`, `cut word "${sh.word}" is not in the narration`);
  });
  for (const { v, label: lab, k } of shots) {
    const tag = k ? `${sc.id}#${k}` : sc.id;
    for (const src of [v.src, v.before, v.after, v.bg].filter(Boolean)) {
      if (!fs.existsSync(path.join(proj, 'assets', src))) add('FAIL', `asset ${tag}`, `missing assets/${src}`);
      else if (!credits.some((c) => c.file === src) && !own.has(src) && v.origin !== 'ai') add('FAIL', `licence ${tag}`, `${src} has no CREDITS.json entry`);
      const c = credits.find((x) => x.file === src);
      if (c && /CREDIT REQUIRED/.test(c.credit)) add('WARN', `credit ${tag}`, `${src}: CC-BY/SA, credit must appear in description`);
    }
    if (k && v.src && v.src !== sc.visual?.src && lab === sc.label && sc.label) add('WARN', `label ${tag}`, `cut to ${v.src} keeps the scene's label "${sc.label}": check it still describes the picture`);
    if (v.origin === 'ai' && !/AI RECONSTRUCTION|ILLUSTRATION/.test(lab ?? '')) add('FAIL', `label ${tag}`, 'AI-generated shot without ILLUSTRATION / AI RECONSTRUCTION label');
  }
  const v = sc.visual ?? {};
  if (v.type === 'image' && v.parallax) {
    // the 2.5D clip must exist and cover shot 0 (scripts/parallax.py after every narration change)
    const px = path.join(proj, 'assets/px', `${sc.id}.mp4`);
    if (!fs.existsSync(px)) add('FAIL', `asset ${sc.id}`, `missing assets/px/${sc.id}.mp4 (run scripts/parallax.py)`);
    else if (m) {
      const cut = sc.shots?.[0]?.word ? m.words.find((w) => key(w.w).startsWith(key(sc.shots[0].word)))?.t0 : undefined;
      const need = (cut ?? m.t1) - m.t0;
      const d = parseFloat(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", px]).stdout.toString());
      if (d < need) add('FAIL', `asset ${sc.id}`, `px/${sc.id}.mp4 is ${d.toFixed(2)} s, its shot is ${need.toFixed(2)} s (re-run parallax.py)`);
    }
  }
}
if (!results.some((r) => /^(asset|licence|label)/.test(r.check) && r.status === 'FAIL')) add('PASS', 'media', 'every asset present, licensed and labelled');

// 4. final file: specs, loudness, flashes
const final = path.resolve(ENGINE, '../Final_Exports', sb.slug, `${sb.slug}-${fmt}.mp4`);
if (fs.existsSync(final)) {
  const pr = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,color_range,sample_rate', '-of', 'json', final], { encoding: 'utf8' });
  const st = JSON.parse(pr.stdout).streams;
  const v = st.find((s) => s.codec_type === 'video');
  const a = st.find((s) => s.codec_type === 'audio');
  const want = fmt === 'short' ? [1080, 1920] : [1920, 1080];
  const okV = v && v.width === want[0] && v.height === want[1] && v.codec_name === 'h264' && v.pix_fmt === 'yuv420p' && v.r_frame_rate === '30/1';
  add(okV ? 'PASS' : 'FAIL', 'video spec', v ? `${v.codec_name} ${v.width}x${v.height} ${v.r_frame_rate} ${v.pix_fmt} ${v.color_range ?? ''}` : 'no video stream');
  add(a && a.sample_rate === '48000' ? 'PASS' : 'FAIL', 'audio spec', a ? `${a.codec_name} ${a.sample_rate} Hz` : 'no audio stream');
  const eb = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', final, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const I = +(eb.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop().match(/-?[\d.]+/)[0]);
  const TP = +(eb.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop().match(/-?[\d.]+/)[0]);
  add(Math.abs(I + 14) <= 1 ? 'PASS' : 'FAIL', 'loudness', `${I} LUFS (target -14 ±1)`);
  add(TP <= -1 ? 'PASS' : 'FAIL', 'true peak', `${TP} dBTP (max -1)`);
  const fl = spawnSync('node', [path.join(ENGINE, 'scripts/flash-check.mjs'), final], { encoding: 'utf8' });
  add(fl.status === 0 ? 'PASS' : 'FAIL', 'flashes', fl.stdout.trim().split('\n')[0]);
} else add('FAIL', 'final file', `not rendered: ${path.relative(path.resolve(ENGINE, '..'), final)}`);

const icon = { PASS: '✔', WARN: '!', FAIL: '✘' };
const report = results.map((r) => `${icon[r.status]} ${r.status.padEnd(4)} ${r.check.padEnd(22)} ${r.detail}`).join('\n');
fs.mkdirSync(path.join(proj, 'qc'), { recursive: true });
fs.writeFileSync(path.join(proj, 'qc/qc_report.txt'), report + '\n');
console.log(report);
const fails = results.filter((r) => r.status === 'FAIL').length;
console.log(fails ? `\n${fails} FAIL - fix before publishing` : '\nQC passed (review WARN lines and do the human checklist)');
process.exit(fails ? 1 : 0);
