'use strict';
/* ===== Ochranár zvierat – spoločné nástroje: náhoda, šum, ukladanie, hlas, zvuk, vstup ===== */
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
P.KEY = 'ochranar.v1';
P.blankP = function () {
  return { xp: 0, coins: 60, n: 0, car: 0, own: [0], dog: 0, dogs: [0], up: { motor: 0, pes: 0, dron: 0, detektor: 0, baterka: 0 }, paint: 0, trees: 6, ps: [], pc: 0, alb: {}, cnt: {}, last: [], tr: 0 };
};
P.load = function () {
  var s = null;
  try { s = JSON.parse(localStorage.getItem(P.KEY)); } catch (e) {}
  if (!s || typeof s !== 'object') s = {};
  ['matko', 'adamko'].forEach(function (w) {
    var b = P.blankP(), o = s[w] || {}, k; for (k in b) if (o[k] === undefined) o[k] = b[k]; for (k in b.up) if (o.up[k] === undefined) o.up[k] = 0;
    s[w] = o;
  });
  if (!s.set) s.set = { tier: -1, music: true };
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
    L = { wind: loop('bandpass', 420, 0.6), rain: loop('highpass', 2200, 0.3), crowd: loop('bandpass', 640, 0.9), crowd2: loop('bandpass', 1250, 1.4), fire: loop('lowpass', 500, 0.5), roll: loop('bandpass', 170, 1.2) };
  }
  /* hladiny prostredia 0..1 */
  A.amb = function (wind, rain, crowd, fire, roll) {
    if (!L) return; var t = A.ctx.currentTime; function g(k, v) { L[k].g.gain.setTargetAtTime(v, t, 0.3); }
    g('wind', (wind || 0) * 0.22 + 0.012); g('rain', (rain || 0) * 0.07); g('crowd', (crowd || 0) * 0.13); g('crowd2', (crowd || 0) * 0.07); g('fire', (fire || 0) * 0.3); g('roll', (roll || 0) * 0.35);
  };
  A.quiet = function () { A.amb(0, 0, 0, 0, 0); };
  /* zvieracie hlasy: rezonančný „hrtan“ s klzavým tónom */
  function voice(f0, f1, f2, dur, form, vol, vib, at) {
    if (!A.ctx) return; var c = A.ctx, t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur * .35); o.frequency.linearRampToValueAtTime(f2, t + dur);
    l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .2); g.gain.setValueAtTime(vol, t + dur * .7); g.gain.linearRampToValueAtTime(.0001, t + dur);
    form.forEach(function (q) { var b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(q * .7, t); b.frequency.linearRampToValueAtTime(q, t + dur * .4); b.Q.value = 5; o.connect(b); b.connect(g); }); g.connect(A.bus); o.start(t); l.start(t); o.stop(t + dur + .05); l.stop(t + dur + .05);
  }
  /* hlasy: [f0,f1,f2,dĺžka,[formanty],hlasitosť,[vibrato Hz, hĺbka]] */
  var VO = {
    slon: function (v) { voice(330, 520, 300, 1.3, [700, 1500, 2600], .7 * v, [24, 60]); burst('bandpass', 1500, 900, 1, 1.1, .3 * v); }, lev: function (v) { voice(90, 150, 60, 1.7, [350, 800, 1500], 1.2 * v, [26, 30]); burst('bandpass', 420, 200, .7, 1.5, .7 * v); }, macka: function (v) { voice(150, 210, 90, .7, [500, 1200], .9 * v, [32, 36]); burst('bandpass', 700, 300, .8, .6, .5 * v); },
    zebra: function (v) { for (var i = 0; i < 4; i++) { voice(620, 900, 500, .16, [1200, 2200], .5 * v, [20, 60], i * .24); voice(320, 280, 240, .1, [800], .4 * v, [30, 30], i * .24 + .15); } }, byvol: function (v) { voice(95, 125, 80, 1.2, [300, 700], 1.1 * v, [6, 5]); }, nosorozec: function (v) { burst('bandpass', 380, 240, 3, .5, 1.1 * v); voice(140, 200, 110, .5, [500], .5 * v, [20, 20], .35); },
    hroch: function (v) { for (var i = 0; i < 4; i++) voice(78, 95, 62, .26, [260, 600], 1.2 * v, [18, 12], i * .32); }, opica: function (v) { for (var i = 0; i < 5; i++) voice(300 + i * 50, 480 + i * 60, 280, .15, [800, 1500], .55 * v, [8, 20], i * .2); }, gorila: function (v) { voice(110, 160, 90, .6, [400, 900], v, [22, 20]); for (var i = 0; i < 6; i++) burst('lowpass', 260, 90, 1, .1, .7 * v, .6 + i * .11); },
    srna: function (v) { voice(520, 620, 460, .35, [1200, 2200], .5 * v, [9, 20]); }, vlk: function (v) { voice(330, 560, 480, 1.5, [700, 1300], .6 * v, [4, 8]); }, liska: function (v) { voice(700, 1100, 600, .3, [1500, 2600], .5 * v, [30, 90]); voice(700, 1000, 600, .25, [1500, 2600], .4 * v, [30, 90], .4); }, medved: function (v) { voice(120, 165, 80, 1, [420, 900], v, [28, 26]); burst('bandpass', 500, 300, .8, .8, .4 * v); },
    vtak: function (v) { for (var i = 0; i < 3; i++) voice(420, 560, 380, .2, [1000, 2000], .5 * v, [30, 40], i * .28); }, sip: function (v) { burst('bandpass', 2600, 1800, .8, .7, .3 * v); }, zirafa: function (v) { voice(75, 90, 70, 1.2, [240, 500], .8 * v, [5, 3]); burst('bandpass', 700, 420, .8, .4, .4 * v); }, haf: function (v) { for (var i = 0; i < 2; i++) { voice(260, 420, 190, .13, [600, 1300, 2300], 1.1 * v, [30, 40], i * .24); burst('bandpass', 1100, 500, 1, .1, .5 * v, i * .24); } }, jelen: function (v) { voice(120, 210, 150, 1.6, [420, 950, 1700], .9 * v, [14, 14]); }, chro: function (v) { for (var i = 0; i < 3; i++) { burst('bandpass', 420, 260, 3, .18, 1 * v, i * .26); voice(95, 130, 80, .16, [350, 800], .7 * v, [28, 20], i * .26); } }, svist: function (v) { voice(1900, 2500, 2100, .5, [2200, 3400], .5 * v, [7, 40]); }, mlada: function (v) { for (var i = 0; i < 2; i++) voice(640, 860, 560, .3, [1300, 2400], .5 * v, [8, 24], i * .4); }
  };
  A.animal = function (k, v) { if (A.ctx && VO[k]) VO[k](v || .8); };
  A.engine = function (on, v, load) { if (!A.ctx) return; if (!E) { E = { a: osc('sawtooth', 48, 260), b: osc('square', 24, 180) }; } var t = A.ctx.currentTime, f = 34 + v * 5.2 - Math.floor(v / 6) * 15; E.a.o.frequency.setTargetAtTime(f * 1.5, t, .08); E.b.o.frequency.setTargetAtTime(f * .75, t, .08); E.a.l.frequency.setTargetAtTime(230 + load * 260 + v * 12, t, .1); E.a.g.gain.setTargetAtTime(on ? .06 + load * .05 : 0, t, .12); E.b.g.gain.setTargetAtTime(on ? .07 + load * .04 : 0, t, .12); }; var E = null;
  /* siréna, píšťalka, detektor, dron */
  A.siren = function (on) { if (!A.ctx) return; if (!SI) { SI = osc('triangle', 700, 2400); } var t = A.ctx.currentTime; SI.o.frequency.setTargetAtTime(760 + 330 * Math.sin(t * 5.2), t, .05); SI.g.gain.setTargetAtTime(on ? .055 : 0, t, .08); }; var SI = null;
  A.drone = function (on, v) { if (!A.ctx) return; if (!DR) DR = { a: osc('sawtooth', 190, 900), b: osc('sawtooth', 197, 900) }; var t = A.ctx.currentTime; DR.a.o.frequency.setTargetAtTime(185 + v * 9, t, .1); DR.b.o.frequency.setTargetAtTime(193 + v * 10, t, .1); DR.a.g.gain.setTargetAtTime(on ? .035 : 0, t, .15); DR.b.g.gain.setTargetAtTime(on ? .03 : 0, t, .15); }; var DR = null;
  A.whistle = function () { for (var i = 0; i < 2; i++) { voice(2300, 2650, 2500, .28, [2500, 3300], .9, [34, 160], i * .34); burst('bandpass', 2600, 2600, 6, .25, .25, i * .34); } };
  A.blip = function (f) { tone('square', f, f, .06, .05); };
  A.snap = function () { burst('highpass', 1800, 3800, .7, .09, 1); tone('triangle', 1400, 500, .12, .3); A.clang(.5); };
  A.lock = function () { tone('square', 900, 700, .05, .06); burst('bandpass', 2600, 1600, 4, .08, .8); };
  A.rustle = function (v) { burst('bandpass', 3000, 1600, .7, .22, .35 * (v || 1)); };
  A.honk = function () { tone('square', 370, 370, .3, .07); tone('square', 466, 466, .3, .07); };
  A.heart = function (v) { tone('sine', 62, 40, .14, .9 * v); tone('sine', 52, 34, .16, .7 * v, .19); };
  A.xray = function () { tone('sawtooth', 120, 124, .5, .03); tone('sine', 1800, 1500, .3, .04); };
  A.snip = function () { burst('highpass', 3500, 5500, 1, .05, .7); burst('highpass', 2500, 4500, 1, .05, .5, .09); };
  A.plop = function () { tone('sine', 300, 900, .12, .4); burst('lowpass', 900, 300, 1, .1, .5); };
  A.gulp = function () { tone('sine', 420, 180, .14, .3); };
  A.step = function (v) { burst('lowpass', 520, 180, .8, .09, v || .3); };
  A.winch = function () { tone('sawtooth', 210, 230, .12, .035); burst('bandpass', 1500, 1300, 6, .05, .16); };
  A.crick = function (n) { for (var i = 0; i < 3; i++) tone('sine', 4200, 4200, .03, .018 * n, i * .05); };
  A.birdy = function (v) { var f = 1800 + Math.random() * 1700; for (var i = 0; i < 3; i++) tone('sine', f, f * (1.1 + Math.random() * .3), .09, .03 * v, i * .13); };
  A.thud = function (v) { burst('lowpass', 420, 70, .7, .22, v || .7); };
  A.hoof = function (v, hard) { burst(hard ? 'bandpass' : 'lowpass', hard ? 1100 : 340 + Math.random() * 120, hard ? 700 : 90, hard ? 3 : .8, .07, v * (hard ? .5 : .9)); };
  A.clang = function (v) { v = v || .5; var f = 1500 + Math.random() * 900; tone('triangle', f, f * .99, .5, .11 * v); tone('sine', f * 2.76, f * 2.74, .35, .08 * v); tone('sine', f * 1.51, f * 1.5, .6, .06 * v); burst('highpass', 3000, 5000, .6, .07, .5 * v); };
  A.wood = function (v) { v = v || .7; burst('bandpass', 700, 240, 3, .14, v); tone('triangle', 190, 90, .12, .2 * v); };
  A.crack = function () { burst('bandpass', 2600, 500, 1.2, .22, 1); burst('lowpass', 900, 100, .6, .35, .9); for (var i = 0; i < 4; i++) burst('bandpass', 1600 + Math.random() * 1500, 700, 5, .05, .5, .06 + i * .05); };
  A.bow = function (v) { tone('triangle', 260, 120, .16, .22 * (v || 1)); burst('bandpass', 1500, 3200, 1.5, .22, .28 * (v || 1)); };
  A.creak = function () { voice(70, 95, 60, .4, [600, 1400], .16, [22, 14]); };
  A.fling = function () { burst('lowpass', 500, 90, .7, .3, 1); burst('bandpass', 420, 1300, 1.6, .5, .45, .05); A.wood(.8); };
  A.crumble = function (v) { v = v || 1; burst('lowpass', 700, 60, .5, 1, 1.1 * v); for (var i = 0; i < 6; i++) burst('lowpass', 500 + Math.random() * 500, 90, .9, .13, .55 * v, .08 + Math.random() * .6); };
  A.pop = function () { tone('sine', 500, 1100, .09, .3); };
  A.flame = function () { burst('lowpass', 900, 350, .5, 1.3, .9); };
  A.flap = function (v) { burst('lowpass', 260, 90, .6, .3, .5 * (v || 1)); };
  A.ooh = function () { voice(210, 260, 190, .9, [500, 900], .16, [4, 6]); voice(300, 350, 260, .9, [600, 1000], .12, [5, 8]); burst('bandpass', 700, 500, 1, .9, .25); };
  A.drum = function (v) { tone('sine', 110, 52, .22, .5 * (v || 1)); burst('lowpass', 300, 80, .7, .1, .4 * (v || 1)); };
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

  /* pokojná generovaná hudba: iný motív pre každú úlohu */
  var M = { on: false, next: 0, step: 0, seed: 1, fast: false };
  var CH = [[0, 7, 12, 15], [10, 14, 17, 22], [5, 9, 12, 17], [3, 7, 10, 15], [7, 10, 14, 19], [0, 3, 7, 12]];
  A.music = function (seed, fast) { M.seed = seed; M.fast = fast; M.on = true; M.step = 0; M.r = P.rng(seed + 5); M.root = 147 * Math.pow(2, (seed % 5) / 12); M.prog = [0, M.r.int(1, 3), M.r.int(2, 5), M.r.int(1, 4)]; M.pat = []; for (var i = 0; i < 16; i++) M.pat.push(M.r() < .62 ? M.r.int(0, 3) : -1); if (A.ctx) M.next = A.ctx.currentTime + 0.1; };
  A.musicOff = function () { M.on = false; };
  A.tick = function () {
    if (!M.on || !A.ctx || !P.SAVE.set.music || A.ctx.state !== 'running') return;
    var now = A.ctx.currentTime, st = M.fast ? 0.17 : 0.25;
    if (M.next < now - 0.3) M.next = now + 0.05; // nedobiehať zameškané tóny
    while (M.next < now + 0.15) {
      var ch = CH[M.prog[(M.step >> 4) & 3]], i = M.step & 15, at = M.next - now, f, q = M.pat[i];
      if (i % 8 === 0) { f = M.root / 2; tone('triangle', f, f, st * 8, 0.07, at, A.mus); f = M.root / 2 * Math.pow(2, ch[0] / 12); tone('triangle', f, f, st * 5, 0.13, at, A.mus); }
      if (q >= 0) { f = M.root * 2 * Math.pow(2, ch[q] / 12); tone('triangle', f, f, 0.5, 0.1, at, A.mus); tone('sawtooth', f, f, 0.12, 0.014, at, A.mus); }
      if ((M.step >> 5) % 2 && i % 4 === 0) { f = M.root * 4 * Math.pow(2, ch[(i / 4 + M.seed) % 4] / 12); tone('sine', f, f, st * 3.4, 0.05, at, A.mus); }
      if (M.fast && (i % 4 === 0 || i % 8 === 6)) tone('sine', 95, 50, 0.16, 0.24, at, A.mus);
      M.next += st; M.step++;
    }
  };
  document.addEventListener('visibilitychange', function () { if (!A.ctx) return; if (document.hidden) A.ctx.suspend(); else A.ctx.resume(); });
  return A;
})();
P.css = function (h) { return '#' + ('00000' + h.toString(16)).slice(-6); };
