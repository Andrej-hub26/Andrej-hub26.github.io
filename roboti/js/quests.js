'use strict';
/* ===== Dielňa robotov – nekonečné misie, odmeny, hodnosti, sklad dielov ===== */
(function () {
  var M = P.M, C = P.clamp;
  P.lvXp = function (l) { return Math.round(60 * Math.pow(l - 1, 1.5)); };
  P.level = function (o) { var x = (o || P.me()).xp, l = 1; while (P.lvXp(l + 1) <= x) l++; return l; };
  var RK = ['Učeň', 'Mechanik', 'Montér', 'Konštruktér', 'Inžinier', 'Vynálezca', 'Majster robotov', 'Profesor', 'Génius'];
  P.rank = function (l) { var i = Math.floor((l - 1) / 2); return i < RK.length ? RK[i] : 'Legenda ' + (i - RK.length + 2); };

  /* ---------- sklad a roboti ---------- */
  P.addPart = function (p) { var me = P.me(); p.id = me.uid++; me.inv.push(p); me.met[p.s + p.k] = 1; return p; };
  P.setup = function () {
    var me = P.me(), r, ez = P.easy(); if (me.inv) return; me.inv = []; function a(s, k, v, rr) { return P.addPart(P.mkPart(s, k, 1, v, rr || 0)).id; }
    var b = { nm: ez ? 'Bzučko' : 'Skrutko', p: ez ? { c1: 2, c2: 5, g: 0, t: 0 } : { c1: 0, c2: 9, g: 0, t: 0 }, leg: a('leg', ez ? 'kolesa' : 'nohy', 3), body: a('body', ez ? 'gula' : 'kocka', 4), head: null, armL: null, armR: null, back: null }; a('head', ez ? 'oci' : 'tv', 5); a('arm', 'klad', 3); a('arm', ez ? 'magnet' : 'ruka', 2); a('back', ez ? 'vrtula' : 'bat', 2);
    a('arm', 'voda', 4); a('arm', 'pila', 5); a('leg', 'pasy', 6); a('head', 'kupola', 3); a('body', 'sud', 7); if (ez) for (var s in P.K) for (var k in P.K[s]) if (!me.met[s + k]) a(s, k, 9, 0); me.bots = [b]; me.cur = 0; P.store();
  };
  P.part = function (id) { return P.me().inv.find(function (p) { return p.id === id; }) || null; };
  P.spec = function (b) { b = b || P.me().bots[P.me().cur]; var o = { p: b.p }; P.SL.forEach(function (s) { o[s] = b[s] ? P.part(b[s]) : null; }); if (!o.leg) o.leg = P.mkPart('leg', 'nohy'); if (!o.body) o.body = P.mkPart('body', 'kocka'); return o; };
  P.used = function (id) { return P.me().bots.some(function (b) { return P.SL.some(function (s) { return b[s] === id; }); }); };
  P.price = function (p) { return Math.round(38 * Math.pow(1.22, p.l - 1) * (1 + .7 * (p.r || 0)) / 5) * 5; };
  P.upCost = function (p) { return Math.round(16 * Math.pow(1.26, p.l) * (1 + .3 * (p.r || 0)) / 5) * 5; };
  P.sell = function (p) { return Math.round(P.price(p) * .3 / 5) * 5 || 5; };
  P.offer = function () { var me = P.me(), r = P.rng(P.hash(me.n * 7 + 3, me.uid * 0 + 11)), L = P.level(), o = [], s = ['arm', 'leg', 'body', 'head', 'back', 'arm']; for (var i = 0; i < 6; i++) { var p = P.genPart(r, L + 1, s[i]); p.key = me.n + '-' + i; if ((me.sold || []).indexOf(p.key) < 0) o.push(p); } return o; };
  /* ktorý nástroj treba: vráti druhy ramien */
  P.fits = function (k, need) { return need.indexOf(k) >= 0; };

  /* ---------- misie ---------- */
  var TY = P.TY = {
    draha: [1, '🏁', 'Prekážková dráha', 24], zavaly: [1, '🪨', 'Zavalená cesta', 26], zachrana: [1, '🤖', 'Stratení robotíci', 30], poziar: [1, '🔥', 'Požiar', 28], naklad: [1, '🧊', 'Energetické kocky', 28], duel: [1, '🥊', 'Súboj robotov', 32],
    programy: [2, '🧭', 'Programátor', 30], vypadok: [2, '💡', 'Výpadok prúdu', 28], drony: [2, '🛸', 'Zbláznené stroje', 32], rival: [2, '🏎️', 'Preteky s dronom', 30], pamat: [3, '🎵', 'Tajný kód', 28],
    turnaj: [3, '🏆', 'Veľký turnaj', 90, 1], boss: [4, '👹', 'Obrí robot', 95, 1], expedicia: [4, '🚀', 'Veľká expedícia', 100, 1], evakuacia: [5, '🚨', 'Evakuácia', 95, 1], pevnost: [6, '🏰', 'Pevnosť strojov', 110, 1]
  };
  var OB = { beh: 1, medz: 1, laser: 1, lisy: 2, plos: 2, pas: 3, kyv: 4 };
  P.gen = function (ty, seed) {
    var L = P.level(), ez = P.easy(), r = P.rng(P.hash(seed, 77)), q = TY[ty], m = { ty: ty, e: q[1], n: q[2], seed: seed % 99991 + 1, lvl: ez ? 1 : L, pay: Math.round(q[3] * (1 + L * .07)), xp: q[4] ? 60 : 26, big: q[4], steps: [] }, S = m.steps, last = '', mt = null; m.bio = r.int(0, Math.min(6, ez ? 6 : 1 + L)); if (ez) m.bio = r.pick([0, 2, 4, 6]); m.night = !ez && r() < .22;
    function ob(n) { var ks = Object.keys(OB).filter(function (k) { return OB[k] <= (ez ? 1 : L); }); for (var i = 0; i < n; i++) { var k; do k = r.pick(ks); while (k === last && ks.length > 1); last = k; S.push([k, {}]); } } function add(k, o) { S.push([k, o || {}]); last = k; } function mat() { return mt = mt || r.pick(L > 3 ? ['skala', 'debny', 'kov', 'lad'] : ['skala', 'debny']); }
    var mo = Math.min(3, Math.floor(L / 6));
    ({ draha: function () { ob((ez ? 3 : 4) + mo); }, rival: function () { ob((ez ? 3 : 5) + mo); m.rival = 1; m.say = 'Predbehni dron! Pripraviť, pozor, štart!'; },
      zavaly: function () { add('stena', { mt: mat(), n: ez ? 1 : 2 }); ob(1); add('stena', { mt: mt, n: 1 }); ob(1); m.need = P.MT[mt][2]; }, zachrana: function () { ob(1); add('zachr', { mt: mat() }); ob(1); add('zachr', { mt: mt }); if (!ez) { ob(1); add('zachr', { mt: mt }); } m.need = P.MT[mt][2]; }, poziar: function () { ob(1); add('ohen'); ob(1); add('ohen'); m.need = ['voda']; },
      naklad: function () { add('kocky'); ob(ez ? 1 : 2); add('kocky'); }, programy: function () { add('prog'); ob(1); add('prog'); }, vypadok: function () { ob(1); add('okruh'); ob(1); add('okruh'); m.night = !ez; }, pamat: function () { add('pamat'); ob(1); add('pamat'); }, drony: function () { ob(1); add('drony'); ob(1); add('drony'); if (mo) add('drony', { more: 1 }); }, duel: function () { add('arena', { n: 1 }); },
      turnaj: function () { add('arena', { n: ez ? 2 : 3 }); }, boss: function () { ob(ez ? 1 : 2); add('boss'); }, expedicia: function () { var A = ['kocky', 'okruh', 'prog', 'zachr', 'drony', 'pamat', 'stena', 'ohen']; for (var i = 0; i < (ez ? 3 : 4); i++) { ob(1); var k = A.splice(r() * A.length | 0, 1)[0]; add(k, k === 'zachr' || k === 'stena' ? { mt: mat() } : {}); if (k === 'ohen') m.need = ['voda']; } if (!m.need && mt) m.need = P.MT[mt][2]; }, evakuacia: function () { add('ohen'); add('zachr', { mt: mat() }); ob(1); add('ohen'); add('zachr', { mt: mt }); m.need = ['voda']; }, pevnost: function () { ob(1); add('drony'); add('okruh'); ob(1); add('drony', { more: 1 }); add('arena', { n: 1, k: 1.2 }); } })[ty](); add('koniec'); if (ty === 'poziar' || ty === 'evakuacia') { if (!ez && r() < .5) m.bio = 1; } return m;
  };
  P.cards = function () { var me = P.me(), L = P.level(), r = P.rng(P.hash(me.n * 3 + 1, P.easy() ? 5 : 9)), ks = Object.keys(TY).filter(function (k) { return TY[k][0] <= (P.easy() ? 9 : L) && !TY[k][4] && (!P.easy() || !/rival|pamat/.test(k)); }), bg = Object.keys(TY).filter(function (k) { return TY[k][0] <= (P.easy() ? 9 : L) && TY[k][4]; }), o = [], ls = me.last || []; while (o.length < 3) { var A = ks; if (o.length === 2 && bg.length && (P.easy() ? r() < .3 : r() < .75)) A = bg; var B = A.filter(function (k) { return ls.indexOf(k) < 0 && !o.some(function (m) { return m.ty === k; }); }); if (!B.length) B = A.filter(function (k) { return !o.some(function (m) { return m.ty === k; }); }); if (!B.length) B = ks; o.push(P.gen(r.pick(B), P.hash(me.n * 11 + o.length, P.SAVE.seed + (P.easy() ? 5 : 0)))); } if (me.n === 0 && !P.easy()) { o[0] = P.gen('draha', 4242); o[1] = P.gen('zachrana', 777); o[2] = P.gen('duel', 31); } return o; };
  /* koniec misie */
  P.finish = function (m) {
    var me = P.me(), st = M.stars(), ez = P.easy(), l0 = P.level(), bonus = m.right ? Math.round(m.pay * .3) : 0, pay = Math.round(m.pay * (.55 + st * .15)) + M.coin + bonus, r = P.rng(P.hash(m.seed, me.n + 5)), res = { st: st, pay: pay, bonus: bonus }; if (!ez) me.coins += pay; me.xp += Math.round(m.xp * (.6 + st * .2)); me.n++; me.last = [m.ty].concat(me.last || []).slice(0, 4); M.saved.forEach(function (s) { me.mini.push(s); }); if (me.mini.length > 400) me.mini = me.mini.slice(-400); M.beat.forEach(function (b) { me.riv.unshift({ n: b[0], s: b[1] }); }); me.riv = me.riv.slice(0, 60);
    var l = P.level(); res.l = l; res.up = l > l0; res.loot = [0, 1, 2].map(function () { return P.genPart(r, l + (m.big ? 2 : 0)); }); if (m.big) res.loot.forEach(function (p) { p.r = Math.max(p.r, 1); }); P.store(); return res;
  };
})();
