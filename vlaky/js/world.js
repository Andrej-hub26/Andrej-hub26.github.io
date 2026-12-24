'use strict';
/* ===== Veľká železnica – nekonečný svet: miesta, trasy, terén, obloha ===== */
V.CS = 800; V.HALF = 120; V.CH = 320; V.TR = 8;

V.CARGO = {
  uhlie: { n: 'uhlie', e: '⚫', w: 'hopper', bulk: 1, col: 0x1b1b1f },
  ruda: { n: 'rudu', e: '🟤', w: 'hopper', bulk: 1, col: 0x7a3a22 },
  kamen: { n: 'kameň', e: '🪨', w: 'hopper', bulk: 1, col: 0x8b8a86 },
  obilie: { n: 'obilie', e: '🌾', w: 'hopper', bulk: 1, col: 0xd8ae45 },
  drevo: { n: 'kmene stromov', e: '🪵', w: 'flat', col: 0x7d5a38 },
  dosky: { n: 'dosky', e: '📏', w: 'flat', col: 0xd2a566 },
  ropa: { n: 'ropu', e: '🛢️', w: 'tank', bulk: 1, col: 0x2a2a2e },
  mlieko: { n: 'mlieko', e: '🥛', w: 'milk', bulk: 1, col: 0xf4f4f0 },
  zvierata: { n: 'kravičky', e: '🐄', w: 'cattle', col: 0xf2efe8 },
  auta: { n: 'autá', e: '🚗', w: 'flat', col: 0xc8261e },
  tovar: { n: 'kontajnery', e: '📦', w: 'flat', col: 0x1f66a8 },
  ludia: { n: 'cestujúcich', e: '🧍', w: 'coach', bulk: 1, col: 0x3a6ea8 },
  lod: { n: 'loď', e: '⛵', w: 'flat', sp: 1, col: 0xffffff },
  raketa: { n: 'raketu', e: '🚀', w: 'flat', sp: 1, col: 0xffffff },
  traktor: { n: 'traktory', e: '🚜', w: 'flat', sp: 1, col: 0x2f8a3a },
  darcek: { n: 'obrovské darčeky', e: '🎁', w: 'flat', sp: 1, col: 0xd02a3a }
};
V.SITE = {
  mesto: { n: 'mesto', e: '🏘️', makes: ['ludia', 'tovar', 'ludia'], needs: ['ludia', 'mlieko', 'auta', 'dosky', 'tovar', 'darcek', 'lod', 'traktor', 'raketa'], c: '#e8584a' },
  bana: { n: 'baňa', e: '⛏️', makes: ['uhlie'], needs: ['dosky', 'ludia'], c: '#5a5f6b' },
  lom: { n: 'kameňolom', e: '🪨', makes: ['kamen', 'ruda'], needs: ['ropa', 'traktor'], c: '#a08a70' },
  les: { n: 'lesná stanica', e: '🌲', makes: ['drevo'], needs: ['ludia', 'traktor'], c: '#2f8a3a' },
  pila: { n: 'píla', e: '🪚', makes: ['dosky'], needs: ['drevo'], c: '#c98a3a' },
  farma: { n: 'farma', e: '🐄', makes: ['obilie', 'mlieko', 'zvierata'], needs: ['tovar', 'traktor', 'zvierata'], c: '#d8b23a' },
  ropa: { n: 'ropné pole', e: '🛢️', makes: ['ropa'], needs: ['dosky', 'kamen', 'ludia'], c: '#333a48' },
  elektraren: { n: 'elektráreň', e: '⚡', makes: ['tovar'], needs: ['uhlie', 'ropa'], c: '#f0c020' },
  tovaren: { n: 'továreň', e: '🏭', makes: ['auta', 'tovar', 'lod', 'raketa', 'traktor', 'darcek'], needs: ['ruda', 'uhlie', 'dosky', 'kamen'], c: '#7a5ab0' }
};
V.BIO = [ // zima, jeseň, leto, savana
  { g1: 0xe9eef5, g2: 0xd3dce8, f: 0xbfcad8, rock: 0x8a919c, sky: 0x86a2c2, hor: 0xdfe8f1, sun: 0xf6f3ff, wat: 0x5d8296 },
  { g1: 0x8f8a3e, g2: 0xa87a34, f: 0x6b5128, rock: 0x837a6c, sky: 0x5f8fc4, hor: 0xf0dcc0, sun: 0xffdfae, wat: 0x3f6b70 },
  { g1: 0x64893f, g2: 0x8ea04a, f: 0x466630, rock: 0x87847c, sky: 0x4a8bd4, hor: 0xcfe2ee, sun: 0xfff3dc, wat: 0x2f7690 },
  { g1: 0xc9a75c, g2: 0xb9903f, f: 0x9a7a3c, rock: 0xb0764a, sky: 0x4f98d8, hor: 0xf5e6c8, sun: 0xffe9b8, wat: 0x2f8a8c }
];
V.BIO.forEach(function (b) { for (var k in b) b[k] = V.C(b[k]); });

V.initWorld = function (scene, renderer, seed, allBuilt) {
  var W = V.W = { seed: seed, scene: scene, sw: {}, allBuilt: allBuilt };
  var CS = V.CS, HALF = V.HALF, CH = V.CH, TR = V.TR;
  var n1 = V.makeNoise(seed * 31 + 7), n2 = V.makeNoise(seed * 17 + 3), n3 = V.makeNoise(seed * 53 + 11);
  var root = W.root = new THREE.Group(); scene.add(root); var chG = W.chunkG = new THREE.Group(); root.add(chG); W.siteG = new THREE.Group(); root.add(W.siteG);
  var t00 = n3(0.37, 0.81), r00 = 0;

  /* --- podnebie: -1 zima .. 1 savana; domov je vždy leto --- */
  W.temp = function (x, z) { return V.clamp((n3(x / 4200 + 0.37, z / 4200 + 0.81) - t00) * 1.25 + 0.12, -1, 1); };
  W.bioMix = function (t, out) { // plynulé prelínanie dvoch susedných
    var a, b, k;
    if (t < -0.14) { a = 0; b = 1; k = V.smooth(-0.36, -0.28, t); } else if (t < 0.32) { a = 1; b = 2; k = V.smooth(-0.08, 0.0, t); } else { a = 2; b = 3; k = V.smooth(0.36, 0.46, t); }
    out.a = a; out.b = b; out.k = k; return out;
  };

  /* --- miesta --- */
  var sites = {};
  var N1 = ['Nová', 'Stará', 'Veľká', 'Malá', 'Horná', 'Dolná', 'Biela', 'Zelená', 'Krásna', 'Tichá'], N2 = ['Lúčka', 'Breznica', 'Dubnica', 'Javorina', 'Lipnica', 'Kamenica', 'Bystrica', 'Smrečina', 'Olšava', 'Rovina', 'Skalka', 'Polianka', 'Jasenka', 'Medvedia', 'Orlica', 'Vlčia', 'Studnička', 'Rybnica'];
  W.site = function (i, j) {
    var k = i + ',' + j; if (sites[k]) return sites[k];
    var r = V.rng(V.hash(i, j, seed)), s = { i: i, j: j, key: k };
    s.x = i * CS + (r() - 0.5) * 220; s.z = j * CS + (r() - 0.5) * 220;
    s.ang = (r() < 0.5 ? 1 : -1) * Math.PI / 4 + (r() - 0.5) * 0.4; s.dx = Math.cos(s.ang); s.dz = Math.sin(s.ang);
    var ty = r(), l = ['bana', 'lom', 'les', 'pila', 'farma', 'ropa', 'elektraren', 'tovaren'];
    // pravidelné striedanie, aby susedia neboli rovnakí
    s.type = i === 0 && j === 0 ? 'mesto' : (i + j) % 2 === 0 && ty < 0.72 ? 'mesto' : l[(V.hash(0, 0, seed) % 8 + i * 3 + j * 2 + 80000) % 8];
    s.name = N1[(r() * N1.length) | 0] + ' ' + N2[(r() * N2.length) | 0]; s.h = 0; s.h = rawB(s.x, s.z); s.r = V.hash(i, j, seed + 5);
    return (sites[k] = s);
  };
  W.byKey = function (k) { var a = k.split(','); return W.site(+a[0], +a[1]); };
  function rawB(x, z) { return 11 * n1(x / 900, z / 900) + 4 * n2(x / 380, z / 380); }
  function nearSites(x, z, R) { var o = [], i0 = Math.round(x / CS), j0 = Math.round(z / CS); for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var s = W.site(i0 + i, j0 + j); if (Math.abs(s.x - x) < R && Math.abs(s.z - z) < R) o.push(s); } return o; }
  W.nearSites = nearSites;

  /* základná (koľajová) výška + surový terén */
  var hb = { B: 0, T: 0, sd: 0 };
  function heights(x, z, ns, wantT) {
    var B = rawB(x, z), best = 1e9;
    for (var q = 0; q < ns.length; q++) { var s = ns[q], d = Math.sqrt((x - s.x) * (x - s.x) + (z - s.z) * (z - s.z)); if (d < best) best = d; if (d < 330) B = s.h + (B - s.h) * V.smooth(140, 330, d); }
    hb.B = B; hb.sd = best; if (!wantT) return hb;
    var rv = Math.abs(n1(x / 760 + 51.3, z / 760 - 17.7)), m = V.smooth(0.06, 0.5, n2(x / 640 - 31, z / 640 + 12)) * V.smooth(0.07, 0.24, rv), T = 0;
    if (m > 0.001) { var rg = 1 - Math.abs(n3(x / 210, z / 210)) * 1.1, dt = n1(x / 90, z / 90); T = m * (26 + 62 * rg * rg + 16 * dt); }
    T += 1.8 * n2(x / 70, z / 70) - 9.5 * (1 - V.smooth(0.03, 0.075, rv));
    hb.T = B + T * V.smooth(150, 290, best); return hb;
  }
  W.heights = heights;

  /* --- trasy medzi susednými miestami; pevne dané, len sa stavajú --- */
  var links = {};
  function mkSeg(pts, id) { // rovnomerné prevzorkovanie na ~4 m
    var n = pts.length / 3, cum = [0], i; for (i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i * 3] - pts[i * 3 - 3], pts[i * 3 + 2] - pts[i * 3 - 1]));
    var L = cum[n - 1], N = Math.max(2, Math.round(L / 4)), P = new Float64Array((N + 1) * 3), j = 0;
    for (i = 0; i <= N; i++) { var s = i / N * L; while (j < n - 2 && cum[j + 1] < s) j++; var t = (s - cum[j]) / (cum[j + 1] - cum[j]); for (var k = 0; k < 3; k++) P[i * 3 + k] = pts[j * 3 + k] + (pts[j * 3 + 3 + k] - pts[j * 3 + k]) * t; }
    return { id: id, P: P, N: N, L: L, ds: L / N };
  }
  W.segPos = function (sg, s, o) { var f = V.clamp(s / sg.ds, 0, sg.N), i = Math.min(sg.N - 1, f | 0), t = f - i, P = sg.P, a = i * 3; o.x = P[a] + (P[a + 3] - P[a]) * t; o.y = P[a + 1] + (P[a + 4] - P[a + 1]) * t; o.z = P[a + 2] + (P[a + 5] - P[a + 2]) * t; return o; };
  W.link = function (i, j, d) {
    var k = i + ',' + j + ',' + d; if (links[k]) return links[k];
    var a = W.site(i, j), b = d ? W.site(i, j + 1) : W.site(i + 1, j), r = V.rng(V.hash(i * 2 + d, j, seed + 77));
    var L = { key: k, a: a, b: b, d: d }, ux = b.x - a.x, uz = b.z - a.z;
    L.ea = ux * a.dx + uz * a.dz > 0 ? 1 : 0; L.eb = ux * b.dx + uz * b.dz < 0 ? 1 : 0;
    var sa = L.ea ? 1 : -1, sb = L.eb ? 1 : -1, x0 = a.x + a.dx * sa * HALF, z0 = a.z + a.dz * sa * HALF, x3 = b.x + b.dx * sb * HALF, z3 = b.z + b.dz * sb * HALF;
    var D = Math.hypot(x3 - x0, z3 - z0), h0 = D * (0.36 + r() * 0.16), h1 = D * (0.36 + r() * 0.16), x1 = x0 + a.dx * sa * h0, z1 = z0 + a.dz * sa * h0, x2 = x3 + b.dx * sb * h1, z2 = z3 + b.dz * sb * h1;
    var raw = [], q, NQ = 200; for (q = 0; q <= NQ; q++) { var t = q / NQ, u = 1 - t, c0 = u * u * u, c1 = 3 * u * u * t, c2 = 3 * u * t * t, c3 = t * t * t; raw.push(c0 * x0 + c1 * x1 + c2 * x2 + c3 * x3, 0, c0 * z0 + c1 * z1 + c2 * z2 + c3 * z3); }
    var S = mkSeg(raw, k), P = S.P, n = S.N, T0 = new Float32Array(n + 1), fl = new Uint8Array(n + 1), i1;
    for (i1 = 0; i1 <= n; i1++) { var x = P[i1 * 3], z = P[i1 * 3 + 2], H = heights(x, z, nearSites(x, z, 340), true); P[i1 * 3 + 1] = H.B; T0[i1] = H.T; fl[i1] = H.T - H.B > 14 ? 2 : H.B - H.T > 2.6 ? 1 : 0; }
    // vyhladenie značiek mostov a tunelov
    function runs(v) { var o = [], s = -1; for (var i = 0; i <= n + 1; i++) { var on = i <= n && fl[i] === v; if (on && s < 0) s = i; if (!on && s >= 0) { o.push([s, i - 1]); s = -1; } } return o; }
    var tun = [], brg = [], ru = runs(2), rb = runs(1);
    ru.forEach(function (R) { var l = tun[tun.length - 1]; if (l && R[0] - l[1] < 14) l[1] = R[1]; else tun.push(R.slice()); });
    tun = tun.filter(function (R) { return R[1] - R[0] > 16 && R[0] > 8 && R[1] < n - 8; });
    rb.forEach(function (R) { var l = brg[brg.length - 1]; if (l && R[0] - l[1] < 10) l[1] = R[1]; else brg.push(R.slice()); });
    brg = brg.filter(function (R) { return !tun.some(function (T) { return R[0] - 4 < T[1] && R[1] + 4 > T[0]; }); });
    fl.fill(0); brg.forEach(function (R) { for (var i = R[0]; i <= R[1]; i++) fl[i] = 1; }); tun.forEach(function (R) { for (var i = R[0]; i <= R[1]; i++) fl[i] = 2; });
    S.fl = fl; S.T0 = T0; L.S = S; L.tun = tun; L.brg = brg; L.L = S.L;
    // krivosť → rýchlostný limit
    S.lim = new Float32Array(n + 1);
    for (i1 = 0; i1 <= n; i1++) { var p = Math.max(0, i1 - 5), e = Math.min(n, i1 + 5), a0 = Math.atan2(P[p * 3 + 5] - P[p * 3 + 2], P[p * 3 + 3] - P[p * 3]), a1 = Math.atan2(P[e * 3 + 2] - P[e * 3 - 1], P[e * 3] - P[e * 3 - 3]), kk = Math.abs(V.wrapA(a1 - a0)) / ((e - p - 1) * S.ds); S.lim[i1] = V.clamp(Math.sqrt(2.9 / Math.max(kk, 1e-4)), 14, 70); }
    // výhybňa (dve koľaje vedľa seba)
    function free(a, b) { for (var i = a; i <= b; i++) if (fl[i]) return false; return true; }
    var NL = Math.round(220 / S.ds), best = -1, bd = 1e9; for (i1 = Math.round(n * 0.22); i1 + NL < n * 0.8; i1 += 2) if (free(i1 - 5, i1 + NL + 5)) { var dd = Math.abs(i1 + NL / 2 - n / 2); if (dd < bd) { bd = dd; best = i1; } }
    function sub(a, b, id, off) {
      var Q = new Float64Array((b - a + 1) * 3), lm = new Float32Array(b - a + 1), f2 = new Uint8Array(b - a + 1), M = b - a, ln = 0;
      for (var i = a; i <= b; i++) { var o = (i - a) * 3, ox = 0, oz = 0; if (off) { var w = Math.min(V.smooth(0, 48, (i - a) * S.ds), V.smooth(0, 48, (b - i) * S.ds)) * off, i2 = Math.min(n - 1, i), tx = P[i2 * 3 + 3] - P[i2 * 3], tz = P[i2 * 3 + 5] - P[i2 * 3 + 2], tl = Math.hypot(tx, tz); ox = tz / tl * w; oz = -tx / tl * w; } Q[o] = P[i * 3] + ox; Q[o + 1] = P[i * 3 + 1]; Q[o + 2] = P[i * 3 + 2] + oz; lm[i - a] = off ? Math.min(20, S.lim[i]) : S.lim[i]; f2[i - a] = fl[i]; }
      return { id: id, P: Q, N: M, L: M * S.ds, ds: S.ds, lim: lm, fl: f2, link: L, i0: a };
    }
    if (best > 0 && r() < 0.7) { L.loop = [best, best + NL]; L.side = r() < 0.5 ? 6.4 : -6.4; L.parts = [sub(0, best, k + 'a', 0), sub(best, best + NL, k + 'm', 0), sub(best + NL, n, k + 'b', 0)]; L.q = sub(best, best + NL, k + 'q', L.side); }
    else L.parts = [sub(0, n, k + 'a', 0)];
    // priecestie
    var ok = []; for (i1 = Math.round(n * 0.15); i1 < n * 0.88; i1++) if (free(i1 - 6, i1 + 6) && Math.abs(T0[i1] - P[i1 * 3 + 1]) < 3 && (!L.loop || i1 < L.loop[0] - 10 || i1 > L.loop[1] + 10)) ok.push(i1);
    if (ok.length && r() < 0.6) L.cross = ok[(r() * ok.length) | 0];
    L.cost = Math.round((60 + S.L * 0.12 + brg.reduce(function (s, R) { return s + (R[1] - R[0]) * 1.2; }, 0) + tun.reduce(function (s, R) { return s + (R[1] - R[0]) * 1.5; }, 0)) / 10) * 10;
    return (links[k] = L);
  };
  W.linkByKey = function (k) { var a = k.split(',').map(Number); return W.link(a[0], a[1], a[2]); };
  W.linksOf = function (s) { return [W.link(s.i, s.j, 0), W.link(s.i, s.j, 1), W.link(s.i - 1, s.j, 0), W.link(s.i, s.j - 1, 1)]; };
  W.built = function (L) { return allBuilt || !!V.P.links[L.key]; };
  W.other = function (L, s) { return L.a === s ? L.b : L.a; };
  /* postavené trasy na danom konci stanice, zoradené zľava doprava */
  W.exits = function (s, e) {
    var sg = e ? 1 : -1, hx = s.dx * sg, hz = s.dz * sg;
    return W.linksOf(s).filter(function (L) { return W.built(L) && (L.a === s ? L.ea : L.eb) === e; }).map(function (L) { var P = L.S.P, n = L.S.N, i = L.a === s ? 20 : n - 20, x = P[i * 3] - s.x, z = P[i * 3 + 2] - s.z; return { L: L, c: hx * z - hz * x }; }).sort(function (a, b) { return a.c - b.c; }).map(function (o) { return o.L; });
  };
  W.endOf = function (L, s) { return L.a === s ? L.ea : L.eb; };
  W.stSeg = function (s) {
    if (s.seg) return s.seg; var P = [], Q = [], n = 60;
    for (var i = 0; i <= n; i++) { var t = (i / n * 2 - 1) * HALF, w = V.smooth(HALF, HALF - 46, Math.abs(t)) * 6.4; P.push(s.x + s.dx * t, s.h, s.z + s.dz * t); Q.push(s.x + s.dx * t - s.dz * w, s.h, s.z + s.dz * t + s.dx * w); }
    s.seg = { id: 'S' + s.key, P: new Float64Array(P), N: n, L: HALF * 2, ds: HALF * 2 / n, site: s }; s.seg2 = { id: 'Q' + s.key, P: new Float64Array(Q), N: n, L: HALF * 2, ds: HALF * 2 / n, site: s, side: 1 }; return s.seg;
  };

  /* --- výška terénu vrátane zárezov a násypov pri tratiach --- */
  var ctxs = {}, ctxN = 0, HC = 40;
  function ctxFor(cx, cz) {
    var k = cx + '_' + cz, c = ctxs[k]; if (c) return c;
    if (ctxN++ > 260) { ctxs = {}; ctxN = 1; }
    var x0 = cx * CH - 56, z0 = cz * CH - 56, x1 = x0 + CH + 112, z1 = z0 + CH + 112, g = {}, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    c = { g: g, ns: nearSites(mx, mz, 340 + CH), any: false };
    function add(S, st, fl) { var P = S.P; for (var i = 0; i <= S.N; i += st) { var x = P[i * 3], z = P[i * 3 + 2]; if (x < x0 || x > x1 || z < z0 || z > z1) continue; var f = 0; if (fl) { if (S.fl[i] === 1) f = 1; else if (S.fl[i] === 2 && S.fl[Math.max(0, i - 4)] === 2 && S.fl[Math.min(S.N, i + 4)] === 2) f = 2; } if (f) continue; var q = Math.floor(x / HC) + '_' + Math.floor(z / HC); (g[q] || (g[q] = [])).push(x, P[i * 3 + 1], z); c.any = true; } }
    var i0 = Math.round(mx / CS), j0 = Math.round(mz / CS);
    for (var i = -2; i <= 1; i++) for (var j = -2; j <= 1; j++) for (var d = 0; d < 2; d++) { var L = W.link(i0 + i, j0 + j, d); add(L.S, 1, true); if (L.q) add(L.q, 1, false); }
    c.ns.forEach(function (s) { W.stSeg(s); add(s.seg, 2); add(s.seg2, 2); });
    return (ctxs[k] = c);
  }
  var tr = { h: 0, d: 0, B: 0 };
  function terr(x, z, c) {
    var H = heights(x, z, c.ns, true), T = H.T, best = 1e9, by = 0; tr.B = H.B; tr.sd = H.sd;
    if (c.any) {
      var qx = Math.floor(x / HC), qz = Math.floor(z / HC);
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var l = c.g[(qx + i) + '_' + (qz + j)]; if (l) for (var q = 0; q < l.length; q += 3) { var dx = l[q] - x, dz = l[q + 2] - z, d = dx * dx + dz * dz; if (d < best) { best = d; by = l[q + 1]; } } }
      best = Math.sqrt(best);
      if (best < 40) { var bed = by - 0.95, w = V.smooth(13, 13 + V.clamp(Math.abs(T - bed) * 1.15, 8, 26), best); T = bed + (T - bed) * w; }
    }
    tr.h = T; tr.d = best; return tr;
  }
  W.terrain = function (x, z) { return terr(x, z, ctxFor(Math.floor(x / CH), Math.floor(z / CH))); };
  /* výška presne podľa trojuholníkov siete */
  W.gridY = function (x, z) { var gx = Math.floor(x / TR), gz = Math.floor(z / TR), u = x / TR - gx, v = z / TR - gz, h = function (a, b) { return W.terrain((gx + a) * TR, (gz + b) * TR).h; }; var A = h(0, 0), B = h(1, 0), C = h(0, 1), D = h(1, 1); return u + v < 1 ? A + (B - A) * u + (C - A) * v : D + (C - D) * (1 - u) + (B - D) * (1 - v); };

  /* --- materiály --- */
  var det = V.canvasTex(256, 256, function (g, w, h) {
    var r = V.rng(5), i; g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, h);
    for (i = 0; i < 7000; i++) { var q = 150 + r() * 105 | 0; g.fillStyle = 'rgba(' + q + ',' + q + ',' + q + ',.5)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
    for (i = 0; i < 700; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(80,80,80,.3)'; var x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 3 - r() * 7); g.stroke(); }
  }, true);
  W.mGround = new THREE.MeshLambertMaterial({ vertexColors: true, map: det });
  W.mVC = new THREE.MeshLambertMaterial({ vertexColors: true });
  W.mTree = new THREE.MeshLambertMaterial({ vertexColors: true });
  W.mWater = new THREE.MeshPhongMaterial({ color: V.C(0x2f7690), transparent: true, opacity: 0.86, shininess: 90, specular: 0x99aabb });
  var wtex = V.canvasTex(128, 128, function (g, w, h) { g.fillStyle = '#c8d8e0'; g.fillRect(0, 0, w, h); var r = V.rng(3); for (var i = 0; i < 90; i++) { g.strokeStyle = 'rgba(255,255,255,' + (0.1 + r() * 0.4) + ')'; g.lineWidth = 1 + r() * 2; var x = r() * w, y = r() * h, l = 8 + r() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke(); } }, true); W.mWater.map = wtex; W.wtex = wtex;
  /* fasády: okná; v noci svietia */
  function facade(lit) {
    return V.canvasTex(64, 64, function (g, w, h) { g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, w, h); if (!lit) { g.fillStyle = 'rgba(0,0,0,.05)'; for (var i = 0; i < 8; i++) g.fillRect(0, i * 8, w, 1); g.fillStyle = '#e8e4da'; g.fillRect(17, 15, 30, 36); g.fillStyle = '#34475a'; g.fillRect(20, 18, 24, 30); g.fillStyle = '#5f7f9a'; g.fillRect(20, 18, 24, 11); g.fillStyle = '#e8e4da'; g.fillRect(31, 18, 2, 30); g.fillRect(20, 31, 24, 2); } else { g.fillStyle = '#ffd890'; g.fillRect(20, 18, 24, 30); g.fillStyle = '#000'; g.fillRect(31, 18, 2, 30); g.fillRect(20, 31, 24, 2); } }, true);
  }
  W.mWall = new THREE.MeshLambertMaterial({ vertexColors: true, map: facade(false), emissive: 0xffffff, emissiveMap: facade(true), emissiveIntensity: 0 });
  W.mGlow = new THREE.MeshBasicMaterial({ vertexColors: true });

  /* --- stromy --- */
  var tg = V.treeGeos();
  /* --- kusy terénu --- */
  var chunks = {}, queue = [], mix = { a: 0, b: 0, k: 0 }, cA = new THREE.Color(), cB = new THREE.Color(), cT = new THREE.Color();
  function ground(x, z, slope, d, B, h, out) {
    W.bioMix(W.temp(x, z) + n2(x / 60, z / 60) * 0.03, mix); var a = V.BIO[mix.a], b = V.BIO[mix.b], n = n1(x / 45 + 9, z / 45) * 0.5 + 0.5, f = V.smooth(-0.1, 0.4, n3(x / 170, z / 170));
    cA.copy(a.g1).lerp(a.g2, n).lerp(a.f, f * 0.6); cB.copy(b.g1).lerp(b.g2, n).lerp(b.f, f * 0.6); out.copy(cA).lerp(cB, mix.k);
    cT.copy(a.rock).lerp(b.rock, mix.k); out.lerp(cT, V.smooth(0.5, 0.85, slope)); if (h - B > 62) out.lerp(cT.setRGB(0.86, 0.9, 0.95), V.smooth(62, 78, h - B + n * 10));
    if (h < B - 3.2) out.lerp(cT.setRGB(0.42, 0.36, 0.22), V.smooth(3.2, 4.4, B - h)); return out;
  }
  function trees(cx, cz, c, far, H, G, step) {
    var r = V.rng(V.hash(cx, cz, seed + 9)), by = {}, n = far ? 420 : 620, X = cx * CH, Z = cz * CH;
    for (var q = 0; q < n; q++) {
      var x = r() * CH, z = r() * CH, r1 = r(), r2 = r(), r3 = r(), wx = X + x, wz = Z + z; if (far && q % 3) continue;
      var dn = V.smooth(-0.35, 0.35, n3(wx / 170, wz / 170)), tp = W.temp(wx, wz); if (tp > 0.42) dn *= 0.32; if (r1 > dn * 0.62 + 0.03) continue;
      var gx = Math.min(G - 2, x / step | 0), gz = Math.min(G - 2, z / step | 0), o = gz * G + gx, h = H.h[o], u = x / step - gx, v = z / step - gz;
      if (Math.min(H.d[o], H.d[o + 1], H.d[o + G], H.d[o + G + 1]) < (far ? 14 : 12)) continue;
      if (H.sd[o] < 175) continue; h = u + v < 1 ? h + (H.h[o + 1] - h) * u + (H.h[o + G] - h) * v : H.h[o + G + 1] + (H.h[o + G] - H.h[o + G + 1]) * (1 - u) + (H.h[o + 1] - H.h[o + G + 1]) * (1 - v);
      if (h < H.B[o] - 3.4 || h - H.B[o] > 72) continue;
      var tt = tp + (r2 - 0.5) * 0.08, kind = tt < -0.31 ? (r3 < 0.85 ? 'smrekZ' : 'holy') : tt < -0.04 ? (r3 < 0.3 ? 'smrek' : r3 < 0.65 ? 'listA' : 'listB') : tt < 0.41 ? (r3 < 0.5 ? 'smrek' : r3 < 0.9 ? 'list' : 'breza') : (r3 < 0.55 ? 'akacia' : r3 < 0.8 ? 'kaktus' : 'skala');
      (by[kind] || (by[kind] = [])).push(x, h - 0.25, z, 0.8 + r2 * 0.75, r3 * 40, 0.8 + r1 / (dn * 0.62 + 0.03) * 0.4);
    }
    if (!far) for (q = 0; q < 330; q++) { x = r() * CH; z = r() * CH; r2 = r(); wx = X + x; wz = Z + z; gx = x / step | 0; gz = z / step | 0; o = gz * G + gx; tp = W.temp(wx, wz); if (H.d[o] < 13 || H.sd[o] < 100 || H.h[o] < H.B[o] - 3 || H.h[o] - H.B[o] > 60) continue; u = x / step - gx; v = z / step - gz; h = u + v < 1 ? H.h[o] + (H.h[o + 1] - H.h[o]) * u + (H.h[o + G] - H.h[o]) * v : H.h[o + G + 1] + (H.h[o + G] - H.h[o + G + 1]) * (1 - u) + (H.h[o + 1] - H.h[o + G + 1]) * (1 - v); kind = r2 < 0.1 ? 'balvan' : tp < -0.31 ? 'kerZ' : tp < -0.04 ? 'kerJ' : tp < 0.41 ? (r2 < 0.45 ? 'ker' : 'kvet') : 'kerS'; (by[kind] || (by[kind] = [])).push(x, h - 0.1, z, 0.6 + r() * 0.9, r2 * 60, 0.8 + r() * 0.35); }
    return by;
  }
  var mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), ct = new THREE.Color();
  function make(cx, cz, far) {
    var c = ctxFor(cx, cz), step = far ? 32 : TR, G = CH / step + 1, X = cx * CH, Z = cz * CH, E = G + 2, h = new Float32Array(E * E), i, j, o, y0 = 1e9, y1 = -1e9;
    var H = { h: new Float32Array(G * G), d: new Float32Array(G * G), B: new Float32Array(G * G), sd: new Float32Array(G * G) }, wet = false;
    for (j = 0; j < E; j++) for (i = 0; i < E; i++) { var t = terr(X + (i - 1) * step, Z + (j - 1) * step, c); h[j * E + i] = t.h; if (i && j && i <= G && j <= G) { o = (j - 1) * G + i - 1; H.h[o] = t.h; H.d[o] = t.d; H.B[o] = t.B; H.sd[o] = t.sd; if (t.h < t.B - 4) wet = true; y0 = Math.min(y0, t.h); y1 = Math.max(y1, t.h); } }
    var SK = 4 * G, pos = new Float32Array((G * G + SK) * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), uv = new Float32Array((G * G + SK) * 2);
    for (j = 0; j < G; j++) for (i = 0; i < G; i++) {
      o = j * G + i; var e = (j + 1) * E + i + 1, nx = h[e - 1] - h[e + 1], nz = h[e - E] - h[e + E], ny = 2 * step, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      pos[o * 3] = i * step; pos[o * 3 + 1] = h[e] - (far && H.d[o] < 40 ? 1.2 : 0); pos[o * 3 + 2] = j * step; nor[o * 3] = nx / l; nor[o * 3 + 1] = ny / l; nor[o * 3 + 2] = nz / l;
      ground(X + i * step, Z + j * step, Math.sqrt(nx * nx + nz * nz) / ny, H.d[o], H.B[o], h[e], ct); col[o * 3] = ct.r; col[o * 3 + 1] = ct.g; col[o * 3 + 2] = ct.b; uv[o * 2] = i * step / 13.333; uv[o * 2 + 1] = j * step / 13.333;
    }
    var idx = []; for (j = 0; j < G - 1; j++) for (i = 0; i < G - 1; i++) { o = j * G + i; idx.push(o, o + G, o + 1, o + 1, o + G, o + G + 1); }
    // zásterka proti škáram medzi hrubými a jemnými kusmi
    var k = G * G; for (var sd = 0; sd < 4; sd++) for (i = 0; i < G; i++) { o = sd === 0 ? i : sd === 1 ? (G - 1) * G + i : sd === 2 ? i * G : i * G + G - 1; for (var q = 0; q < 3; q++) { pos[k * 3 + q] = pos[o * 3 + q]; nor[k * 3 + q] = nor[o * 3 + q]; col[k * 3 + q] = col[o * 3 + q]; } pos[k * 3 + 1] -= 14; uv[k * 2] = uv[o * 2]; uv[k * 2 + 1] = uv[o * 2 + 1]; if (i) { var o0 = sd < 2 ? o - 1 : o - G; if (sd === 0 || sd === 3) idx.push(o0, o, k - 1, o, k, k - 1); else idx.push(o0, k - 1, o, o, k - 1, k); } k++; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    var gr = new THREE.Group(), m = new THREE.Mesh(g, W.mGround); m.receiveShadow = !far; m.frustumCulled = false; gr.add(m); gr.position.set(X, 0, Z);
    if (wet) { var wp = [], wn = [], wu = [], st = 32, wh = function (a, b) { return heights(X + a, Z + b, c.ns, false).B - 5; }; for (j = 0; j < CH; j += st) for (i = 0; i < CH; i += st) { var a = wh(i, j), b = wh(i + st, j), d = wh(i, j + st), f = wh(i + st, j + st); wp.push(i, a, j, i, d, j + st, i + st, b, j, i + st, b, j, i, d, j + st, i + st, f, j + st); for (q = 0; q < 6; q++) wn.push(0, 1, 0); var U = i / 24, V1 = j / 24, dU = st / 24; wu.push(U, V1, U, V1 + dU, U + dU, V1, U + dU, V1, U, V1 + dU, U + dU, V1 + dU); } var wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2)); var wm = new THREE.Mesh(wg, W.mWater); wm.frustumCulled = false; gr.add(wm); }
    var by = trees(cx, cz, c, far, H, G, step);
    for (var kd in by) { var L = by[kd], im = new THREE.InstancedMesh(tg[kd][far ? 1 : 0], W.mTree, L.length / 6); for (i = 0; i < L.length; i += 6) { qt.setFromAxisAngle(up, L[i + 4]); var s = L[i + 3]; mt.compose(pv.set(L[i], L[i + 1], L[i + 2]), qt, sv.set(s, s, s)); im.setMatrixAt(i / 6, mt); im.setColorAt(i / 6, ct.setScalar(L[i + 5])); } im.frustumCulled = false; gr.add(im); }
    chG.add(gr); return { g: gr, far: far, sph: new THREE.Sphere(new THREE.Vector3(X + CH / 2, (y0 + y1) / 2 + 8, Z + CH / 2), CH * 0.72 + (y1 - y0) / 2 + 8), cx: cx, cz: cz };
  }
  W.stream = function (x, z, rN, rF, budget) {
    var c0 = Math.floor((x - rF) / CH), c1 = Math.floor((x + rF) / CH), d0 = Math.floor((z - rF) / CH), d1 = Math.floor((z + rF) / CH), list = [], k, c;
    for (var i = c0; i <= c1; i++) for (var j = d0; j <= d1; j++) { var dx = Math.max(i * CH - x, 0, x - (i + 1) * CH), dz = Math.max(j * CH - z, 0, z - (j + 1) * CH), d = Math.hypot(dx, dz); if (d > rF) continue; c = chunks[i + '_' + j]; var far = d > (c && !c.far ? rN + 70 : rN); if (!c || (c.far && !far) || (!c.far && far && d > rN + 70)) list.push([d + (c ? 60 : 0), i, j, far]); }
    list.sort(function (a, b) { return a[0] - b[0]; });
    for (k = 0; k < list.length && k < budget; k++) { var q = list[k], id = q[1] + '_' + q[2]; if (chunks[id]) V.dispose(chunks[id].g); chunks[id] = make(q[1], q[2], q[3]); }
    for (k in chunks) { c = chunks[k]; var ex = Math.max(c.cx * CH - x, 0, x - (c.cx + 1) * CH), ez = Math.max(c.cz * CH - z, 0, z - (c.cz + 1) * CH); if (Math.hypot(ex, ez) > rF + 160) { V.dispose(c.g); delete chunks[k]; } }
    return list.length - budget;
  };
  W.cull = function (fr) { for (var k in chunks) chunks[k].g.visible = fr.intersectsSphere(chunks[k].sph); };

  /* --- obloha, svetlo, hmla --- */
  scene.fog = new THREE.Fog(0xcfe2ee, 200, 1000);
  var U = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, st: { value: 0 }, tm: { value: 0 } };
  var sky = W.sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 24, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }',
    fragmentShader: 'uniform vec3 top,hor,sunD,sunC; uniform float st,tm; varying vec3 vD;' +
      'float h2(vec2 p){ p=fract(p*vec2(127.31,311.7)); p+=dot(p,p+34.23); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1.0,0.0)),f.x),mix(h2(i+vec2(0.0,1.0)),h2(i+vec2(1.0,1.0)),f.x),f.y); }' +
      'void main(){ vec3 d=normalize(vD); float h=max(d.y,0.0); vec3 c=mix(hor,top,pow(h,0.5)); float s=max(dot(d,sunD),0.0); c+=sunC*(pow(s,900.0)*3.0+pow(s,10.0)*0.22);' +
      ' if(d.y>0.03){ vec2 q=d.xz/(d.y+0.12)*1.7+tm; float n=ns(q)*0.55+ns(q*2.3)*0.28+ns(q*5.1)*0.17; float cl=smoothstep(0.52,0.78,n)*smoothstep(0.03,0.22,d.y); vec3 cc=mix(hor*0.92,vec3(1.0)*max(hor.g,0.12)+sunC*0.25,smoothstep(0.5,0.9,n)); c=mix(c,cc,cl*0.85); if(st>0.0){ vec2 g=floor(d.xz/(d.y+0.3)*150.0); float r=h2(g); c+=vec3(step(0.9965,r))*st*(1.0-cl); } }' +
      ' gl_FragColor=vec4(c,1.0);\n#include <encodings_fragment>\n}'
  })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  var hemi = W.hemi = new THREE.HemisphereLight(0xffffff, 0x667744, 0.6); scene.add(hemi);
  var sun = W.sun = new THREE.DirectionalLight(0xffffff, 1); scene.add(sun); scene.add(sun.target);
  sun.shadow.mapSize.set(1024, 1024); var sc = sun.shadow.camera; sc.left = sc.bottom = -62; sc.right = sc.top = 62; sc.near = 10; sc.far = 420; sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.25;
  W.night = 0; W.wx = { rain: 0, snow: 0 };
  var c1 = new THREE.Color(), c2 = new THREE.Color(), NT = V.C(0x0a1430), NH = V.C(0x1f3050), DH = V.C(0xf2a765), MOON = V.C(0x9db4e8), DUSK = V.C(0xffa55c), GR = V.C(0x9aa7b2);
  W.light = function (x, z, hour, focus, tunnel, viewF) {
    W.bioMix(W.temp(x, z), mix); var a = V.BIO[mix.a], b = V.BIO[mix.b], k = mix.k, th = (hour - 6) / 12 * Math.PI, el = Math.sin(th), nt = 1 - V.smooth(-0.12, 0.16, el), dk = (1 - V.smooth(0.05, 0.5, Math.abs(el))) * (1 - nt * 0.6), wet = Math.max(W.wx.rain, W.wx.snow); W.night = nt; W.tempNow = W.temp(x, z);
    var top = c1.copy(a.sky).lerp(b.sky, k).lerp(NT, nt * 0.96).lerp(GR, wet * 0.55 * (1 - nt)); U.top.value.copy(top);
    var hor = c2.copy(a.hor).lerp(b.hor, k).lerp(DH, dk * 0.55).lerp(NH, nt * 0.92).lerp(GR, wet * 0.6 * (1 - nt)); U.hor.value.copy(hor); scene.fog.color.copy(hor); renderer.setClearColor(hor);
    var far = viewF * (1 - 0.35 * wet); scene.fog.near = far * 0.22; scene.fog.far = far; U.st.value = nt * (1 - wet);
    var e2 = Math.max(0.28, Math.abs(el) * 0.9), az = Math.cos(th) * 0.8; if (nt > 0.6) e2 = 0.75; sun.color.copy(a.sun).lerp(b.sun, k).lerp(DUSK, dk * 0.6).lerp(MOON, nt); sun.intensity = V.lerp(1.55, 0.62, nt) * (1 - wet * 0.5);
    pv.set(az, e2, 0.45).normalize(); sun.position.copy(focus).addScaledVector(pv, 200); sun.target.position.copy(focus); sun.target.updateMatrixWorld(); U.sunD.value.set(az, nt > 0.6 ? 0.55 : Math.max(0.04, el * 0.9), 0.45).normalize(); U.sunC.value.copy(sun.color).multiplyScalar(V.lerp(1, 0.35, nt) * (1 - wet * 0.8));
    hemi.color.copy(top).lerp(c1.setRGB(1, 1, 1), 0.45); hemi.groundColor.copy(a.g1).lerp(b.g1, k).multiplyScalar(0.55); hemi.intensity = V.lerp(0.72, 0.85, nt) + wet * 0.12; W.mWall.emissiveIntensity = V.smooth(0.25, 0.7, nt + wet * 0.2) * 0.95; W.mWater.color.copy(a.wat).lerp(b.wat, k).lerp(NT, nt * 0.6);
    if (tunnel) { hemi.intensity = 0.7; hemi.color.setRGB(1, 0.85, 0.65); hemi.groundColor.setRGB(0.4, 0.33, 0.25); sun.intensity = 0.05; }
  };
  W.tick = function (dt, cam) { sky.position.copy(cam.position); U.tm.value += dt * 0.004; wtex.offset.x = (wtex.offset.x + dt * 0.02) % 1; };
  W.clear = function () { for (var k in chunks) V.dispose(chunks[k].g); chunks = {}; for (k in W.liveLinks) V.dispose(W.liveLinks[k].gr); for (k in W.liveSites) V.dispose(W.liveSites[k].gr); scene.remove(root, sky, hemi, sun, sun.target, W.tunnels); };
  return W;
};

/* ---------- geometria stromov: [zblízka, z diaľky] ---------- */
V.treeGeos = function () {
  if (V._tg) return V._tg; var r = V.rng(12), T = V._tg = {};
  function smrek(sn) {
    var g = new V.Geo(); g.rnd = r; g.jit = 0.18; var nd = [0x24452a, 0x2b5230, 0x33603a, 0x3b6b40, 0x457848];
    g.cyl(0, 0, 0, 0.3, 0.2, 2.4, 5, 0x4a3727, { open: 1 });
    [[1.4, 3.1, 4.2], [3.7, 2.5, 3.8], [6, 1.9, 3.4], [8.1, 1.25, 3]].forEach(function (l, li) {
      var n = 8, tip = [0, l[0] + l[2], 0]; for (var i = 0; i < n; i++) { var a0 = i / n * 6.283 + li, a1 = (i + 1) / n * 6.283 + li, r0 = l[1] * (i % 2 ? 0.72 : 1.05), r1 = l[1] * (i % 2 ? 1.05 : 0.72), y0 = l[0] - (i % 2 ? 0 : 0.5), y1 = l[0] - (i % 2 ? 0.5 : 0); g.tri([Math.cos(a1) * r1, y1, Math.sin(a1) * r1], [Math.cos(a0) * r0, y0, Math.sin(a0) * r0], tip, sn && i % 3 ? (i % 2 ? 0xe9f0f7 : 0xcbd8e4) : sn ? 0x587066 : nd[li + (i % 2)]); }
    }); return g.geo();
  }
  function smrekF(sn) { var g = new V.Geo(); for (var i = 0; i < 4; i++) { var a = i / 4 * 6.283, b = (i + 1) / 4 * 6.283; g.tri([Math.cos(b) * 2.6, 1, Math.sin(b) * 2.6], [Math.cos(a) * 2.6, 1, Math.sin(a) * 2.6], [0, 11, 0], sn ? 0xc3d2de : 0x2e5533); } return g.geo(); }
  function blob(g, x, y, z, R, c0, c1) { // hrčovitá koruna s hladkým tieňovaním
    var G = new THREE.IcosahedronGeometry(R, 1), p = G.attributes.position, A = V.C(c0), B = V.C(c1), v = new THREE.Vector3(), nn = new THREE.Vector3(), q = new THREE.Color();
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); nn.copy(v).normalize(); var k = 1 + 0.16 * Math.sin(nn.x * 7 + x) * Math.cos(nn.y * 6 + nn.z * 5 + z); v.multiplyScalar(k); v.y *= 0.82; q.copy(A).lerp(B, V.clamp(nn.y * 0.6 + 0.4, 0, 1)); g.p.push(v.x + x, v.y + y, v.z + z); g.n.push(nn.x, nn.y, nn.z); g.c.push(q.r, q.g, q.b); }
  }
  function list(c0, c1, bir) { var g = new V.Geo(); if (bir) { g.cyl(0, 0, 0, 0.17, 0.12, 6, 5, 0xe6e2d8, { open: 1 }); blob(g, 0, 6.6, 0, 1.9, c0, c1); blob(g, 0.5, 4.9, 0.3, 1.4, c0, c1); } else { g.cyl(0, 0, 0, 0.36, 0.22, 4.2, 5, 0x5a4432, { open: 1 }); blob(g, 0, 6.2, 0, 3, c0, c1); blob(g, 1.9, 5, 0.9, 1.9, c0, c1); blob(g, -1.7, 5.2, -0.9, 2, c0, c1); } return g.geo(); }
  function listF(c) { var g = new V.Geo(), G = new THREE.IcosahedronGeometry(3.3, 0), p = G.attributes.position, q = V.C(c); for (var i = 0; i < p.count; i++) { g.p.push(p.getX(i), p.getY(i) + 5.6, p.getZ(i)); var l = 3.3; g.n.push(p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); g.c.push(q.r, q.g, q.b); } return g.geo(); }
  T.smrek = [smrek(0), smrekF(0)]; T.smrekZ = [smrek(1), smrekF(1)];
  T.list = [list(0x2c4d1c, 0x5c8433), listF(0x4c7a2c)]; T.listA = [list(0x8a4a14, 0xe0912a), listF(0xb86f1e)]; T.listB = [list(0x7d2a14, 0xd1502a), listF(0xa83c1e)]; T.breza = [list(0x55802a, 0x9dbf4c, 1), listF(0x74a03a)];
  var h = new V.Geo(); h.cyl(0, 0, 0, 0.3, 0.16, 4, 5, 0x54443a, { open: 1 }); for (var b = 0; b < 6; b++) { h.push(); h.at(0, 2.4 + b * 0.35, 0, b * 1.25, 0, 0.75); h.cyl(0, 0, 0, 0.11, 0.03, 3, 4, 0x64544a, { open: 1 }); h.pop(); } T.holy = [h.geo(), h.geo()];
  var a = new V.Geo(); a.cyl(0, 0, 0, 0.3, 0.2, 4.6, 5, 0x6d5238, { open: 1 });[[0, 5.2, 0, 3.2], [2, 4.7, 1, 2.1], [-1.8, 4.8, -0.8, 2.2]].forEach(function (q) { a.push(); a.at(q[0], q[1], q[2]); a.ball(0, 0, 0, q[3], 8, 0x71813a, 0.32); a.pop(); }); T.akacia = [a.geo(), listF(0x7a8038)];
  var k = new V.Geo(); k.cyl(0, 0, 0, 0.42, 0.36, 4, 7, 0x4c7a45); k.cyl(1.1, 1.6, 0, 0.25, 0.22, 1.7, 6, 0x4c7a45); k.box(0.65, 1.5, 0, 1, 0.42, 0.42, 0x4c7a45); k.cyl(-1, 2.1, 0, 0.22, 0.2, 1.3, 6, 0x4c7a45); k.box(-0.6, 2, 0, 0.9, 0.38, 0.38, 0x4c7a45); T.kaktus = [k.geo(), k.geo()];
  var s = new V.Geo(), D = new THREE.DodecahedronGeometry(1.6, 0), dp = D.attributes.position; s.jit = 0.2; s.rnd = r; for (var i = 0; i < dp.count; i += 3) { var f = function (j) { return [dp.getX(j) * 1.2, dp.getY(j) * 0.7 + 0.5, dp.getZ(j)]; }; s.tri(f(i), f(i + 1), f(i + 2), 0xb58058); } T.skala = [s.geo(), s.geo()];
  function ker(c0, c1, tall) { var g = new V.Geo(); g.rnd = r; g.jit = 0.25; for (var i = 0; i < 9; i++) { var a = i * 2.4, R1 = 0.25 + (i % 3) * 0.3, x = Math.cos(a) * R1, z = Math.sin(a) * R1, h = tall * (0.7 + (i % 4) * 0.15), dx = Math.cos(a + 1.57) * 0.24, dz = Math.sin(a + 1.57) * 0.24, lx = Math.cos(a) * 0.35, lz = Math.sin(a) * 0.35; g.tri([x - dx, 0, z - dz], [x + dx, 0, z + dz], [x + lx, h, z + lz], i % 2 ? c0 : c1); g.tri([x + dx, 0, z + dz], [x - dx, 0, z - dz], [x + lx, h, z + lz], i % 2 ? c0 : c1); } return g; }
  function two(g) { var q = g.geo(), n = q.attributes.normal; for (var i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return [q, q]; }
  T.ker = two(ker(0x4c7a2c, 0x5f8f38, 1.2)); T.kerJ = two(ker(0x9a7a30, 0xb8863a, 1.1)); T.kerZ = two(ker(0xa8b4b0, 0xdfe8ee, 1)); T.kerS = two(ker(0xc0a050, 0xa88a3c, 1.5));
  var kv = ker(0x5a8a34, 0x6a9a3e, 0.7); [[0.4, 0.3, 0xf4f0e0], [-0.5, 0.2, 0xe8c030], [0.1, -0.5, 0xd84a5a], [-0.3, -0.3, 0xf4f0e0], [0.6, -0.2, 0xe8c030]].forEach(function (q) { kv.quad([q[0] - 0.14, 0.75, q[1] + 0.14], [q[0] + 0.14, 0.75, q[1] + 0.14], [q[0] + 0.14, 0.8, q[1] - 0.14], [q[0] - 0.14, 0.8, q[1] - 0.14], q[2]); }); T.kvet = two(kv);
  var bl = new V.Geo(); bl.jit = 0.2; bl.rnd = r; for (i = 0; i < dp.count; i += 3) { var f2 = function (j) { return [dp.getX(j) * 0.6, dp.getY(j) * 0.4 + 0.25, dp.getZ(j) * 0.55]; }; bl.tri(f2(i), f2(i + 1), f2(i + 2), 0x8a877f); } T.balvan = [bl.geo(), bl.geo()];
  for (var n in T) T[n].forEach(function (g) { g.keep = true; }); return T;
};
