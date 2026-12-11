// QC stills from one bundle, tiled into a contact sheet.
//   node scripts/stills.mjs <CompositionId> <t1> <t2> ...      (seconds)
//   node scripts/stills.mjs Video scenes                         (each scene at t0 + 40 %)
//   node scripts/stills.mjs Video shots                          (each shot, cuts inside scenes included)
//   SCALE=0.5 COLS=3 OUT=out/sheet.jpg node scripts/stills.mjs ...
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [id, ...rest] = process.argv.slice(2);
if (!id) throw new Error('usage: node scripts/stills.mjs <CompositionId> <seconds...|scenes>');
const SCALE = Number(process.env.SCALE ?? 0.5);
const COLS = Number(process.env.COLS ?? 3);
const OUT = path.resolve(ENGINE, process.env.OUT ?? `out/${id}-sheet.jpg`);
const DIR = path.join(ENGINE, 'out/stills', id);
fs.mkdirSync(DIR, { recursive: true });

let shots;
if (rest[0] === 'scenes') {
  const gen = JSON.parse(fs.readFileSync(path.join(ENGINE, 'src/generated/project.json'), 'utf8'));
  const sc = gen.timeline?.scenes ?? [];
  shots = sc.map((s) => ({ label: s.id, t: s.t0 + (s.t1 - s.t0) * 0.4 }));
  if (sc.length) shots.push({ label: 'end card', t: sc[sc.length - 1].t1 + 3.2 });
} else if (rest[0] === 'shots') {
  // one still per shot (cuts inside scenes included), at 45 % of the shot
  const gen = JSON.parse(fs.readFileSync(path.join(ENGINE, 'src/generated/project.json'), 'utf8'));
  const key = (w) => String(w).toLowerCase().replace(/[^a-z0-9]/g, '');
  shots = [];
  for (const s of gen.timeline?.scenes ?? []) {
    const cuts = gen.storyboard?.scenes.find((x) => x.id === s.id)?.shots ?? [];
    const starts = [s.t0];
    for (const sh of cuts) {
      const w = sh.word ? s.words.find((x) => key(x.w).startsWith(key(sh.word))) : null;
      starts.push(Math.max(starts[starts.length - 1], (w ? w.t0 : s.t0 + (sh.at ?? 0)) - 0.06));
    }
    starts.forEach((a, i) => shots.push({ label: `${s.id}${i ? `#${i}` : ''}`, t: a + ((starts[i + 1] ?? s.t1) - a) * 0.45 }));
  }
} else shots = rest.map((s) => ({ label: `${(+s).toFixed(2)}s`, t: +s }));

const exePath = process.env.REMOTION_BROWSER_EXECUTABLE ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browserExecutable = fs.existsSync(exePath) ? exePath : null;
const serveUrl = await bundle({ entryPoint: path.join(ENGINE, 'src/index.ts') });
const browser = await openBrowser('chrome', { browserExecutable });
const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser, browserExecutable });
const files = [];
for (const [i, s] of shots.entries()) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(s.t * composition.fps));
  const file = path.join(DIR, `${String(i).padStart(2, '0')}.jpg`);
  await renderStill({ serveUrl, composition, frame, output: file, scale: SCALE, puppeteerInstance: browser, browserExecutable, imageFormat: 'jpeg', jpegQuality: 90 });
  files.push({ file, label: `${s.label} · f${frame}` });
  process.stdout.write(`still ${i + 1}/${shots.length}\r`);
}
await browser.close({ silent: true });

// tile with Pillow (labels under each frame)
const { spawnSync } = await import('node:child_process');
const py = path.join(ENGINE, '../.venv/bin/python');
const code = `
import json,sys
from PIL import Image,ImageDraw,ImageFont
items=json.loads(sys.argv[1]); cols=int(sys.argv[2]); out=sys.argv[3]
ims=[Image.open(i['file']).convert('RGB') for i in items]
w,h=ims[0].size; lab=34; rows=(len(ims)+cols-1)//cols
sheet=Image.new('RGB',(cols*w+(cols+1)*8,rows*(h+lab)+(rows+1)*8),(30,30,30))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
for k,(im,it) in enumerate(zip(ims,items)):
    x=8+(k%cols)*(w+8); y=8+(k//cols)*(h+lab+8)
    sheet.paste(im,(x,y)); ImageDraw.Draw(sheet).text((x+4,y+h+6),it['label'],fill=(200,200,200),font=f)
sheet.save(out,quality=88)
`;
const r = spawnSync(fs.existsSync(py) ? py : 'python3', ['-I', '-c', code, JSON.stringify(files), String(COLS), OUT], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(`\ncontact sheet -> ${path.relative(ENGINE, OUT)}`);
