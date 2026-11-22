// Renders stills (default: every beat t0 + 1 s) with one bundle and tiles them
// into a contact sheet: out/contact-sheet.png.
//   node scripts/contact-sheet.mjs                 -> every beat t0+1s
//   node scripts/contact-sheet.mjs 6.5 9.2 12      -> custom times (s)
//   SCALE=0.5 COLS=4 OUT=out/x.png node scripts/contact-sheet.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FPS = 60;
const SCALE = Number(process.env.SCALE ?? 0.5);
const COLS = Number(process.env.COLS ?? 4);
const OUT = path.resolve(ROOT, process.env.OUT ?? 'out/contact-sheet.png');
const DIR = path.join(path.dirname(OUT), 'stills');
fs.mkdirSync(DIR, { recursive: true });

const tl = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/timeline.json'), 'utf8'));
const args = process.argv.slice(2);
const shots = args.length
  ? args.map((s) => ({ label: `${(+s).toFixed(2)}s`, t: +s }))
  : tl.beats.map((b) => ({ label: `${b.id} ${(b.t0 + 1).toFixed(2)}s`, t: b.t0 + 1 }));

const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const exe = fs.existsSync(browserExecutable) ? browserExecutable : null;

const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src/index.ts') });
const browser = await openBrowser('chrome', { browserExecutable: exe });
const composition = await selectComposition({ serveUrl, id: 'Giza', puppeteerInstance: browser, browserExecutable: exe });
const files = [];
for (const [i, s] of shots.entries()) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(s.t * FPS));
  const file = path.join(DIR, `${String(i).padStart(2, '0')}.png`);
  await renderStill({ serveUrl, composition, frame, output: file, scale: SCALE, puppeteerInstance: browser, browserExecutable: exe, imageFormat: 'png' });
  files.push({ file, label: `${s.label} · f${frame}` });
  process.stdout.write(`still ${i + 1}/${shots.length}\r`);
}
await browser.close({ silent: true });
fs.writeFileSync(path.join(DIR, 'index.json'), JSON.stringify(files, null, 1));
execFileSync('python3', [path.join(ROOT, 'scripts/tile.py'), path.join(DIR, 'index.json'), OUT, String(COLS)], { stdio: 'inherit' });
console.log(`\ncontact sheet -> ${path.relative(ROOT, OUT)}`);
