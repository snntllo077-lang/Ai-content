// HTML/Canvas sahnalarni kadrma-kadr MP4 ga render qilish (1920x1080, 60 fps).
//   node rome/render.mjs                    -> rome/out/rim-qulashi.mp4 (ovoz bilan, agar rome/out/mix.wav bor bo'lsa)
//   node rome/render.mjs --stills 3,20,45   -> rome/out/stills/*.png
//   node rome/render.mjs --from 30 --to 40  -> qisqa parcha (tekshirish uchun)
//   node rome/render.mjs --timeline         -> rome/out/timeline.json (ovoz sintezi uchun)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

function loadTimeline() {
  const ctx = {}; vm.createContext(ctx);
  for (const f of ['js/voice.js', 'js/timeline.js', 'js/cues.js'].filter((f) => fs.existsSync(path.join(ROOT, f)))) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
  return { TL: ctx.TL, CUES: ctx.CUES };
}

if (args.includes('--timeline')) {
  const { TL, CUES } = loadTimeline();
  const out = { fps: TL.FPS, total: TL.total, frames: TL.frames, segs: TL.segs.map(({ lineList, ...s }) => s), lines: TL.lines, inserts: TL.inserts, events: CUES.events };
  fs.writeFileSync(path.join(OUT, 'timeline.json'), JSON.stringify(out, null, 1));
  console.log(`timeline: ${TL.total.toFixed(2)} s, ${TL.frames} kadr, ${TL.lines.length} satr, ${CUES.events.length} hodisa`);
  process.exit(0);
}

// statik server (shriftlar file:// orqali CORS tufayli yuklanmaydi)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const URL = `http://127.0.0.1:${server.address().port}/index.html`;

const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--force-color-profile=srgb'] });
async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
  page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(URL);
  const info = await page.evaluate(() => window.ready);
  return { page, info };
}
const grab = (page, f, fmt) => page.evaluate(([f, fmt]) => { renderFrame(f); return document.getElementById('c').toDataURL(fmt, 0.95).split(',')[1]; }, [f, fmt]);

if (args.includes('--stills')) {
  const { page, info } = await openPage();
  const dir = path.join(OUT, 'stills'); fs.mkdirSync(dir, { recursive: true });
  for (const s of arg('--stills').split(',')) {
    const f = Math.round(parseFloat(s) * info.fps);
    fs.writeFileSync(path.join(dir, `t${String(s).padStart(6, '0')}.png`), Buffer.from(await grab(page, f, 'image/png'), 'base64'));
  }
  console.log(`stills -> ${dir}`);
  await browser.close(); server.close(); process.exit();
}

const { info } = await openPage().then(async (o) => { await o.page.close(); return o; });
const fps = info.fps;
const f0 = Math.round(parseFloat(arg('--from', '0')) * fps);
const f1 = Math.min(info.frames, Math.round(parseFloat(arg('--to', String(info.total))) * fps));
const workers = parseInt(arg('--workers', String(Math.max(1, Math.min(4, os.cpus().length - 1)))));
const name = arg('--out', args.includes('--from') ? 'preview.mp4' : 'nox-kai-teaser.mp4');
const crf = arg('--crf', '17');
const fmt = 'image/jpeg';
console.log(`render: kadr ${f0}..${f1} (${((f1 - f0) / fps).toFixed(1)} s), ${workers} ishchi`);

const parts = [];
const per = Math.ceil((f1 - f0) / workers);
const t0 = Date.now();
let done = 0;
await Promise.all(Array.from({ length: workers }, async (_, w) => {
  const a = f0 + w * per, b = Math.min(f1, a + per);
  if (a >= b) return;
  const part = path.join(OUT, `part${w}.mp4`); parts[w] = part;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p', '-r', String(fps), '-threads', '2', part], { stdio: ['pipe', 'inherit', 'inherit'] });
  const { page } = await openPage();
  for (let f = a; f < b; f++) {
    const buf = Buffer.from(await grab(page, f, fmt), 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    done++;
    if (done % 300 === 0) { const el = (Date.now() - t0) / 1000; console.log(`  ${done}/${f1 - f0}  ${(done / el).toFixed(1)} fps  ~${((f1 - f0 - done) / (done / el) / 60).toFixed(1)} daq qoldi`); }
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await page.close();
}));
await browser.close(); server.close();

const list = path.join(OUT, 'parts.txt');
fs.writeFileSync(list, parts.filter(Boolean).map((p) => `file '${p}'`).join('\n'));
const video = path.join(OUT, name);
const mix = path.join(OUT, 'mix.wav');
const withAudio = fs.existsSync(mix) && !args.includes('--mute');
const ffArgs = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list];
if (withAudio) ffArgs.push('-ss', String(f0 / fps), '-t', String((f1 - f0) / fps), '-i', mix, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000');
ffArgs.push('-c:v', 'copy', '-movflags', '+faststart', '-shortest', video);
await new Promise((r, j) => spawn('ffmpeg', ffArgs, { stdio: 'inherit' }).on('close', (c) => (c ? j(new Error('ffmpeg ' + c)) : r())));
for (const p of parts.filter(Boolean)) fs.unlinkSync(p);
fs.unlinkSync(list);
console.log(`tayyor: ${video}  (${((Date.now() - t0) / 60000).toFixed(1)} daq${withAudio ? ', ovoz bilan' : ', ovozsiz'})`);
