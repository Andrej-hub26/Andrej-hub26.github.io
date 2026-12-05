'use strict';
/* ===== Rallye Tatry – priebeh pretekov, súperi, kamera, ovládanie, obrazovky ===== */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var NAMES = ['Kováč', 'Horváth', 'Varga', 'Tóth', 'Novák', 'Baláž'];
  var ORD = ['prvý', 'druhý', 'tretí', 'štvrtý', 'piaty', 'šiesty'];
  var ORD_LOC = ['prvom', 'druhom', 'treťom', 'štvrtom', 'piatom', 'šiestom'];
  var NUMW = ['', 'jedna', 'dva', 'tri', 'štyri', 'päť', 'šesť'];

  var cv = $('c');
  var renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  var PR = Math.min(window.devicePixelRatio || 1, 1.5);
  R.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  renderer.setPixelRatio(PR);
  var camera = new THREE.PerspectiveCamera(62, 1, 0.3, 2200);
  function resize() { var w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; camera.aspect = w / h; camera.updateProjectionMatrix(); if (G && G.fx) G.fx.mat.uniforms.scale.value = h * PR * 0.5 / Math.tan(camera.fov * Math.PI / 360); }
  addEventListener('resize', resize); addEventListener('orientationchange', function () { setTimeout(resize, 300); });

  var G = null;       // aktuálny pretek
  var PL = 'matko';   // hráč
  var trackI = 0;

  function fmt(t) { if (!(t >= 0)) return '–'; var m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }

  /* ---------- odrazová mapa pre lak ---------- */
  function envMap(P) {
    var faces = [], sky = new THREE.Color(P.top), hor = new THREE.Color(P.hor), gr = new THREE.Color(P.hemiG);
    function css(c) { return '#' + c.getHexString(); }
    for (var f = 0; f < 6; f++) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
      if (f === 2) { g.fillStyle = css(sky); g.fillRect(0, 0, 64, 64); }
      else if (f === 3) { g.fillStyle = css(gr); g.fillRect(0, 0, 64, 64); }
      else {
        var lg = g.createLinearGradient(0, 0, 0, 64); lg.addColorStop(0, css(sky)); lg.addColorStop(0.48, css(hor)); lg.addColorStop(0.52, css(gr)); lg.addColorStop(1, css(gr.clone().multiplyScalar(0.6)));
        g.fillStyle = lg; g.fillRect(0, 0, 64, 64);
        g.fillStyle = 'rgba(20,35,20,0.6)'; for (var i = 0; i < 12; i++) { var x = i * 6 + (f * 13) % 7; g.beginPath(); g.moveTo(x - 4, 33); g.lineTo(x, 22 + (i * 7 + f) % 8); g.lineTo(x + 4, 33); g.fill(); }
      }
      faces.push(c);
    }
    var t = new THREE.CubeTexture(faces); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
  }

  function disposeScene(scene) {
    scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { for (var k in m) { if (m[k] && m[k].isTexture) m[k].dispose(); } m.dispose(); }); }
    });
  }

  /* ---------- stavba pretekov ---------- */
  function buildRace(ti, liv) {
    if (G) { stopAudio(); disposeScene(G.scene); G = null; }
    var def = R.TRACKS[ti], scene = new THREE.Scene(), adam = PL === 'adamko';
    var W = R.buildWorld(def, scene, renderer);
    var env = envMap(W.P), night = def.season === 'night';
    renderer.toneMappingExposure = night ? 1.25 : def.season === 'winter' ? 0.92 : 1.0;
    var fx = R.FX(scene, W.P.hor, night); fx.mat.uniforms.fogN.value = W.P.fogN; fx.mat.uniforms.fogF.value = W.P.fogF;
    var debris = R.Debris(W, scene);
    G = { scene: scene, W: W, def: def, fx: fx, debris: debris, cars: [], t: 0, raceT: 0, state: 'count', countT: 3.6, adam: adam, laps: adam ? 2 : def.laps, notesSaid: {}, lastPos: 6, camYaw: 0, shake: 0, msgT: 0, lastSay: 0, ti: ti };
    // autá: hráč štartuje zo 4. miesta
    var livs = [0, 1, 2, 3, 4, 5].filter(function (l) { return l !== liv; });
    var order = [0, 1, 2, 3, 4, 5], playerSlot = 3;
    var skillBase = adam ? 0.6 : def.skill;
    var ai = 0;
    order.forEach(function (slot, k) {
      var isP = slot === playerSlot;
      var car = new R.Car(W, scene, { name: isP ? (adam ? 'Adamko' : 'Maťko') : NAMES[ai], num: isP ? (adam ? 3 : 7) : [11, 22, 5, 17, 9][ai], liv: isP ? liv : livs[ai], player: isP, fx: fx, debris: debris, env: env, night: night, soft: adam });
      if (!isP) { car.skill = skillBase * (0.95 + ai * 0.022 + (Math.random() - 0.5) * 0.02); car.lane = (k % 2 ? 1 : -1) * 1.2; car.aiOff = car.lane; ai++; }
      car.idN = k;
      var row = Math.floor(slot / 2), col = slot % 2 ? 1.7 : -1.7;
      car.place(W.N - 3 - row * 5, col, 0);
      car.lap = -1;
      car.onHit = onHit; car.onWreck = onWreck; car.onLand = onLand; car.onProp = onProp; car.onWheel = onWheel;
      if (isP) { G.player = car; car.onShift = onShift; }
      G.cars.push(car);
    });
    // svetlomety hráča v noci
    if (night) {
      var sl = new THREE.SpotLight(0xfff3d6, 3.2, 170, 0.5, 0.45, 1.0); sl.position.set(0, 0.4, 1.8);
      var tg = new THREE.Object3D(); tg.position.set(0, -2, 30); G.player.mesh.add(sl); G.player.mesh.add(tg); sl.target = tg;
      var sl2 = new THREE.PointLight(0xffe8c0, 0.8, 18, 1.5); sl2.position.set(0, 1, 4); G.player.mesh.add(sl2);
    }
    // kamera na štarte
    var p = G.player;
    G.camYaw = Math.atan2(W.tx[p.idx], W.tz[p.idx]);
    camera.position.set(p.p.x - Math.sin(G.camYaw) * 7, p.p.y + 2.5, p.p.z - Math.cos(G.camYaw) * 7);
    camera.lookAt(p.p);
    drawMapBase();
    resize();
    startAudio();
    return G;
  }

  /* ---------- udalosti áut ---------- */
  function nearCam(car) { return car.p.distanceTo(camera.position); }
  function onHit(car, sev, glass, wp) {
    var d = nearCam(car), now = G ? G.t : 0;
    if (d < 70 && (!car._snd || now - car._snd > 0.12)) { car._snd = now; R.A.crash(Math.min(1, sev / 11) * (car.isPlayer ? 1 : Math.max(0.15, 1 - d / 70)), glass && d < 40); }
    if (car.isPlayer) {
      G.shake = Math.min(1.2, G.shake + sev * 0.08);
      if (!G.adam) {
        if (car.dmg > 80 && !G.warn80) { G.warn80 = 1; say('Auto je na konci síl. Opatrne!'); }
        else if (car.dmg > 50 && !G.warn50) { G.warn50 = 1; say('Auto je vážne poškodené.'); }
      }
    }
    if (G && wp && d < 80) for (var i = 0; i < 6 + sev; i++) G.fx.emit(wp.x, wp.y + 0.3, wp.z, (Math.random() - 0.5) * 6, 1 + Math.random() * 4, (Math.random() - 0.5) * 6, 1, 0.7 + Math.random() * 0.3, 0.25, 1, 0.1, 0, 0.3 + Math.random() * 0.3, 9);
  }
  function onWreck(car) {
    if (car.isPlayer) {
      if (G.state === 'race') { G.state = 'wreck'; G.wreckT = 0; say('Auto je zničené a nepojazdné. Pretek pre teba skončil.'); }
    } else { car.retired = true; if (nearCam(car) < 120) msg(car.name + ' odstúpil'); }
  }
  function onLand(car, v) {
    if (!car.isPlayer) return;
    if (v > 3) R.A.thud(Math.min(1, v / 9));
    if (v > 4 && G.adam && Math.random() < 0.5) say('Juchú! Krásny skok!', { cut: false });
  }
  function onProp(car, o) { if (car.isPlayer || nearCam(car) < 40) R.A.crash(o.mass > 100 ? 0.35 : 0.2, false); }
  function onWheel(car) { if (car.isPlayer) say('Odletelo koleso!'); }
  function onShift(dir) { if (dir > 0 && G.player.rpm > 6500) { if (Math.random() < 0.6) R.A.whoosh(); if (Math.random() < 0.3) R.A.pop(); } }

  function say(t, o) { R.say(t, o); }
  function msg(t) { var m = $('msg'); m.textContent = t; m.style.opacity = 1; G.msgT = 2.5; }

  /* ---------- zvuk ---------- */
  function startAudio() {
    if (!R.A.ctx) return;
    G.eng = R.A.engine(0.55); G.eng2 = R.A.engine(0.3); G.surf = R.A.surface();
  }
  function stopAudio() { if (!G) return; ['eng', 'eng2'].forEach(function (k) { if (G[k]) G[k].stop(); }); if (G.surf) G.surf.stop(); }
  function updateAudio() {
    if (!G.eng) { if (R.A.ctx) startAudio(); if (!G.eng) return; }
    var p = G.player, spd = p.v.length();
    var on = G.state !== 'menu' && G.state !== 'pause';
    G.eng.set(p.wrecked ? 0 : p.rpm, p.wrecked ? 0 : p.ctl.thr, on && !p.wrecked ? 1 : 0);
    // najbližší súper
    var best = null, bd = 1e9; G.cars.forEach(function (c) { if (c === p) return; var d = c.p.distanceTo(camera.position); if (d < bd) { bd = d; best = c; } });
    if (best) G.eng2.set(best.rpm, best.ctl.thr, on ? Math.max(0, 1 - bd / 60) : 0);
    var winter = G.def.season === 'winter';
    G.surf.set(on ? Math.min(1, spd / 25) * (p.contacts ? 1 : 0) : 0, on ? Math.min(1, p.slip * 1.4) * (spd > 3 ? 1 : 0) : 0, on ? Math.min(1, spd / 45) : 0, winter);
    // prsknutie pri ubratí plynu
    if (p.ctl.thr < 0.1 && G.prevThr > 0.7 && p.rpm > 5000 && Math.random() < 0.7) R.A.pop();
    G.prevThr = p.ctl.thr;
  }

  /* ---------- ovládanie ---------- */
  var keys = {}, touchK = {}, tilt = { on: false, a: 0, a0: null };
  addEventListener('keydown', function (e) { keys[e.code] = 1; if (e.code === 'KeyC') camBtn(); if (e.code === 'Escape' || e.code === 'KeyP') pauseBtn(); });
  addEventListener('keyup', function (e) { keys[e.code] = 0; });
  function touchUpdate(e) {
    touchK = {};
    for (var i = 0; i < e.touches.length; i++) {
      var t = e.touches[i], el = document.elementFromPoint(t.clientX, t.clientY);
      while (el && el !== document.body && !(el.dataset && el.dataset.k)) el = el.parentNode;
      if (el && el.dataset && el.dataset.k) touchK[el.dataset.k] = 1;
    }
    document.querySelectorAll('#ctrl .pad').forEach(function (p) { p.classList.toggle('on', !!touchK[p.dataset.k]); });
  }
  var ctrl = $('ctrl');
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (ev) { ctrl.addEventListener(ev, function (e) { e.preventDefault(); R.A.init(); touchUpdate(e); }, { passive: false }); });
  // myš (pre počítač)
  ctrl.addEventListener('mousedown', function (e) { var el = e.target; while (el && !(el.dataset && el.dataset.k)) el = el.parentNode; if (el) { touchK[el.dataset.k] = 1; el.classList.add('on'); } });
  addEventListener('mouseup', function () { touchK = {}; document.querySelectorAll('#ctrl .pad').forEach(function (p) { p.classList.remove('on'); }); });

  function orient() { var o = window.orientation; if (o === undefined && screen.orientation) o = screen.orientation.angle; return o || 0; }
  function onMotion(e) {
    var a = e.accelerationIncludingGravity; if (!a || a.x === null) return;
    var o = orient(), gr, gd;
    if (o === 90) { gr = -a.y; gd = -a.x; } else if (o === -90 || o === 270) { gr = a.y; gd = a.x; } else { gr = a.x; gd = -a.y; }
    tilt.a = Math.atan2(gr, gd); tilt.ok = true;
  }
  function enableTilt(cb) {
    function go() { addEventListener('devicemotion', onMotion); tilt.on = true; cb && cb(true); }
    try {
      if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission().then(function (s) { if (s === 'granted') go(); else cb && cb(false); }).catch(function () { cb && cb(false); });
      } else if (window.DeviceMotionEvent) go(); else cb && cb(false);
    } catch (e) { cb && cb(false); }
  }

  var steerIn = 0;
  function readInput(dt) {
    var p = G.player, c = p.ctl;
    var L = keys.ArrowLeft || keys.KeyA || touchK.L, Rr = keys.ArrowRight || keys.KeyD || touchK.R;
    var gas = keys.ArrowUp || keys.KeyW || touchK.G, brk = keys.ArrowDown || keys.KeyS || touchK.B, hand = keys.Space || touchK.H;
    var target = (Rr ? 1 : 0) - (L ? 1 : 0);
    if (R.SAVE.set.steer === 'tilt' && tilt.on && tilt.ok) {
      if (tilt.a0 === null) tilt.a0 = tilt.a;
      target = R.clamp(R.wrapA(tilt.a - tilt.a0) / 0.42, -1, 1);
      if (Math.abs(target) < 0.04) target = 0;
      steerIn = target;
    } else {
      var rate = target === 0 ? 7 : (Math.sign(target) !== Math.sign(steerIn) && steerIn !== 0 ? 9 : 3.2);
      steerIn += R.clamp(target - steerIn, -rate * dt, rate * dt);
    }
    if (window.__AUTO) { var au = aiCtl(p, window.__AUTO, dt, true); c.steer = au.steer; c.thr = au.thr; c.brk = au.brk; c.hand = 0; return; }
    if (G.adam) {
      var a = aiCtl(p, 0.62, dt, true);
      c.steer = R.clamp(steerIn * 0.65 + a.steer * 0.75, -1, 1);
      c.thr = a.thr; c.brk = a.brk; c.hand = 0;
    } else {
      c.steer = steerIn; c.thr = gas ? 1 : 0; c.brk = brk ? 1 : 0; c.hand = hand ? 1 : 0;
    }
    if (p.wrecked) { c.thr = 0; c.brk = 0.3; }
  }

  /* ---------- umelá inteligencia súperov ---------- */
  var _v = new THREE.Vector3(), _f = new THREE.Vector3(), _l = new THREE.Vector3();
  function aiCtl(car, skill, dt, noAvoid) {
    var W = G.W, N = W.N, spd = car.v.length();
    _f.set(0, 0, 1).applyQuaternion(car.q); _l.set(1, 0, 0).applyQuaternion(car.q);
    var look = 7 + spd * 0.5, ti = (car.idx + Math.round(look / R.DS)) % N;
    // jazdný pruh: vyhýbanie sa autám pred sebou
    if (!noAvoid) {
      var want = car.lane;
      for (var i = 0; i < G.cars.length; i++) {
        var o = G.cars[i]; if (o === car) continue;
        _v.subVectors(o.p, car.p); var fz = _v.dot(_f), lx = _v.dot(_l);
        if (fz > 0 && fz < 16 && Math.abs(lx) < 2.4) { want = lx > 0 ? -2.2 : 2.2; if (o.v.length() < spd - 3) want *= 1.1; }
      }
      // pri zákrute k vnútornej strane
      var cAhead = W.curv[(car.idx + 10) % N];
      want += R.clamp(cAhead * 90, -1.6, 1.6) * (Math.abs(cAhead) > 1 / 120 ? 1 : 0) * -1 * (0);
      car.aiOff += R.clamp(want - car.aiOff, -1.5 * dt, 1.5 * dt);
    }
    var off = noAvoid ? 0 : car.aiOff;
    var tx = W.xs[ti] + W.tz[ti] * off, tz = W.zs[ti] - W.tx[ti] * off;
    _v.set(tx - car.p.x, 0, tz - car.p.z);
    var lz = _v.dot(_f), lx2 = _v.dot(_l), ang = Math.atan2(lx2, Math.max(lz, 0.1));
    var vF = car.v.dot(_f), dmax = 0.58 / (1 + Math.abs(vF) / 14);
    // tlmenie šmyku (protišmyk)
    var yawRate = car.w.dot(_v.set(0, 1, 0).applyQuaternion(car.q));
    var steer = R.clamp((-ang * 1.15 + yawRate * 0.08) / dmax, -1, 1);
    // cieľová rýchlosť
    var vt = 1e9; for (var k = 0; k < 4; k++) vt = Math.min(vt, W.vmax[(car.idx + k * 2) % N]);
    vt *= skill;
    if (car.dmg > 60) vt *= 0.9;
    var thr = 0, brk = 0;
    if (spd < vt) thr = R.clamp((vt - spd) * 0.6 + 0.35, 0, 1); else brk = R.clamp((spd - vt) * 0.35, 0, 1);
    if (Math.abs(ang) > 0.9 && spd > 8) { thr *= 0.4; }
    return { steer: steer, thr: thr, brk: brk };
  }

  /* ---------- poradie a kolá ---------- */
  function track(car) {
    var W = G.W, N = W.N, ni = W.nearest(car.p.x, car.p.z, car.idx), d = ni - car.idx;
    if (d < -N / 2) { car.lap++; onLap(car); } else if (d > N / 2) car.lap--;
    car.idx = ni; car.prog = car.lap * N + ni;
  }
  function onLap(car) {
    if (car.lap >= G.laps && !car.finished) {
      car.finished = true; car.finishT = G.raceT;
      if (car.isPlayer) finishRace();
    } else if (car.isPlayer && car.lap >= 1) {
      var lt = G.raceT - (G.lapStart || 0); G.lapStart = G.raceT;
      if (!G.bestLap || lt < G.bestLap) G.bestLap = lt;
      if (car.lap === G.laps - 1) say(G.adam ? 'Posledné kolo! Ideš skvele!' : 'Posledné kolo!');
      else say('Kolo ' + (car.lap + 1));
    } else if (car.isPlayer && car.lap === 0) G.lapStart = G.raceT;
  }
  function standings() {
    return G.cars.slice().sort(function (a, b) {
      if (a.finished && b.finished) return a.finishT - b.finishT;
      if (a.finished) return -1; if (b.finished) return 1;
      if (a.retired !== b.retired) return a.retired ? 1 : -1;
      return b.prog - a.prog;
    });
  }

  /* ---------- obnovenie na trati ---------- */
  function respawn(car, voice) {
    var i = car.idx, W = G.W;
    // nájdi voľné miesto
    var off = 0; for (var t = 0; t < 3; t++) { var clear = true; G.cars.forEach(function (o) { if (o !== car && Math.hypot(o.p.x - (W.xs[i] + W.tz[i] * off), o.p.z - (W.zs[i] - W.tx[i] * off)) < 4) clear = false; }); if (clear) break; off = t === 0 ? 2 : -2; }
    car.place(i, off, 0); car.invuln = 2; car.stuckT = 0; car.flipT = 0; car.offT = 0; car.rev = false;
    if (car.isPlayer && voice) say(G.adam ? 'Hop, si späť na ceste!' : 'Diváci ťa vrátili na trať.');
  }
  function checkStuck(car, dt) {
    if (car.wrecked) return;
    var up = _v.set(0, 1, 0).applyQuaternion(car.q), spd = car.v.length();
    car.flipT = (up.y < 0.35 && spd < 3) ? (car.flipT || 0) + dt : 0;
    car.stuckT = (spd < 1.2 && (car.isPlayer ? car.ctl.thr > 0.5 || car.ctl.brk > 0.5 : true)) ? (car.stuckT || 0) + dt : 0;
    var dr = G.W.distRoad(car.p.x, car.p.z);
    car.offT = (dr > 40 || dr > 1e8) ? (car.offT || 0) + dt : 0;
    var lim = G.adam && car.isPlayer ? 1.2 : 2.2;
    if (car.flipT > lim || car.stuckT > (car.isPlayer ? 4 : 2.5) || car.offT > 3) respawn(car, true);
  }

  /* ---------- rozpis (navigátor) ---------- */
  function paceNotes() {
    var p = G.player, W = G.W, N = W.N, spd = Math.max(10, p.v.length()), lead = spd * 2.6 + 30, nextN = null;
    for (var k = 0; k < W.notes.length; k++) {
      var n = W.notes[k], ahead = ((n.i - p.idx) % N + N) % N * R.DS;
      if (ahead > 200) continue;
      if (!nextN || ahead < nextN.ahead) nextN = { n: n, ahead: ahead };
      var key = p.lap + '_' + k;
      if (ahead < lead && ahead > 5 && !G.notesSaid[key]) {
        G.notesSaid[key] = 1;
        var t;
        if (n.jump) t = G.adam ? 'Skok!' : 'Pozor, skok!';
        else if (G.adam) t = n.dir === 'L' ? 'Doľava!' : 'Doprava!';
        else t = n.sev === 1 ? (n.dir === 'L' ? 'Vlásenka vľavo!' : 'Vlásenka vpravo!') : (n.dir === 'L' ? 'Ľavá ' : 'Pravá ') + NUMW[n.sev];
        if (G.adam && !n.jump && n.sev > 3) continue;
        say(t, { rate: 1.12 });
      }
    }
    G.nextNote = nextN;
  }

  /* ---------- kamera ---------- */
  var camMode = R.SAVE.set.cam || 0, _cp = new THREE.Vector3(), _lt = new THREE.Vector3();
  function updateCamera(dt) {
    var p = G.player, W = G.W;
    var up = _v.set(0, 1, 0).applyQuaternion(p.q);
    _f.set(0, 0, 1).applyQuaternion(p.q);
    var spd = p.v.length();
    var yawT;
    if (up.y > 0.4 && Math.hypot(_f.x, _f.z) > 0.3) yawT = Math.atan2(_f.x, _f.z);
    else if (spd > 3) yawT = Math.atan2(p.v.x, p.v.z);
    else yawT = G.camYaw;
    if (p.rev && spd > 1) yawT = Math.atan2(_f.x, _f.z);
    G.camYaw += R.wrapA(yawT - G.camYaw) * Math.min(1, dt * (camMode === 2 ? 20 : 4.5));
    var sy = Math.sin(G.camYaw), cy = Math.cos(G.camYaw);
    var hood = camMode === 2;
    if (p.parts[0].on) p.parts[0].m.visible = !hood;
    if (camMode === 2) { // z kapoty
      _cp.set(0, 0.92, 0.5).applyQuaternion(p.q).add(p.p);
      camera.position.copy(_cp);
      _lt.set(0, 0.7, 10).applyQuaternion(p.q).add(p.p); camera.up.set(0, 1, 0).applyQuaternion(p.q).lerp(_v.set(0, 1, 0), 0.4);
      camera.lookAt(_lt);
    } else {
      var dist = (camMode === 1 ? 4.6 : 6.6) + spd * 0.03, hgt = camMode === 1 ? 1.6 : 2.5;
      _cp.set(p.p.x - sy * dist, p.p.y + hgt, p.p.z - cy * dist);
      var k = 1 - Math.exp(-dt * 9);
      camera.position.lerp(_cp, k);
      // nesmie pod zem
      var hg = W.heightAt(camera.position.x, camera.position.z) + 0.9; if (camera.position.y < hg) camera.position.y = hg;
      camera.up.set(0, 1, 0);
      _lt.set(p.p.x + sy * 3, p.p.y + 0.9, p.p.z + cy * 3);
      camera.lookAt(_lt);
    }
    if (G.shake > 0) { camera.position.x += (Math.random() - 0.5) * G.shake * 0.3; camera.position.y += (Math.random() - 0.5) * G.shake * 0.3; G.shake = Math.max(0, G.shake - dt * 2.5); }
    var fov = 60 + Math.min(14, spd * 0.28); if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  }
  function camBtn() { camMode = (camMode + 1) % 3; R.SAVE.set.cam = camMode; R.store(); if (G) { G.player.mesh.visible = true; } }

  /* ---------- HUD ---------- */
  var mapC = $('map'), mapG = mapC.getContext('2d'), mapBase = null, mapTf = null;
  function drawMapBase() {
    var W = G.W, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (var i = 0; i < W.N; i++) { minX = Math.min(minX, W.xs[i]); maxX = Math.max(maxX, W.xs[i]); minZ = Math.min(minZ, W.zs[i]); maxZ = Math.max(maxZ, W.zs[i]); }
    var S = 150 / Math.max(maxX - minX, maxZ - minZ), ox = 90 - (minX + maxX) / 2 * S, oz = 90 - (minZ + maxZ) / 2 * S;
    mapTf = function (x, z) { return [ox + x * S, oz + z * S]; };
    mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = 180; var g = mapBase.getContext('2d');
    g.lineJoin = 'round'; g.lineCap = 'round';
    [[9, 'rgba(0,0,0,0.55)'], [4.5, 'rgba(240,236,225,0.95)']].forEach(function (s) {
      g.strokeStyle = s[1]; g.lineWidth = s[0]; g.beginPath();
      for (var i = 0; i <= W.N; i += 3) { var p = mapTf(W.xs[i % W.N], W.zs[i % W.N]); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
      g.closePath(); g.stroke();
    });
    var s0 = mapTf(W.xs[0], W.zs[0]); g.fillStyle = '#111'; g.fillRect(s0[0] - 5, s0[1] - 5, 10, 10); g.fillStyle = '#fff'; g.fillRect(s0[0] - 5, s0[1] - 5, 5, 5); g.fillRect(s0[0], s0[1], 5, 5);
  }
  function drawMap() {
    mapG.clearRect(0, 0, 180, 180); mapG.drawImage(mapBase, 0, 0);
    G.cars.forEach(function (c) {
      if (c.isPlayer) return; var p = mapTf(c.p.x, c.p.z);
      mapG.fillStyle = c.L.c1; mapG.strokeStyle = '#000'; mapG.lineWidth = 1.5; mapG.beginPath(); mapG.arc(p[0], p[1], 5, 0, 7); mapG.fill(); mapG.stroke();
    });
    var pp = mapTf(G.player.p.x, G.player.p.z);
    mapG.fillStyle = '#ffe14a'; mapG.strokeStyle = '#000'; mapG.lineWidth = 2; mapG.beginPath(); mapG.arc(pp[0], pp[1], 7.5, 0, 7); mapG.fill(); mapG.stroke();
  }
  var noteC = $('note'), noteG = noteC.getContext('2d');
  function drawNote() {
    noteG.clearRect(0, 0, 200, 120);
    var nn = G.nextNote; if (!nn || nn.ahead > 160 || G.state !== 'race') { noteC.style.opacity = 0; return; }
    noteC.style.opacity = 1;
    var n = nn.n, g = noteG;
    g.fillStyle = 'rgba(10,12,16,0.72)'; g.beginPath(); if (g.roundRect) g.roundRect(4, 4, 192, 112, 16); else g.rect(4, 4, 192, 112); g.fill();
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    if (n.jump) {
      g.beginPath(); g.moveTo(20, 92); g.quadraticCurveTo(70, 40, 100, 64); g.stroke();
      g.fillStyle = '#ffcf3a'; g.beginPath(); g.moveTo(112, 40); g.lineTo(150, 30); g.lineTo(158, 44); g.lineTo(118, 54); g.fill();
      g.beginPath(); g.arc(122, 56, 6, 0, 7); g.arc(150, 49, 6, 0, 7); g.fill();
    } else {
      var turn = [0, 2.6, 1.9, 1.4, 1.0, 0.7, 0.45][n.sev], dir = n.dir === 'L' ? -1 : 1, cx = 100, y0 = 100;
      var col = n.sev <= 2 ? '#ff4b3a' : n.sev <= 4 ? '#ffcf3a' : '#ffffff';
      g.strokeStyle = col; g.fillStyle = col;
      var x = cx - dir * 30, y = y0, a = -Math.PI / 2; g.beginPath(); g.moveTo(x, y);
      y -= 22; g.lineTo(x, y);
      var steps = 14, r = 46 / (turn * 0.9 + 0.2);
      for (var i = 0; i < steps; i++) { a += dir * turn / steps; x += Math.cos(a) * r * turn / steps; y += Math.sin(a) * r * turn / steps; g.lineTo(x, y); }
      g.stroke();
      var hx = Math.cos(a), hy = Math.sin(a); g.beginPath(); g.moveTo(x + hx * 16, y + hy * 16); g.lineTo(x - hy * 12, y + hx * 12); g.lineTo(x + hy * 12, y - hx * 12); g.fill();
      if (!G.adam) { g.fillStyle = '#fff'; g.font = 'bold 34px -apple-system,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n.sev === 1 ? 'V' : String(n.sev), dir > 0 ? 38 : 162, 60); }
    }
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '600 16px -apple-system,Arial'; g.textAlign = 'center'; g.fillText(Math.round(nn.ahead / 10) * 10 + ' m', 100, 112 - 6);
  }
  var dmgC = $('dmg'), dmgG = dmgC.getContext('2d');
  function drawDmg() {
    var p = G.player, g = dmgG, z = p.zone; g.clearRect(0, 0, 70, 120);
    function col(v) { v = R.clamp(v / 35, 0, 1); var r = Math.round(R.lerp(70, 235, Math.min(1, v * 2))), gg = Math.round(R.lerp(200, 40, Math.max(0, v * 2 - 1))); return 'rgb(' + r + ',' + gg + ',50)'; }
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.fillStyle = col(z.f); g.fillRect(14, 6, 42, 26); g.fillStyle = col(z.b); g.fillRect(14, 88, 42, 26);
    g.fillStyle = col(z.l); g.fillRect(6, 32, 12, 56); g.fillStyle = col(z.r); g.fillRect(52, 32, 12, 56); g.fillStyle = col(z.roof); g.fillRect(18, 34, 34, 52);
    g.strokeRect(6, 6, 58, 108);
    p.wheels.forEach(function (w, i) { g.fillStyle = w.lost ? '#ff2a2a' : '#111'; var x = i % 2 ? 58 : 0, y = i < 2 ? 16 : 82; g.fillRect(x, y, 12, 20); });
  }
  function hud(dt) {
    var p = G.player, st = standings(), pos = st.indexOf(p) + 1;
    $('pos').innerHTML = pos + '<small>/' + G.cars.length + '</small>';
    $('lap').textContent = 'KOLO ' + Math.min(G.laps, Math.max(1, p.lap + 1)) + '/' + G.laps;
    $('time').textContent = fmt(G.raceT);
    $('kmh').textContent = Math.round(p.v.length() * 3.6);
    $('gear').textContent = p.rev ? 'R' : p.gear;
    $('dbar').style.width = Math.round(p.dmg) + '%';
    $('dbar').style.background = p.dmg > 70 ? '#ff3b30' : p.dmg > 40 ? '#ffb020' : '#4cd964';
    drawMap(); drawNote(); drawDmg();
    // zmeny poradia
    if (G.state === 'race' && pos !== G.lastPos && G.raceT > 4) {
      if (pos < G.lastPos && G.t - G.lastSay > 2.5) { G.lastSay = G.t; say(G.adam ? 'Super! Predbehol si auto! Si ' + ORD[pos - 1] + '!' : 'Si na ' + ORD_LOC[pos - 1] + ' mieste.', { cut: false }); }
      G.lastPos = pos;
    }
    if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) $('msg').style.opacity = 0; }
  }

  /* ---------- hlavná slučka ---------- */
  var last = performance.now(), acc = 0, fpsT = 0, fpsN = 0, hudT = 0, frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
  var STEP = 1 / 120;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!G || G.state === 'menu') return;
    // kvalita
    fpsT += dt; fpsN++;
    if (fpsT > 2.5) { var fps = fpsN / fpsT; if (fps < 42 && PR > 1) { PR = 1; renderer.setPixelRatio(PR); resize(); } fpsT = 0; fpsN = 0; }
    update(dt);
    camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
    G.W.cullTrees(frustum, camera);
    renderer.render(G.scene, camera);
  }
  function update(dt) {
    if (G.state !== 'pause') {
      G.t += dt;
      if (G.state === 'count') {
        var prev = Math.ceil(G.countT); G.countT -= dt; var cur = Math.ceil(G.countT);
        if (cur !== prev && cur > 0 && cur <= 3) { R.A.beep(false); lights(4 - cur); }
        if (G.countT <= 0) { G.state = 'race'; G.player.noRev = false; R.A.beep(true); lights(4); say('Štart!'); setTimeout(function () { lights(0); }, 900); }
        G.cars.forEach(function (c) { c.ctl.thr = 0; c.ctl.brk = 1; c.ctl.steer = 0; c.noRev = true; });
        if (G.player) { readInput(dt); G.player.ctl.brk = 1; G.player.rev = false; G.player.revT = 0; G.player.rpm = 1000 + (keys.ArrowUp || touchK.G ? 5000 : 0); }
      } else {
        if (G.state === 'race' || G.state === 'done') G.raceT += dt;
        if (G.state === 'race' || G.state === 'wreck') readInput(dt);
        G.cars.forEach(function (c) {
          if (c.isPlayer) { if (G.state === 'done') { var a = aiCtl(c, 0.55, dt, true); c.ctl.steer = a.steer; c.ctl.thr = a.thr * 0.5; c.ctl.brk = a.brk; } return; }
          if (c.retired || c.wrecked) { c.ctl.thr = 0; c.ctl.brk = 1; return; }
          var sk = c.skill;
          if (!G.adam && G.state === 'race') { var gap = (c.prog - G.player.prog) * R.DS; if (gap > 120) sk *= 0.95; else if (gap < -120) sk *= 1.04; }
          if (G.adam) { var gap2 = (c.prog - G.player.prog) * R.DS; if (gap2 > 30) sk *= 0.8; }
          if (c.finished) sk *= 0.6;
          var a2 = aiCtl(c, sk, dt, false); c.ctl.steer = a2.steer; c.ctl.thr = a2.thr; c.ctl.brk = a2.brk;
        });
      }
      acc += dt; var n = 0;
      while (acc >= STEP && n < 10) {
        for (var i = 0; i < G.cars.length; i++) G.cars[i].step(STEP);
        for (var j = 0; j < G.cars.length; j++) G.cars[j].collide(G.cars, G.t);
        acc -= STEP; n++;
      }
      if (n >= 10) acc = 0;
      G.cars.forEach(function (c) { c.syncMesh(); track(c); if (G.state !== 'count') checkStuck(c, dt); c.emitFX(dt, G.def.season === 'winter', camera.position); });
      if (G.state === 'race') paceNotes();
      if (G.state === 'wreck') { G.wreckT += dt; if (G.wreckT > 3.2 && !G.shown) { G.shown = 1; showWreck(); } }
      G.fx.update(dt); G.debris.update(dt);
      // diváci poskakujú, keď ide auto
      G.W.spect.forEach(function (s) { var d = ((s.i - G.player.idx) % G.W.N + G.W.N) % G.W.N; var ex = d < 25 || d > G.W.N - 10; s.m.position.y = ex ? Math.max(0, Math.sin(G.t * 9 + s.ph)) * 0.2 : 0; });
      updateCamera(dt);
      G.W.update(dt, camera, G.t);
      updateAudio();
      hudT += dt; if (hudT > 0.1) { hud(hudT); hudT = 0; }
    }
  }
  requestAnimationFrame(frame);

  function lights(n) { var el = $('lights'); el.style.display = n ? 'flex' : 'none'; el.querySelectorAll('i').forEach(function (l, i) { l.className = n === 4 ? 'g' : i < n ? 'r' : ''; }); }

  /* ---------- koniec pretekov ---------- */
  function finishRace() {
    G.state = 'done'; var p = G.player;
    var st = standings(), pos = st.indexOf(p) + 1;
    // odhad časov súperov, ktorí ešte nedošli
    var avg = p.finishT / (G.laps * G.W.N);
    st.forEach(function (c) { if (!c.finished) c.estT = c.retired ? -1 : G.raceT + Math.max(0.5, (G.laps * G.W.N - c.prog)) * avg * 1.02; else c.estT = c.finishT; });
    var sv = R.SAVE[PL], id = G.def.id;
    var newBest = !sv.best[id] || p.finishT < sv.best[id];
    if (newBest) sv.best[id] = +p.finishT.toFixed(2);
    if (G.bestLap && (!sv.lap[id] || G.bestLap < sv.lap[id])) sv.lap[id] = +G.bestLap.toFixed(2);
    if (!sv.cups[id] || pos < sv.cups[id]) sv.cups[id] = pos;
    if ((pos <= 3 || G.adam) && sv.unlocked < Math.min(R.TRACKS.length, G.ti + 2)) { sv.unlocked = G.ti + 2; G.unlockedNew = true; }
    if (pos === 1) sv.wins++;
    R.store();
    R.A.fanfare(); R.A.cheer();
    var t;
    if (G.adam) t = pos === 1 ? 'Cieľ! Adamko, si víťaz! Si najlepší pretekár!' : 'Cieľ! Výborne, Adamko! Si ' + ORD[pos - 1] + '! Super jazda!';
    else t = pos === 1 ? 'Cieľ! Víťazstvo! Si prvý!' : 'Cieľ! Si ' + ORD[pos - 1] + '.' + (pos <= 3 ? ' Pódium!' : '');
    if (G.unlockedNew && G.ti + 1 < R.TRACKS.length) t += ' Odomkol si novú trať!';
    say(t);
    setTimeout(function () { showResult(st, pos, newBest); }, 2600);
  }

  /* ---------- obrazovky ---------- */
  var scr = $('scr');
  function show(html) { scr.innerHTML = html; scr.style.display = 'flex'; }
  function hideScr() { scr.style.display = 'none'; scr.innerHTML = ''; }
  function setHud(on) { $('hud').style.display = on ? 'block' : 'none'; }
  var ICO = {
    home: '<svg viewBox="0 0 48 48"><path d="M6 24 24 8l18 16M12 20v20h9V29h6v11h9V20" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    again: '<svg viewBox="0 0 48 48"><path d="M38 24a14 14 0 1 1-4.1-9.9M38 8v8h-8" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 48 48"><path d="M12 24h24M26 12l12 12-12 12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 48 48"><path d="M16 10v28l22-14z" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 48 48"><path d="M36 24H12M22 12 10 24l12 12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 48 48"><rect x="11" y="21" width="26" height="20" rx="4" fill="currentColor"/><path d="M16 21v-6a8 8 0 0 1 16 0v6" fill="none" stroke="currentColor" stroke-width="4.5"/></svg>',
    tilt: '<svg viewBox="0 0 48 48"><g transform="rotate(-18 24 24)"><rect x="6" y="15" width="36" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="3.5"/><circle cx="24" cy="25" r="4" fill="currentColor"/></g><path d="M8 40c4 4 10 5 16 5M40 8c-4-4-10-5-16-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    btns: '<svg viewBox="0 0 48 48"><path d="M20 14 8 24l12 10zM28 14l12 10-12 10z" fill="currentColor"/></svg>'
  };
  function cupSvg(pos, size) {
    var c = pos === 1 ? '#f5c518' : pos === 2 ? '#c9d1d9' : pos === 3 ? '#d08a4a' : '#7d8a99';
    return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '"><path d="M18 8h28v12a14 14 0 0 1-28 0z" fill="' + c + '"/><path d="M18 12H9a9 9 0 0 0 11 13M46 12h9a9 9 0 0 1-11 13" fill="none" stroke="' + c + '" stroke-width="4"/><rect x="29" y="33" width="6" height="12" fill="' + c + '"/><rect x="20" y="45" width="24" height="8" rx="2" fill="' + c + '"/><text x="32" y="25" font-size="15" font-weight="800" text-anchor="middle" fill="#000" fill-opacity=".55" font-family="Arial">' + pos + '</text></svg>';
  }
  function helmet(col, visor, small) {
    var s = small ? 0.8 : 1;
    return '<svg viewBox="0 0 120 120" width="' + 150 * s + '" height="' + 150 * s + '"><path d="M18 74c0-34 20-56 46-56 26 0 40 20 40 46v18H18z" fill="' + col + '"/><path d="M60 52h44v20H54c-2-12 0-20 6-20z" fill="' + visor + '"/><path d="M20 86h84v10a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6z" fill="#222"/><path d="M30 40c8-10 18-14 30-14" stroke="#fff" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';
  }
  function scene3(season) {
    var sky = { summer: ['#6aa4dd', '#cfe3ef'], autumn: ['#7aa0c8', '#f0d6ae'], winter: ['#9fb6cc', '#e8eef4'], night: ['#050a18', '#1a2440'] }[season];
    var gnd = { summer: '#4c6e2c', autumn: '#8a6a2c', winter: '#eef3f8', night: '#1d2a18' }[season];
    var tree = { summer: '#1f3d22', autumn: '#c0661f', winter: '#2a4430', night: '#0c160d' }[season];
    var mt = { summer: '#7088a0', autumn: '#7a7f92', winter: '#b5c2d2', night: '#141c30' }[season];
    var s = '<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sk' + season + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset="1" stop-color="' + sky[1] + '"/></linearGradient></defs><rect width="200" height="120" fill="url(#sk' + season + ')"/>';
    if (season === 'night') s += '<circle cx="160" cy="24" r="11" fill="#f4f0dc"/><circle cx="30" cy="18" r="1.3" fill="#fff"/><circle cx="70" cy="30" r="1" fill="#fff"/><circle cx="110" cy="14" r="1.2" fill="#fff"/>';
    else s += '<circle cx="160" cy="26" r="10" fill="#fff7d8" opacity=".9"/>';
    s += '<path d="M0 70 40 34l26 22 30-32 40 36 26-18 38 28v50H0z" fill="' + mt + '"/>';
    if (season !== 'night') s += '<path d="M96 24l12 11-7-2-5 4-5-4-6 2z" fill="#fff" opacity=".9"/>';
    s += '<path d="M0 84 Q60 66 110 80 T200 76V120H0z" fill="' + gnd + '"/>';
    s += '<path d="M60 120 Q90 95 120 92 T200 86" stroke="' + (season === 'winter' ? '#c7cfda' : '#a8987c') + '" stroke-width="14" fill="none"/>';
    for (var i = 0; i < 9; i++) { var x = 6 + i * 22 + (i % 3) * 4, y = 84 - (i % 2) * 4, h = 22 + (i % 3) * 6; s += '<path d="M' + x + ' ' + (y - h) + ' l-8 ' + h + 'h16z" fill="' + tree + '"/>'; if (season === 'winter') s += '<path d="M' + x + ' ' + (y - h) + ' l-4 ' + h * 0.4 + 'h8z" fill="#fff"/>'; }
    // auto
    s += '<g transform="translate(116 82)"><path d="M0 8h34l-2-6-8-1-5-5H9L4 2 0 3z" fill="#c4161c"/><path d="M10-3h8l3 4H8z" fill="#18202c"/><circle cx="7" cy="9" r="3.4" fill="#111"/><circle cx="27" cy="9" r="3.4" fill="#111"/></g>';
    if (season !== 'winter') s += '<ellipse cx="108" cy="88" rx="12" ry="5" fill="' + (season === 'night' ? '#5a5040' : '#c8b896') + '" opacity=".7"/>';
    if (season === 'night') s += '<path d="M150 86l40-10v20z" fill="#fff8d0" opacity=".35"/>';
    return s + '</svg>';
  }

  function menuPlayers() {
    G && (G.state = 'menu'); setHud(false); stopAudio(); R.hush();
    show('<div class="title">RALLYE <b>TATRY</b></div><div class="row">' +
      '<button class="card pl" data-p="matko">' + helmet('#1f4fa8', '#1a2230') + '<span>Maťko</span></button>' +
      '<button class="card pl" data-p="adamko">' + helmet('#f2c200', '#1a2230', true) + '<span>Adamko</span></button></div>');
    scr.querySelectorAll('.pl').forEach(function (b) {
      b.onclick = function () { R.A.init(); R.primeVoice(); PL = b.dataset.p; say(PL === 'matko' ? 'Maťko, vyber si trať.' : 'Adamko, vyber si trať.'); menuTracks(); };
    });
  }
  function menuTracks() {
    var sv = R.SAVE[PL], liv = R.SAVE.set.liv || 0;
    var h = '<div class="top"><button class="ib big" id="bk">' + ICO.back + '</button><div class="who">' + (PL === 'matko' ? 'Maťko' : 'Adamko') + '</div>' +
      '<button class="ib big' + (R.SAVE.set.steer === 'tilt' ? ' sel' : '') + '" id="st">' + (R.SAVE.set.steer === 'tilt' ? ICO.tilt : ICO.btns) + '</button></div><div class="tracks">';
    R.TRACKS.forEach(function (t, i) {
      var lock = i >= sv.unlocked;
      h += '<button class="tr' + (lock ? ' lock' : '') + '" data-i="' + i + '">' + scene3(t.season) + '<div class="tn">' + t.name + '</div>' +
        (lock ? '<div class="lk">' + ICO.lock + '</div>' : (sv.cups[t.id] ? '<div class="cup">' + cupSvg(sv.cups[t.id], 54) + '</div>' : '')) +
        (!lock && sv.best[t.id] ? '<div class="bt">' + fmt(sv.best[t.id]) + '</div>' : '') + '</button>';
    });
    h += '</div><div class="livs">';
    R.LIVERIES.forEach(function (l, i) { h += '<button class="lv' + (i === liv ? ' sel' : '') + '" data-l="' + i + '" style="background:linear-gradient(160deg,' + l.c1 + ' 55%,' + l.c2 + ' 55%,' + l.c2 + ' 70%,' + l.c3 + ' 70%)"></button>'; });
    h += '</div>';
    show(h);
    $('bk').onclick = menuPlayers;
    $('st').onclick = function () {
      if (R.SAVE.set.steer === 'tilt') { R.SAVE.set.steer = 'btn'; R.store(); say('Riadenie tlačidlami.'); menuTracks(); }
      else enableTilt(function (ok) { if (ok) { R.SAVE.set.steer = 'tilt'; R.store(); say('Riadenie naklápaním. Drž zariadenie ako volant.'); } else say('Naklápanie tu nefunguje.'); menuTracks(); });
    };
    scr.querySelectorAll('.lv').forEach(function (b) { b.onclick = function () { R.SAVE.set.liv = +b.dataset.l; R.store(); menuTracks(); }; });
    scr.querySelectorAll('.tr').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.i;
        if (i >= sv.unlocked) { say(PL === 'adamko' ? 'Túto trať odomkneš, keď dokončíš predchádzajúcu.' : 'Túto trať odomkneš, keď skončíš na pódiu na predchádzajúcej trati.'); return; }
        startRace(i);
      };
    });
  }
  function startRace(i) {
    R.A.init();
    trackI = i; hideScr();
    $('load').style.display = 'flex';
    if (R.SAVE.set.steer === 'tilt' && !tilt.on) enableTilt();
    tilt.a0 = null;
    setTimeout(function () {
      try { buildRace(i, R.SAVE.set.liv || 0); } catch (e) { $('load').innerHTML = '<div style="color:#fff">Chyba: ' + e.message + '</div>'; throw e; }
      $('load').style.display = 'none'; setHud(true);
      document.body.classList.toggle('adam', PL === 'adamko');
      document.body.classList.toggle('tiltm', R.SAVE.set.steer === 'tilt');
      lights(0); $('msg').style.opacity = 0;
      G.state = 'count'; G.countT = 3.9;
      say(PL === 'adamko' ? 'Pozor, pripraviť, štart!' : 'Trať ' + R.TRACKS[i].name + '. ' + G.laps + ' kolá. Pripraviť!');
    }, 60);
  }
  function showResult(st, pos, newBest) {
    setHud(false);
    var h = '<div class="res"><div class="big">' + cupSvg(Math.min(pos, 4), 150) + '<div class="place">' + pos + '.</div></div><table>';
    st.forEach(function (c, i) {
      var t = c.finished ? c.finishT : c.estT;
      h += '<tr class="' + (c.isPlayer ? 'me' : '') + '"><td>' + (i + 1) + '.</td><td><i style="background:' + c.L.c1 + '"></i>' + c.num + '</td><td>' + c.name + '</td><td>' + (c.retired ? 'odstúpil' : (i === 0 ? fmt(t) : '+' + Math.max(0, t - (st[0].finished ? st[0].finishT : st[0].estT)).toFixed(1) + ' s')) + '</td></tr>';
    });
    h += '</table>' + (newBest ? '<div class="nb">★ ' + fmt(G.player.finishT) + '</div>' : '') + '<div class="btns"><button class="ib big" id="rh">' + ICO.home + '</button><button class="ib big" id="ra">' + ICO.again + '</button>' +
      (G.ti + 1 < R.TRACKS.length && R.SAVE[PL].unlocked > G.ti + 1 ? '<button class="ib big go" id="rn">' + ICO.next + '</button>' : '') + '</div></div>';
    show(h);
    $('rh').onclick = menuTracks; $('ra').onclick = function () { startRace(G.ti); };
    if ($('rn')) $('rn').onclick = function () { startRace(G.ti + 1); };
  }
  function showWreck() {
    setHud(false);
    show('<div class="res"><div class="wreck"><svg viewBox="0 0 160 90" width="260"><path d="M14 62h120l-6-18-24-4-14-14H50L36 40l-20 6z" fill="#555" transform="rotate(8 80 50)"/><path d="M56 32h22l8 10H48z" fill="#223" transform="rotate(8 80 50)"/><circle cx="40" cy="70" r="11" fill="#111"/><path d="M70 22c-6-10 4-14 0-22M86 24c-4-8 6-12 2-20" stroke="#888" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M116 66l10 10M126 66l-10 10" stroke="#ff3b30" stroke-width="6" stroke-linecap="round"/></svg></div>' +
      '<div class="place sm">Auto je nepojazdné</div><div class="btns"><button class="ib big" id="rh">' + ICO.home + '</button><button class="ib big go" id="ra">' + ICO.again + '</button></div></div>');
    $('rh').onclick = menuTracks; $('ra').onclick = function () { startRace(G.ti); };
  }
  function pauseBtn() {
    if (!G || (G.state !== 'race' && G.state !== 'count' && G.state !== 'pause')) return;
    if (G.state === 'pause') { G.state = G.prevState; hideScr(); last = performance.now(); return; }
    G.prevState = G.state; G.state = 'pause'; R.hush();
    if (G.eng) { G.eng.set(1000, 0, 0); G.eng2.set(1000, 0, 0); G.surf.set(0, 0, 0); }
    show('<div class="res"><div class="btns"><button class="ib big go" id="pc">' + ICO.play + '</button><button class="ib big" id="pa">' + ICO.again + '</button><button class="ib big" id="ph">' + ICO.home + '</button></div></div>');
    $('pc').onclick = pauseBtn; $('pa').onclick = function () { startRace(G.ti); }; $('ph').onclick = menuTracks;
  }
  $('bPause').onclick = pauseBtn; $('bCam').onclick = camBtn;
  $('bReset').onclick = function () { if (G && G.state === 'race' && !G.player.wrecked) respawn(G.player, false); };
  document.addEventListener('visibilitychange', function () { if (document.hidden && G && G.state === 'race') pauseBtn(); });

  // ikonka: záber auta spredu
  function iconShot() {
    var p = G.player; G.state = 'menu'; setHud(false);
    var f = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q), l = new THREE.Vector3(1, 0, 0).applyQuaternion(p.q);
    camera.position.copy(p.p).addScaledVector(f, 5.3).addScaledVector(l, 2.4); camera.position.y += 1.0;
    camera.fov = 50; camera.aspect = 1; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0);
    camera.lookAt(p.p.x - f.x * 0.3 + l.x * 0.35, p.p.y + 0.1, p.p.z - f.z * 0.3 + l.z * 0.35);
    G.cars.forEach(function (c) { if (!c.isPlayer && c.p.distanceTo(p.p) < 7) c.mesh.visible = false; });
    G.W.update(0, camera, 0); camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); G.W.cullTrees(frustum, camera);
    renderer.render(G.scene, camera);
  }
  // testovací háčik
  window.__T = { icon: iconShot, info: function () { return renderer.info.render; }, G: function () { return G; }, sim: function (sec) { for (var t = 0; t < sec; t += 1 / 30) update(1 / 30); }, shot: function () { camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); G.W.cullTrees(frustum, camera); renderer.render(G.scene, camera); }, start: function (pl, i) { PL = pl; startRace(i); }, keys: keys, touch: function () { return touchK; } };

  resize();
  menuPlayers();
})();
