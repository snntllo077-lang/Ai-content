// Usage:
//   node render.cjs intro out/intro_silent.mp4          -> full video (30 fps, H.264)
//   node render.cjs intro stills 1 3.5 8 12             -> PNG stills at given seconds (out/still_*.png)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname;
const [scene = 'intro', target = 'out/' + scene + '.mp4', ...rest] = process.argv.slice(2);
const FPS = 30;
const TYPES = { '.html': 'text/html', '.woff2': 'font/woff2', '.js': 'text/javascript', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.goto(`http://127.0.0.1:${port}/pixel.html`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 60000 });
  const dur = await page.evaluate('window.DURATION');

  if (target === 'stills') {
    for (const s of rest.map(Number)) {
      await page.evaluate(t => window.seek(t), s);
      await page.screenshot({ path: path.join(ROOT, `out/still_${scene}_${s}.png`) });
      console.log('still', s);
    }
  } else {
    const frames = Math.round(dur * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart',
      path.join(ROOT, target)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = 0; f < frames; f++) {
      await page.evaluate(t => window.seek(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 60 === 0) console.log(`${scene}: ${f}/${frames}`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('done', target, frames, 'frames');
  }
  await browser.close();
  server.close();
})();
