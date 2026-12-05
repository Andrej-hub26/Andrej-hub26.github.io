'use strict';
/* ===== Rallye Tatry – spoločné nástroje: náhoda, šum, ukladanie, hlas, zvuk ===== */
var R = {}; // globálny priestor hry

R.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
R.lerp = function (a, b, t) { return a + (b - a) * t; };
R.smooth = function (a, b, x) { var t = R.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
R.wrapA = function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

R.rng = function (seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/* hodnotový šum 2D */
R.makeNoise = function (seed) {
  var rnd = R.rng(seed), P = new Float32Array(512 * 512);
  for (var i = 0; i < P.length; i++) P[i] = rnd() * 2 - 1;
  function v(ix, iz) { return P[((ix & 511) << 9) | (iz & 511)]; }
  function n(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    var ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    var a = v(ix, iz), b = v(ix + 1, iz), c = v(ix, iz + 1), d = v(ix + 1, iz + 1);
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
R.KEY = 'rallyeTatry.v1';
R.blankP = function () { return { unlocked: 1, best: {}, lap: {}, wins: 0, cups: {} }; };
R.load = function () {
  try { var s = JSON.parse(localStorage.getItem(R.KEY)); if (s && s.matko && s.adamko) { if (!s.set) s.set = { steer: 'btn', cam: 0 }; return s; } } catch (e) {}
  return { matko: R.blankP(), adamko: R.blankP(), set: { steer: 'btn', cam: 0 } };
};
R.SAVE = R.load();
R.store = function () { try { localStorage.setItem(R.KEY, JSON.stringify(R.SAVE)); } catch (e) {} };

/* ---------- hlas ---------- */
(function () {
  var skV = null;
  function pickV() { try { var vs = speechSynthesis.getVoices(); skV = vs.find(function (v) { return /^sk/i.test(v.lang); }) || vs.find(function (v) { return /^cs/i.test(v.lang); }) || null; } catch (e) {} }
  try { pickV(); speechSynthesis.onvoiceschanged = pickV; } catch (e) {}
  R.say = function (t, opt) {
    opt = opt || {};
    try {
      if (opt.cut !== false) speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(t); u.lang = 'sk-SK'; if (skV) u.voice = skV;
      u.rate = opt.rate || 1.05; u.pitch = opt.pitch || 1; u.volume = 1;
      speechSynthesis.speak(u);
    } catch (e) {}
  };
  R.hush = function () { try { speechSynthesis.cancel(); } catch (e) {} };
  var primed = false;
  R.primeVoice = function () { if (primed) return; primed = true; try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} };
})();

/* ---------- zvuk (Web Audio, všetko generované) ---------- */
R.A = (function () {
  var A = { ctx: null, on: false };
  var noiseBuf = null;
  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    var c = A.ctx = new AC();
    A.master = c.createGain(); A.master.gain.value = 0.8; A.master.connect(c.destination);
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    comp.connect(A.master); A.bus = comp;
    var len = c.sampleRate * 2; noiseBuf = c.createBuffer(1, len, c.sampleRate);
    var d = noiseBuf.getChannelData(0), b0 = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; b0 = 0.97 * b0 + 0.03 * w; d[i] = w * 0.6 + b0 * 3; }
    // silent unlock
    var o = c.createOscillator(), g = c.createGain(); g.gain.value = 0; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.05);
    A.on = true;
  };
  A.noise = function () { var s = A.ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; };

  /* motor: dva pílové oscilátory + skreslenie + filter */
  A.engine = function (vol) {
    if (!A.ctx) return null;
    var c = A.ctx, e = {};
    e.o1 = c.createOscillator(); e.o1.type = 'sawtooth';
    e.o2 = c.createOscillator(); e.o2.type = 'square';
    e.o3 = c.createOscillator(); e.o3.type = 'sawtooth';
    var ws = c.createWaveShaper(), curve = new Float32Array(256);
    for (var i = 0; i < 256; i++) { var x = i / 128 - 1; curve[i] = Math.tanh(x * 2.2); }
    ws.curve = curve;
    e.f = c.createBiquadFilter(); e.f.type = 'lowpass'; e.f.frequency.value = 900; e.f.Q.value = 2.5;
    e.g = c.createGain(); e.g.gain.value = 0;
    var g1 = c.createGain(); g1.gain.value = 0.35; var g2 = c.createGain(); g2.gain.value = 0.22; var g3 = c.createGain(); g3.gain.value = 0.18;
    e.o1.connect(g1); e.o2.connect(g2); e.o3.connect(g3); g1.connect(ws); g2.connect(ws); g3.connect(ws);
    ws.connect(e.f); e.f.connect(e.g); e.g.connect(A.bus);
    e.o1.start(); e.o2.start(); e.o3.start();
    e.vol = vol;
    e.set = function (rpm, load, gain) {
      var t = c.currentTime, f = rpm / 30;
      e.o1.frequency.setTargetAtTime(f, t, 0.03);
      e.o2.frequency.setTargetAtTime(f * 0.5, t, 0.03);
      e.o3.frequency.setTargetAtTime(f * 1.007 + 1.5, t, 0.03);
      e.f.frequency.setTargetAtTime(350 + rpm * 0.18 + load * 1400, t, 0.05);
      e.g.gain.setTargetAtTime(e.vol * gain * (0.45 + 0.55 * load), t, 0.05);
    };
    e.stop = function () { try { e.g.gain.setTargetAtTime(0, c.currentTime, 0.05); var t = c.currentTime + 0.4; e.o1.stop(t); e.o2.stop(t); e.o3.stop(t); } catch (er) {} };
    return e;
  };

  /* šum podvozku (štrk / šmyk) */
  A.surface = function () {
    if (!A.ctx) return null;
    var c = A.ctx, s = {};
    var n1 = A.noise(), f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1400; f1.Q.value = 0.6;
    s.gGravel = c.createGain(); s.gGravel.gain.value = 0;
    n1.connect(f1); f1.connect(s.gGravel); s.gGravel.connect(A.bus); n1.start();
    var n2 = A.noise(), f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 650; f2.Q.value = 1.2;
    s.gSkid = c.createGain(); s.gSkid.gain.value = 0;
    n2.connect(f2); f2.connect(s.gSkid); s.gSkid.connect(A.bus); n2.start(0, 0.7);
    var n3 = A.noise(), f3 = c.createBiquadFilter(); f3.type = 'lowpass'; f3.frequency.value = 500;
    s.gWind = c.createGain(); s.gWind.gain.value = 0;
    n3.connect(f3); f3.connect(s.gWind); s.gWind.connect(A.bus); n3.start(0, 1.3);
    s.f1 = f1;
    s.set = function (gravel, skid, wind, snow) {
      var t = c.currentTime;
      s.gGravel.gain.setTargetAtTime(gravel * 0.22, t, 0.06);
      s.f1.frequency.setTargetAtTime(snow ? 700 : 1500, t, 0.2);
      s.gSkid.gain.setTargetAtTime(skid * 0.25, t, 0.05);
      s.gWind.gain.setTargetAtTime(wind * 0.18, t, 0.1);
    };
    s.stop = function () { var t = c.currentTime; s.gGravel.gain.setTargetAtTime(0, t, 0.05); s.gSkid.gain.setTargetAtTime(0, t, 0.05); s.gWind.gain.setTargetAtTime(0, t, 0.05); };
    return s;
  };

  /* náraz: buchnutie + plech + sklo */
  A.crash = function (power, glass) {
    if (!A.ctx) return;
    var c = A.ctx, t = c.currentTime, p = R.clamp(power, 0.1, 1);
    var n = A.noise(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300 + 1500 * p;
    var g = c.createGain(); g.gain.setValueAtTime(0.9 * p, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25 + 0.5 * p);
    n.connect(f); f.connect(g); g.connect(A.bus); n.start(t, Math.random()); n.stop(t + 1);
    var thump = c.createOscillator(); thump.type = 'sine'; thump.frequency.setValueAtTime(110, t); thump.frequency.exponentialRampToValueAtTime(35, t + 0.25);
    var tg = c.createGain(); tg.gain.setValueAtTime(1.0 * p, t); tg.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    thump.connect(tg); tg.connect(A.bus); thump.start(t); thump.stop(t + 0.4);
    for (var i = 0; i < 4; i++) {
      var o = c.createOscillator(); o.type = 'square'; o.frequency.value = 180 + Math.random() * 700;
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900 + Math.random() * 2000; bp.Q.value = 6;
      var og = c.createGain(); og.gain.setValueAtTime(0.12 * p, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.15 + Math.random() * 0.5 * p);
      o.connect(bp); bp.connect(og); og.connect(A.bus); o.start(t); o.stop(t + 0.8);
    }
    if (glass) {
      var gn = A.noise(), hf = c.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 4000;
      var gg = c.createGain(); gg.gain.setValueAtTime(0.5, t + 0.02); gg.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      gn.connect(hf); hf.connect(gg); gg.connect(A.bus); gn.start(t + 0.02, Math.random()); gn.stop(t + 0.7);
      for (var k = 0; k < 6; k++) {
        var to = c.createOscillator(); to.type = 'sine'; to.frequency.value = 3000 + Math.random() * 4000;
        var tgg = c.createGain(); var st = t + 0.03 + Math.random() * 0.3;
        tgg.gain.setValueAtTime(0, t); tgg.gain.setValueAtTime(0.06, st); tgg.gain.exponentialRampToValueAtTime(0.001, st + 0.12);
        to.connect(tgg); tgg.connect(A.bus); to.start(t); to.stop(st + 0.15);
      }
    }
  };
  A.thud = function (p) { // dopad po skoku
    if (!A.ctx) return;
    var c = A.ctx, t = c.currentTime;
    var o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.2);
    var g = c.createGain(); g.gain.setValueAtTime(0.8 * p, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(A.bus); o.start(t); o.stop(t + 0.35);
  };
  A.pop = function () { // výfuk – prsknutie pri ubratí plynu
    if (!A.ctx) return;
    var c = A.ctx, t = c.currentTime;
    for (var i = 0; i < 2 + (Math.random() * 3 | 0); i++) {
      var st = t + i * (0.05 + Math.random() * 0.07);
      var n = A.noise(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      var g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0.5, st); g.gain.exponentialRampToValueAtTime(0.001, st + 0.06);
      n.connect(f); f.connect(g); g.connect(A.bus); n.start(t, Math.random()); n.stop(st + 0.1);
    }
  };
  A.whoosh = function () { // turbo – ššš
    if (!A.ctx) return;
    var c = A.ctx, t = c.currentTime;
    var n = A.noise(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(1200, t + 0.35); f.Q.value = 1.5;
    var g = c.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    n.connect(f); f.connect(g); g.connect(A.bus); n.start(t, Math.random()); n.stop(t + 0.45);
  };
  A.beep = function (hi) {
    if (!A.ctx) return;
    var c = A.ctx, t = c.currentTime, o = c.createOscillator(); o.type = 'square'; o.frequency.value = hi ? 1320 : 660;
    var g = c.createGain(); g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + (hi ? 0.7 : 0.3));
    o.connect(g); g.connect(A.bus); o.start(t); o.stop(t + 0.8);
  };
  A.cheer = function () { // diváci
    if (!A.ctx) return;
    var c = A.ctx, t = c.currentTime;
    var n = A.noise(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.8;
    var g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.3); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
    n.connect(f); f.connect(g); g.connect(A.bus); n.start(t, Math.random()); n.stop(t + 2.4);
  };
  A.fanfare = function () {
    if (!A.ctx) return;
    var c = A.ctx, t = c.currentTime, notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach(function (f, i) {
      var o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      var g = c.createGain(), st = t + i * 0.16; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0.22, st); g.gain.exponentialRampToValueAtTime(0.001, st + (i === 5 ? 0.9 : 0.3));
      o.connect(g); g.connect(A.bus); o.start(st); o.stop(st + 1);
    });
  };
  return A;
})();
