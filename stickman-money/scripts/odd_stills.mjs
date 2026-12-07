// node scripts/short_stills.mjs <frame> <frame> ...  -> out/odd_stills/${id}/*.png + out/odd_stills/${id}_contact.jpg
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
const id = process.argv[2]; const frames = process.argv.slice(3).map(Number);
const exe = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const comp = await selectComposition({ serveUrl, id, browserExecutable: exe });
fs.mkdirSync(`out/odd_stills/${id}`, { recursive: true });
const files = [];
for (const fr of frames) {
  const out = `out/odd_stills/${id}/f_${String(fr).padStart(5, '0')}.png`;
  await renderStill({ composition: comp, serveUrl, output: out, frame: fr, browserExecutable: exe, scale: 0.3 });
  files.push(out);
}
execSync(`python3 -c "
from PIL import Image, ImageDraw
import sys
fs=sys.argv[1:]; ims=[Image.open(f) for f in fs]; w,h=ims[0].size; cols=8
rows=(len(ims)+cols-1)//cols; s=Image.new('RGB',(w*cols,(h+16)*rows),'white'); d=ImageDraw.Draw(s)
for i,(f,im) in enumerate(zip(fs,ims)):
  x=(i%cols)*w; y=(i//cols)*(h+16); s.paste(im,(x,y+16)); d.text((x+3,y+2),f.split('_')[-1][:-4],fill='black')
s.save('out/odd_stills/${id}_contact.jpg',quality=85)" ${files.join(' ')}`);
console.log(`out/odd_stills/${id}_contact.jpg`);
