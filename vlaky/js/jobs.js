'use strict';
/* ===== Veľká železnica – nekonečné zákazky, ciele, hodnosti ===== */
V.J = {};
(function (J) {
  J.need = function (lv) { return 5 + Math.floor(lv * 1.5); };            // hviezdy na ďalšiu hodnosť
  J.level = function (xp) { var l = 1; while (xp >= J.need(l)) { xp -= J.need(l); l++; } return { l: l, k: xp / J.need(l) }; };
  J.dist = function (r) { return r.reduce(function (s, q) { return s + (q.link ? q.link.L + 240 : 0); }, 0); };
  /* trasa zákazky: odtiaľto → nakládka → vykládka; vráti aj trať, ktorú treba postaviť */
  function legs(a, dir, from, to, wb) { var r1 = V.N.route(a, dir, from, wb), r2 = V.N.route(from, 1, to, wb); if (!r1 || !r2) return null; var b = []; r1.concat(r2).forEach(function (q) { if (q.link && !V.W.built(q.link) && b.indexOf(q.link) < 0) b.push(q.link); }); return { d: J.dist(r1) * 0.4 + J.dist(r2), b: b }; }
  function cargoFor(from, to, r) { var m = V.SITE[from.type].makes, n = V.SITE[to.type].needs, ok = m.filter(function (c) { return n.indexOf(c) >= 0; }); if (ok.length) return { c: V.pick(ok, r), fit: true }; if (to.type === 'mesto' || from.type === 'mesto') { var l = m.filter(function (c) { return !V.CARGO[c].sp; }); return { c: V.pick(l, r), fit: false }; } return null; }
  J.make = function (at, dir, r, kind, lv) {
    var W = V.W, P = V.P, max = V.loco(P.loco).max, rad = Math.min(6, 2 + (lv >> 2)), R = V.N.reach(at, rad), best = null;
    for (var t = 0; t < 60; t++) {
      var from = r() < 0.62 ? at : V.pick(R, r).s, to = V.pick(R, r).s, nb = null;
      if (kind === 'connect') { var b = V.pick(R, r).s, fr = W.linksOf(b).filter(function (L) { return !W.built(L); }); if (!fr.length) continue; nb = V.pick(fr, r); if (nb.cost > P.coins && t < 45) continue; to = W.other(nb, b); if (from === to) from = b; if (V.N.reach(at, 9).some(function (q) { return q.s === to; }) && t < 30) continue; }
      if (from === to) continue; var cg = cargoFor(from, to, r); if (!cg || (!cg.fit && t < 25)) continue; var L = legs(at, dir, from, to, kind === 'connect'); if (!L || (kind !== 'connect' && L.b.length) || L.b.length > 1) continue;
      var n = V.clamp(2 + Math.floor(lv / 3 + r() * 2.4), 2, max); if (V.CARGO[cg.c].w === 'coach') n = V.clamp(n - 1, 2, Math.min(6, max));
      best = { t: kind === 'connect' ? 'cargo' : kind, c: cg.c, n: n, from: from.key, to: to.key, b: L.b[0] ? L.b[0].key : null, rew: Math.round((45 + L.d * 0.055 + n * 14) * (kind === 'express' ? 1.35 : kind === 'fragile' ? 1.3 : 1) * (1 + lv * 0.03) + (L.b[0] ? L.b[0].cost * 1.15 : 0)), d: L.d }; best.rew = Math.round(best.rew / 5) * 5;
      if (kind === 'express') best.time = Math.round(L.d / Math.min(19, V.loco(P.loco).vmax * 0.62) + 55 + n * 4 + (from !== at ? 30 : 0));
      if (kind === 'fragile' && ['lod', 'raketa', 'mlieko', 'zvierata', 'tovar', 'auta', 'darcek', 'ludia'].indexOf(best.c) < 0) best.t = 'cargo';
      break;
    }
    return best;
  };
  J.offers = function (at, dir) {
    var P = V.P, lv = J.level(P.xp).l, r = V.rng(V.hash(P.cn, P.seed, 91)), o = [], tries = 0;
    if (P.cn === 0) { var L = V.W.linksOf(at).filter(V.W.built)[0]; return [{ t: 'cargo', c: 'ludia', n: 2, from: at.key, to: V.W.other(L, at).key, rew: 120, d: 800 }]; }
    var kinds = ['cargo', P.cn % 2 ? 'connect' : lv > 1 && r() < 0.5 ? 'express' : 'fragile', P.cn % 3 === 2 ? 'yard' : r() < 0.4 ? 'express' : 'cargo'];
    kinds.forEach(function (k) { if (k === 'yard') { o.push({ t: 'yard', n: 8 + Math.min(16, lv), rew: 90 + lv * 9 }); return; } var c = J.make(at, dir, r, k, lv); if (!c && k !== 'cargo') c = J.make(at, dir, r, 'cargo', lv); if (c && !o.some(function (q) { return q.c === c.c && q.to === c.to && q.from === c.from; })) o.push(c); });
    while (o.length < 2 && tries++ < 6) { var c2 = J.make(at, dir, r, 'cargo', lv); if (c2) o.push(c2); }
    if (!o.length) o.push({ t: 'yard', n: 10, rew: 100 }); return o;
  };
  J.speak = function (c) {
    if (c.t === 'yard') return 'Triedenie vagónov! Prehadzuj výhybky, aby každý vagón prišiel na správnu koľaj.';
    var W = V.W, a = W.byKey(c.from), b = W.byKey(c.to), g = V.CARGO[c.c], at = V.P.at === c.from, inn = { mesto: 'v meste', bana: 'v bani', lom: 'v kameňolome', les: 'na lesnej stanici', pila: 'na píle', farma: 'na farme', ropa: 'na ropnom poli', elektraren: 'v elektrárni', tovaren: 'v továrni' }, to = { mesto: 'do mesta', bana: 'do bane', lom: 'do kameňolomu', les: 'na lesnú stanicu', pila: 'na pílu', farma: 'na farmu', ropa: 'na ropné pole', elektraren: 'do elektrárne', tovaren: 'do továrne' };
    return (c.t === 'express' ? 'Expres! Ponáhľaj sa! ' : c.t === 'fragile' ? 'Krehký náklad! Jazdi opatrne. ' : '') + (at ? 'Nalož tu ' : 'Choď ' + to[a.type] + ' ' + a.name + ' a nalož ') + g.n + '. Odvez to ' + to[b.type] + ' ' + b.name + '.' + (c.b ? ' Najprv postav novú trať.' : '');
  };
  /* --- cieľ, ktorý sa stále obnovuje a rastie --- */
  var GT = [['wag', '🚃', 'Odvez vagóny'], ['perf', '🎯', 'Zastav presne pri značke'], ['build', '🔨', 'Postav nové trate'], ['yard', '🔀', 'Správne zatrieď vagóny'], ['horn', '📣', 'Zatrúb pred priecestím'], ['km', '🛤️', 'Prejdi kilometre']], BASE = { wag: 8, perf: 3, build: 1, yard: 15, horn: 4, km: 5 };
  J.goalInfo = function (t) { return GT.find(function (g) { return g[0] === t; }); };
  J.newGoal = function () { var P = V.P, t = GT[P.goalN % GT.length][0], k = 1 + Math.floor(P.goalN / GT.length) * (t === 'build' ? 0.25 : 0.4); P.goal = { t: t, n: Math.min(t === 'build' ? 4 : 60, Math.round(BASE[t] * k)), c: 0, rew: 80 + P.goalN * 15 }; };
  J.count = function (t, n) { var P = V.P; P.st[t] = (P.st[t] || 0) + n; if (!P.goal) J.newGoal(); var g = P.goal; if (g.t !== t) return; g.c += n; if (g.c >= g.n) { P.coins += g.rew; P.goalN++; V.A.fan(); V.say('Splnil si veľký cieľ! Dostávaš odmenu.', { cut: false }); V.ui.toast('🏆 +' + g.rew); J.newGoal(); V.ui.coins(); } V.ui.goal(); };
})(V.J);
