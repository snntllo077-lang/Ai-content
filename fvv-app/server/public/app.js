/* FVV — foydalanuvchi ilovasi (sayt va APK uchun umumiy kod) */
(() => {
  const $ = (s) => document.querySelector(s);
  const Cap = window.Capacitor;
  const IS_APP = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const P = {};
  if (IS_APP && Cap.registerPlugin) ['Geolocation', 'Haptics', 'LocalNotifications'].forEach((n) => { try { P[n] = Cap.registerPlugin(n); } catch {} });
  const TYPES = {
    fire: { code: '101', name: "Yong'in", icon: '🔥', color: '#ff453a', text: "YONG'IN!" },
    police: { code: '102', name: 'Politsiya', icon: '🚓', color: '#0a84ff', text: 'POLITSIYA KERAK!' },
    ambulance: { code: '103', name: 'Tez yordam', icon: '🚑', color: '#30d158', text: 'TEZ YORDAM KERAK!' }
  };
  const UZ_BOUNDS = L.latLngBounds([36.4, 55.0], [46.2, 74.2]);   // O'zbekiston chegarasi (zaxira bilan)

  // ---------- Holat ----------
  let API = IS_APP ? (localStorage.fvvServer || '') : location.origin;
  let token = localStorage.fvvToken || '';
  let me = null, socket = null, config = { radiusKm: 4, googleClientId: '' };
  let myPos = null, manualPos = false, pickMode = false;
  const incidents = new Map();      // id -> incident
  const incMarkers = new Map(), respMarkers = new Map(), peopleMarkers = new Map();
  let myActiveId = null, lastGeocode = null, alertShowing = null;

  // ---------- Xarita ----------
  const map = L.map('map', { zoomControl: false, maxBounds: UZ_BOUNDS, maxBoundsViscosity: 0.8, minZoom: 6, worldCopyJump: false })
    .setView([41.3111, 69.2797], 12);
  const OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const layers = {
    dark: L.tileLayer(OSM, { maxZoom: 19, className: 'tiles-dark', attribution: '© OpenStreetMap' }),
    light: L.tileLayer(OSM, { maxZoom: 19, attribution: '© OpenStreetMap' }),
    sat: L.layerGroup([L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '© Esri' }),
      L.tileLayer(ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 })])
  };
  // OSM ishlamasa — Esri ko'cha xaritasiga avtomatik o'tish
  let tileErr = 0;
  [layers.dark, layers.light].forEach((l) => l.on('tileerror', () => { if (++tileErr === 6) { l.setUrl(ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}'); } }));
  const layerOrder = ['dark', 'light', 'sat'];
  let layerIdx = layerOrder.indexOf(localStorage.fvvLayer || 'dark'); if (layerIdx < 0) layerIdx = 0;
  layers[layerOrder[layerIdx]].addTo(map);
  $('#btnLayer').onclick = () => {
    map.removeLayer(layers[layerOrder[layerIdx]]);
    layerIdx = (layerIdx + 1) % layerOrder.length;
    layers[layerOrder[layerIdx]].addTo(map);
    localStorage.fvvLayer = layerOrder[layerIdx];
    toast(['🌙 Qorong\'i xarita', '☀️ Yorug\' xarita', '🛰️ Sun\'iy yo\'ldosh'][layerIdx]);
  };

  const meMarker = L.marker([0, 0], { icon: L.divIcon({ className: '', html: '<div class="me-marker"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }), zIndexOffset: 1000 });
  const radiusCircle = L.circle([0, 0], { radius: 4000, color: '#0a84ff', weight: 1.5, opacity: .7, fillColor: '#0a84ff', fillOpacity: .07, dashArray: '6 6', interactive: false });

  // ---------- Yordamchilar ----------
  function toast(msg, ms = 3200) {
    const el = document.createElement('div');
    el.className = 'toast glass glass-strong';
    el.innerHTML = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = 0; setTimeout(() => el.remove(), 300); }, ms);
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function distKm(a, b) {
    const R = 6371, t = (x) => (x * Math.PI) / 180;
    const h = Math.sin(t(b.lat - a.lat) / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(t(b.lng - a.lng) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const fmtDist = (km) => (km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1) + ' km');
  const ago = (t) => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? s + ' soniya oldin' : s < 3600 ? Math.round(s / 60) + ' daqiqa oldin' : new Date(t).toLocaleTimeString('uz'); };
  async function api(path, body, method) {
    const r = await fetch(API + path, {
      method: method || (body ? 'POST' : 'GET'),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: body ? JSON.stringify(body) : undefined
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Server xatosi (' + r.status + ')');
    return j;
  }
  async function vibrate(pattern) {
    try { if (P.Haptics) await P.Haptics.vibrate({ duration: Array.isArray(pattern) ? pattern[0] : pattern }); else navigator.vibrate?.(pattern); } catch {}
  }

  // ---------- Ovoz (sirena) ----------
  let actx = null, sirenNodes = null;
  function audio() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
  document.addEventListener('pointerdown', () => { try { audio(); } catch {} }, { once: true });
  function beep(f = 880, d = 0.12) {
    try { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(.25, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d);
      o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d); } catch {}
  }
  function sirenStart() {
    try {
      const a = audio(); if (sirenNodes) return;
      const o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), g = a.createGain();
      o.type = 'sawtooth'; o.frequency.value = 850; lfo.frequency.value = 0.9; lg.gain.value = 350; g.gain.value = 0.18;
      lfo.connect(lg).connect(o.frequency); o.connect(g).connect(a.destination); o.start(); lfo.start();
      sirenNodes = { o, lfo, g };
    } catch {}
  }
  function sirenStop() { if (sirenNodes) { try { sirenNodes.o.stop(); sirenNodes.lfo.stop(); } catch {} sirenNodes = null; } }

  // ---------- Joylashuv ----------
  function setLoc(state, text) {
    $('#locDot').className = 'dot ' + (state === 'ok' ? '' : state);
    $('#locText').textContent = text;
  }
  function onPosition(lat, lng, acc, fromManual) {
    if (manualPos && !fromManual) return;
    const first = !myPos;
    myPos = { lat, lng, acc };
    meMarker.setLatLng([lat, lng]).addTo(map);
    radiusCircle.setLatLng([lat, lng]).setRadius(config.radiusKm * 1000).addTo(map);
    if (first || fromManual) map.setView([lat, lng], 14);
    if (!UZ_BOUNDS.contains([lat, lng])) setLoc('err', 'Siz O\'zbekiston hududidan tashqaridasiz');
    socket?.connected && socket.emit('location', { lat, lng, acc });
    if (!lastGeocode || distKm(lastGeocode, myPos) > 0.25) { lastGeocode = { lat, lng }; reverseGeocode(lat, lng).then((a) => { myPos.address = a; setLoc('ok', a || `${lat.toFixed(5)}, ${lng.toFixed(5)}`); }); }
  }
  async function reverseGeocode(lat, lng) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=uz&lat=${lat}&lon=${lng}`);
      const j = await r.json();
      const a = j.address || {};
      const parts = [a.road && (a.road + (a.house_number ? ' ' + a.house_number : '')), a.neighbourhood || a.suburb || a.quarter, a.city || a.town || a.village || a.county, a.state].filter(Boolean);
      return parts.slice(0, 3).join(', ') || j.display_name || '';
    } catch { return ''; }
  }
  async function startGeo() {
    setLoc('wait', 'Joylashuvga ruxsat so\'ralmoqda…');
    if (IS_APP && P.Geolocation) {
      try {
        const perm = await P.Geolocation.requestPermissions();
        if (perm.location === 'denied') throw new Error('denied');
        const p = await P.Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
        onPosition(p.coords.latitude, p.coords.longitude, p.coords.accuracy);
        await P.Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 20000 }, (p, err) => {
          if (p) onPosition(p.coords.latitude, p.coords.longitude, p.coords.accuracy);
        });
      } catch (e) { geoFail(e.message === 'denied' ? 1 : 2); }
      return;
    }
    if (!navigator.geolocation) return geoFail(2);
    if (!window.isSecureContext) return geoFail(3);
    navigator.geolocation.watchPosition(
      (p) => onPosition(p.coords.latitude, p.coords.longitude, p.coords.accuracy),
      (e) => geoFail(e.code), { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }
  function geoFail(code) {
    if (myPos) return;
    const msg = code === 1 ? 'Joylashuvga ruxsat berilmadi' : code === 3 ? 'Brauzer HTTP da joylashuvni bermaydi' : 'Joylashuv aniqlanmadi';
    setLoc('err', msg + ' — 📍 bilan qo\'lda belgilang');
    toast('📍 ' + msg + '. O\'ng tomondagi <b>📍</b> tugmasi orqali joyingizni xaritada belgilang.', 6000);
  }
  $('#btnCenter').onclick = () => myPos ? map.flyTo([myPos.lat, myPos.lng], 15) : startGeo();
  $('#btnPick').onclick = () => { pickMode = !pickMode; $('#pickBanner').classList.toggle('hidden', !pickMode); };
  map.on('click', (e) => {
    if (!pickMode) return;
    pickMode = false; manualPos = true; $('#pickBanner').classList.add('hidden');
    lastGeocode = null;
    onPosition(e.latlng.lat, e.latlng.lng, 10, true);
    toast('📍 Joylashuv qo\'lda belgilandi');
  });

  // ---------- SOS tugmalari (2 soniya bosib turish) ----------
  const HOLD_MS = 2000, CIRC = 226;
  document.querySelectorAll('.sos').forEach((btn) => {
    const fg = btn.querySelector('.fg');
    let start = 0, raf = 0, lastTick = 0;
    const reset = () => { cancelAnimationFrame(raf); start = 0; btn.classList.remove('holding'); fg.style.transition = 'stroke-dashoffset .25s'; fg.style.strokeDashoffset = CIRC; };
    const tick = (t) => {
      if (!start) return;
      const p = Math.min(1, (t - start) / HOLD_MS);
      fg.style.strokeDashoffset = CIRC * (1 - p);
      const sec = Math.floor(p * 4);
      if (sec !== lastTick) { lastTick = sec; vibrate(25); beep(600 + sec * 150, .06); }
      if (p >= 1) { reset(); fire(btn.dataset.type); return; }
      raf = requestAnimationFrame(tick);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); btn.setPointerCapture?.(e.pointerId);
      fg.style.transition = 'none'; start = performance.now(); lastTick = -1; btn.classList.add('holding');
      raf = requestAnimationFrame(tick);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => btn.addEventListener(ev, () => { if (start) { reset(); toast('Signal yuborish uchun tugmani <b>2 soniya</b> ushlab turing', 2000); } }));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  async function fire(type) {
    vibrate([400]); beep(1200, .3);
    if (!myPos) { toast('⚠️ Avval joylashuvingiz aniqlanishi kerak (📍 tugmasi bilan belgilang)', 5000); return; }
    if (!socket?.connected) { toast('⚠️ Server bilan aloqa yo\'q', 4000); return; }
    const address = myPos.address || await reverseGeocode(myPos.lat, myPos.lng);
    socket.emit('sos', { type, lat: myPos.lat, lng: myPos.lng, address }, (res) => {
      if (res?.error) return toast('⚠️ ' + res.error, 4000);
      const inc = res.incident;
      myActiveId = inc.id;
      upsertIncident(inc);
      renderActive();
      map.flyTo([inc.lat, inc.lng], 14);
      toast(`${TYPES[type].icon} Signal yuborildi! <b>${inc.notifiedCount}</b> kishiga xabar berildi`, 5000);
    });
  }

  // ---------- Signallar xaritada ----------
  function incIcon(inc) {
    return L.divIcon({ className: '', iconSize: [46, 46], iconAnchor: [23, 23],
      html: `<div class="inc-marker ${inc.type} ${inc.status === 'resolved' ? 'resolved' : ''}"><div class="p"></div><div class="i">${TYPES[inc.type].icon}</div></div>` });
  }
  function upsertIncident(inc) {
    incidents.set(inc.id, inc);
    let m = incMarkers.get(inc.id);
    if (inc.status !== 'active' && inc.id !== myActiveId) { m && map.removeLayer(m); incMarkers.delete(inc.id); clearResponders(inc.id); return; }
    if (!m) { m = L.marker([inc.lat, inc.lng], { icon: incIcon(inc), zIndexOffset: 1100 }).addTo(map); incMarkers.set(inc.id, m); m.on('click', () => showIncidentPopup(inc.id)); }
    else m.setIcon(incIcon(inc));
    // Yordamga kelayotganlar
    const keep = new Set();
    for (const r of inc.responders || []) {
      if (r.status !== 'coming' || r.lat == null) continue;
      const key = inc.id + r.id; keep.add(key);
      let rm = respMarkers.get(key);
      if (!rm) { rm = L.marker([r.lat, r.lng], { icon: L.divIcon({ className: '', html: '<div class="resp-marker">🏃</div>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).bindTooltip(esc(r.name)).addTo(map); respMarkers.set(key, rm); }
      else rm.setLatLng([r.lat, r.lng]);
    }
    for (const [k, rm] of respMarkers) if (k.startsWith(inc.id) && !keep.has(k)) { map.removeLayer(rm); respMarkers.delete(k); }
  }
  function clearResponders(id) { for (const [k, rm] of respMarkers) if (k.startsWith(id)) { map.removeLayer(rm); respMarkers.delete(k); } }
  function showIncidentPopup(id) {
    const inc = incidents.get(id); if (!inc) return;
    const t = TYPES[inc.type];
    const d = myPos ? fmtDist(distKm(myPos, inc)) : '';
    L.popup().setLatLng([inc.lat, inc.lng]).setContent(
      `<b>${t.icon} ${t.code} · ${t.name}</b><br>${esc(inc.address || '')}<br><small>${esc(inc.user?.name || '')} · ${ago(inc.createdAt)} ${d ? '· ' + d : ''}</small>` +
      (inc.userId !== me?.id && inc.status === 'active' ? `<br><button class="btn green" style="margin-top:8px;padding:8px 12px" onclick="fvvRespond('${inc.id}','coming')">Yordamga boraman</button>` : '')
    ).openOn(map);
  }

  // ---------- Mening faol signalim ----------
  function renderActive() {
    const inc = incidents.get(myActiveId);
    const card = $('#activeCard');
    if (!inc) { card.classList.add('hidden'); $('#sheet').classList.remove('hidden'); return; }
    const t = TYPES[inc.type];
    const coming = (inc.responders || []).filter((r) => r.status === 'coming' || r.status === 'arrived');
    const resolved = inc.status !== 'active';
    $('#sheet').classList.add('hidden');
    card.classList.remove('hidden');
    card.innerHTML = `
      <div class="head"><div class="badge ${inc.type}">${t.icon}</div>
        <div style="flex:1;min-width:0"><h2>${t.code} · ${t.name} ${resolved ? '<span class="pill gray">Yopilgan</span>' : '<span class="pill red">Faol</span>'}</h2>
        <div class="sub">${esc(inc.address || `${inc.lat.toFixed(5)}, ${inc.lng.toFixed(5)}`)}</div></div></div>
      <div class="stats3">
        <div class="stat"><b>${inc.notifiedCount}</b><span>xabardor qilindi</span></div>
        <div class="stat"><b style="color:#7ef0a0">${coming.length}</b><span>yordamga kelmoqda</span></div>
        <div class="stat"><b>${config.radiusKm}</b><span>km radius</span></div>
      </div>
      ${coming.length ? `<div class="list">${coming.map((r) => `<div class="li"><span>🏃</span><div class="grow"><b>${esc(r.name)}</b><br><small>${r.distKm != null ? fmtDist(r.distKm) + ' uzoqlikda' : ''}</small></div><span class="pill">${r.status === 'arrived' ? 'Yetib keldi' : 'Yo\'lda'}</span></div>`).join('')}</div>`
        : (resolved ? '' : '<div class="li" style="margin-bottom:12px"><span>📡</span><div class="grow">Atrofdagilar javobini kutyapmiz…</div></div>')}
      <div class="btn-row">
        <a class="btn red" href="tel:${t.code}">📞 ${t.code} ga qo'ng'iroq</a>
        ${resolved ? '<button class="btn" id="btnCloseCard">Yopish</button>' : '<button class="btn green" id="btnResolve">✓ Xavf bartaraf</button>'}
      </div>`;
    $('#btnResolve') && ($('#btnResolve').onclick = () => socket.emit('resolve', { incidentId: inc.id }, (r) => r?.error ? toast(r.error) : toast('✅ Signal yopildi. Rahmat!')));
    $('#btnCloseCard') && ($('#btnCloseCard').onclick = () => { const m = incMarkers.get(inc.id); m && map.removeLayer(m); incMarkers.delete(inc.id); clearResponders(inc.id); myActiveId = null; renderActive(); });
  }

  // ---------- Kiruvchi signal ----------
  function showAlert(inc) {
    if (alertShowing) alertShowing.remove();
    const t = TYPES[inc.type];
    const d = inc.distKm != null ? inc.distKm : (myPos ? distKm(myPos, inc) : null);
    const el = document.createElement('div');
    el.className = 'alert-overlay ' + inc.type;
    el.innerHTML = `
      <div class="alert-box glass glass-strong">
        <div class="big badge ${inc.type}">${t.icon}</div>
        <h1>${t.text}</h1>
        <div class="sub" style="color:var(--muted)">${t.code} · Yaqiningizda yordam kerak</div>
        ${d != null ? `<div class="dist">${fmtDist(d)}</div>` : ''}
        <div class="addr">📍 ${esc(inc.address || 'Manzil aniqlanmoqda')}</div>
        <div class="who"><div class="avatar" style="width:34px;height:34px;font-size:14px">${inc.user?.picture ? `<img src="${esc(inc.user.picture)}" style="width:100%;height:100%">` : esc((inc.user?.name || '?')[0])}</div>
          <div style="text-align:left"><b>${esc(inc.user?.name || 'Foydalanuvchi')}</b><br><small style="color:var(--muted)">${ago(inc.createdAt)}</small></div></div>
        <div style="display:grid;gap:8px">
          <button class="btn green block" data-a="coming">🏃 Yordamga boraman</button>
          <div class="btn-row">
            <button class="btn" data-a="map">🗺️ Xaritada</button>
            ${inc.phone ? `<a class="btn" href="tel:${esc(inc.phone)}">📞 Qo'ng'iroq</a>` : `<a class="btn" href="tel:${t.code}">📞 ${t.code}</a>`}
          </div>
          <button class="btn block" data-a="decline" style="background:transparent">Bora olmayman</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    alertShowing = el;
    sirenStart(); vibrate([1000]);
    const vib = setInterval(() => vibrate([600]), 1500);
    const close = () => { clearInterval(vib); sirenStop(); el.remove(); alertShowing = null; };
    el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'coming' || a === 'decline') window.fvvRespond(inc.id, a);
      if (a === 'coming' || a === 'map') { map.flyTo([inc.lat, inc.lng], 15); if (myPos) L.polyline([[myPos.lat, myPos.lng], [inc.lat, inc.lng]], { color: t.color, weight: 4, dashArray: '8 8' }).addTo(map); }
      close();
    });
    // Tizim bildirishnomasi (ilova orqa fonda bo'lsa)
    notify(`${t.icon} ${t.text}`, `${d != null ? fmtDist(d) + ' uzoqlikda · ' : ''}${inc.address || ''}`);
  }
  window.fvvRespond = (id, status) => socket.emit('respond', { incidentId: id, status }, (r) => {
    if (r?.error) return toast('⚠️ ' + r.error);
    toast(status === 'coming' ? '🙏 Rahmat! Signal egasiga yo\'lda ekaningiz bildirildi' : 'Javobingiz qabul qilindi');
    map.closePopup();
  });
  async function notify(title, body) {
    try {
      if (IS_APP && P.LocalNotifications) {
        await P.LocalNotifications.schedule({ notifications: [{ id: Date.now() % 2147483647, title, body, sound: null }] });
      } else if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification(title, { body, icon: 'icon.svg' });
    } catch {}
  }

  // ---------- Socket ----------
  function connect() {
    socket?.disconnect();
    socket = io(API, { transports: ['websocket', 'polling'], reconnectionDelay: 1500 });
    socket.on('connect', () => {
      $('#netState').textContent = 'Serverga ulandi · onlayn';
      socket.emit('auth', { token }, (res) => {
        if (!res?.ok) { logout('Sessiya tugadi, qayta kiring'); return; }
        me = res.user; config.radiusKm = res.radiusKm; applyConfig();
        renderMe();
        res.incidents.forEach((i) => { upsertIncident(i); if (i.userId === me.id && i.status === 'active') myActiveId = i.id; });
        renderActive();
        if (myPos) socket.emit('location', { lat: myPos.lat, lng: myPos.lng, acc: myPos.acc });
      });
    });
    socket.on('disconnect', () => { $('#netState').textContent = '⚠️ Server bilan aloqa uzildi…'; });
    socket.on('connect_error', () => { $('#netState').textContent = '⚠️ Serverga ulanib bo\'lmadi'; });
    socket.on('alert', (inc) => { upsertIncident(inc); showAlert(inc); });
    socket.on('incident:update', (inc) => {
      const prev = incidents.get(inc.id);
      upsertIncident(inc);
      if (inc.id === myActiveId) {
        const before = (prev?.responders || []).filter((r) => r.status === 'coming').length;
        const now = (inc.responders || []).filter((r) => r.status === 'coming').length;
        if (now > before) { const r = inc.responders.filter((x) => x.status === 'coming').pop(); toast(`🏃 <b>${esc(r.name)}</b> yordamga kelmoqda!`); beep(988, .15); vibrate(80); }
        renderActive();
      } else if (inc.status !== 'active' && alertShowing) { /* yopilgan */ }
    });
    socket.on('people', (list) => {
      const keep = new Set(list.map((p) => p.id));
      for (const [id, m] of peopleMarkers) if (!keep.has(id)) { map.removeLayer(m); peopleMarkers.delete(id); }
      list.forEach((p) => {
        let m = peopleMarkers.get(p.id);
        if (!m) { m = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: '<div class="person-marker"></div>', iconSize: [14, 14], iconAnchor: [7, 7] }) }).bindTooltip(esc(p.name)).addTo(map); peopleMarkers.set(p.id, m); }
        else m.setLatLng([p.lat, p.lng]);
      });
      $('#netState').textContent = `Onlayn · atrofda ${list.filter((p) => myPos && distKm(myPos, p) <= config.radiusKm).length} kishi`;
    });
    socket.on('broadcast', (b) => { toast('📢 <b>FVV xabari:</b> ' + esc(b.text), 9000); beep(700, .2); notify('📢 FVV xabari', b.text); });
    socket.on('config', (c) => { Object.assign(config, c); applyConfig(); });
    socket.on('blocked', () => logout('Hisobingiz bloklandi'));
  }
  function applyConfig() {
    $('#radiusTxt').textContent = config.radiusKm;
    radiusCircle.setRadius(config.radiusKm * 1000);
  }

  // ---------- Profil menyusi ----------
  function renderMe() {
    const b = $('#btnMe');
    b.innerHTML = me?.picture ? `<img src="${esc(me.picture)}" style="width:100%;height:100%;object-fit:cover">` : esc((me?.name || '?')[0].toUpperCase());
  }
  $('#btnMe').onclick = () => {
    if (!me) return;
    const bd = document.createElement('div');
    bd.className = 'backdrop';
    bd.innerHTML = `<div class="menu glass glass-strong">
      <div class="mh">${$('#btnMe').outerHTML.replace('id="btnMe"', '')}<div><b>${esc(me.name)}</b><br><small style="color:var(--muted)">${esc(me.email || me.phone || '')} · ${me.provider === 'google' ? 'Google' : 'Telefon'}</small></div></div>
      <button class="mi" data-a="phone">📞 Telefon raqamni o'zgartirish</button>
      <button class="mi" data-a="notif">🔔 Bildirishnomalarga ruxsat</button>
      ${IS_APP ? '<button class="mi" data-a="server">🖥️ Server manzilini o\'zgartirish</button>' : '<a class="mi" href="admin" style="color:inherit;text-decoration:none">🛡️ Admin panel</a>'}
      <button class="mi" data-a="out" style="color:#ff9a92">↩︎ Chiqish</button>
      <button class="mi" data-a="x" style="justify-content:center;color:var(--muted)">Bekor qilish</button></div>`;
    document.body.appendChild(bd);
    bd.onclick = async (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (e.target === bd || a) bd.remove();
      if (a === 'out') logout();
      if (a === 'server') { localStorage.removeItem('fvvServer'); logout(); }
      if (a === 'notif') { if (IS_APP && P.LocalNotifications) await P.LocalNotifications.requestPermissions(); else await Notification?.requestPermission?.(); toast('🔔 Tayyor'); }
      if (a === 'phone') { const p = prompt('Telefon raqamingiz', me.phone || '+998'); if (p) { await api('/api/me/phone', { phone: p }); me.phone = p; toast('Saqlandi'); } }
    };
  };

  // ---------- Kirish / chiqish ----------
  function logout(msg) {
    localStorage.removeItem('fvvToken'); token = ''; me = null;
    socket?.disconnect();
    showAuth(); if (msg) $('#authErr').textContent = msg;
  }
  function normServer(v) {
    v = v.trim(); if (!v) return '';
    if (!/^https?:\/\//.test(v)) v = 'http://' + v;
    if (!/:\d+/.test(v.replace(/^https?:\/\//, ''))) v += ':3000';
    return v.replace(/\/+$/, '');
  }
  async function ensureServer() {
    if (!IS_APP) return true;
    const v = normServer($('#serverUrl').value);
    if (!v) { $('#authErr').textContent = 'Server manzilini kiriting'; return false; }
    API = v; localStorage.fvvServer = v;
    try { config = { ...config, ...(await api('/api/config')) }; return true; }
    catch { $('#authErr').textContent = 'Serverga ulanib bo\'lmadi. Telefon va kompyuter bitta Wi-Fi tarmog\'ida ekanini tekshiring.'; return false; }
  }
  async function afterLogin(res) {
    token = res.token; localStorage.fvvToken = token; me = res.user;
    $('#auth').classList.add('hidden');
    renderMe(); connect(); startGeo();
    toast(`👋 Xush kelibsiz, <b>${esc(me.name)}</b>!`);
    if (IS_APP && P.LocalNotifications) P.LocalNotifications.requestPermissions().catch(() => {});
    else if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
  }
  $('#btnPhone').onclick = async () => {
    $('#authErr').textContent = '';
    if (!(await ensureServer())) return;
    try { afterLogin(await api('/api/auth/phone', { name: $('#inName').value, phone: $('#inPhone').value })); }
    catch (e) { $('#authErr').textContent = e.message; }
  };
  $('#gFallback').onclick = async () => {
    if (IS_APP) { $('#authErr').textContent = 'Google orqali kirish kompyuterdagi sayt versiyasida ishlaydi. Ilovada telefon raqam bilan kiring.'; return; }
    $('#authErr').textContent = config.googleClientId
      ? 'Google kirish faqat http://localhost yoki HTTPS domen orqali ishlaydi.'
      : 'Google kirish hali sozlanmagan: Admin panel → Sozlamalar → Google Client ID kiriting.';
  };
  function initGoogle() {
    if (IS_APP || !config.googleClientId) return;
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => {
      try {
        google.accounts.id.initialize({
          client_id: config.googleClientId,
          callback: async (r) => {
            try { afterLogin(await api('/api/auth/google', { credential: r.credential })); }
            catch (e) { $('#authErr').textContent = e.message; }
          }
        });
        google.accounts.id.renderButton($('#gsi'), { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: 340, locale: 'uz' });
        $('#gFallback').classList.add('hidden');
      } catch {}
    };
    document.head.appendChild(s);
  }
  function showAuth() {
    $('#auth').classList.remove('hidden');
    if (IS_APP) { $('#serverBox').classList.remove('hidden'); $('#serverUrl').value = (localStorage.fvvServer || '').replace(/^http:\/\//, ''); }
  }
  $('#inPhone').addEventListener('keydown', (e) => e.key === 'Enter' && $('#btnPhone').click());

  // APK yuklab olish
  $('#btnDownload').onclick = () => {
    if (IS_APP) return toast('Siz allaqachon ilovadasiz ✅');
    const lan = (config.lan || [])[0] || location.origin;
    const bd = document.createElement('div');
    bd.className = 'backdrop';
    bd.style.alignItems = 'center';
    bd.innerHTML = `<div class="menu glass glass-strong" style="padding:20px;text-align:center">
      <h3 style="margin:0 0 6px">📱 Android ilovani yuklab olish</h3>
      <p style="color:var(--muted);font-size:13px;margin:0 0 14px">Telefon kamerasi bilan QR kodni skanerlang (bir xil Wi-Fi tarmog'ida)</p>
      <img src="${API}/api/qr?text=${encodeURIComponent(lan + '/download/apk')}" style="width:200px;height:200px;border-radius:16px;background:#fff;padding:8px">
      <p style="font-size:13px;margin:12px 0"><b>${esc(lan)}/download/apk</b></p>
      <a class="btn primary block" href="${API}/download/apk">⬇️ FVV.apk yuklab olish</a>
      <p class="note">Ilovaga kirishda server manzili: <b>${esc(lan.replace('http://', ''))}</b></p></div>`;
    document.body.appendChild(bd);
    bd.onclick = (e) => { if (e.target === bd) bd.remove(); };
  };

  // ---------- Boshlash ----------
  (async () => {
    if (IS_APP) { document.body.classList.add('native'); $('#btnDownload').classList.add('hidden'); }
    if (API) { try { config = { ...config, ...(await api('/api/config')) }; } catch {} }
    applyConfig(); initGoogle();
    if (token && API) {
      try { const r = await api('/api/me'); afterLogin({ token, user: r.user }); return; } catch {}
    }
    showAuth();
  })();
})();
