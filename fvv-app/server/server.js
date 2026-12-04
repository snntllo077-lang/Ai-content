/*
 * FVV — Favqulodda signal tizimi (LAN server)
 * Sayt + admin panel + real-time signal (Socket.IO)
 * Ishga tushirish:  node server.js   (yoki FVV-Server.exe)
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const QRCode = require('qrcode');

// ---------- Yo'llar (exe ichida ham ishlashi uchun) ----------
const BASE = process.pkg ? path.dirname(process.execPath) : __dirname;
const PUBLIC = path.join(__dirname, 'public');
const DATA_DIR = path.join(BASE, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const DOWNLOADS = path.join(BASE, 'downloads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(DOWNLOADS, { recursive: true });

let PORT = Number(process.env.PORT || 3000);
const HTTPS_PORT = Number(process.env.HTTPS_PORT || 3443);

// ---------- Ma'lumotlar bazasi (JSON fayl) ----------
const defaultDb = {
  settings: {
    radiusKm: 4,
    googleClientId: '',
    adminUser: 'admin',
    adminPassHash: hash('admin123'),
    adminEmails: []
  },
  users: {},       // id -> {id,name,email,phone,picture,provider,createdAt,lastSeen,lat,lng,blocked,role}
  incidents: [],   // {id,type,userId,lat,lng,address,createdAt,status,notified:[],responders:{uid:status}}
  broadcasts: []
};
let db = loadDb();
function loadDb() {
  try {
    const d = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return { ...defaultDb, ...d, settings: { ...defaultDb.settings, ...d.settings } };
  } catch { return JSON.parse(JSON.stringify(defaultDb)); }
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFile(DB_FILE + '.tmp', JSON.stringify(db, null, 2), (e) => {
      if (!e) fs.rename(DB_FILE + '.tmp', DB_FILE, () => {});
    });
  }, 300);
}
function hash(s) { return crypto.createHash('sha256').update('fvv::' + s).digest('hex'); }
function uid(p = '') { return p + crypto.randomBytes(6).toString('hex'); }

// ---------- Sessiyalar ----------
const sessions = new Map();      // token -> userId
const adminTokens = new Set();
function newToken() { return crypto.randomBytes(24).toString('hex'); }

// ---------- Yordamchi ----------
function distKm(a, b) {
  const R = 6371, toR = (x) => (x * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const TYPES = {
  fire: { code: '101', name: "Yong'in" },
  police: { code: '102', name: 'Politsiya' },
  ambulance: { code: '103', name: 'Tez yordam' }
};
function lanIps() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list || []) if (i.family === 'IPv4' && !i.internal) out.push(i.address);
  }
  return out;
}
function publicUser(u) {
  if (!u) return null;
  const { id, name, picture, provider } = u;
  return { id, name, picture, provider };
}
function incidentView(inc) {
  const u = db.users[inc.userId];
  const responders = Object.entries(inc.responders || {}).map(([id, r]) => ({
    id, status: r.status, at: r.at, name: db.users[id]?.name || 'Foydalanuvchi',
    lat: db.users[id]?.lat, lng: db.users[id]?.lng,
    distKm: db.users[id]?.lat ? +distKm(inc, db.users[id]).toFixed(2) : null
  }));
  return { ...inc, user: publicUser(u), phone: u?.phone || '', responders, notifiedCount: (inc.notified || []).length };
}

// ---------- Express ----------
const app = express();
app.use(express.json({ limit: '200kb' }));
app.use((req, res, next) => {                // APK (http://localhost) dan so'rovlar uchun CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.static(PUBLIC, { extensions: ['html'] }));

function authUser(req) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  const id = sessions.get(t);
  return id ? db.users[id] : null;
}
function requireAdmin(req, res, next) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (!adminTokens.has(t)) return res.status(401).json({ error: 'Admin sifatida kiring' });
  next();
}

app.get('/api/config', (req, res) => {
  res.json({
    googleClientId: db.settings.googleClientId,
    radiusKm: db.settings.radiusKm,
    apkAvailable: fs.existsSync(path.join(DOWNLOADS, 'FVV.apk')),
    lan: lanIps().map((ip) => `http://${ip}:${PORT}`)
  });
});

function loginUser(profile) {
  let u = Object.values(db.users).find((x) =>
    (profile.email && x.email === profile.email) || (profile.phone && x.phone === profile.phone && !profile.email));
  if (!u) {
    u = { id: uid('u_'), createdAt: Date.now(), blocked: false, ...profile };
    db.users[u.id] = u;
  } else Object.assign(u, profile);
  if (u.blocked) return { error: 'Hisobingiz administrator tomonidan bloklangan' };
  u.lastSeen = Date.now();
  const token = newToken();
  sessions.set(token, u.id);
  save();
  return { token, user: { ...publicUser(u), phone: u.phone, email: u.email } };
}

// Google orqali kirish: ID tokenni Google serverida tekshiramiz
app.post('/api/auth/google', async (req, res) => {
  const cred = req.body?.credential;
  if (!cred) return res.status(400).json({ error: 'Token yo\'q' });
  try {
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(cred));
    const info = await r.json();
    if (!r.ok || !info.email) return res.status(401).json({ error: 'Google token noto\'g\'ri' });
    if (db.settings.googleClientId && info.aud !== db.settings.googleClientId)
      return res.status(401).json({ error: 'Client ID mos emas' });
    const out = loginUser({ name: info.name || info.email, email: info.email, picture: info.picture || '', provider: 'google' });
    if (out.error) return res.status(403).json(out);
    res.json(out);
  } catch (e) {
    res.status(502).json({ error: 'Google bilan bog\'lanib bo\'lmadi (internet kerak)' });
  }
});

// Telefon raqam orqali kirish (LAN/demo rejim)
app.post('/api/auth/phone', (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  const phone = String(req.body?.phone || '').replace(/[^\d+]/g, '').slice(0, 16);
  if (name.length < 2 || phone.length < 7) return res.status(400).json({ error: 'Ism va telefon raqamni to\'g\'ri kiriting' });
  const out = loginUser({ name, phone, provider: 'phone' });
  if (out.error) return res.status(403).json(out);
  res.json(out);
});

app.get('/api/me', (req, res) => {
  const u = authUser(req);
  if (!u) return res.status(401).json({ error: 'Kirish kerak' });
  res.json({ user: { ...publicUser(u), phone: u.phone, email: u.email } });
});

app.post('/api/me/phone', (req, res) => {
  const u = authUser(req);
  if (!u) return res.status(401).json({ error: 'Kirish kerak' });
  u.phone = String(req.body?.phone || '').replace(/[^\d+]/g, '').slice(0, 16);
  save();
  res.json({ ok: true });
});

// ---------- Admin API ----------
app.post('/api/admin/login', (req, res) => {
  const { user, pass } = req.body || {};
  if (user === db.settings.adminUser && hash(pass || '') === db.settings.adminPassHash) {
    const t = newToken(); adminTokens.add(t);
    return res.json({ token: t, defaultPass: db.settings.adminPassHash === hash('admin123') });
  }
  res.status(401).json({ error: 'Login yoki parol noto\'g\'ri' });
});

app.get('/api/admin/state', requireAdmin, (req, res) => res.json(adminState()));

function adminState() {
  const online = new Set([...io.sockets.sockets.values()].map((s) => s.data.userId).filter(Boolean));
  const users = Object.values(db.users).map((u) => ({
    id: u.id, name: u.name, email: u.email || '', phone: u.phone || '', provider: u.provider, picture: u.picture || '',
    blocked: !!u.blocked, lat: u.lat, lng: u.lng, lastSeen: u.lastSeen, createdAt: u.createdAt,
    online: online.has(u.id) || !!u.bot, bot: !!u.bot
  }));
  const incidents = db.incidents.slice(-300).reverse().map(incidentView);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return {
    users, incidents,
    stats: {
      users: users.filter((u) => !u.bot).length,
      online: users.filter((u) => u.online).length,
      active: db.incidents.filter((i) => i.status === 'active').length,
      today: db.incidents.filter((i) => i.createdAt >= today.getTime()).length,
      byType: Object.fromEntries(Object.keys(TYPES).map((k) => [k, db.incidents.filter((i) => i.type === k).length])),
      responders: db.incidents.reduce((s, i) => s + Object.values(i.responders || {}).filter((r) => r.status === 'coming').length, 0)
    },
    settings: {
      radiusKm: db.settings.radiusKm, googleClientId: db.settings.googleClientId,
      adminUser: db.settings.adminUser, adminEmails: db.settings.adminEmails
    },
    broadcasts: db.broadcasts.slice(-20).reverse(),
    lan: lanIps().map((ip) => `http://${ip}:${PORT}`),
    apkAvailable: fs.existsSync(path.join(DOWNLOADS, 'FVV.apk'))
  };
}
function pushAdmin() { io.to('admins').emit('admin:state', adminState()); }

app.post('/api/admin/incidents/:id/resolve', requireAdmin, (req, res) => {
  const inc = db.incidents.find((i) => i.id === req.params.id);
  if (!inc) return res.sendStatus(404);
  closeIncident(inc, 'Administrator');
  res.json({ ok: true });
});
app.delete('/api/admin/incidents/:id', requireAdmin, (req, res) => {
  const inc = db.incidents.find((i) => i.id === req.params.id);
  if (inc && inc.status === 'active') closeIncident(inc, 'Administrator');
  db.incidents = db.incidents.filter((i) => i.id !== req.params.id);
  save(); pushAdmin();
  res.json({ ok: true });
});
app.post('/api/admin/users/:id/block', requireAdmin, (req, res) => {
  const u = db.users[req.params.id];
  if (!u) return res.sendStatus(404);
  u.blocked = !u.blocked;
  if (u.blocked) {
    for (const [t, id] of sessions) if (id === u.id) sessions.delete(t);
    for (const s of io.sockets.sockets.values()) if (s.data.userId === u.id) { s.emit('blocked'); s.disconnect(true); }
  }
  save(); pushAdmin();
  res.json({ ok: true, blocked: u.blocked });
});
app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  delete db.users[req.params.id];
  save(); pushAdmin();
  res.json({ ok: true });
});
app.post('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (b.radiusKm != null) db.settings.radiusKm = Math.min(50, Math.max(0.5, Number(b.radiusKm) || 4));
  if (b.googleClientId != null) db.settings.googleClientId = String(b.googleClientId).trim();
  if (b.newPass) {
    if (String(b.newPass).length < 6) return res.status(400).json({ error: 'Parol kamida 6 belgi' });
    db.settings.adminPassHash = hash(String(b.newPass));
  }
  save(); pushAdmin();
  io.emit('config', { radiusKm: db.settings.radiusKm, googleClientId: db.settings.googleClientId });
  res.json({ ok: true });
});
app.post('/api/admin/broadcast', requireAdmin, (req, res) => {
  const text = String(req.body?.text || '').trim().slice(0, 500);
  if (!text) return res.status(400).json({ error: 'Matn bo\'sh' });
  const b = { id: uid('b_'), text, at: Date.now() };
  db.broadcasts.push(b);
  io.emit('broadcast', b);
  save(); pushAdmin();
  res.json({ ok: true });
});

// Taqdimot uchun: virtual foydalanuvchilar (botlar)
const BOT_NAMES = ['Aziz', 'Dilnoza', 'Jasur', 'Malika', 'Sardor', 'Nodira', 'Bekzod', 'Shahzoda', 'Otabek', 'Gulnoza', 'Rustam', 'Madina', 'Javohir', 'Zarina', 'Ulug\'bek'];
app.post('/api/admin/bots', requireAdmin, (req, res) => {
  const n = Math.min(40, Math.max(1, Number(req.body?.count) || 10));
  const center = req.body?.lat ? { lat: +req.body.lat, lng: +req.body.lng } : { lat: 41.3111, lng: 69.2797 };
  const R = db.settings.radiusKm;
  for (let i = 0; i < n; i++) {
    const d = Math.random() * R * 1.4, a = Math.random() * Math.PI * 2;
    const lat = center.lat + (d / 111) * Math.cos(a);
    const lng = center.lng + (d / (111 * Math.cos((center.lat * Math.PI) / 180))) * Math.sin(a);
    const id = uid('bot_');
    db.users[id] = { id, bot: true, name: BOT_NAMES[i % BOT_NAMES.length] + ' (demo)', provider: 'demo', phone: '', lat, lng, createdAt: Date.now(), lastSeen: Date.now() };
  }
  save(); pushAdmin(); broadcastPeople();
  res.json({ ok: true });
});
app.delete('/api/admin/bots', requireAdmin, (req, res) => {
  for (const [id, u] of Object.entries(db.users)) if (u.bot) delete db.users[id];
  save(); pushAdmin(); broadcastPeople();
  res.json({ ok: true });
});

// QR kod va APK yuklab olish
app.get('/api/qr', async (req, res) => {
  const text = String(req.query.text || '').slice(0, 300);
  res.type('image/svg+xml').send(await QRCode.toString(text || 'FVV', { type: 'svg', margin: 1, color: { dark: '#0b1020', light: '#ffffff' } }));
});
app.get('/download/apk', (req, res) => {
  const f = path.join(DOWNLOADS, 'FVV.apk');
  if (!fs.existsSync(f)) return res.status(404).send('APK hali joylanmagan: FVV.apk faylini "downloads" papkasiga qo\'ying.');
  res.download(f, 'FVV.apk');
});

app.get('/admin', (req, res) => res.sendFile(path.join(PUBLIC, 'admin.html')));

// ---------- Real-time (Socket.IO) ----------
const server = http.createServer(app);
const io = new Server({ cors: { origin: '*' }, pingInterval: 10000, pingTimeout: 8000 });
io.attach(server);

function socketsOf(userId) { return [...io.sockets.sockets.values()].filter((s) => s.data.userId === userId); }
function onlineUsers() {
  const ids = new Set([...io.sockets.sockets.values()].map((s) => s.data.userId).filter(Boolean));
  return [...ids].map((id) => db.users[id]).filter((u) => u && u.lat != null);
}
// Har bir foydalanuvchiga radiusdagi boshqa odamlar soni/joyi
function broadcastPeople() {
  const all = [...onlineUsers(), ...Object.values(db.users).filter((u) => u.bot)];
  for (const s of io.sockets.sockets.values()) {
    const me = db.users[s.data.userId];
    if (!me || me.lat == null) continue;
    const near = all.filter((u) => u.id !== me.id && distKm(me, u) <= db.settings.radiusKm * 2)
      .map((u) => ({ id: u.id, lat: +u.lat.toFixed(5), lng: +u.lng.toFixed(5), name: u.name.split(' ')[0] }));
    s.emit('people', near);
  }
}
let peopleTimer = null;
function schedulePeople() { if (!peopleTimer) peopleTimer = setTimeout(() => { peopleTimer = null; broadcastPeople(); }, 1500); }

function activeFor(user) {
  return db.incidents.filter((i) => i.status === 'active' &&
    (i.userId === user.id || (user.lat != null && distKm(i, user) <= db.settings.radiusKm))).map(incidentView);
}
function emitIncident(inc) {
  const v = incidentView(inc);
  for (const id of new Set([inc.userId, ...(inc.notified || [])])) for (const s of socketsOf(id)) s.emit('incident:update', v);
  pushAdmin();
}
function closeIncident(inc, by) {
  inc.status = 'resolved'; inc.resolvedAt = Date.now(); inc.resolvedBy = by;
  save(); emitIncident(inc);
}

io.on('connection', (socket) => {
  socket.on('auth', ({ token, admin } = {}, ack) => {
    if (admin && adminTokens.has(admin)) {
      socket.join('admins'); socket.data.admin = true;
      ack?.({ ok: true }); socket.emit('admin:state', adminState()); return;
    }
    const id = sessions.get(token);
    const u = id && db.users[id];
    if (!u || u.blocked) return ack?.({ ok: false });
    socket.data.userId = u.id;
    u.lastSeen = Date.now();
    ack?.({ ok: true, user: { ...publicUser(u), phone: u.phone, email: u.email }, incidents: activeFor(u), radiusKm: db.settings.radiusKm });
    pushAdmin();
  });

  socket.on('location', ({ lat, lng, acc } = {}) => {
    const u = db.users[socket.data.userId];
    if (!u || typeof lat !== 'number' || typeof lng !== 'number') return;
    u.lat = lat; u.lng = lng; u.acc = acc; u.lastSeen = Date.now();
    save(); schedulePeople();
    // Javob berayotgan bo'lsa — yong'in egasiga yangi joylashuv
    for (const inc of db.incidents) if (inc.status === 'active' && inc.responders?.[u.id]) emitIncident(inc);
    if (Math.random() < 0.2) pushAdmin();
  });

  socket.on('sos', ({ type, lat, lng, address } = {}, ack) => {
    const u = db.users[socket.data.userId];
    if (!u) return ack?.({ error: 'Avval tizimga kiring' });
    if (!TYPES[type]) return ack?.({ error: 'Noma\'lum tur' });
    if (typeof lat !== 'number' || typeof lng !== 'number') return ack?.({ error: 'Joylashuv aniqlanmadi' });
    // 30 soniyada bir martadan ko'p yuborishni cheklash
    const recent = db.incidents.find((i) => i.userId === u.id && i.status === 'active' && i.type === type && Date.now() - i.createdAt < 30000);
    if (recent) return ack?.({ ok: true, incident: incidentView(recent), duplicate: true });

    u.lat = lat; u.lng = lng;
    const inc = {
      id: uid('i_'), type, userId: u.id, lat, lng, address: String(address || '').slice(0, 200),
      createdAt: Date.now(), status: 'active', notified: [], responders: {}
    };
    const R = db.settings.radiusKm;
    const targets = onlineUsers().filter((x) => x.id !== u.id && distKm(inc, x) <= R);
    const bots = Object.values(db.users).filter((x) => x.bot && distKm(inc, x) <= R);
    inc.notified = [...targets, ...bots].map((x) => x.id);
    db.incidents.push(inc);
    save();
    const v = incidentView(inc);
    for (const t of targets) for (const s of socketsOf(t.id)) s.emit('alert', { ...v, distKm: +distKm(inc, t).toFixed(2) });
    io.to('admins').emit('admin:alert', v);
    pushAdmin();
    ack?.({ ok: true, incident: v });
    console.log(`[SIGNAL] ${TYPES[type].code} ${TYPES[type].name} — ${u.name} — ${inc.notified.length} kishiga yuborildi`);

    // Demo botlar: bir necha soniyada "yo'ldaman" deb javob beradi
    bots.forEach((b, i) => {
      if (Math.random() < 0.75) setTimeout(() => {
        if (inc.status !== 'active') return;
        inc.responders[b.id] = { status: 'coming', at: Date.now() };
        save(); emitIncident(inc);
      }, 2500 + i * 1500 + Math.random() * 2000);
    });
  });

  socket.on('respond', ({ incidentId, status } = {}, ack) => {
    const u = db.users[socket.data.userId];
    const inc = db.incidents.find((i) => i.id === incidentId);
    if (!u || !inc || inc.status !== 'active') return ack?.({ error: 'Signal yopilgan' });
    if (!['coming', 'decline', 'arrived'].includes(status)) return ack?.({ error: 'Xato' });
    inc.responders[u.id] = { status, at: Date.now() };
    if (!inc.notified.includes(u.id)) inc.notified.push(u.id);
    save(); emitIncident(inc);
    ack?.({ ok: true });
  });

  socket.on('resolve', ({ incidentId } = {}, ack) => {
    const inc = db.incidents.find((i) => i.id === incidentId);
    if (!inc || inc.userId !== socket.data.userId) return ack?.({ error: 'Ruxsat yo\'q' });
    closeIncident(inc, db.users[inc.userId]?.name || 'Egasi');
    ack?.({ ok: true });
  });

  socket.on('disconnect', () => { if (socket.data.userId) { schedulePeople(); pushAdmin(); } });
});

// ---------- Ishga tushirish ----------
let portTries = 0;
function startHttp() { server.listen(PORT, '0.0.0.0'); }
server.on('listening', () => {
  const ips = lanIps();
  console.log('\n  ███ FVV Favqulodda signal serveri ishga tushdi ███\n');
  console.log(`  Kompyuterda:      http://localhost:${PORT}`);
  console.log(`  Admin panel:      http://localhost:${PORT}/admin   (login: admin / parol: admin123)`);
  ips.forEach((ip) => console.log(`  Tarmoqda (LAN):   http://${ip}:${PORT}   <- APK'da shu manzilni kiriting`));
  console.log('\n  Oynani yopmang — server shu oyna ochiq turganda ishlaydi.\n');
  // Windows'da brauzerni avtomatik ochish
  if (process.platform === 'win32' && !process.env.FVV_NO_BROWSER) {
    require('child_process').exec(`start "" "http://localhost:${PORT}/admin"`);
    setTimeout(() => require('child_process').exec(`start "" "http://localhost:${PORT}"`), 800);
  }
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && portTries++ < 10) {
    console.log(`  ${PORT}-port band, ${PORT + 1}-portni sinab ko'ramiz...`);
    PORT += 1; setTimeout(startHttp, 200); return;
  }
  fatal('Serverni ishga tushirib bo\'lmadi: ' + e.message);
});
startHttp();

// Xato bo'lsa oyna darhol yopilib ketmasin
function fatal(msg) {
  console.log('\n  XATO: ' + msg + '\n  Oynani yopish uchun Enter bosing...');
  try { process.stdin.resume(); process.stdin.once('data', () => process.exit(1)); } catch { setTimeout(() => process.exit(1), 60000); }
}

// Telefon brauzerida joylashuv ishlashi uchun HTTPS (o'z-o'zidan imzolangan sertifikat)
try {
  const selfsigned = require('selfsigned');
  const certFile = path.join(DATA_DIR, 'cert.json');
  let pems;
  try { pems = JSON.parse(fs.readFileSync(certFile, 'utf8')); } catch {
    pems = selfsigned.generate([{ name: 'commonName', value: 'fvv.local' }], { days: 3650, keySize: 2048, algorithm: 'sha256' });
    fs.writeFileSync(certFile, JSON.stringify({ private: pems.private, cert: pems.cert }));
  }
  const sserver = https.createServer({ key: pems.private, cert: pems.cert }, app);
  io.attach(sserver);
  sserver.on('error', (e) => console.log('  HTTPS ishga tushmadi (muhim emas):', e.code || e.message));
  sserver.listen(HTTPS_PORT, '0.0.0.0', () => {
    lanIps().forEach((ip) => console.log(`  Telefon brauzeri (HTTPS): https://${ip}:${HTTPS_PORT}  (ogohlantirishda "Davom etish"ni bosing)`));
  });
} catch (e) { console.log('  HTTPS o\'chirilgan:', e.message); }

process.on('uncaughtException', (e) => console.error('Xato:', e.message));
