// Copies brand assets, fonts and (optionally) one project into public/, and writes
// src/generated/project.json for the compositions.
//
//   node scripts/prepare.mjs                    -> brand only (+ empty project)
//   node scripts/prepare.mjs ../Projects/<slug> -> brand + that project
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(ENGINE, '..');
const PUB = path.join(ENGINE, 'public');
const cp = (src, dst) => {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (!fs.existsSync(dst) || fs.statSync(src).mtimeMs > fs.statSync(dst).mtimeMs) fs.copyFileSync(src, dst);
};

// fonts (OFL, from @fontsource)
const FONTS = [
  ['cormorant-garamond', 'cormorant-garamond-latin-600-normal.woff2'],
  ['cormorant-garamond', 'cormorant-garamond-latin-700-normal.woff2'],
  ['cormorant-garamond', 'cormorant-garamond-latin-600-italic.woff2'],
  ['montserrat', 'montserrat-latin-600-normal.woff2'],
  ['montserrat', 'montserrat-latin-700-normal.woff2'],
  ['montserrat', 'montserrat-latin-800-normal.woff2'],
];
for (const [pkg, f] of FONTS) cp(path.join(ENGINE, 'node_modules/@fontsource', pkg, 'files', f), path.join(PUB, 'fonts', f));

// brand
for (const f of ['owl-mark.png', 'wordmark.png', 'logo.json']) cp(path.join(ROOT, 'Brand_Assets/logo', f), path.join(PUB, 'brand', f));
const sting = path.join(ROOT, 'Audio/sfx/sting.wav');
if (fs.existsSync(sting)) cp(sting, path.join(PUB, 'brand/sting.wav'));

// film grain tiles (generated once)
const grainDir = path.join(PUB, 'grain');
if (!fs.existsSync(path.join(grainDir, 'g7.png'))) {
  const { spawnSync } = await import('node:child_process');
  const py = fs.existsSync(path.join(ROOT, '.venv/bin/python')) ? path.join(ROOT, '.venv/bin/python') : 'python3';
  const r = spawnSync(py, ['-I', path.join(ENGINE, 'scripts/make_grain.py'), grainDir], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('grain generation failed');
}

// project
const projArg = process.argv[2];
const gen = { slug: null, format: 'short', storyboard: null, timeline: null, music: null, stingAudio: fs.existsSync(sting) };
fs.rmSync(path.join(PUB, 'project'), { recursive: true, force: true });
if (projArg) {
  const proj = path.resolve(projArg);
  const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'), 'utf8'));
  const tlPath = path.join(proj, 'timeline.json');
  gen.slug = sb.slug;
  gen.format = sb.format ?? 'short';
  gen.storyboard = sb;
  gen.timeline = fs.existsSync(tlPath) ? JSON.parse(fs.readFileSync(tlPath, 'utf8')) : null;
  for (const sub of ['assets', 'audio']) {
    const dir = path.join(proj, sub);
    if (!fs.existsSync(dir)) continue;
    // one level of subfolders too: assets/px/ holds the pre-rendered parallax clips (scripts/parallax.py)
    for (const f of fs.readdirSync(dir)) {
      const fp = path.join(dir, f);
      if (fs.statSync(fp).isFile()) cp(fp, path.join(PUB, 'project', sub, f));
      else if (fs.statSync(fp).isDirectory())
        for (const g of fs.readdirSync(fp)) if (fs.statSync(path.join(fp, g)).isFile()) cp(path.join(fp, g), path.join(PUB, 'project', sub, f, g));
    }
  }
  gen.music = fs.existsSync(path.join(proj, 'audio/music.wav')) ? 'project/audio/music.wav' : null;
  gen.narration = fs.existsSync(path.join(proj, 'audio/narration.wav')) ? 'project/audio/narration.wav' : null;
  gen.sfx = fs.existsSync(path.join(proj, 'audio/sfx.wav')) ? 'project/audio/sfx.wav' : null;
}
fs.mkdirSync(path.join(ENGINE, 'src/generated'), { recursive: true });
fs.writeFileSync(path.join(ENGINE, 'src/generated/project.json'), JSON.stringify(gen, null, 1));
console.log(`prepared: brand${gen.slug ? ` + project ${gen.slug} (${gen.format})` : ''}`);
