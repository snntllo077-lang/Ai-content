// node scripts/stills.mjs 120,240,400 [Composition] [scale]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const frames = (process.argv[2] ?? '120').split(',').map(Number);
const id = process.argv[3] ?? 'HDStudioIntro';
const scale = Number(process.argv[4] ?? 0.5);
const exe = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const inputProps = { withAudio: false };
const chromiumOptions = { gl: 'swangle' };
const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions, browserExecutable: fs.existsSync(exe) ? exe : undefined });
fs.mkdirSync('out/stills', { recursive: true });
for (const frame of frames) {
  await renderStill({ composition, serveUrl, frame, output: `out/stills/${id}-${frame}.png`, inputProps, scale, chromiumOptions, browserExecutable: fs.existsSync(exe) ? exe : undefined });
  console.log('ok', frame);
}
