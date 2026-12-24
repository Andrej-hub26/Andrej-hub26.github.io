'use strict';
/* ===== Veľká železnica – koľaje, mosty, tunely, priecestia, stanice a mestá ===== */
V.initTrack = function (W) {
  var root = W.root, HALF = V.HALF, mVC = W.mVC, mWall = W.mWall;
  var tubeMat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }), blackM = new THREE.MeshBasicMaterial({ color: 0x050506, fog: false }), brightM = W.mBright = new THREE.MeshBasicMaterial({ color: 0xdfeaf2, fog: false });
  W.tunnels = new THREE.Group(); W.scene.add(W.tunnels);

  function frames(P, a, b, st) { // body osi s normálami, relatívne k prvému bodu
    var o = [], n = P.length / 3 - 1, x0 = P[a * 3], y0 = P[a * 3 + 1], z0 = P[a * 3 + 2];
    for (var i = a; ; i = Math.min(b, i + st)) { var p = Math.max(0, i - 1), q = Math.min(n, i + 1), tx = P[q * 3] - P[p * 3], tz = P[q * 3 + 2] - P[p * 3 + 2], l = Math.hypot(tx, tz); o.push({ x: P[i * 3] - x0, y: P[i * 3 + 1] - y0, z: P[i * 3 + 2] - z0, tx: tx / l, tz: tz / l, nx: tz / l, nz: -tx / l, i: i }); if (i === b) break; }
    o.o = [x0, y0, z0]; return o;
  }
  /* pás: body profilu [odsadenie, výška] natiahnuté pozdĺž osi */
  function strip(g, F, prof, cols, ks, uv) { for (var i = 0; i < F.length - 1; i++) { var A = F[i], B = F[i + 1]; for (var k = 0; k < prof.length - 1; k++) { var p = prof[k], q = prof[k + 1]; g.quad([A.x + A.nx * p[0], A.y + p[1], A.z + A.nz * p[0]], [B.x + B.nx * p[0], B.y + p[1], B.z + B.nz * p[0]], [B.x + B.nx * q[0], B.y + q[1], B.z + B.nz * q[0]], [A.x + A.nx * q[0], A.y + q[1], A.z + A.nz * q[0]], cols[k % cols.length], ks ? ks[k] : 1, uv && g.u ? [A.i * 1.6, k * 0.7, B.i * 1.6, k * 0.7 + Math.abs(q[0] - p[0]) * 0.4] : null); } } }
  var mBed = new THREE.MeshLambertMaterial({ vertexColors: true, map: V.canvasTex(128, 128, function (c, w, h) { var r = V.rng(4); c.fillStyle = '#c4c4c4'; c.fillRect(0, 0, w, h); for (var i = 0; i < 2600; i++) { var q = 110 + r() * 145 | 0; c.fillStyle = 'rgb(' + q + ',' + q + ',' + (q - 4) + ')'; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } c.fillStyle = '#fff'; c.fillRect(0, h - 6, 6, 6); c.fillRect(0, 0, 6, 6); c.fillRect(w - 6, 0, 6, 6); c.fillRect(w - 6, h - 6, 6, 6); }, true) });
  var BAL = 0x8f877d, grass = new THREE.Color(), mix = {};
  V.railProf = [[0.70, 0.08], [0.70, 0.28], [0.80, 0.28], [0.80, 0.08]];
  function railBed(g, P, a, b, ds, dy, isB, gc) {
    var F = frames(P, a, b, 1); dy = dy || 0;
    g.jit = 0.12; if (!isB) strip(g, F, [[-10, -1.9], [-3.3, -0.72], [-2, dy], [2, dy], [3.3, -0.72], [10, -1.9]], [gc, BAL, 0xa39a90, BAL, gc], [0.95, 0.85, 1, 0.85, 0.95], true); g.jit = 0;
    var RP = V.railProf, L = RP.map(function (p) { return [-p[0], p[1]]; }).reverse(); strip(g, F, RP, [0x6b5a4c, 0xc9ced4, 0x6b5a4c]); strip(g, F, L, [0x6b5a4c, 0xc9ced4, 0x6b5a4c]);
    var len = (b - a) * ds, n = Math.max(1, Math.round(len / 0.95)), r = V.rng(a * 7 + n);
    for (var i = 0; i < n; i++) { var s = (i + 0.5) / n * (F.length - 1), k = Math.min(F.length - 2, s | 0), t = s - k, A = F[k], B = F[k + 1]; g.push(); g.at(V.lerp(A.x, B.x, t), V.lerp(A.y, B.y, t) + dy, V.lerp(A.z, B.z, t), Math.atan2(A.tx, A.tz)); g.box(0, 0, 0, 2.7, 0.1, 0.3, [0x55483c, 0x5f5145, 0x4b3f35][(r() * 3) | 0]); g.pop(); }
    return F;
  }
  function gcol(x, z) { W.bioMix(W.temp(x, z), mix); grass.copy(V.BIO[mix.a].g1).lerp(V.BIO[mix.b].g1, mix.k); return grass.clone(); }

  function bridge(S, R, gr) {
    var a = Math.max(0, R[0] - 3), b = Math.min(S.N, R[1] + 3), F = frames(S.P, a, b, 1), g = new V.Geo(), len = (b - a) * S.ds, steel = len > 70 ? 0x8a3b2c : 0x4d6b7d;
    strip(g, F, [[-2.9, -0.9], [-2.9, 0.02], [2.9, 0.02], [2.9, -0.9]], [0x7d7a74, 0x8f8a82, 0x7d7a74]); strip(g, F, [[2.9, -0.9], [-2.9, -0.9]], [0x44423f]);
    [-1, 1].forEach(function (sd) {
      var x = 2.75 * sd, pr = sd > 0 ? [[x, -3.1], [x, -0.9]] : [[x, -0.9], [x, -3.1]], p2 = pr.map(function (p) { return [p[0] - 0.0, p[1]]; }).reverse(); strip(g, F, sd > 0 ? p2 : p2, [steel], [0.9]); strip(g, F, pr, [steel], [0.8]);
      for (var i = 0; i < F.length; i++) { var f = F[i], X = f.x + f.nx * 3 * sd, Z = f.z + f.nz * 3 * sd; g.push(); g.at(X, f.y, Z, Math.atan2(f.tx, f.tz)); g.box(0, 0, 0, 0.1, 1.15, 0.1, 0xd8d8d8); if (len > 70) { g.box(0, -3.1, 0, 0.3, 2.2, 0.3, steel, { top: steel }); if (i < F.length - 1) { g.box(0, 1.1, S.ds / 2, 0.08, 0.08, S.ds, 0xd8d8d8); g.box(0, 0.6, S.ds / 2, 0.06, 0.06, S.ds, 0xd8d8d8); } } else if (i < F.length - 1) g.box(0, 1.1, S.ds / 2, 0.08, 0.08, S.ds, 0xd8d8d8); g.pop(); }
    });
    if (len > 95) { // oceľová priehradová nadstavba uprostred
      var m0 = Math.round(F.length / 2 - 8), m1 = m0 + 16; for (var i2 = Math.max(0, m0); i2 < Math.min(F.length - 1, m1); i2 += 2) { var A = F[i2], B = F[Math.min(F.length - 1, i2 + 2)], e = i2 === m0, l2 = i2 + 2 >= m1;[-1, 1].forEach(function (sd) { var ax = A.x + A.nx * 3.3 * sd, az = A.z + A.nz * 3.3 * sd, bx = B.x + B.nx * 3.3 * sd, bz = B.z + B.nz * 3.3 * sd; V.beam(g, [ax, A.y - 0.5, az], [ax, A.y + 7.5, az], 0.34, steel); if (l2) V.beam(g, [bx, B.y - 0.5, bz], [bx, B.y + 7.5, bz], 0.34, steel); V.beam(g, [ax, A.y + 7.5, az], [bx, B.y + 7.5, bz], 0.4, steel); if ((i2 - m0) / 2 % 2) V.beam(g, [ax, A.y, az], [bx, B.y + 7.5, bz], 0.24, steel); else V.beam(g, [ax, A.y + 7.5, az], [bx, B.y, bz], 0.24, steel); }); V.beam(g, [A.x - A.nx * 3.3, A.y + 7.5, A.z - A.nz * 3.3], [A.x + A.nx * 3.3, A.y + 7.5, A.z + A.nz * 3.3], 0.3, steel); }
    }
    var np = Math.max(1, Math.round(len / 26)); for (var k = 1; k < np + (len < 30 ? 1 : 0); k++) { var f = F[Math.min(F.length - 1, Math.round(k / (np + (len < 30 ? 1 : 0)) * (F.length - 1)))], ty = W.terrain(f.x + F.o[0], f.z + F.o[2]).h - F.o[1] - 3, h = f.y - 3.1 - ty; if (h < 1.5) continue; g.push(); g.at(f.x, ty, f.z, Math.atan2(f.tx, f.tz)); g.box(0, 0, 0, 7.4, h, 3.2, 0x9a938a, { taper: 0.82, taperZ: 0.7 }); g.box(0, h - 0.7, 0, 7, 0.7, 2.9, 0xb0a99f); g.box(0, 0, 0, 9, 3.4, 4.6, 0x857e75); g.pop(); }
    var m = g.mesh(mVC); m.position.set(F.o[0], F.o[1], F.o[2]); gr.add(m);
  }
  V.beam = function (g, A, B, w, col) { var dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz), h = Math.hypot(dx, dz); g.push(); g.at(A[0], A[1], A[2], Math.atan2(dx, dz), Math.atan2(h, dy)); g.box(0, 0, 0, w, l, w, col); g.pop(); };

  var ARC = []; (function () { ARC.push([-3.3, -0.6], [-3.5, 2.6]); for (var i = 0; i <= 8; i++) { var a = Math.PI - i / 8 * Math.PI; ARC.push([Math.cos(a) * 3.5, 2.8 + Math.sin(a) * 3.5]); } ARC.push([3.5, 2.6], [3.3, -0.6]); })();
  function arcPlane(g, z, fl, col) { for (var i = 1; i < ARC.length - 1; i++) { var A = [ARC[0][0], ARC[0][1], z], B = [ARC[i][0], ARC[i][1], z], C = [ARC[i + 1][0], ARC[i + 1][1], z]; if (fl) g.tri(A, C, B, col); else g.tri(A, B, C, col); } }
  function portal(S, i, dir, gr, tg, nm) { // čelo tunela; dir = smer dovnútra
    var F = frames(S.P, Math.max(0, i - 1), Math.min(S.N, i + 1), 1), f = F[1], ry = Math.atan2(f.tx * dir, f.tz * dir), g = new V.Geo(), c1 = 0x9a8f80, c2 = 0xb8ab98, x = F.o[0] + f.x, y = F.o[1] + f.y, z = F.o[2] + f.z; g.jit = 0.06;
    // predná stena okolo oblúka (hľadí k -z)
    var top = 9.6, w = 7.6; for (var k = 1; k < ARC.length - 2; k++) { var A = ARC[k], B = ARC[k + 1]; g.quad([A[0], A[1], 0], [B[0], B[1], 0], [B[0], top, 0], [A[0], top, 0], c1); if (!(k === 1)) g.quad([B[0], B[1], -0.35], [A[0], A[1], -0.35], [A[0] * 1.17, 2.8 + (A[1] - 2.8) * 1.17, -0.35], [B[0] * 1.17, 2.8 + (B[1] - 2.8) * 1.17, -0.35], c2); }
    [-1, 1].forEach(function (s) { g.box(s * (w + 3.5) / 2, -3, 0.5, w - 3.5, top + 3, 1, c1); g.box(s * w, -3, 2, 1.4, top + 3.6, 5, c2); g.box(s * (w + 6), -4, 3.5, 11, 9.4, 1.4, c1, { taper: 1 }); });
    for (k = 1; k < ARC.length - 2; k++) g.quad([ARC[k + 1][0], ARC[k + 1][1], 0], [ARC[k][0], ARC[k][1], 0], [ARC[k][0], top, 0], [ARC[k + 1][0], top, 0], c1);
    g.box(0, top, 0.4, w * 2 + 2, 0.9, 2, c2); g.box(0, top - 1, 8.2, w * 2, 1.4, 16, 0x6f7a50); g.box(-w, -2, 8, 0.8, top + 1.4, 16, c1); g.box(w, -2, 8, 0.8, top + 1.4, 16, c1);
    var m = g.mesh(mVC); m.position.set(x, y, z); m.rotation.y = ry; gr.add(m);
    var b = new V.Geo(); arcPlane(b, 0.6, false, 0x000000); var bm = new THREE.Mesh(b.geo(), blackM); bm.position.copy(m.position); bm.rotation.y = ry; gr.add(bm);
    var d = new V.Geo(); arcPlane(d, 0.62, true, 0xffffff); var dm = new THREE.Mesh(d.geo(), brightM); dm.position.copy(m.position); dm.rotation.y = ry; tg.add(dm);
  }
  function tunnel(L, R, gr) {
    var S = L.S, tg = new THREE.Group(), F = frames(S.P, R[0], R[1], 2), g = new V.Geo(), prof = ARC.slice().reverse(); g.jit = 0.12;
    strip(g, F, prof, [0x5c5148, 0x6b5f54, 0x64584e]); g.jit = 0; for (var i = 2; i < F.length - 1; i += 4) { var f = F[i]; g.push(); g.at(f.x, f.y, f.z, Math.atan2(f.tx, f.tz)); g.box(-3.1, 3.2, 0, 0.35, 0.3, 0.7, 0x333333); g.pop(); }
    var m = g.mesh(tubeMat); m.position.set(F.o[0], F.o[1], F.o[2]); tg.add(m);
    var l = new V.Geo(); for (i = 2; i < F.length - 1; i += 4) { f = F[i]; l.push(); l.at(f.x, f.y, f.z, Math.atan2(f.tx, f.tz)); l.box(-2.95, 3.25, 0, 0.1, 0.2, 0.6, 0xffe0a0); l.pop(); } var lm = l.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); lm.position.copy(m.position); tg.add(lm);
    portal(S, R[0], 1, gr, tg); portal(S, R[1], -1, gr, tg); tg.visible = false; W.tunnels.add(tg); (L.tg || (L.tg = [])).push({ g: tg, a: R[0], b: R[1] });
  }

  /* priecestie s cestou, závorami a čakajúcimi autami */
  function crossing(L, gr) {
    var S = L.S, i = L.cross, P = S.P, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], F = frames(P, i - 1, i + 1, 1)[1], ry = Math.atan2(F.tx, F.tz), g = new V.Geo(), n = [], q, r = V.rng(i * 31 + 5);
    for (q = -14; q <= 14; q++) { var o = q * 5, wx = x + F.nx * o, wz = z + F.nz * o, ty = Math.abs(o) < 11 ? y + (Math.abs(o) < 3 ? 0.27 : 0.16) : W.gridY(wx, wz) + 0.35; n.push([o, Math.max(ty, Math.abs(o) < 26 ? W.gridY(wx, wz) + 0.3 : -1e9) - y]); }
    var road = 0x55565a, sh = 0x8a8070; for (q = 0; q < n.length - 1; q++) { var A = n[q], B = n[q + 1]; g.quad([A[0], A[1], 2.8], [B[0], B[1], 2.8], [B[0], B[1], -2.8], [A[0], A[1], -2.8], road); g.quad([A[0], A[1] - 1.6, 4.6], [B[0], B[1] - 1.6, 4.6], [B[0], B[1], 2.8], [A[0], A[1], 2.8], sh); g.quad([A[0], A[1], -2.8], [B[0], B[1], -2.8], [B[0], B[1] - 1.6, -4.6], [A[0], A[1] - 1.6, -4.6], sh); if (Math.abs(A[0]) > 9 && q % 2) g.quad([A[0], A[1] + 0.03, 0.09], [A[0] + 3, V.lerp(A[1], B[1], 0.6) + 0.03, 0.09], [A[0] + 3, V.lerp(A[1], B[1], 0.6) + 0.03, -0.09], [A[0], A[1] + 0.03, -0.09], 0xe8e8e8); }
    [-1, 1].forEach(function (s) { g.push(); g.at(s * 5.6, 0, s * 3.6); g.box(0, -1, 0, 0.24, 4.6, 0.24, 0xe9e9e9); g.box(0, 0, 0, 0.8, 1.3, 0.8, 0x777b80); for (var a = -1; a <= 1; a += 2) { g.push(); g.at(s * 0.14, 3.3, 0, 0, a * 0.8); g.box(0, -0.9, 0, 0.08, 1.8, 0.24, 0xf4f4f4, {}); g.box(s * 0.05, -0.9, 0, 0.06, 0.45, 0.25, 0xd0201a); g.box(s * 0.05, 0.45, 0, 0.06, 0.45, 0.25, 0xd0201a); g.pop(); } g.box(s * 0.1, 2.1, 0, 0.16, 0.5, 1.2, 0x18181a); g.pop(); var cnt = 1 + (r() * 3 | 0); for (var c = 0; c < cnt; c++) { var o = s * (10.5 + c * 6.2), k = V.clamp(Math.round(o / 5) + 14, 0, 28); g.push(); g.at(o, n[k][1], s * 1.35, s > 0 ? -Math.PI / 2 : Math.PI / 2); V.carGeo(g, V.pick([0xc8261e, 0x2a62b8, 0xe8e8ea, 0x2c2c30, 0xe8b020, 0x3a8a4a], r)); g.pop(); } });
    var m = g.mesh(mVC, true); m.receiveShadow = true; m.position.set(x, y, z); m.rotation.y = ry; gr.add(m);
    var bars = []; [-1, 1].forEach(function (s) { var b = new V.Geo(); for (var k = 0; k < 6; k++) b.box(0, 0, -(k + 0.5) * s, 0.12, 0.14, 1, k % 2 ? 0xd0201a : 0xf4f4f4, { bot: 1 }); var bm = b.mesh(mVC); bm.position.set(s * 5.6, 1.2, s * 3.6); m.add(bm); bars.push({ m: bm, s: s }); var l = new V.Geo(); l.box(0, 0, 0, 0.1, 0.32, 0.32, 0xff2a1a); var l1 = l.mesh(W.mGlow), l2 = l1.clone(); l1.position.set(s * 5.8, 2.2, s * 3.6 - 0.35); l2.position.set(s * 5.8, 2.2, s * 3.6 + 0.35); m.add(l1, l2); bars.push({ l1: l1, l2: l2 }); });
    L.bars = bars; L.barK = 0;
  }

  /* návestidlo / značka */
  function sign(gr, x, y, z, ry, draw) { var g = new V.Geo(); g.box(0, 0, 0, 0.16, 3.4, 0.16, 0x9a9da2); draw(g); var m = g.mesh(mVC); m.position.set(x, y, z); m.rotation.y = ry; gr.add(m); }

  /* --- stavanie a rušenie trate okolo kamery --- */
  var live = {};
  function makeLink(L) {
    var gr = new THREE.Group(), S = L.S, k, PC = 24, pcs = [];
    var noBed = []; L.brg.forEach(function (R) { noBed.push([R[0] - 1, R[1] + 1]); });
    function isB(i) { for (var q = 0; q < noBed.length; q++) if (i >= noBed[q][0] && i < noBed[q][1]) return true; return false; }
    function run(P, a, b, dy) { for (var i = a; i < b;) { var B = isB(i), e = i; while (e < b && e - i < PC && isB(e) === B) e++; pcs.push([P, i, e, B, dy]); i = e; } }
    run(S.P, 0, S.N, 0); if (L.q) { var P = L.q.P; for (var i = 0; i < L.q.N; i += PC) pcs.push([P, i, Math.min(L.q.N, i + PC), false, -0.012]); }
    L.todo = pcs; L.gr = gr; root.add(gr); L.pcMesh = [];
    L.brg.forEach(function (R) { bridge(S, R, gr); }); L.tun.forEach(function (R) { tunnel(L, R, gr); }); if (L.cross) crossing(L, gr);
  }
  function piece(L, q) { var g = new V.Geo(); g.u = []; var P = q[0], F = railBed(g, P, q[1], q[2], L.S.ds, q[4], q[3], gcol(P[q[1] * 3], P[q[1] * 3 + 2])), m; if (P === L.S.P && !q[3]) poles(g, F, L); m = g.mesh(mBed); m.receiveShadow = true; m.position.set(F.o[0], F.o[1], F.o[2]); m.userData.i = q[1]; m.userData.q = P !== L.S.P; L.gr.add(m); L.pcMesh.push(m); return m; }
  function poles(g, F, L) { var sd = L.side > 0 ? -1 : 1; for (var i = 0; i < F.length - 1; i++) { var f = F[i], n = f.i; if (n % 12 || n < 12 || n > L.S.N - 14 || L.S.fl[n] === 2 || L.cross && Math.abs(L.cross - n) < 4) continue; g.push(); g.at(f.x + f.nx * 5.4 * sd, f.y - 1.4, f.z + f.nz * 5.4 * sd, Math.atan2(f.tx, f.tz)); g.box(0, 0, 0, 0.24, 7.6, 0.24, 0x6a5038, { taper: 0.7 }); g.box(0, 6.6, 0, 1.9, 0.14, 0.14, 0x6a5038); [-0.8, -0.4, 0.4, 0.8].forEach(function (x) { g.box(x, 6.74, 0, 0.1, 0.18, 0.1, 0xe8f0f0); }); g.pop(); } }
  W.streamTracks = function (x, z, R, budget) {
    var i0 = Math.round(x / V.CS), j0 = Math.round(z / V.CS), n = Math.ceil(R / V.CS) + 1, seen = {}, made = 0;
    for (var i = -n; i <= n; i++) for (var j = -n; j <= n; j++) for (var d = 0; d < 2; d++) {
      var L = W.link(i0 + i, j0 + j, d); if (!W.built(L) && L !== W.building) continue; var P = L.S.P, best = 1e9; for (var q = 0; q <= L.S.N; q += 12) best = Math.min(best, Math.hypot(P[q * 3] - x, P[q * 3 + 2] - z)); if (best > R + (live[L.key] ? 120 : 0)) continue; seen[L.key] = 1;
      if (!live[L.key]) { if (made >= budget) continue; makeLink(L); live[L.key] = L; made++; }
      while (L.todo.length && made < budget) { piece(L, L.todo.shift()); made++; }
    }
    for (var k in live) if (!seen[k]) { L = live[k]; V.dispose(L.gr); (L.tg || []).forEach(function (t) { V.dispose(t.g); }); L.tg = null; L.gr = null; L.bars = null; delete live[k]; }
    W.streamSites(x, z, R + 60, budget > 5 ? 9 : 1); return made;
  };
  W.rebuildLink = function (L) { if (live[L.key]) { V.dispose(L.gr); (L.tg || []).forEach(function (t) { V.dispose(t.g); }); L.tg = null; L.gr = null; delete live[L.key]; } };
  W.liveLinks = live;
  /* závory sa zavrú, keď je vlak blízko */
  W.updCross = function (dt, x, z, tm) { var ring = false; for (var k in live) { var L = live[k]; if (!L.bars) continue; var P = L.S.P, i = L.cross, d = Math.hypot(P[i * 3] - x, P[i * 3 + 2] - z), on = d < 210; L.barK = V.clamp(L.barK + (on ? dt : -dt) * 0.8, 0, 1); L.bars.forEach(function (b) { if (b.m) b.m.rotation.x = -b.s * (1 - V.smooth(0, 1, L.barK)) * 1.35 * -1; else { var f = Math.floor(tm * 2.4) % 2; b.l1.visible = on && !!f; b.l2.visible = on && !f; } }); if (on && d < 150) ring = true; } return ring; };

  /* ================= STANICE A MESTÁ ================= */
  var liveS = {}, WALLS = [0xe8d8b8, 0xd9b48a, 0xc98a6a, 0xe6e2d6, 0xb9c7c9, 0xe0c25f, 0xa9bfa0], ROOFS = [0x8f3a2a, 0x7a3024, 0x5a4a42, 0x46505c, 0xa5482f];
  function house(g, x, z, ry, r, big, y) {
    var w = big ? 11 + r() * 5 : 7 + r() * 3, l = big ? 14 + r() * 8 : 9 + r() * 4, fl = big ? 3 + (r() * 4 | 0) : 1 + (r() * 2 | 0), h = fl * 3.1 + 0.4, wc = V.pick(WALLS, r), rc = V.pick(ROOFS, r);
    g.push(); g.at(x, y || 0, z, ry); g.box(0, -1.5, 0, w + 0.3, 1.9, l + 0.3, 0x8a857c); g.box(0, 0.4, 0, w, h, l, wc, { uv: [Math.round(w / 3), fl, Math.round(l / 3)], noTop: 1 });
    if (big) { g.box(0, h + 0.4, 0, w + 0.5, 0.7, l + 0.5, 0x6d6a66); g.box(w * 0.2, h + 1.1, 0, 2.4, 1.6, 3, 0x8a8782); } else { g.roof(0, h + 0.3, 0, w + 1.1, 3 + r(), l + 1.1, rc, wc); g.box(w * 0.22, h + 1, l * 0.2, 0.8, 3.2, 0.8, 0x8f5a48); g.box(0, 0.4, l / 2 + 0.03, 1.2, 2.2, 0.1, 0x5a3a26); }
    g.pop();
  }
  V.carGeo = function (g, c) { g.box(0, 0.35, 0, 1.75, 0.62, 4.1, c, { taper: 0.96 }); g.box(0, 0.97, -0.15, 1.6, 0.58, 2.3, 0x25303c, { taper: 0.8, top: c });[[-0.8, 1.3], [0.8, 1.3], [-0.8, -1.3], [0.8, -1.3]].forEach(function (p) { g.wheel(p[0], 0.34, p[1], 0.34, 0.22, 8, 0x151515, 0x9a9a9a); }); g.box(0, 0.6, 2.04, 1.3, 0.16, 0.06, 0xfff4c8); g.box(0, 0.6, -2.04, 1.4, 0.16, 0.06, 0xc01a1a); };
  function person(g, x, y, z, r) { var c = V.pick([0xd0402a, 0x2a62b8, 0x2f8a4a, 0xe0b030, 0x7a3a9a, 0xe8e8e8, 0x333a48], r); g.push(); g.at(x, y, z, r() * 6); g.box(-0.11, 0, 0, 0.16, 0.82, 0.18, 0x2a3040); g.box(0.11, 0, 0, 0.16, 0.82, 0.18, 0x2a3040); g.box(0, 0.8, 0, 0.46, 0.64, 0.26, c, { taper: 0.9 }); g.box(-0.29, 0.82, 0, 0.12, 0.6, 0.14, c); g.box(0.29, 0.82, 0, 0.12, 0.6, 0.14, c); g.ball(0, 1.62, 0, 0.17, 6, 0xe0b090); g.box(0, 1.68, -0.03, 0.34, 0.13, 0.32, V.pick([0x3a2718, 0x1c1410, 0xb08040], r)); g.pop(); }
  V.personGeo = person;
  /* priemyselné areály, stred [0,0], predok k trati (-x je trať) */
  var FAC = {
    mesto: function (g, r) { // kostol a námestie
      g.box(0, 0, 0, 30, 0.35, 34, 0xb5aa98); g.push(); g.at(6, 0.3, 0); g.box(0, 0, 3, 9, 9, 16, 0xeee6d4, { uv: [2, 2, 4], noTop: 1 }); g.roof(0, 9, 3, 10, 6, 17, 0x8f3a2a, 0xeee6d4); g.box(0, 0, -8, 6, 17, 6, 0xf4eddd); g.cyl(0, 17, -8, 4.4, 0, 9, 4, 0x3f6b5c); g.box(0, 13, -11.05, 2, 2, 0.1, 0x2a3040); g.box(0, 26, -8, 0.2, 2, 0.2, 0xe0b040); g.box(0, 27, -8, 1.1, 0.2, 0.2, 0xe0b040); g.pop(); g.cyl(-7, 0.3, 6, 3, 3, 0.8, 12, 0xa8a196, { top: 0x4f9ab8 }); g.cyl(-7, 0.3, 6, 0.5, 0.3, 2.4, 6, 0xa8a196);
    },
    bana: function (g, r) { // ťažná veža
      g.box(4, 0, 0, 24, 0.4, 40, 0x57524d); g.push(); g.at(4, 0, -4);[[-4, -4], [4, -4], [-4, 4], [4, 4]].forEach(function (p) { V.beam(g, [p[0], 0, p[1]], [p[0] * 0.3, 21, p[1] * 0.3], 0.55, 0x8a3b2c); }); for (var i = 1; i < 6; i++) { var k = 1 - i / 6 * 0.7 * 0.95, a = 4 * k, y = i * 3.5; V.beam(g, [-a, y, -a], [a, y, -a], 0.25, 0x8a3b2c); V.beam(g, [-a, y, a], [a, y, a], 0.25, 0x8a3b2c); V.beam(g, [-a, y, -a], [-a, y, a], 0.25, 0x8a3b2c); V.beam(g, [a, y, -a], [a, y, a], 0.25, 0x8a3b2c); } V.beam(g, [1, 20, 0], [4, 5, 17], 0.6, 0x8a3b2c); g.wheel(-0.7, 22, 0, 2.7, 0.3, 14, 0x2c2c30, 0x55585e); g.wheel(0.7, 22, 0, 2.7, 0.3, 14, 0x2c2c30, 0x55585e); g.pop();
      g.box(5, 0, 17, 14, 8, 10, 0x9a5a48, { uv: [4, 2, 3], noTop: 1 }); g.roof(5, 8, 17, 15, 3, 11, 0x4a4a50, 0x9a5a48); g.jit = 0.25; g.cyl(6, 0, -22, 10, 0, 7.5, 9, 0x1d1d22); g.cyl(-3, 0, -28, 6, 0, 4.4, 8, 0x232328); g.jit = 0;
    },
    lom: function (g, r) { g.jit = 0.2; for (var i = 0; i < 4; i++) { g.box(8 + i * 5, 0, 0, 12, 3.4 * (i + 1), 52 - i * 6, [0xa59d92, 0x96867a, 0x8f6a56, 0xb0a89c][i], { taper: 0.94 }); } g.cyl(-2, 0, 16, 6, 0, 4.6, 8, 0x8d8a84); g.cyl(-2, 0, 5, 5, 0, 4, 8, 0x7d4632); g.jit = 0; g.push(); g.at(-1, 0, -13, 0.6); g.box(0, 0, 0, 3.6, 1.1, 5, 0x2a2a2c); g.box(0, 1.1, 0, 3.2, 2.2, 3.6, 0xe0a820); g.box(0.8, 2, 0.6, 1.3, 1.6, 1.5, 0x30404c); V.beam(g, [0, 2.6, 1.8], [0, 6.4, 5.4], 0.5, 0xe0a820); V.beam(g, [0, 6.4, 5.4], [0, 2.6, 8], 0.4, 0xe0a820); g.box(0, 1.4, 8, 1.7, 1.5, 1.4, 0x3a3a3c); g.pop(); },
    les: function (g, r) { g.box(3, 0, 0, 22, 0.3, 40, 0x8a7350); for (var p = 0; p < 3; p++) for (var i = 0; i < 5; i++) for (var j = 0; j < 5 - i; j++) { g.push(); g.at(0, 0.8 + i * 1.05, -14 + p * 13 + (j - (4 - i) / 2) * 1.25, Math.PI / 2); g.tube(0, 0, -5, 5, 0.6, 0.55, 7, 0x6b4c30, { top: 0xd6b07a }); g.pop(); } g.push(); g.at(13, 0, 16); g.box(0, 0, 0, 8, 3.6, 9, 0x7a5434); g.roof(0, 3.6, 0, 10, 3.4, 11, 0x4d5a3c, 0x7a5434); g.pop(); },
    pila: function (g, r) { g.box(3, 0, 0, 26, 0.3, 42, 0xa89068); g.box(8, 0, -6, 12, 7, 24, 0xa5713f); g.roof(8, 7, -6, 14, 4, 26, 0x8f3a2a, 0xa5713f); g.box(1.9, 0.3, -6, 0.2, 5, 14, 0x2c2018); g.push(); g.at(1, 2.6, -2); g.wheel(0, 0, 0, 2.2, 0.12, 18, 0xc8ccd0, 0xe0e4e8); g.pop(); for (var p = 0; p < 4; p++) for (var i = 0; i < 5; i++) g.box(-1 + (p % 2) * 7, 0.3 + i * 0.55, 11 + (p >> 1) * 5.2, 5.6, 0.45, 3.6, i % 2 ? 0xd9b070 : 0xcda060); },
    farma: function (g, r) { g.box(9, 0, -8, 11, 6, 20, 0x9e2f24); g.roof(9, 6, -8, 13, 5, 22, 0x4c4a4a, 0x9e2f24); g.box(3.4, 0, -8, 0.1, 4, 4, 0xe8e2d4);[[6, 9], [11, 9]].forEach(function (p) { g.cyl(p[0], 0, p[1], 2.3, 2.3, 11, 12, 0xc4c9cc); g.ball(p[0], 11, p[1], 2.3, 12, 0x9aa2a8, 0.7, 1); }); for (var f = 0; f < 3; f++) { g.box(22 + f * 12, -0.5, 0, 11, 0.75, 46, [0xd9b040, 0x7a9a3a, 0xc9a23a][f]); for (var q = 0; q < 10; q++) g.box(17.4 + f * 12 + q * 1.05, 0.2, 0, 0.3, 0.55, 45, [0xe6c25a, 0x5f8a30, 0xdab44c][f]); } for (var c = 0; c < 6; c++) { g.push(); g.at(-1 + r() * 4, 0, 16 + r() * 12, r() * 6); V.cowGeo(g, c); g.pop(); } for (var i = 0; i < 9; i++) { g.box(-4 + i * 1.6, 0, 13.4, 0.18, 1.3, 0.18, 0x7a5a3a); } g.box(2.4, 0.9, 13.4, 13, 0.14, 0.1, 0x7a5a3a); g.box(2.4, 0.4, 13.4, 13, 0.14, 0.1, 0x7a5a3a); },
    ropa: function (g, r) { g.box(6, 0, 0, 28, 0.25, 50, 0x8a7f6c); for (var i = 0; i < 3; i++) { g.push(); g.at(5 + (i % 2) * 8, 0.2, -16 + i * 13, 0.4 * i); g.box(0, 0, 0, 2.4, 0.6, 9, 0x5a5d62); V.beam(g, [-1.1, 0, 0], [0, 5.4, 0], 0.35, 0xd08020); V.beam(g, [1.1, 0, 0], [0, 5.4, 0], 0.35, 0xd08020); V.beam(g, [0, 6.6, -4], [0, 4.7, 4.4], 0.6, 0xd08020); g.box(0, 3.6, 4.2, 0.7, 2.4, 1, 0xd08020); V.beam(g, [0, 3.6, 4.5], [0, 0, 4.5], 0.1, 0x222222); g.box(0, 0.6, -3.6, 1.8, 2.6, 1.4, 0x3a4a5a); g.pop(); }[[-1, 15], [-1, 4]].forEach(function (p) { g.cyl(p[0] + 14, 0, p[1] - 22, 4.6, 4.6, 6, 16, 0xdadde0, { top: 0xb8bcc0 }); }); },
    elektraren: function (g, r) {[[12, -15], [12, 3]].forEach(function (p) { var pr = [[7.6, 0], [5.6, 9], [4.9, 16], [5.6, 23]]; for (var i = 0; i < 3; i++) g.cyl(p[0], pr[i][1], p[1], pr[i][0], pr[i + 1][0], pr[i + 1][1] - pr[i][1], 18, 0xcfcac2, { open: 1 }); g.cyl(p[0], 22, p[1], 5.4, 5.4, 0.3, 18, 0x8f8a84); }); g.box(0, 0, 6, 9, 11, 26, 0x8d97a0, { uv: [3, 3, 8] }); g.cyl(1, 11, 14, 1.3, 1, 20, 10, 0xd8d4cc); g.cyl(1, 27, 14, 1.12, 1.06, 2, 10, 0xc0281e); g.jit = 0.2; g.cyl(0, 0, -20, 7, 0, 5, 9, 0x1d1d22); g.jit = 0; },
    tovaren: function (g, r) { g.box(9, 0, 0, 18, 8, 36, 0xb0654e, { uv: [5, 2, 11] }); for (var i = 0; i < 6; i++) { var z = -15 + i * 6; g.quad([0, 8, z + 3], [18, 8, z + 3], [18, 11.4, z - 2.9], [0, 11.4, z - 2.9], 0x5a6068); g.quad([18, 8, z - 3], [0, 8, z - 3], [0, 11.4, z - 2.9], [18, 11.4, z - 2.9], 0x9fc4d8); g.tri([0, 8, z - 3], [0, 8, z + 3], [0, 11.4, z - 2.9], 0xb0654e); g.tri([18, 8, z + 3], [18, 8, z - 3], [18, 11.4, z - 2.9], 0xb0654e); } g.cyl(14, 0, 22, 1.7, 1.2, 25, 12, 0xa85a44); g.cyl(14, 22, 22, 1.36, 1.3, 1.6, 12, 0xe8e2d8); for (i = 0; i < 7; i++) { g.push(); g.at(-4, 0, -18 + i * 3.4, Math.PI / 2); V.carGeo(g, V.pick([0xc8261e, 0x2a62b8, 0xe8b020, 0x3a8a4a], r)); g.pop(); } }
  };
  V.cowGeo = function (g, k) { var c = k % 3 === 2 ? 0x8a5432 : 0xf2efe8, s = 0x26221f; g.box(0, 0.75, 0, 0.75, 0.8, 1.7, c); if (k % 3 !== 2) { g.box(0.05, 1, 0.3, 0.76, 0.56, 0.55, s); g.box(-0.05, 0.9, -0.5, 0.76, 0.5, 0.4, s); } g.box(0, 1.25, 1.1, 0.42, 0.5, 0.75, c); g.box(0, 1.2, 1.5, 0.36, 0.3, 0.14, 0xe0a898); g.box(0, 1.7, 0.95, 0.75, 0.1, 0.14, 0xd8cfb8);[[-0.27, -0.65], [0.27, -0.65], [-0.27, 0.65], [0.27, 0.65]].forEach(function (p) { g.box(p[0], 0, p[1], 0.2, 0.8, 0.2, c); }); g.box(0, 0.7, -0.87, 0.08, 0.8, 0.08, s); };

  function makeSite(s) {
    var gr = new THREE.Group(), r = V.rng(s.r), ry = Math.atan2(s.dx, s.dz), lv = allLvl(s), g = new V.Geo(), t = new V.Geo(), w = new V.Geo(); w.u = []; t.u = [];
    W.stSeg(s); var gc = gcol(s.x, s.z), tr = [];[s.seg, s.seg2].forEach(function (S, q) { var F = railBed(t, S.P, 0, S.N, S.ds, q ? -0.012 : 0, false, gc); tr.push(F.o); if (!q) { var m = t.mesh(mBed); m.receiveShadow = true; m.position.set(F.o[0], F.o[1], F.o[2]); gr.add(m); t = new V.Geo(); t.u = []; } else { m = t.mesh(mBed); m.receiveShadow = true; m.position.set(F.o[0], F.o[1], F.o[2]); gr.add(m); } });
    // miestna sústava: z = pozdĺž trate, +x = strana s nástupišťom (vedľajšia koľaj je na opačnej strane)
    var flat = 0xb0a898; g.box(7.6, -1.6, 0, 10, 2.55, 150, 0xa39a8c, { top: flat }); g.box(2.75, 0.95, 0, 0.36, 0.04, 150, 0xf2f2f2); g.box(3.3, 0.955, 0, 0.25, 0.02, 150, 0xe8c030);
    // stanica
    g.push(); g.at(17, 0, 0); g.box(3, -1.4, 0, 26, 1.7, 92, 0xa9a08f); g.pop();
    w.push(); w.at(19.5, 0.3, 0); var wc = V.pick([0xe9d9b4, 0xd8b088, 0xe2dccb, 0xd9c26a], r), rc = V.pick(ROOFS, r); w.box(0, 0, 0, 9, 7, 24, wc, { uv: [3, 2, 8], noTop: 1 }); w.roof(0, 6.9, 0, 10.4, 3.6, 25.6, rc, wc); w.box(0, 0, 0, 10, 9.6, 8, wc, { uv: [3, 3, 3], noTop: 1 }); w.pop();
    w.push(); w.at(19.5, 9.8, 0, Math.PI / 2); w.roof(0, 0, 0, 9.4, 3, 11.4, rc, wc); w.pop(); g.cyl(14.4, 8.6, 0, 0, 0, 0.01, 3, wc); g.push(); g.at(14.45, 8.4, 0, 0, 0, Math.PI / 2); g.cyl(0, 0, 0, 1.2, 1.2, 0.15, 16, 0x333333, { top: 0xffffff }); g.pop(); g.box(14.25, 8.3, 0, 0.1, 1, 0.14, 0x111111); g.box(14.25, 8.3, 0.35, 0.1, 0.14, 0.8, 0x111111);
    // prístrešok
    for (var i = -5; i <= 5; i++) if (Math.abs(i) > 1) { g.box(8.4, 0.95, i * 6, 0.26, 3.6, 0.26, 0x3f5a4a); } [-1, 1].forEach(function (sd) { g.box(8.4, 4.5, sd * 21, 7, 0.22, 21, 0x5a4a42); g.box(8.4, 4.35, sd * 21, 7.2, 0.18, 21.2, 0xd8cdb8); });
    for (i = -7; i <= 7; i++) { g.box(11.6, 0.95, i * 10, 0.14, 4, 0.14, 0x33383e); g.box(11.2, 4.9, i * 10, 1, 0.16, 0.3, 0x33383e); }
    for (i = 0; i < 6 + Math.min(10, lv * 2); i++) person(g, 4.6 + r() * 5, 0.95, (r() - 0.5) * 110, r); for (i = 0; i < 6; i++) { g.box(10.6, 0.95, -40 + i * 16 + 5, 0.6, 0.5, 2.2, 0x7a5434); }
    var gl = new V.Geo(); for (i = -7; i <= 7; i++) gl.box(10.9, 4.78, i * 10, 0.5, 0.12, 0.24, 0xfff0c0); 
    // značka zastavenia na oboch koncoch
    [1, -1].forEach(function (d) { g.push(); g.at(0, 0, d * (HALF - 45), d < 0 ? Math.PI : 0); g.box(3.4, 0.95, 0, 0.16, 3.4, 0.16, 0x222222); g.box(3.4, 3.4, -0.1, 1.5, 1.5, 0.1, 0xf4f4f4); g.box(3.4, 3.65, -0.17, 0.95, 0.95, 0.06, 0xd0201a); g.pop(); });
    // názov stanice: symbol
    var tex = V.canvasTex(256, 96, function (c, W1, H1) { c.fillStyle = '#14427a'; c.fillRect(0, 0, W1, H1); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(5, 5, W1 - 10, H1 - 10); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 30px -apple-system,Arial'; c.fillText(s.name, W1 / 2 + 22, H1 / 2 + 2, 170); c.font = '44px serif'; c.fillText(V.SITE[s.type].e, 40, H1 / 2 + 4); }), tm = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }); tm.own = true; [-44, 44].forEach(function (z) { var m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.4), tm); m.position.set(11.9, 4.9, z); m.rotation.y = -Math.PI / 2; mainG.add(m); var b = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.4), tm); b.position.set(11.96, 4.9, z); b.rotation.y = Math.PI / 2; mainG.add(b); });
    // areál na druhej strane trate alebo ďalej za stanicou
    var fx = s.type === 'mesto' ? 52 : 46, nh = s.type === 'mesto' ? Math.min(46, 12 + lv * 4) : Math.min(16, 2 + lv * 2), used = [[fx + 6, 0, 24]];
    g.push(); g.at(fx, 0, 0); w.push(); w.at(fx, 0, 0); var fg = new V.Geo(); fg.u = []; FAC[s.type](fg, r); w.pop(); g.pop();
    var fm = fg.mesh(mWall, true); fm.position.set(s.type === 'mesto' ? fx : 34, 0, s.type === 'mesto' ? 0 : 40); mainG.add(fm); if (s.type !== 'mesto') used = [[44, 40, 32]];
    // domy sa pridávajú s úrovňou mesta
    for (var h = 0, tries = 0; h < nh && tries < 400; tries++) { var side = r() < 0.78 ? 1 : -1, rad = 20 + Math.sqrt(r()) * (s.type === 'mesto' ? 105 : 80), an = (r() - 0.5) * 2.9, hx = side * (Math.cos(an) * rad + (side > 0 ? 14 : 6)), hz = Math.sin(an) * rad; if (side > 0 ? hx < 34 : hx > -20) continue; if (used.some(function (u) { return Math.hypot(u[0] - hx, u[1] - hz) < u[2] * 0.5 + 9; })) continue; used.push([hx, hz, 16]); house(w, hx, hz, Math.round(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.3, r, s.type === 'mesto' && lv > 2 && r() < Math.min(0.6, lv * 0.07) && side > 0, -0.8); h++; }
    if (s.type === 'mesto') for (i = 0; i < 5; i++) { g.push(); g.at(29.5, 0.32, -36 + i * 17); V.carGeo(g, V.pick([0xc8261e, 0x2a62b8, 0xe8e8ea, 0x2c2c30, 0xe8b020], r)); g.pop(); }
    var gm = g.mesh(mVC, true); gm.receiveShadow = true; mainG.add(gm); var wm = w.mesh(mWall, true); mainG.add(wm); mainG.add(gl.mesh(W.mGlow));
    mainG.position.set(s.x, s.h, s.z); mainG.rotation.y = ry; gr.add(mainG); mainG = new THREE.Group(); W.siteG.add(gr); s.gr = gr; s.lvShown = lv; s.sph = new THREE.Sphere(new THREE.Vector3(s.x, s.h, s.z), 170);
  }
  var mainG = new THREE.Group();
  function allLvl(s) { return (V.P.lvl[s.key] || 0); }
  W.streamSites = function (x, z, R, budget) {
    var i0 = Math.round(x / V.CS), j0 = Math.round(z / V.CS), n = Math.ceil(R / V.CS) + 1, seen = {}, c = 0;
    for (var i = -n; i <= n; i++) for (var j = -n; j <= n; j++) { var s = W.site(i0 + i, j0 + j), d = Math.hypot(s.x - x, s.z - z); if (d > R + (liveS[s.key] ? 100 : 0)) continue; seen[s.key] = 1; if (liveS[s.key] && s.lvShown !== allLvl(s) && c < budget) { V.dispose(s.gr); delete liveS[s.key]; } if (!liveS[s.key] && c < budget) { makeSite(s); liveS[s.key] = s; c++; } }
    for (var k in liveS) if (!seen[k]) { V.dispose(liveS[k].gr); liveS[k].gr = null; delete liveS[k]; }
  };
  W.cullSites = function (fr) { for (var k in liveS) liveS[k].gr.visible = fr.intersectsSphere(liveS[k].sph); };
  W.railBed = railBed; W.liveSites = liveS;
};
