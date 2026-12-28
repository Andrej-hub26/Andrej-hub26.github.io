'use strict';
/* ===== Ochranár zvierat – priebeh úloh, pešia hliadka so psom, jazda, odtlačky ===== */
(function () {
  var T = THREE, W = P.W, C = P.clamp, S = Math.sin, K = Math.cos, PI = Math.PI, sm = P.smooth;
  var UI = P.UI = {}, M = P.M = { s: null, si: 0, m: null, H: null, coin: 0, herd: [] }; P.ST = {};
  var PR = ['Výborne!', 'Skvelá práca!', 'Paráda!', 'Si skvelý ochranár!', 'Úžasné!', 'Zvieratá sú v bezpečí!', 'Bravó!', 'To si zvládol krásne!'];
  M.praise = function () { return PR[Math.random() * PR.length | 0]; };
  M.spark = function (x, y, z, n, col, v) { var c = new T.Color(col || 0xffd040); v = v || 4; for (var i = 0; i < n; i++) P.PG.add(x, y, z, (Math.random() - .5) * v, Math.random() * v, (Math.random() - .5) * v, .8, .34, .06, c.r, c.g, c.b, 1, 5); };
  M.dust = function (x, y, z, n, s, r, g, b) { s = s || 1; for (var i = 0; i < n; i++) P.PA.add(x + (Math.random() - .5) * s, y + Math.random() * .4 * s, z + (Math.random() - .5) * s, (Math.random() - .5) * 2.4 * s, .7 * s, (Math.random() - .5) * 2.4 * s, 1.3, .5 * s, 2 * s, r || .62, g || .54, b || .42, .42, 0, 1.4); };
  /* srdiečka */
  var HT = null; function heartTex() { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'); x.fillStyle = '#ff4a68'; x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(32, 54); x.bezierCurveTo(4, 34, 6, 10, 20, 10); x.bezierCurveTo(28, 10, 32, 18, 32, 20); x.bezierCurveTo(32, 18, 36, 10, 44, 10); x.bezierCurveTo(58, 10, 60, 34, 32, 54); x.closePath(); x.fill(); x.stroke(); return new T.CanvasTexture(c); }
  var hs = []; M.hearts = function (x, y, z, n, s) { if (!HT) HT = heartTex(); for (var i = 0; i < n; i++) { var o = new T.Sprite(new T.SpriteMaterial({ map: HT, transparent: true, fog: false, depthWrite: false, toneMapped: false })); o.position.set(x + (Math.random() - .5) * 1.4 * s, y + Math.random() * .4 * s, z + (Math.random() - .5) * 1.4 * s); o.t = 1.8 + Math.random(); o.s0 = s * (.25 + Math.random() * .2); o.vy = s * (.7 + Math.random() * .6); W.scene.add(o); hs.push(o); } };
  M.upHearts = function (dt) { for (var i = hs.length - 1; i >= 0; i--) { var o = hs[i]; o.t -= dt; o.position.y += o.vy * dt; o.scale.setScalar(o.s0 * Math.min(1, o.t * 2)); if (o.t <= 0) { W.scene.remove(o); o.material.dispose(); hs.splice(i, 1); } } };
  M.joy = function (a, n) { var o = a.sp; M.hearts(a.x, a.y + o.tall * a.s + .3, a.z, n || 5, C(o.h, .6, 1.8)); };

  /* ---------- priebeh ---------- */
  M.clean = function () { if (M.s && M.s.end) M.s.end(); M.s = null; hs.forEach(function (o) { W.scene.remove(o); }); hs = []; if (M.H) { M.H.kill(); M.H = null; } M.ex.forEach(function (o) { o.kill(); }); M.ex = []; P.U.heat.value = 0; P.A.drone(0, 0); P.A.siren(0); M.noHerd(); }; M.ex = [];
  M.noHerd = function () { M.herd.forEach(function (h) { h.a.kill(); }); M.herd = []; };
  M.load = function (m) { M.clean(); M.m = m; M.coin = 0; M.sc = []; M.got = []; M.saw = {}; W.reset(m.ctx); W.env(m.tod, m.wx); if (m.herds !== 0) M.mkHerds(); };
  M.go = function () { M.si = -1; M.next(); };
  M.next = function () {
    if (M.s) { M.sc.push(C(M.s.score === undefined ? 1 : M.s.score, 0, 1)); if (M.s.end) M.s.end(); M.s = null; } M.si++; var q = M.m.steps; if (M.si >= q.length) { M.done(); return; }
    var d = q[M.si], s = M.s = Object.create(P.ST[d[0]]); s.type = d[0]; s.o = d[1] || {}; s.t = 0; s.act = null; s.tgt = null; s.start(); UI.stage(M.si, q); if (M.si) { UI.fade(); M.newCam = true; } P.say(s.say || ''); s.fin = 0;
  };
  M.caught = function (l) { M.got.push(l); };
  M.win = function (d) { var s = M.s; if (!s || s.fin) return; s.fin = d || 1.8; UI.pop('⭐'); P.A.fanfare(); };
  M.update = function (dt, sx, sy) { var s = M.s; if (!s) return; s.t += dt; s.update(dt, sx, sy); M.upHearts(dt); M.upHerd(dt); if (s !== M.s) return; if (M.H && W.dark > .2 && !s.torch) { var tq = M.H.foot ? 4 : 7; W.torch.intensity = W.dark * (1.6 + Math.min(1.4, P.me().up.baterka * .12)); W.torch.position.set(M.H.x + M.H.fx() * tq, M.H.y + 2.4, M.H.z + M.H.fz() * tq); } if (s.fin && (s.fin -= dt) <= 0) { s.fin = 0; M.next(); } };
  M.give = function (n, x, y, z) { M.coin += n; UI.coin(M.coin); if (x !== undefined) M.spark(x, y, z, 7, 0xffd040, 5); };
  M.bonus = function (n) { M.give(n); };

  /* ---------- pacient a stáda ---------- */
  M.spot = function (i) { return W.side[i === undefined ? M.m.spot || 0 : i]; };
  M.mkHerds = function () {
    var c = W.ctx(), r = P.rng(c.seed * 7 + 9), sp = P.SK.filter(function (k) { return P.SP[k].bio.indexOf(c.bio) >= 0; }), n = W.quality ? 3 : 2, i, j; for (i = 0; i < n; i++) { var k = r.pick(sp), sz = /lev|tiger|gepard|leopard|irbis|medved|krokodil|rys|liska|bobor/.test(k) ? 2 : W.quality ? r.int(3, 5) : 3, z, x, t = 0; do { z = r.range(-230, 270); x = W.roadX(z) + (r() < .5 ? -1 : 1) * r.range(20, 60); } while (++t < 30 && (!W.isClear(x, z, 14) || W.rivD(x, z) < 26)); for (j = 0; j < sz; j++) M.addHerd(k, x + (r() - .5) * 16, z + (r() - .5) * 16, { x: x, z: z, R: 14, baby: j === sz - 1 && r() < .6 }); }
  };
  M.addHerd = function (k, x, z, h) { M.saw[k] = 1; var a = new P.Animal(k, { lo: 1, baby: h.baby, fem: Math.random() < .5, s: .94 + Math.random() * .12 }); W.scene.add(a.o); a.place(x, z, Math.random() * 6.28); var q = { a: a, h: h }; M.herd.push(q); return q; };
  M.upHerd = function (dt) {
    var c = P.cam.position, H = M.H; M.herd.forEach(function (q) { var a = q.a, h = q.h, d = Math.hypot(a.x - c.x, a.z - c.z); a.o.visible = d < 260; if (!a.o.visible && !h.f) return; if (h.f) { h.f(q, dt); } else { var dh = H ? Math.hypot(a.x - H.x, a.z - H.z) : 99; if (!h.calm && dh < 11 && Math.abs(H.v) > 3) { q.run = 2.5; q.ra = Math.atan2(a.x - H.x, a.z - H.z) + (Math.random() - .5) * .6; } if (q.run > 0) { q.run -= dt; a.pose = 'stoj'; a.go(a.x + S(q.ra) * 20, a.z + K(q.ra) * 20, a.legL * a.s * 5 + 2, dt, 3.5); } else a.roam(dt, h.x, h.z, h.R, h.ok); } if (d < 130 || q.n === undefined) a.update(dt); q.n = 1; });
  };

  /* ---------- auto na ceste ---------- */
  M.hero = function (z, dir) { if (M.H && M.H.foot) { M.H.kill(); M.H = null; } if (!M.H) M.H = P.mkCar(); var x = W.roadX(z); M.H.lim = 1; M.H.place(x, z, Math.atan2(W.roadX(z + dir * 4) - x, dir * 4)); return M.H; };
  /* kam mieriť, aby auto prišlo k cieľu: po ceste, potom rovno */
  M.route = function (H, t) { var off = Math.abs(H.x - W.roadX(H.z)), dz = t.z - H.z, dir = dz > 0 ? 1 : -1, toff = Math.abs(t.x - W.roadX(t.z)); if (Math.hypot(t.x - H.x, dz) < 45 || Math.abs(dz) < 8 && toff > 12) return t; if (off > 13) return { x: W.roadX(H.z), z: H.z }; var z = H.z + dir * Math.min(11, Math.abs(dz)); return { x: W.roadX(z), z: z }; };
  /* odbočka z cesty k čistinke */
  M.spur = function (p) { var n = Math.ceil(Math.abs(W.roadX(p.z) - p.x) / 5), L = [], x0 = W.roadX(p.z); for (var i = 0; i <= n; i++) { var t = i / n; L.push([P.lerp(x0, p.x, t), p.z + S(t * PI) * 2]); } W.cut(L, 6.5); W.road(L, 2.3, .5); W.repaint(); };
  M.steer = function (H, t) { return C(-P.wrapA(Math.atan2(t.x - H.x, t.z - H.z) - H.yaw) * 1.8, -1, 1); };
  M.autoTo = function (au, t, sp) { var H = M.H, q = M.route(H, t), a = Math.abs(P.wrapA(Math.atan2(q.x - H.x, q.z - H.z) - H.yaw)); au.sx = M.steer(H, q); au.sy = a > 1.9 && H.v < 3 ? .5 : a > .7 ? .45 : sp || 1; };

  /* odpadky v prírode a stáda prechádzajúce cez cestu */
  var crG = null; function crate() { if (!crG) { var b = new P.Builder(), G = P.G; b.pat(0).add(P.rockGeo(3, 2), 0x2f6ab0, 0, 0, 0, 0, 0, 0, .55, .62, .55).add(G.cone, 0x2f6ab0, 0, .62, 0, 0, 0, 0, .2, .4, .2).add(G.tor, 0xf0c030, 0, .52, 0, PI / 2, 0, 0, .13, .13, .3).add(G.cyl, 0x58b868, .62, -.2, .3, .3, 0, 1.2, .12, .5, .12).add(G.cyl, 0xe04838, -.6, -.35, .35, 0, 0, 1.5, .13, .3, .13).add(G.box, 0xe8e0d0, .1, -.4, .7, .4, .4, 0, .4, .3, .3); crG = b.build(); crG.keep = true; } var m = new T.Mesh(crG, P.mat.prop); m.castShadow = true; return m; }
  function Road(s, z0, z1, o) {
    var r = P.rng((o.seed || 1) + 3), dir = z1 > z0 ? 1 : -1, L = Math.abs(z1 - z0), z; s.g = new T.Group(); W.scene.add(s.g); s.cr = []; s.cross = []; for (z = 30; z < L - 16; z += r.range(26, 44)) { var q = z0 + dir * z, x = W.roadX(q) + (r() - .5) * 6, m = crate(), y = W.floor(x, q) + 1; m.position.set(x, y, q); s.g.add(m); s.cr.push({ m: m, x: x, y: y, z: q }); }
    var n = P.easy() ? 1 : Math.min(2, L / 150 | 0), sp = P.SK.filter(function (k) { return P.SP[k].bio.indexOf(W.ctx().bio) >= 0 && !/krokodil|lev|tiger|leopard|gepard|irbis|medved|rys/.test(k); }); for (var i = 0; i < n; i++) { z = z0 + dir * (L * (i + .55) / (n + .2)); if (W.bridge && Math.abs(z - W.bridge.z) < 30) z += dir * 45; if ((z1 - z) * dir < 25) continue; s.cross.push({ z: z, k: r.pick(sp), n: r.int(3, 5), st: 0, sd: r() < .5 ? 1 : -1 }); }
  }
  function upRoad(s, dt) {
    var H = M.H, t = P.U.time.value; s.cr.forEach(function (c) { if (c.got) return; c.m.rotation.y = t * 1.5; c.m.position.y = c.y + S(t * 2.5 + c.z) * .12; if (Math.abs(c.x - H.x) < (P.easy() ? 5 : 2.2) && Math.abs(c.z - H.z) < 2.6) { c.got = 1; s.g.remove(c.m); P.A.ring(); s.lit = (s.lit || 0) + 1; M.give(2, c.x, c.y + .5, c.z); } });
    var hot = 0; s.cross.forEach(function (c) {
      var d = Math.abs(c.z - H.z), x = W.roadX(c.z); if (!c.st && d < 75) { c.st = 1; c.L = []; for (var i = 0; i < c.n; i++) { var q = M.addHerd(c.k, x + c.sd * (13 + i * 4.2), c.z + (i % 2) * 2.4 - 1.2, { baby: i === c.n - 1 }); q.h.f = function (q, dt) { var a = q.a; if (!c.done) { a.go(x - c.sd * 60, c.z + (a.z - c.z), (a.legL * a.s * 1.6 + .5) * (c.fast > 0 ? 2.6 : 1), dt); } else a.roam(dt, x - c.sd * 45, c.z, 14); }; c.L.push(q.a); } P.say('Pozor, zvieratá prechádzajú cez cestu. Zastav a počkaj!'); s.xT = 0; }
      if (c.st === 1) { c.fast = Math.max(0, (c.fast || 0) - dt); var on = c.L.some(function (a) { return Math.abs(a.x - x) < 6 || (a.x - x) * c.sd > 0; }), ah = Math.sign(c.z - H.z) === Math.sign(H.fz()); if (!on) { c.st = 2; c.done = 1; P.A.good(); P.say('Prešli. Môžeme ísť ďalej!', true); return; } if (d < 24 && ah && Math.abs(H.x - x) < 14) { hot = 1; if (d < 15 && H.v > 7 && !c.bad) { c.bad = 1; s.score -= .15; } var mx = C((d - 7.5) * .9, 0, 20); if (H.v > mx) H.v = P.damp(H.v, mx, 9, dt); } }
    });
    s.act = hot ? { ic: '📣', hot: 1, fn: function () { P.A.honk(); s.cross.forEach(function (c) { if (c.st === 1) c.fast = 2.5; }); } } : { ic: '📣', fn: function () { P.A.honk(); } }; s.halt = hot;
  }
  P.Road = { mk: Road, up: upRoad, end: function (s) { endRoad(s); } };
  function endRoad(s) { if (s.g) { W.scene.remove(s.g); s.g = null; } }

  /* ---------- jazda k miestu ---------- */
  P.ST.jazda = {
    ic: '🚙', drv: 1, start: function () { var o = this.o, p = o.sp !== undefined ? M.spot(o.sp) : { x: W.roadX(o.z1), z: o.z1, r: 6 }, z0 = o.z0; this.score = 1; this.p = p; this.lost = 0; if (o.sp !== undefined && o.sp !== 1) M.spur(p); if (!M.H || o.z0 !== undefined) M.hero(z0, p.z > z0 ? 1 : -1); Road(this, z0, p.z, o); this.D = Math.hypot(p.x - M.H.x, p.z - M.H.z); var e = Math.atan2(W.roadX(p.z) - p.x, 0.01), rr = Math.max(8, (p.w || 0) + 9); this.tgt = o.sp !== undefined ? { x: p.x + S(e) * rr, y: W.H(p.x, p.z) + 2, z: p.z } : { x: p.x, y: W.H(p.x, p.z) + 3, z: p.z }; this.say = o.say; },
    goal: function () { return '🗑️ ' + (this.lit || 0); }, bar: function () { return 1 - Math.hypot(this.tgt.x - M.H.x, this.tgt.z - M.H.z) / this.D; }, auto: function (au) { M.autoTo(au, this.tgt); if (this.halt && M.H.v < 1) au.sy = .2; },
    update: function (dt, sx, sy) { var H = M.H; H.drive(dt, sx, sy); upRoad(this, dt); H.sync(dt); if (!this.fin && Math.hypot(this.tgt.x - H.x, this.tgt.z - H.z) < 8) { M.win(.9); } if (this.fin) H.v *= 1 - 2.5 * dt; }, end: function () { endRoad(this); }
  };

  /* ---------- odtlačky stôp ---------- */
  var FT = P.FT = { zebra: 0, zirafa: 1, antilopa: 1, byvol: 1, tava: 1, oryx: 1, sob: 1, tapir: 8, lev: 2, tiger: 2, leopard: 2, gepard: 2, irbis: 2, fenek: 3, vlk: 3, polarka: 3, cervpanda: 3, panda: 4, medved: 4, slon: 5, nosorozec: 5, hroch: 5, pstros: 6, plameniak: 6, gorila: 7, simpanz: 7, krokodil: 8, korytnacka: 8, jelen: 1, srna: 1, medvedh: 4, rys: 2, liska: 3, diviak: 1, zubor: 1, kamzik: 1, svist: 8, bobor: 8, vydra: 8, zajac: 14 }, fcv = null, ftx = null, FTN = ['kopýtko', 'dvojité kopýtko', 'mačacia laba', 'psia laba s pazúrikmi', 'medvedia laba', 'veľká okrúhla noha', 'vtáčia noha', 'ruka opice', 'prsty s pazúrmi', 'topánka s pásikmi', 'topánka s bodkami', 'topánka s hviezdou', 'topánka s vlnkami', 'topánka s krížikmi', 'zajačie skoky'], FC = 4;
  function fcanvas() {
    if (fcv) return fcv; var c = fcv = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'); x.fillStyle = '#fff'; function e(a, b, rx, ry, ro) { x.beginPath(); x.ellipse(a, b, rx, ry, ro || 0, 0, 7); x.fill(); } function at(i, f) { x.save(); x.translate((i % FC) * 128 + 64, (i / FC | 0) * 128 + 64); f(); x.restore(); }
    function claw(a, b, h) { x.beginPath(); x.moveTo(a - 4, b); x.lineTo(a, b - h); x.lineTo(a + 4, b); x.fill(); }
    at(0, function () { x.beginPath(); x.ellipse(0, 0, 34, 42, 0, 0, 7); x.ellipse(0, 26, 12, 26, 0, 0, 7, true); x.fill('evenodd'); x.lineWidth = 7; x.strokeStyle = '#fff'; }); at(1, function () { e(-17, 0, 14, 42, .13); e(17, 0, 14, 42, -.13); e(-14, 48, 6, 7); e(14, 48, 6, 7); });
    at(2, function () { e(0, 20, 27, 21); e(-14, 30, 14, 12); e(14, 30, 14, 12); e(-31, -10, 10, 14, -.4); e(-12, -29, 11, 15, -.12); e(12, -29, 11, 15, .12); e(31, -10, 10, 14, .4); }); at(3, function () { e(0, 22, 20, 17); e(-25, -4, 9, 14, -.35); e(-10, -24, 9, 14, -.1); e(10, -24, 9, 14, .1); e(25, -4, 9, 14, .35); claw(-30, -20, 14); claw(-11, -41, 14); claw(11, -41, 14); claw(30, -20, 14); });
    at(4, function () { e(0, 20, 36, 22); e(0, 36, 24, 16); for (var i = -2; i <= 2; i++) { e(i * 16, -14 - (2 - Math.abs(i)) * 5, 8, 10); claw(i * 17, -30 - (2 - Math.abs(i)) * 6, 16); } }); at(5, function () { e(0, 6, 46, 48); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 5; for (var i = -1; i <= 1; i++) { x.beginPath(); x.ellipse(i * 24, -34 + Math.abs(i) * 8, 13, 10, 0, 0, 3.14); x.stroke(); } x.beginPath(); x.moveTo(-24, 20); x.quadraticCurveTo(0, 8, 24, 20); x.stroke(); x.globalCompositeOperation = 'source-over'; });
    at(6, function () { x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 13; [[0, -48], [-32, -28], [32, -28], [0, 40]].forEach(function (p) { x.beginPath(); x.moveTo(0, 12); x.lineTo(p[0], p[1]); x.stroke(); }); }); at(7, function () { e(0, 18, 24, 28); [[-22, -20, -.25], [-7, -32, -.05], [9, -32, .1], [24, -22, .3]].forEach(function (p) { e(p[0], p[1], 8, 21, p[2]); }); e(-34, 14, 8, 18, -.8); }); at(8, function () { e(0, 18, 22, 24); [[-26, -8, -.6], [-9, -20, -.15], [9, -20, .15], [26, -8, .6]].forEach(function (p) { e(p[0], p[1], 6.5, 17, p[2]); claw(p[0] * 1.15, p[1] - 14, 16); }); });
    /* podrážky s rôznym vzorom */
    function boot(i, pat) { at(i, function () { x.beginPath(); x.ellipse(0, -20, 23, 36, 0, 0, 7); x.fill(); x.beginPath(); x.rect(-15, 0, 30, 24); x.fill(); x.beginPath(); x.ellipse(0, 40, 18, 17, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 6; x.strokeStyle = '#fff'; pat(); x.fillRect(-30, 18, 60, 5); x.globalCompositeOperation = 'source-over'; }); }
    function ln(p) { x.beginPath(); p.forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke(); }
    boot(9, function () { for (var y = -46; y < 56; y += 13) ln([[-24, y], [24, y]]); }); boot(10, function () { [[-9, -40], [9, -40], [-11, -22], [11, -22], [-9, -4], [9, -4], [0, 36], [0, 49], [0, -31]].forEach(function (p) { e(p[0], p[1], 6, 6); }); });
    boot(11, function () { x.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? 8 : 19, a = i * .628 - 1.57; x.lineTo(Math.cos(a) * r, -20 + Math.sin(a) * r); } x.fill(); e(0, 40, 8, 8); }); boot(12, function () { for (var y = -44; y < 56; y += 17) { x.beginPath(); for (var a = -26; a <= 26; a += 3) x.lineTo(a, y + S(a * .28) * 5); x.stroke(); } });
    boot(13, function () { [[-9, -36], [9, -20], [-9, -4], [0, 41]].forEach(function (p) { ln([[p[0] - 8, p[1] - 8], [p[0] + 8, p[1] + 8]]); ln([[p[0] + 8, p[1] - 8], [p[0] - 8, p[1] + 8]]); }); }); at(14, function () { e(-16, -26, 9, 20); e(16, -26, 9, 20); e(-5, 16, 7, 10); e(6, 38, 7, 10); });
    return c;
  }
  P.ftIcon = (function () { var c = {}; return function (k) { var i = typeof k === 'number' ? k : FT[k]; if (c[i]) return c[i]; var a = document.createElement('canvas'); a.width = a.height = 128; var x = a.getContext('2d'); x.drawImage(fcanvas(), (i % FC) * 128, (i / FC | 0) * 128, 128, 128, 0, 0, 128, 128); return c[i] = a.toDataURL(); }; })();
  function prints(L, k, big) { // pás odtlačkov pozdĺž bodov [x,z]
    if (!ftx) { ftx = new T.CanvasTexture(fcanvas()); ftx.generateMipmaps = true; ftx.minFilter = T.LinearMipmapLinearFilter; } var i, bt = typeof k === 'number', c = bt ? k : FT[k], u0 = (c % FC) / FC, v0 = 1 - ((c / FC | 0) + 1) / FC, o = P.SP[k], sz = big || (bt ? .33 : C(o.h * .42, .4, .95) / 2 * 1.15), ga = big ? 0 : bt ? .2 : Math.max(.16, o.r[0] * .55), p = [], u = [], ix = [], n = 0; for (i = 1; i < L.length; i++) { var a = L[i - 1], b = L[i], yw = Math.atan2(b[0] - a[0], b[1] - a[1]), s = S(yw), q = K(yw), sd = i % 2 ? 1 : -1, x = b[0] + q * ga * sd, z = b[1] - s * ga * sd; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (m) { var lx = -m[0] * sz, lz = m[1] * sz, X = x + q * lx + s * lz, Z = z - s * lx + q * lz; p.push(X, W.H(X, Z) + .06, Z); u.push(u0 + (m[0] * .5 + .5) / FC, v0 + (m[1] * .5 + .5) / FC); }); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); var m = new T.Mesh(g, new T.MeshBasicMaterial({ map: ftx, color: W.ctx().snow ? 0x5a7090 : 0x2a1408, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 1; W.scene.add(m); return m;
  }
  P.FTN = FTN; P.prints = prints;
  P.pathTo = pathTo; function pathTo(a, b, r, wig) { var dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.round(L / 1.15), p = [], w1 = (r() < .5 ? -1 : 1) * r.range(.5, 1) * wig, w2 = (r() - .5) * wig * 1.4; for (var i = 0; i <= n; i++) { var t = i / n, o = S(t * PI) * w1 + S(t * PI * 2) * w2 + S(t * PI * 3) * w2 * .4; p.push([a[0] + dx * t - dz / L * o, a[1] + dz * t + dx / L * o]); } return p; }
  /* ---------- ochranár pešo so psom (alebo samotný pes) ---------- */
  P.Foot = function (x, z, yaw, dogOnly) {
    this.foot = 1; this.dg = !!dogOnly; this.man = P.hero(); W.scene.add(this.man.o); this.man.o.visible = !dogOnly; this.dog = new P.Animal('pes' + P.me().dog); W.scene.add(this.dog.o); this.vm = dogOnly ? 7.5 : 5.2; this.v = this.turn = 0; this.tr = null; this.st = 0; this.dt = null; this.place(x, z, yaw || 0);
  };
  P.Foot.prototype = {
    fx: function () { return S(this.yaw); }, fz: function () { return K(this.yaw); },
    place: function (x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.v = 0; this.y = W.floor(x, z); this.dog.place(x + K(yaw) * 1.1 * (this.dg ? 0 : 1), z - S(yaw) * 1.1 * (this.dg ? 0 : 1), yaw); this.sync(0); },
    drive: function (dt, sx, sy) {
      var l = Math.min(1, Math.hypot(sx, sy)), w = this.aim; if (w === undefined) { if (l > .12) w = P.wrapA(UI.camY() - Math.atan2(sx, sy)); else l = 0; } this.aim = undefined; if (l > .12) { var d = P.wrapA(w - this.yaw), m = 7 * dt; this.yaw = P.wrapA(this.yaw + C(d, -m, m) * .8); }
      var wd = W.floor(this.x, this.z) < W.WL - .1 || W.wetD(this.x, this.z) < -1.5; this.v = P.damp(this.v, l > .12 ? this.vm * (this.lim || 1) * Math.max(.3, l) * (wd ? .5 : 1) : 0, 7, dt); this.x += this.fx() * this.v * dt; this.z += this.fz() * this.v * dt; this.x = C(this.x, -455, 455); this.z = C(this.z, -455, 455);
      for (var i = 0; i < W.solids.length; i++) { var q = W.solids[i], dx = this.x - q.x, dz = this.z - q.z, r = q.r + .35; if (Math.abs(dx) > r || Math.abs(dz) > r) continue; d = Math.hypot(dx, dz); if (d < r && d > .001) { this.x += dx / d * (r - d); this.z += dz / d * (r - d); } }
    },
    sync: function (dt) {
      var g = W.floor(this.x, this.z), m = this.man, a = this.dog; this.y = dt ? P.damp(this.y, g, 18, dt) : g; if (this.dg) { a.pose = 'stoj'; a.x = this.x; a.z = this.z; a.yaw = this.yaw; a.v = this.v; a.sync(); if (dt) a.update(dt); return; }
      m.x = this.x; m.z = this.z; m.yaw = this.yaw; m.o.position.set(this.x, this.y, this.z); m.o.rotation.y = this.yaw; m.v = this.v; if (this.pose) m.pose = this.pose; if (!dt) return; m.update(dt); if (this.v > .5 && (this.st -= dt * this.v) < 0) { this.st = 1.5; P.A.step(.14 + this.v * .02); }
      /* pes: pri nohe, alebo beží na určené miesto */
      var t = this.dogT, x = t ? t.x : this.x + K(this.yaw) * 1.25 - S(this.yaw) * .4, z = t ? t.z : this.z - S(this.yaw) * 1.25 - K(this.yaw) * .4, e = Math.hypot(x - a.x, z - a.z); if (e > 26 && !t) { a.x = this.x - this.fx() * 9; a.z = this.z - this.fz() * 9; } if (e > (t ? .7 : .9)) { this.sit = 0; a.pose = 'stoj'; a.go(x, z, C(e * 2.1, 1, Math.max(6.5, this.v + 2.5)), dt, 7); a.y = W.floor(a.x, a.z); a.o.position.y = a.y; } else { a.stop(dt); this.sit = (this.sit || 0) + dt; if (this.sit > .5) a.pose = 'sedi'; } a.update(dt);
    },
    bark: function () { P.A.animal('haf', .8); }, kill: function () { this.man.kill(); this.dog.kill(); }
  };
  M.foot = function (x, z, yaw, dg) { if (M.H) { if (!M.H.foot && !dg) M.park(M.H.x, M.H.z, M.H.yaw); M.H.kill(); } M.H = new P.Foot(x, z, yaw, dg); W.stream(x, z, 1); return M.H; };
  M.park = function (x, z, yaw) { var c = P.mkCar(); c.snd = false; c.hero = 0; c.man.o.visible = false; c.place(x, z, yaw); c.sync(0); M.ex.push(c); W.statics.push({ x: x, z: z, r: 1.9 }); return c; };
  M.aim = function (au, x, z, sp) { var H = M.H; H.aim = Math.atan2(x - H.x, z - H.z); au.sx = 0; au.sy = sp || 1; };
  /* smer od čistinky k ceste */
  M.away = function (p) { return Math.atan2(W.roadX(p.z) - p.x, .01); };
  M.smooth = function (s, c, X, Y, Z, x, y, z, dt, k) { var f = M.newC !== s ? 1 : 1 - Math.exp(-(k || 4) * dt); M.newC = s; c.position.lerp(tv.set(X, Y, Z), f); s.c.lerp(tv.set(x, y, z), f); c.up.set(0, 1, 0); c.lookAt(s.c); }; var tv = new T.Vector3();
  /* pytliak vzdáva sa */
  M.surrender = function (m) { m.pose = 'ruky'; m.v = 0; m.done = 1; M.spark(m.x, W.H(m.x, m.z) + 2.3, m.z, 14, 0xffd040, 5); };
  M.unstick = function (x, z, r) { for (var k = 0; k < 6; k++) for (var i = 0; i < W.solids.length; i++) { var q = W.solids[i], d = Math.hypot(x - q.x, z - q.z); if (d < q.r + r) { var a = d > .01 ? Math.atan2(x - q.x, z - q.z) : 1; x = q.x + S(a) * (q.r + r + .1); z = q.z + K(a) * (q.r + r + .1); } } return [x, z]; };
})();
