'use strict';
/* ===== Biely štít – nekonečná hora: tvar svahu, úseky, prekážky, stromy, počasie =====
   Súradnice: s = prejdená vzdialenosť po svahu (z = -s), u = odchýlka od stredu trate, x = cx(s)+u */
(function () {
  var T = THREE, W = Z.W = { SEG: 70, ROWS: 36 };
  var SEG = W.SEG, ROWS = W.ROWS;
  var US = [-92, -74, -60, -48, -38, -30, -24, -19.5, -16.5, -14.5, -13, -11, -9, -7, -5, -3, -1, 1, 3, 5, 7, 9, 11, 13, 14.5, 16.5, 19.5, 24, 30, 38, 48, 60, 74, 92], NC = US.length;

  /* denná doba: farby oblohy a svetla */
  var TOD = W.TOD = {
    rano: { top: 0x3f74b8, mid: 0x9dbfe0, hor: 0xf6d9c4, sun: 0xffc38e, si: 1.55, dir: [-.75, .34, -.6], sky: 0xa9c4ea, gnd: 0xcfd6ea, hi: .62, glow: 0xffb37a, exp: .85 },
    den: { top: 0x1f5fb4, mid: 0x6aa6dd, hor: 0xd3e6f5, sun: 0xfff1da, si: 1.75, dir: [-.62, .5, -.6], sky: 0x86b4ee, gnd: 0xc4d4ea, hi: .5, glow: 0xfff0d0, exp: .72 },
    zlate: { top: 0x3b62a3, mid: 0xc9a68f, hor: 0xffcf8f, sun: 0xffa552, si: 1.75, dir: [.72, .26, -.68], sky: 0xa6b4dd, gnd: 0xe6cdbd, hi: .58, glow: 0xff9a3d, exp: .85 },
    sumrak: { top: 0x1c2a5c, mid: 0x5c5a93, hor: 0xe09a94, sun: 0xff9f9a, si: .85, dir: [.6, .2, -.8], sky: 0x7d8bd0, gnd: 0x9c8fb4, hi: .75, glow: 0xff7f73, exp: 1.05, night: .5 },
    noc: { top: 0x050b20, mid: 0x0d1c3f, hor: 0x24406b, sun: 0x9dbcff, si: .8, dir: [-.5, .6, -.6], sky: 0x4a6cb8, gnd: 0x4a5f92, hi: .62, glow: 0xbfd2ff, exp: 1.2, night: 1, stars: 1, aur: 1.1 }
  };
  /* prostredia */
  var BIO = W.BIO = {
    les: { trees: 1, rock: .3, amp: 7, side: .34, snowT: .8, w: { volno: 1, skok: 1.5, stromy: 1.6, skaly: .5, boule: .7, klady: 1.2, snehuliaci: .8, gule: .4, uzke: .3 } },
    dedina: { trees: .55, rock: .1, amp: 4, side: .2, snowT: .6, w: { volno: 1, skok: 1.3, stromy: .6, dedina: 2.6, klady: .5, snehuliaci: 1.6, ratrak: .8, boule: .5 } },
    hrebene: { trees: .22, rock: 1, amp: 13, side: .5, snowT: 1, w: { volno: .8, skok: 1.7, skaly: 1.8, priepast: 1, uzke: 1, boule: .8, gule: 1, lad: .5 } },
    ladovec: { trees: .06, rock: .35, amp: 10, side: .4, snowT: 1, ice: 1, w: { volno: .7, skok: 1.3, lad: 1.9, priepast: 1.5, jaskyna: 1.7, skaly: .5, boule: .5, gule: .5 } },
    kanon: { trees: .4, rock: 1.3, amp: 11, side: 1.25, snowT: .7, w: { volno: .6, skok: 1.5, uzke: 2, skaly: 1.2, jaskyna: .8, priepast: 1, klady: .8, gule: 1.2 } }
  };
  W.BIOS = Object.keys(BIO); W.TODS = Object.keys(TOD);

  var N, cfg, segs, seedPh = [], group, chunks = [], pools = {}, tree = null, treeKey = '', sky, peaks, sun, hemi, snowPts, cur = -99, fogC = new T.Color();
  W.tier = 1;

  W.init = function (scene, renderer) {
    W.scene = scene; W.renderer = renderer; group = W.group = new T.Group(); scene.add(group);
    sky = Z.makeSky(); scene.add(sky);
    hemi = new T.HemisphereLight(0xffffff, 0xffffff, .6); scene.add(hemi);
    sun = W.sun = new T.DirectionalLight(0xffffff, 1.5); scene.add(sun); scene.add(sun.target);
    sun.shadow.bias = -.0012; sun.shadow.normalBias = .06;
    scene.fog = new T.Fog(0xffffff, 60, 400);
    props(); snowfall();
  };
  W.quality = function (tier) {
    W.tier = tier; W.AHEAD = tier === 0 ? 4 : 5; W.NEARSEG = tier;
    W.renderer.shadowMap.enabled = tier > 0; sun.castShadow = tier > 0;
    var sz = tier === 2 ? 2048 : 1024, c = sun.shadow.camera, r = tier === 2 ? 52 : 40;
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    sun.shadow.mapSize.set(sz, sz); c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 190; c.updateProjectionMatrix();
    W.scene.traverse(function (o) { if (o.material && o.material.isMaterial) o.material.needsUpdate = true; });
    cur = -99;
  };

  /* svetlo, obloha a počasie; spoločné pre jazdu aj guľovačku */
  W.mood = function (todK, weather, seed, bio) {
    var t = TOD[todK], u = sky.userData.u, w = weather, gray = w === 'fujavica' ? .75 : w === 'sneh' ? .35 : w === 'hmla' ? .5 : 0;
    var g = new T.Color(t.night ? (t.night > .8 ? 0x2a3a5c : 0x8f8aa8) : 0xc9d6e4);
    function mix(h, k) { return new T.Color(h).lerp(g, gray * (k || 1)); }
    u.top.value.copy(mix(t.top, .9)); u.mid.value.copy(mix(t.mid)); u.hor.value.copy(mix(t.hor, .8)); u.sunC.value.copy(new T.Color(t.glow)); u.sunS.value = 1 - gray;
    if (t.night > .8) u.sunC.value.multiplyScalar(.55);
    u.cloud.value = w === 'jasno' ? .3 : w === 'fujavica' ? 1 : .75; u.stars.value = (t.stars || (t.night ? .35 : 0)) * (1 - gray); u.aur.value = (t.aur || 0) * (1 - gray);
    u.aurC.value.setHSL((seed % 7) / 7 * .35 + .3, .9, .55);
    fogC.copy(u.hor.value); Z.U.fogC.value.copy(fogC); W.scene.fog.color.copy(fogC);
    Z.U.sunDir.value.set(t.dir[0], t.dir[1], t.dir[2]).normalize();
    var sc = Z.col(t.sun); Z.U.sunCol.value.copy(sc).multiplyScalar(1 - gray * .8); sun.color.copy(sc); sun.intensity = t.si * (1 - gray * .55);
    hemi.color.copy(Z.col(t.sky)); hemi.groundColor.copy(Z.col(t.gnd)); hemi.intensity = t.hi * (1 + gray * .45); Z.U.sky.value.copy(Z.col(t.sky)); Z.U.rim.value = t.night ? .3 : .22;
    W.renderer.toneMappingExposure = t.exp; W.night = t.night || 0; W.weather = w;
    var far = W.AHEAD * SEG - 25; W.scene.fog.far = w === 'fujavica' ? 135 : w === 'hmla' ? 175 : far; W.scene.fog.near = w === 'fujavica' ? 10 : w === 'hmla' ? 14 : far * .3;
    W.snowRate = w === 'fujavica' ? 1 : w === 'sneh' ? .6 : .0; snowPts.visible = W.snowRate > 0; snowPts.geometry.setDrawRange(0, Math.floor((W.tier ? 1400 : 600) * W.snowRate)); W.wind = w === 'fujavica' ? 9 : w === 'sneh' ? 2 : .5;
    if (peaks) { W.scene.remove(peaks); peaks.geometry.dispose(); peaks.material.dispose(); }
    peaks = Z.makePeaks(seed, bio === 'hrebene' || bio === 'kanon' ? 1 : 0); W.scene.add(peaks);
  };
  W.ensureTree = function (snow) {
    var k = 't' + snow; if (treeKey === k) return; treeKey = k;
    if (tree) { ['near', 'far'].forEach(function (q) { W.scene.remove(pools[q].m); pools[q].m.dispose(); }); tree.dispose(); }
    tree = Z.makeTree(W.renderer, 11 + Math.round(snow * 10), snow);
    pools.near = new Z.Pool(W.scene, tree.near, tree.nearM, 260, { cast: true, recv: false, color: true });
    pools.far = new Z.Pool(W.scene, tree.far, tree.farM, 700, { color: true });
  };

  /* ---------- tvar svahu ---------- */
  function cx(s) { return cfg.bend * (26 * Math.sin(s / 142 + seedPh[0]) + 13 * Math.sin(s / 61 + seedPh[1]) - 26 * Math.sin(seedPh[0]) - 13 * Math.sin(seedPh[1])); }
  W.cx = cx;
  W.dir = function (s) { return Math.atan((cx(s + 3) - cx(s - 3)) / 6); };
  function base(s) {
    var y = -cfg.slope * s + 5 * Math.sin(s / 78 + seedPh[2]) + cfg.wave * Math.sin(s / 23 + seedPh[3]);
    if (cfg.L && s > cfg.L + 25) y += cfg.slope * .92 * (s - cfg.L - 25); // dojazd
    return y;
  }
  W.base = base;
  W.hw = function (s) { var g = W.seg(Math.floor(s / SEG)), m = 1; if (g.narrow) { var t = (s - g.i * SEG) / SEG; m = 1 - .42 * Z.smooth(.05, .25, t) * (1 - Z.smooth(.75, .95, t)); } return (13 + 2 * Math.sin(s / 90 + seedPh[4])) * m; };
  /* výška snehu bez skokanských mostíkov */
  W.ground = function (u, s) {
    var hw = W.hw(s), au = Math.abs(u), d = au - hw, y = base(s), g = W.seg(Math.floor(s / SEG)), b = BIO[cfg.bio];
    var x = cx(s) + u;
    y += .012 * Math.min(au, hw) * Math.min(au, hw) * .6 + N(x * .11, s * .11) * .16;
    if (g.moguls) { var t = (s - g.i * SEG) / SEG, e = Z.smooth(.1, .2, t) * (1 - Z.smooth(.8, .9, t)); if (d < 2) y += e * .34 * Math.sin(u * .8) * Math.sin(s * .62); }
    if (d > 0) {
      var sd = u > 0 ? 1 : -1, side = b.side * (.55 + .75 * N(s * .006 + 11 * sd, 4.4)); var tt = (s - g.i * SEG) / SEG, win = Z.smooth(0, .22, tt) * (1 - Z.smooth(.78, 1, tt)); if (g.narrow) y += (13 + 5 * N(s * .05, sd * 9)) * Z.smooth(.5, 11, d) * win;
      if (g.kind === 'dedina') side = Z.lerp(side, side * .35, win);
      y += 1.1 * Z.smooth(0, 3.5, d) + side * Math.max(0, d - 3) * (1 + Math.min(d, 40) * .008);
      y += N.fbm(x * .035, s * .035, 3) * b.amp * Z.smooth(2, 32, d) + N(x * .16, s * .16) * .5 * Z.smooth(1, 6, d);
    }
    if (g.gap) { var q = s - g.gap.s; if (q > -.2 && q < g.gap.w + .2) y -= 16 * Z.smooth(-.2, .5, q) * (1 - Z.smooth(g.gap.w - .5, g.gap.w + .2, q)) * (1 - Z.smooth(20, 34, au)); }
    return y;
  };
  /* výška pre jazdca (vrátane mostíkov) */
  W.height = function (u, s) {
    var y = W.ground(u, s), g = W.seg(Math.floor(s / SEG));
    for (var i = 0; i < g.ramps.length; i++) { var r = g.ramps[i], q = (s - r.s) / r.len; if (q >= 0 && q <= 1 && Math.abs(u - r.u) <= r.w) { var h = W.ground(r.u, s) + r.h * q * q * (1.6 - .6 * q); if (h > y) y = h; } }
    return y;
  };
  W.isIce = function (u, s) { var g = W.seg(Math.floor(s / SEG)); return g.ice && Math.abs(u) < W.hw(s) ? Z.smooth(.35, .55, iceN(cx(s) + u, s, g)) : 0; };
  function iceN(x, s, g) { var t = (s - g.i * SEG) / SEG; return (.55 + .6 * N(x * .07 + 3, s * .045)) * Z.smooth(0, .14, t) * (1 - Z.smooth(.86, 1, t)) * g.ice; }

  /* ---------- úseky ---------- */
  W.gateAt = function (k) { var r = Z.rng(Z.hash(cfg.seed, k + 7777)); return { s: 90 + k * cfg.gateGap, u: (k % 2 ? 1 : -1) * r.range(cfg.gateU * .55, cfg.gateU) }; };
  W.safeU = function (s) {
    if (cfg.type === 'slalom') { var q = (s - 90) / cfg.gateGap; if (q < 0) return Z.lerp(0, W.gateAt(0).u, Z.clamp(q + 1, 0, 1)); var k = Math.floor(q), a = W.gateAt(k), b = W.gateAt(k + 1); return Z.lerp(a.u, b.u, Z.smooth(.08, .92, q - k)); }
    return W.hw(s) * .55 * Math.sin(s / 39 + seedPh[5]) * Z.smooth(0, 90, s);
  };
  W.seg = function (i) { var g = segs[i]; if (!g) g = segs[i] = genSeg(i); return g; };
  function genSeg(i) {
    var g = { i: i, kind: 'volno', items: [], ramps: [], trees: [], dyn: [], ice: 0 }, r = Z.rng(Z.hash(cfg.seed, i)), s0 = i * SEG, b = BIO[cfg.bio]; segs[i] = g;
    var last = cfg.L ? Math.floor((cfg.L - 30) / SEG) : 1e9, hz = cfg.L ? cfg.hz : Math.min(1, cfg.hz + i * .008), j, k;
    if (i > 0 && i < last) {
      var w = {}; for (k in b.w) w[k] = b.w[k];
      if (cfg.type === 'slalom') { w = { volno: 3, boule: .8, lad: b.ice ? 1.2 : 0, snehuliaci: 0 }; }
      else { if (hz < .16) { delete w.priepast; delete w.gule; delete w.ratrak; } if (cfg.type === 'triky') { w.skok = 7; w.priepast = 0; w.uzke = 0; } if (cfg.type === 'darceky') { w = { dedina: 5, skok: 1, volno: 1, snehuliaci: .8 }; } if (cfg.type === 'zachrana') w.jaskyna = 0; if (cfg.type === 'lavina') { w.dedina = 0; w.ratrak = 0; } }
      g.kind = r.weighted(w);
      if (cfg.type === 'triky' && i % 2 === 1) g.kind = 'skok';
      var prev = segs[i - 1]; if (prev && prev.kind === g.kind && g.kind !== 'dedina' && g.kind !== 'skok') g.kind = 'volno';
    }
    var K = g.kind, dens = .35 + hz * .9;
    if (K === 'uzke') g.narrow = true; if (K === 'boule') g.moguls = true; if (K === 'lad') g.ice = 1; if (K === 'jaskyna') { g.ice = b.ice ? .9 : .5; g.narrow = true; }
    if (K === 'priepast') { g.gap = { s: s0 + 40, w: 6 + r() * 3 + hz * 3 }; g.ramps.push({ s: s0 + 26, len: 13.4, u: 0, w: 40, h: 1.5, full: true }); }
    function it(t, s, u, rad, h, o) { var q = { t: t, s: s, u: u, r: rad, h: h, rot: r() * 6.28, sc: 1, hit: false }; if (o) for (var z in o) q[z] = o[z]; g.items.push(q); return q; }
    // prekážka nikdy nestojí na bezpečnej stope
    function block(t, s, rad, h, o) { var hw = W.hw(s), sf = W.safeU(s), u, n = 0; do { u = r.range(-hw + .5, hw - .5); n++; } while (Math.abs(u - sf) < 3.6 + rad && n < 12); if (n < 12) return it(t, s, u, rad, h, o); }
    if (K === 'stromy') for (j = 0; j < 5 + 9 * dens; j++) { var sc = r.range(.45, .85); block('tree', s0 + r.range(8, 64), .5, 6, { sc: sc }); }
    if (K === 'skaly') for (j = 0; j < 4 + 7 * dens; j++) { var rs = r.range(.7, 1.7); block('rock', s0 + r.range(8, 64), rs * .9, rs * .9, { sc: rs }); }
    if (K === 'klady') for (j = 0; j < 2 + (hz > .4 ? 1 : 0); j++) { var ls = s0 + 14 + j * 21, lu = (r() < .5 ? -1 : 1) * r.range(2, 6); it('log', ls, lu, .45, .75, { w: r.range(4, 6.5) }); }
    if (K === 'snehuliaci') for (j = 0; j < 6 + 4 * r(); j++) it('snowman', s0 + r.range(6, 64), r.range(-W.hw(s0 + 30) + 1.5, W.hw(s0 + 30) - 1.5), .8, 1.9, { sc: r.range(.8, 1.25), rot: r.range(-.6, .6) });
    if (K === 'jaskyna') for (j = 0; j < 9; j++) it('arch', s0 + 10 + j * 6, 0, 0, 0, { sc: 1, ghost: true });
    if (K === 'gule') g.dyn.push({ t: 'ball', n: 2 + Math.round(hz * 3), s: s0 });
    if (K === 'ratrak') g.dyn.push({ t: 'cat', s: s0 + 35, u: r.range(-6, 6) });
    if (K === 'skok') {
      var big = r() < .3 + hz * .4;
      if (r() < .45) { it('flakeL', 0, 0, 0, 0, { ghost: true }); g.ramps.push({ s: s0 + 18, len: 9, u: W.safeU(s0 + 22), w: 2.8, h: 1.7 }); g.ramps.push({ s: s0 + 50, len: 8, u: W.safeU(s0 + 54), w: 2.8, h: 1.5 }); }
      else g.ramps.push({ s: s0 + 24, len: big ? 13 : 10, u: W.safeU(s0 + 30), w: big ? 4.2 : 3.2, h: big ? 3 : 2 });
      g.items = g.items.filter(function (q) { return q.t !== 'flakeL'; });
    }
    if (K === 'dedina') for (j = 0; j < 2; j++) for (k = -1; k <= 1; k += 2) if (r() < .85) { var hs = s0 + 18 + j * 34 + r() * 6; it('house', hs, k * (W.hw(hs) + 9 + r() * 4), 3.6, 6, { rot: -k * 1.57 + r.range(-.2, .2), sc: r.range(.9, 1.2), v: r.int(0, 2), chim: true }); }
    // vločky na bezpečnej stope a oblúky nad mostíkmi
    if (i > 0 && i < last && cfg.type !== 'slalom') {
      if (g.ramps.length) g.ramps.forEach(function (q) { if (q.full) return; for (var a = 0; a < 6; a++) it('flake', q.s + q.len + 3 + a * 3.4, q.u, 1.5, 0, { up: q.h + 1.6 + Math.sin((a + 1) / 7 * 3.1) * 1.6 }); });
      else if (r() < .75) { var fs = s0 + r.range(4, 22), fn = r.int(6, 12); for (j = 0; j < fn; j++) it('flake', fs + j * 3.4, W.safeU(fs + j * 3.4), 1.3, 0, { up: 1 }); }
    }
    if (cfg.items && i > 1 && i < last && i % 2 === 0) { var iss = s0 + r.range(30, 60); for (j = -1; j <= 1; j++) it('box', iss, Z.clamp(W.safeU(iss) + j * 3.4, -W.hw(iss) + 1, W.hw(iss) - 1), 1.1, 0, { up: 1.1 }); }
    // bránky
    if (cfg.type === 'slalom') { var k0 = Math.ceil((s0 - 90) / cfg.gateGap); for (k = Math.max(0, k0); 90 + k * cfg.gateGap < s0 + SEG; k++) { var ga = W.gateAt(k); if (k < cfg.goal.gates) it('gate', ga.s, ga.u, 0, 0, { k: k, ghost: true, w: cfg.gateW, rot: 0 }); } }
    // zachraňovaní a ciele misie
    if (cfg.spots) for (j = 0; j < cfg.spots.length; j++) { var sp = cfg.spots[j]; if (sp >= s0 && sp < s0 + SEG) it('npc', sp, Z.clamp(W.safeU(sp) + (j % 2 ? 4 : -4), -W.hw(sp) + 2, W.hw(sp) - 2), 2.6, 0, { k: j, ghost: true }); }
    if (cfg.L && Math.floor(cfg.L / SEG) === i) it('finish', cfg.L, 0, 0, 0, { ghost: true, rot: 0 });
    if (i === 0) it('start', 6, 0, 0, 0, { ghost: true, rot: 0 });
    // tyče na okraji trate, lampy v noci
    for (j = 0; j < 2; j++) for (k = -1; k <= 1; k += 2) { var ps = s0 + j * 35; it(W.night > .8 && j === 0 ? 'lamp' : 'pole', ps, k * (W.hw(ps) + 1.2), .2, 0, { ghost: true, rot: k > 0 ? Math.PI : 0, side: k }); }
    if (K !== 'dedina' && r() < .5) { k = r() < .5 ? -1 : 1; it('rock', s0 + r() * 60, k * (W.hw(s0 + 30) + r.range(4, 16)), 1.6, 2, { sc: r.range(1.2, 3.2) }); }
    // les okolo trate
    var nT = Math.round((W.tier ? 92 : 64) * b.trees);
    for (j = 0; j < nT; j++) {
      var ts = s0 + r() * SEG, sd = r() < .5 ? -1 : 1, hw = W.hw(ts), dd = 3.5 + Math.pow(r(), 1.5) * 74; if (K === 'dedina' && dd < 17) dd += 15;
      var tu = sd * (hw + dd); if (N(cx(ts) * .02 + tu * .02 + 50, ts * .02) < -.34) continue;
      g.trees.push({ s: ts, u: tu, sc: r.range(.6, 1.45) * (cfg.bio === 'hrebene' ? .8 : 1), rot: r() * 6.28, c: r.range(.78, 1.12) });
    }
    if (b.rock) for (j = 0; j < 9 * b.rock; j++) { var du = (r() < .5 ? -1 : 1) * (W.hw(s0 + 35) + r.range(6, 60)); if (K === 'dedina' && Math.abs(du) < 34) continue; g.items.push({ t: 'rock', s: s0 + r() * SEG, u: du, r: 1.5, h: 2, rot: r() * 6, sc: r.range(1.5, 5.5), hit: false, far: true }); }
    return g;
  }

  /* ---------- terén po úsekoch ---------- */
  function newChunk() {
    var g = new T.BufferGeometry(), n = NC * ROWS, idx = [], i, j;
    ['position', 'normal', 'color', 'aux'].forEach(function (k) { var a = new T.BufferAttribute(new Float32Array(n * 3), 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); });
    for (j = 0; j < ROWS - 1; j++) for (i = 0; i < NC - 1; i++) { var p = j * NC + i, q = p + NC; if ((i + j) & 1) idx.push(p, p + 1, q, p + 1, q + 1, q); else idx.push(p, p + 1, q + 1, p, q + 1, q); }
    g.setIndex(idx); var m = new T.Mesh(g, Z.mat.snow); m.frustumCulled = false; m.receiveShadow = true; group.add(m); return { m: m, i: -99 };
  }
  var Hs = new Float32Array((NC + 2) * (ROWS + 2)), Ss = new Float32Array(ROWS + 2);
  function fill(ch, i) {
    ch.i = i; var g = ch.m.geometry, P = g.attributes.position.array, Nn = g.attributes.normal.array, C = g.attributes.color.array, A = g.attributes.aux.array, s0 = i * SEG, seg = W.seg(i), b = BIO[cfg.bio], j, k, o;
    for (j = -1; j <= ROWS; j++) Ss[j + 1] = s0 + j * SEG / (ROWS - 1);
    if (seg.gap) [seg.gap.s - .2, seg.gap.s + .5, seg.gap.s + seg.gap.w - .5, seg.gap.s + seg.gap.w + .2].forEach(function (e, z) { var q = Math.round((e - s0) / SEG * (ROWS - 1)) + 1; if (z === 0) q = Math.floor((e - s0) / SEG * (ROWS - 1)) + 1; if (z === 1) q = Math.floor((seg.gap.s - .2 - s0) / SEG * (ROWS - 1)) + 2; if (z === 3) q = Math.ceil((e - s0) / SEG * (ROWS - 1)) + 1; if (z === 2) q = Math.ceil((seg.gap.s + seg.gap.w + .2 - s0) / SEG * (ROWS - 1)); Ss[q] = e; });
    for (j = 0; j < ROWS + 2; j++) for (k = 0; k < NC + 2; k++) { var u = k === 0 ? US[0] - 18 : k === NC + 1 ? US[NC - 1] + 18 : US[k - 1]; Hs[j * (NC + 2) + k] = W.ground(u, Ss[j]); }
    var rockC = Z.col(cfg.bio === 'kanon' ? 0x6b5a52 : 0x59616e), iceC = Z.col(0x8cc7ea), st = NC + 2;
    for (j = 0; j < ROWS; j++) {
      var s = Ss[j + 1], c = cx(s), hw = W.hw(s), dc = (cx(s + 1) - cx(s - 1)) / 2;
      for (k = 0; k < NC; k++) {
        o = (j * NC + k) * 3; var hi = (j + 1) * st + k + 1, uu = US[k], h = Hs[hi];
        var ul = k ? US[k - 1] : uu - 18, ur = k < NC - 1 ? US[k + 1] : uu + 18;
        var dx = (Hs[hi + 1] - Hs[hi - 1]) / (ur - ul), dsu = (Hs[hi + st] - Hs[hi - st]) / (Ss[j + 2] - Ss[j]), ds = dsu - dx * dc;
        var l = 1 / Math.sqrt(1 + dx * dx + ds * ds);
        P[o] = c + uu; P[o + 1] = h; P[o + 2] = -s; Nn[o] = -dx * l; Nn[o + 1] = l; Nn[o + 2] = ds * l;
        var d = Math.abs(uu) - hw, gr = 1 - Z.smooth(-1.5, 1, d), ic = seg.ice ? Z.smooth(.35, .55, iceN(c + uu, s, seg)) * (1 - Z.smooth(-1, 2, d)) : 0;
        var steep = Z.smooth(.7, 1.1, Math.sqrt(dx * dx + ds * ds) + N(c * .2 + uu * .2, s * .2) * .25) * Z.smooth(4, 9, d) * Math.min(1, b.rock + .2);
        if (seg.gap && h < base(s) - 5) { ic = .75; steep = 0; gr = 0; }
        var v = gr ? 1 : .95; A[o] = uu; A[o + 1] = gr; A[o + 2] = ic;
        var r0 = Z.lerp(Z.lerp(.92 * v, rockC.r, steep), iceC.r, ic), g0 = Z.lerp(Z.lerp(.945 * v, rockC.g, steep), iceC.g, ic), b0 = Z.lerp(Z.lerp(.985 * v, rockC.b, steep), iceC.b, ic);
        C[o] = r0; C[o + 1] = g0; C[o + 2] = b0;
      }
    }
    for (k in g.attributes) g.attributes[k].needsUpdate = true;
  }

  /* ---------- modely prekážok a kulís ---------- */
  function props() {
    var G = Z.G, B, S = W.scene;
    function P(k, geo, max, o) { o = o || {}; pools[k] = new Z.Pool(S, geo, o.mat || Z.mat.propInst, max, { cast: o.cast !== false, recv: o.recv, color: o.color }); }
    B = new Z.Builder(); B.add(Z.rockGeo(5), 0x5c6470, 0, 0, 0, 0, 0, 0, 1, .85, 1, .55); P('rock', B.build(), 200, { recv: true });
    // kladа
    B = new Z.Builder(); B.add(new T.CylinderGeometry(.42, .46, 2, 12), 0x5a3f2c, 0, .4, 0, 0, 0, Math.PI / 2, 1, 1, 1, .72).add(new T.CylinderGeometry(.36, .36, 2.02, 12), 0xc79a63, 0, .4, 0, 0, 0, Math.PI / 2).add(G.cyl6, 0x5a3f2c, .5, .8, .1, .5, 0, .3, .07, .5, .07); P('log', B.build(), 40);
    // snehuliak
    B = new Z.Builder(); var sw = 0xeef4fb, k;
    B.add(G.sphH, sw, 0, .5, 0, 0, 0, 0, .62, .56, .62).add(G.sphH, sw, 0, 1.18, 0, 0, 0, 0, .44).add(G.sphH, sw, 0, 1.7, 0, 0, 0, 0, .3)
      .add(G.cone, 0xf07818, 0, 1.7, .42, Math.PI / 2, 0, 0, .06, .34, .06).add(G.cyl, 0x22262e, 0, 1.96, 0, 0, 0, 0, .33, .04, .33).add(G.cyl, 0x22262e, 0, 2.13, 0, 0, 0, 0, .21, .32, .21).add(G.cyl, 0xb02a30, 0, 2.02, 0, 0, 0, 0, .22, .08, .22)
      .add(G.tor, 0xb02a30, 0, 1.46, 0, Math.PI / 2, 0, 0, .3, .3, .42).add(G.box, 0xb02a30, .2, 1.22, .36, .1, 0, .15, .13, .5, .05)
      .add(G.cyl6, 0x4b3524, .62, 1.36, 0, 0, 0, -1, .025, .7, .025).add(G.cyl6, 0x4b3524, -.62, 1.36, 0, 0, 0, 1, .025, .7, .025);
    for (k = -1; k <= 1; k += 2) B.add(G.sphL, 0x15181d, k * .1, 1.78, .26, 0, 0, 0, .04); for (k = 0; k < 3; k++) B.add(G.sphL, 0x15181d, 0, 1.0 + k * .15, .43 - k * .02, 0, 0, 0, .04);
    W.snowmanGeo = B.build(); P('snowman', W.snowmanGeo, 60);
    // tyče, lampy
    B = new Z.Builder(); for (k = 0; k < 5; k++) B.add(G.cyl6, k % 2 ? 0xf2f2f2 : 0xe2571e, 0, .2 + k * .36, 0, 0, 0, 0, .05, .36, .05); B.add(G.sphL, 0xf2f6fc, 0, 1.86, 0, 0, 0, 0, .09); P('pole', B.build(), 60, { cast: false });
    B = new Z.Builder(); B.add(G.cyl6, 0x2b3038, 0, 2.4, 0, 0, 0, 0, .08, 5.2, .08).add(G.box, 0x2b3038, .6, 4.95, 0, 0, 0, .1, 1.3, .07, .07).add(G.box, 0x2b3038, 1.15, 4.92, 0, 0, 0, 0, .5, .14, .3).add(G.sphL, 0xf2f6fc, .6, 5.03, 0, 0, 0, 0, .7, .06, .12); P('lamp', B.build(), 24, { cast: false });
    B = new Z.Builder(); B.add(G.box, 0xfff0c0, 1.15, 4.83, 0, 0, 0, 0, .42, .06, .24); P('lampG', B.build(), 24, { mat: Z.mat.glow, cast: false });
    var lg = new T.PlaneGeometry(1, 1); lg.rotateX(-Math.PI / 2); W.lightM = new T.MeshBasicMaterial({ map: radTex(), color: 0xffd58a, transparent: true, opacity: .22, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); P('lampL', lg, 24, { mat: W.lightM, cast: false });
    // bránka: dve tyče s praporom
    [['gateR', 0xd8232f], ['gateB', 0x1d56c8]].forEach(function (q) { var g = new Z.Builder(); g.add(G.cyl6, q[1], -.32, .95, 0, 0, 0, 0, .035, 2.1, .035).add(G.cyl6, q[1], .32, .95, 0, 0, 0, 0, .035, 2.1, .035).add(G.box, q[1], 0, 1.45, 0, 0, 0, 0, .62, .75, .02).add(G.box, 0xffffff, 0, 1.45, 0, 0, 0, 0, .63, .12, .03); P(q[0], g.build(), 60); });
    // vločka
    B = new Z.Builder(); for (k = 0; k < 3; k++) { B.add(G.box, 0x9fe8ff, 0, 0, 0, 0, 0, k * Math.PI / 3, .1, 1, .1); for (var a = -1; a <= 1; a += 2) for (var e = -1; e <= 1; e += 2) { var an = k * Math.PI / 3 + (a > 0 ? 0 : Math.PI); B.add(G.box, 0xd8f8ff, -Math.sin(an) * .3 + Math.cos(an) * .1 * e, Math.cos(an) * .3 + Math.sin(an) * .1 * e, 0, 0, 0, an - e * .9, .07, .26, .08); } }
    P('flake', B.build(), 90, { mat: new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x3aa8d8, emissiveIntensity: .75 }), cast: false });
    // balíček s výbavou
    B = new Z.Builder(); B.add(G.box, 0xc23a2e, 0, 0, 0, 0, 0, 0, 1.1).add(G.box, 0xf5d46a, 0, 0, 0, 0, 0, 0, 1.14, .24, 1.14).add(G.box, 0xf5d46a, 0, 0, 0, 0, 0, 0, .24, 1.14, 1.14).add(G.tor, 0xf5d46a, .16, .64, 0, 0, 0, .6, .15).add(G.tor, 0xf5d46a, -.16, .64, 0, 0, 0, -.6, .15); W.boxGeo = B.build(); P('box', W.boxGeo, 40);
    // ľadové oblúky jaskyne
    B = new Z.Builder(); var rn = Z.rng(9), rg = Z.rockGeo(21, 1); for (k = 0; k <= 16; k++) { an = Math.PI * (k / 16) * 1.12 - .19; var R = 10.5; B.add(rg, k % 3 ? 0x7fb9dc : 0xb7e0f4, Math.cos(an) * R, Math.sin(an) * R * .82 + .3, 0, rn() * 3, rn() * 3, rn() * 3, 2 + rn() * .8, 2 + rn() * .8, 3.6); if (k > 3 && k < 13) B.add(G.cone, 0xd3f0ff, Math.cos(an) * (R - 2), Math.sin(an) * (R - 2) * .82 - .2, rn() * 2 - 1, Math.PI, 0, 0, .22, 1.2 + rn() * 1.6, .22); }
    P('arch', B.build(), 30, { mat: Z.mat.ice, cast: false });
    // drevenice
    B = new Z.Builder(); for (k = 0; k < 9; k++) B.add(G.cyl6, k % 2 ? 0x6b4730 : 0x7a5438, 0, .3 + k * .36, 2.5, 0, 0, Math.PI / 2, .2, 6.2, .2).add(G.cyl6, k % 2 ? 0x6b4730 : 0x7a5438, 0, .3 + k * .36, -2.5, 0, 0, Math.PI / 2, .2, 6.2, .2).add(G.cyl6, k % 2 ? 0x74503a : 0x664329, 3, .3 + k * .36, 0, Math.PI / 2, 0, 0, .2, 5.4, .2).add(G.cyl6, k % 2 ? 0x74503a : 0x664329, -3, .3 + k * .36, 0, Math.PI / 2, 0, 0, .2, 5.4, .2);
    B.add(G.box, 0x4a3323, 0, 1.7, 0, 0, 0, 0, 5.9, 3.4, 4.9);
    var tri = new T.CylinderGeometry(1, 1, 1, 3, 1); B.add(tri, 0x6e4a31, 0, 4.15, 0, Math.PI / 2, Math.PI / 2, 0, 2.75, 5.8, 1.75);
    for (a = -1; a <= 1; a += 2) B.add(G.box, 0x4a3426, 0, 4.72, a * 1.65, a * .72, 0, 0, 7.4, .16, 4.5).add(G.box, 0xf0f5fc, 0, 4.95, a * 1.62, a * .72, 0, 0, 7.5, .34, 4.45);
    B.add(G.cyl, 0xf0f5fc, 0, 6.3, 0, 0, 0, Math.PI / 2, .32, 7.5, .32).add(G.box, 0x7d5a4c, 1.6, 6.1, -1, 0, 0, 0, .8, 2.2, .8).add(G.box, 0xf4f8fd, 1.6, 7.25, -1, 0, 0, 0, .95, .22, .95).add(G.box, 0x3d2718, 0, 1.2, 2.72, 0, 0, 0, 1.1, 2.2, .1);
    P('house', B.build(), 24, { color: true });
    B = new Z.Builder(); for (a = -1; a <= 1; a += 2) B.add(G.box, 0xffc766, a * 1.8, 1.9, 2.72, 0, 0, 0, 1, 1, .08).add(G.box, 0xffc766, 3.22, 1.9, a * 1.2, 0, 0, 0, .08, 1, 1).add(G.box, 0xffc766, -3.22, 1.9, a * 1.2, 0, 0, 0, .08, 1, 1); B.add(G.box, 0xffc766, 0, 4.3, 2.95, 0, 0, 0, .8, .8, .06); P('win', B.build(), 24, { mat: Z.mat.glow, cast: false });
    // cieľ / štart
    function gateArch(c1, chk) { var g = new Z.Builder(), q; for (q = -1; q <= 1; q += 2) { g.add(G.cyl, 0xdfe5ee, q * 12.5, 3, 0, 0, 0, 0, .28, 7, .28).add(G.box, c1, q * 12.5, 2.2, .3, 0, 0, 0, 1.5, 3.6, .08); } g.add(G.box, c1, 0, 6.3, 0, 0, 0, 0, 25.6, 1.7, .35); if (chk) for (q = 0; q < 50; q++) g.add(G.box, ((q % 25) + (q / 25 | 0)) % 2 ? 0x111418 : 0xffffff, -12 + (q % 25), 5.95 + (q / 25 | 0) * .7, .2, 0, 0, 0, 1, .7, .06); else for (q = -4; q <= 4; q++) g.add(G.cone, 0xffffff, q * 2.4, 6.3, .2, 0, 0, Math.PI, .6, .9, .05); g.add(G.box, 0xf4f8fd, 0, 7.22, 0, 0, 0, 0, 25.8, .2, .6); return g.build(); }
    P('finish', gateArch(0xc3212c, true), 2); P('start', gateArch(0x1d56c8, false), 2);
    // mostík: klin so snehom, modré hrany
    var rg2 = new T.BufferGeometry(), rp = [], ri = [], seg = 8; for (k = 0; k <= seg; k++) { var qk = k / seg, hh = qk * qk * (1.6 - .6 * qk); rp.push(-1, hh, -qk, 1, hh, -qk, -1.12, -.7, -qk, 1.12, -.7, -qk); if (k < seg) { var v = k * 4; ri.push(v, v + 1, v + 4, v + 1, v + 5, v + 4, v + 2, v, v + 6, v, v + 4, v + 6, v + 1, v + 3, v + 5, v + 3, v + 7, v + 5); } }
    v = seg * 4; ri.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    rg2.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg2.setIndex(ri); rg2 = rg2.toNonIndexed(); rg2.computeVertexNormals(); var rb = new Z.Builder(), sn = rg2.attributes.normal, cc; rb.add(rg2, 0xe9f1fa); cc = rb.c; var blue = Z.col(0x2a6fd0), wall = Z.col(0xa9c6e4); for (k = 0; k < sn.count; k++) if (sn.getY(k) < .3) { cc[k * 3] = wall.r; cc[k * 3 + 1] = wall.g; cc[k * 3 + 2] = wall.b; }
    for (k = 1; k < 5; k++) { qk = .3 + k * .16; hh = qk * qk * (1.6 - .6 * qk); rb.add(G.box, blue, 0, hh + .012, -qk, 0, 0, 0, 1.7, .012, .018); } P('ramp', rb.build(), 30, { recv: true });
  }
  function radTex() { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#555'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }

  var tc = new T.Color(), HC = [new T.Color(1, 1, 1), new T.Color(1.15, .85, .75), new T.Color(.8, .85, 1.05)];
  function place(from, to) {
    var k, i, j, g, q, x, y; for (k in pools) if (k !== 'flake' && k !== 'box') pools[k].begin();
    for (i = from; i <= to; i++) {
      g = W.seg(i); var near = i <= cur + W.NEARSEG;
      if (!near && !g.ty) { g.ty = 1; }
      for (j = 0; j < g.trees.length; j++) { q = g.trees[j]; if (q.y === undefined) { q.y = W.ground(q.u, q.s) - .25; q.x = cx(q.s) + q.u; } tc.setRGB(q.c, q.c, q.c); pools[near && Math.abs(q.u) < 46 ? 'near' : 'far'].put(q.x, q.y, -q.s, q.rot, q.sc, 0, 0, 0, tc); }
      for (j = 0; j < g.items.length; j++) {
        q = g.items[j]; if (q.hit || q.t === 'flake' || q.t === 'box' || q.t === 'npc') continue;
        if (q.y === undefined) { q.x = cx(q.s) + q.u; q.y = W.ground(q.u, q.s); q.dir = -W.dir(q.s); } x = q.x; y = q.y;
        if (q.t === 'tree') { tc.setRGB(1, 1, 1); pools[near ? 'near' : 'far'].put(x, y - .2, -q.s, q.rot, q.sc, 0, 0, 0, tc); }
        else if (q.t === 'rock') pools.rock.put(x, y - (q.far ? q.sc * .35 : .15), -q.s, q.rot, q.sc);
        else if (q.t === 'log') { pools.log.m; pm(pools.log, x, y, -q.s, q.dir, q.w); }
        else if (q.t === 'snowman') pools.snowman.put(x, y - .05, -q.s, q.rot, q.sc);
        else if (q.t === 'pole') pools.pole.put(x, y - .1, -q.s, 0, 1);
        else if (q.t === 'lamp') { pools.lamp.put(x, y - .1, -q.s, q.rot, 1); pools.lampG.put(x, y - .1, -q.s, q.rot, 1); var lu = q.u - q.side * 3.5; pools.lampL.put(cx(q.s) + lu, W.ground(lu, q.s) + .25, -q.s, 0, 15, 1, -cfg.slope); }
        else if (q.t === 'gate') { var p = pools[q.k % 2 ? 'gateB' : 'gateR']; for (var e = -1; e <= 1; e += 2) { var gu = q.u + e * q.w; p.put(cx(q.s) + gu, W.ground(gu, q.s), -q.s, q.dir, 1); } }
        else if (q.t === 'arch') pools.arch.put(x, y - .6, -q.s, q.dir, Z.lerp(1, 1.1, q.rot / 6.28));
        else if (q.t === 'house') { pools.house.put(x, y - .7, -q.s, q.rot, q.sc, 0, 0, 0, HC[q.v]); pools.win.put(x, y - .7, -q.s, q.rot, q.sc); }
        else if (q.t === 'finish' || q.t === 'start') pools[q.t].put(x, y - .3, -q.s, q.dir, 1);
      }
      for (j = 0; j < g.ramps.length; j++) { q = g.ramps[j]; if (q.full) q.vw = 15.5; var y0 = W.ground(q.u, q.s), y1 = W.ground(q.u, q.s + q.len); rampM(pools.ramp, cx(q.s) + q.u, y0, -q.s, q, y1); }
    }
    for (k in pools) if (k !== 'flake' && k !== 'box') pools[k].end();
  }
  function pm(p, x, y, z, ry, w) { p.put(x, y, z, ry, 1); if (p.n) { var a = p.m.instanceMatrix.array, o = (p.n - 1) * 16; a[o] *= w; a[o + 1] *= w; a[o + 2] *= w; } }
  // mostík sleduje sklon a smer trate (skosená matica)
  function rampM(p, x, y0, z, q, y1) {
    if (p.n >= p.max) return; var a = p.m.instanceMatrix.array, o = p.n * 16, w = q.vw || q.w, x1 = cx(q.s + q.len) + q.u; p.n++;
    a[o] = w; a[o + 1] = 0; a[o + 2] = 0; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = q.h; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = -(x1 - x); a[o + 9] = -(y1 - y0); a[o + 10] = q.len; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y0 + .02; a[o + 14] = z; a[o + 15] = 1;
  }

  /* ---------- sneženie ---------- */
  function snowfall() {
    var n = 1400, p = new Float32Array(n * 3); for (var i = 0; i < n * 3; i++) p[i] = Math.random();
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); W.sU = { time: Z.U.time, cam: { value: new T.Vector3() }, off: { value: new T.Vector3() }, op: { value: .85 }, px: { value: 400 } };
    snowPts = new T.Points(g, new T.ShaderMaterial({ uniforms: W.sU, transparent: true, depthWrite: false,
      vertexShader: 'uniform vec3 cam;uniform vec3 off;uniform float time;uniform float px;varying float a;void main(){vec3 B=vec3(44.,26.,44.);vec3 q=position*B+off+vec3(sin(time+position.y*40.),0.,cos(time*.8+position.x*40.))*.5-cam;q=mod(q,B)-B*.5;vec4 v=viewMatrix*vec4(q+cam,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*.075*(.6+position.x*.9)/max(-v.z,.5),1.,16.);a=(1.-smoothstep(14.,22.,length(q)))*smoothstep(.8,3.,-v.z);}',
      fragmentShader: 'uniform float op;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,a*op*(1.-smoothstep(.2,.5,d)));}' }));
    snowPts.frustumCulled = false; W.scene.add(snowPts); snowPts.renderOrder = 5;
  }

  /* ---------- nastavenie misie a priebežné posúvanie ---------- */
  W.setup = function (c) {
    cfg = W.cfg = c; segs = W.segs = {}; N = Z.makeNoise(c.seed); var r = Z.rng(c.seed + 99); for (var i = 0; i < 6; i++) seedPh[i] = r() * 6.28;
    c.slope = c.slope || .2; c.wave = c.wave === undefined ? 1 : c.wave; c.bend = c.bend || 1; c.gateGap = c.gateGap || 30; c.gateU = c.gateU || 6; c.gateW = c.gateW || 3.2;
    W.ensureTree(BIO[c.bio].snowT); W.mood(c.tod, c.weather, c.seed, c.bio); cur = -99; group.visible = true;
    while (chunks.length < W.AHEAD + 2) chunks.push(newChunk()); while (chunks.length > W.AHEAD + 2) { var q = chunks.pop(); group.remove(q.m); q.m.geometry.dispose(); }
    chunks.forEach(function (h) { h.i = -99; }); W.update(0, true);
  };
  W.hide = function () { group.visible = false; for (var k in pools) { pools[k].begin(); pools[k].end(); } cur = -99; };
  W.dirty = false;
  W.update = function (s, all) {
    var i0 = Math.floor(s / SEG), i, ch, need = null;
    for (i = i0 - 1; i <= i0 + W.AHEAD; i++) { if (chunks.some(function (h) { return h.i === i; })) continue; ch = null; chunks.forEach(function (h) { if (h.i < i0 - 1 || h.i > i0 + W.AHEAD) ch = h; }); if (ch) { fill(ch, i); if (!all) break; } }
    if (i0 !== cur) { cur = i0; for (i in segs) if (+i < i0 - 3) delete segs[i]; W.dirty = true; }
    if (W.dirty) { W.dirty = false; place(i0 - 1, i0 + W.AHEAD); }
    // vločky a balíčky sa točia
    var f = pools.flake, b = pools.box, t = Z.U.time.value, j, q; f.begin(); b.begin();
    for (i = i0; i <= i0 + 2; i++) { var g = W.seg(i); for (j = 0; j < g.items.length; j++) { q = g.items[j]; if (q.hit || (q.t !== 'flake' && q.t !== 'box')) continue; if (q.y === undefined) { q.x = cx(q.s) + q.u; q.y = W.ground(q.u, q.s) + q.up; } (q.t === 'flake' ? f : b).put(q.x, q.y + Math.sin(t * 2 + q.s) * .1, -q.s, t * 2 + q.s * .2, q.t === 'flake' ? .85 : 1); } }
    f.end(); b.end();
  };
  W.frame = function (cam, focus, dt) {
    sky.position.copy(cam.position); peaks.position.set(cam.position.x, cam.position.y - 95, cam.position.z);
    var d = Z.U.sunDir.value, st = 2 * sun.shadow.camera.right / sun.shadow.mapSize.x * 4; // zaokrúhlenie proti chveniu tieňov
    var fx = Math.round(focus.x / st) * st, fy = Math.round(focus.y / st) * st, fz = Math.round(focus.z / st) * st;
    sun.target.position.set(fx, fy, fz); sun.position.set(fx + d.x * 90, fy + d.y * 90, fz + d.z * 90);
    W.sU.cam.value.copy(cam.position); W.sU.off.value.x += W.wind * dt; W.sU.off.value.y -= (2.2 + W.wind * .3) * dt;
  };
  W.pools = pools;
})();
