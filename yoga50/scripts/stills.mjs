// Render review stills: node scripts/stills.mjs t1 t2 ... (seconds) → out/review/s_<t>.jpg + contact sheet
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
const times = process.argv.slice(2).map(Number);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const exe = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const composition = await selectComposition({ serveUrl, id: 'Yoga50', browserExecutable: exe });
fs.mkdirSync('out/review', { recursive: true });
for (const t of times) {
  const out = `out/review/s_${t.toFixed(2)}.jpg`;
  await renderStill({ serveUrl, composition, frame: Math.round(t * 60), output: out, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.4, browserExecutable: exe });
  console.log(out);
}
