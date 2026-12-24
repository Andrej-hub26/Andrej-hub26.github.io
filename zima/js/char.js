'use strict';
/* ===== Biely štít – postavy: jazdec s kĺbmi, výzory, sane, lyže, zvieratá ===== */
(function () {
  var T = THREE, G = Z.G, C = Z.C = {};
  var PAL = [[0xd12f2a, 0x1d2430, 0xf4f4f2], [0xf2b21d, 0x23457c, 0xffffff], [0x1f63c4, 0xf08a1c, 0xf4f4f2], [0x1f9a5c, 0x10261d, 0xf3e06a], [0x7a35b8, 0x23c1c9, 0xffffff], [0xf06a1a, 0x1c2230, 0xf8d25a], [0x14a3b8, 0xd6246e, 0xffffff], [0x22262e, 0xe03a2e, 0xc9d2dc], [0xe84a8a, 0x3a2a6e, 0xffe27a], [0x6fae1f, 0x24324a, 0xf2f2ee], [0x0f4c5c, 0xe36414, 0xf6e7cb], [0xbfc7d1, 0x1756b8, 0xe33434]];
  /* výzor zo semienka: nekonečne veľa kombinácií */
  C.design = function (seed) {
    if (seed < PAL.length) { var p = PAL[seed]; return { a: p[0], b: p[1], c: p[2], pat: seed % 4, st: seed % 3 }; }
    var r = Z.rng(seed * 7919), h = r(), c = new T.Color(), d = {};
    d.a = c.setHSL(h, .6 + r() * .35, .32 + r() * .22).getHex(); d.b = c.setHSL((h + r.pick([.08, .33, .5, .58, .92])) % 1, .5 + r() * .4, r() < .4 ? .16 : .45).getHex(); d.c = c.setHSL(r(), r() * .8, .78 + r() * .15).getHex(); d.pat = r.int(0, 3); d.st = r.int(0, 2); return d;
  };
  function mesh(b, parent, x, y, z) { var m = new T.Mesh(b.build(), Z.mat.prop); m.castShadow = true; if (parent) parent.add(m); m.position.set(x || 0, y || 0, z || 0); return m; }
  function joint(p, x, y, z) { var g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; }
  function lathe(pts) { return new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), 14); }

  var TH = .4, SH = .4; // stehno, predkolenie
  C.make = function (o) {
    o = o || {}; var d = C.design(o.seed || 0), root = new T.Group(), j = { root: root }, B, k, i, skin = o.skin || 0xf0bd98, dark = 0x1b1f27;
    var hip = j.hip = joint(root, 0, .9, 0), tor = j.tor = joint(hip, 0, .06, 0), head = j.head = joint(tor, 0, .56, 0);
    // boky
    B = new Z.Builder(); B.add(G.sph, d.b, 0, 0, 0, 0, 0, 0, .185, .15, .15); mesh(B, hip);
    // bunda: prešívané pásy, golier, kapucňa
    B = new Z.Builder(); var prof = [[0, -.1], [.19, -.09], [.215, -.04]], n = 5; for (i = 0; i <= n; i++) { var y = i / n * .46, r = .205 + .03 * Math.sin(i / n * 2.6); prof.push([r + .016, y + .025], [r - .008, y + .078]); } prof.push([.17, .54], [.1, .59], [0, .6]);
    B.add(lathe(prof), d.a, 0, 0, 0, 0, 0, 0, 1, 1, .76);
    if (d.pat === 1) B.add(lathe([[.236, .2], [.256, .24], [.256, .32], [.236, .36]]), d.c, 0, 0, 0, 0, 0, 0, 1, 1, .77);
    if (d.pat === 2) B.add(G.box, d.c, 0, .27, -.183, 0, 0, .6, .09, .42, .02).add(G.box, d.c, 0, .27, .186, 0, 0, .6, .09, .42, .02);
    if (d.pat === 3) for (k = -1; k <= 1; k += 2) B.add(G.sph, d.c, k * .13, .46, 0, 0, 0, 0, .125, .09, .15);
    B.add(G.box, dark, 0, .24, -.188, 0, 0, 0, .014, .5, .012).add(G.tor, d.b, 0, .57, .01, Math.PI / 2, 0, 0, .115, .115, .3).add(G.sph, d.b, 0, .5, .15, .3, 0, 0, .14, .1, .075);
    if (o.pack !== false) B.add(G.box, d.b, 0, .3, .2, 0, 0, 0, .25, .34, .12).add(G.sph, d.b, 0, .46, .2, 0, 0, 0, .125, .07, .062).add(G.box, d.c, 0, .25, .265, 0, 0, 0, .17, .15, .02).add(G.box, dark, .11, .32, -.165, 0, 0, 0, .035, .36, .03).add(G.box, dark, -.11, .32, -.165, 0, 0, 0, .035, .36, .03);
    mesh(B, tor);
    // hlava: tvár, prilba, okuliare
    B = new Z.Builder(); B.add(G.sph, skin, 0, .15, 0, 0, 0, 0, .125, .15, .135).add(G.sphL, skin, 0, .125, -.135, 0, 0, 0, .02, .02, .022).add(G.box, 0xa8483e, 0, .068, -.122, .15, 0, 0, .05, .011, .012).add(G.cyl6, skin, 0, .02, 0, 0, 0, 0, .065, .1, .065).add(G.sph, 0xe89a80, .07, .1, -.098, 0, 0, 0, .025).add(G.sph, 0xe89a80, -.07, .1, -.098, 0, 0, 0, .025);
    if (o.beanie) { B.add(new T.SphereGeometry(1, 14, 8, 0, 6.3, 0, 1.6), d.b, 0, .19, .005, .1, 0, 0, .15, .16, .155).add(G.tor, d.c, 0, .2, .005, Math.PI / 2 + .1, 0, 0, .138, .142, .2).add(G.sph, d.c, 0, .37, .02, 0, 0, 0, .05); for (k = -1; k <= 1; k += 2) B.add(G.sphL, 0xffffff, k * .048, .155, -.118, 0, 0, 0, .024, .026, .014).add(G.sphL, 0x2a2018, k * .048, .155, -.13, 0, 0, 0, .012, .015, .008); }
    else {
      B.add(new T.SphereGeometry(1, 18, 11, 0, 6.3, 0, 1.75), d.pat % 2 ? d.b : d.a, 0, .175, .012, .12, 0, 0, .168, .178, .182).add(G.sph, dark, .155, .12, .01, 0, 0, 0, .026, .06, .05).add(G.sph, dark, -.155, .12, .01, 0, 0, 0, .026, .06, .05).add(G.box, d.c, 0, .29, .02, .12, 0, 0, .05, .12, .3)
        .add(new T.CylinderGeometry(1, 1, 1, 18, 1, true), dark, 0, .165, .008, 0, 0, 0, .172, .03, .178);
      var lens = new T.SphereGeometry(1, 14, 7, 3.5 - .02, 2.45, 1.15, .85); B.add(lens, dark, 0, .165, -.012, 0, 0, 0, .163, .105, .172).add(lens, [0xff8a2a, 0x2ad0ff, 0xffd23a][d.st], 0, .167, -.018, 0, 0, 0, .162, .084, .172);
    }
    if (o.crown) for (k = 0; k < 7; k++) B.add(G.cone, 0xf6c628, Math.sin(k / 7 * 6.28) * .13, .4, Math.cos(k / 7 * 6.28) * .13, 0, 0, 0, .04, .13, .04);
    mesh(B, head);
    // ruky a nohy
    [['L', -1], ['R', 1]].forEach(function (q) {
      var s = q[1], a = j['arm' + q[0]] = joint(tor, s * .225, .48, 0), f = j['fore' + q[0]] = joint(a, 0, -.27, 0), h = j['hand' + q[0]] = joint(f, 0, -.27, 0), t = j['th' + q[0]] = joint(hip, s * .1, -.03, 0), c = j['sh' + q[0]] = joint(t, 0, -TH, 0), ft = j['ft' + q[0]] = joint(c, 0, -SH, 0), b;
      b = new Z.Builder(); b.add(Z.capsule(.074, .17), d.pat === 3 ? d.c : d.a, 0, -.12, 0).add(G.sph, d.a, 0, -.01, 0, 0, 0, 0, .088); mesh(b, a);
      b = new Z.Builder(); b.add(Z.capsule(.064, .16), d.a, 0, -.12, 0).add(G.cyl, d.c, 0, -.2, 0, 0, 0, 0, .07, .03, .07).add(G.sph, dark, 0, -.29, 0, 0, 0, 0, .058, .075, .062).add(G.sphL, dark, -s * .05, -.27, -.02, 0, 0, 0, .026, .04, .026); mesh(b, f);
      b = new Z.Builder(); b.add(Z.capsule(.098, .25), d.b, 0, -.18, 0); mesh(b, t);
      b = new Z.Builder(); b.add(Z.capsule(.08, .2), d.b, 0, -.14, 0).add(G.cyl, d.b, 0, -.26, 0, 0, 0, 0, .1, .13, .105).add(G.box, d.c, s * .083, -.12, 0, 0, 0, 0, .012, .24, .04); mesh(b, c);
      b = new Z.Builder(); b.add(G.cyl, dark, 0, .02, .01, 0, 0, 0, .078, .15, .085).add(G.sph, dark, 0, -.035, -.055, 0, 0, 0, .075, .055, .13).add(G.box, 0x3a404c, 0, -.082, -.03, 0, 0, 0, .13, .025, .27).add(G.box, d.c, 0, .0, -.075, .5, 0, 0, .1, .02, .05); mesh(b, ft);
    });
    var rig = { root: root, j: j, d: d, p: {}, q: {}, hipOff: 0 };
    rig.pose = function (P, dt, k) { apply(rig, P, dt === undefined ? 1 : 1 - Math.exp(-(k || 10) * dt)); };
    rig.pose(POSE.stand); return rig;
  };
  /* držania tela (uhly v radiánoch, + = dopredu pri končatinách, dozadu pri trupe) */
  var POSE = C.POSE = {
    stand: { tor: [-.03, 0, 0], head: [0, 0, 0], armL: [.1, 0, -.16], armR: [.1, 0, .16], foreL: [.25, 0, 0], foreR: [.25, 0, 0], thL: .06, shL: -.1, thR: .06, shR: -.1, spread: .04 },
    ski: { tor: [-.55, 0, 0], head: [.42, 0, 0], armL: [.75, 0, -.42], armR: [.75, 0, .42], foreL: [.75, 0, 0], foreR: [.75, 0, 0], thL: .8, shL: -1.2, thR: .8, shR: -1.2, spread: .09 },
    tuck: { tor: [-1.05, 0, 0], head: [.85, 0, 0], armL: [1.35, .1, -.12], armR: [1.35, -.1, .12], foreL: [1.35, 0, 0], foreR: [1.35, 0, 0], thL: 1.25, shL: -1.85, thR: 1.25, shR: -1.85, spread: .08 },
    air: { tor: [-.35, 0, 0], head: [.25, 0, 0], armL: [.3, 0, -1.25], armR: [.3, 0, 1.25], foreL: [.4, 0, 0], foreR: [.4, 0, 0], thL: .9, shL: -1.1, thR: .9, shR: -1.1, spread: .1 },
    grab: { tor: [-.75, .35, 0], head: [.4, -.3, 0], armL: [.4, 0, -1.7], armR: [1.05, 0, .1], foreL: [.3, 0, 0], foreR: [.25, 0, 0], thL: 1.6, shL: -2.1, thR: 1.6, shR: -2.1, spread: .12 },
    sled: { tor: [.18, 0, 0], head: [-.12, 0, 0], armL: [.85, .12, -.12], armR: [.85, -.12, .12], foreL: [.45, 0, 0], foreR: [.45, 0, 0], thL: 1.42, shL: -.55, thR: 1.42, shR: -.55, spread: .17, sit: .5 },
    sledTuck: { tor: [.75, 0, 0], head: [-.6, 0, 0], armL: [.75, .12, -.12], armR: [.75, -.12, .12], foreL: [.2, 0, 0], foreR: [.2, 0, 0], thL: 1.5, shL: -.2, thR: 1.5, shR: -.2, spread: .15, sit: .5 },
    sledUp: { tor: [.1, 0, 0], head: [-.1, 0, 0], armL: [2.7, 0, -.5], armR: [2.7, 0, .5], foreL: [.3, 0, 0], foreR: [.3, 0, 0], thL: 1.6, shL: -.8, thR: 1.6, shR: -.8, spread: .25, sit: .5 },
    fall: { tor: [-.4, .3, .2], head: [.2, .3, 0], armL: [2, 0, -1], armR: [.6, 0, 1.4], foreL: [.6, 0, 0], foreR: [1.1, 0, 0], thL: 1.3, shL: -.7, thR: .3, shR: -1.4, spread: .25 },
    cheer: { tor: [.08, 0, 0], head: [.15, 0, 0], armL: [2.75, 0, -.4], armR: [2.75, 0, .4], foreL: [.2, 0, 0], foreR: [.2, 0, 0], thL: .1, shL: -.15, thR: .1, shR: -.15, spread: .1 },
    sad: { tor: [-.35, 0, 0], head: [-.4, 0, 0], armL: [.2, 0, -.05], armR: [.2, 0, .05], foreL: [.2, 0, 0], foreR: [.2, 0, 0], thL: .15, shL: -.25, thR: .15, shR: -.25, spread: .03 },
    duck: { tor: [-.75, 0, 0], head: [.55, 0, 0], armL: [1.0, 0, -.1], armR: [1.0, 0, .1], foreL: [1.1, 0, 0], foreR: [1.1, 0, 0], thL: 1.75, shL: -2.3, thR: 1.35, shR: -2.35, spread: .12 },
    aim: { tor: [.12, -.55, 0], head: [-.05, .5, 0], armL: [1.35, 0, -.35], armR: [2.3, 0, 1.0], foreL: [.2, 0, 0], foreR: [1.35, 0, 0], thL: .45, shL: -.35, thR: -.25, shR: -.3, spread: .1 },
    thrown: { tor: [-.45, .5, 0], head: [.25, -.4, 0], armL: [-.3, 0, -.5], armR: [1.35, 0, -.25], foreL: [.6, 0, 0], foreR: [.1, 0, 0], thL: .6, shL: -.6, thR: -.35, shR: -.35, spread: .1 },
    shield: { tor: [-.15, 0, 0], head: [.05, 0, 0], armL: [1.3, 0, .1], armR: [1.3, 0, -.1], foreL: [.5, 0, 0], foreR: [.5, 0, 0], thL: .4, shL: -.6, thR: .2, shR: -.6, spread: .1 }
  };
  C.run = function (ph, lean) { var a = Math.sin(ph), b = Math.cos(ph); return { tor: [-.25 - lean * .1, a * .12, 0], head: [.15, 0, 0], armL: [-a * .9, 0, -.2], armR: [a * .9, 0, .2], foreL: [1.2, 0, 0], foreR: [1.2, 0, 0], thL: a * .85 + .2, shL: -.5 - Math.max(0, -b) * 1.1, thR: -a * .85 + .2, shR: -.5 - Math.max(0, b) * 1.1, spread: .03 }; };
  function apply(r, P, k) {
    var j = r.j, c = r.q, key, n; function L(n, v) { var o = c[n]; return (c[n] = o === undefined ? v : o + (v - o) * k); }
    for (key in P) if (P[key].length) for (n = 0; n < 3; n++) j[key].rotation[n === 0 ? 'x' : n === 1 ? 'y' : 'z'] = L(key + n, P[key][n]);
    var sp = L('spread', P.spread || 0), tl = L('thL', P.thL), sl = L('shL', P.shL), tr = L('thR', P.thR), sr = L('shR', P.shR), sit = L('sit', P.sit || 0);
    j.thL.rotation.set(tl, 0, -sp); j.thR.rotation.set(tr, 0, sp); j.shL.rotation.x = sl; j.shR.rotation.x = sr;
    var fl = sit > .25 ? .3 : -(tl + sl), fr = sit > .25 ? .3 : -(tr + sr); j.ftL.rotation.x = fl; j.ftR.rotation.x = fr;
    var hl = TH * Math.cos(tl) + SH * Math.cos(tl + sl), hr = TH * Math.cos(tr) + SH * Math.cos(tr + sr), h = Math.max(hl, hr) + .125;
    j.hip.position.y = Z.lerp(h, .5, Math.min(1, sit * 2)); j.hip.position.z = sit > .25 ? .32 : (TH * Math.sin(tl) + SH * Math.sin(tl + sl) + TH * Math.sin(tr) + SH * Math.sin(tr + sr)) * .5;
  }

  /* lyže a palice */
  C.addSkis = function (rig, seed) {
    var d = C.design(seed), s = new T.Shape(), geo, B; rig.gear = [];
    ['L', 'R'].forEach(function (q) {
      B = new Z.Builder(); var n = 14, p = [], ix = [], i; for (i = 0; i <= n; i++) { var t = i / n, z = .72 - t * 1.62, up = t > .82 ? Math.pow((t - .82) / .18, 2) * .16 : t < .06 ? (.06 - t) * .4 : 0, w = (.052 + .014 * Math.cos(t * 6.28)) * (t > .9 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - .9) / .1, 2))) * .95 + .05 : 1); p.push(-w, up + .012, z, w, up + .012, z, -w, up - .012, z, w, up - .012, z); if (i < n) { var v = i * 4; ix.push(v, v + 1, v + 4, v + 1, v + 5, v + 4, v + 2, v, v + 6, v, v + 4, v + 6, v + 1, v + 3, v + 5, v + 3, v + 7, v + 5, v + 3, v + 2, v + 6, v + 3, v + 6, v + 7); } }
      geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setIndex(ix); geo = geo.toNonIndexed(); geo.computeVertexNormals();
      B.add(geo, d.a, 0, 0, 0).add(G.box, d.c, 0, .014, -.42, 0, 0, 0, .06, .004, .3).add(G.box, d.b, 0, .014, .42, 0, 0, 0, .06, .004, .34).add(G.box, 0x1b1f27, 0, .03, -.13, 0, 0, 0, .08, .045, .08).add(G.box, 0x1b1f27, 0, .035, .14, 0, 0, 0, .08, .055, .1);
      var m = mesh(B, rig.j['ft' + q], 0, -.115, 0); rig.gear.push(m);
      B = new Z.Builder(); B.add(G.cyl6, 0xc9d2dc, 0, -.5, 0, 0, 0, 0, .011, 1.05, .011).add(G.cyl6, d.a, 0, .03, 0, 0, 0, 0, .02, .12, .02).add(G.cyl6, d.a, 0, -.93, 0, 0, 0, 0, .05, .012, .05); m = mesh(B, rig.j['hand' + q], 0, -.03, 0); m.rotation.set(-1.75, 0, 0); rig.gear.push(m);
    });
  };
  /* sane: drevené, bobové, pretekárske */
  C.sled = function (seed) {
    var d = C.design(seed), B = new Z.Builder(), k, i, wood = 0xb98046, dw = 0x8a5a2e, st = d.st;
    if (st === 0) {
      for (k = -1; k <= 1; k += 2) { B.add(G.box, dw, k * .24, .1, .06, 0, 0, 0, .045, .07, 1.15); for (i = 0; i < 6; i++) { var a = i / 5 * 1.7; B.add(G.box, dw, k * .24, .1 + .2 * (1 - Math.cos(a)), -.52 - .2 * Math.sin(a), -a + .0, 0, 0, .045, .06, .085); } B.add(G.box, 0xc9d2dc, k * .24, .06, .06, 0, 0, 0, .03, .015, 1.15); for (i = -1; i <= 1; i += 2) B.add(G.box, dw, k * .22, .22, .06 + i * .36, 0, 0, k * .12, .045, .24, .06); }
      for (i = -2; i <= 2; i++) B.add(G.box, i % 2 ? wood : 0xc88f52, i * .098, .35, .05, 0, 0, 0, .085, .025, 1.12); for (i = -1; i <= 1; i += 2) B.add(G.box, dw, 0, .325, .06 + i * .36, 0, 0, 0, .52, .035, .06); B.add(G.box, d.a, 0, .375, .1, 0, 0, 0, .4, .03, .8).add(G.cyl6, d.b, 0, .5, -.7, 0, 0, Math.PI / 2, .025, .5, .025);
    } else {
      var hull = new T.SphereGeometry(1, 18, 8, 0, 6.3, Math.PI * .5, Math.PI * .5); B.add(hull, d.a, 0, .4, 0, 0, 0, 0, .36, .3, .86).add(hull, d.b, 0, .4, 0, 0, 0, 0, -.35, .28, .85).add(new T.TorusGeometry(1, .06, 6, 26), d.b, 0, .4, 0, Math.PI / 2, 0, 0, .36, .86, .7).add(G.sph, 0x1b1f27, 0, .32, .1, 0, 0, 0, .3, .06, .65);
      if (st === 2) B.add(new T.SphereGeometry(1, 16, 8, 0, 6.3, 0, Math.PI * .5), d.a, 0, .39, -.42, -.12, 0, 0, .34, .24, .56).add(G.box, d.c, 0, .52, -.62, .35, 0, 0, .12, .02, .5).add(G.box, d.b, 0, .72, .78, .2, 0, 0, .66, .03, .18).add(G.box, 0x1b1f27, .2, .58, .76, 0, 0, 0, .03, .28, .06).add(G.box, 0x1b1f27, -.2, .58, .76, 0, 0, 0, .03, .28, .06);
      for (k = -1; k <= 1; k += 2) B.add(G.box, 0xc9d2dc, k * .2, .055, .05, 0, 0, 0, .03, .1, 1.2).add(G.box, 0xc9d2dc, k * .2, .1, -.62, -.6, 0, 0, .03, .04, .2).add(G.cyl6, 0x1b1f27, k * .37, .5, .1, 0, 0, 0, .02, .28, .02);
    }
    var m = mesh(B); return m;
  };
  /* spojí celú skupinu do jednej siete (súperi, diváci) */
  C.bake = function (grp) {
    grp.updateMatrixWorld(true); var inv = new T.Matrix4().copy(grp.matrixWorld).invert(), p = [], n = [], c = [], ix = [], v0 = 0, v = new T.Vector3(), m = new T.Matrix4(), nm = new T.Matrix3(), i;
    grp.traverse(function (o) { if (!o.isMesh) return; m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m); var g = o.geometry, P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color; for (i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(K.getX(i), K.getY(i), K.getZ(i)); } for (i = 0; i < g.index.count; i++) ix.push(g.index.getX(i) + v0); v0 += P.count; });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
  };
  C.dispose = function (o) { o.traverse(function (q) { if (q.isMesh && !q.userData.shared) q.geometry.dispose(); }); if (o.parent) o.parent.remove(o); };
  C.rider = function (seed, sledSeed, opt) { opt = opt || {}; opt.seed = seed; var g = new T.Group(), r = C.make(opt); if (sledSeed === undefined) { C.addSkis(r, seed); r.pose(POSE.ski); } else { r.pose(POSE.sled); g.add(C.sled(sledSeed)); } g.add(r.root); var m = new T.Mesh(C.bake(g), Z.mat.prop); m.castShadow = true; C.dispose(g); return m; };

  /* zvieratá na záchranu: pes, líška, srnček, zajac */
  C.animal = function (kind) {
    var B = new Z.Builder(), k, i, c = [[0x9a5f34, 0xf4efe6, 0x2a1d16], [0xd06a22, 0xf6f0e6, 0x2b1a12], [0xa8713e, 0xf0dcc0, 0x3a2516], [0xb9b2a8, 0xf4f2ee, 0x4a423c]][kind], hop = kind === 3, S = hop ? .55 : 1, leg = kind === 2 ? .46 : hop ? .16 : .3;
    B.add(G.sph, c[0], 0, leg + .2, 0, 0, 0, 0, .17, .19, .36).add(G.sph, c[1], 0, leg + .16, -.18, 0, 0, 0, .14, .17, .18).add(G.sph, c[0], 0, leg + .42, -.32, -.6, 0, 0, .09, .22, .1).add(G.sph, c[0], 0, leg + .58, -.42, 0, 0, 0, .125, .12, .14).add(G.sph, kind === 1 || kind === 0 ? c[1] : c[0], 0, leg + .54, -.55, 0, 0, 0, .06, .055, .11).add(G.sphL, 0x15110f, 0, leg + .56, -.655, 0, 0, 0, .024);
    for (k = -1; k <= 1; k += 2) { B.add(G.sphL, 0x15110f, k * .06, leg + .62, -.525, 0, 0, 0, .021); if (hop) B.add(G.sph, c[0], k * .05, leg + .82, -.38, .25, 0, -k * .12, .035, .19, .025); else if (kind === 0) B.add(G.sph, c[2], k * .125, leg + .56, -.4, 0, 0, k * .2, .03, .1, .06); else B.add(G.cone, c[0], k * .075, leg + .73, -.4, 0, 0, -k * .25, .05, .16, .03); for (i = -1; i <= 1; i += 2) B.add(G.cyl6, i < 0 ? c[1] : c[2], k * .1, leg / 2 + .05, i * .22, 0, 0, 0, .042, leg + .12, .042); }
    if (kind === 1) B.add(G.sph, c[0], 0, leg + .26, .5, .5, 0, 0, .09, .09, .26).add(G.sph, c[1], 0, leg + .36, .7, 0, 0, 0, .06, .06, .08); else if (kind === 0) B.add(G.sph, c[0], 0, leg + .38, .4, .9, 0, 0, .045, .2, .045).add(G.tor, 0xc22a2a, 0, leg + .4, -.31, 1.1, 0, 0, .1, .1, .2); else B.add(G.sph, c[1], 0, leg + .28, .36, 0, 0, 0, .06);
    var m = mesh(B); m.scale.setScalar(S * 1.25); return m;
  };

  /* šál vejúci za jazdcom */
  C.Scarf = function (color) {
    var N = 7, g = new T.BufferGeometry(), a = new T.BufferAttribute(new Float32Array(N * 2 * 3), 3), i, ix = [], c = [], q = Z.col(color), w = Z.col(0xffffff); g.setAttribute('position', a); for (i = 0; i < N; i++) { var k = i % 2 ? w : q; c.push(k.r, k.g, k.b, k.r, k.g, k.b); if (i < N - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    var m = this.m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: 0xcfcfcf })); m.frustumCulled = false; this.p = []; for (i = 0; i < N; i++) this.p.push(new T.Vector3());
    this.reset = true;
    this.update = function (at, right, back, t) { var p = this.p, L = .13; if (this.reset || p[0].distanceTo(at) > 6) { for (i = 0; i < N; i++) p[i].copy(at).addScaledVector(back, i * L); this.reset = false; } p[0].copy(at); for (i = 1; i < N; i++) { p[i].addScaledVector(back, .05); p[i].y += Math.sin(t * 17 - i * 1.1) * .012 - .008; var d = p[i].clone().sub(p[i - 1]), l = d.length() || 1; p[i].copy(p[i - 1]).addScaledVector(d, L / l); } for (i = 0; i < N; i++) { var s = .055 + i * .003; a.setXYZ(i * 2, p[i].x - right.x * s, p[i].y - right.y * s, p[i].z - right.z * s); a.setXYZ(i * 2 + 1, p[i].x + right.x * s, p[i].y + right.y * s, p[i].z + right.z * s); } a.needsUpdate = true; };
  };
})();
