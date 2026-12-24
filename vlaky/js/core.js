'use strict';
/* ===== Veľká železnica – základ: matematika, šum, ukladanie, hlas, zvuk, stavebnica geometrie ===== */
var V = {};
V.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
V.lerp = function (a, b, t) { return a + (b - a) * t; };
V.smooth = function (a, b, x) { var t = V.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
V.wrapA = function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
V.rng = function (seed) {
  var s = seed >>> 0;
  return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
V.hash = function (a, b, c) {
  var h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 59);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return (h ^ (h >>> 13)) >>> 0;
};
V.pick = function (arr, rnd) { return arr[Math.floor((rnd || Math.random)() * arr.length) % arr.length]; };
V.makeNoise = function (seed) {
  var rnd = V.rng(seed), P = new Float32Array(256 * 256);
  for (var i = 0; i < P.length; i++) P[i] = rnd() * 2 - 1;
  function n(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    var ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    // posun riadkov, aby sa vzor nekonečného sveta neopakoval každých 256 dielikov
    var a = P[((ix & 255) << 8 | (iz & 255)) ^ hb(ix, iz)], b = P[((ix + 1 & 255) << 8 | (iz & 255)) ^ hb(ix + 1, iz)];
    var c = P[((ix & 255) << 8 | (iz + 1 & 255)) ^ hb(ix, iz + 1)], d = P[((ix + 1 & 255) << 8 | (iz + 1 & 255)) ^ hb(ix + 1, iz + 1)];
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  function hb(ix, iz) { return (Math.imul(ix >> 8, 40503) ^ Math.imul(iz >> 8, 30011)) & 65535; }
  return n;
};
/* farby zadávame v sRGB, počítame lineárne */
V.C = function (hex) { return new THREE.Color(hex).convertSRGBToLinear(); };

/* ---------- ukladanie ---------- */
V.KEY = 'velkaZeleznica.v1';
V.blankP = function () { return { coins: 300, xp: 0, seed: 1 + Math.floor(Math.random() * 1e6), links: {}, lvl: {}, at: '0,0', own: [0], loco: 0, autos: [], cn: 0, done: 0, tut: {}, st: {}, goal: null, goalN: 0, hour: 9, last: 0 }; };
V.load = function () {
  var s = null; try { s = JSON.parse(localStorage.getItem(V.KEY)); } catch (e) {}
  s = s || {}; ['matko', 'adamko'].forEach(function (k) { s[k] = Object.assign(V.blankP(), s[k] || {}); });
  s.set = Object.assign({ cam: 0, mus: 1 }, s.set || {}); return s;
};
V.SAVE = V.load();
V.store = function () { try { localStorage.setItem(V.KEY, JSON.stringify(V.SAVE)); } catch (e) {} };

/* ---------- hlas ---------- */
(function () {
  var skV = null, lastT = '', lastAt = 0;
  function pickV() { try { var vs = speechSynthesis.getVoices(); skV = vs.find(function (v) { return /^sk/i.test(v.lang); }) || vs.find(function (v) { return /^cs/i.test(v.lang); }) || null; } catch (e) {} }
  try { pickV(); speechSynthesis.onvoiceschanged = pickV; } catch (e) {}
  V.lastSay = '';
  V.say = function (t, opt) {
    opt = opt || {}; var now = Date.now();
    if (t === lastT && now - lastAt < 3500) return; lastT = t; lastAt = now; if (!opt.minor) V.lastSay = t;
    if (V.showSay) V.showSay(t);
    try { if (opt.cut !== false) speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'sk-SK'; if (skV) u.voice = skV; u.rate = 1.02; u.pitch = 1.02; speechSynthesis.speak(u); } catch (e) {}
  };
  var primed = false;
  V.primeVoice = function () { if (primed) return; primed = true; try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} };
})();

/* ---------- zvuk ---------- */
V.A = (function () {
  var A = { ctx: null }, nb = null, c;
  A.init = function () {
    if (A.ctx) { if (A.ctx.state !== 'running') A.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    c = A.ctx = new AC();
    var m = A.master = c.createGain(); m.gain.value = 0.75; m.connect(c.destination);
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(m); A.bus = comp;
    var len = c.sampleRate * 2; nb = c.createBuffer(1, len, c.sampleRate); var d = nb.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // trvalé vrstvy: hukot koľají, vietor, dážď, dieselový motor, syčanie bŕzd
    A.roll = layer('lowpass', 260, 0.7); A.wind = layer('bandpass', 700, 0.5); A.rain = layer('highpass', 2500, 0.3); A.brk = layer('bandpass', 3100, 9);
    var o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(A.bus); o1.start(); o2.start(); A.mot = { o1: o1, o2: o2, f: f, g: g };
    document.addEventListener('visibilitychange', function () { if (document.hidden) c.suspend(); else c.resume(); });
  };
  function layer(type, fr, q) { var s = c.createBufferSource(); s.buffer = nb; s.loop = true; var f = c.createBiquadFilter(); f.type = type; f.frequency.value = fr; f.Q.value = q; var g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(A.bus); s.start(0, Math.random()); return { f: f, g: g }; }
  function set(p, v, k) { p.setTargetAtTime(v, c.currentTime, k || 0.1); }
  A.layers = function (v, power, kind, brake, rain, tunnel) {
    if (!c) return;
    set(A.roll.g.gain, Math.min(0.5, v * 0.017) * (tunnel ? 1.6 : 1)); set(A.roll.f.frequency, 160 + v * 13);
    set(A.wind.g.gain, Math.min(0.07, v * v * 0.00006)); set(A.rain.g.gain, rain * 0.05, 0.5);
    set(A.brk.g.gain, brake && v > 0.6 ? 0.06 * Math.min(1, v / 8) : 0); set(A.brk.f.frequency, 2200 + v * 50);
    if (kind === 'steam' || !kind) set(A.mot.g.gain, 0);
    else {
      var e = kind !== 'diesel', b = e ? 90 + v * 14 : 34 + power * 22 + v * 0.5;
      set(A.mot.o1.frequency, b); set(A.mot.o2.frequency, e ? b * 1.5 : b * 0.5); set(A.mot.f.frequency, e ? 500 + v * 20 : 190 + power * 260);
      set(A.mot.g.gain, e ? 0.012 + 0.03 * Math.abs(power) * Math.min(1, v / 5 + 0.2) : 0.1 + 0.12 * power);
    }
  };
  A.quiet = function () { if (!c) return; [A.roll, A.wind, A.rain, A.brk, A.mot].forEach(function (l) { set(l.g.gain, 0); }); };
  function burst(type, f0, f1, q, vol, dur, at) {
    if (!c) return; var t = c.currentTime + (at || 0), s = c.createBufferSource(); s.buffer = nb; s.loop = true; var f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(A.bus); s.start(t, Math.random()); s.stop(t + dur + 0.03);
  }
  function tone(type, f0, f1, vol, dur, at) {
    if (!c) return; var t = c.currentTime + (at || 0), o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(A.bus); o.start(t); o.stop(t + dur + 0.03);
  }
  A.chuff = function (p, v) { burst('bandpass', 420 + v * 14, 170, 0.8, 0.12 + 0.3 * p, V.clamp(0.34 - v * 0.007, 0.1, 0.34)); };
  A.clack = function (v) { var k = Math.min(1, v / 14); burst('lowpass', 900, 180, 1, 0.1 * k + 0.03, 0.06); burst('lowpass', 800, 160, 1, 0.09 * k + 0.02, 0.06, 0.11); };
  A.horn = function (kind, small) {
    if (!c) return; var t = c.currentTime, d = small ? 0.5 : 1.1, fs = kind === 'steam' ? [587, 698, 880] : kind === 'diesel' ? [277, 330, 415] : [370, 466, 554];
    fs.forEach(function (fr) {
      var o = c.createOscillator(); o.type = kind === 'steam' ? 'triangle' : 'sawtooth'; o.frequency.setValueAtTime(fr * 0.94, t); o.frequency.linearRampToValueAtTime(fr, t + 0.09); o.frequency.setValueAtTime(fr, t + d * 0.8); o.frequency.linearRampToValueAtTime(fr * 0.93, t + d);
      var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'steam' ? 3500 : 1600; var g = c.createGain(), vol = (small ? 0.03 : 0.12) * (kind === 'steam' ? 1.2 : 0.8);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.setValueAtTime(vol, t + d * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(f); f.connect(g); g.connect(A.bus); o.start(t); o.stop(t + d + 0.05);
    });
    if (kind === 'steam') burst('highpass', 3000, 2600, 0.5, small ? 0.02 : 0.06, d);
  };
  A.click = function () { tone('square', 900, 500, 0.06, 0.05); };
  A.sw = function () { burst('bandpass', 1500, 500, 3, 0.4, 0.09); burst('bandpass', 900, 300, 3, 0.45, 0.13, 0.12); tone('triangle', 240, 110, 0.25, 0.12, 0.12); };
  A.coin = function () { tone('sine', 988, 988, 0.13, 0.09); tone('sine', 1319, 1319, 0.13, 0.28, 0.08); };
  A.thud = function (p) { p = p || 1; tone('sine', 130, 42, 0.5 * p, 0.28); burst('lowpass', 700, 120, 1, 0.35 * p, 0.2); };
  A.crash = function () { burst('lowpass', 2500, 150, 0.7, 0.7, 0.6); tone('sine', 100, 30, 0.6, 0.5); };
  A.pour = function () { burst('bandpass', 1300 + Math.random() * 600, 700, 1.2, 0.12, 0.16); };
  A.bell = function () { tone('sine', 1180, 1170, 0.09, 0.32); tone('sine', 2350, 2340, 0.03, 0.2); };
  A.build = function () { burst('bandpass', 2600, 1700, 6, 0.3, 0.07); tone('triangle', 1100 + Math.random() * 300, 700, 0.1, 0.08); };
  A.bad = function () { tone('sawtooth', 220, 130, 0.13, 0.35); };
  A.pop = function () { tone('sine', 500, 1300, 0.2, 0.09); };
  A.fan = function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone('triangle', f, f, 0.17, i === 5 ? 0.8 : 0.2, i * 0.13); tone('sawtooth', f / 2, f / 2, 0.035, i === 5 ? 0.8 : 0.2, i * 0.13); }); };
  A.moo = function () { if (!c) return; var t = c.currentTime, o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(185, t + 0.3); o.frequency.linearRampToValueAtTime(110, t + 1); var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 1.5; var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.15); g.gain.linearRampToValueAtTime(0.0001, t + 1); o.connect(f); f.connect(g); g.connect(A.bus); o.start(t); o.stop(t + 1.05); };
  A.saw = function () { burst('bandpass', 1900, 1300, 2.5, 0.3, 0.16); burst('bandpass', 1300, 1900, 2.5, 0.3, 0.16, 0.17); };
  return A;
})();

/* ---------- stavebnica geometrie: všetko do jedného meshu s farbami vrcholov ---------- */
V.Geo = function () { this.p = []; this.n = []; this.c = []; this.u = null; this.m = new THREE.Matrix4(); this.stack = []; this.jit = 0; this.rnd = Math.random; };
(function (P) {
  var a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3(), M = new THREE.Matrix4(), cache = {};
  P.col = function (h) { if (h && h.isColor) return h; return cache[h] || (cache[h] = V.C(h)); };
  P.push = function () { this.stack.push(this.m.clone()); return this; };
  P.pop = function () { this.m = this.stack.pop(); return this; };
  P.at = function (x, y, z, ry, rx, rz) { this.m.multiply(M.makeTranslation(x, y, z)); if (ry) this.m.multiply(M.makeRotationY(ry)); if (rx) this.m.multiply(M.makeRotationX(rx)); if (rz) this.m.multiply(M.makeRotationZ(rz)); return this; };
  P.vert = function (v, n, col, k) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r * k, col.g * k, col.b * k); };
  P.tri = function (A, B, C, col, k) {
    col = this.col(col); k = k || 1; if (this.jit) k *= 1 + (this.rnd() - 0.5) * this.jit;
    a.set(A[0], A[1], A[2]).applyMatrix4(this.m); b.set(B[0], B[1], B[2]).applyMatrix4(this.m); c.set(C[0], C[1], C[2]).applyMatrix4(this.m);
    nn.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize(); this.vert(a, nn, col, k); this.vert(b, nn, col, k); this.vert(c, nn, col, k);
    if (this.u) this.u.push(0, 0, 0, 0, 0, 0);
  };
  P.quad = function (A, B, C, D, col, k, uv) {
    col = this.col(col); k = k || 1; if (this.jit) k *= 1 + (this.rnd() - 0.5) * this.jit;
    a.set(A[0], A[1], A[2]).applyMatrix4(this.m); b.set(B[0], B[1], B[2]).applyMatrix4(this.m); c.set(C[0], C[1], C[2]).applyMatrix4(this.m); d.set(D[0], D[1], D[2]).applyMatrix4(this.m);
    nn.crossVectors(e1.subVectors(b, a), e2.subVectors(d, a)).normalize();
    this.vert(a, nn, col, k); this.vert(b, nn, col, k); this.vert(c, nn, col, k); this.vert(a, nn, col, k); this.vert(c, nn, col, k); this.vert(d, nn, col, k);
    if (this.u) { uv = uv || [0, 0, 0, 0]; var u0 = uv[0], v0 = uv[1], u1 = uv[2], v1 = uv[3]; this.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); }
  };
  /* kváder so stredom spodku v [x,y,z]; tx = koľko okien (pre textúrované steny) */
  P.box = function (x, y, z, w, h, l, col, o) {
    o = o || {}; var X = w / 2, Z = l / 2, t = o.taper || 1, X2 = X * t, Z2 = Z * (o.taperZ || t), y1 = y + h, c2 = o.top || col, uw = o.uv ? [0, 0, o.uv[0], o.uv[1]] : null, ul = o.uv ? [0, 0, o.uv[2], o.uv[1]] : null;
    this.quad([x - X, y, z + Z], [x + X, y, z + Z], [x + X2, y1, z + Z2], [x - X2, y1, z + Z2], col, 0.96, uw);
    this.quad([x + X, y, z - Z], [x - X, y, z - Z], [x - X2, y1, z - Z2], [x + X2, y1, z - Z2], col, 0.96, uw);
    this.quad([x + X, y, z + Z], [x + X, y, z - Z], [x + X2, y1, z - Z2], [x + X2, y1, z + Z2], col, 1, ul);
    this.quad([x - X, y, z - Z], [x - X, y, z + Z], [x - X2, y1, z + Z2], [x - X2, y1, z - Z2], col, 1, ul);
    if (!o.noTop) this.quad([x - X2, y1, z + Z2], [x + X2, y1, z + Z2], [x + X2, y1, z - Z2], [x - X2, y1, z - Z2], c2);
    if (o.bot) this.quad([x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z], col, 0.6);
    return this;
  };
  /* valec pozdĺž osi y */
  P.cyl = function (x, y, z, r0, r1, h, seg, col, o) {
    o = o || {}; col = this.col(col); var pr = [], i, sl = (r0 - r1) / h, ln = Math.sqrt(1 + sl * sl);
    for (i = 0; i <= seg; i++) { var t = i / seg * Math.PI * 2; pr.push([Math.cos(t), Math.sin(t)]); }
    var N = new THREE.Matrix3().setFromMatrix4(this.m), vv = [a, b, c, d], m = this.m;
    var top = o.top ? this.col(o.top) : col;
    for (i = 0; i < seg; i++) {
      var q = pr[i], w = pr[i + 1], list = [[q, r0, y], [q, r1, y + h], [w, r1, y + h], [w, r0, y]];
      var vs = list.map(function (L) { return { v: new THREE.Vector3(x + L[0][0] * L[1], L[2], z + L[0][1] * L[1]).applyMatrix4(m), n: new THREE.Vector3(L[0][0] / ln, sl / ln, L[0][1] / ln).applyMatrix3(N).normalize() }; });
      var self = this; [0, 1, 2, 0, 2, 3].forEach(function (k) { self.vert(vs[k].v, vs[k].n, col, 1); }); if (this.u) this.u.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      if (r1 > 0 && !o.open) this.tri([x, y + h, z], [x + w[0] * r1, y + h, z + w[1] * r1], [x + q[0] * r1, y + h, z + q[1] * r1], top);
      if (o.bot) this.tri([x, y, z], [x + q[0] * r0, y, z + q[1] * r0], [x + w[0] * r0, y, z + w[1] * r0], col, 0.7);
    }
    return this;
  };
  /* ležiaci valec pozdĺž osi z (kotol, cisterna) */
  P.tube = function (x, y, z0, z1, r0, r1, seg, col, o) { this.push(); this.at(x, y, z0, 0, Math.PI / 2); this.cyl(0, 0, 0, r0, r1, z1 - z0, seg, col, Object.assign({ bot: 1 }, o || {})); this.pop(); return this; };
  P.wheel = function (x, y, z, r, w, seg, col, hub) { this.push(); this.at(x - w / 2, y, z, 0, 0, -Math.PI / 2); this.cyl(0, 0, 0, r, r, w, seg, col, { bot: 1, top: hub }); this.pop(); return this; };
  P.ball = function (x, y, z, r, seg, col, sy, half) {
    sy = sy || 1; col = this.col(col); var rows = Math.max(3, seg >> 1), N = new THREE.Matrix3().setFromMatrix4(this.m), self = this, r0 = 0, r1 = half ? rows >> 1 : rows;
    function mk(i, j) { var th = i / rows * Math.PI, ph = j / seg * Math.PI * 2, nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph); return { v: new THREE.Vector3(x + nx * r, y + ny * r * sy, z + nz * r).applyMatrix4(self.m), n: new THREE.Vector3(nx, ny / sy, nz).applyMatrix3(N).normalize() }; }
    for (var i = r0; i < r1; i++) for (var j = 0; j < seg; j++) { var A = mk(i, j), B = mk(i, j + 1), C = mk(i + 1, j + 1), D = mk(i + 1, j);[A, B, C, A, C, D].forEach(function (q) { self.vert(q.v, q.n, col, 1); }); if (this.u) this.u.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); }
    return this;
  };
  /* sedlová strecha, hrebeň pozdĺž z */
  P.roof = function (x, y, z, w, h, l, col, wall) {
    var X = w / 2, Z = l / 2;
    this.quad([x + X, y, z + Z], [x + X, y, z - Z], [x, y + h, z - Z], [x, y + h, z + Z], col); this.quad([x - X, y, z - Z], [x - X, y, z + Z], [x, y + h, z + Z], [x, y + h, z - Z], col, 0.92);
    this.tri([x - X, y, z + Z], [x + X, y, z + Z], [x, y + h, z + Z], wall || col, 0.95); this.tri([x + X, y, z - Z], [x - X, y, z - Z], [x, y + h, z - Z], wall || col, 0.95); return this;
  };
  /* profil (pole [x,y]) natiahnutý pozdĺž z – karosérie */
  P.extrude = function (prof, z0, z1, col, o) {
    o = o || {}; var n = prof.length, s1 = o.s1 || 1, dy = o.dy || 0;
    for (var i = 0; i < n; i++) { var A = prof[i], B = prof[(i + 1) % n], cc = o.cols ? o.cols[i] || col : col; this.quad([A[0], A[1], z0], [B[0], B[1], z0], [B[0] * s1, B[1] * (o.sy || 1) + dy, z1], [A[0] * s1, A[1] * (o.sy || 1) + dy, z1], cc); }
    if (!o.open) for (i = 1; i < n - 1; i++) { this.tri([prof[0][0], prof[0][1], z0], [prof[i + 1][0], prof[i + 1][1], z0], [prof[i][0], prof[i][1], z0], o.cap || col, 0.95); this.tri([prof[0][0] * s1, prof[0][1] * (o.sy || 1) + dy, z1], [prof[i][0] * s1, prof[i][1] * (o.sy || 1) + dy, z1], [prof[i + 1][0] * s1, prof[i + 1][1] * (o.sy || 1) + dy, z1], o.cap || col, 0.95); }
    return this;
  };
  P.geo = function () {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    if (this.u) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.computeBoundingSphere(); return g;
  };
  P.mesh = function (mat, sh) { var m = new THREE.Mesh(this.geo(), mat); if (sh) m.castShadow = true; return m; };
})(V.Geo.prototype);

V.canvasTex = function (w, h, draw, rep) {
  var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
};
V.dispose = function (o) { o.traverse(function (m) { if (m.geometry && !m.geometry.keep) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); if (m.material && m.material.own) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); if (o.parent) o.parent.remove(o); };
