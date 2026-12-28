'use strict';
/* ===== Ochranár zvierat – nekonečné úlohy, hodnosti, odmeny ===== */
(function () {
  var M = P.M, W = P.W;
  P.lvXp = function (l) { return Math.round(70 * Math.pow(l - 1, 1.5)); };
  P.level = function (o) { var x = (o || P.me()).xp, l = 1; while (P.lvXp(l + 1) <= x) l++; return l; };
  var RK = ['Pomocník ochranára', 'Hliadkár', 'Stopár', 'Ochranár', 'Skúsený ochranár', 'Detektív prírody', 'Veliteľ hliadky', 'Hlavný ochranár', 'Hrdina zvierat'];
  P.rank = function (l) { var i = Math.floor((l - 1) / 2); return i < RK.length ? RK[i] : 'Legenda ' + (i - RK.length + 2); };
  /* druhy úloh: [úroveň, ikona, názov, odmena, veľký prípad, čo je na obrázku: z zviera, p pytliak] */
  var TY = P.TY = {
    hliadka: [1, '🪤', 'Pasce v lese', 26, 0, 'z'], stopy: [1, '👣', 'Čerstvé stopy', 30, 0, 'p'], auto: [1, '🚓', 'Naháňačka', 28, 0, 'p'], klietky: [1, '🔓', 'Uväznené zvieratá', 30, 0, 'z'], foto: [1, '📷', 'Fotopasca', 26, 0, 'z'],
    dron: [2, '🚁', 'Hliadka z neba', 30, 0, 'p'], stado: [2, '🐕', 'Stádo v ohrození', 28, 0, 'z'], detektiv: [2, '🕵️', 'Kto je vinník?', 30, 0, 'p'], veza: [3, '🗼', 'Nočná stráž', 32, 0, 'z'], tabor: [3, '🔦', 'Tichá akcia', 34, 0, 'p'],
    banda: [4, '⭐', 'Banda', 95, 1, 'p'], pripad: [4, '🗂️', 'Veľký prípad', 95, 1, 'p'], nocna: [5, '🌙', 'Nočná akcia', 95, 1, 'p'], vyprava: [6, '🧭', 'Záchranná výprava', 95, 1, 'z']
  };
  P.BL = [0, 0, 0, 3, 4, 5, 6, 7, 8]; // od ktorej úrovne sa odomkne krajina
  P.gen = function (ty, seed) {
    var L = P.level(), r = P.rng(P.hash(seed, 7)), q = TY[ty], ez = P.easy(), m = { ty: ty, e: q[1], n: q[2], seed: seed, pay: Math.round(q[3] * (1 + L * .06)), xp: q[4] ? 60 : 26, big: q[4], pc: q[5] }, c = m.ctx = { seed: seed % 99991 + 1 }, S = m.steps = [], w = {}, i;
    for (i = 0; i < 9; i++) if (ez ? i < 5 || i === 7 : P.BL[i] <= L) w[i] = i < 3 ? 1 : .55; c.bio = +r.weighted(w); var B = P.BIO[c.bio]; c.sea = B.eu ? +r.weighted({ 0: 3, 1: 4, 2: 3, 3: 2 }) : c.bio === 8 ? 3 : 1; c.snow = c.sea === 3;
    var sp = P.SK.filter(function (k) { var o = P.SP[k]; return o.bio.indexOf(c.bio) >= 0 && (ez || o.lv <= L + 2); }), me = P.me(), nw = sp.filter(function (k) { return !me.alb[k]; }), soft = sp.filter(function (k) { return /trava|ovocie|zrno|mach|bambus/.test(P.SP[k].f) && P.SP[k].h < 1.6 && !P.SP[k].shell; }), pool = /stado|veza|hliadka/.test(ty) ? soft : nw.length && r() < .6 ? nw : sp; if (!pool.length) pool = sp; m.pat = { s: r.pick(pool) }; m.pyt = P.look(P.hash(seed, 77) % 1e6);
    m.tod = /veza|nocna/.test(ty) ? 'noc' : ty === 'tabor' ? r.pick(['noc', 'vecer']) : r.weighted({ den: 5, rano: 2.2, vecer: 2, noc: ez || L < 3 ? 0 : .7 }); m.wx = r.weighted({ jasno: 6, oblacno: 2, dazd: ez || L < 3 || c.snow || c.bio === 6 ? 0 : .8, burka: ez || L < 6 || c.snow || c.bio === 6 ? 0 : .4, hmla: ez || L < 4 ? 0 : .5, sneh: c.snow ? 3 : 0 }); if (m.tod === 'noc' && ty !== 'x') m.wx = 'jasno'; if (/dazd|burka|hmla|sneh/.test(m.wx)) m.tod = 'den'; if (ty === 'auto' && m.wx === 'hmla') m.wx = 'oblacno';
    c.A = 'stanica'; c.B = r.pick(['nic', 'nic', 'dedina', 'tabor']); c.C = r.pick(['dedina', 'tabor']); m.spot = r() < .5 ? 0 : 2; var far = m.spot ? -30 : 100, sd = seed % 100000;
    function o(x) { x = x || {}; x.lvl = L; x.seed = sd; return x; } function drv(t) { return ['jazda', o({ z0: far, sp: m.spot, say: t })]; }
    if (ty === 'hliadka') S.push(drv(ez ? 'Ideme na hliadku! Drž prst.' : 'Turisti našli v lese pasce! Choď tam za šípkou. Cestou zbieraj odpadky.'), ['pasce', o()]); else if (ty === 'stopy') S.push(['stopa', o()], ['zakrad', o({ n: ez ? 1 : L < 4 ? 1 : 0 })]);
    else if (ty === 'auto') S.push(['nahanacka', o()]); else if (ty === 'klietky') S.push(['stopa', o({ say: ez ? 0 : 'Pytliaci niekde schovali zvieratá v klietkach! Choď po ich stopách. Na rázcestí si dobre vyber.', fin: 'Tu sú klietky! Pytliaci odišli.' })], ['klietka', o()]); else if (ty === 'foto') S.push(['foto', o()], ['dokaz', o()]);
    else if (ty === 'dron') S.push(['dron', o({ camp: 1 })], ['zakrad', o({ n: ez ? 1 : L < 5 ? 1 : 2 })]); else if (ty === 'stado') S.push(drv('Pytliaci sa blížia k stádu! Musíme byť rýchlejší.'), ['stado', o()]); else if (ty === 'detektiv') S.push(['stopa', o({ clues: 1, camp: 0, stopAt: 9, fin: 'Máme všetky dôkazy! Poďme zistiť, kto to bol.' })], ['dokaz', o()]);
    else if (ty === 'veza') S.push(['strazna', o()]); else if (ty === 'tabor') S.push(['zakrad', o()], ['klietka', o({ })]); else if (ty === 'banda') S.push(['dron', o({ camp: 1 })], ['zakrad', o()], ['klietka', o()], ['nahanacka', o()]);
    else if (ty === 'pripad') S.push(['foto', o()], ['stopa', o({ clues: 1, camp: 0, stopAt: 9, fin: 'Máme všetky dôkazy!' })], ['dokaz', o()], ['stado', o()]); else if (ty === 'nocna') S.push(['strazna', o()], ['stopa', o()], ['zakrad', o()]); else S.push(['pasce', o()], ['stado', o()], ['dron', o()], ['nahanacka', o()]);
    if (ty === 'banda') m.n = 'Banda: ' + m.pyt.nm; return m;
  };
  P.cards = function () {
    var me = P.me(), L = P.level(), r = P.rng(P.hash(me.n * 31 + 5 + (P.easy() ? 900 : 0), P.SAVE.seed)), out = [], last = me.last || [], used = {}, pool = Object.keys(TY).filter(function (k) { return !TY[k][4] && (P.easy() || TY[k][0] <= L); }), bigs = Object.keys(TY).filter(function (k) { return TY[k][4] && TY[k][0] <= L; }); if (me.n === 0) pool = ['stopy', 'auto', 'hliadka'];
    var fresh = pool.filter(function (k) { return last.indexOf(k) < 0; }); if (fresh.length >= 3) pool = fresh; while (out.length < 3 && pool.length) out.push(pool.splice(r.int(0, pool.length - 1), 1)[0]); if (!P.easy() && bigs.length && me.n % 3 === 2) { fresh = bigs.filter(function (k) { return last.indexOf(k) < 0; }); out[2] = r.pick(fresh.length ? fresh : bigs); }
    return out.map(function (k, i) { var m, t = 0; do m = P.gen(k, (r() * 9e6 | 0) + i); while (used[m.pat.s] && ++t < 6); used[m.pat.s] = 1; return m; });
  };
  P.albS = function (s) { var A = P.me().alb; return A[s] = A[s] || { n: 0 }; };
  P.finish = function (m) {
    var me = P.me(), q = M.sc.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, M.sc.length), st = P.easy() ? 3 : q > .82 ? 3 : q > .55 ? 2 : 1, l0 = P.level(), R = { st: st, nw: [], got: M.got.slice() }, k; me.n++;
    M.saw[m.pat.s] = 1; for (k in M.saw) { if (P.SP[k].dom) continue; if (!me.alb[k]) R.nw.push(k); P.albS(k).n++; } var seen = {}; R.got = R.got.filter(function (l) { if (seen[l.seed]) return 0; seen[l.seed] = 1; return 1; }); R.got.forEach(function (l) { me.pc++; me.ps = me.ps.filter(function (s) { return s !== l.seed; }); me.ps.unshift(l.seed); }); me.ps = me.ps.slice(0, 60);
    R.tr = 1 + R.got.length; me.trees += R.tr; R.pay = Math.round(m.pay * (.6 + st * .2)) + M.coin; me.coins += R.pay; me.xp += Math.round(m.xp * (.6 + st * .2)); me.cnt[m.ty] = (me.cnt[m.ty] || 0) + 1; me.last = [m.ty].concat(me.last || []).slice(0, 4); R.l = P.level(); R.up = R.l > l0; R.bio = R.up && !P.easy() ? P.BL.indexOf(R.l) : -1; if (R.bio < 3) R.bio = -1; P.store(); return R;
  };
})();
