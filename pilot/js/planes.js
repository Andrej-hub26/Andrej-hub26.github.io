'use strict';
/* ===== Pilot – lietadlá: tvary, nátery, parametre, kokpit, postavy a predmety =====
   Lietadlo letí smerom -z, +y hore. */
(function () {
  var T = THREE, G = P.G;
  /* v: vs pádová, vm najvyššia (m/s); tr obratnosť; tg: os osoby, nk náklad, vd voda, ak akrobacia, vr vrtuľník */
  P.SPECS = [
    { n: 'Vrabec', kind: 0, tg: 'os nk', L: 8.4, R: .72, pr: 'cab', w: { s: 11.4, r: 1.7, t: 1.25, sw: 0, y: .78, z: -.6, d: .02 }, tl: { s: 3.8, c: 1.1, h: 1.7 }, eng: [{ x: 0, y: .02, z: -4.35, p: 1.05 }], gh: 1.5, gx: 1.25, vs: 26, vm: 74, tr: 1, price: 0, strut: 1, eye: [-.3, .5, -1.5], st: [2, 4, 2] },
    { n: 'Kačica', kind: 0, tg: 'vd', L: 19, R: 1.35, pr: 'boat', w: { s: 28, r: 3.4, t: 2.9, sw: 0, y: 2.15, z: -.8, d: 0 }, tl: { s: 10, c: 2.4, h: 5, hy: .5 }, eng: [{ x: 3.9, y: 2.5, z: -3.6, p: 1.9, n: 1 }, { x: -3.9, y: 2.5, z: -3.6, p: 1.9, n: 1 }], gh: 2.5, gx: 2.2, vs: 25, vm: 78, tr: .82, price: 500, flt: 11.5, eye: [-.6, 1.1, -7], st: [2, 3, 5] },
    { n: 'Strela', kind: 0, tg: 'ak', L: 7.2, R: .62, pr: 'low', w: { s: 7.8, r: 1.6, t: 1, sw: .02, y: -.12, z: -.5, d: .03 }, tl: { s: 3, c: 1, h: 1.5 }, eng: [{ x: 0, y: 0, z: -3.75, p: 1.05 }], gh: 1.4, gx: 1.1, tail: 1, vs: 24, vm: 96, tr: 1.55, price: 700, eye: [0, .72, -.1], st: [4, 5, 1] },
    { n: 'Motýľ', kind: 0, tg: 'os nk', L: 19, R: 1.25, pr: 'air', w: { s: 21, r: 2.7, t: 1.5, sw: .05, y: -.75, z: -.4, d: .07 }, tl: { s: 7, c: 2, h: 4, ty: 1 }, eng: [{ x: 3.3, y: -.5, z: -2.7, p: 1.5, n: 1 }, { x: -3.3, y: -.5, z: -2.7, p: 1.5, n: 1 }], gh: 2.4, gx: 3.2, vs: 28, vm: 90, tr: .85, price: 1100, eye: [-.5, .5, -7.4], st: [3, 3, 4] },
    { n: 'Vážka', kind: 2, tg: 'vr', L: 10, R: 1.25, pr: 'heli', gh: 1.95, vs: 0, vm: 56, tr: 1.1, price: 900, eye: [-.5, .25, -2.2], st: [2, 5, 3] },
    { n: 'Blesk', kind: 1, tg: 'os ak', L: 17, R: 1.05, pr: 'jet', w: { s: 15.5, r: 3, t: 1.1, sw: .5, y: -.62, z: 1, d: .05 }, tl: { s: 6, c: 1.7, h: 3.4, ty: 1 }, eng: [{ x: 1.65, y: .35, z: 4.6, j: .56 }, { x: -1.65, y: .35, z: 4.6, j: .56 }], gh: 2, gx: 1.7, vs: 32, vm: 112, tr: 1.1, price: 2200, eye: [-.4, .45, -6.2], st: [5, 4, 2] },
    { n: 'Albatros', kind: 1, tg: 'os nk', L: 36, R: 1.95, pr: 'air', w: { s: 34, r: 6.4, t: 1.9, sw: .52, y: -1, z: 1, d: .09 }, tl: { s: 13, c: 3.4, h: 6.4 }, eng: [{ x: 5.4, y: -1.75, z: -2.4, j: 1.05 }, { x: -5.4, y: -1.75, z: -2.4, j: 1.05 }], gh: 3.7, gx: 3, vs: 34, vm: 108, tr: .7, price: 4200, eye: [-.7, .9, -15.4], st: [4, 2, 5] },
    { n: 'Medveď', kind: 0, tg: 'nk vd', L: 30, R: 2.2, pr: 'cargo', w: { s: 40, r: 4.8, t: 2.6, sw: 0, y: 1.95, z: -1, d: 0 }, tl: { s: 16, c: 3.6, h: 8.4, hy: 0 }, eng: [{ x: 5, y: 1.55, z: -4.6, p: 2.1, n: 1 }, { x: -5, y: 1.55, z: -4.6, p: 2.1, n: 1 }, { x: 10.4, y: 1.55, z: -4.3, p: 2.1, n: 1 }, { x: -10.4, y: 1.55, z: -4.3, p: 2.1, n: 1 }], gh: 3, gx: 2.6, vs: 30, vm: 90, tr: .66, price: 3300, eye: [-.8, 1.3, -11.6], st: [3, 2, 6] },
    { n: 'Sokol', kind: 1, tg: 'ak', L: 15.5, R: .95, pr: 'fight', w: { s: 10.4, r: 6, t: 1.3, sw: .86, y: -.1, z: 2, d: 0 }, tl: { s: 5.6, c: 2.1, h: 2.9, tw: 1, sw: .7 }, eng: [{ x: .62, y: -.05, z: 6.9, j: .55, b: 1 }, { x: -.62, y: -.05, z: 6.9, j: .55, b: 1 }], gh: 1.9, gx: 1.5, vs: 36, vm: 145, tr: 1.6, price: 7000, eye: [0, .95, -3.6], st: [6, 6, 1] },
    { n: 'Veľryba', kind: 1, tg: 'os nk', L: 56, R: 3.1, pr: 'jumbo', w: { s: 54, r: 10.5, t: 2.6, sw: .6, y: -1.7, z: 1, d: .1 }, tl: { s: 20, c: 5, h: 9.6 }, eng: [{ x: 8.6, y: -3, z: -3.8, j: 1.5 }, { x: -8.6, y: -3, z: -3.8, j: 1.5 }, { x: 15.6, y: -2.3, z: 1.2, j: 1.5 }, { x: -15.6, y: -2.3, z: 1.2, j: 1.5 }], gh: 5.4, gx: 3.6, vs: 36, vm: 116, tr: .58, price: 12000, eye: [-.9, 3.1, -21.8], st: [5, 1, 8] }
  ];
  P.PAINTS = [ // trup, pás, doplnok
    [0xf6f6f4, 0xd8342c, 0x20446e], [0xffd21e, 0xd8342c, 0x2a2a2e], [0xf6f6f4, 0x1f66c0, 0xf6b81e], [0x2a6fc4, 0xf6f6f4, 0xf6d23a], [0xd8342c, 0xf6f6f4, 0x2a2a2e], [0x2f8f4a, 0xf6e04a, 0xf6f6f4], [0x2c3038, 0xff8a1e, 0xff8a1e], [0xf07a1e, 0xf6f6f4, 0x243a5e], [0x7a3ab8, 0xf6d23a, 0xf6f6f4], [0x10a0a8, 0xf6f6f4, 0xe8483a], [0xf08ab0, 0xf6f6f4, 0x8a3a90], [0x98a4b0, 0x5a6672, 0xd8342c]
  ];
  P.basePaint = [0, 1, 4, 2, 7, 6, 2, 11, 11, 9];
  /* lietadlá nad rámec zoznamu: vždy nové, rýchlejšie, v inom nátere */
  P.spec = function (id) {
    if (id < P.SPECS.length) { var q = P.SPECS[id]; q.id = id; return q; }
    var r = P.rng(id * 7717), b = P.SPECS[[2, 3, 5, 4, 7, 8, 1, 6, 9, 0][id % 10]], g = Math.floor(id / 10), o = {}, k; for (k in b) o[k] = b[k];
    o.id = id; o.n = b.n + ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(8, g - 1)] + (g > 9 ? ' ' + g : ''); o.vm = b.vm * (1 + .12 * (1 - Math.exp(-g / 3)) * 2.4); o.tr = b.tr * (1 + .3 * (1 - Math.exp(-g / 3))); o.price = Math.round(9000 * Math.pow(1.17, id - 9) / 100) * 100; o.st = b.st.map(function (v) { return v + g; }); o.pat = 1 + r.int(0, 3); return o;
  };
  P.paintOf = function (id, who) { var p = P.SAVE[who || P.who].paint[id]; if (p === undefined) p = id < 10 ? P.basePaint[id] : P.hash(id, 5) % P.PAINTS.length; return P.PAINTS[p % P.PAINTS.length]; };

  /* polomer trupu pozdĺž dĺžky: k 0 = nos, 1 = chvost → [šírka, výška, posun y] */
  var ss = P.smooth;
  var PROF = {
    cab: function (k) { var n = Math.sqrt(ss(0, .1, k)) * .78 + .1, c = ss(.17, .3, k) * (1 - ss(.5, .82, k)), e = 1 - ss(.45, 1, k) * .84; return [(n + .16 * c) * e, (n + .42 * c) * e, .3 * c + .24 * ss(.5, 1, k)]; },
    low: function (k) { var n = Math.sqrt(ss(0, .09, k)) * .8 + .12, e = 1 - ss(.4, 1, k) * .84; return [n * e, (n + .1) * e, .15 * ss(.4, 1, k)]; },
    boat: function (k) { var n = Math.pow(ss(0, .2, k), .6), e = 1 - ss(.55, 1, k) * .72; return [n * e, n * (e + .16), .12 * (1 - n) + .75 * ss(.55, 1, k)]; },
    air: function (k) { var n = Math.pow(ss(-.004, .11, k), .55), e = 1 - Math.pow(ss(.64, 1.02, k), 1.1) * .88; return [n * e, n * e, -.22 * (1 - n) + .62 * ss(.62, 1, k)]; },
    jumbo: function (k) { var n = Math.pow(ss(-.004, .1, k), .55), e = 1 - Math.pow(ss(.66, 1.02, k), 1.1) * .88, h = ss(.03, .1, k) * (1 - ss(.3, .42, k)); return [n * e, n * e + h * .24, -.2 * (1 - n) + .6 * ss(.62, 1, k) + h * .24]; },
    jet: function (k) { var n = Math.pow(ss(-.004, .22, k), .65), e = 1 - ss(.62, 1.02, k) * .82; return [n * e, n * e, -.2 * (1 - n) + .45 * ss(.6, 1, k)]; },
    cargo: function (k) { var n = Math.pow(ss(-.004, .12, k), .5), e = 1 - ss(.58, 1.02, k) * .8; return [n * e, n * e, -.12 * (1 - n) + .95 * ss(.55, 1, k)]; },
    fight: function (k) { var n = ss(-.02, .42, k) * .85 + .02, w = ss(.32, .5, k) * .75; return [n + w, n * (1 - .2 * ss(.6, 1, k)), .1 * (1 - n)]; },
    heli: function (k) { var n = Math.pow(ss(-.004, .16, k), .55), e = 1 - ss(.4, .62, k) * .8 - ss(.62, 1, k) * .07; return [n * e, n * e * 1.08, .45 * ss(.4, .65, k)]; }
  };
  function fuselage(sp) {
    var N = 44, S = 22, p = [], u = [], ix = [], f = PROF[sp.pr], i, j; for (i = 0; i <= N; i++) { var k = Math.pow(i / N, 1.25), q = f(k); for (j = 0; j <= S; j++) { var a = j / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = q[0], h = q[1]; if (sp.pr === 'boat' && c < -.2) { h *= 1 + .25 * (1 - Math.abs(s)); } p.push(s * w * sp.R, (c * h + q[2]) * sp.R, (k - .5) * sp.L); u.push(k, 1 - Math.abs(j / S * 2 - 1)); } }
    for (i = 0; i < N; i++) for (j = 0; j < S; j++) { var A = i * (S + 1) + j, B = A + S + 1; ix.push(A, A + 1, B, B, A + 1, B + 1); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; // v: 1 = hrebeň... 0 = brucho
  }
  function hex(h) { return '#' + ('000000' + h.toString(16)).slice(-6); }
  function livery(sp, pt) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 256; var x = c.getContext('2d'), a = hex(pt[0]), b = hex(pt[1]), d = hex(pt[2]), i, H = 256; // y = 0 hrebeň … 256 brucho (flipY: v=1 hore)
    x.fillStyle = a; x.fillRect(0, 0, 1024, 256); x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(0, 196, 1024, 60);
    var pat = sp.pat || 0; x.fillStyle = b;
    if (sp.pr === 'fight') { x.fillStyle = 'rgba(0,0,0,.18)'; for (i = 0; i < 9; i++) { x.beginPath(); x.ellipse(i * 130 + 40, (i * 73) % 150 + 20, 90, 34, .4, 0, 7); x.fill(); } x.fillStyle = b; x.fillRect(0, 0, 60, 256); }
    else if (pat === 1) { for (i = 0; i < 7; i++) { x.beginPath(); x.moveTo(420 + i * 90, 0); x.lineTo(470 + i * 90, 0); x.lineTo(410 + i * 90, 256); x.lineTo(360 + i * 90, 256); x.fill(); } }
    else if (pat === 2) { x.beginPath(); x.moveTo(0, 90); x.bezierCurveTo(200, 170, 420, 70, 1024, 0); x.lineTo(1024, 256); x.lineTo(0, 256); x.fill(); }
    else if (pat === 3) { x.beginPath(); for (i = 0; i < 9; i++) { x.moveTo(0, 60 + i * 18); x.lineTo(260 + (i % 2) * 120, 74 + i * 18); x.lineTo(0, 84 + i * 18); } x.fill(); x.fillRect(760, 0, 264, 256); }
    else { x.fillRect(0, 142, 1024, 26); x.fillStyle = d; x.fillRect(0, 172, 1024, 7); x.fillStyle = b; x.beginPath(); x.moveTo(690, 142); x.lineTo(860, 0); x.lineTo(1024, 0); x.lineTo(1024, 168); x.closePath(); x.fill(); }
    // spoje plechov
    x.strokeStyle = 'rgba(0,0,0,.13)'; x.lineWidth = 1; for (i = 60; i < 1000; i += 74) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); }
    function win(px, py, w, h) { x.fillStyle = '#dfe4e8'; x.fillRect(px - 2, py - 2, w + 4, h + 4); x.fillStyle = '#16222e'; x.fillRect(px, py, w, h); x.fillStyle = 'rgba(150,200,235,.55)'; x.fillRect(px, py, w, h * .4); }
    function glass(p) { x.fillStyle = '#14202c'; x.beginPath(); p.forEach(function (q, i) { x[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); x.closePath(); x.fill(); x.save(); x.clip(); x.fillStyle = 'rgba(130,190,230,.5)'; x.fillRect(0, 0, 1024, 44); x.fillStyle = 'rgba(180,220,245,.35)'; x.fillRect(0, 44, 1024, 20); x.restore(); x.strokeStyle = '#30343a'; x.lineWidth = 3; x.stroke(); }
    if (sp.pr === 'cab') { glass([[232, 0], [262, 92], [330, 104], [330, 0]]); glass([[340, 36], [340, 104], [440, 104], [440, 36]]); glass([[450, 38], [450, 102], [520, 90], [520, 40]]); }
    else if (sp.pr === 'air' || sp.pr === 'jumbo') { var z0 = sp.pr === 'jumbo' ? 60 : 78; glass([[sp.L > 30 ? 34 : 52, 20], [sp.L > 30 ? 28 : 42, 84], [sp.L > 30 ? 62 : 92, 88], [sp.L > 30 ? 66 : 96, 40], [sp.L > 30 ? 52 : 72, 0]].map(function (q) { return sp.pr === 'jumbo' ? [q[0] + 34, q[1] * .8] : q; })); for (i = sp.L > 30 ? 130 : 160; i < 760; i += sp.L > 50 ? 13 : sp.L > 30 ? 20 : 40) win(i, 106, sp.L > 50 ? 6 : sp.L > 30 ? 9 : 18, sp.L > 30 ? 17 : 24); if (sp.pr === 'jumbo') for (i = 120; i < 330; i += 13) win(i, 58, 6, 13); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; x.strokeRect(sp.L > 30 ? 96 : 116, 84, sp.L > 30 ? 20 : 30, 66); }
    else if (sp.pr === 'jet') { glass([[150, 0], [128, 80], [196, 88], [206, 0]]); for (i = 270; i < 600; i += 54) win(i, 88, 26, 30); }
    else if (sp.pr === 'boat') { glass([[150, 0], [138, 66], [206, 74], [214, 0]]); for (i = 330; i < 600; i += 80) win(i, 86, 26, 26); x.fillStyle = d; x.fillRect(0, 214, 1024, 10); }
    else if (sp.pr === 'cargo') { glass([[74, 0], [62, 78], [116, 92], [128, 0]]); for (i = 220; i < 640; i += 110) win(i, 96, 18, 20); x.strokeRect(150, 84, 40, 80); }
    else if (sp.pr === 'heli') { glass([[10, 0], [22, 136], [146, 150], [170, 40], [170, 0]]); glass([[196, 40], [186, 140], [300, 140], [300, 40]]); x.fillStyle = '#fff'; x.fillRect(326, 60, 60, 60); x.fillStyle = '#d8342c'; x.fillRect(349, 66, 14, 48); x.fillRect(332, 83, 48, 14); }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  var AF = [[0, 0], [.05, .055], [.2, .09], [.45, .085], [.75, .045], [1, .004], [.75, -.02], [.45, -.035], [.2, -.04], [.05, -.03]];
  /* krídlo: sekcie po rozpätí, farebné konce; vert = kýlovka */
  function wing(b, o, col, tip, side) {
    var n = 8, m = AF.length, i, j, base = b.v, c0 = P.col(col), c1 = P.col(tip), P0 = [];
    for (i = 0; i <= n; i++) { var k = i / n, e = i === n ? .72 : 1, ch = P.lerp(o.r, o.t, k) * e, sp = k * o.s, zz = o.z + sp * Math.tan(o.sw || 0) + (o.r - P.lerp(o.r, o.t, k)) * .28 + (i === n ? ch * .15 : 0) - o.r * .35;
      for (j = 0; j < m; j++) { var a = AF[j], th = a[1] * ch * (o.th || 1) * (i === n ? .4 : 1), X = side * sp, Y = o.y + sp * (o.d || 0) + th, Z = zz + a[0] * ch; if (o.vert) { X = o.x0 + a[1] * ch * .8 + sp * (o.cant || 0) * side; Y = o.y + sp; } else X += (o.x0 || 0) * side; P0.push([X, Y, Z]); b.p.push(X, Y, Z); b.n.push(0, 0, 0); var c = k > .86 ? c1 : a[0] > .74 && !o.vert ? { r: c0.r * .82, g: c0.g * .82, b: c0.b * .82 } : c0; b.c.push(c.r, c.g, c.b); } }
    var st = b.i.length; for (i = 0; i < n; i++) for (j = 0; j < m; j++) { var A = base + i * m + j, B = base + i * m + (j + 1) % m, C = A + m, D = B + m; if ((side > 0) !== !!o.vert) b.i.push(A, B, C, B, D, C); else b.i.push(A, C, B, B, C, D); }
    for (j = 1; j < m - 1; j++) b.i.push(base + n * m, base + n * m + j, base + n * m + j + 1); b.v += (n + 1) * m;
    // normály
    for (i = st; i < b.i.length; i += 3) { var q = [b.i[i], b.i[i + 1], b.i[i + 2]].map(function (v) { return P0[v - base]; }), ux = q[1][0] - q[0][0], uy = q[1][1] - q[0][1], uz = q[1][2] - q[0][2], vx = q[2][0] - q[0][0], vy = q[2][1] - q[0][1], vz = q[2][2] - q[0][2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (j = 0; j < 3; j++) { var v = b.i[i + j] * 3; b.n[v] += nx; b.n[v + 1] += ny; b.n[v + 2] += nz; } }
    for (i = base * 3; i < b.n.length; i += 3) { var l = Math.hypot(b.n[i], b.n[i + 1], b.n[i + 2]) || 1; b.n[i] /= l; b.n[i + 1] /= l; b.n[i + 2] /= l; }
  }
  var discT = null; function disc() { if (discT) return discT; var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'); x.translate(64, 64); for (var i = 0; i < 90; i++) { x.rotate(.0698); x.fillStyle = 'rgba(40,44,50,' + (.1 + .16 * Math.pow(Math.abs(Math.sin(i * .105)), 3)) + ')'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 62, 0, .09); x.fill(); } x.strokeStyle = 'rgba(250,210,60,.35)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 60, 0, 7); x.stroke(); discT = new T.CanvasTexture(c); return discT; }

  P.planeModel = function (sp, pt) {
    var o = new T.Group(), b = new P.Builder(), R = sp.R, L = sp.L, q, i, s, ud = o.userData = { props: [], gear: null, sp: sp };
    var fm = new T.Mesh(fuselage(sp), new T.MeshPhongMaterial({ map: livery(sp, pt), shininess: 70, specular: 0x666666 })); fm.castShadow = true; o.add(fm); ud.fus = fm;
    var tz = L / 2;
    if (sp.w) for (s = -1; s <= 1; s += 2) {
      q = sp.w; wing(b, { r: q.r, t: q.t, s: q.s / 2 - (q.y > R * .9 ? 0 : R * .5), sw: q.sw, y: q.y, z: q.z, d: q.d, x0: q.y > R * .9 ? 0 : R * .5 }, pt[0], pt[1], s);
      var t = sp.tl, hy = t.ty ? R * .62 + t.h * .94 : t.hy !== undefined ? R * .62 + t.h * t.hy : R * .45; wing(b, { r: t.c, t: t.c * .6, s: t.s / 2, sw: t.sw || q.sw * .9 + .08, y: hy, z: tz - t.c * .55 - (t.ty ? -t.h * .3 : 0), d: 0, x0: sp.pr === 'fight' ? R * 1.2 : 0 }, pt[0], pt[1], s);
      if (sp.strut) b.add(G.cyl6, 0xdadada, s * 1.75, .1, q.z + .1, 0, 0, s * 1.02, .05, 2.5, .09);
      if (sp.flt) { b.add(G.cap, pt[1], s * sp.flt, q.y - 1.55, q.z, Math.PI / 2, 0, 0, .34, 1, .34); b.add(G.box, pt[0], s * sp.flt, q.y - .75, q.z, 0, 0, 0, .12, 1.5, .8); }
    }
    if (sp.tl) { t = sp.tl; var vf = { vert: 1, r: t.c * 1.75, t: t.c * .95, s: t.h, sw: t.sw || .62, y: R * .5, z: tz - t.c * 1.25 - t.h * .28, x0: 0 }; if (t.tw) [-1, 1].forEach(function (s) { vf.x0 = s * R * 1.1; vf.cant = .28; vf.z = tz - t.c * 1.7; wing(b, vf, pt[0], pt[1], s); }); else wing(b, vf, pt[1], pt[2], 1); }
    (sp.eng || []).forEach(function (e) {
      if (e.p) {
        if (e.n) { b.add(new T.CylinderGeometry(R * .42, R * .3, L * .19, 14), pt[0], e.x, e.y, e.z + L * .095, -Math.PI / 2, 0, 0); b.add(G.sph, pt[1], e.x, e.y, e.z + L * .19, 0, 0, 0, R * .3, R * .3, R * .8); }
        b.add(new T.ConeGeometry(.2 * e.p, .5 * e.p, 12), pt[1], e.x, e.y, e.z - .2 * e.p, -Math.PI / 2, 0, 0);
        var pg = new T.Group(), pb = new P.Builder(), nb = e.p > 1.3 ? 4 : 3; for (i = 0; i < nb; i++) { var a = i / nb * 6.283; pb.add(G.box, 0x26282c, Math.sin(a) * e.p * .55, Math.cos(a) * e.p * .55, 0, 0, .5, -a, .15 * e.p, e.p, .05); }
        var bl = new T.Mesh(pb.build(), P.mat.prop), di = new T.Mesh(new T.CircleGeometry(e.p * 1.08, 28), new T.MeshBasicMaterial({ map: disc(), transparent: true, side: T.DoubleSide, depthWrite: false })); di.material.keep = true; pg.position.set(e.x, e.y, e.z - .1 * e.p); pg.add(bl, di); di.visible = false; o.add(pg); ud.props.push({ g: pg, b: bl, d: di, ax: 'z' });
      } else {
        var ln = e.j * (e.b ? 2.4 : 3.6); b.add(new T.CylinderGeometry(e.j * .72, e.j, ln, 16, 1, true), e.b ? 0x5a5e64 : pt[0], e.x, e.y, e.z, Math.PI / 2, 0, 0); b.add(new T.TorusGeometry(e.j * .98, e.j * .1, 8, 18), 0xd8dce0, e.x, e.y, e.z - ln / 2); b.add(new T.CircleGeometry(e.j * .95, 16), 0x1a1c20, e.x, e.y, e.z - ln / 2 + .25, 0, Math.PI, 0); b.add(new T.CircleGeometry(e.j * .72, 16), 0x14100e, e.x, e.y, e.z + ln / 2 - .1);
        b.add(new T.ConeGeometry(e.j * .4, e.j, 10), 0x8a8e94, e.x, e.y, e.z - ln / 2 + .1, -Math.PI / 2, 0, 0); if (!e.b) { if (Math.abs(e.x) > R * 1.9) b.add(G.box, pt[0], e.x, e.y + e.j * 1.05, e.z + e.j * 1.2, 0, 0, 0, .3, e.j * .9, e.j * 2.6); else b.add(G.box, pt[0], e.x * .8, e.y, e.z, 0, 0, 0, R * .9, .25, e.j * 2); }
      }
    });
    if (sp.pr === 'low' || sp.pr === 'fight') { var cg = new T.Mesh(new T.SphereGeometry(1, 16, 12), P.mat.glass); if (sp.pr === 'low') { cg.scale.set(.42, .5, 1.15); cg.position.set(0, .62, -.1); } else { cg.scale.set(.5, .62, 2); cg.position.set(0, .75, -3.4); b.add(G.box, 0x3a3e44, 1.25, -.1, -1.5, 0, 0, 0, .9, 1, 3); b.add(G.box, 0x3a3e44, -1.25, -.1, -1.5, 0, 0, 0, .9, 1, 3); } b.add(G.sphL, 0xf6f6f4, 0, cg.position.y - .02, cg.position.z, 0, 0, 0, .2); b.add(G.sphL, 0x222830, 0, cg.position.y - .02, cg.position.z - .1, 0, 0, 0, .17); o.add(cg); }
    if (sp.kind === 2) {
      b.add(G.cyl, 0x3a3e44, 0, 1.75, -.9, 0, 0, 0, .16, 1.1, .16); b.add(G.sph, pt[0], 0, 1.3, -.5, 0, 0, 0, .75, .45, 1.7); wing(b, { vert: 1, r: 1.1, t: .7, s: 1.5, sw: .5, y: .7, z: 4.5, x0: 0 }, pt[1], pt[2], 1);[-1, 1].forEach(function (s) { wing(b, { r: .7, t: .5, s: 1.1, sw: .1, y: .55, z: 3.9 }, pt[1], pt[2], s); b.add(G.cap, 0x3a3e44, s * 1.05, -1.8, -1, Math.PI / 2, 0, 0, .09, 3.2, .09); b.add(G.cyl6, 0x3a3e44, s * .9, -1.45, -1.8, 0, 0, s * .4, .06, .9, .06); b.add(G.cyl6, 0x3a3e44, s * .9, -1.45, -.2, 0, 0, s * .4, .06, .9, .06); });
      var mr = new T.Group(), mb = new P.Builder(); for (i = 0; i < 4; i++) { var A = i * Math.PI / 2; mb.add(G.box, 0x2a2c30, Math.cos(A) * 2.7, 0, Math.sin(A) * 2.7, 0, -A, 0, 5.2, .05, .32); } mr.position.set(0, 2.3, -.9); var m1 = new T.Mesh(mb.build(), P.mat.prop), d1 = new T.Mesh(new T.CircleGeometry(5.4, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: disc(), transparent: true, side: T.DoubleSide, depthWrite: false })); d1.material.keep = true; mr.add(m1, d1); o.add(mr); ud.props.push({ g: mr, b: m1, d: d1, ax: 'y' });
      var tr = new T.Group(), tb = new P.Builder(); for (i = 0; i < 3; i++) tb.add(G.box, 0x2a2c30, 0, Math.sin(i * 2.09) * .45, Math.cos(i * 2.09) * .45, -i * 2.09, 0, 0, .05, .14, .9); tr.position.set(.3, 1.6, 4.9); var m2 = new T.Mesh(tb.build(), P.mat.prop), d2 = new T.Mesh(new T.CircleGeometry(.95, 20).rotateY(Math.PI / 2), d1.material); tr.add(m2, d2); o.add(tr); ud.props.push({ g: tr, b: m2, d: d2, ax: 'x' });
    }
    var wm = new T.Mesh(b.build(), P.mat.paint); wm.castShadow = true; o.add(wm); ud.body = wm;
    if (sp.gx) { // podvozok
      var gb = new P.Builder(), wr = Math.min(.95, .2 + R * .26), gy = -sp.gh + wr, nw = L > 30 ? 2 : 1; [[-sp.gx, .06 * L], [sp.gx, .06 * L], [0, sp.tail ? L * .44 : -L * .36]].forEach(function (g, i) { var sm = i === 2 ? (sp.tail ? .5 : .8) : 1, y = sp.tail && i === 2 ? -sp.gh + .75 : gy; for (var n = 0; n < nw; n++) { var X = g[0] + (nw > 1 ? (n - .5) * wr * 1.1 : 0); gb.add(G.cyl, 0x1c1d20, X, y - wr * (1 - sm), g[1], 0, 0, Math.PI / 2, wr * sm, wr * .55, wr * sm); gb.add(G.cyl, 0xc8ccd0, X, y - wr * (1 - sm), g[1], 0, 0, Math.PI / 2, wr * sm * .5, wr * .6, wr * sm * .5); } var tx = i === 2 ? 0 : g[0] * .55, ty = -R * .5, dx = g[0] - tx, dy = y - ty, l = Math.hypot(dx, dy); gb.add(G.cyl6, 0xc8ccd0, (g[0] + tx) / 2, (y + ty) / 2, g[1], 0, 0, -Math.atan2(dx, dy), wr * .16, l, wr * .16); });
      ud.gear = new T.Mesh(gb.build(), P.mat.prop); ud.gear.castShadow = true; o.add(ud.gear);
    }
    ud.nav = sp.w ? [[-sp.w.s / 2, sp.w.y + sp.w.s / 2 * sp.w.d, sp.w.z + sp.w.s / 2 * Math.tan(sp.w.sw), 1, .1, .1], [sp.w.s / 2, sp.w.y + sp.w.s / 2 * sp.w.d, sp.w.z + sp.w.s / 2 * Math.tan(sp.w.sw), .1, 1, .2]] : [[0, -1.2, 0, 1, .1, .1]];
    return o;
  };
  P.spin = function (o, dt, pw) { o.userData.props.forEach(function (p) { p.g.rotation[p.ax] += dt * (pw > .02 ? 9 + pw * 26 : pw * 60) * (p.ax === 'y' ? .7 : 1); p.d.visible = pw > .05; p.b.visible = pw < .6 || p.ax === 'y'; }); };
  /* obrys zhora ako tieň na zemi */
  P.shadowTex = function (rn, o, sz) { var rt = new T.WebGLRenderTarget(128, 128), sc = new T.Scene(), cam = new T.OrthographicCamera(-sz, sz, sz, -sz, .1, 200), m = new T.MeshBasicMaterial({ color: 0xffffff }), c = new T.Color(), a = rn.getClearAlpha(); rn.getClearColor(c); cam.position.set(0, 100, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); var par = o.parent, ps = o.position.clone(), qs = o.quaternion.clone(); o.position.set(0, 0, 0); o.quaternion.identity(); sc.add(o); sc.overrideMaterial = m; rn.setClearColor(0, 0); var sh = rn.shadowMap.autoUpdate; rn.shadowMap.autoUpdate = false; rn.setRenderTarget(rt); rn.clear(); rn.render(sc, cam); rn.setRenderTarget(null); rn.setClearColor(c, a); rn.shadowMap.autoUpdate = sh; sc.remove(o); if (par) par.add(o); o.position.copy(ps); o.quaternion.copy(qs); return rt; };

  /* ---------- kokpit s funkčnými prístrojmi ---------- */
  P.Cockpit = function () {
    var s = this.scene = new T.Scene(), cam = this.cam = new T.PerspectiveCamera(62, 1.4, .05, 10), c = this.cv = document.createElement('canvas'), x = this.x = c.getContext('2d'); c.width = 1024; c.height = 256; var tx = this.tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
    s.add(new T.HemisphereLight(0xffffff, 0x445, 1)); var d = new T.DirectionalLight(0xffffff, 1.2); d.position.set(1, 3, 1); s.add(d); var g = this.g = new T.Group(); s.add(g);
    var pn = new T.Mesh(new T.PlaneGeometry(1.9, .475), new T.MeshBasicMaterial({ map: tx, toneMapped: false })); pn.position.set(0, -.5, -1.0); pn.rotation.x = -.18; g.add(pn);
    var b = new P.Builder(); b.add(G.box, 0x23262b, 0, -.235, -1.1, .1, 0, 0, 2.5, .05, .34); b.add(G.cap, 0x2c3036, 0, -.23, -.95, 0, 0, Math.PI / 2, .035, 2.1, .035); b.add(G.box, 0x1b1d21, 0, -.95, -1.04, 0, 0, 0, 2.6, .5, .1);[-1, 1].forEach(function (s) { b.add(G.box, 0x2f333a, s * 1.1, .2, -1.05, .3, 0, s * -.24, .055, 1.5, .06); b.add(G.box, 0x23262b, s * 1.15, -.45, -.6, 0, 0, 0, .3, .1, 1.3); }); b.add(G.box, 0x2f333a, 0, .82, -.85, 0, 0, 0, 2.4, .07, .1); g.add(new T.Mesh(b.build(), P.mat.prop));
    var y = this.yoke = new T.Group(), yb = new P.Builder(); yb.add(G.cyl, 0x33373d, 0, 0, -.1, Math.PI / 2, 0, 0, .025, .22, .025); yb.add(G.box, 0x1a1c20, 0, 0, 0, 0, 0, 0, .3, .05, .04);[-1, 1].forEach(function (s) { yb.add(G.cap, 0x1a1c20, s * .165, .045, 0, 0, 0, s * -.12, .025, .13, .025); }); y.add(new T.Mesh(yb.build(), P.mat.prop)); y.position.set(0, -.56, -.78); g.add(y); this.t = 0;
  };
  P.Cockpit.prototype.draw = function (st) { // st: v, vm, vs, alt, roll, pitch, hdg, vsp, thr, tgt (smer k cieľu)
    var x = this.x, i; x.fillStyle = '#17191d'; x.fillRect(0, 0, 1024, 256);
    function dial(cx, r, f) { x.save(); x.translate(cx, 128); x.fillStyle = '#3a3e45'; x.beginPath(); x.arc(0, 0, r + 9, 0, 7); x.fill(); x.fillStyle = '#08090b'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); f(r); x.restore(); }
    function ticks(r, n, a0, a1) { x.strokeStyle = '#fff'; x.lineWidth = 3; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; x.beginPath(); x.moveTo(Math.sin(a) * r * .82, -Math.cos(a) * r * .82); x.lineTo(Math.sin(a) * r * .96, -Math.cos(a) * r * .96); x.stroke(); } }
    function hand(a, l, c, w) { x.save(); x.rotate(a); x.fillStyle = c; x.beginPath(); x.moveTo(-w, 10); x.lineTo(0, -l); x.lineTo(w, 10); x.fill(); x.restore(); }
    function arc(r, a, b, c) { x.strokeStyle = c; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, r * .74, a - Math.PI / 2, b - Math.PI / 2); x.stroke(); }
    dial(140, 88, function (r) { var A = function (v) { return -2.3 + 4.6 * P.clamp(v / st.vm, 0, 1.1); }; arc(r, A(0), A(st.vs * 1.15), '#d8342c'); arc(r, A(st.vs * 1.15), A(st.vm * .82), '#35b04a'); arc(r, A(st.vm * .82), A(st.vm * 1.02), '#f0b420'); ticks(r, 10, -2.3, 2.3); hand(A(st.v), r * .8, '#fff', 6); x.fillStyle = '#fff'; x.font = 'bold 24px Arial'; x.textAlign = 'center'; x.fillText(Math.round(st.v * 3.6), 0, r * .6); });
    dial(512, 104, function (r) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.clip(); x.save(); x.rotate(st.roll); x.translate(0, st.pitch * 130); x.fillStyle = '#2f86d8'; x.fillRect(-300, -400, 600, 400); x.fillStyle = '#7a5230'; x.fillRect(-300, 0, 600, 400); x.fillStyle = '#fff'; x.fillRect(-300, -2, 600, 4); for (i = -3; i <= 3; i++) if (i) x.fillRect(-26, i * 23 - 1, 52, 3); x.restore(); x.fillStyle = '#ffb81e'; x.fillRect(-62, -4, 42, 8); x.fillRect(20, -4, 42, 8); x.fillRect(-5, -5, 10, 10); });
    dial(326, 72, function (r) { ticks(r, 10, 0, 6.283); hand(st.alt / 1000 * 6.283, r * .5, '#fff', 8); hand(st.alt / 100 * 6.283, r * .82, '#fff', 4); });
    dial(698, 72, function (r) { x.save(); x.rotate(-st.hdg); ticks(r, 24, 0, 6.283); x.fillStyle = '#d8342c'; x.beginPath(); x.moveTo(-9, -r * .55); x.lineTo(0, -r * .82); x.lineTo(9, -r * .55); x.fill(); x.restore(); if (st.tgt !== null) hand(st.tgt, r * .72, '#4fe06a', 7); });
    dial(882, 88, function (r) { ticks(r, 8, -2.3, 2.3); arc(r, 1.4, 2.3, '#d8342c'); hand(-2.3 + 4.6 * st.thr, r * .8, '#ffb81e', 6); });
    this.tx.needsUpdate = true;
  };

  /* ---------- postavy a predmety ---------- */
  P.person = function (c, wave) { var b = new P.Builder(), sk = 0xe8b48c; b.add(G.cyl, 0x2c3a52, -.13, .4, 0, 0, 0, 0, .11, .8, .11); b.add(G.cyl, 0x2c3a52, .13, .4, 0, 0, 0, 0, .11, .8, .11); b.add(G.cap, c, 0, 1.15, 0, 0, 0, 0, .27, .36, .2); b.add(G.sph, sk, 0, 1.78, 0, 0, 0, 0, .19); b.add(G.sph, 0x5a3a22, 0, 1.85, .04, 0, 0, 0, .2, .17, .2); var o = new T.Group(); o.add(new T.Mesh(b.build(), P.mat.prop)); var arms = []; [-1, 1].forEach(function (s) { var a = new P.Builder(); a.add(G.cyl6, c, 0, .3, 0, 0, 0, 0, .07, .6, .07); a.add(G.sphL, sk, 0, .64, 0, 0, 0, 0, .09); var g = new T.Group(); g.add(new T.Mesh(a.build(), P.mat.prop)); g.position.set(s * .27, 1.38, 0); g.rotation.z = s * -(wave ? .5 : 2.7); o.add(g); arms.push(g); }); o.userData.arms = arms; return o; };
  P.wave = function (o, t) { o.userData.arms.forEach(function (a, i) { a.rotation.z = (i ? -1 : 1) * (.45 + .4 * Math.sin(t * 7)); }); };
  P.ringMesh = function (r, c) { var o = new T.Group(), m = new T.MeshBasicMaterial({ color: c, fog: false, toneMapped: false }), a = new T.Mesh(new T.TorusGeometry(r, r * .05, 8, 36), m), b = new T.Mesh(new T.TorusGeometry(r * .93, r * .02, 6, 36), new T.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: .7 })); o.add(a, b); o.userData.m = m; return o; };
  P.crate = function () { var o = new T.Group(), b = new P.Builder(); b.add(G.box, 0xb8813e, 0, 0, 0, 0, 0, 0, 2.6, 2.2, 2.6);[-1, 1].forEach(function (s) { b.add(G.box, 0x7a5226, s * 1.0, 0, 0, 0, 0, 0, .3, 2.3, 2.75); b.add(G.box, 0x7a5226, 0, s * .8, 0, 0, 0, 0, 2.75, .3, 2.75); }); var m = new T.Mesh(b.build(), P.mat.prop); m.castShadow = true; o.add(m); var c = new P.Builder(); for (var i = 0; i < 10; i++) c.add(new T.SphereGeometry(5, 3, 6, i * .6283, .6283, 0, 1.5), i % 2 ? 0xffffff : 0xf0641e, 0, 8, 0); for (i = 0; i < 6; i++) c.add(G.cyl6, 0xeeeeee, Math.cos(i * 1.047) * 2.4, 4.6, Math.sin(i * 1.047) * 2.4, Math.sin(i * 1.047) * -.42 * -1, 0, Math.cos(i * 1.047) * -.42, .04, 7.4, .04); o.userData.ch = new T.Mesh(c.build(), P.mat.paint); o.add(o.userData.ch); return o; };
  P.targetPad = function (r) { var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');[[126, '#e8382c'], [96, '#fff'], [66, '#e8382c'], [34, '#fff'], [14, '#e8382c']].forEach(function (q) { x.fillStyle = q[1]; x.beginPath(); x.arc(128, 128, q[0], 0, 7); x.fill(); }); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; var g = new T.CircleGeometry(r, 32, 0, 6.2832), m; g = new T.RingGeometry(.1, r, 40, 8); g.rotateX(-Math.PI / 2); m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, transparent: true, opacity: .92 })); var u = g.attributes.uv, p = g.attributes.position; for (var i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / r / 2, .5 - p.getZ(i) / r / 2); return m; };
  P.drape = function (m, x, z, off) { var p = m.geometry.attributes.position, y0 = P.W.G(x, z); m.position.set(x, y0, z); for (var i = 0; i < p.count; i++) p.setY(i, P.W.G(x + p.getX(i), z + p.getZ(i)) - y0 + (off || .8)); p.needsUpdate = true; };
  P.boat = function (c) { var b = new P.Builder(); b.add(new T.SphereGeometry(1, 14, 8, 0, 6.3, 1.45, 1.7), c || 0xf0f0ee, 0, 1.6, 0, 0, 0, 0, 3.2, 3.6, 10); b.add(G.box, 0x8a5c34, 0, 1.7, 0, 0, 0, 0, 4.6, .3, 14); b.add(G.box, 0xf6f6f4, 0, 3.2, -1, 0, 0, 0, 3, 2.8, 5); b.add(G.box, 0x274a63, 0, 3.8, -3.6, 0, 0, 0, 2.6, 1.1, .2); b.add(G.box, 0xd8342c, 0, 4.8, -1, 0, 0, 0, 3.5, .3, 5.6); b.add(G.cyl6, 0xcccccc, 0, 7, 1, 0, 0, 0, .1, 5, .1); return new T.Mesh(b.build(), P.mat.paint); };
  /* lietadlová loď */
  P.carrier = function () { var o = new T.Group(), b = new P.Builder(), s = new T.Shape(); s.moveTo(-24, 170); s.lineTo(24, 170); s.lineTo(30, 120); s.lineTo(30, -150); s.lineTo(14, -178); s.lineTo(-14, -178); s.lineTo(-24, -140); s.lineTo(-24, 170); var d = new T.ExtrudeGeometry(s, { depth: 4, bevelEnabled: false }); b.add(d, 0x5a6068, 0, 10, 0, -Math.PI / 2, 0, 0, 1, -1, 1); b.add(new T.CylinderGeometry(1, .72, 1, 20), 0x7e8790, 0, 3, 0, 0, 0, 0, 21, 16, 166); b.add(G.box, 0x8a939c, 24, 23, 18, 0, 0, 0, 9, 18, 42); b.add(G.box, 0x274a63, 24, 30, 18, 0, 0, 0, 9.4, 3, 36); b.add(G.box, 0x8a939c, 24, 36, 22, 0, 0, 0, 6, 9, 14); b.add(G.cyl6, 0xaab2ba, 24, 47, 20, 0, 0, 0, .5, 20, .5); b.add(G.box, 0xaab2ba, 24, 50, 20, 0, 0, 0, 8, .5, .5); var m = new T.Mesh(b.build(), P.mat.prop); m.receiveShadow = m.castShadow = true; o.add(m); return o; };
})();
