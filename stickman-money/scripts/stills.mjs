// Render stills at given seconds: node scripts/stills.mjs 3 10.5 22 ...  -> out/stills/t_<sec>.png + contact sheet
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
const secs = process.argv.slice(2).map(Number);
const exe = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const comp = await selectComposition({ serveUrl, id: 'Film', browserExecutable: exe });
fs.mkdirSync('out/stills', { recursive: true });
const files = [];
for (const s of secs) {
  const out = `out/stills/t_${String(s).padStart(6, '0')}.png`;
  await renderStill({ composition: comp, serveUrl, output: out, frame: Math.round(s * 30), browserExecutable: exe, scale: 0.5 });
  files.push(out);
}
if (files.length > 1) {
  execSync(`python3 scripts/contact.py ${files.join(' ')}`);
  console.log('out/contact.png');
}
