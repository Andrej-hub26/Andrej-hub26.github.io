'use strict';
/* ===== Záchranca divočiny – nekonečné úlohy, odmeny, obyvatelia rezervácie ===== */
(function () {
  var M = P.M, W = P.W, C = P.clamp;
  P.lvXp = function (l) { return Math.round(70 * Math.pow(l - 1, 1.5)); };
  P.level = function (o) { var x = (o || P.me()).xp, l = 1; while (P.lvXp(l + 1) <= x) l++; return l; };
  var RK = ['Pomocník', 'Ošetrovateľ', 'Zverolekár', 'Strážca prírody', 'Záchranca', 'Hlavný záchranca', 'Riaditeľ rezervácie', 'Veľký ochranca', 'Hrdina divočiny'];
  P.rank = function (l) { var i = Math.floor((l - 1) / 2); return i < RK.length ? RK[i] : 'Legenda ' + (i - RK.length + 2); };

  /* druhy úloh: [úroveň, ikona, názov, základná odmena, veľká] */
  var TY = P.TY = {
    zranene: [1, '🐾', 'Zranené zviera', 32], klinika: [1, '🩺', 'Pacient na klinike', 26], bahno: [1, '🪢', 'Uviazlo v bahne', 30], mlada: [1, '🍼', 'Stratené mláďatá', 28], krmenie: [1, '🥕', 'Čas kŕmenia', 22],
    plachta: [2, '🛟', 'Na strome', 26], sprcha: [2, '💦', 'Horúčava', 26], scitanie: [2, '📷', 'Fotoúloha', 24], preprava: [3, '🚑', 'Prevoz pacienta', 30], vypust: [3, '🕊️', 'Návrat do prírody', 46],
    vyprava: [4, '🧭', 'Veľká výprava', 95, 1], rodinka: [4, '👪', 'Rodinka v núdzi', 90, 1], nocna: [5, '🌙', 'Nočná záchrana', 95, 1], sucho: [5, '🌵', 'Veľké sucho', 90, 1], prieskum: [6, '🗺️', 'Expedícia', 100, 1]
  };
  var HEAVY = ['slon', 'nosorozec', 'hroch', 'byvol', 'zebra', 'tapir', 'tava', 'sob', 'tiger', 'oryx', 'panda', 'medved'], CLIMB = ['lev', 'leopard', 'gepard', 'simpanz', 'tiger', 'cervpanda', 'panda', 'irbis'], TAMEFOR = /krokodil|korytnacka/;
  function homeBio(s) { return P.SP[s].bio[0]; }
  /* zviera, ktoré je zdravé a môže ísť domov */
  P.ready = function () { var me = P.me(), L = me.an.filter(function (a) { return !a.b && me.n - a.g >= 4; }); return me.an.length >= 4 && L.length ? L : []; };

  P.gen = function (ty, seed) {
    var me = P.me(), L = P.level(), r = P.rng(P.hash(seed, 7)), q = TY[ty], ez = P.easy(), sd = seed % 100000, m = { ty: ty, e: q[1], n: q[2], seed: seed, pay: Math.round(q[3] * (1 + L * .06)), xp: q[4] ? 60 : 26, big: q[4] }, c = m.ctx = { seed: seed % 99991 + 1, res: me.res, size: me.size }, S = m.steps = [];
    var bios = ez ? [0, 1, 2, 4] : [0, 1, 2, 3, 4, 5].slice(0, Math.min(6, 1 + L)), sub = null;
    if (ty === 'bahno' || ty === 'vyprava') sub = HEAVY; if (ty === 'plachta') sub = CLIMB; if (ty === 'sprcha' || ty === 'sucho') bios = bios.filter(function (b) { return b === 0 || b === 3; });
    function spec(b, f) { return P.SK.filter(function (k) { var o = P.SP[k]; return o.bio.indexOf(b) >= 0 && (ez || o.lv <= L + 1) && (!sub || sub.indexOf(k) >= 0) && (!f || f(k)); }); }
    if (ty === 'scitanie' || ty === 'prieskum') bios = bios.filter(function (b) { return spec(b).length > 2; }); bios = bios.filter(function (b) { return spec(b).length; });
    var bio = r.pick(bios), L0 = spec(bio, ty === 'zranene' || ty === 'nocna' || ty === 'prieskum' ? function (k) { return !TAMEFOR.test(k); } : null), nw = L0.filter(function (k) { return !me.alb[k]; }), k = r.pick(nw.length && r() < .7 ? nw : L0), rel = null;
    if (ty === 'vypust') { var R = P.ready(); rel = R[Math.floor(r() * R.length)]; if (!rel) return P.gen('zranene', seed); k = rel.s; bio = homeBio(k); }
    c.bio = bio; c.snow = bio === 5; c.sea = c.snow ? 3 : 1; m.tod = ty === 'nocna' ? 'noc' : r.weighted({ den: 5, rano: 2, vecer: 2, noc: ez || L < 4 ? 0 : .6 }); m.wx = r.weighted({ jasno: 6, oblacno: 2, dazd: ez || L < 3 || bio === 3 || bio === 5 ? 0 : bio === 1 ? 1.6 : .7, burka: ez || L < 6 || bio === 3 || bio === 5 ? 0 : .5, hmla: ez || L < 4 ? 0 : bio === 4 || bio === 1 ? .9 : .1, sneh: bio === 5 ? 5 : 0 }); if (/sprcha|sucho/.test(ty)) { m.tod = 'den'; m.wx = 'jasno'; } if (ty === 'nocna') m.wx = 'jasno'; if (ty === 'klinika') m.tod = 'den'; if (/dazd|burka|hmla|sneh/.test(m.wx) && m.tod !== 'den') m.tod = 'den';
    c.A = 'rezerv'; c.B = 'nic'; c.C = r.pick(['dedina', 'tabor', 'dedina']); if (/klinika|krmenie|sucho/.test(ty)) { c.A = 'dedina'; c.B = 'rezerv'; } else if (!/odvoz|vypust|preprava|vyprava|nocna/.test(ty)) { c.A = r.pick(['dedina', 'tabor', 'rezerv']); c.B = r.pick(['nic', 'nic', 'dedina']); }
    var rare = !ez && L > 2 && r() < .1 || r() < .03, p = m.pat = rel ? { s: k, v: rel.v, b: 0, f: rel.f, nm: rel.nm, id: rel.id } : { s: k, v: rare ? r.int(1, P.VR.length - 1) : 0, b: ty === 'mlada' || ty === 'rodinka' || ty === 'vyprava' ? 0 : r() < .3 ? 1 : 0, f: ty === 'mlada' || ty === 'rodinka' ? 1 : r() < .5 ? 1 : 0, nm: P.anName(r) }; m.spot = /preprava|vyprava|nocna/.test(ty) || ez && ty === 'vypust' || r() < .5 ? 0 : 2; var far = m.spot ? -70 : 130;
    function o(x) { x.lvl = L; x.seed = sd; return x; }
    /* ošetrenie: choroba podľa úrovne, na vyšších úrovniach aj dve naraz */
    function heal(n, x, only) { var ks = Object.keys(P.ILL).filter(function (i) { return ez || P.ILL[i].lv <= L; }), a = only || r.pick(ks), t = P.ILL[a].t.slice(), b; m.ill = m.ill || P.ILL[a].e; if (n > 1) { do b = r.pick(ks); while (b === a); t = t.concat(P.ILL[b].t.filter(function (y) { return t.indexOf(y) < 0; })); } if (ez) t = t.slice(0, 2); else { if (t[0] !== 'teplo' && r() < .5) t.unshift('srdce'); if (L > 4 && t.indexOf('flasa') < 0 && r() < .4) t.push('flasa'); } x = x || {}; x.tasks = t; x.fact = 1; return ['osetri', o(x)]; }
    var two = !ez && L > 5 && r() < .4 ? 2 : 1;
    if (ty === 'zranene') S.push(['stopy', o({})], ['pristup', o({})], heal(two)); else if (ty === 'klinika') { m.herds = 0; S.push(heal(ez ? 1 : 2, { at: 'klinika' })); }
    else if (ty === 'bahno') { S.push(['jazda', o({ z0: far, sp: m.spot, say: ez ? 'Volá nás strážca, niekto uviazol v bahne! Drž prst.' : 'Strážca hlási: ' + P.SP[k].n + ' uviazol v bahne! Ponáhľaj sa za šípkou.'.replace('uviazol', /a$/.test(P.SP[k].n) ? 'uviazla' : 'uviazol') })], ['bahno', o({})]); if (!ez) S.push(heal(1, {}, 'spina')); }
    else if (ty === 'mlada') S.push(['mlada', o({})]); else if (ty === 'krmenie') { m.herds = 0; var F = P.SK.filter(function (s) { return ez || P.SP[s].lv <= L + 1; }), ks = [], n = ez ? 3 : Math.min(8, 4 + (L / 3 | 0)); while (ks.length < n) { var t = F.splice(r() * F.length | 0, 1)[0]; if (!t) break; ks.push(t); } p.s = ks[0]; S.push(['krmenie', o({ ks: ks })]); }
    else if (ty === 'plachta') S.push(['jazda', o({ z0: far, sp: m.spot, say: 'Mláďatá vyliezli na strom a nevedia dole! Ideme im pomôcť.' })], ['plachta', o({ k: k })]);
    else if (ty === 'sprcha' || ty === 'scitanie') { var A = spec(bio); A.splice(A.indexOf(k), 1); A.sort(function () { return r() - .5; }); S.push([ty, o({ ks: [k].concat(A.slice(0, ty === 'sprcha' ? 2 : 3)) })]); }
    else if (ty === 'preprava') S.push(heal(1), ['odvoz', o({})]); else if (ty === 'vypust') S.push(['vypust', o({})]);
    else if (ty === 'vyprava') S.push(['jazda', o({ z0: far, sp: m.spot, say: 'Veľká výprava! Najprv k zvieraťu, ktoré uviazlo v bahne.' })], ['bahno', o({})], heal(1, {}, r.pick(['noha', 'spina', 'tern'])), ['odvoz', o({})]);
    else if (ty === 'rodinka') S.push(['mlada', o({})], ['pristup', o({ say: 'Mama je zranená! Prikradni sa k nej potichu.' })], heal(1)); else if (ty === 'nocna') S.push(['stopy', o({})], ['pristup', o({})], heal(1), ['odvoz', o({})]);
    else if (ty === 'sucho') { A = spec(bio); S.push(['sprcha', o({ ks: A })], ['krmenie', o({ ks: A.slice(0, 5) })], heal(1, { at: 'klinika' }, 'horucka')); }
    else { A = spec(bio); A.splice(A.indexOf(k), 1); S.push(['scitanie', o({ ks: [k].concat(A.slice(0, 3)) })], ['stopy', o({})], ['pristup', o({})], heal(2)); } return m;
  };

  P.cards = function () {
    var me = P.me(), L = P.level(), r = P.rng(P.hash(me.n * 31 + 5 + (P.easy() ? 900 : 0), P.SAVE.seed)), out = [], last = me.last || [], used = {}; function ok(k) { return k !== 'vypust' || P.ready().length; } var pool = Object.keys(TY).filter(function (k) { return !TY[k][4] && (P.easy() || TY[k][0] <= L) && ok(k); }), bigs = Object.keys(TY).filter(function (k) { return TY[k][4] && TY[k][0] <= L; }); if (me.n === 0) pool = ['zranene', 'klinika', 'bahno'];
    var fresh = pool.filter(function (k) { return last.indexOf(k) < 0; }); if (fresh.length >= 3) pool = fresh; while (out.length < 3 && pool.length) out.push(pool.splice(r.int(0, pool.length - 1), 1)[0]); if (!P.easy() && bigs.length && me.n % 3 === 2) { fresh = bigs.filter(function (k) { return last.indexOf(k) < 0; }); out[2] = r.pick(fresh.length ? fresh : bigs); } if (P.ready().length && !P.easy() && me.n % 4 === 1 && out.indexOf('vypust') < 0 && last.indexOf('vypust') < 0) out[0] = 'vypust';
    return out.map(function (k, i) { var m, t = 0; do m = P.gen(k, (r() * 9e6 | 0) + i); while (used[m.pat.s] && ++t < 6); used[m.pat.s] = 1; return m; });
  };

  /* príjem: budovy a spokojné zvieratá, ktoré majú svoj výbeh */
  function pensOf(L) { var seen = {}, out = []; for (var k in L) if (/^h/.test(L[k][0]) && !seen[k]) { var t = L[k][0], p = { k: t, cells: [], lv: 0 }, st = [k]; seen[k] = 1; while (st.length) { var q = st.pop(), a = q.split(','); p.cells.push(q); p.lv += L[q][1]; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var n = (+a[0] + d[0]) + ',' + (+a[1] + d[1]); if (L[n] && L[n][0] === t && !seen[n]) { seen[n] = 1; st.push(n); } }); } out.push(p); } return out; }
  P.housed = function () { var me = P.me(), L = me.res || {}, cap = {}; pensOf(L).forEach(function (p) { cap[p.k] = (cap[p.k] || 0) + P.B.capOf(p); }); var n = 0, out = []; me.an.forEach(function (a) { var h = P.B.HB[homeBio(a.s)]; if (cap[h] > 0) { cap[h]--; n++; } else out.push(a); }); return { n: n, out: out, cap: cap }; };
  P.income = function () { var c = P.me().res || {}, s = 0, k; for (k in c) s += (P.B.INC[c[k][0]] || 0) * (.6 + c[k][1] * .4); return Math.round(s + P.housed().n * 1.5); };
  function alb(s) { var A = P.me().alb; return A[s] = A[s] || { n: 0, r: 0, v: [] }; } P.albS = alb;
  P.addAn = function (p) { var me = P.me(), a = { id: me.uid++, s: p.s, v: p.v || 0, nm: p.nm, b: p.b ? 1 : 0, f: p.f ? 1 : 0, g: me.n }; me.an.push(a); return a; };
  P.finish = function (m) {
    var me = P.me(), r = Math.random, q = M.sc.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, M.sc.length), st = P.easy() ? 3 : q > .82 ? 3 : q > .55 ? 2 : 1, l0 = P.level(), R = { st: st, msg: [] }, p = m.pat, a; me.n++;
    me.an.forEach(function (x) { if (x.b && me.n - x.g >= 5) { x.b = 0; x.g = me.n; R.msg.push([x.s, x.nm + ' vyrástol a je už dospelý!'.replace('vyrástol', x.f ? 'vyrástla' : 'vyrástol').replace('dospelý', x.f ? 'dospelá' : 'dospelý')]); } });
    if (m.ty === 'vypust') { me.an = me.an.filter(function (x) { return x.id !== p.id; }); alb(p.s).r++; } else if (/zranene|klinika|bahno|preprava|vyprava|nocna|sucho|prieskum/.test(m.ty)) { a = P.addAn(p); R.an = a; q = alb(p.s); q.n++; if (p.v && q.v.indexOf(p.v) < 0) q.v.push(p.v); } else alb(p.s).n++;
    /* mláďatá v rezervácii */
    var H = P.housed(), kids = {}; if (r() < .3) { me.an.forEach(function (x) { if (!x.b && me.n - x.g >= 1) { kids[x.s] = kids[x.s] || {}; kids[x.s][x.f ? 'f' : 'm'] = x; } }); var ks = Object.keys(kids).filter(function (k) { return kids[k].f && kids[k].m && H.cap[P.B.HB[homeBio(k)]] > 0; }); if (ks.length) { var k = ks[r() * ks.length | 0], v = r() < .5 ? kids[k].f.v : kids[k].m.v; if (r() < .06) v = 1 + (r() * (P.VR.length - 1) | 0); a = P.addAn({ s: k, v: v, nm: P.anName(P.rng(r() * 1e9 | 0)), b: 1, f: r() < .5 }); R.msg.push([k, 'V rezervácii sa narodilo mláďa! Volá sa ' + a.nm + '.']); } }
    R.inc = P.income(); R.pay = Math.round(m.pay * (.6 + st * .2) * (1 + Math.min(1, me.up.klinika * .03))) + M.coin; me.coins += R.pay + R.inc; me.xp += Math.round(m.xp * (.6 + st * .2)); me.cnt[m.ty] = (me.cnt[m.ty] || 0) + 1; me.last = [m.ty].concat(me.last || []).slice(0, 4); R.up = P.level() > l0; R.l = P.level(); R.no = R.an && P.housed().out.indexOf(R.an) >= 0; P.store(); return R;
  };

  /* ---------- voľná jazda s fotoaparátom ---------- */
  P.ST.volna = {
    ic: '🧭', start: function () { this.score = 1; this.z1 = 400; M.hero(this.o.z0, 1); P.Road.mk(this, this.o.z0, 430, { seed: this.o.seed }); this.say = P.easy() ? 'Ideme na safari! Drž prst.' : 'Voľné safari. Jazdi, kam chceš, a foť zvieratá.'; this.tgt = null; this.d = 1; this.nT = 0; }, goal: function () { return '📷 ' + (this.ph || 0); }, bar: null,
    auto: function (au) { var H = M.H; if (this.d > 0 && H.z > 420) this.d = -1; if (this.d < 0 && H.z < this.o.z0 + 6) this.d = 1; M.autoTo(au, { x: W.roadX(H.z + this.d * 60), z: H.z + this.d * 60 }, .75); if (this.halt && H.v < 1) au.sy = .2; },
    near: function () { var H = M.H, b = null, bd = 46; M.herd.forEach(function (h) { var a = h.a, d = Math.hypot(a.x - H.x, a.z - H.z), an = Math.abs(P.wrapA(Math.atan2(a.x - H.x, a.z - H.z) - H.yaw)); if (d < bd && an < .9 && !h.ph) { bd = d; b = h; } }); return b; },
    update: function (dt, sx, sy) { var H = M.H, s = this, b; H.drive(dt, sx, sy); P.Road.up(this, dt); H.sync(dt); if (this.halt) return; b = this.near(); this.act = b ? { ic: '📷', hot: 1, fn: function () { b.ph = 1; s.ph = (s.ph || 0) + 1; P.A.shut(); P.UI.fade(); M.joy(b.a, 3); M.give(3); var q = alb(b.a.k); q.p = (q.p || 0) + 1; P.say('Krásna fotka! ' + b.a.sp.fx[q.p % b.a.sp.fx.length]); } } : { ic: '📣', fn: function () { P.A.honk(); } }; }, end: function () { P.Road.end(this); }
  };
})();
