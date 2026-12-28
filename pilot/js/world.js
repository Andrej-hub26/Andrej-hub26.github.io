'use strict';
/* ===== Pilot – nekonečný svet: letiská, krajina, mestá, pamiatky, oblaky, počasie ===== */
(function () {
  var T = THREE, CS = P.CS = 3400, CH = P.CH = 800;
  var W = P.W = { sites: {}, chunks: {}, quality: 1 };
  /* podnebia: farby zeme (lineárne), les, voda */
  function L(h) { return P.col(h); }
  var BIO = P.BIO = [
    { n: 'zima', g1: L(0xc9d3dc), g2: L(0xb4c0c9), f: L(0x55675f), sand: L(0xa9b2b6), wat: L(0x1b4a63), tree: 0 },
    { n: 'jeseň', g1: L(0x8a8238), g2: L(0x9c7430), f: L(0x6a4a1c), sand: L(0xb09a6c), wat: L(0x1d4d58), tree: 1 },
    { n: 'leto', g1: L(0x5d8236), g2: L(0x839040), f: L(0x37551f), sand: L(0xc9b684), wat: L(0x14506e), tree: 2 },
    { n: 'trópy', g1: L(0x4f8f34), g2: L(0x7ba23c), f: L(0x2c5f22), sand: L(0xefdfae), wat: L(0x0c7d92), tree: 3 },
    { n: 'púšť', g1: L(0xcfa460), g2: L(0xc08a4a), f: L(0xa8803e), sand: L(0xdcbc80), wat: L(0x137382), tree: 4 }
  ];
  var TH = [-0.34, -0.08, 0.3, 0.56];
  var n1, n2, n3, t00;
  W.temp = function (x, z) { var d = Math.sqrt(x * x + z * z), v = (n3(x / 15000 + .37, z / 15000 + .81) - t00) * 1.7 + n3(x / 5200 + 9, z / 5200) * .16 * P.smooth(1500, 5000, d) + .1; return P.clamp(v, -1, 1); };
  W.bio = function (t) { for (var i = 0; i < 4; i++) if (t < TH[i]) return i; return 4; };
  function bmix(t, o) { for (var i = 0; i < 4; i++) { var k = P.smooth(TH[i] - .035, TH[i] + .035, t); if (k < 1) { o.a = i; o.b = i + 1; o.k = k; return o; } } o.a = o.b = 4; o.k = 0; return o; }

  function raw(x, z, t) {
    var d2 = x * x + z * z, c = n1.fbm(x / 6800, z / 6800, 3) + .13 + .34 * Math.exp(-d2 / 1.2e7), land = P.smooth(-.1, .1, c);
    var h = P.lerp(-32, 9, land); if (land <= 0) return h;
    h += land * (13 + 24 * n1(x / 820, z / 820) + 8 * n2(x / 260, z / 260));
    var m = P.smooth(.02, .42, n2(x / 5600 + 3.3, z / 5600 - 7.1) + .1 * n1(x / 1500, z / 1500)) * land;
    if (m > .001) {
      var r = 1 - Math.abs(n3(x / 1150, z / 1150)), r2 = 1 - Math.abs(n1(x / 520 + 40, z / 520 - 12)), r3 = 1 - Math.abs(n2(x / 210, z / 210 + 77));
      var q = m * (r * r * 330 + r * r2 * r2 * 190 + r3 * 46 * r + 10 * n1(x / 80, z / 80));
      if (t > .5) { var s = 74, f = q / s, fl = Math.floor(f), g = P.smooth(.55, .95, f - fl); q = P.lerp(q, (fl + g) * s, P.smooth(.5, .62, t) * .9); }
      h += q;
    }
    var rv = Math.abs(n2(x / 3300 - 21, z / 3300 + 5.5) + .07 * n1(x / 700, z / 700)), lk = P.smooth(.34, .5, n3(x / 2100 + 60, z / 2100 - 60)); // rieky a jazerá
    var rk = Math.min(P.smooth(.016, .075, rv), 1 - lk); if (rk < 1) h = P.lerp(-9, h, rk);
    return h;
  }

  /* ---------- letiská: v každej bunke jedno ---------- */
  var N1 = ['Nová', 'Stará', 'Veľká', 'Malá', 'Horná', 'Dolná', 'Biela', 'Zelená', 'Krásna', 'Tichá', 'Zlatá', 'Modrá'];
  var N2 = { mesto: ['Bystrica', 'Lúčka', 'Dubnica', 'Trnovka', 'Radosť', 'Lipnica', 'Hviezda'], hory: ['Skala', 'Kamzíčia', 'Javorina', 'Orlia', 'Smrečina', 'Hrebeňová'], farma: ['Lúka', 'Polianka', 'Kravička', 'Rovina', 'Slnečnica'], ostrov: ['Laguna', 'Mušľa', 'Zátoka', 'Perla', 'Palma'], pust: ['Oáza', 'Duna', 'Ťava', 'Piesočnica', 'Kaktusovo'], polar: ['Ľadová', 'Snehovka', 'Mrazivá', 'Tučniačia', 'Zimná'] };
  W.site = function (i, j) {
    var k = i + ',' + j, s = W.sites[k]; if (s) return s;
    var r = P.rng(P.hash(i * 7 + 1, j * 13 + 5) ^ W.seed), o = i || j ? 1500 : 0;
    s = { i: i, j: j, key: k, x: i * CS + (r() - .5) * o, z: j * CS + (r() - .5) * o, ang: r() * Math.PI * 2 };
    s.t = W.temp(s.x, s.z); s.bio = W.bio(s.t); var h = raw(s.x, s.z, s.t); s.sea = h < -4; s.h = P.clamp(h, 5, 170);
    s.dx = -Math.sin(s.ang); s.dz = -Math.cos(s.ang); s.nx = -s.dz; s.nz = s.dx;
    var ty = r();
    s.type = !i && !j ? 'mesto' : s.sea ? 'ostrov' : s.bio === 0 ? (ty < .3 ? 'mesto' : 'polar') : s.bio === 4 ? (ty < .3 ? 'mesto' : 'pust') : s.h > 75 ? 'hory' : ty < .5 ? 'mesto' : 'farma';
    s.len = { mesto: 900, hory: 480, farma: 560, ostrov: 620, pust: 760, polar: 620 }[s.type]; s.w = s.type === 'mesto' ? 44 : 32;
    s.name = r.pick(N1) + ' ' + r.pick(N2[s.type]); s.cx = s.x - s.nx * 640; s.cz = s.z - s.nz * 640; s.seed = P.hash(i + 91, j - 17) ^ W.seed;
    // pamiatka v bunke
    var a = s.ang + Math.PI / 2 * (r() < .5 ? 1 : -1) + (r() - .5) * .6, R = 1250 + r() * 350, lx = s.x - Math.sin(a) * R, lz = s.z - Math.cos(a) * R;
    if (Math.abs((lx - s.cx) * s.nx + (lz - s.cz) * s.nz) < 750 && (lx - s.x) * s.nx + (lz - s.z) * s.nz < 0) { lx = s.x + s.nx * R; lz = s.z + s.nz * R; }
    s.lm = { x: lx, z: lz, seed: r() * 1e6 | 0, s: s };
    W.sites[k] = s; return s;
  };
  W.byKey = function (k) { var a = k.split(','); return W.site(+a[0], +a[1]); };
  W.near = function (x, z, pad) { var o = [], i = Math.round(x / CS), j = Math.round(z / CS); for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var s = W.site(i + a, j + b); if (Math.abs(s.x - x) < 3200 + pad && Math.abs(s.z - z) < 3200 + pad) o.push(s); } return o; };
  var info = { d: 0, s: null };
  function height(x, z, ns, t) {
    var h = raw(x, z, t); info.d = 1e9; info.s = null;
    for (var q = 0; q < ns.length; q++) {
      var s = ns[q], px = x - s.x, pz = z - s.z, u = Math.abs(px * s.dx + pz * s.dz) - s.len / 2, v = Math.abs(px * s.nx + pz * s.nz), uo = Math.max(0, u);
      if (uo < 2700 && v < 1000) { var cap = s.h + 3 + uo * .042, w = P.smooth(150 + uo * .06, 560 + uo * .12, v) + P.smooth(2100, 2700, uo); if (w < 1 && h > cap) h = cap + (h - cap) * w; }
      var d = Math.sqrt(uo * uo + v * v), cx = x - s.cx, cz = z - s.cz, dc = Math.sqrt(cx * cx + cz * cz) - (s.type === 'mesto' ? 170 : 20); if (dc < d) d = dc;
      if (d < info.d) { info.d = d; info.s = s; }
      if (d < 620) h = s.h + (h - s.h) * P.smooth(215, 620, d);
      if (d < 640 && h > -1 && h < 2.5 && s.h < 12) h = 2.5;
    }
    return h;
  }
  var lastNs = null, lk = '';
  W.H = function (x, z) { var k = Math.round(x / 200) + '_' + Math.round(z / 200); if (k !== lk) { lk = k; lastNs = W.near(x, z, 200); } return height(x, z, lastNs, W.temp(x, z)); };
  W.G = function (x, z) { return Math.max(0, W.H(x, z)); }; // zem alebo hladina
  W.findWater = function (x, z, rad, r0, r1) { // najbližšia voľná hladina s polomerom rad
    for (var R = r0; R < r1; R += 260) for (var a = 0, n = Math.max(6, Math.round(R / 160)); a < n; a++) {
      var A = a / n * 6.283 + R, X = x + Math.cos(A) * R, Z = z + Math.sin(A) * R, ok = W.H(X, Z) < -3; for (var q = 0; ok && q < 10; q++) for (var f = .5; f <= 1; f += .5) if (W.H(X + Math.cos(q * .628) * rad * f, Z + Math.sin(q * .628) * rad * f) > -1) { ok = false; break; }
      if (ok) return { x: X, z: Z };
    } return null;
  };
  W.findLand = function (x, z, r0, r1, r, test) { for (var i = 0; i < 160; i++) { var a = r() * 6.283, R = r.range(r0, r1), X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R, h = W.H(X, Z); if (h > 4 && (!test || test(X, Z, h))) return { x: X, z: Z, h: h }; } return null; };

  /* ---------- stromy ---------- */
  function treeGeos() {
    var B = P.Builder, g = [], b, i, o = [];
    function cone(b, y, r, h, c) { b.add(new T.ConeGeometry(1, 1, 7), c, 0, y + h / 2, 0, 0, y, 0, r, h, r); }
    b = new B(); cone(b, 1.2, 3.1, 6, 0x9fb0a4); cone(b, 4.6, 2.3, 5, 0xcfdad4); cone(b, 7.6, 1.5, 4.4, 0xe9f0ee); g.push(b.build());
    function leaf(c1, c2, tr) { var b = new B(); b.add(P.G.cyl6, tr, 0, 1.6, 0, 0, 0, 0, .35, 3.6, .35); b.add(P.G.ico, c1, 0, 5.4, 0, .3, .5, 0, 3, 3.1, 3); b.add(P.G.ico, c2, 1.1, 6.7, .7, 1, 0, .4, 2, 2, 2); return b.build(); }
    g.push(leaf(0xb06a22, 0xd09030, 0x4d3a28));
    b = new B(); cone(b, 1, 3, 5.6, 0x2c4a26); cone(b, 4.2, 2.3, 5, 0x35582c); cone(b, 7.2, 1.5, 4.4, 0x416834); g.push(b.build());
    b = new B(); b.add(P.G.cyl6, 0x7a6248, .4, 3.6, 0, 0, 0, -.1, .24, 7.6, .24); for (i = 0; i < 7; i++) b.add(P.G.box, i % 2 ? 0x3f7a2c : 0x558f38, .8 + Math.cos(i * .9) * 1.7, 7, Math.sin(i * .9) * 1.7, 0, -i * .9, -.35, 3.6, .12, .9); g.push(b.build());
    b = new B(); b.add(P.G.cyl6, 0x4f7a3c, 0, 2, 0, 0, 0, 0, .5, 4.4, .5); b.add(P.G.cyl6, 0x4f7a3c, 1, 2.2, 0, 0, 0, 1.57, .3, 1.6, .3); b.add(P.G.cyl6, 0x5a8644, 1.7, 3, 0, 0, 0, 0, .3, 1.8, .3); g.push(b.build());
    g.push(leaf(0x4a7030, 0x5c8438, 0x54422e)); // 5 = listnatý letný
    return g;
  }
  var TG, SEC = [0, 2, 5, 3, 4], tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpV = new T.Vector3(), tmpS = new T.Vector3(), UP = new T.Vector3(0, 1, 0), tmpC = new T.Color();

  /* ---------- kusy krajiny: stavajú sa po riadkoch, aby hra netrhala ---------- */
  function Job(cx, cz, lod) {
    this.k = cx + ',' + cz; this.cx = cx; this.cz = cz; this.lod = lod; var n = this.n = [40, 20, 10][lod], m = n + 3; this.m = m; this.st = CH / n; this.H = new Float32Array(m * m); this.Tm = new Float32Array(m * m); this.D = new Float32Array(m * m); this.row = 0; this.ph = 0;
    this.ns = W.near((cx + .5) * CH, (cz + .5) * CH, CH); this.x0 = cx * CH; this.z0 = cz * CH;
  }
  var bm = { a: 0, b: 0, k: 0 };
  Job.prototype.step = function () {
    var m = this.m, i, k, x, z, st = this.st;
    if (this.ph === 0) {
      for (i = 0; i < m; i++) { x = this.x0 + (i - 1) * st; z = this.z0 + (this.row - 1) * st; k = this.row * m + i; var t = this.Tm[k] = W.temp(x, z); this.H[k] = height(x, z, this.ns, t); this.D[k] = info.d; }
      if (++this.row >= m) this.ph = 1; return false;
    }
    if (this.ph === 1) { this.mesh(); this.ph = 2; return this.lod > 1; }
    this.trees(); return true;
  };
  Job.prototype.mesh = function () {
    var n = this.n, m = this.m, st = this.st, H = this.H, N = n + 1, cnt = N * N + N * 4, p = new Float32Array(cnt * 3), no = new Float32Array(cnt * 3), c = new Float32Array(cnt * 3), au = new Float32Array(cnt * 4), idx = [], i, j, v = 0, mx = -99;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++, v++) {
      var k = (j + 1) * m + i + 1, h = H[k], x = this.x0 + i * st, z = this.z0 + j * st, nx = H[k - 1] - H[k + 1], nz = H[k - m] - H[k + m], ny = 2 * st, l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz), t = this.Tm[k], d = this.D[k]; if (h > mx) mx = h;
      p[v * 3] = i * st; p[v * 3 + 1] = h; p[v * 3 + 2] = j * st; no[v * 3] = nx * l; no[v * 3 + 1] = ny * l; no[v * 3 + 2] = nz * l;
      bmix(t, bm); var A = BIO[bm.a], B = BIO[bm.b], q = P.clamp(n1(x / 330, z / 330) + .5, 0, 1), fo = P.smooth(.02, .2, W.forest(x, z)) * P.smooth(240, 420, d) * P.smooth(6, 14, h), sa = P.smooth(7, 2.5, h) * (d < 260 ? 0 : 1);
      for (var a = 0; a < 3; a++) { var w = 'rgb'[a], cA = A.g1[w] + (A.g2[w] - A.g1[w]) * q, cB = B.g1[w] + (B.g2[w] - B.g1[w]) * q; cA += (A.f[w] - cA) * fo; cB += (B.f[w] - cB) * fo; cA += (A.sand[w] - cA) * sa; cB += (B.sand[w] - cB) * sa; c[v * 3 + a] = cA + (cB - cA) * bm.k; }
      au[v * 4] = P.smooth(330, 200, d); au[v * 4 + 1] = (t > -.36 && t < .33 ? 1 : 0) * P.smooth(240, 330, d) * P.smooth(1750, 1100, d) * P.smooth(.93, .985, ny * l) * (1 - fo) * P.smooth(7, 10, h) * P.smooth(120, 90, h);
      au[v * 4 + 2] = P.lerp(-90, P.lerp(300, 420, P.smooth(-.3, .1, t)), P.smooth(-.42, -.3, t)) + P.smooth(.3, .5, t) * 900; au[v * 4 + 3] = P.smooth(.45, .55, t);
    }
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var a0 = j * N + i, b0 = a0 + 1, c0 = a0 + N, d0 = c0 + 1; if ((i + j) & 1) idx.push(a0, c0, b0, b0, c0, d0); else idx.push(a0, c0, d0, a0, d0, b0); }
    // sukňa proti škáram
    var self = this; function sk(get, flip) { var s = v; for (var i = 0; i < N; i++, v++) { var o = get(i); for (var a = 0; a < 3; a++) { p[v * 3 + a] = p[o * 3 + a]; no[v * 3 + a] = no[o * 3 + a]; c[v * 3 + a] = c[o * 3 + a]; } for (a = 0; a < 4; a++) au[v * 4 + a] = au[o * 4 + a]; p[v * 3 + 1] -= 14 + self.lod * 14; if (i < N - 1) { var o2 = get(i + 1); if (flip) idx.push(o, o2, v, o2, v + 1, v); else idx.push(o, v, o2, o2, v, v + 1); } } }
    sk(function (i) { return i; }, true); sk(function (i) { return n * N + i; }, false); sk(function (i) { return i * N; }, false); sk(function (i) { return i * N + n; }, true);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('aux', new T.BufferAttribute(au, 4)); g.setIndex(idx); g.computeBoundingSphere();
    var o = this.o = new T.Group(); o.position.set(this.x0, 0, this.z0); var me = new T.Mesh(g, P.mat.ground); me.receiveShadow = true; me.visible = mx > -7; o.add(me); this.wet = mx <= -7;
  };
  W.forest = function (x, z) { return n1(x / 610 + 13, z / 610 - 8) + .3 * n2(x / 170, z / 170); };
  Job.prototype.trees = function () {
    if (this.wet) return; var r = P.rng(P.hash(this.cx, this.cz) ^ 991), max = W.quality ? 520 : 240, A = {}, tries = max * 2.4 | 0, n = 0, m = this.m, st = this.st;
    for (var q = 0; q < tries && n < max; q++) {
      var x = r() * CH, z = r() * CH, gi = Math.min(this.n - 1, x / st | 0), gj = Math.min(this.n - 1, z / st | 0), k = (gj + 1) * m + gi + 1, u = x / st - gi, v = z / st - gj, H = this.H;
      if (this.D[k] < 250) continue; var h = H[k] * (1 - u) * (1 - v) + H[k + 1] * u * (1 - v) + H[k + m] * (1 - u) * v + H[k + m + 1] * u * v, sl = Math.abs(H[k] - H[k + 1]) + Math.abs(H[k] - H[k + m]); if (h < 5 || h > 330 || sl > st * .85) continue;
      var t = this.Tm[k], b = W.bio(t + (r() - .5) * .05), f = W.forest(this.x0 + x, this.z0 + z); if (b === 4 ? r() > .12 : r() > P.smooth(-.02, .22, f) + .03) continue;
      var ty = r() < .5 - (b === 2 ? Math.min(.45, h / 200) : 0) ? SEC[b] : BIO[b].tree, s = r.range(1, 1.75); (A[ty] = A[ty] || []).push(x, h - .4, z, s, r()); n++;
    }
    for (var ty2 in A) {
      var l = A[ty2], c = l.length / 5, im = new T.InstancedMesh(TG[ty2], P.mat.tree, c); for (q = 0; q < c; q++) { var s2 = l[q * 5 + 3], e = l[q * 5 + 4]; tmpM.compose(tmpV.set(l[q * 5], l[q * 5 + 1], l[q * 5 + 2]), tmpQ.setFromAxisAngle(UP, e * 6.28), tmpS.set(s2, s2 * (.85 + e * .4), s2)); im.setMatrixAt(q, tmpM); im.setColorAt(q, tmpC.setRGB(.8 + e * .45, .85 + (e * 7 % 1) * .3, .8 + (e * 3 % 1) * .3)); }
      im.frustumCulled = false; im.castShadow = !!W.quality; this.o.add(im); (this.tr = this.tr || []).push(im);
    }
  };
  function killC(c) { if (c.o) { W.root.remove(c.o); c.o.children.forEach(function (m) { if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose(); }); } }

  var queue = [], cur = null, lastC = '';
  W.stream = function (x, z, ms) {
    var cx = Math.floor(x / CH), cz = Math.floor(z / CH), key = cx + ',' + cz + W.quality, R = W.R = W.quality ? 7 : 5, k, c;
    if (key !== lastC) {
      lastC = key; queue = []; cur = null;
      for (k in W.chunks) { c = W.chunks[k]; if (Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)) > R + 1) { killC(c); delete W.chunks[k]; } }
      for (var i = -R; i <= R; i++) for (var j = -R; j <= R; j++) { var d = Math.sqrt(i * i + j * j); if (d > R + .3) continue; var lod = d < 1.6 ? 0 : d < 3.3 ? 1 : 2; c = W.chunks[(cx + i) + ',' + (cz + j)]; if (!c || c.lod > lod || c.lod < lod - 1) queue.push({ cx: cx + i, cz: cz + j, lod: lod, p: d + (c ? 1.5 : 0) }); }
      queue.sort(function (a, b) { return a.p - b.p; });
      W.sitesUpdate(x, z);
    }
    var t0 = performance.now();
    while ((cur || queue.length) && performance.now() - t0 < ms) {
      if (!cur) { var q = queue.shift(); cur = new Job(q.cx, q.cz, q.lod); }
      if (cur.step()) { c = W.chunks[cur.k]; if (c) killC(c); W.chunks[cur.k] = cur; W.root.add(cur.o); cur.H = cur.Tm = cur.D = null; cur = null; }
    }
    // stromy len blízko
    for (k in W.chunks) { c = W.chunks[k]; if (c.tr) { var X = (c.cx + .5) * CH - x, Z = (c.cz + .5) * CH - z, vis = X * X + Z * Z < (W.quality ? 6.2e6 : 3.2e6); for (var g = 0; g < c.tr.length; g++) c.tr[g].visible = vis && c.o.visible; } }
    return queue.length + (cur ? 1 : 0);
  };
  /* kusy za kamerou nekresliť (inštancie nemajú vlastný test) */
  var fr = new T.Frustum(), sph = new T.Sphere();
  W.cull = function (cam) { tmpM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(tmpM); for (var k in W.chunks) { var c = W.chunks[k]; sph.center.set((c.cx + .5) * CH, 120, (c.cz + .5) * CH); sph.radius = 700; c.o.visible = fr.intersectsSphere(sph); } };

  /* ---------- stavby ---------- */
  var BB = P.BB = function () { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.v = 0; };
  BB.prototype.quad = function (a, b, c, d, n, col, u, w) { var P0 = [a, b, c, d], U = [0, 0, u, 0, u, w, 0, w]; for (var i = 0; i < 4; i++) { this.p.push(P0[i][0], P0[i][1], P0[i][2]); this.n.push(n[0], n[1], n[2]); this.c.push(col.r, col.g, col.b); this.u.push(U[i * 2] + (u ? 0 : .02), U[i * 2 + 1] + (w ? 0 : .02)); } var v = this.v; this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); this.v += 4; };
  /* kváder s oknami; roof: 0 plochá, >0 sedlová výška */
  BB.prototype.box = function (x, y, z, w, h, d, ry, col, rcol, roof, win) {
    var c = Math.cos(ry), s = Math.sin(ry), q = P.col(col), rq = P.col(rcol || 0x77787a), self = this, uu = win === 0 ? 0 : 1 / (win || 16);
    function t(X, Y, Z) { return [x + X * c + Z * s, y + Y, z - X * s + Z * c]; } function nn(X, Y, Z) { return [X * c + Z * s, Y, -X * s + Z * c]; }
    var a = w / 2, b = d / 2, W1 = Math.max(1, Math.round(w * uu * 4)) / 4 * (uu ? 1 : 0), D1 = Math.max(1, Math.round(d * uu * 4)) / 4 * (uu ? 1 : 0), H1 = Math.max(1, Math.round(h * uu * 4)) / 4 * (uu ? 1 : 0);
    this.quad(t(-a, 0, b), t(a, 0, b), t(a, h, b), t(-a, h, b), nn(0, 0, 1), q, W1, H1); this.quad(t(a, 0, -b), t(-a, 0, -b), t(-a, h, -b), t(a, h, -b), nn(0, 0, -1), q, W1, H1);
    this.quad(t(a, 0, b), t(a, 0, -b), t(a, h, -b), t(a, h, b), nn(1, 0, 0), q, D1, H1); this.quad(t(-a, 0, -b), t(-a, 0, b), t(-a, h, b), t(-a, h, -b), nn(-1, 0, 0), q, D1, H1);
    if (!roof) this.quad(t(-a, h, b), t(a, h, b), t(a, h, -b), t(-a, h, -b), [0, 1, 0], rq, 0, 0);
    else { var e = .8, r = h + roof, k = 1 / Math.hypot(roof, b); this.quad(t(-a - e, h - .3, b + e), t(a + e, h - .3, b + e), t(a + e, r, 0), t(-a - e, r, 0), nn(0, b * k, roof * k), rq, 0, 0); this.quad(t(a + e, h - .3, -b - e), t(-a - e, h - .3, -b - e), t(-a - e, r, 0), t(a + e, r, 0), nn(0, b * k, -roof * k), rq, 0, 0); this.quad(t(a, h, b), t(a, h, -b), t(a, r, 0), t(a, r, 0), nn(1, 0, 0), q, 0, 0); this.quad(t(-a, h, -b), t(-a, h, b), t(-a, r, 0), t(-a, r, 0), nn(-1, 0, 0), q, 0, 0); }
    return this;
  };
  BB.prototype.flat = function (x, y, z, w, d, ry, col) { var c = Math.cos(ry), s = Math.sin(ry), a = w / 2, b = d / 2; function t(X, Z) { return [x + X * c + Z * s, y, z - X * s + Z * c]; } this.quad(t(-a, b), t(a, b), t(a, -b), t(-a, -b), [0, 1, 0], P.col(col), 0, 0); };
  BB.prototype.build = function () { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; };

  function runwayTex(len, w, kind, num) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 2048; var x = c.getContext('2d'), r = P.rng(4), i, py = 1024 / len; x.scale(2, 2);
    x.fillStyle = kind === 'grass' ? '#7f8a48' : kind === 'deck' ? '#4a4e54' : '#4b4d50'; x.fillRect(0, 0, 128, 1024);
    for (i = 0; i < 2600; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.05)'; x.fillRect(r() * 128, r() * 1024, 2 + r() * 5, 2 + r() * 18); }
    for (i = 0; i < 70; i++) { x.fillStyle = 'rgba(10,10,12,.13)'; var e = r() < .5 ? 60 + r() * 90 : 874 + r() * 90; x.fillRect(38 + r() * 46, e, 3, 30 + r() * 60); }
    x.fillStyle = '#f4f4f0';
    if (kind === 'grass') { for (i = 0; i < 1024; i += 64) { x.fillRect(2, i, 7, 22); x.fillRect(119, i, 7, 22); } }
    else {
      x.fillRect(4, 0, 3, 1024); x.fillRect(121, 0, 3, 1024); for (i = 150; i < 880; i += 30 * py + 24) x.fillRect(62, i, 4, 30 * py);
      if (kind !== 'deck') [0, 1].forEach(function (e) { x.save(); if (e) { x.translate(128, 1024); x.rotate(Math.PI); } for (i = 0; i < 8; i++) if (i !== 3 && i !== 4 || 1) x.fillRect(13 + i * 13.4, 1024 - 34 * py, 7, 28 * py); x.font = 'bold 40px Arial'; x.textAlign = 'center'; x.save(); x.translate(64, 1024 - 42 * py); x.scale(1, 1.1 * py * 3.4 / 3); x.fillText(('0' + ((num + e * 18 - 1) % 36 + 1)).slice(-2), 0, 0); x.restore(); x.fillRect(30, 1024 - 150 * py, 18, 40 * py); x.fillRect(80, 1024 - 150 * py, 18, 40 * py); x.restore(); });
      else { x.fillStyle = '#e8c832'; for (i = 200; i < 420; i += 50) x.fillRect(8, 1024 - i, 112, 5); }
    }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  P.stripMesh = function (s, kind) { var g = new T.PlaneGeometry(s.w, s.len); g.rotateX(-Math.PI / 2); var m = new T.Mesh(g, new T.MeshLambertMaterial({ map: runwayTex(s.len, s.w, kind, Math.round(P.wrapA(-s.ang) / Math.PI * 18 + 36) % 36 || 36), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; return m; };
  function lights(s) { // svetlá dráhy: body, v noci žiaria
    var p = [], c = [], i, n = Math.round(s.len / 45); function add(x, y, z, r, g, b) { p.push(x, y, z); c.push(r, g, b); }
    for (i = 0; i <= n; i++) { var z = -s.len / 2 + i / n * s.len; add(-s.w / 2 - 2, 1, z, 1, .9, .6); add(s.w / 2 + 2, 1, z, 1, .9, .6); }
    for (i = -3; i <= 3; i++) { add(i * s.w / 7, 1, s.len / 2 + 6, .2, 1, .3); add(i * s.w / 7, 1, -s.len / 2 - 6, .2, 1, .3); } for (i = 1; i < 9; i++) { add(0, 1.5, s.len / 2 + i * 32, 1, 1, 1); add(0, 1.5, -s.len / 2 - i * 32, 1, 1, 1); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return new T.Points(g, W.mLight);
  }
  P.stripLights = lights;

  function buildSite(s) {
    var o = new T.Group(), b = new BB(), r = P.rng(s.seed), i, y = 0, col = [0xe9e2d4, 0xd8c8b0, 0xcfd6da, 0xe6d2bc, 0xc9b9a6, 0xb8c2c8, 0xd9b59a]; o.position.set(s.x, s.h, s.z); o.rotation.y = s.ang; s.o = o;
    var grass = s.type === 'farma', rw = P.stripMesh(s, grass ? 'grass' : 'asphalt'); rw.position.y = .35; o.add(rw); // miestne osi: -z = smer dráhy, +x = normála
    var lt = lights(s); lt.position.y = .6; o.add(lt);
    // odbavovacia plocha na strane +x
    var ap = grass ? 0x8a7a58 : 0x6a6c70; b.flat(s.w / 2 + 75, .2, 0, 70, 260, 0, ap); b.flat(s.w / 2 + 20, .2, 70, 44, 18, 0, ap); b.flat(s.w / 2 + 20, .2, -70, 44, 18, 0, ap);
    var X = s.w / 2 + 130;
    if (s.type === 'mesto') { b.box(X, 0, 0, 34, 15, 150, 0, 0xdfe6ea, 0x8f979d, 0, 12); b.box(X - 12, 13, 0, 26, 7, 50, 0, 0x9fc4d8, 0xe4e8ea, 0, 8); for (i = -1; i <= 1; i++) b.box(X - 32, 3, i * 48, 30, 4, 5, 0, 0xe8eaec, 0xc0c6ca, 0, 0); }
    else b.box(X - 6, 0, 0, 16, 7, 40, 0, grass ? 0xa5543c : 0xe8dcc4, 0x9a4a36, 5, 12);
    // veža
    var tb = new P.Builder(), tz = 96, th = s.type === 'mesto' ? 34 : 17; tb.add(P.G.cyl, 0xe8e8e4, X, th / 2, tz, 0, 0, 0, 3.2, th, 3.2); tb.add(new T.CylinderGeometry(6, 4.4, 5, 10), 0x274a63, X, th + 2.4, tz); tb.add(P.G.cyl, 0xd8483a, X, th + 5.4, tz, 0, 0, 0, 6.6, 1, 6.6); tb.add(P.G.cyl6, 0xffffff, X, th + 10, tz, 0, 0, 0, .25, 9, .25);
    // hangáre
    for (i = 0; i < 2; i++) { var hc = [0x8fa6b4, 0xb4a88f, 0x9ab08e, 0xb8857a][r() * 4 | 0], hg = new T.CylinderGeometry(15, 15, 34, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2); tb.add(hg, hc, X + 6, 0, -96 - i * 44); tb.add(P.G.box, 0x3a4048, X - 11.2, 5, -96 - i * 44, 0, 0, 0, .4, 10, 18); }
    // veterný rukáv
    tb.add(P.G.cyl6, 0xdddddd, -s.w / 2 - 22, 4, s.len / 2 - 90, 0, 0, 0, .2, 8, .2); tb.add(new T.CylinderGeometry(.5, 1.1, 5, 8), 0xff6a1a, -s.w / 2 - 19.5, 7.6, s.len / 2 - 90, 0, 0, 1.4);
    var tm = new T.Mesh(tb.build(), P.mat.prop); tm.castShadow = true; o.add(tm);
    // mesto alebo dedina na strane -x
    var big = s.type === 'mesto', cx = -640, n = big ? 7 : 3, sp = big ? 58 : 46;
    if (big) { b.flat(cx, .15, 0, n * 2 * sp + 40, n * 2 * sp + 40, 0, 0x6d7466); for (i = -n; i <= n; i += 2) { b.flat(cx + i * sp + sp, .3, 0, 11, n * 2 * sp, 0, 0x55575c); b.flat(cx, .32, i * sp + sp, n * 2 * sp, 11, 0, 0x55575c); } }
    for (i = -n; i <= n; i++) for (var j = -n; j <= n; j++) {
      var d = Math.sqrt(i * i + j * j) / n; if (d > 1.05 || (big && ((i & 1) === 0 || (j & 1) === 0) && r() < .35) || (!big && r() < .35)) continue; var x = cx + i * sp + (r() - .5) * 8 - (big ? 0 : 0), z = j * sp + (r() - .5) * 8, q = r();
      if (big && d < .5 && q < .75) { var hh = 34 + r() * r() * 105 * (1 - d); b.box(x, 0, z, 22 + r() * 9, hh, 22 + r() * 9, 0, r() < .4 ? 0x9fb8c8 : r.pick(col), 0x5c6066, 0, 15); if (hh > 70) b.box(x, hh, z, 9, 8, 9, 0, 0x9aa0a6, 0x5c6066, 0, 0); }
      else if (big && d < .8) b.box(x, 0, z, 18 + r() * 14, 12 + r() * 16, 18 + r() * 8, r() < .5 ? 0 : 1.57, r.pick(col), 0x8a5a48, r() < .4 ? 5 : 0, 14);
      else b.box(x, 0, z, 13 + r() * 5, 6 + r() * 3, 10 + r() * 3, r() * 3, r.pick(col), r.pick([0xa5452f, 0x8a4030, 0x6a4a40, 0x50586a]), 5, 13);
    }
    if (!big) { b.box(cx + 10, 0, 0, 9, 17, 9, 0, 0xf2ece0, 0x8a4030, 0, 14); b.box(cx + 10, 0, 16, 11, 9, 24, 1.57, 0xf2ece0, 0x8a4030, 6, 14); tb = new P.Builder(); tb.add(new T.ConeGeometry(6.6, 13, 4), 0x5a4a50, cx + 10, 23.5, 0, 0, Math.PI / 4, 0); o.add(new T.Mesh(tb.build(), P.mat.prop)); }
    var bm2 = new T.Mesh(b.build(), P.mat.bld); bm2.castShadow = bm2.receiveShadow = true; o.add(bm2);
    // odstavené lietadlá
    if (P.planeModel) for (i = 0; i < (big ? 3 : 1); i++) { var sp2 = P.SPECS[big ? [3, 6, 5][i] : [0, 2][r() * 2 | 0]], pm = P.planeModel(sp2, r.pick(P.PAINTS)); pm.position.set(s.w / 2 + 84, sp2.gh + .3, big ? 90 - i * 50 - 10 : 30); if (big) pm.position.z = [100, 30, -60][i]; pm.rotation.y = -Math.PI / 2; o.add(pm); }
    W.root.add(o); buildLandmark(s);
  }
  P.LM = {
    hrad: { a: 'hrad', e: '🏰' }, majak: { a: 'maják', e: '🗼' }, veterniky: { a: 'veterné mlyny', e: '🌬️' }, pyramida: { a: 'pyramídy', e: '🔺' }, sopka: { a: 'sopku', e: '🌋' }, kolo: { a: 'ruské kolo', e: '🎡' }, dino: { a: 'sochu dinosaura', e: '🦕' }, raketa: { a: 'vesmírnu raketu', e: '🚀' }, balony: { a: 'teplovzdušné balóny', e: '🎈' }, plosina: { a: 'ropnú plošinu', e: '🛢️' }, plachetnica: { a: 'veľkú plachetnicu', e: '⛵' }
  };
  W.lmType = function (s) { var l = s.lm; if (l.type) return l.type; l.h = W.H(l.x, l.z); var L1 = l.h < -2 ? ['majak', 'plosina', 'plachetnica', 'majak'] : s.bio === 4 ? ['pyramida', 'raketa', 'pyramida', 'balony'] : l.h > 130 ? ['hrad', 'sopka', 'hrad'] : ['kolo', 'veterniky', 'dino', 'hrad', 'balony', 'raketa', 'sopka']; l.type = L1[l.seed % L1.length]; l.top = l.type === 'balony' ? 130 : l.type === 'sopka' ? 230 : 35; l.h = Math.max(0, l.h); return l.type; };
  function buildLandmark(s) {
    var l = s.lm, ty = W.lmType(s), o = new T.Group(), b = new P.Builder(), bb = new BB(), G = P.G, i, a, r = P.rng(l.seed); o.position.set(l.x, l.h, l.z); l.o = o; l.spin = [];
    var st = 0xb9b0a0;
    if (ty === 'hrad') { for (i = 0; i < 4; i++) { a = i * Math.PI / 2 + .78; var x = Math.cos(a) * 42, z = Math.sin(a) * 42; b.add(G.cyl, st, x, 12, z, 0, 0, 0, 7, 52, 7); b.add(G.cone, 0x8a3a30, x, 46, z, 0, 0, 0, 9.5, 17, 9.5); bb.box(Math.cos(a + .785) * 30, -14, Math.sin(a + .785) * 30, 60, 38, 6, -a - .785 + Math.PI / 2, st, 0x8f887a, 0, 0); } bb.box(0, -14, 0, 30, 58, 24, .3, 0xc9c0ae, 0x7a3a34, 12, 16); b.add(G.cyl, st, 14, 30, 8, 0, 0, 0, 8, 88, 8); b.add(G.cone, 0x8a3a30, 14, 85, 8, 0, 0, 0, 11, 24, 11); b.add(G.box, 0xe83a30, 19, 101, 8, 0, 0, 0, 9, 5, .3); }
    else if (ty === 'majak') { b.add(P.rockGeo(l.seed, 2), 0x6a665e, 0, -3, 0, 0, 0, 0, 34, 14, 30); for (i = 0; i < 5; i++) b.add(new T.CylinderGeometry(6.4 - i * .6, 7 - i * .6, 9, 14), i % 2 ? 0xffffff : 0xd8342c, 0, 13 + i * 9, 0); b.add(G.cyl, 0x223040, 0, 55, 0, 0, 0, 0, 3.6, 6, 3.6); b.add(G.cone, 0xd8342c, 0, 61, 0, 0, 0, 0, 5, 6, 5); bb.box(16, 6, 6, 14, 8, 10, .4, 0xf0ece0, 0xb04a34, 5, 13); l.lamp = 55; }
    else if (ty === 'plosina') { for (i = 0; i < 4; i++) b.add(G.cyl, 0xe8a42a, (i % 2 - .5) * 44, 5, ((i >> 1) - .5) * 44, 0, 0, 0, 3, 50, 3); bb.box(0, 26, 0, 62, 8, 62, 0, 0xb8bec4, 0x7a8086, 0, 14); bb.box(-14, 34, 10, 22, 16, 30, 0, 0xe4e6e4, 0x9aa0a6, 0, 13); b.add(new T.CylinderGeometry(2, 9, 52, 4), 0xd8483a, 16, 60, -12); b.add(G.cyl6, 0x55585c, 34, 48, 26, 0, 0, -.9, 1, 34, 1); l.flame = [48, 60, 26]; }
    else if (ty === 'plachetnica') { b.add(new T.SphereGeometry(1, 16, 8, 0, 6.3, 1.4, 1.75), 0x6a3f22, 0, 7, 0, 0, 0, 0, 9, 13, 36); for (i = 0; i < 3; i++) { b.add(G.cyl6, 0x7a5a3a, 0, 30, -20 + i * 20, 0, 0, 0, .7, 50, .7); for (a = 0; a < 3; a++) b.add(new T.CylinderGeometry(13 - a * 2.6, 14 - a * 2.6, 11, 10, 1, true, -.9, 1.8), 0xf4ecd8, 0, 18 + a * 13, -32 + i * 20 + a * 1.6); } b.add(G.box, 0x111418, 0, 58, 21, 0, 0, 0, .3, 5, 9); }
    else if (ty === 'pyramida') [[0, 0, 74, 88], [96, 50, 48, 58], [-70, 90, 32, 40]].forEach(function (q) { var g = new T.ConeGeometry(1, 1, 4, 14); b.add(g, 0xd9b36c, q[0], q[3] / 2 - 6, q[1], 0, .78, 0, q[2], q[3], q[2]); });
    else if (ty === 'sopka') { var c = new T.CylinderGeometry(38, 250, 260, 40, 14, true), p = c.attributes.position, nn = P.makeNoise(l.seed); for (i = 0; i < p.count; i++) { var k = 1 + .22 * nn(p.getX(i) / 50, p.getZ(i) / 50 + p.getY(i) / 90) + .1 * nn(p.getX(i) / 17, p.getZ(i) / 17); var yy = (p.getY(i) + 130) / 260, sq = .55 + .45 * (1 - yy) * (1 - yy) + (yy > .97 ? .25 : 0); p.setX(i, p.getX(i) * k * (yy > .02 ? sq + .1 : 1)); p.setZ(i, p.getZ(i) * k * (yy > .02 ? sq + .1 : 1)); } c.computeVertexNormals(); b.add(c, 0x4a4038, 0, 95, 0); var gl = new P.Builder(); gl.add(new T.CircleGeometry(30, 20), 0xff7a20, 0, 205, 0, -Math.PI / 2); o.add(new T.Mesh(gl.build(), P.mat.glow)); l.smoke = 225; }
    else if (ty === 'kolo') { var wh = new P.Builder(); wh.add(new T.TorusGeometry(36, .8, 6, 40), 0xf4f4f4); wh.add(new T.TorusGeometry(31, .5, 6, 40), 0xf4f4f4); for (i = 0; i < 16; i++) { a = i * Math.PI / 8; if (i < 8) wh.add(G.box, 0xe8e8e8, 0, 0, 0, 0, 0, a, 72, .5, .5); wh.add(G.sphL, [0xe8483a, 0xf6c22e, 0x3aa0e8, 0x4cba56][i % 4], Math.cos(a) * 36, Math.sin(a) * 36, 0, 0, 0, 0, 3.4); } var wm = new T.Mesh(wh.build(), P.mat.prop); wm.position.y = 44; o.add(wm); l.spin.push([wm, 'z', .12]);[-1, 1].forEach(function (s) { b.add(G.box, 0x3a6ea8, s * 9, 20, -4, 0, 0, s * .22, 1.6, 48, 1.6); b.add(G.box, 0x3a6ea8, s * 9, 20, 4, 0, 0, s * .22, 1.6, 48, 1.6); }); for (i = 0; i < 5; i++) { var tx = 52 + i % 2 * 26, tz = -40 + i * 22; b.add(G.cyl, i % 2 ? 0xffffff : 0xe8483a, tx, 3, tz, 0, 0, 0, 8, 7, 8); b.add(G.cone, i % 2 ? 0x3aa0e8 : 0xf6c22e, tx, 10, tz, 0, 0, 0, 10, 7, 10); } }
    else if (ty === 'veterniky') for (i = 0; i < 4; i++) { var vx = (i % 2) * 120 - 60, vz = (i >> 1) * 130 - 65, vy = W.H(l.x + vx, l.z + vz) - l.h; b.add(new T.CylinderGeometry(1.4, 2.6, 78, 10), 0xf4f6f8, vx, vy + 37, vz); b.add(G.box, 0xf4f6f8, vx, vy + 76, vz, 0, 0, 0, 3.4, 3.4, 9); var ro = new P.Builder(); for (a = 0; a < 3; a++) ro.add(G.box, 0xffffff, Math.sin(a * 2.094) * 17, Math.cos(a * 2.094) * 17, 0, 0, 0, -a * 2.094, 2.2, 34, .5); var rm = new T.Mesh(ro.build(), P.mat.prop); rm.position.set(vx, vy + 76, vz + 5.4); o.add(rm); l.spin.push([rm, 'z', 1.3 + r()]); }
    else if (ty === 'dino') { var dc = 0x5c8a4a; b.add(G.box, 0x9a948a, 0, 1, 0, 0, 0, 0, 40, 6, 70); b.add(G.sphH, dc, 0, 26, 0, 0, 0, 0, 11, 12, 19); [[-6, -10], [6, -10], [-6, 10], [6, 10]].forEach(function (q) { b.add(G.cyl, dc, q[0], 12, q[1], 0, 0, 0, 3.6, 22, 3.6); }); for (i = 0; i < 9; i++) { b.add(G.sph, dc, 0, 32 + i * 4.6, -14 - i * 2.4 + i * i * .1, 0, 0, 0, 6 - i * .4, 5.5 - i * .3, 6 - i * .4); b.add(G.sph, dc, 0, 25 - i * 2.4, 17 + i * 4.6, 0, 0, 0, 7 - i * .7, 6.4 - i * .62, 6); } b.add(G.sph, dc, 0, 74, -34, .2, 0, 0, 4, 3.6, 7.4); b.add(G.sphL, 0x111111, 3.3, 76, -36, 0, 0, 0, .9); b.add(G.sphL, 0x111111, -3.3, 76, -36, 0, 0, 0, .9); }
    else if (ty === 'raketa') { b.add(G.box, 0x8a8d90, 0, 1, 0, 0, 0, 0, 70, 5, 70); b.add(G.cyl, 0xf6f6f4, 0, 42, 0, 0, 0, 0, 6.5, 74, 6.5); b.add(new T.CylinderGeometry(.5, 6.5, 17, 14), 0xd8342c, 0, 87, 0);[-1, 1].forEach(function (s) { b.add(G.cyl, 0xe87a2a, s * 9.6, 30, 0, 0, 0, 0, 3.2, 50, 3.2); b.add(G.cone, 0xf6f6f4, s * 9.6, 59, 0, 0, 0, 0, 3.2, 9, 3.2); }); b.add(G.cyl, 0x222428, 0, 55, 0, 0, 0, 0, 6.6, 3, 6.6); b.add(G.box, 0xc8382c, 24, 46, 0, 0, 0, 0, 7, 92, 7); for (i = 0; i < 4; i++) b.add(G.box, 0xc8382c, 15, 25 + i * 18, 0, 0, 0, 0, 14, 1.6, 2); }
    else if (ty === 'balony') for (i = 0; i < 6; i++) { var bl = new P.Builder(), c1 = [0xe8483a, 0xf6c22e, 0x3a8ee0, 0x55b84a, 0xb04ac8, 0xf08a2a][i], c2 = [0xffffff, 0xe8483a, 0xf6c22e, 0xffffff, 0xf6c22e, 0x3a5ae0][i]; for (a = 0; a < 12; a++) { bl.add(new T.SphereGeometry(1, 3, 10, a * Math.PI / 6, Math.PI / 6, 0, 2.2), a % 2 ? c1 : c2, 0, 12, 0, 0, 0, 0, 12, 14, 12); bl.add(new T.CylinderGeometry(9.7, 2.4, 9, 2, 1, true, a * Math.PI / 6, Math.PI / 6), a % 2 ? c1 : c2, 0, -.6, 0); } bl.add(G.box, 0x7a5230, 0, -10, 0, 0, 0, 0, 3.4, 3, 3.4); var bo = new T.Mesh(bl.build(), P.mat.paint); bo.position.set((r() - .5) * 260, 60 + r() * 130, (r() - .5) * 260); o.add(bo); l.spin.push([bo, 'y', .05]); (l.bal = l.bal || []).push([bo, bo.position.y, r() * 6]); }
    if (b.v) { var m = new T.Mesh(b.build(), ty === 'plachetnica' ? P.mat.paint : P.mat.prop); m.castShadow = true; o.add(m); } if (bb.v) { m = new T.Mesh(bb.build(), P.mat.bld); m.castShadow = true; o.add(m); }
    o.rotation.y = ['majak', 'balony', 'veterniky', 'sopka'].indexOf(ty) >= 0 ? 0 : r() * 6; W.root.add(o);
  }
  function dropO(o) { W.root.remove(o); o.traverse(function (m) { if (m.geometry && !m.geometry.keep) m.geometry.dispose(); if (m.material && m.material.map && m.isMesh && !m.material.keep && m.material !== P.mat.bld) { m.material.map.dispose(); m.material.dispose(); } }); }
  W.sitesUpdate = function (x, z) { for (var k in W.sites) { var s = W.sites[k], d = Math.max(Math.abs(s.x - x), Math.abs(s.z - z)); if (s.o && d > 8200) { dropO(s.o); dropO(s.lm.o); s.o = s.lm.o = null; } } W.sq = []; var i = Math.round(x / CS), j = Math.round(z / CS); for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) { s = W.site(i + a, j + b); if (!s.o && Math.hypot(s.x - x, s.z - z) < 6900) W.sq.push(s); } W.sq.sort(function (a, b) { return Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z); }); };

  /* ---------- oblaky ---------- */
  function Clouds() {
    var N = 70, PF = 7, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), n = N * PF, off = new Float32Array(n * 4), sh = new Float32Array(n * 2), self = this; this.C = []; this.n = N;
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('off', new T.InstancedBufferAttribute(off, 4)); g.setAttribute('sh', new T.InstancedBufferAttribute(sh, 2)); g.instanceCount = n;
    var u = this.u = { tx: { value: P.puffTex() }, lit: { value: new T.Color(1, 1, 1) }, dark: { value: new T.Color(.6, .65, .75) }, fc: P.U.fogC, dens: { value: .0003 }, op: { value: .8 } };
    var m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'attribute vec4 off;attribute vec2 sh;varying vec2 v;varying vec3 s;uniform float dens;void main(){v=uv;vec4 p=modelViewMatrix*vec4(off.xyz,1.);float d=length(p.xyz);float a=sh.y*6.28;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));p.xy+=r*position.xy*off.w*vec2(1.,.78);float q=d*dens*.8;s=vec3(sh.x+position.y*.0+(r*position.xy).y*.5,1.-exp(-q*q*(.25+q)),smoothstep(25.,190.,d));gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D tx;uniform vec3 lit,dark,fc;uniform float op;varying vec2 v;varying vec3 s;void main(){vec4 t=texture2D(tx,v);vec3 c=mix(dark,lit,clamp(s.x+(t.r-.9)*.8,0.,1.));gl_FragColor=vec4(mix(c,fc,s.y*.92),t.a*op*s.z);}' });
    this.o = new T.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 4;
    this.place = function (i, x, z, first, cam) { var a = Math.random() * 6.28, R = first ? 500 + Math.random() * 5200 : 5000 + Math.random() * 700, c = self.C[i] || (self.C[i] = { q: [] }); c.x = x + Math.cos(a) * R; c.z = z + Math.sin(a) * R; c.y = self.base + Math.random() * self.th; c.s = 120 + Math.random() * 190; for (var k = 0; k < PF; k++) c.q[k] = [(Math.random() - .5) * c.s * 1.9, (Math.random() - .25) * c.s * .42 * (k ? 1 : .5), (Math.random() - .5) * c.s * 1.3, c.s * (.75 + Math.random() * .7), Math.random()]; };
    this.base = 420; this.th = 260; this.wind = 5; this.count = N;
    this.reset = function (x, z) { for (var i = 0; i < N; i++) self.place(i, x, z, true); };
    var tick = 0, ord = [];
    this.update = function (dt, cam) {
      var x = cam.x, z = cam.z, i, k; for (i = 0; i < N; i++) { var c = self.C[i]; c.x += self.wind * dt; if ((c.x - x) * (c.x - x) + (c.z - z) * (c.z - z) > 3.4e7) self.place(i, x, z); c.d = (c.x - x) * (c.x - x) + (c.z - z) * (c.z - z) + (c.y - cam.y) * (c.y - cam.y); }
      if (!ord.length) for (i = 0; i < N; i++) ord.push(i); ord.sort(function (a, b) { return self.C[b].d - self.C[a].d; }); var o = 0, skip = N - self.count;
      for (i = 0; i < N; i++) { c = self.C[ord[i]]; if (ord[i] < skip) continue; for (k = 0; k < PF; k++, o++) { var q = c.q[k]; off[o * 4] = c.x + q[0]; off[o * 4 + 1] = c.y + q[1]; off[o * 4 + 2] = c.z + q[2]; off[o * 4 + 3] = q[3]; sh[o * 2] = P.clamp(.5 + q[1] / c.s * 1.1, .1, 1); sh[o * 2 + 1] = q[4]; } }
      g.instanceCount = o; g.attributes.off.needsUpdate = g.attributes.sh.needsUpdate = true;
    };
  }

  /* ---------- denná doba a počasie ---------- */
  var TOD = {
    den: { top: 0x2766b4, mid: 0x5f9cd8, hor: 0xc4dbea, sun: 0xfff0d8, si: 2.2, amb: 0xa8c4e4, gr: 0x7a7458, ai: .95, el: .85, st: 0, cl: 0xffffff, cd: 0x9fb0c8, ex: 1 },
    rano: { top: 0x3f6cae, mid: 0x9fb4d0, hor: 0xf6d3b0, sun: 0xffcf98, si: 2.2, amb: 0xb4bcd8, gr: 0x7a6650, ai: .8, el: .3, st: 0, cl: 0xfff0e0, cd: 0xa898b0, ex: 1 },
    vecer: { top: 0x32406e, mid: 0xa26a78, hor: 0xf7a560, sun: 0xff9c50, si: 2.3, amb: 0x9c90b8, gr: 0x6a5048, ai: .72, el: .17, st: .15, cl: 0xffc9a0, cd: 0x7c6484, ex: 1 },
    noc: { top: 0x050a1c, mid: 0x0d1936, hor: 0x1e3050, sun: 0x9db8ee, si: .55, amb: 0x4a64a0, gr: 0x1c2434, ai: .55, el: .7, st: 1, cl: 0x33425e, cd: 0x141c30, ex: 1 }
  };
  W.env = function (tod, wx) { // wx: jasno, oblacno, dazd, burka, hmla, sneh
    var E = TOD[tod], gray = { jasno: 0, oblacno: .3, dazd: .75, burka: .92, hmla: .7, sneh: .7 }[wx] || 0, dk = { dazd: .72, burka: .5, hmla: .95, sneh: .95 }[wx] || 1, u = W.sky.userData.u; W.tod = tod; W.wx = wx;
    function c(h, gc) { var a = new T.Color(h), l = a.r * .3 + a.g * .55 + a.b * .15, g = new T.Color(l * .96 * dk, l * dk, l * 1.05 * dk); return a.lerp(g, gray * gc); }
    var hor = c(E.hor, 1); u.top.value.copy(c(E.top, 1)).lerp(hor, gray * .55); u.mid.value.copy(c(E.mid, 1)).lerp(hor, gray * .7); u.hor.value.copy(hor); u.sunC.value.set(E.sun).multiplyScalar(1 - gray); u.stars.value = E.st * (1 - gray); u.cloud.value = wx === 'jasno' ? .3 : .8; u.sunS.value = tod === 'noc' ? .4 : 1; u.aur.value = tod === 'noc' && W.temp(P.cam.position.x, P.cam.position.z) < -.2 ? .8 : 0;
    P.U.fogC.value.copy(hor); W.scene.fog.color.copy(hor); var R = (W.quality ? 5300 : 3750) * ({ hmla: .3, dazd: .62, burka: .55, sneh: .5 }[wx] || 1); W.scene.fog.density = 1.18 / R; W.clouds.u.dens.value = P.PA.u.dens.value = P.PG.u.dens.value = 1.18 / R;
    var az = 2.3; P.U.sunDir.value.set(Math.sin(az) * Math.cos(E.el), Math.sin(E.el), Math.cos(az) * Math.cos(E.el)); P.U.sunCol.value.copy(P.col(E.sun)).multiplyScalar((1 - gray) * (tod === 'noc' ? .3 : 1)); P.U.sky.value.copy(P.col(E.mid)).multiplyScalar(dk); P.U.rim.value = tod === 'noc' ? .1 : .3;
    W.sun.color.copy(P.col(E.sun)); W.sun.intensity = E.si * (1 - gray * .82); W.hemi.color.copy(P.col(E.amb)); W.hemi.groundColor.copy(P.col(E.gr)); W.hemi.intensity = E.ai * (1 + gray * .5) * (wx === 'burka' ? .75 : 1); W.hemi0 = W.hemi.intensity;
    W.clouds.u.lit.value.copy(c(E.cl, 1)); W.clouds.u.dark.value.copy(c(E.cd, 1)).multiplyScalar(wx === 'burka' ? .75 : 1); W.clouds.count = { jasno: 26, oblacno: 56, dazd: 70, burka: 70, hmla: 8, sneh: 50 }[wx] * (W.quality ? 1 : .55) | 0; W.clouds.u.op.value = wx === 'burka' ? .92 : .8; W.clouds.base = wx === 'burka' ? 470 : 430;
    P.U.shade.value = gray > .5 ? 0 : wx === 'oblacno' ? .55 : .35; P.mat.bld.emissiveIntensity = tod === 'noc' ? 1.1 : tod === 'vecer' ? .5 : gray > .8 ? .4 : 0; W.mLight.opacity = tod === 'noc' || tod === 'vecer' || gray > .6 ? 1 : .0; W.mLight.visible = W.mLight.opacity > 0;
    P.U.wave.value = wx === 'burka' ? 2 : wx === 'dazd' ? 1.4 : 1; W.rainOn = wx === 'dazd' || wx === 'burka' ? 1 : wx === 'sneh' ? 2 : 0; var M = W.rain.material; M.opacity = W.rainOn === 2 ? .85 : .34; W.rain.visible = !!W.rainOn; W.boltT = 3;
  };
  function mkRain() { var n = 700, p = new Float32Array(n * 6), r = P.rng(2); for (var i = 0; i < n; i++) { p[i * 6] = p[i * 6 + 3] = (r() - .5) * 80; p[i * 6 + 1] = (r() - .5) * 60; p[i * 6 + 4] = p[i * 6 + 1] + 1; p[i * 6 + 2] = p[i * 6 + 5] = (r() - .5) * 80; } var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); var o = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xdfe8f4, transparent: true, opacity: .35, fog: false, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 7; return o; }
  var bolt = null, flash = 0;
  W.bolt = function (x, y, z) { // blesk z oblaku na zem
    var p = [], r = Math.random, bx = x, bz = z, g = W.G(x, z), n = 12, L1 = [[x, y, z]]; for (var i = 1; i <= n; i++) { bx += (r() - .5) * 46; bz += (r() - .5) * 46; L1.push([bx, y + (g - y) * i / n, bz]); }
    for (i = 0; i < n; i++) for (var k = -1; k <= 1; k++) p.push(L1[i][0] + k * 1.2, L1[i][1], L1[i][2], L1[i + 1][0] + k * 1.2, L1[i + 1][1], L1[i + 1][2]);
    if (bolt) { W.scene.remove(bolt); bolt.geometry.dispose(); } var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(p, 3)); bolt = new T.LineSegments(ge, new T.LineBasicMaterial({ color: 0xf2f0ff, fog: false, transparent: true })); bolt.frustumCulled = false; bolt.t = .35; W.scene.add(bolt); flash = 1;
    var d = Math.hypot(x - P.cam.position.x, z - P.cam.position.z); setTimeout(function () { P.A.thunder(P.clamp(1.2 - d / 3500, .25, 1)); }, Math.min(1800, d * .8));
  };

  W.init = function (scene, seed) {
    W.scene = scene; W.root = new T.Group(); scene.add(W.root); scene.fog = new T.FogExp2(0xffffff, .0003);
    n1 = P.makeNoise(seed * 31 + 7); n2 = P.makeNoise(seed * 17 + 3); n3 = P.makeNoise(seed * 53 + 11); W.seed = seed * 7919 | 0; t00 = n3(.37, .81);
    TG = treeGeos(); TG.forEach(function (g) { g.keep = true; }); W.TG = TG;
    W.mLight = new T.PointsMaterial({ vertexColors: true, size: 5, map: P.mat.shadow.map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: true });
    W.sky = P.makeSky(); scene.add(W.sky); W.water = new T.Mesh(new T.CircleGeometry(9500, 40).rotateX(-Math.PI / 2), P.mat.water); W.water.renderOrder = -1; W.water.frustumCulled = false; scene.add(W.water);
    W.sun = new T.DirectionalLight(0xffffff, 2); scene.add(W.sun, W.sun.target); W.hemi = new T.HemisphereLight(0xffffff, 0x888888, .7); scene.add(W.hemi);
    W.sun.castShadow = true; var c = W.sun.shadow.camera; c.left = c.bottom = -130; c.right = c.top = 130; c.near = 10; c.far = 900; W.sun.shadow.mapSize.set(2048, 2048); W.sun.shadow.bias = -.0008; W.sun.shadow.normalBias = .4;
    W.clouds = new Clouds(); scene.add(W.clouds.o); W.rain = mkRain(); scene.add(W.rain); P.PA = new P.Parts(520, false); P.PG = new P.Parts(260, true); scene.add(P.PA.o, P.PG.o);
  };
  W.reset = function (x, z) { W.clouds.reset(x, z); P.PA.clear(); P.PG.clear(); };
  W.update = function (dt, cam, focus, vel) {
    P.U.time.value += dt; var p = cam.position, t = P.U.time.value; W.water.position.set(p.x, 0, p.z); P.U.cam.value.copy(p); W.sky.position.copy(p);
    W.sun.target.position.copy(focus); W.sun.position.copy(focus).addScaledVector(P.U.sunDir.value, 450); W.clouds.update(dt, p); P.PA.update(dt); P.PG.update(dt);
    if (W.sq && W.sq.length) { var s = W.sq.shift(); if (!s.o) buildSite(s); }
    for (var k in W.sites) { s = W.sites[k]; var l = s.lm; if (!l.o || !s.o) continue; if (Math.abs(l.x - p.x) > 5000 || Math.abs(l.z - p.z) > 5000) continue; l.spin.forEach(function (q) { q[0].rotation[q[1]] += q[2] * dt; }); if (l.bal) l.bal.forEach(function (b) { b[0].position.y = b[1] + Math.sin(t * .25 + b[2]) * 9; }); if (l.smoke && Math.random() < dt * 5) P.PA.add(l.x, l.h + l.smoke, l.z, 5, 16, 0, 9, 40, 170, .33, .31, .32, .6); if (l.flame && Math.random() < dt * 14) P.PG.add(l.x + (Math.random() - .5) * 3, l.h + 62, l.z + 40, 3, 9, 0, .9, 9, 3, 1, .5, .15, .9); if (l.lamp && W.mLight.visible && Math.random() < dt * 20) P.PG.add(l.x + Math.sin(t) * 4, l.h + l.lamp, l.z + Math.cos(t) * 4, 0, 0, 0, .25, 26, 40, 1, .95, .7, .5 + .5 * Math.sin(t * 2)); }
    if (W.rainOn) { var a = W.rain.geometry.attributes.position.array, v = W.rainOn === 2 ? 7 : 34, ln = W.rainOn === 2 ? .12 : 1.5; W.rain.position.copy(p); var vx = vel.x, vy = vel.y, vz = vel.z, rx = -vx, ry = -v - vy, rz = -vz; for (var i = 0; i < a.length; i += 6) { var x = a[i] + rx * dt, y = a[i + 1] + ry * dt, z = a[i + 2] + rz * dt; x = ((x + 40) % 80 + 80) % 80 - 40; y = ((y + 30) % 60 + 60) % 60 - 30; z = ((z + 40) % 80 + 80) % 80 - 40; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = x - rx * .022 * ln; a[i + 4] = y - ry * .022 * ln + (W.rainOn === 2 ? .08 : 0); a[i + 5] = z - rz * .022 * ln; } W.rain.geometry.attributes.position.needsUpdate = true; }
    if (W.wx === 'burka' && (W.boltT -= dt) < 0) { W.boltT = 2.5 + Math.random() * 6; var A = Math.random() * 6.28, R = 900 + Math.random() * 1800; W.bolt(p.x + Math.cos(A) * R, 480, p.z + Math.sin(A) * R); }
    if (flash > 0) flash = Math.max(0, flash - dt * 3.2); W.hemi.intensity = W.hemi0 * (1 + flash * 2.2); if (bolt) { bolt.t -= dt; bolt.material.opacity = Math.random() < .3 ? .4 : 1; if (bolt.t < 0) { W.scene.remove(bolt); bolt.geometry.dispose(); bolt = null; } }
  };
})();
