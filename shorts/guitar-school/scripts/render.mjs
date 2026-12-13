// Usage: node scripts/render.mjs frames [workers]   -> out/frames/%05d.jpg + out/cues.json
//        node scripts/render.mjs stills t1,t2,...   -> out/stills/*.jpg
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
const url = `http://127.0.0.1:${server.address().port}/web/index.html`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); }); page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto(url); await page.waitForFunction(() => window.READY === true, null, { timeout: 120000 }); return page;
}
const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
const [mode, arg] = process.argv.slice(2);
if (mode === 'extra') {
  const dir = path.join(ROOT, `out/${arg}`); fs.mkdirSync(dir, { recursive: true }); const n = 4; const pages = await Promise.all(Array.from({ length: n }, openPage));
  const total = await pages[0].evaluate(k => window.EXTRA_FRAMES[k], arg); const only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null; const list = only || [...Array(total).keys()]; let next = 0;
  await Promise.all(pages.map(async page => { while (next < list.length) { const f = list[next++]; save(path.join(dir, `${String(f).padStart(5, '0')}.jpg`), await page.evaluate(([k, f]) => window.renderExtra(k, f), [arg, f])); } }));
  console.log(arg, total);
} else if (mode === 'stills') {
  fs.mkdirSync(path.join(ROOT, (process.env.STILLS || 'out/stills')), { recursive: true }); const page = await openPage();
  for (const t of arg.split(',').map(Number)) { const t0 = Date.now(); save(path.join(ROOT, `${process.env.STILLS || 'out/stills'}/t${t.toFixed(2).padStart(6, '0')}.jpg`), await page.evaluate(f => window.renderFrame(f), Math.round(t * 30))); console.log('t', t, Date.now() - t0, 'ms'); }
} else {
  const dir = path.join(ROOT, process.env.FRAMES || 'out/frames'); fs.mkdirSync(dir, { recursive: true });
  const n = +(arg || 4); const pages = await Promise.all(Array.from({ length: n }, openPage));
  const total = await pages[0].evaluate(() => window.TOTAL_FRAMES);
  fs.writeFileSync(path.join(ROOT, 'out/cues.json'), JSON.stringify(await pages[0].evaluate(() => window.CUES), null, 1));
  const [r0, r1] = (process.env.RANGE || `0-${total - 1}`).split('-').map(Number); let next = r0, done = 0; const t0 = Date.now();
  await Promise.all(pages.map(async page => { while (next <= Math.min(r1, total - 1)) { const f = next++; save(path.join(dir, `${String(f).padStart(5, '0')}.jpg`), await page.evaluate(f => window.renderFrame(f), f)); if (++done % 100 === 0) console.log(done, '/', total, ((Date.now() - t0) / done).toFixed(0), 'ms/frame'); } }));
  console.log('frames', total);
}
await browser.close(); server.close();
