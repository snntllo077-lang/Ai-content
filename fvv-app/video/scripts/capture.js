// Ilova ekranlarini CDP screencast orqali yuqori sifatda yozib olish
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const OUT = '/home/user/Ai-content/fvv-app/video/public/clips';
const TMP = '/tmp/claude-0/s/912892031431/scratchpad/frames';
fs.mkdirSync(OUT, { recursive: true });
const SRV = 'http://localhost:3000';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Rec {
  constructor(page, name, w, h) { this.page = page; this.name = name; this.w = w; this.h = h; this.frames = []; }
  async start() {
    this.dir = path.join(TMP, this.name); fs.rmSync(this.dir, { recursive: true, force: true }); fs.mkdirSync(this.dir, { recursive: true });
    this.cdp = await this.page.context().newCDPSession(this.page);
    this.cdp.on('Page.screencastFrame', async (f) => {
      const file = path.join(this.dir, String(this.frames.length).padStart(5, '0') + '.jpg');
      fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
      this.frames.push({ file, t: f.metadata.timestamp });
      try { await this.cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
    });
    await this.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: this.w, maxHeight: this.h, everyNthFrame: 1 });
    this.t0 = Date.now() / 1000;
  }
  async stop() {
    const tEnd = Date.now() / 1000;
    await this.cdp.send('Page.stopScreencast');
    await sleep(200);
    const fr = this.frames;
    let list = '';
    for (let i = 0; i < fr.length; i++) {
      const next = i + 1 < fr.length ? fr[i + 1].t : tEnd;
      list += `file '${fr[i].file}'\nduration ${Math.max(0.001, next - fr[i].t).toFixed(4)}\n`;
    }
    list += `file '${fr[fr.length - 1].file}'\n`;
    fs.writeFileSync(path.join(this.dir, 'list.txt'), list);
    execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i ${this.dir}/list.txt -vf "fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p" -c:v libx264 -crf 16 -preset fast ${OUT}/${this.name}.mp4`);
    const dur = execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${OUT}/${this.name}.mp4`).toString().trim();
    console.log(`  ✓ ${this.name}.mp4  ${fr.length} kadr, ${(+dur).toFixed(1)} s`);
  }
}

async function phone(b, lat, lng) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, geolocation: { latitude: lat, longitude: lng }, permissions: ['geolocation'], locale: 'uz-UZ' });
  return c.newPage();
}
async function login(p, name, phoneNo, slow) {
  await p.goto(SRV + '/'); await sleep(800);
  if (slow) { await p.click('#inName'); await p.type('#inName', name, { delay: 90 }); await p.click('#inPhone'); await p.type('#inPhone', phoneNo, { delay: 70 }); await sleep(400); }
  else { await p.fill('#inName', name); await p.fill('#inPhone', phoneNo); }
  await p.click('#btnPhone');
}
async function hold(p, sel, ms = 2300) {
  const bx = await p.locator(sel).boundingBox();
  await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down(); await sleep(ms); await p.mouse.up();
}
async function adminApi(pathn, body, method) {
  const t = (await (await fetch(SRV + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: 'admin', pass: 'admin123' }) })).json()).token;
  return fetch(SRV + pathn, { method: method || 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: body ? JSON.stringify(body) : undefined });
}

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const PW = 780, PH = 1688;
  const A0 = [41.3111, 69.2797];
  const A = await phone(b, ...A0);
  const B = await phone(b, 41.3230, 69.2915);
  const C = await phone(b, 41.3020, 69.2700);

  // 1) Kirish
  let r = new Rec(A, 'login', PW, PH); await r.start();
  await login(A, 'Muhammadali', '+998901234567', true);
  await sleep(5000); await r.stop();
  await login(B, 'Azamxon', '+998907654321'); await login(C, 'Dilnoza', '+998935556677');
  await sleep(3000);
  await adminApi('/api/admin/bots', { count: 14, lat: A0[0], lng: A0[1] });
  await sleep(2500);

  // 2) Asosiy ekran: xarita turlari
  r = new Rec(A, 'layers', PW, PH); await r.start();
  await sleep(1500); await A.click('#btnLayer'); await sleep(2200); await A.click('#btnLayer'); await sleep(2600); await A.click('#btnLayer'); await sleep(1500);
  await A.evaluate(() => {}); await r.stop();

  // Admin oynasi (signal oqimini yozish uchun oldindan ochamiz)
  const adc = await b.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.2 });
  const AD = await adc.newPage();

  // 3) Admin kirish
  r = new Rec(AD, 'admin_login', 1920, 1200); await r.start();
  await AD.goto(SRV + '/admin'); await sleep(900);
  await AD.click('#lp'); await AD.type('#lp', 'admin123', { delay: 110 }); if ((await AD.inputValue('#lp')) !== 'admin123') { console.log('  typed:', await AD.inputValue('#lp')); await AD.fill('#lp', 'admin123'); } await sleep(300); await AD.click('#lbtn');
  await sleep(4500); await r.stop();

  // 4) Yong'in signali: A yuboradi, B qabul qiladi, admin ko'radi — bir vaqtda yozamiz
  const rA = new Rec(A, 'fire_send', PW, PH), rB = new Rec(B, 'fire_receive', PW, PH), rAD = new Rec(AD, 'admin_alert', 1920, 1200);
  await rA.start(); await rB.start(); await rAD.start();
  await sleep(1200); await hold(A, '.sos.fire', 2400);
  await sleep(3500); await B.click('[data-a=coming]');
  await sleep(9000);
  await rA.stop(); await rB.stop(); await rAD.stop();

  // 5) Politsiya va tez yordam (C yuboradi, B qabul qiladi)
  await C.click('[data-a=decline]').catch(() => {}); await sleep(800);
  for (const [type, sel] of [['police', '.sos.police'], ['ambulance', '.sos.amb']]) {
    const rs = new Rec(C, type + '_send', PW, PH), rr = new Rec(B, type + '_receive', PW, PH);
    await rs.start(); await rr.start();
    await sleep(900); await hold(C, sel, 2400); await sleep(4200);
    await rr.stop(); await rs.stop();
    for (const P of [A, B]) await P.click('[data-a=decline]', { timeout: 2000 }).catch(() => {});
    await C.click('#btnResolve').catch(() => {}); await sleep(1200); await C.click('#btnCloseCard').catch(() => {}); await sleep(600);
  }

  // 6) Admin bo'limlari
  r = new Rec(AD, 'admin_tabs', 1920, 1200); await r.start();
  await AD.click('.nav[data-t=inc] >> nth=0'); await sleep(2500);
  await AD.click('#incFilters .chip:nth-child(3)'); await sleep(1600); await AD.click('#incFilters .chip:nth-child(1)'); await sleep(1500);
  await AD.click('.nav[data-t=users] >> nth=0'); await sleep(3000);
  await r.stop();

  // 7) Ommaviy xabar: admin yuboradi, telefon qabul qiladi
  const rbA = new Rec(AD, 'admin_broadcast', 1920, 1200), rbP = new Rec(B, 'broadcast_receive', PW, PH);
  await AD.click('.nav[data-t=bc] >> nth=0'); await sleep(500);
  await rbA.start(); await rbP.start();
  await AD.click('#bcText'); await AD.type('#bcText', "Diqqat! Kuchli shamol kutilmoqda. Ochiq olov yoqmang va ehtiyot bo'ling.", { delay: 35 });
  await sleep(500); await AD.click('#bcSend'); await sleep(4500);
  await rbA.stop(); await rbP.stop();

  // 8) Sozlamalar va ulanish (QR)
  r = new Rec(AD, 'admin_settings', 1920, 1200); await r.start();
  await AD.click('.nav[data-t=set] >> nth=0'); await sleep(2800);
  await AD.click('.nav[data-t=conn] >> nth=0'); await sleep(3800);
  await r.stop();

  // 9) Signalni yopish (A) va qo'lda joy belgilash
  r = new Rec(A, 'resolve', PW, PH); await r.start();
  await sleep(1500); await A.click('#btnResolve'); await sleep(2500); await A.click('#btnCloseCard').catch(() => {}); await sleep(1500);
  await A.click('#btnPick'); await sleep(1500); await A.mouse.click(230, 470); await sleep(3000);
  await r.stop();

  // 10) Profil menyusi va APK yuklab olish oynasi
  r = new Rec(A, 'menu', PW, PH); await r.start();
  await sleep(800); await A.click('#btnMe'); await sleep(2500); await A.mouse.click(195, 100); await sleep(800);
  await A.click('#btnDownload'); await sleep(3500);
  await r.stop();

  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
