'use strict';
/* ===== Biely štít – spoločné nástroje: náhoda, šum, ukladanie, hlas, zvuk, vstup ===== */
var Z = {};

Z.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
Z.lerp = function (a, b, t) { return a + (b - a) * t; };
Z.damp = function (a, b, k, dt) { return b + (a - b) * Math.exp(-k * dt); };
Z.smooth = function (a, b, x) { var t = Z.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
Z.wrapA = function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
Z.hash = function (a, b) { var h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x6D2B79F5, 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 13; return h >>> 0; };

Z.rng = function (seed) {
  var s = seed >>> 0;
  function r() {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  r.range = function (a, b) { return a + (b - a) * r(); };
  r.int = function (a, b) { return a + Math.floor(r() * (b - a + 1)); };
  r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
  r.weighted = function (o) { // {kľúč: váha}
    var k, t = 0; for (k in o) t += o[k];
    var x = r() * t; for (k in o) { x -= o[k]; if (x <= 0 && o[k] > 0) return k; }
    for (k in o) if (o[k] > 0) return k;
  };
  return r;
};

Z.makeNoise = function (seed) {
  var rnd = Z.rng(seed), P = new Float32Array(256 * 256);
  for (var i = 0; i < P.length; i++) P[i] = rnd() * 2 - 1;
  function n(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    var ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    var x0 = ix & 255, x1 = (ix + 1) & 255, z0 = (iz & 255) << 8, z1 = ((iz + 1) & 255) << 8;
    var a = P[z0 | x0], b = P[z0 | x1], c = P[z1 | x0], d = P[z1 | x1];
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  n.fbm = function (x, z, oct) {
    var s = 0, a = 1, f = 1, t = 0;
    for (var o = 0; o < oct; o++) { s += n(x * f + o * 17.3, z * f - o * 9.1) * a; t += a; a *= 0.5; f *= 2.03; }
    return s / t;
  };
  return n;
};

/* ---------- ukladanie ---------- */
Z.KEY = 'bielyStit.v1';
Z.blankP = function () {
  return { peak: 1, medals: 0, flakes: 0, n: 0, up: { speed: 0, grip: 0, jump: 0, snow: 0 }, look: { jacket: 0, board: 0, sled: 0 }, own: [], best: 0, stars: 0, daily: '', bestTrick: 0, streak: 0 };
};
Z.load = function () {
  var s = null;
  try { s = JSON.parse(localStorage.getItem(Z.KEY)); } catch (e) {}
  if (!s || typeof s !== 'object') s = {};
  ['matko', 'adamko'].forEach(function (w) {
    var b = Z.blankP(), o = s[w] || {};
    for (var k in b) if (o[k] === undefined) o[k] = b[k];
    for (k in b.up) if (o.up[k] === undefined) o.up[k] = 0;
    s[w] = o;
  });
  if (!s.set) s.set = { tilt: false, tier: -1, music: true };
  return s;
};
Z.SAVE = Z.load();
Z.store = function () { try { localStorage.setItem(Z.KEY, JSON.stringify(Z.SAVE)); } catch (e) {} };
Z.who = 'matko';
Z.easy = function () { return Z.who === 'adamko'; };
Z.me = function () { return Z.SAVE[Z.who]; };

/* ---------- hlas ---------- */
(function () {
  var skV = null, primed = false;
  function pickV() { try { var vs = speechSynthesis.getVoices(); skV = vs.find(function (v) { return /^sk/i.test(v.lang); }) || vs.find(function (v) { return /^cs/i.test(v.lang); }) || null; } catch (e) {} }
  try { pickV(); speechSynthesis.onvoiceschanged = pickV; } catch (e) {}
  Z.lastSay = '';
  Z.say = function (t, soft) {
    Z.lastSay = t;
    try {
      if (soft && speechSynthesis.speaking) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(t); u.lang = 'sk-SK'; if (skV) u.voice = skV;
      u.rate = 1.05; u.pitch = 1.0; speechSynthesis.speak(u);
    } catch (e) {}
  };
  Z.hush = function () { try { speechSynthesis.cancel(); } catch (e) {} };
  Z.primeVoice = function () { if (primed) return; primed = true; try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} };
})();
/* slovenské skloňovanie počtov: Z.num(3,'bránka','bránky','bránok') */
Z.num = function (n, one, few, many) { return n + ' ' + (n === 1 ? one : n >= 2 && n <= 4 ? few : many); };

/* ---------- zvuk (všetko generované) ---------- */
Z.A = (function () {
  var A = { ctx: null }, nb = null;
  A.init = function () {
    if (A.ctx) { if (A.ctx.state !== 'running') A.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    var c = A.ctx = new AC();
    A.master = c.createGain(); A.master.gain.value = 0.85; A.master.connect(c.destination);
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(A.master); A.bus = comp;
    A.mus = c.createGain(); A.mus.gain.value = 0.5; A.mus.connect(A.bus);
    var len = c.sampleRate * 2; nb = c.createBuffer(1, len, c.sampleRate);
    var d = nb.getChannelData(0), b0 = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; d[i] = w * 0.6 + b0 * 3; }
    loops();
  };
  var L = null;
  function loop(type, freq, q) {
    var c = A.ctx, s = c.createBufferSource(); s.buffer = nb; s.loop = true;
    var f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    var g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(A.bus); s.start(0, Math.random() * 1.5);
    return { f: f, g: g };
  }
  function loops() { L = { wind: loop('bandpass', 420, 0.7), glide: loop('bandpass', 1500, 0.5), carve: loop('highpass', 2600, 0.6), rumble: loop('lowpass', 110, 0.8) }; }
  A.ride = function (wind, glide, carve, rumble, sp) {
    if (!L) return; var t = A.ctx.currentTime;
    L.wind.g.gain.setTargetAtTime(wind * 0.35, t, 0.12); L.wind.f.frequency.setTargetAtTime(320 + sp * 26, t, 0.15);
    L.glide.g.gain.setTargetAtTime(glide * 0.12, t, 0.06); L.glide.f.frequency.setTargetAtTime(900 + sp * 45, t, 0.1);
    L.carve.g.gain.setTargetAtTime(carve * 0.16, t, 0.05);
    L.rumble.g.gain.setTargetAtTime(rumble * 1.2, t, 0.2);
  };
  A.quiet = function () { A.ride(0, 0, 0, 0, 0); };
  function tone(type, f0, f1, dur, vol, at, bus) {
    if (!A.ctx) return; var c = A.ctx, t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(bus || A.bus); o.start(t); o.stop(t + dur + 0.05);
  }
  function burst(type, f0, f1, q, dur, vol, at) {
    if (!A.ctx) return; var c = A.ctx, t = c.currentTime + (at || 0), s = c.createBufferSource(); s.buffer = nb;
    var f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(f); f.connect(g); g.connect(A.bus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  A.flake = function (k) { var f = 1050 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12, 14, 16][k % 8]); tone('sine', f, f, 0.35, 0.16); tone('sine', f * 2.01, f * 2.01, 0.2, 0.05); };
  A.land = function (p) { tone('sine', 120, 38, 0.22, 0.7 * p); burst('lowpass', 1800, 300, 0.5, 0.3, 0.5 * p); };
  A.jump = function () { burst('bandpass', 700, 2600, 1.2, 0.22, 0.3); };
  A.whoosh = function () { burst('bandpass', 500, 1900, 2, 0.25, 0.4); };
  A.splat = function (v) { v = v || 1; burst('lowpass', 2400, 350, 0.6, 0.2, 0.8 * v); tone('sine', 170, 60, 0.12, 0.35 * v); };
  A.crash = function () { burst('lowpass', 1400, 160, 0.5, 0.6, 1); tone('sine', 95, 32, 0.35, 0.8); burst('highpass', 3000, 1800, 0.5, 0.35, 0.25, 0.05); };
  A.tap = function () { tone('triangle', 660, 880, 0.09, 0.16); };
  A.nope = function () { tone('triangle', 220, 160, 0.22, 0.2); };
  A.beep = function (hi) { tone('triangle', hi ? 1047 : 523, hi ? 1047 : 523, hi ? 0.6 : 0.22, 0.3); };
  A.good = function () { tone('triangle', 784, 784, 0.14, 0.2); tone('triangle', 1175, 1175, 0.3, 0.2, 0.09); };
  A.gate = function () { tone('triangle', 988, 988, 0.12, 0.2); };
  A.buy = function () { [523, 659, 784, 1047].forEach(function (f, i) { tone('triangle', f, f, 0.25, 0.18, i * 0.07); }); };
  A.fanfare = function () { [[523, 0], [659, .14], [784, .28], [1047, .42], [784, .6], [1047, .74]].forEach(function (n) { tone('sawtooth', n[0], n[0], 0.45, 0.07, n[1]); tone('triangle', n[0], n[0], 0.5, 0.18, n[1]); }); };
  A.sad = function () { [[440, 0], [392, .2], [330, .42]].forEach(function (n) { tone('triangle', n[0], n[0] * 0.98, 0.4, 0.18, n[1]); }); };
  A.cheer = function () { burst('bandpass', 900, 1300, 0.8, 1.8, 0.35); };
  A.bell = function () { [1319, 1319, 1319].forEach(function (f, i) { tone('sine', f * 2, f * 2, 0.3, 0.1, i * 0.18); }); };
  A.roar = function () { tone('sawtooth', 130, 48, 1.1, 0.35); burst('lowpass', 700, 140, 2, 1.1, 0.7); };

  /* pokojná generovaná hudba: iný motív pre každý vrch */
  var M = { on: false, next: 0, step: 0, seed: 1, fast: false };
  var CH = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17], [2, 5, 9, 12], [4, 7, 11, 14]];
  A.music = function (seed, fast) { M.seed = seed; M.fast = fast; M.on = true; M.step = 0; M.r = Z.rng(seed + 5); M.root = 196 * Math.pow(2, (seed % 6) / 12); M.prog = [0, M.r.int(1, 3), M.r.int(2, 5), 3]; if (A.ctx) M.next = A.ctx.currentTime + 0.1; };
  A.musicOff = function () { M.on = false; };
  A.tick = function () {
    if (!M.on || !A.ctx || !Z.SAVE.set.music || A.ctx.state !== 'running') return;
    var now = A.ctx.currentTime, st = M.fast ? 0.19 : 0.3;
    if (M.next < now - 0.3) M.next = now + 0.05; // nedobiehať zameškané tóny
    while (M.next < now + 0.15) {
      var ch = CH[M.prog[(M.step >> 4) & 3]], i = M.step & 15, at = M.next - now, f;
      if (i === 0) ch.slice(0, 3).forEach(function (n) { var q = M.root * Math.pow(2, n / 12); tone('sine', q, q, st * 15, 0.05, at, A.mus); });
      if (M.fast ? i % 4 === 0 : i % 8 === 0) { f = M.root / 2 * Math.pow(2, ch[0] / 12); tone('triangle', f, f, st * 3, 0.16, at, A.mus); }
      if (M.r() < (M.fast ? 0.7 : 0.5)) { f = M.root * 2 * Math.pow(2, M.r.pick(ch) / 12); tone('sine', f, f, 0.8, 0.06, at, A.mus); }
      if (M.fast && i % 4 === 2) tone('sine', 5200, 4800, 0.05, 0.025, at, A.mus);
      M.next += st; M.step++;
    }
  };
  document.addEventListener('visibilitychange', function () { if (!A.ctx) return; if (document.hidden) A.ctx.suspend(); else A.ctx.resume(); });
  return A;
})();
