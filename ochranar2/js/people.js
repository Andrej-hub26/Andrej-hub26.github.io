'use strict';
/* ===== Ochranár zvierat v2 – postavy: tvár, ruky s prstami, výstroj, kostra, postoje ===== */
(function () {
  var T = THREE, C = P.clamp, G = P.G, W = P.W, c_ = P.col, PI = Math.PI, S = Math.sin, K = Math.cos, L_ = P.lerp, sm = P.smooth, cache = {};
  function cached(k, f) { if (cache[k]) return cache[k]; var g = f(); g.keep = true; return cache[k] = g; }
  /* kosti: 0 panva 1 hrudník 2 hlava | ľavá ruka 3 4 5 | pravá 6 7 8 | ľavá noha 9 10 11 | pravá 12 13 14 */
  var MJ = [[0, .97, 0, -1], [0, 1.1, 0, 0], [0, 1.54, -.01, 1], [.185, 1.455, -.015, 1], [.235, 1.17, -.02, 3], [.262, .915, .005, 4], [-.185, 1.455, -.015, 1], [-.235, 1.17, -.02, 6], [-.262, .915, .005, 7], [.095, .93, 0, 0], [.108, .5, .008, 9], [.112, .085, -.015, 10], [-.095, .93, 0, 0], [-.108, .5, .008, 12], [-.112, .085, -.015, 13]];
  P.MJ = MJ;
  function g1(x, m, w) { x = (x - m) / w; return Math.exp(-x * x); }
  /* hlava: tvarovaná plocha s obočím, nosom, lícami a bradou; farba podľa miesta */
  function head(b, o, lo) {
    var sk = c_(o.skin), hr = c_(o.hair), dk = sk.clone().multiplyScalar(.62), lip = sk.clone().lerp(c_(0x9a4a40), .55), st = sk.clone().lerp(hr, .38), nu = lo ? 22 : 38, nv = lo ? 16 : 30, old = o.old || 0;
    function f(u, v) {
      var a = (u - .5) * 2 * PI, p = v * PI, y = -K(p), r = S(p), aa = Math.abs(a), fr = sm(1.7, .3, aa), x = S(a) * r * .077, z = K(a) * r * (K(a) > 0 ? .094 : .102), Y = y * .124;
      if (y < -.2) { var j = sm(-.2, -1, y); x *= 1 - j * .16; z *= 1 - j * .05; z += fr * j * .016; }
      var n = g1(a, 0, .17) * sm(-.36, -.2, y) * sm(.3, -.18, y); z += n * .029; z += g1(a, 0, .1) * g1(y, .1, .2) * .009;
      z += fr * g1(y, .25, .09) * sm(.95, .55, aa) * .008; z -= g1(aa, .36, .17) * g1(y, .09, .12) * .0125;
      x += (a > 0 ? 1 : -1) * g1(aa, .75, .3) * g1(y, -.1, .18) * .006; z += g1(aa, .6, .25) * g1(y, -.1, .15) * .005;
      z += g1(a, 0, .34) * g1(y, -.5, .07) * .005 + g1(a, 0, .34) * g1(y, -.63, .05) * .006 - g1(a, 0, .3) * g1(y, -.565, .025) * .003; z += g1(a, 0, .28) * g1(y, -.88, .12) * .01;
      return [x, 1.665 + Y, z + .012];
    }
    b.pat(0).bone(2).grid(nu, nv, f, function (u, v) {
      var a = (u - .5) * 2 * PI, aa = Math.abs(a), y = -K(v * PI), c = sk.clone(), line = aa < .9 ? .62 - aa * aa * .12 : aa < 1.35 ? .5 - (aa - .9) * 1.6 : -.35;
      c.lerp(lip, .22 * g1(aa, .62, .3) * g1(y, -.12, .2) + .2 * g1(a, 0, .15) * g1(y, -.18, .12)); c.lerp(dk, .55 * g1(aa, .36, .2) * g1(y, .08, .1)); c.lerp(dk, .3 * g1(aa, .42, .08) * g1(y, -.35, .12) * (1 + old));
      if (g1(a, 0, .3) * g1(y, -.565, .085) > .45) c.copy(lip); if (Math.abs(y + .565) < .022 && aa < .3) c.multiplyScalar(.45);
      var be = y < -.33 && aa < 1.5 && !(y > -.63 && y < -.5 && aa < .3) ? 1 : 0, mu = g1(a, 0, .42) * g1(y, -.42, .06) > .5; if (o.beard === 1 && (be || mu)) c.copy(hr); else if (o.stub && (be || mu)) c.copy(st);
      if (y > line && !o.bald) c.copy(hr); else if (o.bald && y > line) c.lerp(hr, .2); if (o.mask && y < .02) c.copy(c_(o.mask)); if (o.paint) c.lerp(c_(0x3a3c28), .5 * g1(y, -.1, .3)); return c;
    });
    if (!o.mask) { var mz = f(.5, Math.acos(.565) / PI)[2]; b.add(G.sph, lip, 0, 1.5985, mz - .0025, .2, 0, 0, .0235, .0042, .0065).add(G.sph, lip, 0, 1.5905, mz - .002, -.2, 0, 0, .0205, .0052, .0075).add(G.sph, 0x3a1a16, 0, 1.5948, mz + .0008, 0, 0, 0, .0225, .0016, .005); }
    var s, hh = o.hat || o.beanie || o.hood || o.bald;
    for (s = -1; s <= 1; s += 2) {
      b.add(G.sph, 0xe8e4dc, s * .0315, 1.677, .083, 0, 0, 0, .0135, .011, .0115).add(G.sphL, o.eye || 0x3a2818, s * .0315, 1.677, .0905, 0, 0, 0, .0066, .0068, .005).add(G.sphL, 0x0a0808, s * .0315, 1.677, .0935, 0, 0, 0, .003, .0032, .003).add(G.sph, sk.clone().multiplyScalar(.86), s * .0315, 1.685, .083, 0, 0, 0, .0155, .0068, .0135);
      b.add(G.box, hr.clone().multiplyScalar(.8), s * .033, 1.6985, .1, .1, s * .35, s * -.14, .033, .0068, .008); b.add(G.sph, sk, s * .081, 1.665, -.002, 0, s * .35, 0, .009, .03, .018).add(G.sphL, dk, s * .086, 1.667, .003, 0, s * .35, 0, .005, .018, .009);
    }
    if (!hh) { b.pat(14).grid(lo ? 14 : 22, 8, function (u, v) { var a = (u - .5) * 2 * PI, aa = Math.abs(a), y0 = aa < .9 ? .55 : aa < 1.4 ? .2 : -.45, y = L_(y0, 1, v), r = Math.sqrt(Math.max(0, 1 - y * y)), q = 1.06 + .05 * sm(0, .5, v); return [S(a) * r * .079 * q, 1.667 + y * .126 * (1 + .05 * v), (K(a) > 0 ? K(a) * .096 : K(a) * .106) * r * q + .012]; }, hr); }
    if (o.pony) b.pat(14).tube([[0, 1.72, -.09, .03, .03, hr, [2, 2, 0]], [0, 1.64, -.14, .036, .034, hr, [2, 2, 0]], [0, 1.48, -.14, .014, .014, hr, [2, 1, .5]]], 8);
    if (o.beard === 2) b.pat(14).add(G.sph, hr, 0, 1.585, .062, .25, 0, 0, .05, .055, .045);
    if (o.beanie) { var H = c_(o.beanie); b.pat(14).tube([[0, 1.712, .004, .0835, .104, H, [2, 2, 0]], [0, 1.745, .002, .0865, .107, H, [2, 2, 0]], [0, 1.75, .002, .081, .101, H.clone().multiplyScalar(.75), [2, 2, 0]], [0, 1.785, -.002, .07, .086, H, [2, 2, 0]], [0, 1.808, -.006, .038, .05, H, [2, 2, 0]]], lo ? 12 : 18); }
    if (o.hat) { H = c_(o.hat); var hd = H.clone().multiplyScalar(.72); b.pat(14).tube([[0, 1.722, .004, .084, .105, H, [2, 2, 0]], [0, 1.745, .003, .0845, .1055, hd, [2, 2, 0]], [0, 1.75, .003, .083, .104, H, [2, 2, 0]], [0, 1.782, -.002, .074, .092, H, [2, 2, 0]], [0, 1.806, -.006, .046, .058, H, [2, 2, 0]], [0, 1.812, -.006, .01, .012, H, [2, 2, 0]]], lo ? 12 : 18); b.grid(10, 3, function (u, v) { var a = (u - .5) * 2.1, w = .1 + v * .075; return [S(a) * (.084 + v * .012), 1.727 - v * .012 - Math.abs(S(a)) * .02 * v, K(a) * w + .01]; }, hd); if (o.emb) b.pat(0, .6).add(G.cyl16, 0xc8a040, 0, 1.752, .107, PI / 2 - .15, 0, 0, .015, .006, .015); }
    if (o.hood) { H = c_(o.hood); b.pat(o.camo ? 13 : 14).grid(lo ? 14 : 22, 9, function (u, v) { var a = .95 + u * (2 * PI - 1.9), y = L_(-1.15, 1, v), r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y) * .96)), q = 1.2; if (v < .25) r = Math.max(r, .78); return [S(a) * r * .083 * q, 1.667 + y * .132 * 1.05, K(a) * r * .104 * q + .006]; }, H); }
    if (o.glas) { b.pat(0); for (s = -1; s <= 1; s += 2) b.add(G.tor, 0x14161a, s * .033, 1.676, .104, 0, s * .12, 0, .0185, .0165, .012).add(G.box, 0x14161a, s * .078, 1.68, .055, 0, 0, 0, .004, .005, .095); b.add(G.box, 0x14161a, 0, 1.68, .109, 0, 0, 0, .016, .004, .004); }
    b.pat(0);
  }
  /* dlaň s prstami; col rukavica alebo koža, kosť */
  function hand(b, s, x, y, z, col, bn, lo) {
    var q = b.b.slice(), i, j; b.bone(bn).pat(0).add(G.sph, col, x + s * .004, y - .055, z + .006, 0, 0, 0, .0195, .05, .04);
    if (lo) { b.add(G.sph, col, x - s * .004, y - .115, z + .012, .2, 0, 0, .017, .042, .034).add(G.cap, col, x - s * .004, y - .06, z + .045, .55, 0, 0, .011, .025, .011); b.b = q; return; }
    for (i = 0; i < 4; i++) { var fz = z + .034 - i * .0185, L = [.03, .034, .032, .026][i]; for (j = 0; j < 3; j++) { var k = j * .32 + .12; b.add(G.cap, col, x + s * (.006 - j * j * .0042 - .002), y - .1 - j * L * .8, fz, 0, 0, -s * k, .0088 - j * .0009, L * .5, .0088 - j * .0009); } }
    b.add(G.cap, col, x - s * .006, y - .046, z + .045, .75, 0, -s * .15, .0108, .026, .0108).add(G.cap, col, x - s * .011, y - .078, z + .062, .3, 0, -s * .25, .0098, .024, .0098); b.b = q;
  }
  P.handGeo = hand;
  function manGeo(o, lo) {
    var b = new P.Builder(true), A = c_(o.a), Q = c_(o.b), sk = c_(o.skin), s, i, sg = lo ? 10 : 18, ap = o.camo ? 13 : 14, qp = o.pcamo ? 13 : 14, bt = c_(o.boots || 0x2c241e), gl = o.gloves ? c_(o.gloves) : sk, w = o.wide || 1, pd = o.puff || 0;
      function at(a, c, t) { return [L_(a[0], c[0], t), L_(a[1], c[1], t), L_(a[2], c[2], t)]; } function rg(a, c, t, rx, ry, col, bn) { var q = at(a, c, t); return [q[0], q[1], q[2], rx, ry, col, bn]; }
    /* trup */
    b.pat(qp).tube([[0, .845, .002, .135 * w, .098, Q, [0, 0, 0]], [0, .9, -.004, .162 * w, .112, Q, [0, 0, 0]], [0, .985, 0, .158 * w, .108, Q, [0, 1, .1]], [0, 1.0, 0, .15 * w, .104, Q, [0, 1, .2]]], sg);
    b.pat(ap).tube([[0, .93, 0, (.168 + pd) * w, .117 + pd, A.clone().multiplyScalar(.85), [0, 1, .1]], [0, .95, 0, (.17 + pd) * w, .12 + pd, A, [0, 1, .2]], [0, 1.03, 0, (.155 + pd) * w, .111 + pd, A, [0, 1, .5]], [0, 1.12, .004, (.157 + pd) * w, .112 + pd, A, [1, 1, 0]], [0, 1.24, .006, (.172 + pd) * w, .12 + pd, A, [1, 1, 0]], [0, 1.35, .002, (.184 + pd) * w, .121 + pd, A, [1, 1, 0]], [0, 1.42, -.004, (.18 + pd) * w, .112 + pd, A, [1, 1, 0]], [0, 1.465, -.01, .145 * w, .095, A, [1, 1, 0]], [0, 1.495, -.014, .1, .08, A, [1, 1, 0]], [0, 1.53, -.014, .07, .07, A, [1, 2, .25]]], sg);
    b.pat(0).tube([[0, 1.47, -.014, .066, .066, sk, [1, 1, 0]], [0, 1.53, -.008, .06, .063, sk, [1, 2, .5]], [0, 1.6, .002, .056, .064, sk, [2, 2, 0]]], lo ? 8 : 14, null, false);
    b.pat(ap).tube([[0, 1.5, -.014, .082, .08, A.clone().multiplyScalar(.9), [1, 1, 0]], [0, 1.545, -.018, .073, .074, A.clone().multiplyScalar(.9), [1, 2, .25]]], lo ? 9 : 14, null, false);
    b.pat(0).bone(1).add(G.box, A.clone().multiplyScalar(.45), 0, 1.24, .1225 + pd, 0, 0, 0, .008, .42, .008);
    /* opasok */
    b.bone(0).pat(0).tube([[0, .952, 0, (.163 + pd) * w, .116 + pd, 0x1c1814, [0, 0, 0]], [0, .99, 0, (.161 + pd) * w, .1145 + pd, 0x1c1814, [0, 0, 0]]], sg, null, false); if (!pd) b.pat(0, .7).add(G.box, 0x9a9488, 0, .971, .118, 0, 0, 0, .045, .035, .008).pat(0);
    if (o.scarf) b.pat(14).add(G.tor, o.scarf, 0, 1.512, -.005, PI / 2 + .15, 0, 0, .07, .072, .17).pat(0);
    /* vesta strážcu s vreckami, vysielačkou, putami a lekárničkou */
    if (o.vest) { var V = c_(o.vest), vd = V.clone().multiplyScalar(.68); b.pat(14).tube([[0, 1.03, .003, .17, .126, V, [0, 1, .5]], [0, 1.05, .003, .173, .131, V, [1, 1, 0]], [0, 1.2, .006, .184, .139, V, [1, 1, 0]], [0, 1.34, .004, .19, .139, V, [1, 1, 0]], [0, 1.42, -.004, .165, .122, V, [1, 1, 0]], [0, 1.46, -.01, .12, .1, V, [1, 1, 0]]], sg); b.bone(1);
      for (i = -1; i <= 1; i++) b.add(G.box, vd, i * .082, 1.115, .133 - Math.abs(i) * .014, 0, i * .32, 0, .068, .095, .034).add(G.box, V, i * .082, 1.15, .1365 - Math.abs(i) * .014, 0, i * .32, 0, .07, .035, .036); b.add(G.box, vd, -.085, 1.31, .137, 0, -.25, 0, .07, .075, .022);
      b.pat(0).add(G.box, 0x16181a, .095, 1.325, .14, 0, .3, 0, .042, .085, .03).add(G.cyl6, 0x101214, .11, 1.41, .135, 0, 0, 0, .0045, .12, .0045); b.add(G.box, 0xd8d8cc, 0, 1.365, -.137, 0, 0, 0, .21, .05, .006).add(G.box, 0xc8a040, -.085, 1.37, .136, 0, -.2, 0, .045, .02, .006); b.pat(0, .7).add(G.cyl16, 0xd0a83c, .0, 1.375, .1365, PI / 2, 0, 0, .02, .007, .02).pat(0);
      b.bone(0).add(G.box, 0x1c1c1a, .135, .925, .075, 0, .9, 0, .05, .085, .035).add(G.box, 0x1c1c1a, -.155, .905, .03, 0, 0, .05, .035, .13, .06).pat(0, .75).add(G.tor, 0xa8acb0, .165, .935, -.03, 0, PI / 2, 0, .028, .028, .05).add(G.tor, 0xa8acb0, .172, .9, -.045, 0, PI / 2 + .2, 0, .028, .028, .05).pat(0); b.pat(14).add(G.box, 0x7a2a22, 0, .955, -.135, 0, 0, 0, .15, .1, .06).pat(0).add(G.box, 0xe8e4dc, 0, .955, -.167, 0, 0, 0, .05, .016, .006).add(G.box, 0xe8e4dc, 0, .955, -.167, 0, 0, 0, .016, .05, .006); }
    if (o.pack) { var Pk = c_(o.pack); b.bone(1).pat(14).add(G.cap, Pk, 0, 1.24, -.175, 0, 0, 0, .13, .15, .085).add(G.box, Pk.clone().multiplyScalar(.7), 0, 1.15, -.255, 0, 0, 0, .17, .13, .04).add(G.cyl16, 0x6a6450, 0, 1.44, -.17, 0, 0, PI / 2, .05, .3, .05); for (s = -1; s <= 1; s += 2) b.add(G.box, Pk.clone().multiplyScalar(.6), s * .1, 1.33, .117 + pd, -.1, 0, 0, .03, .22, .012); b.pat(0); }
    /* ruky */
    for (s = -1; s <= 1; s += 2) {
      var u = s > 0 ? 3 : 6, l = u + 1, h = u + 2, J1 = MJ[u], J2 = MJ[l], J3 = MJ[h], p2 = pd * .7, sl = o.short ? 1 : 0;
      b.pat(ap).tube([[s * .085, 1.425, -.012, .04 + p2, .05 + p2, A, [1, 1, 0]], [s * .145, 1.438, -.014, .05 + p2, .06 + p2, A, [1, u, .25]], [s * .183, 1.422, -.016, .056 + p2, .065 + p2, A, [1, u, .7]], rg(J1, J2, .18, .06 + p2, .064 + p2, A, [u, u, 0]), rg(J1, J2, .5, .051 + p2, .055 + p2, A, [u, u, 0]), rg(J1, J2, .8, .047 + p2, .05 + p2, A, [u, l, .2]), rg(J1, J2, 1, .047 + p2, .05 + p2, sl ? sk : A, [u, l, .5]), rg(J2, J3, .22, .046 + p2 * .8, .049 + p2 * .8, sl ? sk : A, [l, l, 0]), rg(J2, J3, .55, .04 + p2 * .6, .042 + p2 * .6, sl ? sk : A, [l, l, 0]), rg(J2, J3, .88, .034 + p2 * .4, .036 + p2 * .4, sl ? sk : A.clone().multiplyScalar(.8), [l, h, .2])], lo ? 8 : 14, [0, 0, 1]);
      b.pat(0).tube([rg(J2, J3, .84, .027, .031, gl, [l, l, 0]), rg(J2, J3, 1, .0255, .031, gl, [l, h, .5]), [J3[0] + s * .003, J3[1] - .03, J3[2] + .003, .023, .036, gl, [h, h, 0]]], lo ? 7 : 12, [0, 0, 1]); hand(b, s, J3[0], J3[1], J3[2], gl, h, lo); if (o.vest && s > 0) { b.bone(l); b.add(G.cyl16, 0x141618, s * .259, .945, .002, 0, 0, s * .1, .036, .02, .04); }
      if (o.patch) { b.bone(u).pat(0).add(G.box, o.patch, s * .262, 1.36, -.015, 0, 0, s * .17, .006, .06, .05).pat(14); }
    }
    /* nohy */
    for (s = -1; s <= 1; s += 2) {
      u = s > 0 ? 9 : 12; l = u + 1; h = u + 2; J1 = MJ[u]; J2 = MJ[l]; J3 = MJ[h];
      b.pat(qp).tube([[s * .075, .965, 0, .078 * w, .1, Q, [0, u, .25]], [s * .09, .9, -.004, .086 * w, .102, Q, [0, u, .7]], rg(J1, J2, .22, .086 * w, .096, Q, [u, u, 0]), rg(J1, J2, .55, .074, .081, Q, [u, u, 0]), rg(J1, J2, .85, .064, .07, Q, [u, l, .2]), rg(J1, J2, 1, .061, .068, Q, [u, l, .5]), rg(J2, J3, .2, .061, .067, Q, [l, l, 0]), rg(J2, J3, .45, .06, .066, Q, [l, l, 0]), rg(J2, J3, .68, .056, .06, Q, [l, l, 0]), rg(J2, J3, .72, .046, .05, Q.clone().multiplyScalar(.7), [l, l, 0])], lo ? 9 : 16);
      if (o.cargo) b.bone(u).add(G.box, Q.clone().multiplyScalar(.82), s * .182, .66, .0, 0, 0, s * .03, .03, .15, .12).add(G.box, Q.clone().multiplyScalar(.95), s * .186, .72, 0, 0, 0, s * .03, .032, .035, .125); if (o.knee) b.bone(l).pat(0).add(G.sph, 0x1e2020, s * .109, .495, .055, 0, 0, 0, .052, .07, .03);
      b.pat(0).tube([rg(J2, J3, .62, .05, .054, bt, [l, l, 0]), rg(J2, J3, .85, .045, .053, bt, [l, h, .3]), [J3[0], .06, -.012, .044, .062, bt, [h, h, 0]], [J3[0], .03, -.01, .043, .06, bt, [h, h, 0]]], lo ? 8 : 13); b.bone(h).add(G.sph, bt, J3[0], .045, .075, .1, 0, 0, .046, .05, .105).add(G.sph, bt, J3[0], .035, .13, 0, 0, 0, .042, .036, .06).add(G.box, bt.clone().multiplyScalar(.45), J3[0], .012, .045, 0, 0, 0, .086, .026, .27); if (!lo) for (i = 0; i < 4; i++) b.add(G.box, 0x8a8272, J3[0], .075 + i * .024, .072 - i * .018, -.7, 0, 0, .04, .005, .006);
    }
    if (o.gun) { b.bone(1); gunParts(b, .03, 1.24, -.165 - (o.pack ? .14 : 0), .75); }
    head(b, o, lo); return b.build();
  }
  /* puška: stred v (x,y,z), sklon v rovine chrbta */
  function gunParts(b, x, y, z, rz, dart) { function p(l, o) { return [x + S(-rz) * l + K(rz) * o, y + K(rz) * l + S(rz) * o]; } var q; b.pat(3); q = p(-.3, -.02); b.add(G.box, 0x5a3c22, q[0], q[1], z, 0, 0, rz, .07, .26, .035); q = p(-.08, 0); b.add(G.box, 0x4e341e, q[0], q[1], z, 0, 0, rz, .045, .3, .04); b.pat(0, .45); q = p(.0, .015); b.add(G.box, 0x2a2c2e, q[0], q[1], z, 0, 0, rz, .04, .2, .034); q = p(.32, .018); b.add(G.cyl, 0x26282a, q[0], q[1], z, 0, 0, rz, .0115, .55, .0115); if (dart) { q = p(.02, .06); b.add(G.cyl, 0x1a1c1e, q[0], q[1], z, 0, 0, rz, .018, .24, .018); } b.pat(0); }

  /* ---------- postoje: kosti [x,y,z], r = [sklon trupu, zmena výšky, posun dopredu, náklon do boku] ---------- */
  function sy(o, a) { for (var k in a) { var q = a[k], i = +k; o[i] = q; o[i + 3] = [q[0], -q[1], -q[2]]; } return o; }
  var PO = P.PO = {
    stoj: sy({ 1: [.02, 0, 0] }, { 3: [.05, 0, .1], 4: [-.28, 0, 0], 9: [-.02, 0, .05], 10: [.05, 0, 0] }),
    pozor: sy({ 1: [.1, 0, 0], r: [0, -.05, 0] }, { 3: [-.5, 0, .22], 4: [-1.25, 0, -.2], 9: [-.3, 0, .16], 10: [.45, 0, 0], 11: [-.15, 0, 0] }),
    auto: sy({ r: [0, 0, 0] }, { 9: [-1.45, 0, .08], 10: [1.35, 0, 0], 3: [-.95, -.12, 0], 4: [-.55, 0, 0] }),
    plazi: sy({ 1: [.55, 0, 0], 2: [-.45, 0, 0], r: [0, -.17, 0] }, { 3: [-.55, 0, .12], 4: [-1, 0, 0], 9: [-.85, 0, .1], 10: [1.15, 0, 0], 11: [-.3, 0, 0] }),
    klak: { 1: [.3, 0, 0], 2: [.25, 0, 0], 9: [-1.5, 0, .1], 10: [1.55, 0, 0], 11: [-.05, 0, 0], 12: [.1, 0, -.08], 13: [1.6, 0, 0], 14: [.6, 0, 0], 3: [-.95, 0, .1], 4: [-.8, 0, 0], 6: [-.85, 0, -.1], 7: [-.9, 0, 0], r: [0, -.43, 0] },
    drep: sy({ 1: [.5, 0, 0], 2: [-.3, 0, 0], r: [0, -.52, 0] }, { 9: [-1.8, 0, .16], 10: [2.2, 0, 0], 11: [-.45, 0, 0], 3: [-.8, 0, .12], 4: [-.8, 0, 0] }),
    drzi: sy({ 1: [.1, 0, 0], 2: [.1, 0, 0], r: [0, 0, 0] }, { 3: [-.85, 0, .05], 4: [-.75, 0, 0] }),
    ruky: sy({ 1: [-.05, 0, 0], 2: [.1, 0, 0] }, { 3: [-2.6, 0, .5], 4: [-.5, 0, 0] }),
    svieti: { 6: [-1.0, 0, 0], 7: [-.5, 0, 0], 3: [.05, 0, .12], 4: [-.3, 0, 0] },
    puska: { 1: [.05, .35, 0], 2: [.1, -.35, 0], 3: [-1.25, -.55, .1], 4: [-.55, 0, 0], 6: [-.75, .35, -.25], 7: [-1.75, 0, 0], 9: [-.2, 0, .12], 10: [.25, 0, 0], 12: [.15, 0, -.1], 13: [.15, 0, 0], r: [0, -.02, 0] },
    nesie: sy({ 1: [-.06, 0, 0] }, { 3: [-.75, -.25, .1], 4: [-1.35, -.35, 0] }),
    /* zápas a zatknutie */
    skok: { 1: [.35, 0, 0], 2: [-.55, 0, 0], 3: [-2.5, 0, .25], 4: [-.3, 0, 0], 6: [-2.5, 0, -.25], 7: [-.3, 0, 0], 9: [.3, 0, .08], 10: [.5, 0, 0], 12: [.05, 0, -.08], 13: [.9, 0, 0], r: [1.1, -.42, .1] },
    zem: { 1: [0, 0, 0], 2: [-.3, .5, 0], 3: [-2.5, 0, .55], 4: [-.9, 0, 0], 6: [-2.3, 0, -.6], 7: [-1.1, 0, 0], 9: [0, 0, .1], 10: [.1, 0, 0], 11: [.9, 0, 0], 12: [0, 0, -.14], 13: [.25, 0, 0], 14: [.9, 0, 0], r: [1.53, -.84, 0] },
    nazad: { 1: [-.15, 0, 0], 3: [.3, 0, .9], 4: [-.5, 0, 0], 6: [.3, 0, -1], 7: [-.6, 0, 0], 9: [-.3, 0, .15], 10: [.5, 0, 0], 12: [-.1, 0, -.15], 13: [.2, 0, 0], r: [-1.5, -.83, 0] },
    kolenom: { 1: [.95, 0, 0], 2: [.1, 0, 0], 9: [-1.75, 0, .2], 10: [1.9, 0, 0], 11: [-.1, 0, 0], 12: [-.15, 0, -.15], 13: [1.75, 0, 0], 14: [.6, 0, 0], 3: [-.95, -.15, 0], 4: [-.35, 0, 0], 6: [-.95, .15, 0], 7: [-.35, 0, 0], r: [0, -.4, 0] },
    puta: { 1: [.12, 0, 0], 2: [.35, 0, 0], 3: [.62, 0, .12], 4: [-.35, 0, -.85], 5: [0, 0, -.25], 6: [.62, 0, -.12], 7: [-.35, 0, .85], 8: [0, 0, .25] },
    udrie: { 1: [.05, .7, 0], 2: [0, -.5, 0], 6: [-2.9, 0, -.4], 7: [-.9, 0, 0], 3: [-.9, 0, .3], 4: [-1.2, 0, 0], 9: [-.4, 0, .1], 10: [.4, 0, 0], 12: [.3, 0, -.1], 13: [.2, 0, 0], r: [0, -.04, 0] },
    udrel: { 1: [.35, -.7, 0], 2: [0, .5, 0], 6: [-.9, .3, .2], 7: [-.2, 0, 0], 3: [-.3, 0, .3], 4: [-1.2, 0, 0], 9: [-.7, 0, .1], 10: [.6, 0, 0], 12: [.5, 0, -.1], 13: [.3, 0, 0], r: [0, -.1, .1] },
    uhyb: { 1: [.5, .3, .5], 2: [-.3, 0, -.3], 3: [-.8, 0, .7], 4: [-1.3, 0, 0], 6: [-.8, 0, -.2], 7: [-1.5, 0, 0], 9: [-.9, 0, .6], 10: [1.1, 0, 0], 12: [-.4, 0, -.5], 13: [1.3, 0, 0], r: [0, -.28, 0] },
    boli: { 1: [.45, 0, .1], 2: [.3, 0, 0], 3: [-.6, .4, -.2], 4: [-1.6, 0, 0], 6: [-.55, -.5, .2], 7: [-1.5, 0, 0], 9: [-.5, 0, .1], 10: [.8, 0, 0], 12: [-.1, 0, -.1], 13: [.5, 0, 0], r: [0, -.12, 0] },
    lieci: { 1: [.45, 0, 0], 2: [.35, 0, 0], 9: [-1.7, 0, .2], 10: [1.6, 0, 0], 12: [.1, 0, -.08], 13: [1.6, 0, 0], 14: [.6, 0, 0], 3: [-.75, .3, 0], 4: [-.9, 0, 0], 6: [-.9, .6, 0], 7: [-1.1, 0, 0], r: [0, -.43, 0] },
    sprej: { 1: [.05, 0, 0], 3: [-1.35, -.3, .1], 4: [-.3, 0, 0], 6: [-1.45, .05, 0], 7: [-.12, 0, 0], 9: [-.35, 0, .1], 10: [.35, 0, 0], 12: [.3, 0, -.1], 13: [.2, 0, 0], r: [0, -.03, 0] }
  }; PO.krivi = PO.boli;
  P.Man = function (o) {
    o.lo = o.lo === undefined ? !W.quality : o.lo; var g = cached('m' + JSON.stringify(o), function () { return manGeo(o, o.lo); }), bs = this.b = MJ.map(function () { return new T.Bone(); }); MJ.forEach(function (j, i) { var p = j[3] >= 0 ? MJ[j[3]] : [0, 0, 0]; bs[i].position.set(j[0] - p[0], j[1] - p[1], j[2] - p[2]); if (j[3] >= 0) bs[j[3]].add(bs[i]); });
    var m = this.m = new T.SkinnedMesh(g, P.mat.fig); m.add(bs[0]); m.updateMatrixWorld(true); m.bind(new T.Skeleton(bs)); m.castShadow = true; m.frustumCulled = false; this.o = new T.Group(); this.o.add(m); this.ph = Math.random() * 6; this.pose = 'stoj'; this.v = 0; this.look = 0; this.x = this.z = this.yaw = 0; this.oy = 0; this.r = [0, 0, 0, 0]; this.kk = 9; this.ov = null;
  };
  var Z = [0, 0, 0];
  P.Man.prototype = {
    update: function (dt) {
      this.ph += dt * (this.v > .1 ? 2 + this.v * 1.42 : 1.6); var p = PO[this.pose] || PO.stoj, e = 1 - Math.exp(-this.kk * dt), walk = this.v > .1 && !/auto|zem|nazad|skok|klak|drep|kolenom|lieci/.test(this.pose), run = walk ? sm(2.4, 4.6, this.v) : 0, w = walk ? C(this.v / 2.6, .25, 1) : 0, s = S(this.ph * 1.5), c = K(this.ph * 1.5), i, q, free = this.pose === 'stoj', lim = this.limp || 0, r, t = this.ph, ov = this.ov;
      for (i = 0; i < 15; i++) {
        q = ov && ov[i] || p[i] || Z; var x = q[0], y = q[1], z = q[2];
        if (walk) { var A = .52 + run * .38; if (i === 9) x = (this.pose === 'plazi' ? x * .55 : 0) - s * A * w - run * .12; if (i === 12) x = (this.pose === 'plazi' ? x * .55 : 0) + s * A * w * (1 - lim * .55) - run * .12; if (i === 10) x = (this.pose === 'plazi' ? x * .5 : .06) + Math.max(0, c) * (1 + run * .75) * w + run * .2; if (i === 13) x = (this.pose === 'plazi' ? x * .5 : .06) + Math.max(0, -c) * (1 + run * .75) * w * (1 - lim * .8) + run * .2; if (i === 11) x = -s * .25 * w - Math.max(0, c) * .2; if (i === 14) x = s * .25 * w - Math.max(0, -c) * .2;
          if (free && !(ov && ov[i])) { if (i === 3) { x = s * (.5 + run * .35) * w; z = .1; } if (i === 6) { x = -s * (.5 + run * .35) * w; z = -.1; } if (i === 4) x = -.3 - run * 1.15 - Math.max(0, -s) * .35 * w; if (i === 7) x = -.3 - run * 1.15 - Math.max(0, s) * .35 * w; }
          if (i === 1) { x += run * .2 + .03; y += -s * .1 * w; z += lim * S(this.ph * 1.5) * .09; } if (i === 2) { x -= run * .14; y += s * .06 * w; } }
        else if (i === 1) { x += S(t) * .014; } else if (i === 2 && free) y += S(t * .31) * .12;
        if (this.pant && i === 1) x += .1 + S(t * 4) * .035; if (i === 2) y += this.look; if (this.shake && i) { x += S(t * 31 + i * 2) * .05 * this.shake; z += K(t * 27 + i) * .04 * this.shake; } r = this.b[i].rotation; r.x += (x - r.x) * e; r.y += (y - r.y) * e; r.z += (z - r.z) * e;
      }
      var R = p.r || Z, dy = R[1] + (walk ? Math.abs(c) * (.035 + run * .045) * w - .025 * w - run * .03 : 0) - lim * Math.max(0, s) * .03 * w, k = this.r; k[0] += (R[0] - k[0]) * e; k[1] += (dy - k[1]) * e; k[2] += ((R[2] || 0) - k[2]) * e; k[3] += ((this.roll || 0) - k[3]) * e; var b0 = this.b[0]; b0.rotation.x = k[0]; b0.rotation.z = k[3]; b0.position.set(0, MJ[0][1] + k[1], k[2]);
    },
    place: function (x, z, yaw) { this.x = x; this.z = z; if (yaw !== undefined) this.yaw = yaw; this.o.position.set(x, W.floor(x, z) + this.oy, z); this.o.rotation.y = this.yaw; return this; },
    snap: function () { var k = this.kk; this.kk = 999; this.update(.016); this.kk = k; return this; },
    hold: function (k, hb) { if (this.it) { this.it.parent.remove(this.it); this.it = null; } if (!k) return; var m = this.it = P.item(k); hb = hb || 8; this.b[hb].add(m); return m; },
    /* svetová poloha kosti */
    bp: function (i, out) { return (out || new T.Vector3()).setFromMatrixPosition(this.b[i].matrixWorld); },
    kill: function () { if (this.o.parent) this.o.parent.remove(this.o); this.m.skeleton.dispose(); }
  };
  /* ---------- veci do ruky ---------- */
  P.item = function (k) {
    var g = cached('i' + k, function () {
      var b = new P.Builder(), i; b.pat(0); if (k === 'palica') b.pat(3).tube([[0, -.09, -.1, .017, .017, 0x4a3420], [0, -.09, .2, .02, .02, 0x5a4028], [.01, -.085, .55, .027, .027, 0x664a30]], 7, [1, 0, 0]); else if (k === 'noz') b.add(G.box, 0x1c1a18, 0, -.09, 0, 0, 0, 0, .024, .03, .11).pat(0, .85).add(G.cone4, 0xc8ccd0, 0, -.09, .13, PI / 2, 0, 0, .004, .17, .014);
      else if (k === 'baterka') b.pat(0, .3).add(G.cyl, 0x1a1c1e, 0, -.09, .03, PI / 2, 0, 0, .016, .15, .016).add(G.cyl, 0x1a1c1e, 0, -.09, .12, PI / 2, 0, 0, .025, .05, .025).pat(0).add(G.cyl, 0xfff2c8, 0, -.09, .147, PI / 2, 0, 0, .021, .004, .021); else if (k === 'sprej') b.add(G.cyl16, 0xb0382a, 0, -.07, .02, 0, 0, 0, .026, .17, .026).add(G.box, 0x1a1a1a, 0, .03, .03, 0, 0, 0, .03, .035, .06);
      else if (k === 'puska' || k === 'uspavac') { var b2 = new P.Builder(); gunParts(b2, 0, 0, 0, 0, k === 'uspavac'); for (i = 0; i < b2.v; i++) { var y = b2.p[i * 3 + 1], x = b2.p[i * 3], z = b2.p[i * 3 + 2]; b2.p[i * 3] = z; b2.p[i * 3 + 1] = x - .055; b2.p[i * 3 + 2] = y + .2; y = b2.n[i * 3 + 1]; x = b2.n[i * 3]; z = b2.n[i * 3 + 2]; b2.n[i * 3] = z; b2.n[i * 3 + 1] = x; b2.n[i * 3 + 2] = y; } for (i = 0; i < b2.i.length; i += 3) { var t = b2.i[i]; b2.i[i] = b2.i[i + 1]; b2.i[i + 1] = t; } b = b2; for (i = 0; i < b.i.length; i += 3) { t = b.i[i]; b.i[i] = b.i[i + 1]; b.i[i + 1] = t; } }
      else if (k === 'hasiak') b.add(G.cyl, 0x282a2c, 0, -.08, .12, PI / 2, 0, 0, .014, .4, .014).add(G.cone, 0x282a2c, 0, -.08, .36, -PI / 2, 0, 0, .03, .1, .03); return b.build();
    }); var m = new T.Mesh(g, P.mat.prop); m.castShadow = true; return m;
  };

  /* ---------- strážca ---------- */
  var HS = { matko: { skin: 0xe0b08c, hair: 0x4a3020 }, adamko: { skin: 0xe6b894, hair: 0xa07c48, hat: 0xb4622a, a: 0x8a7c58 } };
  P.hero = function (o) { var q = { a: 0x6c7454, b: 0x5a5542, vest: 0x484f3a, hat: 0x464d38, emb: 1, boots: 0x3a2c20, cargo: 1, knee: 1, patch: 0x8a7a3c, gloves: 0x26241f, stub: 1 }, h = HS[P.who], k; for (k in h) q[k] = h[k]; if (o && o.bare) q.hat = 0; return new P.Man(q); };
  P.ranger = function (i) { var r = P.rng(i * 71 + 5); return new P.Man({ a: 0x5a6046, b: 0x4a4636, vest: 0x3c4232, skin: r.pick([0xe0b08c, 0x7a5038, 0xb88458]), hair: r.pick([0x1c1410, 0x4a3020, 0x2a1c14]), hat: r() < .8 ? 0x3a4030 : 0, emb: 1, pony: r() < .4, stub: r() < .5, cargo: 1, boots: 0x2c241e, lo: true }); };
  P.medic = function () { return new P.Man({ a: 0x9a3026, b: 0x2c3038, skin: 0xe0b08c, hair: 0x3a2818, vest: 0xb8b4a0, boots: 0x1e1c1a, lo: true }); };

  /* ---------- pytliaci ---------- */
  P.COL = [['červená', 0x9a3428], ['modrá', 0x3c5c94], ['žltá', 0xb8963c], ['čierna', 0x34373c], ['hnedá', 0x7a5632], ['sivá', 0x8a8c8c], ['zelená', 0x56684a]];
  var FN = ['Viktor', 'Roman', 'Igor', 'Dušan', 'Marek', 'Boris', 'Karol', 'Tibor', 'Ondrej', 'Filip', 'Štefan', 'Norbert', 'Radovan', 'Milan', 'Ladislav', 'Gregor'], NN = ['Hrubý', 'Kráľ', 'Mrázik', 'Tichý', 'Vrana', 'Drábik', 'Kováč', 'Sokol', 'Urban', 'Baran', 'Čierny', 'Hudák', 'Lacko', 'Mráz', 'Rusnák', 'Šimko', 'Bielik', 'Krajčí'], BN = ['Šakal', 'Kobra', 'Havran', 'Sekáč', 'Tieň', 'Vlkodav', 'Škorpión', 'Žralok', 'Oceľ', 'Krkavec', 'Mlčanlivý', 'Jazva'];
  P.look = function (seed) { var r = P.rng(P.hash(seed, 41)), q = { seed: seed, nm: r.pick(FN) + ' ' + r.pick(NN), hat: r.int(0, 2), hc: r.int(0, 6), coat: r.int(0, 6), beard: r() < .5 ? 1 : 0, glas: r() < .3 ? 1 : 0, boot: r.int(0, 4), pack: r() < .4 ? 1 : 0, skin: r.pick([0xe0b08c, 0xd4a07c, 0xb88458, 0x8a5a3c]), hair: r.pick([0x1c1410, 0x3a2818, 0x6a4828, 0x6a6a68, 0x7a3c20]), pant: r.pick([0x4a4c52, 0x564c3c, 0x40505e, 0x5e5444]), camo: r() < .45 ? 1 : 0, wide: r.range(.94, 1.2), old: r() < .4 ? 1 : 0, hood: r() < .25 ? 1 : 0 }; while (q.coat === q.hc) q.coat = (q.coat + 1) % 7; return q; };
  P.boss = function (seed) { var q = P.look(seed), r = P.rng(P.hash(seed, 99)); q.nm = r.pick(FN) + ' „' + r.pick(BN) + '“ ' + r.pick(NN); q.boss = 1; q.wide = 1.22; q.beard = 1; q.coat = 3; q.hat = r() < .5 ? 2 : 0; q.hc = 3; q.camo = 0; return q; };
  P.lookKey = function (l) { return [l.hat, l.hat ? l.hc : 0, l.coat, l.beard, l.glas, l.boot].join(); };
  P.pyt = function (l, x) { var q = { a: P.COL[l.coat][1], b: l.pant, skin: l.skin, hair: l.hair, hat: l.hat === 2 ? P.COL[l.hc][1] : 0, beanie: l.hat === 1 ? P.COL[l.hc][1] : 0, beard: l.beard, stub: l.beard ? 0 : 1, glas: l.glas, pack: l.pack ? 0x3c3a2c : 0, camo: l.camo, wide: +(l.wide || 1).toFixed(2), puff: .012, old: l.old, bald: !l.hat && l.old && l.seed % 3 === 0 ? 1 : 0, boots: 0x30281e }; for (var k in x || {}) q[k] = x[k]; var m = new P.Man(q); m.l = l; return m; };
})();
