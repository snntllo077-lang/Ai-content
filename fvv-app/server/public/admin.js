/* FVV — Admin panel */
(() => {
  const $ = (s) => document.querySelector(s);
  const T = {
    fire: { code: '101', name: "Yong'in", icon: '🔥', color: '#ff453a' },
    police: { code: '102', name: 'Politsiya', icon: '🚓', color: '#0a84ff' },
    ambulance: { code: '103', name: 'Tez yordam', icon: '🚑', color: '#30d158' }
  };
  const TABS = [['dash', '🏠', 'Bosh sahifa'], ['inc', '🚨', 'Signallar'], ['users', '👥', 'Foydalanuvchilar'], ['bc', '📢', 'Xabar yuborish'], ['conn', '📶', 'Ulanish / APK'], ['set', '⚙️', 'Sozlamalar']];
  let token = sessionStorage.fvvAdmin || '';
  let S = null, socket = null, incFilter = 'all', map = null, fitted = false;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const time = (t) => t ? new Date(t).toLocaleString('uz', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—';
  function toast(m, ms = 3500) { const el = document.createElement('div'); el.className = 'toast glass glass-strong'; el.innerHTML = m; $('#toasts').appendChild(el); setTimeout(() => el.remove(), ms); }
  async function api(p, body, method) {
    const r = await fetch(p, { method: method || (body ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && p !== '/api/admin/login') { logout(); throw new Error('Qayta kiring'); }
    if (!r.ok) throw new Error(j.error || 'Xato');
    return j;
  }
  let actx;
  function alarm() { try { actx = actx || new AudioContext(); [0, .25, .5].forEach((d) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880 + d * 400; g.gain.setValueAtTime(.2, actx.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + d + .2); o.connect(g).connect(actx.destination); o.start(actx.currentTime + d); o.stop(actx.currentTime + d + .2); }); } catch {} }

  // Navigatsiya
  const navHtml = TABS.map(([k, i, n]) => `<button class="nav" data-t="${k}">${i} ${n}${k === 'inc' ? '<span class="cnt hidden" data-cnt></span>' : ''}</button>`).join('');
  $('#navs').innerHTML = navHtml; $('#mnavs').innerHTML = navHtml;
  function go(t) {
    document.querySelectorAll('.nav[data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    document.querySelectorAll('.tab').forEach((s) => s.classList.toggle('on', s.dataset.tab === t));
    $('#title').textContent = TABS.find((x) => x[0] === t)[2];
    if (t === 'dash') setTimeout(() => map?.invalidateSize(), 50);
    location.hash = t;
  }
  document.querySelectorAll('.nav[data-t]').forEach((b) => b.onclick = () => go(b.dataset.t));
  setInterval(() => $('#clock').textContent = new Date().toLocaleString('uz'), 1000);

  // Kirish
  $('#lbtn').onclick = async () => {
    try {
      const r = await api('/api/admin/login', { user: $('#lu').value, pass: $('#lp').value });
      token = r.token; sessionStorage.fvvAdmin = token; start();
      if (r.defaultPass) toast('⚠️ Standart parol ishlatilmoqda — Sozlamalarda o\'zgartiring', 6000);
    } catch (e) { $('#lerr').textContent = e.message; }
  };
  $('#lp').onkeydown = (e) => e.key === 'Enter' && $('#lbtn').click();
  function logout() { sessionStorage.removeItem('fvvAdmin'); token = ''; socket?.disconnect(); $('#app').classList.add('hidden'); $('#login').classList.remove('hidden'); }
  $('#logout').onclick = logout;

  // Xarita
  const markers = L.layerGroup(), userLayer = L.layerGroup();
  function initMap() {
    if (map) return;
    map = L.map('amap', { maxBounds: L.latLngBounds([36.4, 55.0], [46.2, 74.2]), minZoom: 5, zoomControl: true }).setView([41.38, 64.5], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'tiles-dark', attribution: '© OpenStreetMap' }).addTo(map);
    markers.addTo(map); userLayer.addTo(map);
    $('#fitAll').onclick = () => fit(true);
  }
  function fit(force) {
    const pts = [...S.incidents.filter((i) => i.status === 'active').map((i) => [i.lat, i.lng]), ...S.users.filter((u) => u.lat).map((u) => [u.lat, u.lng])];
    if (pts.length && (force || !fitted)) { map.fitBounds(pts, { padding: [40, 40], maxZoom: 14 }); fitted = true; }
    else if (force) map.setView([41.38, 64.5], 6);
  }
  function drawMap() {
    markers.clearLayers(); userLayer.clearLayers();
    S.users.filter((u) => u.lat != null).forEach((u) => {
      L.circleMarker([u.lat, u.lng], { radius: 6, color: '#fff', weight: 2, fillColor: u.online ? (u.bot ? '#bf5af2' : '#64d2ff') : '#8e8e93', fillOpacity: 1 })
        .bindTooltip(`${esc(u.name)}${u.online ? ' · onlayn' : ''}`).addTo(userLayer);
    });
    S.incidents.filter((i) => i.status === 'active').forEach((i) => {
      const t = T[i.type];
      L.circle([i.lat, i.lng], { radius: S.settings.radiusKm * 1000, color: t.color, weight: 1, fillOpacity: .06, dashArray: '5 5' }).addTo(markers);
      L.marker([i.lat, i.lng], { icon: L.divIcon({ className: '', iconSize: [46, 46], iconAnchor: [23, 23], html: `<div class="inc-marker ${i.type}"><div class="p"></div><div class="i">${t.icon}</div></div>` }) })
        .bindPopup(`<b>${t.icon} ${t.code} · ${t.name}</b><br>${esc(i.address)}<br><small>${esc(i.user?.name)} ${esc(i.phone)} · ${time(i.createdAt)}</small><br>Xabardor: ${i.notifiedCount} · Kelmoqda: ${i.responders.filter((r) => r.status === 'coming').length}<br><button class="sbtn green" style="margin-top:8px" onclick="fvvResolve('${i.id}')">✓ Yopish</button>`)
        .addTo(markers);
      i.responders.filter((r) => r.status === 'coming' && r.lat).forEach((r) => L.polyline([[r.lat, r.lng], [i.lat, i.lng]], { color: '#30d158', weight: 2, opacity: .7, dashArray: '4 6' }).addTo(markers));
    });
    fit(false);
  }

  // Render
  function render() {
    $('#kActive').textContent = S.stats.active; $('#kToday').textContent = S.stats.today;
    $('#kUsers').textContent = S.stats.users; $('#kOnline').textContent = S.stats.online; $('#kResp').textContent = S.stats.responders;
    document.querySelectorAll('[data-cnt]').forEach((c) => { c.textContent = S.stats.active; c.classList.toggle('hidden', !S.stats.active); });
    const max = Math.max(1, ...Object.values(S.stats.byType));
    $('#bars').innerHTML = Object.entries(T).map(([k, t]) => `<div class="bar"><span>${t.icon} ${t.code} ${t.name}</span><div class="t"><div style="width:${(S.stats.byType[k] / max) * 100}%;background:${t.color}"></div></div><b>${S.stats.byType[k]}</b></div>`).join('');
    $('#feed').innerHTML = S.incidents.slice(0, 25).map((i) => `<div class="li"><span class="badge ${i.type}" style="width:36px;height:36px;font-size:18px;border-radius:12px">${T[i.type].icon}</span>
      <div class="grow"><b>${T[i.type].code} · ${esc(i.user?.name || '—')}</b><br><small>${esc(i.address || '')}</small></div>
      <div style="text-align:right"><span class="pill ${i.status === 'active' ? 'red' : 'gray'}">${i.status === 'active' ? 'Faol' : 'Yopilgan'}</span><br><small>${time(i.createdAt)}</small></div></div>`).join('') || '<div class="li">Hozircha signal yo\'q</div>';
    // Signallar jadvali
    $('#incFilters').innerHTML = [['all', 'Barchasi'], ['active', '🚨 Faol'], ['fire', '🔥 101'], ['police', '🚓 102'], ['ambulance', '🚑 103'], ['resolved', '✓ Yopilgan']]
      .map(([k, n]) => `<button class="chip ${incFilter === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('');
    $('#incFilters').querySelectorAll('.chip').forEach((c) => c.onclick = () => { incFilter = c.dataset.f; render(); });
    const list = S.incidents.filter((i) => incFilter === 'all' || i.status === incFilter || i.type === incFilter);
    $('#incRows').innerHTML = list.map((i) => `<tr>
      <td><span class="pill" style="background:${T[i.type].color}33;color:#fff">${T[i.type].icon} ${T[i.type].code}</span></td>
      <td><b>${esc(i.user?.name || '—')}</b><br><small style="color:var(--muted)">${esc(i.phone)}</small></td>
      <td style="max-width:260px">${esc(i.address || `${i.lat.toFixed(4)}, ${i.lng.toFixed(4)}`)}</td>
      <td>${time(i.createdAt)}</td><td>${i.notifiedCount}</td>
      <td>${i.responders.filter((r) => r.status === 'coming').length} 🏃</td>
      <td><span class="pill ${i.status === 'active' ? 'red' : 'gray'}">${i.status === 'active' ? 'Faol' : 'Yopilgan'}</span></td>
      <td style="white-space:nowrap">${i.status === 'active' ? `<button class="sbtn green" onclick="fvvResolve('${i.id}')">Yopish</button> ` : ''}<button class="sbtn" onclick="fvvShow(${i.lat},${i.lng})">Xarita</button> <button class="sbtn red" onclick="fvvDelInc('${i.id}')">O'chirish</button></td></tr>`).join('') || '<tr><td colspan="8" style="color:var(--muted)">Signal topilmadi</td></tr>';
    renderUsers();
    $('#bcList').innerHTML = S.broadcasts.map((b) => `<div class="li"><span>📢</span><div class="grow">${esc(b.text)}<br><small>${time(b.at)}</small></div></div>`).join('') || '<div class="li">Hali xabar yuborilmagan</div>';
    if (document.activeElement !== $('#sRadius')) $('#sRadius').value = S.settings.radiusKm;
    if (document.activeElement !== $('#sGoogle')) $('#sGoogle').value = S.settings.googleClientId;
    $('#connList').innerHTML = (S.lan.length ? S.lan : [location.origin]).map((u) => `<div class="qrbox">
      <div style="text-align:center"><img src="/api/qr?text=${encodeURIComponent(u + '/download/apk')}"><br><small>APK yuklab olish</small></div>
      <div style="text-align:center"><img src="/api/qr?text=${encodeURIComponent(u)}"><br><small>Saytni ochish</small></div>
      <div><div style="font-size:13px;color:var(--muted)">Server manzili (ilovaga kiriting):</div><div style="font-size:26px;font-weight:700;margin:4px 0 10px">${esc(u.replace('http://', ''))}</div>
      <div style="font-size:13px">APK: <code>${esc(u)}/download/apk</code> ${S.apkAvailable ? '<span class="pill">tayyor</span>' : '<span class="pill red">downloads/FVV.apk topilmadi</span>'}</div>
      <div style="font-size:13px;margin-top:6px">Telefon brauzerida joylashuv uchun: <code>${esc(u.replace('http://', 'https://').replace(':3000', ':3443'))}</code></div></div></div>`).join('');
    drawMap();
  }
  function renderUsers() {
    const q = $('#uSearch').value.toLowerCase();
    const users = S.users.filter((u) => !q || [u.name, u.email, u.phone].join(' ').toLowerCase().includes(q)).sort((a, b) => (b.online - a.online) || (b.lastSeen || 0) - (a.lastSeen || 0));
    $('#userRows').innerHTML = users.map((u) => `<tr>
      <td><div style="display:flex;align-items:center;gap:10px"><div class="avatar" style="width:34px;height:34px;font-size:14px">${u.picture ? `<img src="${esc(u.picture)}" style="width:100%;height:100%">` : esc(u.name[0])}</div><b>${esc(u.name)}</b></div></td>
      <td>${esc(u.email)}${u.email && u.phone ? '<br>' : ''}${esc(u.phone)}</td>
      <td>${u.provider === 'google' ? '<span class="pill blue">Google</span>' : u.bot ? '<span class="pill gray">Demo</span>' : '<span class="pill gray">Telefon</span>'}</td>
      <td>${u.blocked ? '<span class="pill red">Bloklangan</span>' : u.online ? '<span class="pill">Onlayn</span>' : '<span class="pill gray">Oflayn</span>'}</td>
      <td>${time(u.lastSeen)}</td>
      <td style="white-space:nowrap">${u.lat ? `<button class="sbtn" onclick="fvvShow(${u.lat},${u.lng})">Xarita</button> ` : ''}${u.bot ? '' : `<button class="sbtn ${u.blocked ? 'green' : 'red'}" onclick="fvvBlock('${u.id}')">${u.blocked ? 'Blokdan chiqarish' : 'Bloklash'}</button> `}<button class="sbtn red" onclick="fvvDelUser('${u.id}')">O'chirish</button></td></tr>`).join('') || '<tr><td colspan="6" style="color:var(--muted)">Foydalanuvchi yo\'q</td></tr>';
  }
  $('#uSearch').oninput = renderUsers;

  window.fvvResolve = async (id) => { await api(`/api/admin/incidents/${id}/resolve`, {}); toast('✅ Signal yopildi'); };
  window.fvvDelInc = async (id) => { if (confirm('Signalni o\'chirasizmi?')) await api(`/api/admin/incidents/${id}`, null, 'DELETE'); };
  window.fvvBlock = async (id) => { const r = await api(`/api/admin/users/${id}/block`, {}); toast(r.blocked ? '⛔ Bloklandi' : '✅ Blokdan chiqarildi'); };
  window.fvvDelUser = async (id) => { if (confirm('Foydalanuvchini o\'chirasizmi?')) await api(`/api/admin/users/${id}`, null, 'DELETE'); };
  window.fvvShow = (lat, lng) => { go('dash'); setTimeout(() => map.flyTo([lat, lng], 15), 100); };

  $('#bcSend').onclick = async () => { try { await api('/api/admin/broadcast', { text: $('#bcText').value }); $('#bcText').value = ''; toast('📢 Xabar yuborildi'); } catch (e) { toast(e.message); } };
  $('#sSave').onclick = async () => { try { await api('/api/admin/settings', { radiusKm: $('#sRadius').value, googleClientId: $('#sGoogle').value }); toast('✅ Saqlandi'); } catch (e) { toast(e.message); } };
  $('#sPassSave').onclick = async () => { try { await api('/api/admin/settings', { newPass: $('#sPass').value }); $('#sPass').value = ''; toast('🔐 Parol o\'zgartirildi'); } catch (e) { toast(e.message); } };
  $('#addBots').onclick = async () => { const c = map.getCenter(); await api('/api/admin/bots', { count: 12, lat: c.lat, lng: c.lng }); toast('🎬 Demo foydalanuvchilar xarita markaziga qo\'shildi'); };
  $('#delBots').onclick = async () => { await api('/api/admin/bots', null, 'DELETE'); toast('Demolar o\'chirildi'); };

  async function start() {
    try { S = await api('/api/admin/state'); } catch { return logout(); }
    $('#login').classList.add('hidden'); $('#app').classList.remove('hidden');
    initMap(); render(); const h = location.hash.slice(1); go(TABS.some((t) => t[0] === h) ? h : 'dash');
    socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => socket.emit('auth', { admin: token }));
    socket.on('admin:state', (s) => { S = s; render(); });
    socket.on('admin:alert', (i) => {
      alarm();
      toast(`🚨 <b>YANGI SIGNAL: ${T[i.type].code} ${T[i.type].name}</b><br>${esc(i.user?.name)} · ${esc(i.address)}<br>${i.notifiedCount} kishiga yuborildi`, 8000);
      if (map) map.flyTo([i.lat, i.lng], 14);
    });
  }
  if (token) start();
})();
