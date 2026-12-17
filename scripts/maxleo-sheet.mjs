// Contact sheet: one still per shot (at 60% of the shot) → out/ml/<ep>-sheet.png
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['MaxLeo1', 'MaxLeo2', 'MaxLeo3'];
const exe = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browserExecutable = fs.existsSync(exe) ? exe : undefined;
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src/index.ts') });
const { EPS } = await import(path.join(ROOT, 'src/maxleo/timing.ts'));
const at = parseFloat(process.env.AT ?? '0.6');
for (const id of ids) {
  const ep = EPS.find((e) => e.id === id);
  const comp = await selectComposition({ serveUrl, id, inputProps: { id }, browserExecutable, chromiumOptions: { gl: 'angle' } });
  const dir = path.join(ROOT, 'out/ml', id);
  fs.mkdirSync(dir, { recursive: true });
  const files = [];
  for (const s of ep.shots) {
    const frame = Math.min(ep.frames - 1, Math.round((s.start + s.dur * at) * 30));
    const out = path.join(dir, `${s.id}.png`);
    await renderStill({ composition: comp, serveUrl, output: out, frame, inputProps: { id }, scale: 0.25, browserExecutable, chromiumOptions: { gl: 'angle' } });
    files.push(out);
  }
  const idx = path.join(dir, 'index.json');
  fs.writeFileSync(idx, JSON.stringify(files.map((file, i) => ({ file, label: ep.shots[i].id }))));
  execFileSync('python3', [path.join(ROOT, 'scripts/tile.py'), idx, path.join(ROOT, `out/ml/${id}-sheet.png`), '5']);
  console.log('sheet', id);
}
