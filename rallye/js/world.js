'use strict';
/* ===== Rallye Tatry – trať, terén, les a výbava okolia ===== */

R.TRACKS = [
  { id: 'les', name: 'Lesná', season: 'summer', seed: 7, amp: 22, rad: 250, jumps: 3, mu: 1.0, laps: 3, skill: 0.86 },
  { id: 'hory', name: 'Horská', season: 'autumn', seed: 19, amp: 46, rad: 265, jumps: 4, mu: 0.97, laps: 3, skill: 0.9 },
  { id: 'zima', name: 'Zimná', season: 'winter', seed: 33, amp: 26, rad: 245, jumps: 3, mu: 0.66, laps: 3, skill: 0.92 },
  { id: 'noc', name: 'Nočná', season: 'night', seed: 48, amp: 30, rad: 255, jumps: 4, mu: 0.98, laps: 3, skill: 0.95 }
];

R.HW = 4.6;          // polovica šírky cesty
R.HS = 600;          // polovica veľkosti sveta
R.CELL = 2;          // mriežka výšok
R.DS = 2;            // vzdialenosť bodov trate

/* ---------- textúry kreslené na plátne ---------- */
R.tex = {};
R.canvasTex = function (w, h, draw, rep) {
  var c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = R.maxAniso || 4;
  t.userData = { canvas: c };
  return t;
};
function speckle(g, w, h, n, cols, smin, smax, rnd) {
  for (var i = 0; i < n; i++) {
    g.fillStyle = cols[(rnd() * cols.length) | 0];
    var s = smin + rnd() * (smax - smin);
    g.globalAlpha = 0.25 + rnd() * 0.6;
    g.fillRect(rnd() * w, rnd() * h, s, s * (0.6 + rnd() * 0.8));
  }
  g.globalAlpha = 1;
}
R.roadTex = function (season) {
  var rnd = R.rng(99);
  return R.canvasTex(256, 512, function (g, w, h) {
    var base = season === 'winter' ? '#8a95a5' : season === 'autumn' ? '#9a8566' : '#a09078';
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (season === 'winter') {
      speckle(g, w, h, 5000, ['#a9b2bf', '#69737f', '#c4ccd6', '#5c6673'], 1, 3, rnd);
      // ujazdené stopy – sivý ľad
      [0.27, 0.42, 0.58, 0.73].forEach(function (u) {
        var gr = g.createLinearGradient(u * w - 18, 0, u * w + 18, 0);
        gr.addColorStop(0, 'rgba(100,112,132,0)'); gr.addColorStop(0.5, 'rgba(84,98,122,0.85)'); gr.addColorStop(1, 'rgba(100,112,132,0)');
        g.fillStyle = gr; g.fillRect(u * w - 18, 0, 36, h);
      });
      speckle(g, w, h, 1500, ['#e8edf3', '#ffffff'], 1, 3, rnd);
    } else {
      speckle(g, w, h, 9000, ['#857a69', '#b8ad98', '#706655', '#c6bca6', '#93887a', '#5e564a'], 1, 4, rnd);
      [0.28, 0.42, 0.58, 0.72].forEach(function (u) {
        var gr = g.createLinearGradient(u * w - 16, 0, u * w + 16, 0);
        gr.addColorStop(0, 'rgba(70,62,52,0)'); gr.addColorStop(0.5, 'rgba(70,62,52,0.55)'); gr.addColorStop(1, 'rgba(70,62,52,0)');
        g.fillStyle = gr; g.fillRect(u * w - 16, 0, 32, h);
      });
      speckle(g, w, h, 1500, ['#c9bfa9', '#3e372f'], 2, 6, rnd);
      // okraje – tráva prerastá
      var eg = g.createLinearGradient(0, 0, 12, 0);
      var gc = season === 'autumn' ? '110,95,55' : '72,92,48';
      eg.addColorStop(0, 'rgba(' + gc + ',0.9)'); eg.addColorStop(1, 'rgba(' + gc + ',0)');
      g.fillStyle = eg; g.fillRect(0, 0, 12, h);
      eg = g.createLinearGradient(w, 0, w - 12, 0);
      eg.addColorStop(0, 'rgba(' + gc + ',0.9)'); eg.addColorStop(1, 'rgba(' + gc + ',0)');
      g.fillStyle = eg; g.fillRect(w - 12, 0, 12, h);
      if (season === 'autumn') speckle(g, w, h, 500, ['#c8762a', '#a8461c', '#d9a531', '#7a3a18'], 3, 7, rnd);
    }
  }, true);
};
R.detailTex = function () {
  var rnd = R.rng(5);
  return R.canvasTex(256, 256, function (g, w, h) {
    g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 6000, ['#ececec', '#c0c0c0', '#b4b4b4', '#e2e2e2', '#a8a8a8'], 1, 4, rnd);
    for (var i = 0; i < 400; i++) { // stebielka
      g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(90,90,90,0.35)';
      var x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y - 3 - rnd() * 6); g.stroke();
    }
  }, true);
};

/* ---------- pomocné: zlúčenie geometrií s farbami vrcholov ---------- */
R.colorGeo = function (geo, col, jitter, rnd, fn) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  var p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3), tc = new THREE.Color();
  for (var i = 0; i < p.count; i++) {
    tc.copy(col);
    if (fn) fn(tc, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    var j = jitter ? 1 + (rnd() - 0.5) * jitter : 1;
    c[i * 3] = tc.r * j; c[i * 3 + 1] = tc.g * j; c[i * 3 + 2] = tc.b * j;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  return geo;
};
R.mergeGeos = function (list) {
  var total = 0; list.forEach(function (g) { total += g.attributes.position.count; });
  var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3), o = 0;
  list.forEach(function (g) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  });
  var m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  m.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return m;
};

/* ---------- stavba sveta ---------- */
R.buildWorld = function (def, scene, renderer) {
  var W = { def: def, season: def.season };
  var HW = R.HW, HS = R.HS, CELL = R.CELL, G = Math.round(HS * 2 / CELL) + 1;
  var noise = R.makeNoise(def.seed * 31 + 7), noise2 = R.makeNoise(def.seed * 17 + 3);
  W.noise = noise;
  var night = def.season === 'night', winter = def.season === 'winter', autumn = def.season === 'autumn';

  function H0(x, z) {
    var h = def.amp * noise.fbm(x / 280, z / 280, 5) + def.amp * 0.18 * noise2.fbm(x / 55, z / 55, 3);
    var r = Math.sqrt(x * x + z * z);
    h += Math.max(0, r - 420) * 0.55 * (0.6 + 0.4 * noise2(x / 90, z / 90));
    return h;
  }

  /* --- 1. stredová čiara trate (uzavretá slučka) --- */
  var S = null, attempt = 0;
  while (!S && attempt < 200) { S = makeLoop(def.seed * 101 + attempt * 7919); attempt++; }
  function makeLoop(seed) {
    var rnd = R.rng(seed), K = 11 + ((rnd() * 5) | 0), cp = [];
    for (var k = 0; k < K; k++) {
      var th = (k + (rnd() - 0.5) * 0.55) / K * Math.PI * 2;
      var rr = def.rad * (0.5 + 0.5 * rnd());
      cp.push([Math.cos(th) * rr, Math.sin(th) * rr * 0.92]);
    }
    var dense = [];
    for (var k2 = 0; k2 < K; k2++) {
      var p0 = cp[(k2 - 1 + K) % K], p1 = cp[k2], p2 = cp[(k2 + 1) % K], p3 = cp[(k2 + 2) % K];
      for (var u = 0; u < 1; u += 1 / 60) {
        var u2 = u * u, u3 = u2 * u;
        dense.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
        ]);
      }
    }
    // rovnomerné prevzorkovanie
    var cum = [0];
    for (var i = 1; i <= dense.length; i++) { var a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    var L = cum[dense.length], N = Math.round(L / R.DS), xs = new Float32Array(N), zs = new Float32Array(N), j = 0;
    for (var n = 0; n < N; n++) {
      var s = n * L / N; while (cum[j + 1] < s) j++;
      var t = (s - cum[j]) / (cum[j + 1] - cum[j]), A = dense[j], B = dense[(j + 1) % dense.length];
      xs[n] = A[0] + (B[0] - A[0]) * t; zs[n] = A[1] + (B[1] - A[1]) * t;
    }
    if (L < 1400 || L > 2700) return null;
    // ostrosť zákrut
    for (var q = 0; q < N; q++) {
      var a0 = Math.atan2(zs[q] - zs[(q - 3 + N) % N], xs[q] - xs[(q - 3 + N) % N]);
      var a1 = Math.atan2(zs[(q + 3) % N] - zs[q], xs[(q + 3) % N] - xs[q]);
      var k = Math.abs(R.wrapA(a1 - a0)) / 6; if (k > 1 / 12) return null;
    }
    // trať sa nesmie križovať ani približovať sama k sebe
    for (var p = 0; p < N; p += 2) for (var r2 = p + 30; r2 < N; r2 += 2) {
      if (N - r2 + p < 30) continue;
      var dx = xs[p] - xs[r2], dz = zs[p] - zs[r2]; if (dx * dx + dz * dz < 36 * 36) return null;
    }
    return { xs: xs, zs: zs, N: N, L: L };
  }
  if (!S) throw new Error('trať');
  var N = S.N, xs = S.xs, zs = S.zs;

  // krivosť a posun štartu na najdlhšiu rovinku
  var curv = new Float32Array(N);
  function computeCurv() {
    for (var i = 0; i < N; i++) {
      var a0 = Math.atan2(zs[i] - zs[(i - 3 + N) % N], xs[i] - xs[(i - 3 + N) % N]);
      var a1 = Math.atan2(zs[(i + 3) % N] - zs[i], xs[(i + 3) % N] - xs[i]);
      curv[i] = R.wrapA(a1 - a0) / 6;
    }
  }
  computeCurv();
  var best = 0, bestV = 1e9;
  for (var i = 0; i < N; i++) { var sv = 0; for (var k = -45; k <= 30; k++) sv += Math.abs(curv[(i + k + N) % N]); if (sv < bestV) { bestV = sv; best = i; } }
  function rot(arr) { var o = new Float32Array(N); for (var i = 0; i < N; i++) o[i] = arr[(i + best) % N]; return o; }
  xs = rot(xs); zs = rot(zs); computeCurv();

  var tx = new Float32Array(N), tz = new Float32Array(N);
  for (var i2 = 0; i2 < N; i2++) {
    var dx = xs[(i2 + 1) % N] - xs[(i2 - 1 + N) % N], dz = zs[(i2 + 1) % N] - zs[(i2 - 1 + N) % N], l = Math.hypot(dx, dz);
    tx[i2] = dx / l; tz[i2] = dz / l;
  }

  /* --- 2. výšky cesty: vyhladený terén + horizonty so skokmi --- */
  var ys = new Float32Array(N);
  for (var i3 = 0; i3 < N; i3++) ys[i3] = H0(xs[i3], zs[i3]);
  function smoothArr(a, r) {
    var o = new Float32Array(N);
    for (var i = 0; i < N; i++) { var s = 0; for (var k = -r; k <= r; k++) s += a[(i + k + N) % N]; o[i] = s / (2 * r + 1); }
    return o;
  }
  ys = smoothArr(smoothArr(ys, 22), 22);
  var rndJ = R.rng(def.seed * 13 + 1), jumps = [];
  for (var tries = 0; tries < 400 && jumps.length < def.jumps; tries++) {
    var c = 60 + ((rndJ() * (N - 120)) | 0), ok = true;
    for (var k3 = -22; k3 <= 18; k3++) if (Math.abs(curv[(c + k3 + N) % N]) > 1 / 75) { ok = false; break; }
    jumps.forEach(function (j) { if (Math.abs(j - c) < 80) ok = false; });
    if (ok) jumps.push(c);
  }
  jumps.sort(function (a, b) { return a - b; });
  jumps.forEach(function (c) {
    var hgt = 1.5 + rndJ() * 0.9;
    for (var k = -18; k <= 7; k++) {
      var p = k < 0 ? R.smooth(-18, 0, k) : 1 - R.smooth(0, 7, k);
      ys[(c + k + N) % N] += hgt * p;
    }
  });
  W.jumps = jumps;

  /* --- 3. mriežka výšok (fyzika aj grafika) --- */
  var Hg = new Float32Array(G * G), Dg = new Float32Array(G * G), RH = new Float32Array(G * G);
  var BL = 20;
  Dg.fill(1e9);
  for (var jz = 0; jz < G; jz++) for (var ix = 0; ix < G; ix++) Hg[jz * G + ix] = H0(-HS + ix * CELL, -HS + jz * CELL);
  for (var s = 0; s < N; s++) {
    var ax = xs[s], az = zs[s], bx = xs[(s + 1) % N], bz = zs[(s + 1) % N], ay = ys[s], by = ys[(s + 1) % N];
    var ex = bx - ax, ez = bz - az, ll = ex * ex + ez * ez, rad = HW + BL + 2;
    var i0 = Math.max(0, Math.floor((Math.min(ax, bx) - rad + HS) / CELL)), i1 = Math.min(G - 1, Math.ceil((Math.max(ax, bx) + rad + HS) / CELL));
    var j0 = Math.max(0, Math.floor((Math.min(az, bz) - rad + HS) / CELL)), j1 = Math.min(G - 1, Math.ceil((Math.max(az, bz) + rad + HS) / CELL));
    for (var gj = j0; gj <= j1; gj++) for (var gi = i0; gi <= i1; gi++) {
      var px = -HS + gi * CELL, pz = -HS + gj * CELL;
      var t = ((px - ax) * ex + (pz - az) * ez) / ll; t = t < 0 ? 0 : t > 1 ? 1 : t;
      var qx = ax + ex * t - px, qz = az + ez * t - pz, d = Math.sqrt(qx * qx + qz * qz), id = gj * G + gi;
      if (d < Dg[id]) { Dg[id] = d; RH[id] = ay + (by - ay) * t; }
    }
  }
  for (var id2 = 0; id2 < G * G; id2++) {
    var d2 = Dg[id2]; if (d2 > 1e8) continue;
    var w = R.smooth(HW + 0.6, HW + BL, d2), h = RH[id2] * (1 - w) + Hg[id2] * w;
    if (winter) h += 0.75 * Math.exp(-Math.pow((d2 - HW - 2.2) / 1.1, 2));            // snehový val
    else h -= 0.5 * Math.exp(-Math.pow((d2 - HW - 2.4) / 1.2, 2));                    // priekopa
    Hg[id2] = h;
  }
  W.G = G; W.Hg = Hg; W.Dg = Dg;

  W.heightAt = function (x, z) {
    var fx = (x + HS) / CELL, fz = (z + HS) / CELL;
    if (fx < 0) fx = 0; if (fz < 0) fz = 0; if (fx > G - 1.001) fx = G - 1.001; if (fz > G - 1.001) fz = G - 1.001;
    var i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * G + i;
    var a = Hg[o], b = Hg[o + 1], c = Hg[o + G], d = Hg[o + G + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  W.normalAt = function (x, z, out) {
    var hx = W.heightAt(x + 1, z) - W.heightAt(x - 1, z), hz = W.heightAt(x, z + 1) - W.heightAt(x, z - 1);
    out.set(-hx * 0.5, 1, -hz * 0.5).normalize(); return out;
  };
  W.distRoad = function (x, z) {
    var i = Math.round((x + HS) / CELL), j = Math.round((z + HS) / CELL);
    if (i < 0 || j < 0 || i >= G || j >= G) return 1e9;
    return Dg[j * G + i];
  };

  W.N = N; W.L = N * R.DS; W.xs = xs; W.zs = zs; W.ys = ys; W.tx = tx; W.tz = tz; W.curv = curv;
  for (var i4 = 0; i4 < N; i4++) ys[i4] = W.heightAt(xs[i4], zs[i4]);

  W.nearest = function (x, z, hint) {
    var bi = -1, bd = 1e18;
    if (hint >= 0) {
      for (var k = -20; k <= 30; k++) { var i = (hint + k + N) % N, dx = xs[i] - x, dz = zs[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } }
      if (bd < 30 * 30) return bi;
    }
    for (var i2 = 0; i2 < N; i2++) { var dx2 = xs[i2] - x, dz2 = zs[i2] - z, d2 = dx2 * dx2 + dz2 * dz2; if (d2 < bd) { bd = d2; bi = i2; } }
    return bi;
  };

  /* --- 4. maximálne rýchlosti pre súperov a rozpis (pace notes) --- */
  var vmax = new Float32Array(N), mu = def.mu;
  for (var i5 = 0; i5 < N; i5++) {
    var kk = 0; for (var k5 = -4; k5 <= 4; k5++) kk = Math.max(kk, Math.abs(curv[(i5 + k5 + N) % N]));
    vmax[i5] = Math.min(52, Math.sqrt(mu * 9.81 * 1.05 / Math.max(kk, 1e-4)));
  }
  jumps.forEach(function (c) { for (var k = -26; k <= 4; k++) { var ii = (c + k + N) % N; vmax[ii] = Math.min(vmax[ii], 30); } });
  for (var pass = 0; pass < 3; pass++) for (var i6 = N - 1; i6 >= 0; i6--) {
    var nx = vmax[(i6 + 1) % N], lim = Math.sqrt(nx * nx + 2 * 7.5 * mu * R.DS);
    if (vmax[i6] > lim) vmax[i6] = lim;
  }
  W.vmax = vmax;

  var notes = [], inC = 0, cs = 0, cmax = 0;
  for (var i7 = 0; i7 <= N; i7++) {
    var cc = curv[i7 % N], sg = Math.abs(cc) > 1 / 140 ? Math.sign(cc) : 0;
    if (sg !== inC) {
      if (inC !== 0 && i7 - cs > 3) {
        var rmin = 1 / cmax, sev = rmin < 22 ? 1 : rmin < 36 ? 2 : rmin < 55 ? 3 : rmin < 80 ? 4 : rmin < 110 ? 5 : 6;
        notes.push({ i: cs, dir: inC > 0 ? 'L' : 'P', sev: sev, len: (i7 - cs) * R.DS, end: i7 });
      }
      inC = sg; cs = i7; cmax = 0;
    }
    if (sg) cmax = Math.max(cmax, Math.abs(cc));
  }
  // smer: kladná zmena uhla v rovine x-z (atan2(z,x)) je zákruta doprava pri pohľade zhora s osou z dole -> overíme podľa vektorového súčinu
  notes.forEach(function (n) {
    var i = (n.i + 4) % N, ax = tx[n.i], az = tz[n.i], bx = tx[i], bz = tz[i];
    var cr = ax * bz - az * bx; // >0: otáčanie od +x k +z
    // v našom svete: dopredu = t, vľavo = (tz, -tx)?? určené v aute: vľavo = up x forward
    // up(0,1,0) x f(fx,0,fz) = (fz, 0, -fx) => ak sa smer otáča k ľavému vektoru, je to ľavá
    var lx = az, lz = -ax, dot = (bx - ax) * lx + (bz - az) * lz;
    n.dir = dot > 0 ? 'L' : 'P';
  });
  jumps.forEach(function (c) { notes.push({ i: c - 6, jump: true }); });
  notes.sort(function (a, b) { return a.i - b.i; });
  W.notes = notes;

  /* --- 5. grafika: obloha, svetlá, hmla --- */
  var P = {
    summer: { top: 0x4a7fc0, hor: 0xbfd3e0, fogN: 90, fogF: 620, sun: 0xfff2dc, sunI: 1.15, hemiS: 0xbcd4ff, hemiG: 0x4b5a32, hemiI: 0.62, sunDir: [0.5, 0.75, 0.3], grass: [0.13, 0.28, 0.06], grass2: [0.22, 0.34, 0.07] },
    autumn: { top: 0x5a86b8, hor: 0xe8d2b0, fogN: 80, fogF: 600, sun: 0xffd9a8, sunI: 1.2, hemiS: 0xd8d0c0, hemiG: 0x5a4a2a, hemiI: 0.6, sunDir: [-0.6, 0.45, 0.4], grass: [0.36, 0.32, 0.12], grass2: [0.45, 0.3, 0.1] },
    winter: { top: 0x8aa3bd, hor: 0xdde5ee, fogN: 50, fogF: 420, sun: 0xf2f4ff, sunI: 0.85, hemiS: 0xdde8ff, hemiG: 0x8090a0, hemiI: 0.72, sunDir: [0.3, 0.5, -0.6], grass: [0.88, 0.9, 0.95], grass2: [0.8, 0.84, 0.92] },
    night: { top: 0x02040c, hor: 0x0c1424, fogN: 25, fogF: 280, sun: 0x8fa6d8, sunI: 0.22, hemiS: 0x3a4a70, hemiG: 0x0a0c10, hemiI: 0.28, sunDir: [-0.3, 0.7, -0.5], grass: [0.2, 0.3, 0.13], grass2: [0.27, 0.34, 0.15] }
  }[def.season];
  W.P = P;
  scene.fog = new THREE.Fog(P.hor, P.fogN, P.fogF);
  renderer.setClearColor(P.hor);

  var skyGeo = new THREE.SphereGeometry(1800, 24, 12);
  var skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(P.top) }, hor: { value: new THREE.Color(P.hor) }, sunD: { value: new THREE.Vector3().fromArray(P.sunDir).normalize() }, sunC: { value: new THREE.Color(night ? 0xc8d4ff : P.sun) }, glow: { value: night ? 0.4 : 1.0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*0.9999; }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sunD; uniform vec3 sunC; uniform float glow; varying vec3 vD; void main(){ float h = max(vD.y,0.0); vec3 c = mix(hor, top, pow(h,0.55)); float s = max(dot(vD,sunD),0.0); c += sunC*(pow(s,600.0)*2.0*glow + pow(s,12.0)*0.25*glow); if(vD.y<0.0) c = hor; gl_FragColor = vec4(c,1.0); }'
  });
  var sky = new THREE.Mesh(skyGeo, skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); W.sky = sky;

  var hemi = new THREE.HemisphereLight(P.hemiS, P.hemiG, P.hemiI); scene.add(hemi);
  var sun = new THREE.DirectionalLight(P.sun, P.sunI); sun.position.fromArray(P.sunDir).multiplyScalar(100); scene.add(sun); W.sun = sun;

  if (night) { // hviezdy a mesiac
    var sp = [], rs = R.rng(4);
    for (var st = 0; st < 900; st++) { var th = rs() * Math.PI * 2, ph = 0.05 + rs() * 1.45; sp.push(Math.cos(th) * Math.cos(ph) * 1500, Math.sin(ph) * 1500, Math.sin(th) * Math.cos(ph) * 1500); }
    var sg2 = new THREE.BufferGeometry(); sg2.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    var stars = new THREE.Points(sg2, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
    stars.frustumCulled = false; scene.add(stars); W.stars = stars;
    var moon = new THREE.Mesh(new THREE.CircleGeometry(40, 24), new THREE.MeshBasicMaterial({ color: 0xf4f1e0, fog: false }));
    moon.position.fromArray(P.sunDir).normalize().multiplyScalar(1400); moon.lookAt(0, 0, 0); scene.add(moon); W.moon = moon;
  } else { // oblaky
    var cloudTex = R.canvasTex(256, 128, function (g, w, h) {
      var rc = R.rng(8);
      for (var i = 0; i < 40; i++) {
        var x = 30 + rc() * (w - 60), y = 40 + rc() * (h - 70), r = 14 + rc() * 30;
        var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
    W.clouds = [];
    var rcl = R.rng(def.seed + 2);
    for (var cl = 0; cl < 14; cl++) {
      var s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, transparent: true, opacity: winter ? 0.9 : 0.75, depthWrite: false, color: def.season === 'autumn' ? 0xffeedd : 0xffffff }));
      var a = rcl() * Math.PI * 2, dd = 700 + rcl() * 700;
      s2.position.set(Math.cos(a) * dd, 220 + rcl() * 260, Math.sin(a) * dd); s2.scale.set(500 + rcl() * 400, 160 + rcl() * 100, 1);
      s2.renderOrder = -9; scene.add(s2); W.clouds.push(s2);
    }
  }

  /* vzdialené hory (bez hmly, farba už zmiešaná s oparom) */
  (function () {
    var seg = 160, pos = [], col = [], hz = new THREE.Color(P.hor), rm = R.rng(def.seed + 77);
    var far = new THREE.Color(night ? 0x05070d : winter ? 0x9aa8bb : def.season === 'autumn' ? 0x7d7f8c : 0x5c7088);
    var snowC = new THREE.Color(night ? 0x2a3348 : 0xf2f5fa);
    for (var ring = 0; ring < 2; ring++) {
      var rr = ring ? 1650 : 1350, amp = ring ? 420 : 260, base = ring ? 0 : -20;
      var hs = [];
      for (var i = 0; i <= seg; i++) { var a = i / seg * Math.PI * 2; hs.push(base + 80 + amp * Math.max(0, noise2.fbm(Math.cos(a) * 3 + ring * 9, Math.sin(a) * 3, 4) * 0.9 + 0.45)); }
      for (var i2 = 0; i2 < seg; i2++) {
        var a0 = i2 / seg * Math.PI * 2, a1 = (i2 + 1) / seg * Math.PI * 2;
        var x0 = Math.cos(a0) * rr, z0 = Math.sin(a0) * rr, x1 = Math.cos(a1) * rr, z1 = Math.sin(a1) * rr;
        var c0 = far.clone().lerp(hz, ring ? 0.55 : 0.3), cTop0 = hs[i2] > 300 ? snowC.clone().lerp(hz, ring ? 0.5 : 0.25) : c0, cTop1 = hs[i2 + 1] > 300 ? snowC.clone().lerp(hz, ring ? 0.5 : 0.25) : c0;
        var cb = hz;
        pos.push(x0, -50, z0, x1, -50, z1, x1, hs[i2 + 1], z1, x0, -50, z0, x1, hs[i2 + 1], z1, x0, hs[i2], z0);
        col.push(cb.r, cb.g, cb.b, cb.r, cb.g, cb.b, cTop1.r, cTop1.g, cTop1.b, cb.r, cb.g, cb.b, cTop1.r, cTop1.g, cTop1.b, cTop0.r, cTop0.g, cTop0.b);
      }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
    m.renderOrder = -8; m.frustumCulled = false; scene.add(m); W.mount = m;
  })();

  /* --- 6. hustota lesa --- */
  function forest(x, z) { return R.smooth(-0.15, 0.3, noise2.fbm(x / 200 + 40, z / 200 - 20, 3)) * 0.9 + 0.1; }

  /* --- 7. terén --- */
  var TM = night ? THREE.MeshPhongMaterial : THREE.MeshLambertMaterial;
  var detail = R.detailTex();
  var terrMat = new TM({ vertexColors: true, map: detail });
  if (night) terrMat.shininess = 4, terrMat.specular = new THREE.Color(0x111111);
  W.terrMat = terrMat;
  var gc1 = new THREE.Color().fromArray(P.grass), gc2 = new THREE.Color().fromArray(P.grass2);
  var dirt = new THREE.Color(winter ? 0xe8ecf2 : autumn ? 0x6e5b3f : 0x6a5a42), rockC = new THREE.Color(winter ? 0x8a8f98 : 0x6d6a64), forestC = new THREE.Color(winter ? 0xd2d9e3 : autumn ? 0x5a4426 : 0x2c3a1c);
  function groundColor(out, x, z, d, slope) {
    var n = noise2.fbm(x / 40, z / 40, 3) * 0.5 + 0.5;
    out.copy(gc1).lerp(gc2, n);
    var f = forest(x, z); out.lerp(forestC, R.smooth(0.35, 0.9, f) * 0.55);
    if (!winter) out.lerp(rockC, R.smooth(0.55, 0.9, slope));
    else out.lerp(rockC, R.smooth(0.75, 1.1, slope) * 0.7);
    out.lerp(dirt, (1 - R.smooth(HW + 0.2, HW + 1.6, d)) * (winter ? 0.3 : 0.4));
    return out;
  }
  W.groundColor = groundColor;
  var TR = 6, TG = Math.round(HS * 2 / TR) + 1;
  (function () {
    var pos = new Float32Array(TG * TG * 3), col = new Float32Array(TG * TG * 3), uv = new Float32Array(TG * TG * 2), cc = new THREE.Color();
    for (var j = 0; j < TG; j++) for (var i = 0; i < TG; i++) {
      var x = -HS + i * TR, z = -HS + j * TR, o = j * TG + i, h = W.heightAt(x, z), d = W.distRoad(x, z);
      var sl = Math.hypot(W.heightAt(x + 2, z) - W.heightAt(x - 2, z), W.heightAt(x, z + 2) - W.heightAt(x, z - 2)) / 4;
      if (d < HW + 12) h -= 0.9 * (1 - R.smooth(HW + 5, HW + 11, d));
      pos[o * 3] = x; pos[o * 3 + 1] = h; pos[o * 3 + 2] = z;
      groundColor(cc, x, z, d, sl); col[o * 3] = cc.r; col[o * 3 + 1] = cc.g; col[o * 3 + 2] = cc.b;
      uv[o * 2] = x / 14; uv[o * 2 + 1] = z / 14;
    }
    var idx = new Uint32Array((TG - 1) * (TG - 1) * 6), q = 0;
    for (var j2 = 0; j2 < TG - 1; j2++) for (var i2 = 0; i2 < TG - 1; i2++) {
      var a = j2 * TG + i2, b = a + 1, c = a + TG, d2 = c + 1;
      idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d2;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    var m = new THREE.Mesh(g, terrMat); scene.add(m); W.terrain = m;
  })();

  /* --- 8. cesta a krajnice --- */
  (function () {
    var offs = [-HW, -HW * 0.5, 0, HW * 0.5, HW], nA = offs.length, pos = [], uv = [], idx = [];
    var vAcc = 0;
    for (var i = 0; i <= N; i++) {
      var ii = i % N, nx = tz[ii], nz = -tx[ii]; // vľavo
      for (var k = 0; k < nA; k++) {
        var x = xs[ii] + nx * offs[k], z = zs[ii] + nz * offs[k];
        pos.push(x, W.heightAt(x, z) + 0.05, z); uv.push(k / (nA - 1), vAcc / 12);
      }
      vAcc += R.DS;
    }
    for (var i2 = 0; i2 < N; i2++) for (var k2 = 0; k2 < nA - 1; k2++) {
      var a = i2 * nA + k2, b = a + 1, c = a + nA, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    var RM = night ? THREE.MeshPhongMaterial : THREE.MeshLambertMaterial;
    var mat = new RM({ map: R.roadTex(def.season), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (night) { mat.shininess = 6; mat.specular = new THREE.Color(0x181818); }
    var m = new THREE.Mesh(g, mat); scene.add(m); W.road = m;

    // krajnice – pás terénu okolo cesty (zakrýva prechod)
    var vo = [HW - 0.2, HW + 1.2, HW + 2.4, HW + 3.6, HW + 5.5, HW + 8, HW + 11, HW + 14.5], nV = vo.length;
    var vp = [], vc = [], vu = [], vi = [], cc = new THREE.Color();
    for (var side = -1; side <= 1; side += 2) {
      var base = vp.length / 3;
      for (var i3 = 0; i3 <= N; i3++) {
        var j = i3 % N, nx2 = tz[j] * side, nz2 = -tx[j] * side;
        for (var k3 = 0; k3 < nV; k3++) {
          var x2 = xs[j] + nx2 * vo[k3], z2 = zs[j] + nz2 * vo[k3], h2 = W.heightAt(x2, z2) + (k3 === 0 ? 0.03 : k3 === nV - 1 ? 0.0 : 0.02);
          var d2 = W.distRoad(x2, z2);
          vp.push(x2, h2, z2); groundColor(cc, x2, z2, Math.min(d2, vo[k3]), 0.2);
          vc.push(cc.r, cc.g, cc.b, k3 === nV - 1 ? 0 : k3 === nV - 2 ? 0.8 : 1); vu.push(x2 / 14, z2 / 14);
        }
      }
      for (var i4 = 0; i4 < N; i4++) for (var k4 = 0; k4 < nV - 1; k4++) {
        var a2 = base + i4 * nV + k4, b2 = a2 + 1, c2 = a2 + nV, d3 = c2 + 1;
        if (side < 0) vi.push(a2, b2, c2, b2, d3, c2); else vi.push(a2, c2, b2, b2, c2, d3);
      }
    }
    var vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); vg.setAttribute('color', new THREE.Float32BufferAttribute(vc, 4)); vg.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2));
    vg.setIndex(vi); vg.computeVertexNormals();
    var vMat = terrMat.clone(); vMat.polygonOffset = true; vMat.polygonOffsetFactor = -1; vMat.polygonOffsetUnits = -1; vMat.transparent = true; vMat.vertexAlphas = true;
    var vm = new THREE.Mesh(vg, vMat); scene.add(vm); W.verge = vm;
  })();

  /* --- 9. prekážky: priestorová mriežka --- */
  var OB = {}; W.obst = [];
  function okey(x, z) { return (Math.floor(x / 20) + 100) * 1000 + (Math.floor(z / 20) + 100); }
  W.addObst = function (o) { W.obst.push(o); var k = okey(o.x, o.z); (OB[k] || (OB[k] = [])).push(o); };
  W.obstNear = function (x, z, out) {
    out.length = 0; var cx = Math.floor(x / 20), cz = Math.floor(z / 20);
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var l = OB[(cx + a + 100) * 1000 + (cz + b + 100)]; if (l) for (var i = 0; i < l.length; i++) out.push(l[i]); }
    return out;
  };

  /* --- 10. stromy (inštancované po blokoch kvôli orezávaniu) --- */
  var rndT = R.rng(def.seed * 7 + 5);
  var trunkC = new THREE.Color(0x4a3727), needle = new THREE.Color(winter ? 0x1f3524 : 0x1d3a1f), leaf = new THREE.Color(0x3f6a26);
  var snowWhite = new THREE.Color(0xf4f7fb);
  function spruceGeo() {
    var parts = [R.colorGeo(new THREE.CylinderGeometry(0.18, 0.32, 3, 6).translate(0, 1.5, 0), trunkC, 0.2, rndT)];
    var lv = [[0, 2.2, 5.2], [3.4, 1.8, 4.4], [6.2, 1.4, 3.8], [8.8, 1.0, 3.4], [11.2, 0.55, 2.6]];
    lv.forEach(function (l) {
      var g = new THREE.ConeGeometry(l[1] * 1.15, l[2], 7, 1).translate(0, l[0] + 1.6 + l[2] / 2, 0);
      parts.push(R.colorGeo(g, needle, 0.25, rndT, function (c, x, y, z, nx, ny) {
        c.multiplyScalar(0.75 + 0.35 * ny);
        if (winter && ny > 0.25) c.lerp(snowWhite, 0.85);
      }));
    });
    return R.mergeGeos(parts);
  }
  function leafGeo(colA, bare) {
    var parts = [R.colorGeo(new THREE.CylinderGeometry(0.2, 0.35, 5, 6).translate(0, 2.5, 0), trunkC, 0.2, rndT)];
    if (bare) {
      for (var b = 0; b < 5; b++) {
        var br = new THREE.CylinderGeometry(0.05, 0.12, 3.5, 4).translate(0, 1.75, 0).rotateZ(0.5 + rndT() * 0.4).rotateY(b * 1.3).translate(0, 3.5 + b * 0.5, 0);
        parts.push(R.colorGeo(br, trunkC, 0.2, rndT, function (c, x, y, z, nx, ny) { if (ny > 0.2) c.lerp(snowWhite, 0.8); }));
      }
    } else {
      var blobs = [[0, 6.5, 0, 3.2], [1.6, 5.4, 0.8, 2.3], [-1.4, 5.6, -0.6, 2.4], [0.3, 8.2, -0.4, 2.2]];
      blobs.forEach(function (b) {
        var g = new THREE.IcosahedronGeometry(b[3], 0);
        var p = g.attributes.position; for (var i = 0; i < p.count; i++) { var f = 1 + (rndT() - 0.5) * 0.3; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.85, p.getZ(i) * f); }
        g.translate(b[0], b[1], b[2]);
        parts.push(R.colorGeo(g, colA, 0.3, rndT, function (c, x, y, z, nx, ny) { c.multiplyScalar(0.7 + 0.4 * (ny * 0.5 + 0.5)); }));
      });
    }
    return R.mergeGeos(parts);
  }
  function birchGeo(colA) {
    var parts = [R.colorGeo(new THREE.CylinderGeometry(0.13, 0.2, 7, 6).translate(0, 3.5, 0), new THREE.Color(0xe8e4da), 0.1, rndT, function (c, x, y) { if (Math.sin(y * 7.3 + x * 9) > 0.7) c.setRGB(0.12, 0.12, 0.1); })];
    [[0, 6.5, 0, 1.8], [0.6, 5.2, 0.4, 1.4], [-0.5, 7.6, -0.2, 1.2]].forEach(function (b) {
      var g = new THREE.IcosahedronGeometry(b[3], 0).scale(1, 1.3, 1).translate(b[0], b[1], b[2]);
      parts.push(R.colorGeo(g, colA, 0.3, rndT, function (c, x, y, z, nx, ny) { c.multiplyScalar(0.7 + 0.4 * (ny * 0.5 + 0.5)); }));
    });
    return R.mergeGeos(parts);
  }
  var species = [
    { geo: spruceGeo(), p: 0.62, col: [0.85, 1.15] },
    { geo: winter ? leafGeo(leaf, true) : leafGeo(autumn ? new THREE.Color(0xc07a2a) : leaf), p: 0.28, auto: autumn },
    { geo: winter ? leafGeo(leaf, true) : birchGeo(autumn ? new THREE.Color(0xd9b23a) : new THREE.Color(0x5f8a30)), p: 0.1 }
  ];
  var treeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  var chunks = {}, CH = 150, autumnCols = [0xc77a28, 0xb8471f, 0xd8a632, 0x8a6a2a, 0xa35a1e];
  var cand = 11000, placed = 0;
  for (var tI = 0; tI < cand; tI++) {
    var ang = rndT() * Math.PI * 2, rr = Math.sqrt(rndT()) * (HS - 15), x = Math.cos(ang) * rr, z = Math.sin(ang) * rr;
    var d = W.distRoad(x, z);
    if (d < HW + 5.5) continue;
    var f = forest(x, z) * (d < 60 ? 1.3 : 1); if (d > 120) f *= 0.75;
    if (rndT() > f * 0.55) continue;
    if (Math.hypot(x - xs[0], z - zs[0]) < 30) continue;
    var r0 = rndT(), sp2 = r0 < species[0].p ? 0 : r0 < species[0].p + species[1].p ? 1 : 2;
    var sc = 0.75 + rndT() * 0.6, y = W.heightAt(x, z) - 0.2;
    var key = Math.floor((x + HS) / CH) + '_' + Math.floor((z + HS) / CH) + '_' + sp2;
    var col = new THREE.Color(1, 1, 1);
    if (autumn && sp2 > 0) col.setHex(autumnCols[(rndT() * autumnCols.length) | 0]).multiplyScalar(1.6);
    else col.setScalar(0.8 + rndT() * 0.4);
    (chunks[key] || (chunks[key] = { sp: sp2, list: [] })).list.push([x, y, z, sc, rndT() * 6.28, col]);
    if (d < HW + 22) W.addObst({ x: x, z: z, r: (sp2 === 0 ? 0.42 : 0.38) * sc + 0.08, type: 'tree', solid: true });
    placed++;
  }
  var mtx = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), yAx = new THREE.Vector3(0, 1, 0);
  W.trees = [];
  Object.keys(chunks).forEach(function (k) {
    var ch = chunks[k], spc = species[ch.sp], im = new THREE.InstancedMesh(spc.geo, treeMat, ch.list.length);
    ch.list.forEach(function (t, i) {
      qq.setFromAxisAngle(yAx, t[4]); sv.set(t[3], t[3] * (0.9 + (i % 5) * 0.06), t[3]); pv.set(t[0], t[1], t[2]);
      mtx.compose(pv, qq, sv); im.setMatrixAt(i, mtx);
      if (autumn && ch.sp > 0) im.setColorAt(i, t[5]); else im.setColorAt(i, t[5]);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere && im.computeBoundingSphere();
    // ohraničenie bloku pre orezávanie
    var minX = 1e9, minZ = 1e9, maxX = -1e9, maxZ = -1e9, minY = 1e9, maxY = -1e9;
    ch.list.forEach(function (t) { minX = Math.min(minX, t[0]); maxX = Math.max(maxX, t[0]); minZ = Math.min(minZ, t[2]); maxZ = Math.max(maxZ, t[2]); minY = Math.min(minY, t[1]); maxY = Math.max(maxY, t[1] + 20); });
    im.geometry = spc.geo;
    im.frustumCulled = true;
    im.boundingSphere = new THREE.Sphere(new THREE.Vector3((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2), Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) / 2 + 10);
    scene.add(im); W.trees.push(im);
  });
  // InstancedMesh v r149 používa boundingSphere geometrie – vlastné orezávanie podľa bloku
  var farD = P.fogF + 60;
  W.cullTrees = function (frustum, cam) {
    var cx = cam.position.x, cz = cam.position.z;
    for (var i = 0; i < W.trees.length; i++) {
      var t = W.trees[i], bs = t.boundingSphere, dx = bs.center.x - cx, dz = bs.center.z - cz, d = Math.sqrt(dx * dx + dz * dz) - bs.radius;
      t.visible = d < farD && frustum.intersectsSphere(bs);
    }
    var lim = Math.min(farD, 230);
    for (var j = 0; j < W.lod.length; j++) { var l = W.lod[j]; if (l.prop && l.o.parent !== scene) continue; var ex = l.x - cx, ez = l.z - cz; l.o.visible = ex * ex + ez * ez < lim * lim; }
  };
  W.trees.forEach(function (t) { t.frustumCulled = false; });

  /* --- 11. kamene --- */
  (function () {
    var rg = new THREE.DodecahedronGeometry(1, 0), p = rg.attributes.position, rr2 = R.rng(def.seed + 9);
    for (var i = 0; i < p.count; i++) { var k = 0.8 + 0.4 * Math.abs(Math.sin(p.getX(i) * 5 + p.getY(i) * 3)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
    rg = R.colorGeo(rg, new THREE.Color(winter ? 0x9097a0 : 0x7a7770), 0.25, rr2, function (c, x, y, z, nx, ny) { if (winter && ny > 0.4) c.lerp(snowWhite, 0.85); else if (!winter && ny > 0.6) c.lerp(new THREE.Color(0x58663a), 0.35); });
    rg.computeVertexNormals();
    var list = [];
    for (var t = 0; t < 400 && list.length < 70; t++) {
      var i2 = (rr2() * N) | 0, side = rr2() < 0.5 ? -1 : 1, off = HW + 3.5 + rr2() * 10;
      var x = xs[i2] + tz[i2] * side * off, z = zs[i2] - tx[i2] * side * off;
      if (W.distRoad(x, z) < HW + 3) continue;
      if (Math.hypot(x - xs[0], z - zs[0]) < 40) continue;
      var s = 0.5 + rr2() * 1.1; list.push([x, W.heightAt(x, z) - 0.15 * s, z, s, rr2() * 6]);
      W.addObst({ x: x, z: z, r: s * 0.95, type: 'rock', solid: true });
    }
    var im = new THREE.InstancedMesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true }), list.length);
    list.forEach(function (l, i) { qq.setFromAxisAngle(yAx, l[4]); sv.set(l[3] * 1.2, l[3], l[3]); pv.set(l[0], l[1], l[2]); mtx.compose(pv, qq, sv); im.setMatrixAt(i, mtx); });
    im.frustumCulled = false; scene.add(im);
  })();

  W.lod = []; var vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  /* --- 12. rozbitné veci: šípové tabule, balíky slamy, diváci, páska --- */
  W.props = [];
  var chevTex = R.canvasTex(128, 64, function (g, w, h) {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d0141a';
    for (var i = -1; i < 4; i++) { g.beginPath(); var x = i * 34 + 10; g.moveTo(x, 0); g.lineTo(x + 18, 0); g.lineTo(x + 36, h / 2); g.lineTo(x + 18, h); g.lineTo(x, h); g.lineTo(x + 18, h / 2); g.fill(); }
  });
  var chevMatR = new THREE.MeshLambertMaterial({ map: chevTex }), postMat = new THREE.MeshLambertMaterial({ color: 0x444444 });
  var hayMat = new THREE.MeshLambertMaterial({ color: winter ? 0xd9d2b8 : 0xc9a75a });
  var baleGeo = R.colorGeo(new THREE.CylinderGeometry(0.65, 0.65, 1.2, 12), new THREE.Color(winter ? 0xd9d2b8 : 0xc9a75a), 0.15, R.rng(2), function (c, x, y, z, nx, ny) { if (Math.abs(ny) > 0.9) c.multiplyScalar(0.8); });
  function addProp(mesh, x, z, r, mass) {
    var y = W.heightAt(x, z); mesh.position.set(x, y, z); scene.add(mesh); W.lod.push({ o: mesh, x: x, z: z, prop: true });
    var o = { x: x, z: z, r: r, type: 'prop', solid: false, mesh: mesh, mass: mass, alive: true };
    W.addObst(o); W.props.push(o); return o;
  }
  var tapeMat = new THREE.MeshBasicMaterial({ map: R.canvasTex(64, 8, function (g, w, h) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e21b1b' : '#ffffff'; g.fillRect(i * 8, 0, 8, h); } }, true), side: THREE.DoubleSide });
  var specCols = [0xd62b1e, 0x1f5fbf, 0xf0b400, 0x2c8a3d, 0x333333, 0xe86a17, 0x7b2fb0, 0xeeeeee, 0x1aa0a8];
  W.spect = [];
  function person(rnd) {
    var parts = [], jc = new THREE.Color(specCols[(rnd() * specCols.length) | 0]), pc = new THREE.Color(rnd() < 0.5 ? 0x22262e : 0x3a4a6a), sk = new THREE.Color(0xe0b598).multiplyScalar(0.8 + rnd() * 0.25);
    parts.push(R.colorGeo(new THREE.BoxGeometry(0.16, 0.85, 0.18).translate(-0.12, 0.42, 0), pc));
    parts.push(R.colorGeo(new THREE.BoxGeometry(0.16, 0.85, 0.18).translate(0.12, 0.42, 0), pc));
    parts.push(R.colorGeo(new THREE.BoxGeometry(0.46, 0.66, 0.26).translate(0, 1.17, 0), jc));
    var up = rnd() < 0.45;
    parts.push(R.colorGeo(new THREE.BoxGeometry(0.12, 0.6, 0.12).translate(0, up ? 0.3 : -0.3, 0).rotateZ(up ? -0.25 : 0.1).translate(-0.31, up ? 1.45 : 1.42, 0), jc));
    parts.push(R.colorGeo(new THREE.BoxGeometry(0.12, 0.6, 0.12).translate(0, -0.3, 0).rotateZ(-0.1).translate(0.31, 1.42, 0), jc));
    parts.push(R.colorGeo(new THREE.SphereGeometry(0.13, 8, 6).translate(0, 1.66, 0), sk));
    if (winter || rnd() < 0.4) parts.push(R.colorGeo(new THREE.SphereGeometry(0.135, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.7, 0), new THREE.Color(specCols[(rnd() * specCols.length) | 0])));
    return R.mergeGeos(parts);
  }
  var rp = R.rng(def.seed + 21);
  notes.forEach(function (n, ni) {
    if (n.jump) {
      if (ni % 2 === 0) return;
    } else if (n.sev > 3) return;
    var i0 = n.i, outside = n.jump ? (rp() < 0.5 ? 1 : -1) : (n.dir === 'L' ? 1 : -1); // +1 = vpravo
    // šípové tabule na vonkajšej strane zákruty
    if (!n.jump) {
      var mid = (n.i + Math.floor((n.end - n.i) / 2)) % N;
      for (var c = -1; c <= 1; c++) {
        var ii = (mid + c * 4 + N) % N, nxL = tz[ii], nzL = -tx[ii], off = HW + 3.3;
        var x = xs[ii] - nxL * outside * off, z = zs[ii] - nzL * outside * off;
        var gB = new THREE.Group();
        var post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.08), postMat); post.position.y = 0.6; gB.add(post);
        var pan = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.04), chevMatR); pan.position.y = 1.25; gB.add(pan);
        gB.rotation.y = Math.atan2(tx[ii], tz[ii]) + (outside > 0 ? Math.PI : 0); // panel smeruje k autu
        var flip = outside < 0; if (flip) pan.scale.x = -1;
        addProp(gB, x, z, 0.35, 15);
      }
      // balíky slamy pri vlásenkach
      if (n.sev <= 2) for (var hb = -2; hb <= 2; hb++) {
        var i3 = (mid + hb * 2 + N) % N, x3 = xs[i3] - tz[i3] * outside * (HW + 2.0), z3 = zs[i3] + tx[i3] * outside * (HW + 2.0);
        var bale = new THREE.Group(), cyl = new THREE.Mesh(baleGeo, vcMat);
        cyl.rotation.z = Math.PI / 2; cyl.position.y = 0.62; bale.add(cyl); bale.rotation.y = Math.atan2(tx[i3], tz[i3]) + Math.PI / 2;
        addProp(bale, x3, z3, 0.75, 250);
      }
    }
    if (rp() < 0.25 && !n.jump) return;
    // diváci za páskou na vnútornej strane
    var side = -outside, cI = n.jump ? n.i + 6 : (n.i + Math.floor((n.end - n.i) / 2)) % N, cnt = 5 + ((rp() * 8) | 0);
    var tapeOff = HW + 9, sOff = HW + 11.5;
    var tp = [];
    for (var t = -6; t <= 6; t += 2) { var it = (cI + t + N) % N; var xx = xs[it] - tz[it] * side * tapeOff, zz = zs[it] + tx[it] * side * tapeOff; tp.push(new THREE.Vector3(xx, W.heightAt(xx, zz) + 0.9, zz)); }
    var tpos = [], tuv = [], tidx = [], ul = 0, posts = [];
    for (var q = 0; q < tp.length; q++) {
      if (q) ul += tp[q].distanceTo(tp[q - 1]);
      tpos.push(tp[q].x, tp[q].y + 0.045, tp[q].z, tp[q].x, tp[q].y - 0.045, tp[q].z); tuv.push(ul / 1.2, 1, ul / 1.2, 0);
      if (q) { var b0 = (q - 1) * 2; tidx.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); }
      posts.push(R.colorGeo(new THREE.BoxGeometry(0.05, 1, 0.05).translate(tp[q].x, tp[q].y - 0.45, tp[q].z), new THREE.Color(0x444444)));
    }
    var tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tpos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); tg.setIndex(tidx); tg.computeVertexNormals();
    var tapeM = new THREE.Mesh(tg, tapeMat); scene.add(tapeM); W.lod.push({ o: tapeM, x: tp[3].x, z: tp[3].z });
    var postM = new THREE.Mesh(R.mergeGeos(posts), vcMat); scene.add(postM); W.lod.push({ o: postM, x: tp[3].x, z: tp[3].z });
    var crowd = [], cy0 = 0, cpx = 0, cpz = 0, cn = 0;
    for (var p2 = 0; p2 < cnt; p2++) {
      var it2 = (cI + Math.round(((p2 / cnt) - 0.5) * 12) + N) % N, off2 = sOff + rp() * 4;
      var xp = xs[it2] - tz[it2] * side * off2 + (rp() - 0.5), zp = zs[it2] + tx[it2] * side * off2 + (rp() - 0.5);
      if (W.distRoad(xp, zp) < HW + 10) continue;
      var pg = person(rp); pg.rotateY(Math.atan2(xs[cI] - xp, zs[cI] - zp) + (rp() - 0.5) * 0.6); pg.translate(xp, W.heightAt(xp, zp), zp);
      crowd.push(pg); cpx += xp; cpz += zp; cn++;
      W.addObst({ x: xp, z: zp, r: 0.35, type: 'person', solid: true });
    }
    if (cn) {
      var cm = new THREE.Mesh(R.mergeGeos(crowd), vcMat); scene.add(cm);
      W.spect.push({ m: cm, y0: 0, ph: rp() * 6, i: cI }); W.lod.push({ o: cm, x: cpx / cn, z: cpz / cn });
    }
  });

  /* --- 12b. smerové stĺpiky popri ceste (v zime vysoké snehové tyče) --- */
  (function () {
    var hgt = winter ? 2.2 : 1.0, parts = [];
    parts.push(R.colorGeo(new THREE.BoxGeometry(0.12, hgt, 0.12).translate(0, hgt / 2, 0), new THREE.Color(winter ? 0xff6a00 : 0xf4f4f4)));
    parts.push(R.colorGeo(new THREE.BoxGeometry(0.13, 0.22, 0.13).translate(0, hgt - 0.2, 0), new THREE.Color(winter ? 0x222222 : 0x111111)));
    parts.push(R.colorGeo(new THREE.BoxGeometry(0.135, 0.08, 0.135).translate(0, hgt - 0.24, 0), new THREE.Color(winter ? 0xffffff : 0xffa000)));
    var geo = R.mergeGeos(parts), list = [];
    for (var i = 0; i < N; i += 12) for (var sd = -1; sd <= 1; sd += 2) {
      var off = HW + 1.4, x = xs[i] + tz[i] * sd * off, z = zs[i] - tx[i] * sd * off;
      if (W.distRoad(x, z) < HW + 1) continue;
      list.push([x, W.heightAt(x, z) - 0.05, z]);
    }
    var im = new THREE.InstancedMesh(geo, vcMat, list.length);
    list.forEach(function (l, i) { mtx.makeTranslation(l[0], l[1], l[2]); im.setMatrixAt(i, mtx); });
    im.frustumCulled = false; scene.add(im);
  })();

  /* --- 13. štart/cieľ: brána, čiara, oblúk --- */
  (function () {
    var i = 0, nx = tz[i], nz = -tx[i], y = W.heightAt(xs[i], zs[i]);
    var gate = new THREE.Group();
    var pm = new THREE.MeshLambertMaterial({ color: 0x2b2f36 });
    var p1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.5, 0.5), pm), p2 = p1.clone();
    p1.position.set(HW + 1.6, 3.25, 0); p2.position.set(-HW - 1.6, 3.25, 0); gate.add(p1); gate.add(p2);
    var banTex = R.canvasTex(512, 64, function (g, w, h) {
      g.fillStyle = '#c4161c'; g.fillRect(0, 0, w, h);
      for (var k = 0; k < 64; k++) { g.fillStyle = (k + (k / 32 | 0)) % 2 ? '#111' : '#fff'; g.fillRect(k * 8, 0, 8, 8); g.fillRect(k * 8 + ((k % 2) ? 0 : 0), h - 8, 8, 8); }
      for (var k2 = 0; k2 < 64; k2++) { g.fillStyle = k2 % 2 ? '#fff' : '#111'; g.fillRect(k2 * 8, h - 8, 8, 8); }
      g.fillStyle = '#fff'; g.font = 'bold 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RALLYE TATRY', w / 2, h / 2 + 1);
    });
    var ban = new THREE.Mesh(new THREE.BoxGeometry(2 * HW + 3.7, 1.2, 0.25), [pm, pm, pm, pm, new THREE.MeshLambertMaterial({ map: banTex }), new THREE.MeshLambertMaterial({ map: banTex })]);
    ban.position.y = 6.0; gate.add(ban);
    gate.position.set(xs[i], y, zs[i]); gate.rotation.y = Math.atan2(tx[i], tz[i]); scene.add(gate);
    W.addObst({ x: xs[i] + nx * (HW + 1.6), z: zs[i] + nz * (HW + 1.6), r: 0.4, type: 'post', solid: true });
    W.addObst({ x: xs[i] - nx * (HW + 1.6), z: zs[i] - nz * (HW + 1.6), r: 0.4, type: 'post', solid: true });
    // šachovnicová čiara
    var ct = R.canvasTex(128, 16, function (g, w, h) { for (var a = 0; a < 16; a++) for (var b = 0; b < 2; b++) { g.fillStyle = (a + b) % 2 ? '#111' : '#f4f4f4'; g.fillRect(a * 8, b * 8, 8, 8); } });
    var pos = [], uv = [];
    var cnr = function (o, s) { var x = xs[0] + nx * o + tx[0] * s, z = zs[0] + nz * o + tz[0] * s; pos.push(x, W.heightAt(x, z) + 0.08, z); };
    cnr(-HW, -0.6); cnr(HW, -0.6); cnr(HW, 0.6); cnr(-HW, 0.6); uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals();
    var line = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: ct, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    scene.add(line);
  })();

  /* --- 14. dedinka: niekoľko domov popri trati --- */
  (function () {
    var rh = R.rng(def.seed + 55), wallC = [0xe8e0cc, 0xd9c9a3, 0xf2efe6, 0xcfd8d0], roofC = winter ? [0xeef2f6] : [0x8a3324, 0x5b3a2a, 0x6a6f74];
    var segI = (N * (0.35 + rh() * 0.3)) | 0, made = 0;
    for (var t = 0; t < 40 && made < 6; t++) {
      var i = (segI + t * 9) % N, side = t % 2 ? 1 : -1, off = HW + 16 + rh() * 8;
      var x = xs[i] + tz[i] * side * off, z = zs[i] - tx[i] * side * off;
      if (W.distRoad(x, z) < HW + 13) continue;
      var h = new THREE.Group(), wv = 6 + rh() * 3, dv = 8 + rh() * 4, hp = [], wp = [];
      hp.push(R.colorGeo(new THREE.BoxGeometry(wv, 3.2, dv).translate(0, 1.6, 0), new THREE.Color(wallC[(rh() * 4) | 0])));
      hp.push(R.colorGeo(new THREE.CylinderGeometry(0.01, wv * 0.72, 3.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, dv / wv).translate(0, 4.8, 0), new THREE.Color(roofC[(rh() * roofC.length) | 0])));
      var winC = new THREE.Color(night ? 0xffd27a : 0x2a3138);
      for (var wI = 0; wI < 3; wI++) { wp.push(R.colorGeo(new THREE.PlaneGeometry(0.9, 1.0).rotateY(Math.PI / 2).translate(wv / 2 + 0.01, 1.8, (wI - 1) * dv * 0.28), winC)); wp.push(R.colorGeo(new THREE.PlaneGeometry(0.9, 1.0).rotateY(-Math.PI / 2).translate(-wv / 2 - 0.01, 1.8, (wI - 1) * dv * 0.28), winC)); }
      h.add(new THREE.Mesh(R.mergeGeos(hp), vcMat)); h.add(new THREE.Mesh(R.mergeGeos(wp), R.tex.vcb || (R.tex.vcb = new THREE.MeshBasicMaterial({ vertexColors: true }))));
      h.position.set(x, W.heightAt(x, z) - 0.3, z); h.rotation.y = Math.atan2(tx[i], tz[i]);
      scene.add(h); made++;
      W.addObst({ x: x, z: z, r: Math.min(wv, dv) / 2 + 0.5, type: 'house', solid: true });
    }
  })();

  /* --- 15. pomôcky pre čas a sneženie --- */
  if (winter) {
    var sn = 1400, sp3 = new Float32Array(sn * 3), rs2 = R.rng(3);
    for (var s3 = 0; s3 < sn; s3++) { sp3[s3 * 3] = (rs2() - 0.5) * 120; sp3[s3 * 3 + 1] = rs2() * 50; sp3[s3 * 3 + 2] = (rs2() - 0.5) * 120; }
    var sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp3, 3));
    var snowTex = R.canvasTex(32, 32, function (g) { var gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
    var snow = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 0.35, map: snowTex, transparent: true, depthWrite: false, opacity: 0.9 }));
    snow.frustumCulled = false; scene.add(snow); W.snow = snow;
  }
  W.update = function (dt, cam, t) {
    if (W.snow) {
      var p = W.snow.geometry.attributes.position, a = p.array;
      for (var i = 0; i < a.length; i += 3) {
        a[i + 1] -= dt * 3.2; a[i] += Math.sin(t * 0.7 + i) * dt * 0.6;
        if (a[i + 1] < 0) { a[i + 1] += 50; }
      }
      p.needsUpdate = true; W.snow.position.set(Math.round(cam.position.x / 120) * 120 * 0 + cam.position.x - 0, cam.position.y - 20, cam.position.z);
    }
    W.sky.position.copy(cam.position);
    if (W.mount) W.mount.position.set(cam.position.x, 0, cam.position.z);
    if (W.stars) W.stars.position.copy(cam.position);
    if (W.moon) W.moon.position.fromArray(P.sunDir).normalize().multiplyScalar(1400).add(cam.position), W.moon.lookAt(cam.position);
    if (W.clouds) W.clouds.forEach(function (c) { c.position.x += dt * 2; });
    W.sun.position.fromArray(P.sunDir).multiplyScalar(100).add(cam.position); W.sun.target.position.copy(cam.position); W.sun.target.updateMatrixWorld();
  };
  return W;
};
