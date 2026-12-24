'use strict';
/* ===== Veľká železnica – hra: jazda, mapa, zákazky, ovládanie ===== */
(function () {
  var $ = function (i) { return document.getElementById(i); }, cv = $('c'), A = V.A, J = V.J, clamp = V.clamp;
  var touch = 'ontouchstart' in window, Q = { pr: Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2), sh: true };
  var R = V.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setPixelRatio(Q.pr);
  var S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, 0.5, 6000), W, N, T, P = null, adam = false;
  var G = V.G = { mode: 'menu', t: 0, lev: 0, cam: V.SAVE.set.cam || 0, yaw: 0, job: null, obs: [], autos: [], wx: 'jasno', smoke: [], toss: [], fx: [] };
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); setTimeout(function () { location.reload(); }, 300); });
  function resize() { var w = window.innerWidth, h = window.innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', function () { setTimeout(resize, 350); }); resize();
  function show(id, on) { $(id).classList.toggle('hid', !on); }
  function on(id, f) { var b = typeof id === 'string' ? $(id) : id; b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); A.init(); V.primeVoice(); f(e); }); }
  function btn(id, f) { on(id, function (e) { A.click(); f(e); }); }

  /* ---------- UI ---------- */
  var ui = V.ui = {}, capT = 0;
  V.showSay = function (t) { var c = $('cap'); c.textContent = t; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(function () { c.classList.remove('on'); }, 2200 + t.length * 55); };
  ui.coins = function () { $('coins').lastElementChild.textContent = P.coins; var l = J.level(P.xp); $('lvp').textContent = '⭐ ' + l.l; V.store(); };
  ui.goal = function () { if (!P.goal) J.newGoal(); var g = P.goal, i = J.goalInfo(g.t); $('goal').innerHTML = i[1] + '<span><i style="width:' + Math.round(Math.min(1, g.c / g.n) * 100) + '%"></i></span>' + Math.floor(g.c) + '/' + g.n; };
  ui.toast = function (h) { var d = document.createElement('div'); d.className = 'toast'; d.innerHTML = h; $('hud').appendChild(d); setTimeout(function () { d.remove(); }, 2100); };
  function warn(h, ms) { var w = $('warn'); if (w._h !== h) { w.innerHTML = h; w._h = h; } w.classList.add('on'); G.warnT = G.t + (ms || 1); }
  function fade(f) { $('fade').style.opacity = 1; setTimeout(function () { try { f(); } finally { $('fade').style.opacity = 0; } }, 300); }
  function siteI(s, cls) { var d = V.SITE[s.type]; return '<i class="' + (cls || '') + '" style="background:' + d.c + '">' + d.e + '</i>'; }
  var STAR = '<svg viewBox="0 0 48 48"><path d="M24 3l6.4 13.6 14.9 1.9-11 10.3 2.9 14.8L24 36.3 10.8 43.6l2.9-14.8-11-10.3 14.9-1.9z" fill="FF" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/></svg>';

  /* ---------- častice: dym, prach ---------- */
  var smT = V.canvasTex(64, 64, function (g) { var a = g.createRadialGradient(32, 32, 2, 32, 32, 31); a.addColorStop(0, 'rgba(255,255,255,.85)'); a.addColorStop(0.5, 'rgba(255,255,255,.4)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); });
  for (var i = 0; i < 46; i++) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smT, transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; S.add(sp); G.smoke.push({ s: sp, l: 0 }); }
  var smI = 0; function puff(x, y, z, vx, vy, vz, sz, gr, life, col, op) { var p = G.smoke[smI = (smI + 1) % G.smoke.length]; p.s.position.set(x, y, z); p.vx = vx; p.vy = vy; p.vz = vz; p.sz = sz; p.gr = gr; p.l = p.L = life; p.op = op; p.s.material.color.set(col); p.s.visible = true; }
  function updSmoke(dt) { G.smoke.forEach(function (p) { if (p.l <= 0) return; p.l -= dt; if (p.l <= 0) { p.s.visible = false; return; } var k = 1 - p.l / p.L; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.vy *= 1 - 0.7 * dt; var s = p.sz + p.gr * k; p.s.scale.set(s, s, s); p.s.material.opacity = p.op * (1 - k) * Math.min(1, k * 12) * (W && W.night > 0.5 ? 0.45 : 1); }); }
  /* zrážky */
  var RN = 900, rp = new Float32Array(RN * 3); for (i = 0; i < RN * 3; i++) rp[i] = Math.random(); var rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * 3), 3)); var rainM = new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.75, map: V.canvasTex(16, 32, function (g) { g.fillStyle = 'rgba(210,225,240,.9)'; g.fillRect(7, 0, 2, 32); }), depthWrite: false }), snowM = new THREE.PointsMaterial({ color: 0xffffff, size: 0.32, transparent: true, opacity: 0.95, map: smT, depthWrite: false }), rain = new THREE.Points(rg, rainM); rain.frustumCulled = false; rain.visible = false; S.add(rain);
  function updRain(dt) { var w = W.wx, k = Math.max(w.rain, w.snow); rain.visible = k > 0.05 && !G.inTun && G.mode !== 'map' && G.mode !== 'yard'; if (!rain.visible) return; var sn = w.snow > w.rain; rain.material = sn ? snowM : rainM; rainM.size = 0.62; var a = rg.attributes.position.array, vy = sn ? 0.09 : 0.75, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z; for (var i = 0; i < RN; i++) { rp[i * 3 + 1] -= dt * vy; if (rp[i * 3 + 1] < 0) rp[i * 3 + 1] += 1; if (sn) rp[i * 3] += dt * 0.03 * Math.sin(G.t + i); var fx = (rp[i * 3] - cx / 60) % 1, fz = (rp[i * 3 + 2] - cz / 60) % 1; if (fx < 0) fx++; if (fz < 0) fz++; a[i * 3] = (fx - 0.5) * 60; a[i * 3 + 1] = (rp[i * 3 + 1] - 0.4) * 32; a[i * 3 + 2] = (fz - 0.5) * 60; } rg.attributes.position.needsUpdate = true; rain.position.set(cx, cy, cz); rg.setDrawRange(0, Math.round(RN * k)); }

  /* ---------- svetlo reflektora na trati v noci ---------- */
  var beam = new THREE.Mesh(new THREE.PlaneGeometry(12, 46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: V.canvasTex(64, 128, function (g) { var a = g.createRadialGradient(32, 100, 4, 32, 70, 74); a.addColorStop(0, 'rgba(255,240,200,.95)'); a.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = a; g.beginPath(); g.moveTo(26, 128); g.lineTo(38, 128); g.lineTo(64, 0); g.lineTo(0, 0); g.fill(); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); beam.visible = false; S.add(beam);
  /* šípky na nastavenej vetve výhybky + cieľová zóna */
  var ag = new V.Geo(); ag.quad([-1.1, 0, -0.5], [0, 0, 0.6], [0, 0, 1.4], [-1.1, 0, 0.3], 0x35ff86); ag.quad([0, 0, 0.6], [1.1, 0, -0.5], [1.1, 0, 0.3], [0, 0, 1.4], 0x35ff86); var aM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.95, side: THREE.DoubleSide }), aG = ag.geo(), arrows = []; for (i = 0; i < 9; i++) { var am = new THREE.Mesh(aG, aM); am.visible = false; S.add(am); arrows.push(am); }
  var zone = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: V.C(0xffc93c), transparent: true, opacity: 0.5, depthWrite: false, fog: false, side: THREE.DoubleSide })); zone.visible = false; S.add(zone);
  var pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 26, 18, 1, true), new THREE.MeshBasicMaterial({ color: V.C(0xffc93c), transparent: true, opacity: 0.22, depthWrite: false, fog: false, side: THREE.DoubleSide })); pillar.visible = false; S.add(pillar);

  /* ================= SVET A SÚPRAVA ================= */
  function start(who) {
    adam = who === 'adamko'; P = V.P = V.SAVE[who]; G.who = who; document.body.classList.toggle('adam', adam); show('menu', false); show('load', true); V.noAuto = adam;
    setTimeout(function () {
      if (W) { clearWorld(); } buildWorld(P.seed, adam);
      var at = W.byKey(P.at); if (!adam && !Object.keys(P.links).length) { var ls = W.linksOf(at), a = ls.filter(function (L) { return W.endOf(L, at) === 1; }), b = ls.filter(function (L) { return W.endOf(L, at) === 0; }), ch = function (x) { return x.sort(function (p, q) { return p.cost - q.cost; })[0]; }; [ch(a), ch(b)].forEach(function (L) { P.links[L.key] = 1; }); }
      G.tr = null; G.job = null; G.hour = P.hour; setTrain(at, 1, []); G.obs = []; G.wx = 'jasno'; W.wx.rain = W.wx.snow = 0; makeAutos(); ui.coins(); ui.goal(); show('hud', true);
      if (!adam && P.last && P.autos.length) { var e = Math.min(800, Math.floor((Date.now() - P.last) / 60000 * P.autos.length * 0.6)); if (e > 5) { P.coins += e; ui.coins(); V.say('Kým si bol preč, tvoje vlaky zarobili peniaze!'); setTimeout(function () { ui.toast('🚃 +' + e); A.coin(); }, 700); } } P.last = Date.now();
      warm(); show('load', false); if (adam) adamPick(); else openMap(true);
    }, 60);
  }
  function buildWorld(seed, all) { W = V.initWorld(S, R, seed, all); V.initTrack(W); V.initTrains(W); V.initRail(W); N = V.N; T = V.T; }
  function clearWorld() { if (G.tr) G.tr.remove(); G.tr = null; G.autos.forEach(function (a) { a.t.remove(); }); G.autos = []; clearObs(); if (G.gan) { V.dispose(G.gan.g); G.gan = null; } W.clear(); }
  function warm() { var o = {}; if (G.tr) G.tr.pos(G.tr.D, o); while (W.stream(o.x, o.z, 340, 1000, 12) > 0); while (W.streamTracks(o.x, o.z, 620, 60) > 0); }
  function setTrain(site, dir, wagons, D) {
    var cars = T.loco(V.loco(adam ? P.loco % 8 : P.loco)), it = N.stItem(site, dir); if (G.tr) G.tr.remove(); cars.concat(wagons).forEach(function (c) { S.add(c.g); c.g.visible = true; });
    G.tr = new N.Train(cars.concat(wagons), it, D || it.L - 45); G.wag = wagons; G.loco = V.loco(P.loco); G.lev = 0; G.rev = false; G.tr.place(0);
  }
  function setWagons(list) { var t = G.tr; G.wag.forEach(function (c) { V.dispose(c.g); }); var lc = t.cars.filter(function (c) { return !c.cargo; }); list.forEach(function (c) { S.add(c.g); }); t.cars = lc.concat(list); G.wag = list; t.measure(); var it = t.cur(); if (it.site && t.path.length === 1) t.D = Math.max(t.D, t.len + 5); t.place(0); }
  function curSite() { return G.tr.cur().site || null; }

  /* ================= MAPA A ZÁKAZKY ================= */
  var M = { x: 0, z: 0, h: 1000 };
  function ribbon(L, col, op) { var P0 = L.S.P, n = L.S.N, g = new V.Geo(), w = 9; for (var i = 0; i < n; i += 4) { var j = Math.min(n, i + 4), a = Math.min(n - 1, i), tx = P0[a * 3 + 3] - P0[a * 3], tz = P0[a * 3 + 5] - P0[a * 3 + 2], l = Math.hypot(tx, tz), nx = -tz / l * w, nz = tx / l * w, b = Math.min(n - 1, j), ux = P0[b * 3 + 3] - P0[b * 3], uz = P0[b * 3 + 5] - P0[b * 3 + 2], m = Math.hypot(ux, uz), mx = -uz / m * w, mz = ux / m * w; if (op && (i / 4) % 3 === 2) continue; g.quad([P0[i * 3] - nx, 0, P0[i * 3 + 2] - nz], [P0[i * 3] + nx, 0, P0[i * 3 + 2] + nz], [P0[j * 3] + mx, 0, P0[j * 3 + 2] + mz], [P0[j * 3] - mx, 0, P0[j * 3 + 2] - mz], 0xffffff); } var me = new THREE.Mesh(g.geo(), new THREE.MeshBasicMaterial({ color: V.C(col), transparent: true, opacity: op || 0.95, depthTest: false, fog: false, side: THREE.DoubleSide })); me.position.y = L.a.h + 3; me.renderOrder = 6; me.frustumCulled = false; S.add(me); return me; }
  function stBar(s) { var g = new V.Geo(), a = V.HALF; g.push(); g.at(0, 0, 0, Math.atan2(s.dx, s.dz)); g.quad([-9, 0, -a], [9, 0, -a], [9, 0, a], [-9, 0, a], 0xffffff); g.pop(); var m = new THREE.Mesh(g.geo(), new THREE.MeshBasicMaterial({ color: V.C(0xf4f6f8), depthTest: false, transparent: true, fog: false, side: THREE.DoubleSide })); m.position.set(s.x, s.h + 3, s.z); m.renderOrder = 6; m.frustumCulled = false; S.add(m); return m; }
  function openMap(speak) {
    G.mode = 'map'; show('map', true); show('drv', false); show('task', false); show('goal', true); show('bShop', !G.job && G.tr.v === 0 && !!curSite()); $('bCam').classList.add('hid'); show('bMap', !!G.job); hideSw(); ui.goal(); A.quiet();
    var o = {}; G.tr.pos(G.tr.D, o); M.x = o.x; M.z = o.z; M.h = 1150; M.dirty = true; M.sel = -1; var st = curSite();
    if (!G.job && st) { P.at = st.key; M.offers = J.offers(st, G.tr.cur().dir); renderCards(); if (M.offers.length === 1) pickOffer(0, true); else if (speak) V.say(P.cn < 4 ? 'Vyber si zákazku. Ťukni na obrázok.' : 'Ktorú zákazku si vyberieš?'); } else { M.offers = null; $('cards').innerHTML = ''; }
  }
  function closeMap() { G.mode = 'drive'; show('map', false); show('drv', true); show('goal', false); show('bShop', false); $('bCam').classList.remove('hid'); show('bMap', !adam); (M.rib || []).forEach(function (r) { S.remove(r); r.geometry.dispose(); }); M.rib = null; $('bubs').innerHTML = ''; M.b = null; }
  function renderCards() {
    var h = ''; M.offers.forEach(function (c, i) {
      if (c.t === 'yard') { h += '<button class="card" data-i="' + i + '"><div class="tg">🔀</div><img src="' + T.wagThumb('tovar') + '"><div class="ft">🚃 🔀 🚃 ×' + c.n + '</div><div class="rw"><div class="coin"></div>' + c.rew + '</div></button>'; return; }
      var a = W.byKey(c.from), b = W.byKey(c.to), tg = c.b ? '🔨' : c.t === 'express' ? '⏱️' : c.t === 'fragile' ? '🥚' : '';
      h += '<button class="card" data-i="' + i + '"><div class="tg">' + tg + '</div><img src="' + T.wagThumb(c.c) + '"><div class="ft">' + siteI(a) + '➜' + siteI(b) + '</div><div class="rw"><div class="coin"></div>' + c.rew + '</div></button>';
    }); $('cards').innerHTML = h; Array.prototype.forEach.call($('cards').children, function (b) { btn(b, function () { pickOffer(+b.dataset.i); }); });
  }
  function pickOffer(i, first) {
    var c = M.offers[i]; if (M.sel === i && !first) return accept(c); M.sel = i; M.dirty = true; Array.prototype.forEach.call($('cards').children, function (b, k) { b.classList.toggle('sel', k === i); }); var gb = $('goB'); if (gb) gb.remove();
    V.say((first ? 'Ahoj! Toto je tvoja železnica. ' : '') + J.speak(c)); if (c.t !== 'yard') { var a = W.byKey(c.from), b = W.byKey(c.to); M.tx = (a.x + b.x) / 2; M.tz = (a.z + b.z) / 2 + 120; M.th = clamp(Math.hypot(a.x - b.x, a.z - b.z) * 1.05 + 260, 900, 2100); }
    gb = document.createElement('button'); gb.className = 'bigb pul'; gb.id = 'goB'; gb.innerHTML = c.b && !W.built(W.linkByKey(c.b)) ? '🔨' : '▶'; $('cards').appendChild(gb); btn(gb, function () { accept(c); });
  }
  function accept(c) {
    if (c.t === 'yard') { fade(function () { closeMap(); startYard(c); }); return; }
    if (c.b) { var L = W.linkByKey(c.b); if (!W.built(L)) { if (P.coins < L.cost) { A.bad(); V.say('Na túto trať ešte nemáš dosť peňazí. Vyber inú zákazku.'); return; } startBuild(L, function () { pickDone(c); }); return; } }
    pickDone(c);
  }
  function nearTracks() { var o = G.tr.cars[0].g.position, n = 0; while (W.streamTracks(o.x, o.z, 420, 40) > 0 && n++ < 9); }
  function pickDone(c) { fade(function () { closeMap(); nearTracks(); G.job = Object.assign({ ph: 0, inc: 0, perf: 0, qual: 0, shake: 0, clock: c.time || 0 }, c); weather(); show('task', true); beginLeg(); }); }
  function weather() { var r = Math.random(), t = W.temp(G.tr.cars[0].g.position.x, G.tr.cars[0].g.position.z); G.wx = P.cn < 2 || r < 0.66 || t > 0.45 ? 'jasno' : t < -0.12 ? 'sneh' : 'dazd'; }
  /* bubliny staníc a stavebné tlačidlá */
  function mapUI() {
    if (M.dirty) {
      M.dirty = false; (M.rib || []).forEach(function (r) { S.remove(r); r.geometry.dispose(); }); M.rib = []; M.b = []; $('bubs').innerHTML = ''; var i0 = Math.round(M.x / V.CS), j0 = Math.round(M.z / V.CS); M.ci = i0; M.cj = j0; var here = curSite(), sel = M.offers && M.sel >= 0 ? M.offers[M.sel] : G.job, seen = {}, onR = {};
      if (sel && sel.from) { var a = W.byKey(sel.from), b = W.byKey(sel.to), st = here || W.byKey(P.at), pts = G.job && G.job.ph ? [[st, b]] : [[st, a], [a, b]]; pts.forEach(function (q) { (N.route(q[0], q[0] === st && here ? G.tr.cur().dir : 1, q[1], true) || []).forEach(function (x) { if (x.link) onR[x.link.key] = 1; }); }); }
      for (var i = -3; i <= 3; i++) for (var j = -3; j <= 3; j++) {
        var s = W.site(i0 + i, j0 + j), ls = W.linksOf(s), con = ls.some(W.built); ls.forEach(function (L) { if (seen[L.key]) return; seen[L.key] = 1; var bt = W.built(L), ca = W.linksOf(L.a).some(W.built), cb = W.linksOf(L.b).some(W.built); if (!bt && !ca && !cb) return; M.rib.push(ribbon(L, onR[L.key] ? 0xffc93c : bt ? 0xf4f6f8 : 0xffffff, bt ? 0 : onR[L.key] ? 0.9 : 0.4)); if (!bt && (!M.offers || M.sel < 0 || onR[L.key]) && !G.job) { var d = document.createElement('button'); d.className = 'bld' + (P.coins < L.cost ? ' no' : ''); d.innerHTML = '🔨<div class="coin"></div>' + L.cost; btn(d, function () { if (P.coins < L.cost) { A.bad(); V.say('Na túto trať ešte nemáš dosť peňazí.'); return; } startBuild(L, function () { M.dirty = true; if (M.offers) { M.offers = J.offers(curSite(), G.tr.cur().dir); M.sel = -1; renderCards(); } }); }); $('bubs').appendChild(d); var k = L.S.N >> 1; M.b.push({ d: d, x: L.S.P[k * 3], y: L.S.P[k * 3 + 1], z: L.S.P[k * 3 + 2] }); } });
        if (con) M.rib.push(stBar(s)); var near = con || ls.some(function (L) { return W.linksOf(W.other(L, s)).some(W.built); }); if (!near) continue;
        var e = document.createElement('button'); e.className = 'bub' + (con ? '' : ' far') + (sel && (sel.to === s.key || sel.from === s.key) ? ' tgt' : '') + (s === here ? ' me' : ''); e.style.background = V.SITE[s.type].c; e.innerHTML = V.SITE[s.type].e; (function (s) { btn(e, function () { V.say(V.SITE[s.type].n + ' ' + s.name + '. Vyrába: ' + V.SITE[s.type].makes.filter(function (c, i, a) { return a.indexOf(c) === i; }).map(function (c) { return V.CARGO[c].n; }).slice(0, 3).join(', ') + '.'); }); })(s); $('bubs').appendChild(e); M.b.push({ d: e, x: s.x, y: s.h, z: s.z });
      }
    }
    var v = new THREE.Vector3(), w = window.innerWidth / 2, h = window.innerHeight / 2; M.b.forEach(function (b) { v.set(b.x, b.y, b.z).project(cam); var on = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2; b.d.style.display = on ? '' : 'none'; if (on) b.d.style.transform = 'translate(' + (w + v.x * w).toFixed(1) + 'px,' + (h - v.y * h).toFixed(1) + 'px)'; });
    if (Math.abs(Math.round(M.x / V.CS) - M.ci) + Math.abs(Math.round(M.z / V.CS) - M.cj) > 1) M.dirty = true;
  }

  /* ================= STAVANIE TRATE PRSTOM ================= */
  function startBuild(L, done) {
    G.mode = 'build'; show('map', false); (M.rib || []).forEach(function (r) { S.remove(r); r.geometry.dispose(); }); M.rib = null;
    var fromA = W.linksOf(L.a).some(W.built), B = G.bd = { L: L, i: 0, n: L.S.N, rev: !fromA, done: done, msg: {} }; P.coins -= L.cost; ui.coins(); W.building = L; W.rebuildLink(L); while (W.streamTracks(L.S.P[(L.S.N >> 1) * 3], L.S.P[(L.S.N >> 1) * 3 + 2], 700, 80) > 0); while (W.stream(L.S.P[(L.S.N >> 1) * 3], L.S.P[(L.S.N >> 1) * 3 + 2], 400, 1100, 30) > 0);
    L.gr.children.forEach(function (m) { m.visible = false; }); B.rib = ribbon(L, 0xffc93c, 0.75); B.rib.material.depthTest = false; var cr = new V.Geo(); cr.box(0, 0.3, 0, 2.8, 1, 9, 0xe8a820); cr.box(0, 1.3, -2.6, 2.6, 2, 2.6, 0xe8a820); cr.box(0, 1.9, -2.6, 2.7, 1, 1.8, 0x2a3a48); V.beam(cr, [0, 1.4, 0], [0, 5.5, 7], 0.5, 0x33363a); cr.box(0, 3.4, 7, 2.8, 0.2, 3.4, 0x55483c); B.m = cr.mesh(W.mVC, true); B.m.scale.set(1.9, 1.9, 1.9); S.add(B.m); V.say(P.tut.b ? 'Ťahaj prstom a stavaj trať!' : 'Polož prst na žltý stroj a ťahaj ho po ceste. Za ním sa postavia koľaje!'); P.tut.b = 1; buildPos();
  }
  function buildPos() { var B = G.bd, i = B.rev ? B.n - B.i : B.i, a = {}, b = {}, S1 = B.L.S; W.segPos(S1, i * S1.ds, a); W.segPos(S1, (B.rev ? i - 1 : i + 1) * S1.ds, b); if (B.i < B.n) B.m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); B.m.position.set(a.x, a.y, a.z); B.p = a; }
  function buildDrag(x, y) {
    var B = G.bd; if (!B || B.end) return; var v = new THREE.Vector3(x / window.innerWidth * 2 - 1, 1 - y / window.innerHeight * 2, 0.5).unproject(cam).sub(cam.position), k = (B.p.y - cam.position.y) / v.y, gx = cam.position.x + v.x * k, gz = cam.position.z + v.z * k, Pp = B.L.S.P, best = -1, bd = 85 * 85;
    for (var q = B.i; q <= Math.min(B.n, B.i + 34); q++) { var i = B.rev ? B.n - q : q, dx = Pp[i * 3] - gx, dz = Pp[i * 3 + 2] - gz, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = q; } } if (best > B.i) B.goal = Math.max(B.goal || 0, best);
  }
  function updBuild(dt) {
    var B = G.bd, L = B.L; if (!B.end && (B.goal || 0) > B.i) {
      var pi = B.i | 0; B.i = Math.min(B.goal, B.i + dt * 55); if ((B.i | 0) !== pi && (B.i | 0) % 2 === 0) { A.build(); puff(B.p.x, B.p.y + 1, B.p.z, 0, 2, 0, 4, 9, 0.8, 0xb8a890, 0.5); } var i = B.rev ? B.n - B.i : B.i; L.pcMesh.forEach(function (m) { if (B.rev ? m.userData.i > i - 3 : m.userData.i < i - 20) m.visible = true; }); L.gr.children.forEach(function (m) { if (L.pcMesh.indexOf(m) < 0 && Math.hypot(m.position.x - B.p.x, m.position.z - B.p.z) < 45) m.visible = true; });
      L.brg.forEach(function (r, q) { if (!B.msg['b' + q] && i > r[0] - 2 && i < r[1] + 2) { B.msg['b' + q] = 1; V.say('Staviame most!'); } }); L.tun.forEach(function (r, q) { if (!B.msg['t' + q] && i > r[0] - 2 && i < r[1] + 2) { B.msg['t' + q] = 1; V.say('Vŕtame tunel cez kopec!'); } }); buildPos();
      if (B.i >= B.n - 3) { B.end = 1; L.gr.children.forEach(function (m) { m.visible = true; }); P.links[L.key] = 1; W.building = null; V.store(); A.fan(); V.say('Trať je hotová!'); J.count('build', 1); S.remove(B.rib); confetti(B.p.x, B.p.y + 8, B.p.z); setTimeout(function () { S.remove(B.m); G.bd = null; G.mode = 'map'; show('map', true); M.dirty = true; B.done(); }, 1500); }
    }
    var a = B.p, Sg = L.S, mid = {}; W.segPos(Sg, Sg.L / 2, mid); B.hx = B.hx === undefined ? mid.x : V.lerp(B.hx, V.lerp(mid.x, a.x, 0.5), dt * 2); B.hz = B.hz === undefined ? mid.z : V.lerp(B.hz, V.lerp(mid.z, a.z, 0.5), dt * 2); var H = Math.max(430, Sg.L * 0.62) / Math.min(1, cam.aspect / 1.3); cam.position.set(B.hx, a.y + H, B.hz + H * 0.6); cam.lookAt(B.hx, a.y, B.hz + 10); G.view = [B.hx, B.hz, 260, 1000, 3200];
  }
  var CONF = [0xff5d4a, 0xffc93c, 0x3fdc7c, 0x5fc8ff, 0xc77dff]; function confetti(x, y, z) { for (var i = 0; i < 22; i++) puff(x + (Math.random() - 0.5) * 14, y + Math.random() * 6, z + (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 9, 5 + Math.random() * 7, (Math.random() - 0.5) * 9, 0.7, 0.6, 1.5 + Math.random(), CONF[i % 5], 1); }

  /* ================= PRIEBEH ZÁKAZKY ================= */
  function target() { return G.job && (G.job.to || !G.job.ph) ? W.byKey(G.job.ph ? G.job.to : G.job.from) : null; }
  function beginLeg() {
    var t = target(), here = curSite(); taskUI(); G.legL = 0; if (adam) { V.say('Ideme! Môžeš trúbiť na trúbku.'); return; }
    if (here === t && G.tr.v < 0.2) { arrive(); return; }
    var j = G.job, ro = N.route(here || W.byKey(P.at), G.tr.cur().dir, t); if (ro && ro[0] && ro[0].flip && here) V.say('Najprv vlak otoč. Ťukni na dve šípky.'); else if (!P.tut.d && !adam) V.say('Potiahni páku hore a vlak sa rozbehne! Dole je brzda.'); else if (!j.ph) V.say('Ideme po náklad. ' + V.SITE[t.type].n + ' ' + t.name + '.'); else V.say('Ideme! Cieľ je ' + V.SITE[t.type].n + ' ' + t.name + '.');
  }
  function taskUI() { var j = G.job; if (!j) { show('task', false); return; } $('task').firstElementChild.innerHTML = '<span class="cg">' + V.CARGO[j.c].e + '</span><small>×' + j.n + '</small><div id="chain"></div>'; show('bar', !!(j.time || j.t === 'fragile')); G.chainK = ''; }
  function arrive() { // vlak stojí v cieľovej stanici
    var j = G.job, t = target(); G.lev = 0; setLev(); P.at = t.key; hideSw(); if (!j.ph) { if (!adam && (P.cn < 3 || Math.random() < 0.4) && !j.picked) pickWagon(); else load(); } else unload();
  }
  function pickWagon() { // výber správneho vagóna k nákladu
    var j = G.job, need = V.CARGO[j.c].w, ex = { hopper: 'kamen', flat: 'tovar', tank: 'ropa', milk: 'mlieko', cattle: 'zvierata', coach: 'ludia' }, o = [need]; while (o.length < 3) { var k = V.pick(Object.keys(ex)); if (o.indexOf(k) < 0 && !(k === 'milk' && need === 'tank') && !(k === 'tank' && need === 'milk')) o.push(k); } o.sort(function () { return Math.random() - 0.5; }); G.mode = 'wait'; show('pick', true); V.say('Ktorý vagón sa hodí na ' + V.CARGO[j.c].n + '?');
    $('pick').innerHTML = '<div style="font-size:92px;margin-bottom:12px;text-shadow:0 4px 18px #000">' + V.CARGO[j.c].e + '</div><div class="q">' + o.map(function (w) { return '<button class="card" data-w="' + w + '"><img src="' + T.thumb('e' + w, function () { return [T.wagon(ex[w])]; }) + '"></button>'; }).join('') + '</div>'; j.picked = 1;
    Array.prototype.forEach.call($('pick').querySelectorAll('.card'), function (b) { btn(b, function () { if (b.dataset.w === need) { A.coin(); show('pick', false); V.say('Správne!'); load(); } else { A.bad(); b.style.opacity = 0.3; j.inc += 0.34; V.say('Tento nie. Skús iný.'); } }); });
  }
  /* --- nakladanie --- */
  function gantry() { if (G.gan) return G.gan; var g = new V.Geo(), h = new V.Geo(), y = 0xe8a820; [-1, 1].forEach(function (z) { V.beam(g, [-3.3, 0, z * 2.6], [-3.3, 10.4, z * 1.2], 0.42, y); V.beam(g, [3.5, 0.9, z * 2.6], [3.5, 10.4, z * 1.2], 0.42, y); g.box(-3.3, 0, z * 2.6, 0.9, 0.4, 0.9, 0x333333); g.box(3.5, 0.95, z * 2.6, 0.9, 0.4, 0.9, 0x333333); }); g.box(0.1, 10.3, 1.2, 8.4, 0.7, 0.5, y); g.box(0.1, 10.3, -1.2, 8.4, 0.7, 0.5, y); g.box(3.9, 7.4, 0, 1.6, 2, 2, 0x2a3a48, { top: y }); h.box(0, 0, 0, 2.2, 2.4, 2.6, 0x8a9098, { taper: 1.35 }); h.cyl(0, -1.1, 0, 0.5, 0.75, 1.1, 10, 0x55585c); var gr = new THREE.Group(), hop = h.mesh(W.mVC, true); hop.position.y = 7.9; gr.add(g.mesh(W.mVC, true), hop); gr.rotation.order = 'YXZ'; S.add(gr); return (G.gan = { g: gr, hop: hop }); }
  function wagPos(i, o) { var c = G.wag[i]; o.x = c.g.position.x; o.y = c.g.position.y; o.z = c.g.position.z; o.ry = c.g.rotation.y; return o; }
  function load() {
    var j = G.job, C = V.CARGO[j.c], w = [], col = V.pick([0x9a2420, 0x1f5a34, 0x1c3f7c, 0x7a3a8a]); for (var i = 0; i < j.n; i++) { var x = T.wagon(j.c, col, i); T.setFill(x, 0); w.push(x); }
    fade(function () { if (curSite() && G.tr.path.length > 1) { var it = G.tr.cur(), s = G.tr.D - it.st, n = N.stItem(it.site, it.dir); n.st = 0; G.tr.path = [n]; G.tr.D = clamp(s, 60, it.L - 30); } setWagons(w); G.mode = 'load'; G.ld = { i: 0, bulk: !!C.bulk, coach: C.w === 'coach', f: 0, q: 0, t: 0, x: null, c: C }; show('drv', false); show('ld', true); show('ldg', !!C.bulk && !adam); $('ldb').innerHTML = C.bulk ? (C.w === 'coach' ? '🚪' : '⏬') : '🎯'; $('ldg').firstElementChild.style.background = '#' + C.col.toString(16).padStart(6, '0'); var g = gantry(); g.g.visible = !G.ld.coach; g.hop.visible = !!C.bulk; if (!C.bulk) hang(); V.say(adam ? 'Ťukni a nalož!' : C.bulk ? (G.ld.coach ? 'Drž tlačidlo a cestujúci nastúpia. Pusti pri zelenej.' : 'Drž tlačidlo a sypem. Pusti ho, keď je náklad pri zelenej čiare.') : 'Ťukni, keď je náklad presne nad vagónom!'); ldCnt(); });
  }
  function ldCnt() { $('ldc').textContent = Math.min(G.job.n, G.ld.i + 1) + '/' + G.job.n; }
  function hang() { var l = G.ld; if (l.h) V.dispose(l.h); l.h = T.cargo(G.job.c, l.i); if (l.h.position.y) l.h.position.y = 0; var gr = new THREE.Group(); gr.rotation.order = 'YXZ'; gr.add(l.h); l.h = gr; S.add(gr); l.dy = 4.6; l.fall = null; l.ph = Math.random() * 6; }
  function ldTap(down) {
    var l = G.ld; if (!l || G.mode !== 'load' || l.wait > 0) return; if (!l.bulk) { if (down && l.fall === null) { l.fall = 0; l.off = l.z; A.sw(); } return; }
    if (adam) { if (down) l.auto = 1; return; } l.hold = down; if (!down && l.f > 0.3) endBulk();
  }
  function endBulk() { var l = G.ld, e = Math.abs(Math.min(l.f, 1.2) - 0.85), q = e < 0.085 ? 1 : e < 0.2 ? 0.7 : 0.4; if (adam) q = 1; T.setFill(G.wag[l.i], Math.min(1.05, l.f)); nextLd(q); }
  function nextLd(q) { var l = G.ld; l.q += q; if (q === 1) { A.coin(); confetti2(); if (!l.said) { V.say(V.pick(['Perfektne!', 'Výborne!', 'Super!', 'Presne!']), { minor: 1 }); } } else if (q < 0.5) V.say('Nabudúce to bude presnejšie.', { minor: 1 }); l.i++; l.wait = 0.75; l.hold = false; l.auto = 0; }
  function confetti2() { var o = wagPos(G.ld.i, {}); for (var i = 0; i < 8; i++) puff(o.x, o.y + 4, o.z, (Math.random() - 0.5) * 7, 4 + Math.random() * 4, (Math.random() - 0.5) * 7, 0.5, 0.3, 1, CONF[i % 5], 1); }
  var tmp = {}, tmp2 = {};
  function updLoad(dt) {
    var l = G.ld, j = G.job; l.t += dt; if (l.wait > 0) { l.wait -= dt; if (l.wait <= 0) { l.f = 0; if (l.i >= j.n) { finishLoad(); return; } ldCnt(); if (!l.bulk) hang(); } }
    var i = Math.min(l.i, j.n - 1), o = wagPos(i, tmp); if (l.x === null) { l.x = o.x; l.y = o.y; l.z0 = o.z; } var k = Math.min(1, dt * 5); l.x += (o.x - l.x) * k; l.y += (o.y - l.y) * k; l.z0 += (o.z - l.z0) * k; var sx = Math.sin(o.ry), cx = Math.cos(o.ry), g = G.gan;
    if (g) { g.g.position.set(l.x, l.y - 0.28, l.z0); g.g.rotation.y = o.ry + (plat() < 0 ? Math.PI : 0); }
    if (l.bulk && !(l.wait > 0)) { var act = l.hold || l.auto; if (act) { l.f += dt * (adam ? 0.9 : 0.42 + Math.min(0.3, J.level(P.xp).l * 0.012)); T.setFill(G.wag[i], Math.min(1.06, l.f)); l.pt = (l.pt || 0) - dt; if (l.pt <= 0) { l.pt = l.coach ? 0.16 : 0.05; if (l.coach) { A.pop(); walker(i); } else { A.pour(); puff(l.x + (Math.random() - 0.5) * 0.5, l.y + 6.6, l.z0 + (Math.random() - 0.5) * 0.5, 0, -9, 0, 0.8, 0.5, 0.42, l.c.col, 1); } } if (adam ? l.f >= 0.9 : l.f > 1.18) { if (!adam) { A.thud(); V.say('Priveľa, pretieklo!', { minor: 1 }); } endBulk(); } } }
    $('ldg').firstElementChild.style.height = Math.min(100, l.f * 100 / 1.2 * 1.02) + '%';
    if (l.h) { l.z = l.fall !== null ? V.lerp(l.off, 0, V.smooth(0.55, 1, l.dy < 0.05 ? 1 : 0)) : Math.sin(l.t * (adam ? 0.9 : 1.5 + Math.min(1.2, J.level(P.xp).l * 0.05)) + l.ph) * (adam ? 1.4 : 4.2); if (l.fall !== null) { l.fall += dt * 16; l.dy = Math.max(0, l.dy - l.fall * dt); if (l.dy <= 0 && !l.hit) { l.hit = 1; var e = Math.abs(l.off), q = adam || e < 0.7 ? 1 : e < 1.8 ? 0.7 : 0.4; A.thud(1); T.setFill(G.wag[i], 1); S.remove(l.h); V.dispose(l.h); l.h = null; l.hit = 0; nextLd(q); } } if (l.h) { l.h.position.set(l.x + sx * l.z, l.y + l.dy, l.z0 + cx * l.z); l.h.rotation.y = o.ry; } }
    // kamera z boku od vedľajšej koľaje
    var side = plat() * (l.coach ? 1 : -1), d = l.coach ? 10 : 19; camTo(l.x + cx * d * side - sx * 5, l.y + (l.coach ? 13 : 8), l.z0 - sx * d * side - cx * 5, l.x, l.y + (l.coach ? 1.4 : 2.8), l.z0, dt * 4); G.view = [l.x, l.z0, 300, 900, 900];
  }
  function plat() { return G.tr.cur().dir; } // strana nástupišťa voči smeru vlaku
  function walker(i) { var g = new V.Geo(); V.personGeo(g, 0, 0, 0, Math.random); var m = g.mesh(W.mVC, true), o = wagPos(i, {}), k = (Math.random() - 0.5) * 9, cx = Math.cos(o.ry), sx = Math.sin(o.ry), dz = Math.random() < 0.5 ? 6.1 : -6.1, pl = plat(); S.add(m); G.fx.push({ t: 0, f: function (t) { var q = Math.min(1, t / 0.9), lx = V.lerp(8, 1.6, q) * pl, lz = V.lerp(k, dz, q); m.position.set(o.x + cx * lx + sx * lz, o.y + 0.68 + Math.abs(Math.sin(t * 13)) * 0.12, o.z - sx * lx + cx * lz); if (q >= 1) { V.dispose(m); return true; } } }); }
  function finishLoad() { var l = G.ld, j = G.job; j.qual = l.q / j.n; endLd(); j.ph = 1; if (l.coach) A.horn('steam', true); P.tut.l = 1; J.count('wag', 0); beginLeg(); if (adam) G.auto = 1; }
  function endLd() { show('ld', false); show('drv', true); G.mode = 'drive'; if (G.gan) G.gan.g.visible = false; if (G.ld && G.ld.h) { V.dispose(G.ld.h); } G.ld = null; }
  function unload() { G.mode = 'unload'; G.ul = { i: 0, t: 0.5 }; show('drv', false); V.say(V.CARGO[G.job.c].w === 'coach' ? 'Sme v cieli! Cestujúci vystupujú.' : 'Sme v cieli! Vykladáme.'); }
  function updUnload(dt) {
    var u = G.ul, w = G.wag, i = Math.min(u.i, w.length - 1), o = wagPos(i, tmp), cx = Math.cos(o.ry), sx = Math.sin(o.ry), us = plat() * (V.CARGO[G.job.c].w === 'coach' ? 0.5 : -1); camTo(o.x + cx * 20 * us - sx * 7, o.y + (us > 0 ? 13 : 8), o.z - sx * 20 * us - cx * 7, o.x, o.y + 2.2, o.z, dt * 3); G.view = [o.x, o.z, 300, 900, 900]; u.t -= dt;
    if (u.i < w.length) { var c = w[u.i]; if (u.t < 0) { c.fill -= dt * 2.2; if (c.load && !V.CARGO[c.cargo].bulk) { c.load.position.y += dt * 9; c.load.position.x += dt * 14; } else T.setFill(c, Math.max(0, c.fill)); u.p = (u.p || 0) - dt; if (u.p < 0) { u.p = 0.07; if (V.CARGO[c.cargo].w === 'coach') { walker(u.i); A.pop(); u.p = 0.16; } else puff(o.x + cx * 2 * us, o.y + 1.4, o.z - sx * 2 * us, cx * 4 * us, 1, -sx * 4 * us, 1, 2.5, 0.7, V.CARGO[c.cargo].col, 0.8); } if (c.fill <= 0) { if (c.load) { c.load.visible = false; c.load.position.x = 0; } A.coin(); u.i++; u.t = 0.12; } } } else if (u.t < -0.5) finish();
  }
  function finish() {
    var j = G.job, to = W.byKey(j.to), st = 1, rew = j.rew, lost = j.lost || 0; if (j.inc < 1 && !lost && (!j.time || j.clock > 0) && !(j.t === 'fragile' && j.shake > 60)) st++; if (st === 2 && (j.perf >= 1 || adam) && j.qual > 0.66) st++; if (adam) st = 3; rew = Math.round(rew * (1 - 0.12 * lost) * (j.time && j.clock <= 0 ? 0.6 : 1) * (j.t === 'fragile' ? 1 - Math.min(0.5, j.shake / 200) : 1) * (0.8 + st * 0.1));
    var old = J.level(P.xp); P.xp += st; P.coins += rew; P.cn++; P.done++; P.lvl[j.to] = (P.lvl[j.to] || 0) + 1; P.lvl[j.from] = (P.lvl[j.from] || 0) + (P.done % 2); P.at = j.to; P.hour = G.hour; G.job = null; J.count('wag', j.n); if (j.perf) J.count('perf', j.perf); ui.coins(); V.store();
    setWagons([]); show('task', false); results(st, rew, old, to, P.lvl[j.to]);
  }
  function results(st, rew, old, to, lvl) {
    G.mode = 'res'; A.fan(); var nw = J.level(P.xp), up = nw.l > old.l, h = '<div class="bx"><div class="stars">'; for (var i = 0; i < 3; i++) h += STAR.replace('FF', i < st ? '#ffc93c' : '#3a4654').replace('<svg', '<svg ' + (i < st ? 'class="on" style="animation-delay:' + i * 0.25 + 's"' : '')); h += '</div><div class="row"><div class="coin" style="width:38px;height:38px"></div>+' + rew + '</div><div class="row">⭐ ' + nw.l + '<div class="lv"><i id="lvi" style="width:' + (up ? 0 : old.k * 100) + '%"></i></div></div>' + (to ? '<div class="row">' + siteI(to).replace('style="', 'style="font-style:normal;padding:5px 9px;border-radius:14px;') + ' 🏠 +' + '</div>' : '') + '<button class="bigb pul" id="rGo">▶</button></div>'; $('res').innerHTML = h; show('res', true); setTimeout(function () { var e = $('lvi'); if (e) e.style.width = nw.k * 100 + '%'; }, 80);
    V.say((st === 3 ? V.pick(['Fantastická práca!', 'Výborne, si majster rušňovodič!', 'Dokonalá jazda!']) : st === 2 ? 'Dobrá práca!' : 'Náklad je v cieli.') + (up ? ' Máš novú hodnosť, stupeň ' + nw.l + '!' : '') + (to && lvl % 2 === 1 ? ' Vďaka tebe tu postavili nové domy.' : ''));
    btn('rGo', function () { show('res', false); if (adam) { adamPick(); } else fade(function () { G.mode = 'drive'; show('drv', true); openMap(true); }); });
  }

  /* ================= TRIEDENIE ================= */
  function startYard(c) {
    G.mode = 'yard'; show('drv', false); show('task', true); $('task').firstElementChild.innerHTML = '🔀 <span id="yc">0/' + c.n + '</span>'; show('bar', false); $('strip').firstElementChild.style.width = 0; var o = { x: G.tr.cars[0].g.position.x, y: 400, z: G.tr.cars[0].g.position.z };
    W.chunkG.visible = W.siteG.visible = false; for (var k in W.liveLinks) W.liveLinks[k].gr.visible = false; G.tr.cars.forEach(function (q) { q.g.visible = false; }); G.autos.forEach(function (a) { a.t.cars.forEach(function (q) { q.g.visible = false; }); });
    G.yd = new V.Yard(S, { x: o.x, y: o.y, z: o.z, n: c.n, easy: adam, lv: J.level(P.xp).l, onOk: function (q) { confettiSmall(q.g.position.x + o.x, o.y + 4, q.g.position.z + o.z); }, onCount: function (Y) { $('yc').textContent = (Y.ok + Y.bad) + '/' + c.n; $('strip').firstElementChild.style.width = (Y.ok + Y.bad) / c.n * 100 + '%'; }, onDone: function (Y) { var st = Y.bad === 0 ? 3 : Y.bad <= Math.ceil(c.n * 0.2) ? 2 : 1; if (adam) st = 3; var rew = Math.round(c.rew * (0.4 + 0.6 * Y.ok / c.n)), old = J.level(P.xp); P.xp += st; P.coins += rew; P.cn++; ui.coins(); endYard(); show('task', false); results(st, rew, old, null, 0); } }); V.say(adam ? 'Vagóny sa kotúľajú z kopca. Ťukni na výhybku!' : 'Ťukaj na výhybky! Každý vagón patrí na koľaj so svojím obrázkom.');
  }
  function confettiSmall(x, y, z) { for (var i = 0; i < 9; i++) puff(x, y, z, (Math.random() - 0.5) * 8, 5 + Math.random() * 5, (Math.random() - 0.5) * 8, 0.7, 0.4, 1, CONF[i % 5], 1); }
  function endYard() { if (!G.yd) return; G.yd.close(); G.yd = null; W.chunkG.visible = W.siteG.visible = true; for (var k in W.liveLinks) W.liveLinks[k].gr.visible = true; G.tr.cars.forEach(function (q) { q.g.visible = true; }); }
  function updYard(dt) { var Y = G.yd, o = Y.opt; Y.update(dt); if (!G.yd) return; var k = cam.aspect < 1.5 ? 1.08 : 1; cam.position.set(o.x, o.y + 38 * k, o.z + 50 * k); cam.lookAt(o.x, o.y - 1, o.z - (cam.aspect > 1.7 ? 21 : 11)); G.view = null; }

  /* ================= ADAMKO ================= */
  function adamPick() {
    G.mode = 'wait'; G.job = null; show('drv', false); show('bShop', true); show('goal', false); var at = curSite() || W.byKey(P.at), m = V.SITE[at.type].makes.filter(function (c, i, a) { return a.indexOf(c) === i; }), all = Object.keys(V.CARGO), o = m.slice(0, 2); while (o.length < 3) { var c = V.pick(all); if (o.indexOf(c) < 0) o.push(c); } if (P.cn % 4 === 3) o[2] = 'yard'; show('pick', true); V.say('Čo povezieme? Ťukni na obrázok.');
    $('pick').innerHTML = '<div class="q">' + o.map(function (c) { return '<button class="card" data-c="' + c + '"><img src="' + T.wagThumb(c === 'yard' ? 'tovar' : c) + '"><div class="ft" style="font-size:52px">' + (c === 'yard' ? '🔀' : V.CARGO[c].e) + '</div></button>'; }).join('') + '</div>';
    Array.prototype.forEach.call($('pick').querySelectorAll('.card'), function (b) { btn(b, function () { show('pick', false); show('bShop', false); if (b.dataset.c === 'yard') { fade(function () { startYard({ n: 6, rew: 60 }); }); return; } G.job = { t: 'cargo', c: b.dataset.c, n: 3, from: at.key, to: '', rew: 60, ph: 0, inc: 0, perf: 0, qual: 1, shake: 0, clock: 0 }; P.cn++; weather(); load(); }); });
  }

  /* ================= PREKÁŽKY A UDALOSTI ================= */
  function clearObs() { G.obs.forEach(function (o) { if (o.g) V.dispose(o.g); if (o.t) o.t.remove(); }); G.obs = []; }
  function enterLink(it) {
    G.obs = G.obs.filter(function (o) { if (o.t && o.gone) return true; if (o.link === it.link && !o.done) return true; if (o.g) V.dispose(o.g); if (o.t) o.t.remove(); return false; });
    if (P.cn < 2 && !adam) return; if (G.obs.length) return; var L = it.link, lv = J.level(P.xp).l, r = Math.random, S1 = L.S, first = it.dir > 0;
    if (L.loop && !adam && r() < 0.62) { // protiidúci vlak vo výhybni
      var pt = r() < 0.55 ? 'm' : 'q', nx = N.opts({ link: L, dir: it.dir, part: first ? 'a' : 'b', st: 0, L: 0 }), idx = nx.list[0].part === pt ? 0 : 1; if (r() < 0.75) W.sw[nx.key] = idx;
      var cars = T.loco(V.loco((r() * 8) | 0)), kd = V.pick(['uhlie', 'drevo', 'tovar', 'ludia', 'ropa', 'auta']); for (var i = 0; i < 3; i++) { var w = T.wagon(kd, 0x1c3f7c, i); T.setFill(w, 1); cars.push(w); } cars.forEach(function (c) { S.add(c.g); }); var item = { link: L, part: pt, dir: -it.dir, seg: pt === 'm' ? L.parts[1] : L.q, L: L.parts[1].L }, t = new N.Train(cars, item, item.L - 52); t.ch = function (o) { return (r() * o.list.length) | 0; }; t.place(0); G.obs.push({ k: 'vlak', link: L, t: t, part: pt, key: nx.key, occ: idx }); }
    if (r() < (adam ? 0.55 : Math.min(0.75, 0.38 + lv * 0.02))) {
      for (var q = 0; q < 40; q++) { var a = Math.round(S1.N * (first ? 0.4 + r() * 0.45 : 0.15 + r() * 0.45)), bad = false; for (var e = a - 6; e <= a + 6; e++) if (S1.fl[e]) bad = true; if (bad || (L.cross && Math.abs(L.cross - a) < 14) || (L.loop && a > L.loop[0] - 34 && a < L.loop[1] + 34)) continue; var cold = W.temp(S1.P[a * 3], S1.P[a * 3 + 2]) < -0.3, k = V.pick(adam ? ['kravy'] : cold ? ['sneh', 'strom', 'kamene'] : ['kravy', 'strom', 'kamene', 'kravy']); G.obs.push(makeOb(k, L, a)); break; }
    }
  }
  function makeOb(k, L, i) {
    var P1 = L.S.P, g = new THREE.Group(), o = { k: k, link: L, i: i, g: g, hp: k === 'kravy' ? 1 : 6, mv: [] }, tx = P1[i * 3 + 3] - P1[i * 3], tz = P1[i * 3 + 5] - P1[i * 3 + 2]; g.position.set(P1[i * 3], P1[i * 3 + 1], P1[i * 3 + 2]); g.rotation.y = Math.atan2(tx, tz); var b = new V.Geo(), r = Math.random;
    if (k === 'kravy') { for (var q = 0; q < 4; q++) { b = new V.Geo(); V.cowGeo(b, q); var m = b.mesh(W.mVC, true); m.position.set((q - 1.5) * 1.5, 0.15, (r() - 0.5) * 6); m.rotation.y = r() * 6; m.scale.set(1.25, 1.25, 1.25); g.add(m); o.mv.push(m); } }
    else if (k === 'strom') { b.push(); b.at(-5, 0.75, 0, 1.45); b.tube(0, 0, 0, 11, 0.55, 0.3, 9, 0x5a4432, { top: 0xd6b07a }); for (q = 0; q < 9; q++) { b.push(); b.at(0, 0, 3 + q * 0.9, q * 2, 0, 0.9); b.cyl(0, 0, 0, 0.12, 0.03, 2.4, 4, 0x5a4432); b.pop(); } b.pop(); g.add(b.mesh(W.mVC, true)); var tl = new THREE.Mesh(V.treeGeos().list[0], W.mVC); tl.position.set(1.4, 1, 0.4); tl.rotation.z = -1.5; tl.scale.set(0.72, 0.72, 0.72); g.add(tl); }
    else { b.jit = 0.2; var D = new THREE.DodecahedronGeometry(1, 0).attributes.position; for (q = 0; q < 6; q++) { var s = k === 'sneh' ? 1.8 + r() * 0.6 : 0.7 + r() * 0.8, X = (q - 2.5) * 0.95, Z = (r() - 0.5) * 3; for (var f = 0; f < D.count; f += 3) b.tri([D.getX(f) * s + X, D.getY(f) * s * 0.8 + 0.4 * s, D.getZ(f) * s + Z], [D.getX(f + 1) * s + X, D.getY(f + 1) * s * 0.8 + 0.4 * s, D.getZ(f + 1) * s + Z], [D.getX(f + 2) * s + X, D.getY(f + 2) * s * 0.8 + 0.4 * s, D.getZ(f + 2) * s + Z], k === 'sneh' ? 0xf0f5fa : 0x8a8580); } g.add(b.mesh(W.mVC, true)); }
    S.add(g); return o;
  }
  var OBT = { kravy: ['🐄', 'Pozor, kravy na trati! Spomaľ a zatrúb!'], strom: ['🌳', 'Na trati leží strom! Zastav a potom naň ťukaj.'], kamene: ['🪨', 'Na trať spadli kamene! Zastav a potom na ne ťukaj.'], sneh: ['❄️', 'Závej na trati! Zastav a odprac sneh ťukaním.'] };
  function hitOb(o) { o.hp--; if (o.k === 'strom') A.saw(); else A.thud(0.7); var p = o.g.position; for (var i = 0; i < 4; i++) puff(p.x + (Math.random() - 0.5) * 5, p.y + 1.5, p.z + (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, 4, (Math.random() - 0.5) * 5, 0.8, 1.8, 0.7, o.k === 'strom' ? 0xc09060 : o.k === 'sneh' ? 0xffffff : 0xa09a90, 0.8); var s = 0.45 + 0.55 * Math.max(0, o.hp) / 6; o.g.scale.set(s, s, s); if (o.hp <= 0) { o.done = true; o.g.visible = false; V.say('Trať je voľná, môžeme ísť!'); A.coin(); } }
  function tapWorld(x, y) { var v = new THREE.Vector3(), hit = false; G.obs.forEach(function (o) { if (o.done || !o.g) return; v.copy(o.g.position); v.y += 1.5; v.project(cam); if (v.z < 1 && Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y) < 150 && v.distanceTo(cam.position) !== 0) { var d = o.g.position.distanceTo(cam.position); if (d > 90) return; hit = true; if (o.k === 'kravy') scare(o); else hitOb(o); } }); return hit; }
  function scare(o) { if (o.run) return; o.run = 1; A.moo(); }
  function horn() { A.horn(G.loco.k === 'express' || G.loco.k === 'electric' ? 'electric' : G.loco.k); G.hornT = G.t; if (G.loco.k === 'steam') { var f = G.tr.cars[0].g.position; puff(f.x, f.y + 4, f.z, 0, 5, 0, 1, 4, 1, 0xffffff, 0.9); } G.obs.forEach(function (o) { if (o.k === 'kravy' && !o.done && o.g.position.distanceTo(G.tr.cars[0].g.position) < 170) scare(o); }); if (G.crossD !== null && G.crossD < 190 && G.crossD > 0 && !G.crossH) { G.crossH = 1; J.count('horn', 1); if (!adam) { P.coins += 5; ui.coins(); ui.toast('📣 +5'); } } }

  /* ================= VLASTNÉ AUTOMATICKÉ VLAKY ================= */
  function makeAutos() { if (adam) return; P.autos.forEach(function (a, i) { addAuto(a, i); }); }
  function addAuto(a, i) { var L = W.linkByKey(a.l), k = V.pick(['uhlie', 'drevo', 'tovar', 'ludia', 'obilie', 'auta'], V.rng(i + 3)), cars = T.loco(V.loco(a.m)); for (var q = 0; q < 3; q++) { var w = T.wagon(k, 0x1f5a34, q); T.setFill(w, 1); cars.push(w); } cars.forEach(function (c) { S.add(c.g); }); var e = W.endOf(L, L.a), it = N.stItem(L.a, e ? 1 : -1, true), t = new N.Train(cars, it, it.L - 50); t.ch = function (o) { for (var z = 0; z < o.list.length; z++) if (o.loop ? o.list[z].part === 'm' : o.list[z].link === L) return z; return 0; }; G.autos.push({ t: t, L: L, wait: 6 + i * 5, v: 0, at: L.a }); }
  function autoSpot() { var used = {}; P.autos.forEach(function (a) { var L = W.linkByKey(a.l); used[L.a.key] = used[L.b.key] = 1; }); return Object.keys(P.links).map(W.linkByKey).find(function (L) { return !used[L.a.key] && !used[L.b.key]; }); }
  function updAutos(dt) {
    if (adam) return; var mine = G.items || [], cp = G.tr.cars[0].g.position; G.autos.forEach(function (a) {
      var t = a.t, it = t.cur(), busy = mine.some(function (m) { return m.link === a.L; }); if (it.site && a.wait > 0) { a.wait -= dt; if (a.wait <= 0) { if (busy) { a.wait = 3; } else { if (a.flip) { t.flip(); t.path[0].side = true; t.path[0].seg = t.path[0].site.seg2; a.flip = 0; } a.v = 0.1; } } }
      else { var end = t.path[t.path.length - 1], stop = end.site && end.site !== a.at ? end.st + end.L - 46 - t.D : 1e9; if (end.site && end.site !== a.at && !end.side) { end.side = true; end.seg = end.site.seg2; } var lim = Math.min(busy ? 32 : 17, Math.sqrt(2 * 1.2 * Math.max(0, stop)) + 0.3); a.v += clamp(lim - a.v, -2 * dt, 0.9 * dt); if (stop < 0.6) { a.v = 0; a.at = end.site; a.wait = 14; a.flip = 1; var e = Math.round(a.L.L * 0.025); P.coins += e; ui.coins(); } else t.move(a.v * dt); t.v = a.v; }
      var vis = Math.hypot(t.cars[0].g.position.x - cp.x, t.cars[0].g.position.z - cp.z) < 900 && G.mode !== 'yard'; if (vis || G.t < 1 || (G.fr & 15) === 0) t.place(dt); t.cars.forEach(function (c) { c.g.visible = vis; });
    });
  }

  /* ================= JAZDA ================= */
  function limits(items) { // najvyššia rýchlosť vzhľadom na zákruty pred nami
    var t = G.tr, D = t.D, v = 90, cur = 90; items.forEach(function (it) { if (it.site) { return; } var S1 = it.seg, a = Math.max(0, (D - t.len * 0.6 - it.st) / S1.ds | 0), b = Math.min(S1.N, (D + 420 - it.st) / S1.ds | 0); for (var q = a; q <= b; q += 2) { var i = it.dir > 0 ? q : S1.N - q, d = it.st + q * S1.ds - D, l = S1.lim[i]; if (d < 6) cur = Math.min(cur, l); v = Math.min(v, Math.sqrt(l * l + 2 * 1.3 * Math.max(0, d - 10))); } }); G.lim = cur; return v;
  }
  function drive(dt) {
    var t = G.tr, j = G.job, L = G.loco, first = t.cars[0].g.position; G.fr = (G.fr || 0) + 1; if (!t.path) return;
    var items = G.items = t.ahead(520), cur = t.cur(), tgt = target(), stop = null; if (j && j.time && j.ph && G.mode === 'drive' && j.clock > 0) { j.clock -= dt; if (j.clock <= 0) V.say('Čas vypršal, ale náklad ešte dovezieme.'); }
    if (adam && j && j.ph) { var ns = items.find(function (q) { return q.site && q.site.key !== j.from && q.st + q.L > t.D; }); if (ns) { tgt = ns.site; if (j.to !== tgt.key) { j.to = tgt.key; } } else tgt = null; }
    if (tgt) for (var i = 0; i < items.length; i++) if (items[i].site === tgt) { stop = items[i].st + items[i].L - 45; break; }
    if (stop === null && cur.site && cur.site === tgt) stop = cur.st + cur.L - 45; G.stopD = stop === null ? null : stop - t.D;
    var vc = limits(items), wagM = 1 + G.wag.reduce(function (s, w) { return s + 0.06 + 0.1 * Math.min(1, w.fill); }, 0) / Math.max(1, L.pow * 0.8);
    /* prekážky: vzdialenosť, varovanie, automatická záchranná brzda */
    var block = null, bt = ''; G.obs.forEach(function (o) {
      if (o.t) { updOncoming(o, items, dt); if (o.pass) return; var q = items.find(function (x) { return x.link === o.link && x.part === o.part; }); if (q && q.dir !== o.t.path[0].dir && q.st > t.D - 5) { var d1 = q.st - 4 - t.D; if (block === null || d1 < block) { block = d1; bt = 'vlak'; } } var lp = items.find(function (x) { return x.link === o.link && (x.part === 'm' || x.part === 'q'); }); if (lp && !o.said && lp.st - t.D < 380 && lp.st > t.D) { o.said = 1; A.horn('diesel', true); V.say('Oproti stojí vlak! Prehoď výhybku na voľnú koľaj.'); } o.near = lp ? lp.st - t.D : null; return; }
      if (o.done) return; if (o.run) { o.run += dt; o.mv.forEach(function (m, k) { var sd = k < 2 ? -1 : 1; m.rotation.y = sd * Math.PI / 2; m.position.x += sd * dt * (4 + k % 2); m.position.y = 0.15 + Math.abs(Math.sin(o.run * 11 + k)) * 0.35 - Math.max(0, Math.abs(m.position.x) - 3) * 0.16; }); if (o.run > 1.9) { o.clear = 1; } if (o.run > 7) o.done = true; if (o.clear) return; }
      var d = t.distTo(o.link, o.i, items); if (d === null || d < -3) return; d -= 9; if (d < 400 && !o.said) { o.said = 1; V.say(adam ? 'Kravy na trati! Zatrúb!' : OBT[o.k][1]); } if (d < 400) warn(OBT[o.k][0] + '<b>' + Math.max(0, Math.round(d / 10) * 10) + ' m</b>', 0.3); if (block === null || d < block) { block = d; bt = o.k; }
    });
    /* cudzí vlak na trati, na ktorú chceme vojsť */
    G.autos.forEach(function (a) { if (!a.t.cur().site || a.v > 0.05) { var q = items.find(function (x) { return x.link === a.L; }); if (q && t.D < q.st) { var d = q.st - 14 - t.D; if (block === null || d < block) { block = d; bt = 'cakaj'; } } } });
    if (bt === 'cakaj' && block < 120) warn('🚦', 0.4);
    var lastE = items[items.length - 1]; if (lastE.site && !N.next(lastE, null)) { var de = lastE.st + lastE.L - 12 - t.D; if (block === null || de < block) { block = de; bt = 'koniec'; } }
    /* páka / autopilot */
    var lev = G.lev, a = 0, v = t.v, br = false;
    if (adam) { var go = j && j.ph && G.mode === 'drive', vt = go ? Math.min(15.5, vc) : 0; if (stop !== null) vt = Math.min(vt, Math.sqrt(2 * 1.1 * Math.max(0, stop - t.D)) + 0.15); if (block !== null) vt = Math.min(vt, Math.sqrt(2 * 1.6 * Math.max(0, block - 4))); a = clamp((vt - v) * 1.5, -3.2, 1.5); br = a < -0.4; lev = a > 0.1 ? 0.7 : 0; if (go && stop !== null && stop - t.D < 0.4) { a = -9; } }
    else { if (G.mode !== 'drive') lev = -1; if (lev > 0.06) a = lev * 1.5 * L.pow / wagM * Math.max(0, 1 - Math.pow(Math.abs(v) / L.vmax, 2)) * (G.rev ? -1 : 1) * (Math.abs(v) < 6 ? 1.25 : 1); if (lev < -0.06) { br = true; } var drag = 0.03 + 0.00022 * v * v; a -= Math.sign(v) * Math.min(drag, Math.abs(v) / dt); if (G.rev && v < -7) a = Math.max(a, 0); }
    var p1 = t.pos(t.D, tmp).y, p2 = t.pos(t.D - 40, tmp2).y, gr = (p1 - p2) / 40; if (!adam) a -= gr * 4 * (Math.abs(v) > 0.3 ? 1 : 0);
    if (br && !adam) { var b = 2.6 * -lev; v = v > 0 ? Math.max(0, v - b * dt) : Math.min(0, v + b * dt); if (lev > -1) v += (Math.abs(v) > 0 ? a : 0) * dt; } else { var v0 = v; v += a * dt; if (!G.rev && v < 0) v = 0; if (G.rev && v > 0 && v0 <= 0) v = Math.min(v, 0); if (lev <= 0.06 && Math.abs(v) < 0.05) v = 0; }
    if (block !== null && v > 0) { var need = v * v / (2 * 4.6) + 2.5; if (block < need) { v = Math.max(0, v - 5.2 * dt); br = true; if (!G.emg && v > 3 && !adam) { G.emg = 1; j && (j.inc += 1); A.bad(); warn('✋', 1.4); V.say(bt === 'vlak' ? 'Stop! Táto koľaj je obsadená. Prehoď výhybku.' : bt === 'cakaj' ? 'Červená. Počkáme, kým prejde vlak.' : bt === 'koniec' ? 'Tu trať končí. Otoč vlak alebo cúvaj.' : 'Záchranná brzda!'); G.lev = 0; setLev(); } if (block < 0.6) v = 0; } } if (v === 0) G.emg = 0;
    /* rýchla zákruta */
    var ov = v / G.lim; t.roll = V.lerp(t.roll || 0, adam ? 0 : clamp((ov - 0.9) * 0.22, 0, 0.13) * turn(t), dt * 3); if (!adam && ov > 1.1) { warn('🐢<b>' + Math.floor(G.lim * 3.6 / 10) * 10 + '</b>', 0.3); if (!G.fast) V.say('Pomaly, zákruta!', { minor: 1 }); G.fast = (G.fast || 0) + dt * (ov - 1); if (Math.random() < dt * 14) { var bw = t.cars[(Math.random() * t.cars.length) | 0].g.position; puff(bw.x, bw.y + 0.3, bw.z, (Math.random() - 0.5) * 6, 2, (Math.random() - 0.5) * 6, 0.25, 0.1, 0.35, 0xffc050, 1); } if (G.fast > 0.75) { G.fast = 0.01; lose(); } } else if (ov < 1) G.fast = Math.max(0, (G.fast || 0) - dt);
    if (j && j.t === 'fragile' && j.ph) { var ac = Math.abs(v - t.v) / dt; if (ac > 1.7) j.shake += (ac - 1.7) * dt * 9; if (ov > 1.05) j.shake += dt * 14; j.shake = Math.min(100, j.shake); }
    /* pohyb */
    t.v = v; var ent = t.move(v * dt); if (ent) { if (ent.link && (!ent.link.loop || ent.part === (ent.dir > 0 ? 'a' : 'b'))) { enterLink(ent); G.crossH = 0; if (!P.tut.d) { P.tut.d = 1; } } if (ent.sw) A.clack(v); if (ent.site) { P.at = ent.site.key; if (!adam && j && ent.site !== tgt && v > 1) { V.say('Prechádzame cez stanicu ' + ent.site.name + '.', { minor: 1 }); } } } P.kmA = (P.kmA || 0) + Math.abs(v) * dt; if (P.kmA > 100) { J.count('km', P.kmA / 1000); P.kmA = 0; }
    t.place(dt);
    /* zvuky, dym */
    var ck = Math.floor(t.D / 13); if (ck !== G.ck) { G.ck = ck; if (Math.abs(v) > 1.5) A.clack(Math.abs(v)); } var pw = lev > 0 ? lev : 0; A.layers(Math.abs(v), pw, L.k === 'express' ? 'electric' : L.k, br, W.wx.rain, G.inTun);
    var sm = t.cars[0].smoke; if (sm) { var hz = t.cars[0].g; G.sv = (G.sv || (G.sv = new THREE.Vector3())).set(sm[0], sm[1], sm[2]).applyMatrix4(hz.matrixWorld); if (L.k === 'steam') { var cf = Math.floor(t.D / (Math.PI * 0.8 * 0.5)); if (cf !== G.cf && Math.abs(v) > 0.05) { G.cf = cf; if (Math.abs(v) < 17 || cf % 2) A.chuff(pw * 0.8 + 0.12, Math.abs(v)); if (!G.inTun && (Math.abs(v) < 9 || cf % 2 === 0)) puff(G.sv.x, G.sv.y, G.sv.z, (Math.random() - 0.5), 4.5 + pw * 3, (Math.random() - 0.5), 0.8, 4 + pw * 3, 1.7, pw > 0.5 ? 0xb4b4b8 : 0xf0f0f2, 0.42 + pw * 0.25); } else if (Math.abs(v) < 0.05 && Math.random() < dt * 2) puff(G.sv.x, G.sv.y, G.sv.z, 0, 1.6, 0, 0.6, 2.2, 1.8, 0xffffff, 0.35); } else if (pw > 0.2 && !G.inTun && Math.random() < dt * 9 * pw) puff(G.sv.x, G.sv.y, G.sv.z, 0, 3, 0, 0.5, 2.5, 0.9, 0x55555a, 0.35 * pw); }
    /* priecestie */
    G.crossD = null; items.forEach(function (it) { if (it.link && it.link.cross !== undefined) { var d = t.distTo(it.link, it.link.cross, items); if (d !== null && d > -10) G.crossD = d; } }); if (G.crossD !== null && G.crossD < 200 && G.crossD > 20 && !G.crossH && !adam) { warn('📣', 0.3); if (!P.tut.h) { P.tut.h = 1; V.say('Blíži sa priecestie. Zatrúb!'); } }
    /* príchod do stanice */
    var c2 = t.cur(); if (G.mode === 'drive' && j && tgt && c2.site === tgt && Math.abs(v) < 0.06 && stop !== null) { var er = Math.abs(t.D - stop); if (er < 75 && (lev <= 0.06 || adam)) { G.stT = (G.stT || 0) + dt; if (G.stT > 0.45) { G.stT = 0; if (er < 3 && !adam) { j.perf++; V.say('Presné zastavenie!'); A.coin(); ui.toast('🎯 +10'); P.coins += 10; ui.coins(); confetti(first.x, first.y + 5, first.z); } arrive(); } } } else G.stT = 0;
    hud(dt, items, stop, vc, block);
  }
  function turn(t) { t.pos(t.D, tmp); t.pos(t.D - 12, tmp2); var ax = tmp.x - tmp2.x, az = tmp.z - tmp2.z; t.pos(t.D - 24, tmp); var bx = tmp2.x - tmp.x, bz = tmp2.z - tmp.z; return ax * bz - az * bx > 0 ? 1 : -1; }
  function lose() { var j = G.job; if (!j) return; j.inc++; var w = G.wag.filter(function (c) { return c.load && c.load.visible && c.fill > 0; }), c = w[w.length - 1]; A.crash(); if (!c) { V.say('Išiel si príliš rýchlo!'); return; } j.lost = (j.lost || 0) + 1; var m = c.load.clone(); m.geometry = c.load.geometry.clone(); c.load.updateWorldMatrix(true, false); c.load.matrixWorld.decompose(m.position, m.quaternion, m.scale); S.add(m); T.setFill(c, 0); var s = turn(G.tr), ry = c.g.rotation.y, vx = -Math.cos(ry) * -s * 7, vz = Math.sin(ry) * -s * 7, vy = 5, fx = Math.sin(ry) * G.tr.v * 0.7, fz = Math.cos(ry) * G.tr.v * 0.7, g0 = c.g.position.y - 1.5; G.fx.push({ t: 0, f: function (t, dt) { vy -= 14 * dt; m.position.x += (vx + fx) * dt; m.position.y += vy * dt; m.position.z += (vz + fz) * dt; m.rotation.z += dt * 2.5; m.rotation.x += dt; if (m.position.y < g0 && vy < 0) { vy *= -0.3; vx *= 0.5; vz *= 0.5; fx *= 0.5; fz *= 0.5; m.position.y = g0; if (t < 2) A.thud(0.7); } if (t > 5) { V.dispose(m); return true; } } }); V.say('Ojoj! Išiel si príliš rýchlo a vypadol náklad.'); }
  function updOncoming(o, items, dt) { var t = o.t, me = G.tr; if (!o.pass) { var cu = me.itemAt(me.D - me.len); if (cu.link === o.link && (cu.part === 'm' || cu.part === 'q') && cu.part !== o.part) { o.pass = 1; A.horn('diesel', true); } } if (o.pass) { o.v = Math.min(14, (o.v || 0) + dt * 0.8); t.v = o.v; t.move(o.v * dt); if (t.cars[0].g.position.distanceTo(me.cars[0].g.position) > 700) { o.done = o.gone = 1; o.t.cars.forEach(function (c) { c.g.visible = false; }); } } t.place(dt); if (o.gone) { t.remove(); G.obs.splice(G.obs.indexOf(o), 1); } }

  /* ---------- prístroje a výhybky ---------- */
  var gc = $('gauge').getContext('2d');
  function gauge(v, lim, mx) { var c = gc, k = Math.max(90, Math.ceil(mx * 3.6 / 30) * 30), a0 = Math.PI * 0.75, a1 = Math.PI * 1.5; c.clearRect(0, 0, 336, 336); c.fillStyle = 'rgba(12,18,26,.82)'; c.beginPath(); c.arc(168, 168, 162, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); var l = clamp(lim * 3.6 / k, 0, 1); c.lineWidth = 17; c.strokeStyle = '#39c86e'; c.beginPath(); c.arc(168, 168, 138, a0, a0 + a1 * l); c.stroke(); if (l < 1) { c.strokeStyle = '#e0412f'; c.beginPath(); c.arc(168, 168, 138, a0 + a1 * l, a0 + a1); c.stroke(); } c.strokeStyle = '#fff'; c.lineWidth = 4; for (var i = 0; i <= k; i += 10) { var a = a0 + a1 * i / k, r = i % 30 ? 116 : 106; c.beginPath(); c.moveTo(168 + Math.cos(a) * r, 168 + Math.sin(a) * r); c.lineTo(168 + Math.cos(a) * 126, 168 + Math.sin(a) * 126); c.stroke(); } var n = a0 + a1 * clamp(v * 3.6 / k, 0, 1.03); c.strokeStyle = '#ffc93c'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(168 - Math.cos(n) * 22, 168 - Math.sin(n) * 22); c.lineTo(168 + Math.cos(n) * 112, 168 + Math.sin(n) * 112); c.stroke(); c.lineCap = 'butt'; c.fillStyle = '#fff'; c.beginPath(); c.arc(168, 168, 14, 0, 7); c.fill(); c.font = '800 58px -apple-system,Arial'; c.textAlign = 'center'; c.fillText(Math.round(Math.abs(v) * 3.6), 168, 278); }
  function setLev() { var l = $('lev'), h = l.clientHeight || 290; l.querySelector('.kn').style.top = (h / 2 + 0.06 * h - G.lev * (h / 2 - 34) * (G.lev > 0 ? 1.06 : 0.86)) + 'px'; }
  (function () { var l = $('lev'), id = null; function mv(e) { var r = l.getBoundingClientRect(), y = (r.top + r.height * 0.56 - e.clientY) / (r.height * 0.4); G.lev = Math.abs(y) < 0.12 ? 0 : clamp(y, -1, 1); setLev(); } l.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); A.init(); id = e.pointerId; try { l.setPointerCapture(id); } catch (x) {} mv(e); }); l.addEventListener('pointermove', function (e) { if (e.pointerId === id) mv(e); }); ['pointerup', 'pointercancel'].forEach(function (n) { l.addEventListener(n, function (e) { if (e.pointerId === id) id = null; }); }); })();
  function hideSw() { show('sw', false); G.swK = ''; arrows.forEach(function (a) { a.visible = false; }); zone.visible = pillar.visible = false; $('lev').className = 'hit'; }
  function nextSite(o) { var L = o.link; return o.part === 'm' || o.part === 'q' ? null : (o.dir > 0 ? L.b : L.a); }
  function hud(dt, items, stop, vc, block) {
    var t = G.tr, j = G.job, sw = null; if ((G.fr & 1) === 0 && !adam) gauge(t.v, G.lim, G.loco.vmax);
    for (var i = 1; i < items.length; i++) if (items[i].sw && items[i].st > t.D + 1 && items[i].st - t.D < (adam ? 330 : 420)) { sw = items[i]; break; } if (G.mode !== 'drive' || (adam && !(j && j.ph))) sw = null;
    var cur = t.cur(), tg = target(), goodI = -1; if (adam) tg = null;
    if (sw && tg && !sw.sw.loop) { var from = items[items.indexOf(sw) - 1].site, bc = 1e9; sw.sw.list.forEach(function (o, q) { var s = nextSite(o), d = W.endOf(o.link, s) === 0 ? 1 : -1, r = s === tg ? [] : N.route(s, d, tg); if (r) { var c = o.link.L + J.dist(r) + r.filter(function (x) { return x.flip; }).length * 200; if (c < bc) { bc = c; goodI = q; } } }); }
    var occ = -1; if (sw) G.obs.forEach(function (o) { if (o.t && o.key === sw.sw.key && !o.pass) occ = o.occ; });
    var key = sw ? sw.sw.key + occ + sw.swi + goodI + '|' + (sw.st - t.D < 230) : ''; if (key !== G.swK) {
      G.swK = key; show('sw', !!sw); if (sw) { $('sw').innerHTML = sw.sw.list.map(function (o, q) { var s = nextSite(o), e = s ? '<em>' + V.SITE[s.type].e + '</em>' : occ === q ? '<em>🚂</em>' : ''; return '<button data-q="' + q + '" class="' + (q === sw.swi ? 'on' : '') + (q === goodI && !sw.sw.loop && (P.cn < 4 || sw.st - t.D < 230) ? ' star' : '') + '"><svg viewBox="0 0 48 60" style="' + (q ? 'transform:scaleX(-1)' : '') + '"><path d="M36 56V40C36 26 22 28 18 14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M8 20 16 5l14 10z" fill="#fff"/></svg>' + e + '</button>'; }).join(''); Array.prototype.forEach.call($('sw').children, function (b) { on(b, function () { var q = +b.dataset.q; if (V.W.sw[sw.sw.key] === q || (V.W.sw[sw.sw.key] === undefined && !q)) return; W.sw[sw.sw.key] = q; A.sw(); }); }); if (!P.tut.s) { P.tut.s = 1; V.say(adam ? 'Kam pôjdeme? Vyber si cestu!' : 'Výhybka! Vyber smer podľa obrázka. Vlajočka ukazuje správnu cestu.'); } }
    }
    if (sw && goodI >= 0 && goodI !== sw.swi && sw.st - t.D < 150 && G.swW !== sw.sw.key + P.cn) { G.swW = sw.sw.key + P.cn; V.say('Prehoď výhybku!'); }
    arrows.forEach(function (a, q) { a.visible = !!sw; if (!sw) return; var s = 6 + q * 6 + (G.t * 9 % 6), S1 = sw.seg, f = sw.dir > 0 ? s : S1.L - s; W.segPos(S1, f, tmp); W.segPos(S1, sw.dir > 0 ? f + 1 : f - 1, tmp2); a.position.set(tmp.x, tmp.y + 0.42, tmp.z); a.rotation.y = Math.atan2(tmp2.x - tmp.x, tmp2.z - tmp.z); });
    var zo = stop !== null && stop - t.D < 500 && G.mode === 'drive' && j; zone.visible = pillar.visible = !!zo; if (zo) { t.ahead && posAhead(items, stop, tmp); zone.position.set(tmp.x, tmp.y + 0.36, tmp.z); zone.rotation.y = tmp.ry; pillar.position.set(tmp.x, tmp.y + 13, tmp.z); pillar.material.opacity = 0.16 + 0.08 * Math.sin(G.t * 4); }
    /* rady pre páku */
    if (!adam) { var lc = 'hit', d = stop === null ? 1e9 : stop - t.D; if (d < 1e8 && d > 0 && t.v * t.v / (2 * 1.75) > d - 4 || t.v > vc * 1.04 || (block !== null && t.v * t.v / (2 * 1.6) > block - 25)) lc += ' brk'; else if (t.v < 0.5 && G.lev <= 0 && j && G.mode === 'drive' && (d > 8) && (block === null || block > 15) && !needFlip()) lc += ' go'; if ($('lev').className !== lc) $('lev').className = lc; }
    var st = t.v === 0 && G.mode === 'drive' && !adam; show('bFlip', st && !!cur.site); show('bRev', st || G.rev); $('bRev').style.background = G.rev ? '#c8781a' : ''; $('bFlip').classList.toggle('pul', st && needFlip());
    if (j) { // reťaz staníc na ceste
      if ((G.fr % 20) === 0 || !G.chainK) { var base = null, dir = 1, rt, hd = ''; if (adam) { rt = []; } else { if (cur.site) { base = cur.site; dir = cur.dir; } else { base = nextSite({ link: cur.link, dir: cur.dir }); dir = W.endOf(cur.link, base) === 0 ? 1 : -1; hd = siteI(base, 'n') + '<b>›</b>'; } rt = base === tg ? [] : N.route(base, dir, tg) || []; } G.rt = rt; var h = hd + rt.filter(function (q) { return q.link; }).slice(0, 5).map(function (q, k) { return siteI(q.s, !hd && !k ? 'n' : ''); }).join('<b>›</b>'); if (!h && tg) h = siteI(tg, 'n'); if (adam) h = '🚂 ➜ 🚉'; if (h !== G.chainK) { G.chainK = h; $('chain').innerHTML = h; } G.left = J.dist(rt) + (cur.link ? cur.st + cur.L - t.D + 200 : 0); if (!G.legL || G.left > G.legL) G.legL = Math.max(G.left, 1); }
      var lf = stop !== null ? Math.max(0, stop - t.D) : G.left || 0; $('strip').firstElementChild.style.width = clamp(100 - lf / (G.legL || 800) * 100, 2, 100) + '%'; if (j.time || j.t === 'fragile') { var e = $('bar').firstElementChild, pc = j.time ? j.clock / j.time * 100 : 100 - j.shake; e.style.width = clamp(pc, 0, 100) + '%'; e.style.background = pc > 40 ? '#5fc8ff' : '#ff5d4a'; }
    }
  }
  function needFlip() { return !!(G.rt && G.rt[0] && G.rt[0].flip); }
  function posAhead(items, D, o) { var it = items.find(function (q) { return D >= q.st && D <= q.st + q.L; }) || G.tr.itemAt(D), s = D - it.st, S1 = it.seg, a = {}, f = it.dir > 0 ? s : it.L - s; W.segPos(S1, f, o); W.segPos(S1, f + (it.dir > 0 ? 2 : -2), a); o.ry = Math.atan2(a.x - o.x, a.z - o.z); return o; }

  /* ================= KAMERA ================= */
  var cp = new THREE.Vector3(), cl = new THREE.Vector3(), cInit = false;
  function camTo(x, y, z, lx, ly, lz, k) { k = cInit ? Math.min(1, k) : 1; cInit = true; cp.x += (x - cp.x) * k; cp.y += (y - cp.y) * k; cp.z += (z - cp.z) * k; cl.x += (lx - cl.x) * k; cl.y += (ly - cl.y) * k; cl.z += (lz - cl.z) * k; cam.position.copy(cp); cam.lookAt(cl); }
  function tunAt(it, D) { if (!it || !it.link || !it.link.tg) return null; var S1 = it.seg, q = (D - it.st) / S1.ds, i = S1.i0 + (it.dir > 0 ? q : S1.N - q); return it.link.tg.find(function (t) { return i > t.a + 0.2 && i < t.b - 0.2; }) || null; }
  function setTun(L, tg) { if (G.inTun === tg) return; if (G.inTun) G.inTun.g.visible = false; G.inTun = tg; W.chunkG.visible = W.siteG.visible = !tg; W.sky.visible = !tg; for (var k in W.liveLinks) W.liveLinks[k].gr.visible = !tg || W.liveLinks[k] === L; if (tg) tg.g.visible = true; }
  function driveCam(dt) {
    var t = G.tr, D = t.D, c = t.cars[0].g, ry = c.rotation.y, m = G.cam; if (adam && m === 1) m = 0; var bk = m === 1 ? -(t.cars[0].front || 5) * -1 + 1.5 : m === 0 ? 27 : 0; G.yaw *= G.drag ? 1 : Math.max(0, 1 - dt * 0.8); if (m === 0) { if (tunAt(t.itemAt(D - 12), D - 12)) bk = 12; else while (bk > 12 && tunAt(t.itemAt(D - bk), D - bk)) bk--; } var cd = m === 1 ? D - 0.4 : D - bk, it = t.itemAt(cd), tn = tunAt(it, cd), a = {}, b = {};
    if (tn) { t.pos(cd, a); t.pos(cd + 22, b); setTun(it.link, tn); W.mBright.color.copy(S.fog.color).multiplyScalar(1.15); camTo(a.x, a.y + (m === 1 ? 3.6 : 5.5), a.z, b.x, b.y + 2.6, b.z, 1); }
    else {
      setTun(null, null); var near = 0; for (var q = 8; q <= 56; q += 8) if (tunAt(t.itemAt(Math.min(cd + q, D)), Math.min(cd + q, D))) { near = 1 - (q - 8) / 56; break; } for (q = 6; q < 40 && !near; q += 8) if (tunAt(t.itemAt(cd - q), cd - q)) near = 1 - q / 40;
      if (m === 1) { t.pos(D - 0.4, a); t.pos(D + 26, b); camTo(a.x, a.y + 3.7, a.z, b.x + Math.sin(ry + G.yaw) * 26 * Math.abs(Math.sin(G.yaw)), b.y + 2.2, b.z, dt * 14); }
      else if (m === 2) { if (!G.side || G.side.distanceTo(c.position) > 95) { var ah = t.v > 1 ? 62 : 20; var its = G.items || t.ahead(200); posAhead(its, D + ah, a); var s = Math.random() < 0.5 ? 1 : -1; G.side = new THREE.Vector3(a.x + Math.cos(a.ry) * 13 * s, 0, a.z - Math.sin(a.ry) * 13 * s); G.side.y = Math.max(W.terrain(G.side.x, G.side.z).h + 2, a.y + 1.5) + 1.5 + Math.random() * 3; cInit = false; cl.copy(c.position); } camTo(G.side.x, G.side.y, G.side.z, c.position.x, c.position.y + 2, c.position.z, dt * 6); cam.position.copy(G.side); cp.copy(G.side); cam.lookAt(cl); }
      else { t.pos(D - bk, a); t.pos(D + 20, b); var dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; var an = G.yaw, ex = dx * Math.cos(an) + dz * Math.sin(an), ez = dz * Math.cos(an) - dx * Math.sin(an), k = 1 - near, px = c.position.x - ex * (bk - 3), pz = c.position.z - ez * (bk - 3), sd = 7.5 * k, hh = V.lerp(5.2, 11.5, k); if (near) { px = V.lerp(px, a.x, near); pz = V.lerp(pz, a.z, near); } px += dz * sd; pz -= dx * sd; var ty = W.terrain(px, pz).h + 2.5; camTo(px, near > 0.5 ? a.y + hh : Math.max(a.y + hh, ty), pz, c.position.x + dx * 16, c.position.y + 2.6, c.position.z + dz * 16, dt * (near ? 16 : 7)); }
    }
    G.view = [cam.position.x, cam.position.z, 330, 1080, 1050];
  }

  /* ================= DEPO ================= */
  var SH = null;
  function openShop() { closeMap(); show('drv', false); show('task', false); SH = { i: P.loco, was: P.loco }; G.mode = 'shop'; show('shop', true); show('pick', false); $('bCam').classList.add('hid'); show('bMap', false); shopShow(); V.say('Depo! Tu si môžeš vybrať lokomotívu.'); }
  function shopShow() {
    var d = V.loco(SH.i), own = P.own.indexOf(SH.i) >= 0 || (adam && SH.i < 8), at = curSite(), dir = G.tr.cur().dir; P.loco = SH.i; setTrain(at, dir, []); if (!own) P.loco = SH.was; var ac = 350 + P.autos.length * 250, spot = adam ? null : autoSpot();
    $('shop').innerHTML = '<div class="bot"><button class="arr" id="sL">◀</button><div class="st"><div class="row" style="justify-content:center;font-size:24px">' + d.n + '</div><div class="sb">⚡<span><i style="width:' + Math.min(100, d.vmax / 62 * 100) + '%"></i></span></div><div class="sb">💪<span><i style="width:' + Math.min(100, d.pow / 4.6 * 100) + '%"></i></span></div><div class="sb">🚃<span><i style="width:' + d.max * 10 + '%"></i></span></div></div><button class="arr" id="sR">▶</button><button class="bigb" id="sB" style="' + (own ? '' : P.coins >= d.cost ? 'background:linear-gradient(#ffd75f,#d8930f)' : 'background:#555') + '">' + (own ? '✓' : '<div class="coin" style="width:38px;height:38px"></div><span style="font-size:34px">' + d.cost + '</span>') + '</button>' + (adam ? '' : '<button class="act" id="sA" style="width:128px;height:104px;flex-direction:column;font-size:30px;' + (spot && P.coins >= ac ? '' : 'opacity:.5') + '">🚃+🤖<div class="row" style="font-size:20px;gap:5px"><div class="coin"></div>' + ac + '</div></button>') + '</div>';
    btn('sL', function () { SH.i = Math.max(0, SH.i - 1); shopShow(); }); btn('sR', function () { SH.i = Math.min(adam ? 7 : Math.max.apply(null, P.own) + 4 < 8 ? 8 : Math.max.apply(null, P.own) + 4, SH.i + 1); shopShow(); });
    btn('sB', function () { if (own) { P.loco = SH.i; closeShop(); } else if (P.coins >= d.cost) { P.coins -= d.cost; P.own.push(SH.i); P.loco = SH.was = SH.i; ui.coins(); A.fan(); V.say('Nová lokomotíva! ' + d.n + '!'); shopShow(); } else { A.bad(); V.say('Na túto lokomotívu si ešte musíš zarobiť.'); } });
    if (!adam) btn('sA', function () { if (!spot) { A.bad(); V.say('Najprv postav ďalšie trate, aby mal kde jazdiť.'); return; } if (P.coins < ac) { A.bad(); V.say('Samojazdiaci vlak je drahší. Ešte zarob.'); return; } P.coins -= ac; P.autos.push({ l: spot.key, m: (P.autos.length * 3 + 1) % 8 }); addAuto(P.autos[P.autos.length - 1], P.autos.length - 1); ui.coins(); A.fan(); V.say('Kúpil si vlak, ktorý jazdí sám a zarába ti peniaze!'); shopShow(); });
  }
  function closeShop() { show('shop', false); if (P.own.indexOf(P.loco) < 0 && !adam) P.loco = SH.was; setTrain(curSite(), G.tr.cur().dir, []); V.store(); if (adam) adamPick(); else { G.mode = 'drive'; openMap(false); } }
  function shopCam(dt) { var c = G.tr.cars[0].g, sd = -G.tr.cur().dir, a = c.rotation.y + sd * (0.85 + Math.sin(G.t * 0.3) * 0.4); camTo(c.position.x + Math.sin(a) * 19, c.position.y + 4.2, c.position.z + Math.cos(a) * 19, c.position.x, c.position.y + 0.9, c.position.z, dt * 3); G.view = [c.position.x, c.position.z, 300, 900, 900]; }

  /* ================= TLAČIDLÁ A DOTYKY ================= */
  btn('wM', function () { start('matko'); }); btn('wA', function () { start('adamko'); });
  on('horn', horn); btn('bSay', function () { var j = G.job; if (j && G.mode === 'drive' && !adam) { var t = target(); V.say(needFlip() ? 'Otoč vlak. Ťukni na dve šípky.' : (j.ph ? 'Odvez náklad. Cieľ je ' : 'Choď naložiť. Cieľ je ') + V.SITE[t.type].n + ' ' + t.name + '.'); } else if (V.lastSay) V.say(V.lastSay); });
  btn('bCam', function () { G.cam = (G.cam + 1) % 3; if (adam && G.cam === 1) G.cam = 2; G.side = null; cInit = false; V.SAVE.set.cam = G.cam; V.store(); });
  btn('bMap', function () { if (G.mode === 'map') { closeMap(); nearTracks(); show('task', !!G.job); G.lev = 0; setLev(); } else if (G.mode === 'drive' && G.job) { G.lev = 0; setLev(); setTun(null, null); openMap(false); } });
  btn('bShop', function () { openShop(); });
  btn('bFlip', function () { fade(function () { if (G.mode !== 'drive' || G.tr.v !== 0) return; G.tr.flip(); G.rev = false; G.tr.place(0); clearObs(); G.rt = null; G.chainK = ''; G.fr = 19; cInit = false; A.horn(G.loco.k === 'steam' ? 'steam' : 'diesel', true); }); });
  btn('bRev', function () { G.rev = !G.rev; V.say(G.rev ? 'Cúvame. Potiahni páku hore.' : 'Ideme dopredu.', { minor: 1 }); });
  btn('bHome', function () { V.store(); P.last = Date.now(); if (P) { V.store(); } fade(toMenu); });
  on('ldb', function () { ldTap(true); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { $('ldb').addEventListener(n, function () { ldTap(false); }); });
  function toMenu() { if (G.yd) endYard(); if (G.bd) { P.coins += G.bd.L.cost; S.remove(G.bd.rib, G.bd.m); W.rebuildLink(G.bd.L); W.building = null; G.bd = null; } if (G.ld) endLd(); closeMap(); setTun(null, null);['pick', 'shop', 'res', 'hud', 'map'].forEach(function (i) { show(i, false); }); hideSw(); V.store(); A.quiet(); clearObs(); G.job = null; G.mode = 'menu'; show('menu', true); G.menuA = 0; if (G.tr) { var s = curSite() || W.byKey(P.at); setTrain(s, 1, []); } }
  var pts = {}, pn = 0, pd = 0;
  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); A.init(); V.primeVoice(); pts[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: G.t }; pn = Object.keys(pts).length; pd = 0; if (G.mode === 'yard' && G.yd) G.yd.tap(cam, e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (G.mode === 'build') buildDrag(e.clientX, e.clientY); if (G.mode === 'load') ldTap(true); if (G.mode === 'drive' && tapWorld(e.clientX, e.clientY)) delete pts[e.pointerId]; });
  cv.addEventListener('pointermove', function (e) { var p = pts[e.pointerId]; if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (G.mode === 'build') buildDrag(p.x, p.y); if (G.mode === 'drive') { G.drag = 1; G.yaw = V.wrapA(G.yaw - dx * 0.006); } if (G.mode === 'map') { var k = Object.keys(pts); if (k.length === 1) { var f = M.h * 1.25 / innerHeight; M.x -= dx * f; M.z -= dy * f * 1.15; M.tx = undefined; } else if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a.x - b.x, a.y - b.y); if (pd) M.h = clamp(M.h * pd / d, 500, 2400); pd = d; M.tx = undefined; } } });
  ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function (e) { delete pts[e.pointerId]; pd = 0; G.drag = 0; if (G.mode === 'load') ldTap(false); }); });
  ['gesturestart', 'touchmove', 'contextmenu'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  window.addEventListener('keydown', function (e) { var k = e.key; if (k === 'ArrowUp' || k === 'w') { G.lev = clamp(G.lev + 0.25, -1, 1); setLev(); } else if (k === 'ArrowDown' || k === 's') { G.lev = clamp(G.lev - 0.25, -1, 1); setLev(); } else if (k === ' ') horn(); else if (k === 'ArrowLeft' || k === 'ArrowRight') { var b = $('sw').children[k === 'ArrowLeft' ? 0 : 1]; if (b) b.dispatchEvent(new PointerEvent('pointerdown')); } });

  /* ================= SLUČKA ================= */
  var fr = new THREE.Frustum(), m4 = new THREE.Matrix4(), foc = new THREE.Vector3(), fpsT = 0, fpsN = 0, last = 0;
  function update(dt) {
    G.t += dt; if (!W) return; if (G.hour === undefined) G.hour = P ? P.hour : 9;
    var m = G.mode; if (G.tr && !G.tr.dead0 && m !== 'yard' && m !== 'menu') { if (m === 'drive') drive(dt); else { if (m !== 'map' && m !== 'build') A.quiet(); G.tr.place(dt); } if (m === 'drive' || m === 'load' || m === 'unload') updAutos(dt); }
    m = G.mode; if (m === 'load' && G.ld) updLoad(dt); else if (m === 'unload') updUnload(dt); else if (m === 'yard' && G.yd) updYard(dt); else if (m === 'build') updBuild(dt); else if (m === 'shop') shopCam(dt); else if (m === 'drive' || m === 'wait' || m === 'res') driveCam(dt);
    else if (m === 'map') { if (M.tx !== undefined) { var k = Math.min(1, dt * 4); M.x += (M.tx - M.x) * k; M.z += (M.tz - M.z) * k; M.h += (M.th - M.h) * k; } var h0 = W.nearSites(M.x, M.z, 900)[0], y = h0 ? h0.h : 0; cam.position.set(M.x, y + M.h, M.z + M.h * 0.55); cam.lookAt(M.x, y, M.z); cInit = false; G.view = [M.x, M.z, 0, M.h * 1.25 + 300, 9000]; }
    else if (m === 'menu' && G.tr) { G.menuA = (G.menuA || 0) + dt * 0.08; var c = G.tr.cars[0].g.position, an = G.tr.cars[0].g.rotation.y + 0.65 + Math.sin(G.menuA) * 0.35; G.tr.place(dt); cam.position.set(c.x + Math.sin(an) * 17, c.y + 3.2, c.z + Math.cos(an) * 17); cam.lookAt(c.x, c.y + 1.7, c.z); G.view = [c.x, c.z, 330, 1000, 1050]; if (Math.random() < dt * 2) { G.tr.cars[0].g.updateMatrixWorld(); var sv = new THREE.Vector3(0, 4.5, 4.2).applyMatrix4(G.tr.cars[0].g.matrixWorld); puff(sv.x, sv.y, sv.z, 0, 1.8, 0, 0.7, 2.6, 2, 0xffffff, 0.5); } }
    for (var i = G.fx.length - 1; i >= 0; i--) { var f = G.fx[i]; f.t += dt; if (f.f(f.t, dt)) G.fx.splice(i, 1); } updSmoke(dt); if (G.warnT < G.t) $('warn').classList.remove('on');
    if (m === 'drive' && Math.abs(G.tr.v) > 0.5) G.hour = (G.hour + dt * 0.022) % 24; var w = W.wx; w.rain += clamp((G.wx === 'dazd' ? 1 : 0) - w.rain, -dt * 0.15, dt * 0.15); w.snow += clamp((G.wx === 'sneh' ? 1 : 0) - w.snow, -dt * 0.15, dt * 0.15); updRain(dt);
  }
  function render(dt, budget) {
    if (!W) return; var v = G.view, m = G.mode; if (v) { if (!G.inTun) { W.stream(v[0], v[1], v[2], v[3], budget || (m === 'map' ? 3 : 1)); } if (m !== 'map') W.streamTracks(v[0], v[1], m === 'build' ? 800 : 620, budget ? 20 : 1); }
    if (G.tr) foc.copy(G.tr.cars[0].g.position); if (m === 'load' || m === 'unload') foc.set(tmp.x, tmp.y, tmp.z); if (m === 'yard') foc.set(G.yd ? G.yd.opt.x : 0, 400, G.yd ? G.yd.opt.z : 0);
    var hr = m === 'map' || m === 'build' || m === 'yard' || m === 'menu' ? 10 : G.hour; W.light(m === 'yard' ? 0 : v ? v[0] : 0, m === 'yard' ? 0 : v ? v[1] : 0, hr, foc, !!G.inTun, v ? v[4] : 700); if (m === 'yard') { S.fog.near = 90; S.fog.far = 420; } W.tick(dt, cam); T.mWin.emissiveIntensity = Math.max(W.night, G.inTun ? 0.8 : 0) * 0.9;
    beam.visible = (W.night > 0.35 || !!G.inTun) && m === 'drive'; if (beam.visible) { var c = G.tr.cars[0].g; beam.material.opacity = 0.75 * Math.max(W.night, G.inTun ? 0.6 : 0); beam.rotation.set(c.rotation.x, c.rotation.y + Math.PI, 0, 'YXZ'); var l = 27; beam.position.set(c.position.x + Math.sin(c.rotation.y) * l, c.position.y + 0.12 - Math.sin(c.rotation.x) * l, c.position.z + Math.cos(c.rotation.y) * l); }
    cam.near = m === 'map' || m === 'build' ? 20 : 0.4; cam.far = m === 'map' ? 7000 : 3200; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(m4); W.cull(fr); W.cullSites(fr); W.sky.visible = !G.inTun; W.sun.castShadow = Q.sh && !G.inTun && m !== 'map' && m !== 'build';
    if (G.tr && W.updCross(dt, foc.x, foc.z, G.t) && m === 'drive' && !G.inTun) { G.bl = (G.bl || 0) - dt; if (G.bl <= 0) { G.bl = 0.42; A.bell(); } } if (m === 'map') mapUI(); R.render(S, cam);
  }
  function frame(ts) {
    requestAnimationFrame(frame); if (V.pause) return; var dt = Math.min(0.05, (ts - last) / 1000 || 0.016), raw = (ts - last) / 1000; last = ts;
    try { update(dt); render(dt); } catch (e) { if (!frame.e) { frame.e = 1; console.error(e); } }
    if (raw < 0.5 && !document.hidden) { fpsT += raw; fpsN++; if (fpsT > 3) { var f = fpsN / fpsT; fpsT = fpsN = 0; if (f < 40 && G.mode !== 'menu') { if (Q.pr > 1) { Q.pr = Math.max(1, Q.pr - 0.25); R.setPixelRatio(Q.pr); resize(); } else if (f < 32 && Q.sh) Q.sh = false; else if (f < 26 && Q.pr > 0.75) { Q.pr = 0.75; R.setPixelRatio(Q.pr); resize(); } } } }
  }
  window.addEventListener('pagehide', function () { if (P) { P.last = Date.now(); P.hour = G.hour; } V.store(); });
  /* úvodná scéna */
  P = V.P = V.SAVE.matko; buildWorld(P.seed, false); setTrain(W.byKey(P.at), 1, []); warm(); setLev(); show('load', false); show('menu', true);
  window.__T = { G: G, M: M, V: V, S: S, cam: cam, update: update, render: render, start: start, accept: accept, pick: pickOffer, horn: horn, toMenu: toMenu, get P() { return P; }, get W() { return W; }, target: target, V: V, buildDrag: buildDrag, enterLink: enterLink, startYard: startYard, openShop: openShop, ldTap: ldTap, setLev: setLev, hitOb: hitOb };
  requestAnimationFrame(frame);
})();
