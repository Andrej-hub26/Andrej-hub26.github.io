'use strict';
/* ===== Ochranár zvierat v2 – nekonečné prípady, hodnosti, gang ===== */
(function () {
  var M = P.M, W = P.W;
  P.lvXp = function (l) { return Math.round(70 * Math.pow(l - 1, 1.5)); };
  P.level = function (o) { var x = (o || P.me()).xp, l = 1; while (P.lvXp(l + 1) <= x) l++; return l; };
  var RK = ['Čakateľ', 'Strážca', 'Starší strážca', 'Stopár', 'Zásahový strážca', 'Inšpektor', 'Veliteľ zásahu', 'Kapitán', 'Hlavný strážca'];
  P.rank = function (l) { var i = Math.floor((l - 1) / 2); return i < RK.length ? RK[i] : 'Legenda ' + (i - RK.length + 2); };
  /* [úroveň, ikona, názov, odmena, veľký prípad, obrázok: z zviera, p pytliak] */
  var TY = P.TY = {
    oko: [1, 'osetri', 'Zranené zviera', 34, 0, 'z'], revir: [1, 'puta', 'Pytliak v revíri', 32, 0, 'p'], auto: [1, 'nahanacka', 'Útek autom', 32, 0, 'p'], poziar: [1, 'poziar', 'Lesný požiar', 34, 0, 'z'], klietky: [1, 'klietka', 'Uväznené zvieratá', 34, 0, 'z'],
    povoden: [2, 'povoden', 'Povodeň', 34, 0, 'z'], dokazy: [2, 'dokaz', 'Kto strieľal?', 36, 0, 'p'], nocny: [2, 'noc', 'Nočný zásah', 40, 0, 'p'], strelec: [3, 'kryt', 'Ozbrojený strelec', 42, 0, 'p'],
    gang: [2, 'odznak', 'Šéf gangu', 120, 1, 'b'], zachrana: [4, 'osetri', 'Veľká záchrana', 105, 1, 'z'], poplach: [5, 'vykricnik', 'Červený poplach', 110, 1, 'p']
  };
  P.BL = [0, 0, 0, 3, 4, 5, 6, 7, 8];
  P.gen = function (ty, seed) {
    var L = P.level(), r = P.rng(P.hash(seed, 7)), q = TY[ty], ez = P.easy(), me = P.me(), m = { ty: ty, e: q[1], n: q[2], seed: seed, pay: Math.round(q[3] * (1 + L * .06)), xp: q[4] ? 64 : 28, big: q[4], pc: q[5] }, c = m.ctx = { seed: seed % 99991 + 1 }, S = m.steps = [], w = {}, i;
    for (i = 0; i < 9; i++) if (ez ? i < 5 || i === 7 : P.BL[i] <= L) w[i] = i < 3 ? 1 : .55; if (ty === 'povoden') { delete w[6]; delete w[8]; } if (/poziar|poplach/.test(ty)) delete w[8]; c.bio = +r.weighted(w); var B = P.BIO[c.bio]; c.sea = B.eu ? +r.weighted({ 0: 3, 1: 4, 2: 3, 3: /povoden|poziar|poplach/.test(ty) ? 0 : 2 }) : c.bio === 8 ? 3 : 1; c.snow = c.sea === 3;
    if (ty === 'povoden') c.river = 1;
    var sp = P.SK.filter(function (k) { var o = P.SP[k]; return o.bio.indexOf(c.bio) >= 0 && (ez || o.lv <= L + 2); }), nw = sp.filter(function (k) { return !me.alb[k]; }), big = sp.filter(function (k) { var o = P.SP[k]; return o.h > .5 && !o.two && !o.ape && !o.shell && !o.scute && !o.wat && k !== 'zirafa'; }), dg = big.filter(function (k) { return M.DNG[k]; }), pool = /oko|zachrana/.test(ty) ? (dg.length && r() < .7 ? dg : big) : nw.length && r() < .6 ? nw : sp; if (!pool.length) pool = sp; m.pat = { s: r.pick(pool) }; m.inj = r.pick(['oko', 'oko', 'pasca', 'strela']); m.pyt = P.look(P.hash(seed, 77) % 1e6); m.boss = P.boss(P.hash(me.bosses * 7 + 3, P.SAVE.seed) % 1e6);
    m.tod = ty === 'nocny' ? 'noc' : ty === 'gang' ? 'vecer' : /poziar/.test(ty) ? r.pick(['vecer', 'den']) : r.weighted({ den: 5, rano: 2.4, vecer: 2.6, noc: ez || L < 3 ? 0 : .8 }); m.wx = r.weighted({ jasno: 5, oblacno: 2.6, dazd: ez || L < 2 || c.snow || c.bio === 6 ? 0 : 1, burka: ez || L < 5 || c.snow || c.bio === 6 ? 0 : .5, hmla: ez || L < 3 ? 0 : .6, sneh: c.snow ? 3 : 0 }); if (ty === 'povoden') m.wx = ez ? 'oblacno' : 'dazd'; if (/poziar|poplach/.test(ty)) m.wx = 'jasno'; if (m.tod === 'noc') m.wx = 'jasno'; if (/dazd|burka|hmla|sneh/.test(m.wx)) m.tod = 'den'; if (/auto/.test(ty) && m.wx === 'hmla') m.wx = 'oblacno';
    c.A = 'stanica'; c.B = r.pick(['nic', 'nic', 'dedina', 'tabor']); c.C = r.pick(['dedina', 'tabor']); m.spot = r() < .5 ? 0 : 2; var far = m.spot ? -10 : 70, sd = seed % 100000;
    function o(x) { x = x || {}; x.lvl = L; x.seed = sd; return x; } function drv(t) { return ['jazda', o({ z0: far, sp: m.spot, say: t })]; }
    if (ty === 'oko') S.push(drv(ez ? 'Zviera potrebuje pomoc! Drž prst.' : 'Hlásenie: zranené zviera. Choď tam čo najrýchlejšie.'), ['uspat', o()], ['osetri', o({ mam: r() < .3 && M.DNG[m.pat.s] })]);
    else if (ty === 'revir') S.push(['stopa', o()], ['zasah', o()]); else if (ty === 'auto') S.push(['nahanacka', o()], ['zasah', o({ flee: 1 })]);
    else if (ty === 'klietky') S.push(['zasah', o({ n: ez || L < 4 ? 1 : 2 })], ['klietka', o()]); else if (ty === 'poziar') S.push(drv('Nad lesom je dym! Rýchlo tam!'), ['poziar', o()]); else if (ty === 'povoden') S.push(['povoden', o()]);
    else if (ty === 'nocny') S.push(['dron', o({ camp: 1 })], ['zasah', o({ n: ez ? 1 : L < 5 ? 1 : 2 })], ['klietka', o()]); else if (ty === 'dokazy') S.push(['stopa', o({ clues: 1, camp: 0, stopAt: 9, fin: 'Máme všetky dôkazy.' })], ['dokaz', o()], ['nahanacka', o({ say: 'Skúša ujsť autom! Za ním!' })], ['zasah', o({ flee: 1 })]);
    else if (ty === 'strelec') S.push(['stopa', o({ fin: 'Je tam. Pozor, má pušku!' })], ['kryt', o()]); else if (ty === 'gang') S.push(['dron', o({ camp: 1 })], ['zasah', o({ n: ez ? 1 : Math.min(3, 1 + (L / 3 | 0)) })], ['kryt', o({ boss: 0, n: 1 })], ['nahanacka', o({ boss: 1, say: 'Šéf uteká autom! Nenechaj ho ujsť!' })], ['zasah', o({ flee: 1, boss: 1, say: 'To je on, šéf gangu. Je silný, uhýbaj sa!' })]);
    else if (ty === 'zachrana') S.push(drv('Hlásenie: zranené zviera a ozbrojený pytliak.'), ['uspat', o()], ['osetri', o({ mam: 1 })], ['stopa', o({ beast: 1 })], ['kryt', o()]); else S.push(drv('Červený poplach! Pytliaci založili požiar!'), ['poziar', o()], ['nahanacka', o()], ['zasah', o({ flee: 1 })]);
    if (ty === 'gang') { m.n = 'Šéf gangu'; m.pyt2 = m.pyt; } return m;
  };
  P.gangAt = function () { return 3 + Math.min(3, P.me().bosses); }; /* koľko zatknutí vedie k šéfovi */
  P.cards = function () {
    var me = P.me(), L = P.level(), r = P.rng(P.hash(me.n * 31 + 5 + (P.easy() ? 900 : 0), P.SAVE.seed)), out = [], last = me.last || [], used = {}, pool = Object.keys(TY).filter(function (k) { return !TY[k][4] && (P.easy() || TY[k][0] <= L); }), bigs = ['zachrana', 'poplach'].filter(function (k) { return P.easy() || TY[k][0] <= L; }); if (me.n === 0) pool = ['oko', 'auto', 'revir'];
    var fresh = pool.filter(function (k) { return last.indexOf(k) < 0; }); if (fresh.length >= 3) pool = fresh; while (out.length < 3 && pool.length) out.push(pool.splice(r.int(0, pool.length - 1), 1)[0]); if (bigs.length && me.n % 4 === 3) out[2] = r.pick(bigs); if (me.gang >= P.gangAt()) out[1] = 'gang';
    return out.map(function (k, i) { var m, t = 0; do m = P.gen(k, (r() * 9e6 | 0) + i); while (used[m.pat.s] && ++t < 6); used[m.pat.s] = 1; return m; });
  };
  P.albS = function (s) { var A = P.me().alb; return A[s] = A[s] || { n: 0 }; };
  P.finish = function (m) {
    var me = P.me(), q = M.sc.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, M.sc.length), st = P.easy() ? 3 : q > .84 ? 3 : q > .58 ? 2 : 1, l0 = P.level(), Q = { st: st, nw: [], got: [], res: M.res.slice(), ev: M.ev.slice(), w: M.wounds || 0 }, k, seen = {}; me.n++;
    M.saw[m.pat.s] = 1; for (k in M.saw) { if (P.SP[k].dom) continue; if (!me.alb[k]) Q.nw.push(k); P.albS(k).n++; } M.got.forEach(function (l) { if (seen[l.seed]) return; seen[l.seed] = 1; Q.got.push(l); me.pc++; me.gang++; if (l.boss) { Q.boss = 1; me.bosses++; me.gang = 0; } var id = l.boss ? 'b' + l.seed : l.seed; me.ps = me.ps.filter(function (s) { return s !== id; }); me.ps.unshift(id); }); me.ps = me.ps.slice(0, 60);
    me.res += Q.res.length; me.ev += Q.ev.length; Q.pay = Math.round(m.pay * (.6 + st * .2)) + M.coin; me.coins += Q.pay; me.xp += Math.round(m.xp * (.6 + st * .2)); me.cnt[m.ty] = (me.cnt[m.ty] || 0) + 1; me.last = [m.ty].concat(me.last || []).slice(0, 4); Q.l = P.level(); Q.up = Q.l > l0; Q.bio = Q.up && !P.easy() ? P.BL.indexOf(Q.l) : -1; if (Q.bio < 3) Q.bio = -1; P.store(); return Q;
  };
  P.lookOf = function (s) { return typeof s === 'string' ? P.boss(+s.slice(1)) : P.look(s); };
})();
