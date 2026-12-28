'use strict';
/* ===== Veľká farma – priebeh úloh, generátor zákaziek, vlastné polia ===== */
(function () {
  var W = P.W, M = P.M, ST = P.ST, C = P.clamp, T = THREE; function ez() { return P.easy(); }
  P.lvXp = function (l) { return Math.round(70 * Math.pow(l - 1, 1.5)); };
  P.level = function (o) { var x = (o || P.me()).xp, l = 1; while (P.lvXp(l + 1) <= x) l++; return l; };
  M.praise = function () { return ['Výborne!', 'Skvelá práca!', 'Paráda!', 'To je ono!', 'Super!', 'Si šikovný!', 'Bomba!'][Math.random() * 7 | 0]; };
  M.bonus = function (n) { M.coins += n; P.UI.coin && P.UI.coin(M.coins); };
  M.useV = function (kind, tool) {
    var V = M.V, id = P.me().tr; if (!kind) { if (V) V.kill(); M.V = null; return; } var w = ez() ? Math.max(5.6, P.toolW()) : P.toolW(), kw = kind === 'kombajn' ? w + .8 : tool === 'postrek' ? w + 4.5 : tool === 'kosacka' || tool === 'radlica' ? w + .3 : w; if (V && V.kind === kind && V.sid === id) { V.setTool(tool, kw); V.toolW = kw; V.onHit = null; V.augOut = false; return; }
    if (V) V.kill(); V = M.V = new P.Veh({ kind: kind, sp: P.spec(id), tool: tool, w: kw, col: P.me().paint[id], who: P.who }); V.sid = id; var u = P.me().up; V.vm *= 1 + Math.min(.4, u.motor * .035); if (ez()) V.vm = Math.min(V.vm, 12); };
  M.clear = function () { M.veh.forEach(function (v) { v.kill(); }); M.veh = []; M.obj.slice().forEach(M.rem); M.obj = []; M.grp.forEach(function (g) { g.kill(); }); M.grp = []; M.flock = []; M.muds = []; W.extra = []; };
  M.muds = []; M.flock = []; M.coins = 0; M.V = null;
  M.stop = function () { M.clear(); if (M.V) { M.V.kill(); M.V = null; } M.on = false; M.s = null; M.bales = null; W.act = null; W.U.uAct.value.set(999, 999); };
  /* spustí prípravu sveta; o zvyšok sa stará M.go() po načítaní */
  M.load = function (m) { M.stop(); M.m = m; W.reset(m.ctx); W.env(m.tod, m.wx); var f = m.at || [0, 0], p = W.at(f[0], f[1], 60, 20); W.stream(p.x, p.z, 1); M.p0 = p; };
  M.go = function () { M.on = true; M.i = -1; M.qs = []; M.coins = 0; M.t0 = P.U.time.value; M.next(); };
  M.next = function () { M.i++; if (M.i >= M.m.steps.length) { M.on = false; M.done(); return; } var st = M.m.steps[M.i], keep = M.bales; if (M.i) { P.UI.fade(); M.clear(); if (st[0] !== 'baliky') keep = null; else if (keep) keep.forEach(function (b) { W.scene.add(b.m); }); } if (st[0] === 'baliky' && keep) M.bales = keep.map(function (b) { return M.bale(b.x, b.z, b.m.rotation.y); }); else M.bales = null;
    var s = M.s = { type: st[0], time: 0, q: function () { return 1; }, goal: function () { return ''; }, auto: function (au) { au.sx = au.sy = 0; }, tgt: null, act: null, mul: 1 }; s.ic = ST[st[0]].ic; ST[st[0]].init(s, st[1] || {}); var V = M.V; if (V) { W.stream(V.x, V.z, 1); V.visual(1); } P.UI.stage(M.i, M.m.steps); if (s.say) P.say(s.say); };
  M.update = function (dt, sx, sy) {
    var s = M.s, V = M.V; if (!s) return; s.time += dt; s.gas = sy; if (V) { V.drive(dt, sx, sy, s.mul * M.mudF(V)); if (V.bump && s.type !== 'odvoz') { P.A.thud(Math.min(1, V.bump * .12)); V.bump = 0; } else if (V.bump) P.A.thud(1); var d = Math.hypot(V.x - M.p0.x, V.z - M.p0.z); if (d > 900) { V.x -= (V.x - M.p0.x) * .01; V.z -= (V.z - M.p0.z) * .01; } }
    var fin = s.tick(dt); if (V && M.V === V) V.visual(dt); M.flock.forEach(function (b) { b.tick(dt); }); if (fin) { M.qs.push(ez() ? 1 : C(s.q(), 0, 1)); P.A.good(); if (M.i < M.m.steps.length - 1) M.bonus(5); M.next(); }
  };

  /* ---------- typy zákaziek ---------- */
  var WHO = { nizina: ['ujovi Janovi', 'tete Anke', 'dedkovi Ferovi', 'babke Marke', 'susedovi Petrovi', 'tete Zuzke'], podhorie: ['bačovi Ondrovi', 'ujovi Matejovi', 'tete Hanke'], toskansko: ['farmárovi Luigimu', 'pani Rosette'], sever: ['farmárke Astrid', 'farmárovi Larsovi'], preria: ['farmárovi Billovi', 'farmárke Mary'], azia: ['farmárke Mei', 'farmárovi Kenovi'], savana: ['farmárovi Kofimu', 'farmárke Amare'] };
  var CARGO = [{ tool: 'vlecka', e: '🍅', col: 0xd83020, a: 'paradajky', d: 'trh' }, { tool: 'cisterna', e: '🥛', col: 0xffffff, a: 'mlieko', d: 'mliekaren' }, { tool: 'vlecka', e: '🥔', col: 0xb08a4a, a: 'zemiaky', d: 'trh' }, { tool: 'vlecka', e: '🌾', col: 0xd8a838, a: 'zrno', d: 'mlyn' }, { tool: 'zvieratnik', e: '🐑', col: 0xf4f0e8, a: 'ovečky', d: 'silo', soft: 1 }, { tool: 'vlecka', e: '🍎', col: 0xd82a1c, a: 'jablká', d: 'trh' }, { tool: 'vlecka', e: '🎃', col: 0xe8781a, a: 'tekvice', d: 'trh' }];
  var WH = { trh: 'na trh', mliekaren: 'do mliekarne', mlyn: 'do mlyna', silo: 'na družstvo' }; P.CARGO = CARGO;
  /* f: sezóny 0 jar 1 leto 2 jeseň 3 zima; h: hromadenie krokov */
  var TY = P.TY = {
    orba: { e: '🚜', n: 'Oranie a sejba', lv: 1, f: [0, 2], w: 3 }, zatva: { e: '🌾', n: 'Žatva', lv: 1, f: [1, 2], w: 4 }, seno: { e: '🌿', n: 'Seno', lv: 1, f: [0, 1], w: 3 }, postrek: { e: '💧', n: 'Bodliaky', lv: 2, f: [0, 1], w: 2 },
    stado: { e: '🐑', n: 'Zaženieme stádo', lv: 1, f: [0, 1, 2, 3], w: 3 }, dojenie: { e: '🥛', n: 'Dojenie', lv: 1, f: [0, 1, 2, 3], w: 2 }, strihanie: { e: '✂️', n: 'Strihanie oviec', lv: 1, f: [0, 1], w: 2 }, jablka: { e: '🍎', n: 'Zber ovocia', lv: 1, f: [1, 2], w: 2 }, odvoz: { e: '🛣️', n: 'Odvoz nákladu', lv: 1, f: [0, 1, 2, 3], w: 3 }, krmenie: { e: '🥕', n: 'Kŕmenie', lv: 2, f: [0, 1, 2, 3], w: 2 },
    preteky: { e: '🏁', n: 'Preteky traktorov', lv: 2, f: [0, 1, 2, 3], w: 2 }, sneh: { e: '❄️', n: 'Odpratávanie snehu', lv: 1, f: [3], w: 5 }, hladanie: { e: '🔎', n: 'Stratené zvieratko', lv: 3, f: [0, 1, 2, 3], w: 2 }, liska: { e: '🦊', n: 'Nočná stráž', lv: 3, f: [0, 1, 2, 3], w: 2 }, tahanie: { e: '🪢', n: 'Uviaznuté auto', lv: 2, f: [0, 1, 2, 3], w: 2 }, burka: { e: '⛈️', n: 'Žatva pred búrkou', lv: 4, f: [1, 2], w: 2 }, sutaz: { e: '🏆', n: 'Súťaž farmárov', lv: 4, f: [0, 1, 2], w: 2 }, poziar: { e: '🔥', n: 'Pole horí!', lv: 5, f: [1, 2], w: 2 }
  };
  function area(l, k) { var w = ez() ? Math.max(5.6, P.toolW()) : P.toolW(), t = ez() ? 26 : Math.min(110, 46 + l * 3.4); return C(w * 4.1 * t * (k || 1), 620, 7400); }
  /* kroky pre jeden typ; r náhoda, l úroveň, c kontext, p pozemok poľa */
  function steps(ty, r, l, c, p) {
    var B = P.BIO[c.bio], sd = r.int(1, 1e6), e = ez(), pi = p[0], pj = p[1], f = { i: pi, j: pj, seed: sd, fid: sd, area: area(l), shape: e ? 0 : l < 2 ? r.pick([0, 1]) : r.int(0, 5) }, crop = r.pick(B.crops), L = [], an;
    if (!e) { if (l > 2 && r() < .5) f.rocks = r.int(1, Math.min(6, 1 + (l >> 1))); if (l > 3 && r() < .35) f.muds = [[20 + r() * 60, 20 + r() * 34, 5 + r() * 3]]; } function A(o) { var q = {}; for (var k in f) q[k] = f[k]; for (k in o) q[k] = o[k]; return q; }
    function dest(d) { var q = r.pick([[2, 1], [-2, 1], [2, -2], [-2, -1], [3, 0], [-3, 1], [1, 2]]); if (q[0] === pi && q[1] === pj) q = [-2, 2]; c.set[q.join()] = { k: 'v', sp: 'dest', d: d }; return q; }
    function haul(from, ca) { return ['odvoz', { from: from, to: dest(ca.d), cargo: ca, where: WH[ca.d], seed: sd, traffic: e ? 1 : Math.min(7, 1 + (l >> 1)), cross: r() < .55 ? { k: r.pick(['krava', 'ovca', 'hus', 'sliepka']), n: r.int(3, 7) } : null }]; }
    if (ty === 'orba') { L.push(['orba', A({ crop: crop })]); L.push(['sejba', A({ crop: crop, crows: e || l < 3 ? 0 : r.int(0, Math.min(4, l >> 1)) })]); }
    else if (ty === 'zatva') { f.area = area(l, 1.25); L.push(['zatva', A({ crop: crop, tanks: C(2 + l * .1, 2, 4), cart: r.int(0, 8) })]); if (r() < .6 || p.own) { var k = P.CROPS[crop]; L.push(haul(p, { tool: 'vlecka', e: k.e, col: k.far, a: k.a, d: crop === 0 || crop === 9 ? 'mlyn' : crop < 4 ? 'silo' : 'trh' })); } }
    else if (ty === 'burka') { f.area = area(l, 1.1); L.push(['zatva', A({ crop: crop, tanks: 2.2, rain: Math.round(f.area / (P.toolW() * 3.3) + 14 - Math.min(10, l * .5)), cart: r.int(0, 8) })]); c.wx = 'oblacno'; }
    else if (ty === 'sutaz') { an = { id: r.int(0, 9), w: 1, sp: C(.5 + l * .022, .5, 1.05) }; f.area = area(l, 1.7); f.rocks = 0; f.muds = null; if (r() < .5 && c.sea !== 1) L.push(['orba', A({ crop: crop, rival: an })]); else L.push(['zatva', A({ crop: crop, rival: an, tanks: 2, cart: 3 })]); }
    else if (ty === 'seno') { an = r.int(4, Math.min(10, 4 + (l >> 1))); L.push(['kosenie', A({ fawns: r.int(e ? 1 : 0, Math.min(4, 1 + (l >> 2))) })]); L.push(['lis', A({ nb: an, shape: f.shape })]); if (r() < .75) L.push(['baliky', A({ nb: an })]); }
    else if (ty === 'postrek') L.push(['postrek', A({ crop: crop, area: area(l, 2.2), weeds: r.int(4, Math.min(14, 5 + l)), rocks: 0 })]);
    else if (ty === 'stado') L.push(['stado', { i: pi, j: pj, seed: sd, an: r.pick(l < 3 ? ['ovca', 'krava', 'hus'] : ['ovca', 'krava', 'hus', 'koza', 'kon', 'prasa']), n: e ? 5 : Math.min(24, 6 + l), spread: Math.min(3, 1.4 + l * .1) }]);
    else if (ty === 'dojenie') { L.push(['dojenie', { an: r.pick(['krava', 'krava', 'koza']), n: e ? 16 : Math.min(60, 22 + l * 2) }]); if (r() < .6) L.push(haul([0, 0], CARGO[1])); }
    else if (ty === 'strihanie') L.push(['strihanie', { n: e ? 2 : Math.min(8, 3 + (l >> 2)), seed: sd }]);
    else if (ty === 'jablka') { L.push(['jablka', { n: e ? 10 : Math.min(60, 18 + l * 2), lv: l }]); if (r() < .5) L.push(haul([0, 0], CARGO[5])); }
    else if (ty === 'odvoz') L.push(haul([0, 0], r.pick(CARGO)));
    else if (ty === 'krmenie') L.push(['krmenie', { i: pi, j: pj, seed: sd, nf: e ? 2 : l < 6 ? 3 : 4, np: e ? 3 : l < 5 ? 4 : 5, n: e ? 4 : Math.min(16, 5 + (l >> 1)), mx: l < 5 ? 1 : l < 14 ? 2 : 3, pat: Math.max(34, 62 - l) }]);
    else if (ty === 'preteky') { for (var q = -2; q <= 2; q++) for (var z = -4; z < 0; z++) c.set[q + ',' + z] = r() < .5 ? { k: 'm' } : { k: 'f', c: 0, st: r.int(0, 1), g: 0 }; L.push(['preteky', { seed: sd, gates: e ? 7 : Math.min(22, 8 + (l >> 1)), laps: l > 6 && r() < .5 ? 2 : 1, riv: e ? 2 : Math.min(6, 2 + (l >> 2)), lv: l, pace: e ? .6 : C(.76 + l * .016, .76, 1.08), mud: l > 3 ? r.int(1, 3) : 0, quad: r() < .35 }]); }
    else if (ty === 'sneh') L.push(['sneh', A({ area: area(l, 1.5), cars: e ? 2 : Math.min(9, 3 + (l >> 1)), rocks: 0 })]);
    else if (ty === 'hladanie') L.push(['hladanie', { seed: sd, an: r.pick(['ovca', 'krava', 'koza', 'pes', 'kon']), n: e ? 1 : Math.min(5, 1 + (l >> 2)), far: Math.min(160, l * 9) }]);
    else if (ty === 'liska') { L.push(['liska', { i: pi, j: pj, n: e ? 3 : Math.min(24, 5 + l), max: Math.min(5, 1 + (l >> 2)), sp: Math.min(3.2, l * .12) }]); c.tod = 'noc'; }
    else if (ty === 'tahanie') { L.push(['tahanie', { i: pi, j: pj, seed: sd, lv: l, car: r() < .35 ? 'traktor' : 'auto' }]); if (r() < .6) c.wx = c.snow ? 'sneh' : 'dazd'; }
    else if (ty === 'poziar') L.push(['poziar', { i: pi, j: pj, seed: sd, fid: sd, crop: r.pick([0, 3]), lv: l }]);
    return L;
  }
  P.home = function () { return P.easy() ? { bio: 1, seed: 4242 + P.SAVE.seed } : { bio: 0, seed: 777 + P.SAVE.seed }; };
  P.season = function () { return (Math.floor(P.me().day / 7) + 1) % 4; };
  /* vlastná farma ako svet */
  P.homeCtx = function () { var me = P.me(), h = P.home(), sea = P.season(), c = { seed: h.seed, bio: h.bio, sea: sea, snow: sea === 3, home: true, set: {} }, k; c.set['0,0'] = { k: 'y', bld: me.bld, col: 0xa03024 }; c.set['-1,0'] = { k: 'm', sp: 'zoo', bld: me.bld, tr: [] }; c.set['-1,1'] = { k: 'm', sp: 'ext', bld: me.bld, tr: null, trees: sad(me.bld.sad) }; c.set['3,1'] = { k: 'v', sp: 'dest', d: 'mlyn' }; c.set['-3,0'] = { k: 'v', sp: 'dest', d: 'trh' }; c.set['2,-2'] = { k: 'v', sp: 'dest', d: 'silo' }; for (k in me.fields) { var f = me.fields[k]; c.set[k] = { k: 'f', c: f.c, st: f.st, g: f.g }; } return c; };
  function sad(n) { var L = []; for (var i = 0; i < Math.min(20, n * 4); i++) L.push(['ovocny', 14 + (i % 5) * 10, 14 + Math.floor(i / 5) * 11, 1]); return L; }
  /* ďalšie pole na kúpu: špirála okolo dvora */
  P.nextField = function () { var c = P.homeCtx(), b = null, bd = 1e9; for (var i = -9; i < 10; i++) for (var j = -9; j < 10; j++) { if (c.set[i + ',' + j]) continue; var d = Math.hypot((i - .3) * 1.2, j) + (j < 0 ? .3 : 0); if (d < bd) { bd = d; b = i + ',' + j; } } return b; };
  function wxOf(r, sea, snow) { return snow ? r.weighted({ jasno: 3, sneh: 3, oblacno: 1 }) : r.weighted({ jasno: 5, oblacno: 2, dazd: sea === 1 ? .6 : 1.2, hmla: sea === 2 ? 1 : .3 }); }
  function pay(m, l) { m.pay = Math.round((26 + m.steps.length * 16) * (1 + l * .09) * (m.big ? 1.35 : 1) * (m.mul || 1)); m.xp = Math.round((30 + m.steps.length * 14) * (m.big ? 1.3 : 1)); return m; }
  /* cudzia zákazka */
  P.gen = function (ty, seed, big) {
    var r = P.rng(seed), l = P.level(), me = P.me(), hs = P.season(), sea = hs, t = TY[ty], bi = l < 2 ? P.home().bio : r.weighted({ 0: 3, 1: 3, 2: l > 2 ? 2 : .5, 3: l > 1 ? 2 : .5, 4: l > 3 ? 2 : .3, 5: l > 4 ? 2 : .3, 6: l > 5 ? 2 : .3 }); bi = +bi; if (t.f.indexOf(sea) < 0) { sea = r.pick(t.f); if (hs === 3) bi = r.pick([6, 5]); } if (ty === 'sneh' && (bi === 6 || bi === 2)) bi = 1; if (sea === 3 && (bi === 6 || bi === 5)) sea = 1; if (ty === 'sneh') sea = 3;
    var c = { seed: r.int(1, 1e6), bio: bi, sea: sea, snow: sea === 3 && bi !== 2, set: {} }, p = r.pick([[1, 0], [-1, 0], [1, -1], [0, 1], [-1, -1], [0, -1], [1, 1]]), m = { ty: ty, ctx: c, at: ty === 'odvoz' || ty === 'dojenie' || ty === 'strihanie' || ty === 'jablka' ? [0, 0] : p, e: t.e, n: t.n, who: r.pick(WHO[P.BIO[bi].k]), big: big }; c.set['0,0'] = { k: 'y' }; c.set[p.join()] = { k: ty === 'stado' || ty === 'krmenie' ? 'm' : 'f', c: 0, st: 0, g: 0 };
    m.steps = steps(ty, r, l, c, p); if (ty === 'stado') m.e = P.ANI[m.steps[0][1].an] || m.e; if (big) { var L = Object.keys(TY).filter(function (k) { return k !== ty && TY[k].lv <= l && TY[k].f.indexOf(sea) >= 0 && ['liska', 'sneh', 'tahanie'].indexOf(k) < 0; }), k2 = r.pick(L), p2 = [p[0], p[1] + (p[1] > 0 ? 1 : p[1] < 0 ? -1 : p[0] === 0 ? 1 : -1)]; if (p2[0] === 0 && p2[1] === 0) p2 = [1, 2]; c.set[p2.join()] = { k: 'f', c: 0, st: 0, g: 0 }; m.steps = m.steps.concat(steps(k2, r, l, c, p2)); m.e2 = TY[k2].e; m.n = 'Veľká zákazka'; }
    m.tod = c.tod || r.weighted({ den: 5, rano: 2, vecer: l > 2 ? 2 : .5, noc: l > 5 && !ez() ? .7 : 0 }); m.wx = c.wx || (ez() ? c.snow ? 'jasno' : 'jasno' : wxOf(r, sea, c.snow)); if (ez() && m.tod === 'noc' && ty !== 'liska') m.tod = 'den'; return pay(m, l);
  };
  /* práca na vlastnom poli podľa stavu */
  P.ownJob = function () {
    var me = P.me(), k, f, b = null, pr = -1; if (P.season() === 3) return null; for (k in me.fields) { f = me.fields[k]; var q = f.st === 3 ? 3 : f.st === 2 && f.weed ? 2 : f.st < 2 ? 1 : -1; if (q > pr) { pr = q; b = k; } } if (pr < 0) return null; f = me.fields[b]; var c = P.homeCtx(), r = P.rng(P.hash(me.n, me.day) + 9), l = P.level(), p = b.split(',').map(Number), sd = P.hash(p[0], p[1]) % 1e6, ar = area(l), L, cr = P.CROPS[f.c], F = { i: p[0], j: p[1], seed: sd, fid: sd, area: ar, shape: 0 }, m = { own: b, ctx: c, at: p, who: null }; function A(o) { var q = {}; for (var z in F) q[z] = F[z]; for (z in o) q[z] = o[z]; return q; }
    if (f.st === 3) { m.ty = 'zatva'; m.e = cr.e; m.n = 'Tvoja žatva'; F.area = area(l, 1.25); L = [['zatva', A({ crop: f.c, tanks: 2.4, cart: 1 })]]; var to = f.c === 0 ? [3, 1] : f.c < 4 ? [2, -2] : [-3, 0], d = f.c === 0 ? 'mlyn' : f.c < 4 ? 'silo' : 'trh'; L.push(['odvoz', { from: p, to: to, cargo: { tool: 'vlecka', e: cr.e, col: cr.far, a: cr.a }, where: WH[d], seed: me.n + 5, traffic: ez() ? 1 : Math.min(6, 1 + (l >> 1)), cross: r() < .5 ? { k: r.pick(['krava', 'ovca', 'hus']), n: 4 } : null }]); m.mul = 1.5 * cr.p; }
    else if (f.st === 2) { m.ty = 'postrek'; m.e = '💧'; m.n = 'Bodliaky na tvojom poli'; L = [['postrek', A({ crop: f.c, area: area(l, 2), weeds: Math.min(12, 4 + l) })]]; }
    else { m.ty = 'orba'; m.e = '🚜'; m.n = 'Tvoje pole'; m.pick = true; L = []; if (f.st === 0) L.push(['orba', A({ crop: 0 })]); L.push(['sejba', A({ crop: 0, crows: ez() || l < 3 ? 0 : r.int(0, 2) })]); }
    m.steps = L; m.tod = r.weighted({ den: 4, rano: 2, vecer: 1 }); m.wx = ez() ? 'jasno' : r.weighted({ jasno: 4, oblacno: 1 }); return pay(m, l);
  };
  P.setCrop = function (m, c) { m.steps.forEach(function (s) { if (s[1].crop !== undefined) s[1].crop = c; }); m.crop = c; };
  P.cropsFor = function () { var l = P.level(), n = ez() ? 5 : Math.min(9, 2 + l), L = []; for (var i = 0; i < n; i++) L.push(i); return L; };
  P.cards = function () {
    var me = P.me(), l = P.level(), sd = P.hash(me.n * 7 + 3, P.SAVE.seed + (ez() ? 5 : 0)), r = P.rng(sd), sea = P.season(), o = P.ownJob(), L = o ? [o] : [], last = me.last || [], w = {}, k; if (me.n === 0 && !o) L = []; for (k in TY) if ((TY[k].lv <= l || ez() && ['burka', 'sutaz', 'poziar', 'tahanie'].indexOf(k) < 0) && last.indexOf(k) < 0 && (TY[k].f.indexOf(sea) >= 0 || sea === 3 && l > 2)) w[k] = TY[k].w * (TY[k].f.indexOf(sea) >= 0 ? 1 : .25); if (ez()) { delete w.burka; delete w.sutaz; delete w.tahanie; } if (o) delete w[o.ty];
    while (L.length < 3) { k = r.weighted(w); if (!k) break; delete w[k]; L.push(P.gen(k, r.int(1, 1e8), L.length === 2 && !ez() && l > 2 && me.n % 3 === 2)); } return L;
  };
  /* koniec dňa: mince, skúsenosti, rast polí, príjem farmy */
  var INC = P.INC = { kravy: 6, ovce: 4, sliepky: 2, prasata: 5, kone: 7, kozy: 4, sad: 5, sklenik: 8, silo: 3, turbina: 10, vcely: 4 };
  P.finish = function (m) {
    var me = P.me(), q = M.qs.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, M.qs.length), st = ez() ? 3 : q > .78 ? 3 : q > .5 ? 2 : 1, l0 = P.level(), inc = 0, k, R = { st: st }; for (k in INC) inc += INC[k] * (me.bld[k] || 0); inc = Math.round(inc * .5); R.pay = Math.round(m.pay * (.6 + st * .2)) + M.coins; R.inc = inc; me.coins += R.pay + inc; me.xp += Math.round(m.xp * (.6 + st * .2)); me.stars = (me.stars || 0) + st; me.n++; me.day++; me.cnt[m.ty] = (me.cnt[m.ty] || 0) + 1; me.last = [m.ty].concat(me.last || []).slice(0, 3);
    if (m.own) { var f = me.fields[m.own]; if (f) { if (m.ty === 'zatva') { f.st = 0; f.g = 0; } else if (m.ty === 'postrek') f.weed = false; else { f.st = 2; f.g = .12; f.c = m.crop || 0; f.new = 1; } } } if (P.season() !== 3) for (k in me.fields) { f = me.fields[k]; if (f.new) { f.new = 0; continue; } if (f.st === 2) { f.g += .3; if (!f.wd && f.g > .4 && Math.random() < .4) { f.weed = true; f.wd = 1; } if (f.g >= .98 && !f.weed) { f.g = 1; f.st = 3; f.wd = 0; } else f.g = Math.min(f.g, .96); } } R.up = P.level() > l0; R.l = P.level(); P.store(); return R;
  };
  /* voľná jazda: hľadanie podkov po vlastnej farme */
  ST.volna = { ic: '🧭', init: function (s) { M.useV('traktor', null); var V = M.V, p = W.at(0, 0, 60, 4), r = Math.random; V.place(p.x, p.z, W.yawAt(0, 0) + Math.PI); s.k = 0; function put() { var i = 0, q; do { q = W.at(Math.floor(r() * 5) - 2, Math.floor(r() * 5) - 2, 6 + r() * 108, 6 + r() * 78); } while (W.H(q.x, q.z) < -1 && i++ < 9); s.p = q; if (s.m) M.rem(s.m); s.m = M.prop(function (b) { b.add(new T.TorusGeometry(.7, .17, 8, 20, 4.6), 0xf0c040, 0, 1.6, 0, 0, 0, -.72); }, q.x, q.z, 0); if (s.b) M.rem(s.b); s.b = M.beam(q.x, q.z, 3); } put(); s.tick = function (dt) { s.m.rotation.y += dt * 2; s.tgt = M.tgt(s.p); if (M.dist(V, s.p) < 4) { s.k++; P.A.star(s.k); P.A.good(); M.bonus(3); P.me().coins += 3; P.store(); M.spark(s.p.x, W.H(s.p.x, s.p.z) + 1.5, s.p.z, 18); put(); } return false; }; s.goal = function () { return '× ' + s.k; }; s.auto = function (au) { var g = V.seek(s.p.x, s.p.z, .8); au.sx = g[0]; au.sy = g[1]; }; s.say = 'Voľná jazda! Hľadaj zlaté podkovy.'; } };
})();
