'use strict';
/* ===== Veľká železnica – pohyb vlakov po sieti, výhybky, hľadanie cesty ===== */
V.initRail = function (W) {
  var N = V.N = {};
  /* položka cesty: {seg, dir, st, site|link, part}; st = vzdialenosť začiatku pozdĺž cesty vlaku */
  N.stItem = function (s, dir, side) { W.stSeg(s); return { site: s, dir: dir, seg: side ? s.seg2 : s.seg, side: !!side, L: s.seg.L }; };
  function part(L, p, dir) { var g = p === 'q' ? L.q : p === 'a' ? L.parts[0] : p === 'm' ? L.parts[1] : L.parts[2]; return { link: L, part: p, dir: dir, seg: g, L: g.L }; }
  /* možnosti za koncom položky, zľava doprava */
  N.opts = function (it) {
    if (it.site) { var e = it.dir > 0 ? 1 : 0, ex = W.exits(it.site, e); return { key: 'S' + it.site.key + '/' + e, list: ex.map(function (L) { var d = L.a === it.site ? 1 : -1; return part(L, !L.loop || d > 0 ? 'a' : 'b', d); }) }; }
    var L = it.link, d = it.dir;
    if (L.loop && ((it.part === 'a' && d > 0) || (it.part === 'b' && d < 0))) { var m = part(L, 'm', d), q = part(L, 'q', d), qLeft = (L.side > 0) === (d > 0); return { key: 'L' + L.key + d, list: qLeft ? [q, m] : [m, q], loop: L }; }
    if (it.part === 'm' || it.part === 'q') return { list: [part(L, d > 0 ? 'b' : 'a', d)] };
    var s = d > 0 ? L.b : L.a; return { list: [N.stItem(s, W.endOf(L, s) === 0 ? 1 : -1)] };
  };
  N.next = function (it, ch) { var o = N.opts(it), n = o.list.length; if (!n) return null; var i = 0; if (n > 1) i = ch ? ch(o) : V.clamp(W.sw[o.key] || 0, 0, n - 1); var r = o.list[i]; r.st = it.st + it.L; r.sw = n > 1 ? o : null; r.swi = i; return r; };

  /* súprava */
  N.Train = function (cars, item, D) { this.cars = cars; item.st = 0; this.path = [item]; this.D = D; this.v = 0; this.ch = null; this.measure(); };
  N.Train.prototype = {
    measure: function () { var o = 0; this.cars.forEach(function (c, i) { c.off = o + (c.front || c.len / 2); o += c.front ? c.front + c.len / 2 : c.len; }); this.len = o; },
    cur: function () { var p = this.path; for (var i = p.length - 1; i > 0; i--) if (this.D >= p[i].st) return p[i]; return p[0]; },
    itemAt: function (d) { var p = this.path; for (var i = p.length - 1; i > 0; i--) if (d >= p[i].st) return p[i]; return p[0]; },
    pos: function (d, o) { var it = this.itemAt(d), s = V.clamp(d - it.st, -40, it.L + 40), S = it.seg, q = it.dir > 0 ? s : it.L - s; q = q / it.L * S.L; W.segPos(S, q, o); if (q < 0 || q > S.L) { var a = q < 0 ? 0 : S.N - 1, P = S.P, x = (q < 0 ? q : q - S.L) / S.ds; o.x += (P[a * 3 + 3] - P[a * 3]) * x; o.z += (P[a * 3 + 5] - P[a * 3 + 2]) * x; } return o; },
    move: function (dx) {
      this.D += dx; var p = this.path, l = p[p.length - 1], ent = null, g = 0;
      while (this.D > l.st + l.L && g++ < 5) { var n = N.next(l, this.ch); if (!n) { this.D = l.st + l.L; this.v = 0; this.dead = true; break; } p.push(n); l = n; ent = n; }
      while (p.length > 1 && this.D < l.st) { p.pop(); l = p[p.length - 1]; }
      while (p.length > 2 && p[1].st < this.D - this.len - 260) p.shift();
      if (this.D - this.len < p[0].st + 2) { this.D = p[0].st + this.len + 2; this.v = 0; } return ent;
    },
    ahead: function (dist) { var o = [], it = this.path[this.path.length - 1], g = 0; o.push(it); while (it.st + it.L < this.D + dist && g++ < 12) { it = N.next(it, this.ch); if (!it) break; o.push(it); } return o; },
    place: function (dt) {
      var T = this, A = N._a, B = N._b; this.cars.forEach(function (c) {
        var d = T.D - c.off; T.pos(d + c.a, A); T.pos(d - c.a, B); var dx = A.x - B.x, dy = A.y - B.y, dz = A.z - B.z, h = Math.sqrt(dx * dx + dz * dz), ry = Math.atan2(dx, dz); c.g.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 + 0.28, (A.z + B.z) / 2); c.g.rotation.set(-Math.atan2(dy, h), ry, 0, 'YXZ');
        for (var i = 0; i < c.bog.length; i++) { var b = c.bog[i], dd = d + (i ? -c.a : c.a); b.position.z = i ? -c.a : c.a; T.pos(dd + 0.9, A); T.pos(dd - 0.9, B); b.rotation.y = V.wrapA(Math.atan2(A.x - B.x, A.z - B.z) - ry); }
        c.body.rotation.z = (T.roll || 0) * (0.7 + 0.3 * Math.sin(d * 0.3)) + Math.sin(d * 0.21 + c.off) * 0.0035 * Math.min(1, T.v / 12); c.body.position.y = Math.sin(d * 0.5) * 0.012 * Math.min(1, Math.abs(T.v) / 10);
        if (c.dw) { var an = T.D / c.wr; c.dw.forEach(function (w) { w.rotation.x = an; }); c.rods.forEach(function (r) { var y = -r.s * Math.cos(an) * r.r, z = -r.s * Math.sin(an) * r.r; r.a.position.y = c.wr + y; r.a.position.z = r.az + z; r.b.position.y = c.wr + y; r.b.position.z = r.bz + z; r.b.rotation.x = Math.atan2(y, 2.1); }); }
      });
    },
    flip: function () { var it = this.cur(); if (!it.site) return false; var s = this.D - it.st, nh = V.clamp(it.L - s + this.len, this.len + 6, it.L - 45), n = N.stItem(it.site, -it.dir, it.side); n.st = 0; this.path = [n]; this.D = nh; this.v = 0; return true; },
    /* vzdialenosť k bodu trasy (index vzorky) pred čelom vlaku; null, ak tam nevedie nastavená cesta */
    distTo: function (L, idx, items) { for (var i = 0; i < items.length; i++) { var t = items[i]; if (t.link !== L) continue; var S = t.seg, i0 = S.i0; if (idx < i0 || idx > i0 + S.N) continue; return t.st + (t.dir > 0 ? idx - i0 : i0 + S.N - idx) * S.ds - this.D; } return null; },
    remove: function (scene) { this.cars.forEach(function (c) { V.dispose(c.g); }); }
  };
  N._a = {}; N._b = {};

  /* najkratšia cesta: stav = (stanica, smer jazdy); otočenie vlaku stojí 200 m */
  N.route = function (s, dir, target, wantBuild) {
    var Q = [{ s: s, d: dir, c: 0, p: null }], best = {}, n = 0;
    while (Q.length && n++ < 1500) {
      Q.sort(function (a, b) { return a.c - b.c; }); var q = Q.shift(), k = q.s.key + '|' + q.d; if (best[k]) continue; best[k] = 1;
      if (q.s === target) { var o = []; while (q.p) { o.unshift(q); q = q.p; } return o; }
      if (!best[q.s.key + '|' + -q.d]) Q.push({ s: q.s, d: -q.d, c: q.c + 200, p: q, flip: 1 });
      var e = q.d > 0 ? 1 : 0; W.linksOf(q.s).forEach(function (L) { var bt = W.built(L); if (W.endOf(L, q.s) !== e || (!bt && !wantBuild)) return; var t = W.other(L, q.s); if (Math.abs(t.i - s.i) + Math.abs(t.j - s.j) > 14) return; Q.push({ s: t, d: W.endOf(L, t) === 0 ? 1 : -1, c: q.c + L.L + 240 + (bt ? 0 : 3000), p: q, link: L }); });
    }
    return null;
  };
  /* dostupné stanice po postavených tratiach */
  N.reach = function (s, max) { var o = [{ s: s, d: 0 }], seen = {}; seen[s.key] = 1; for (var i = 0; i < o.length && o.length < 80; i++) { var q = o[i]; if (q.d >= max) continue; W.linksOf(q.s).forEach(function (L) { if (!W.built(L)) return; var t = W.other(L, q.s); if (seen[t.key]) return; seen[t.key] = 1; o.push({ s: t, d: q.d + 1 }); }); } return o; };
};
