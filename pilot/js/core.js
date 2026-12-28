'use strict';
/* ===== Pilot – spoločné nástroje: náhoda, šum, ukladanie, hlas, zvuk, vstup ===== */
var P = {};

P.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
P.lerp = function (a, b, t) { return a + (b - a) * t; };
P.damp = function (a, b, k, dt) { return b + (a - b) * Math.exp(-k * dt); };
P.smooth = function (a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
P.wrapA = function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
P.hash = function (a, b) { var h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x6D2B79F5, 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 13; return h >>> 0; };

P.rng = function (seed) {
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

P.makeNoise = function (seed) {
  var rnd = P.rng(seed), Q = new Float32Array(256 * 256);
  for (var i = 0; i < Q.length; i++) Q[i] = rnd() * 2 - 1;
  function n(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    var ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    var x0 = ix & 255, x1 = (ix + 1) & 255, z0 = (iz & 255) << 8, z1 = ((iz + 1) & 255) << 8;
    var a = Q[z0 | x0], b = Q[z0 | x1], c = Q[z1 | x0], d = Q[z1 | x1];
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
P.KEY = 'pilot.v1';
P.blankP = function () {
  return { xp: 0, coins: 0, n: 0, streak: 0, cur: '0,0', plane: 0, own: [0], up: { speed: 0, turn: 0, tank: 0, comfort: 0 }, paint: {}, seen: { '0,0': 1 }, photos: [], cnt: {}, off: 0, seed: 0 };
};
P.load = function () {
  var s = null;
  try { s = JSON.parse(localStorage.getItem(P.KEY)); } catch (e) {}
  if (!s || typeof s !== 'object') s = {};
  ['matko', 'adamko'].forEach(function (w) {
    var b = P.blankP(), o = s[w] || {};
    for (var k in b) if (o[k] === undefined) o[k] = b[k];
    for (k in b.up) if (o.up[k] === undefined) o.up[k] = 0;
    s[w] = o;
  });
  if (!s.set) s.set = { tilt: false, tier: -1, music: true, inv: false };
  return s;
};
P.SAVE = P.load();
P.store = function () { try { localStorage.setItem(P.KEY, JSON.stringify(P.SAVE)); } catch (e) {} };
P.who = 'matko';
P.easy = function () { return P.who === 'adamko'; };
P.me = function () { return P.SAVE[P.who]; };

/* ---------- hlas ---------- */
(function () {
  var skV = null, primed = false;
  function pickV() { try { var vs = speechSynthesis.getVoices(); skV = vs.find(function (v) { return /^sk/i.test(v.lang); }) || vs.find(function (v) { return /^cs/i.test(v.lang); }) || null; } catch (e) {} }
  try { pickV(); speechSynthesis.onvoiceschanged = pickV; } catch (e) {}
  P.lastSay = '';
  P.say = function (t, soft) {
    P.lastSay = t;
    try {
      if (soft && speechSynthesis.speaking) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(t); u.lang = 'sk-SK'; if (skV) u.voice = skV;
      u.rate = 1.05; u.pitch = 1.0; speechSynthesis.speak(u);
    } catch (e) {}
  };
  P.hush = function () { try { speechSynthesis.cancel(); } catch (e) {} };
  P.primeVoice = function () { if (primed) return; primed = true; try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} };
})();
/* slovenské skloňovanie počtov: P.num(3,'bránka','bránky','bránok') */
P.num = function (n, one, few, many) { return n + ' ' + (n === 1 ? one : n >= 2 && n <= 4 ? few : many); };

/* ---------- zvuk (všetko generované) ---------- */
P.A = (function () {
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
  function osc(type, f, lp) {
    var c = A.ctx, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = lp; g.gain.value = 0;
    o.connect(l); l.connect(g); g.connect(A.bus); o.start(); return { o: o, g: g, l: l };
  }
  function loops() {
    L = { wind: loop('bandpass', 420, 0.6), jet: loop('bandpass', 900, 0.5), rain: loop('highpass', 2200, 0.3), rum: loop('lowpass', 110, 0.8), rot: loop('lowpass', 260, 0.9), e1: osc('sawtooth', 60, 420), e2: osc('square', 61, 300), wh: osc('sine', 1800, 6000) };
    var c = A.ctx, lfo = c.createOscillator(), lg = c.createGain(); L.am = c.createGain(); L.am.gain.value = 0.5; lfo.type = 'sawtooth'; lfo.frequency.value = 11; lg.gain.value = 0.5; lfo.connect(lg); lg.connect(L.am.gain); lfo.start(); L.lfo = lfo;
    L.rot.g.disconnect(); L.rot.g.connect(L.am); L.am.connect(A.bus);
  }
  /* kind: 0 vrtuľa, 1 prúdové, 2 vrtuľník; pw výkon 0..1; w vietor 0..1 */
  A.engine = function (kind, pw, w, rain, rum) {
    if (!L) return; var t = A.ctx.currentTime, on = pw > 0 ? 1 : 0, f = 48 + pw * 58;
    L.e1.o.frequency.setTargetAtTime(f, t, 0.15); L.e2.o.frequency.setTargetAtTime(f * 1.507, t, 0.15); L.e1.l.frequency.setTargetAtTime(240 + pw * 620, t, 0.15);
    L.e1.g.gain.setTargetAtTime(on * (kind === 0 ? 0.1 + pw * 0.09 : 0), t, 0.15); L.e2.g.gain.setTargetAtTime(on * (kind === 0 ? 0.05 : kind === 2 ? 0.03 : 0), t, 0.15);
    L.jet.g.gain.setTargetAtTime(on * (kind === 1 ? 0.1 + pw * 0.24 : 0), t, 0.2); L.jet.f.frequency.setTargetAtTime(500 + pw * 900, t, 0.2);
    L.wh.g.gain.setTargetAtTime(on * (kind === 1 ? 0.012 : 0), t, 0.2); L.wh.o.frequency.setTargetAtTime(1300 + pw * 1500, t, 0.3);
    L.rot.g.gain.setTargetAtTime(on * (kind === 2 ? 0.75 : 0), t, 0.2);
    L.wind.g.gain.setTargetAtTime(w * 0.3, t, 0.15); L.wind.f.frequency.setTargetAtTime(300 + w * 700, t, 0.2);
    L.rain.g.gain.setTargetAtTime((rain || 0) * 0.07, t, 0.4); L.rum.g.gain.setTargetAtTime((rum || 0) * 1.1, t, 0.08);
  };
  A.quiet = function () { A.engine(0, 0, 0, 0, 0); };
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
  A.star = function (k) { var f = 1050 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12, 14, 16][k % 8]); tone('sine', f, f, 0.35, 0.18); tone('sine', f * 2.01, f * 2.01, 0.2, 0.05); };
  A.ring = function () { tone('triangle', 784, 784, 0.16, 0.2); tone('triangle', 1175, 1175, 0.4, 0.2, 0.08); tone('sine', 2350, 2350, 0.4, 0.05, 0.08); };
  A.tyre = function (p) { burst('bandpass', 2400, 1300, 6, 0.28, 0.5 * p); burst('lowpass', 300, 90, 0.7, 0.3, 0.9 * p); };
  A.splash = function () { burst('lowpass', 2600, 500, 0.4, 0.9, 0.8); burst('highpass', 2000, 4000, 0.3, 0.7, 0.2, 0.05); };
  A.drop = function () { burst('bandpass', 1400, 400, 0.8, 1.3, 0.7); };
  A.hiss = function () { burst('highpass', 2500, 5000, 0.4, 1.1, 0.35); };
  A.shut = function () { burst('highpass', 3000, 5000, 0.8, 0.05, 0.7); burst('highpass', 2000, 3000, 0.8, 0.07, 0.6, 0.09); };
  A.click = function () { burst('bandpass', 1700, 1200, 3, 0.06, 0.5); };
  A.whoosh = function () { burst('bandpass', 500, 1900, 2, 0.3, 0.45); };
  A.thunder = function (v) { burst('lowpass', 900, 60, 0.4, 2.6, 1.5 * v); burst('lowpass', 2600, 200, 0.4, 0.5, 0.7 * v); };
  A.crash = function () { burst('lowpass', 1400, 160, 0.5, 0.7, 1); tone('sine', 95, 32, 0.35, 0.8); tone('square', 700, 180, 0.5, 0.06, 0.1); };
  A.alarm = function () { tone('square', 880, 880, 0.12, 0.06); tone('square', 660, 660, 0.12, 0.06, 0.16); };
  A.radio = function () { burst('bandpass', 1900, 1700, 2, 0.12, 0.3); tone('sine', 1250, 1250, 0.07, 0.07); };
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

  /* pokojná generovaná hudba: iný motív pre každý vrch */
  var M = { on: false, next: 0, step: 0, seed: 1, fast: false };
  var CH = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17], [2, 5, 9, 12], [4, 7, 11, 14]];
  A.music = function (seed, fast) { M.seed = seed; M.fast = fast; M.on = true; M.step = 0; M.r = P.rng(seed + 5); M.root = 196 * Math.pow(2, (seed % 6) / 12); M.prog = [0, M.r.int(1, 3), M.r.int(2, 5), 3]; if (A.ctx) M.next = A.ctx.currentTime + 0.1; };
  A.musicOff = function () { M.on = false; };
  A.tick = function () {
    if (!M.on || !A.ctx || !P.SAVE.set.music || A.ctx.state !== 'running') return;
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
