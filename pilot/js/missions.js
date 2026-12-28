'use strict';
/* ===== Pilot – úlohy: skladajú sa z krokov (vzlet, zhoz, hasenie, fotenie, naháňačka, záchrana, pristátie…) ===== */
(function () {
  var T = THREE, W = P.W, F = P.F, C = P.clamp, ST = P.ST = {}, num = P.num;
  function hd(x, z) { return Math.hypot(x - F.pos.x, z - F.pos.z); }
  function inScene(o) { P.scene.add(o); return o; }
  function out(o) { if (!o) return; P.scene.remove(o); o.traverse(function (m) { if (m.geometry && !m.geometry.keep && P.G.box !== m.geometry) m.geometry.dispose(); }); }
  function v3(x, y, z) { return new T.Vector3(x, y, z); }
  /* svetelný stĺp nad cieľom */
  var beamT = null; function beam(x, y, z, col, h) { if (!beamT) { var c = document.createElement('canvas'); c.width = 4; c.height = 128; var q = c.getContext('2d'), g = q.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.5)'); q.fillStyle = g; q.fillRect(0, 0, 4, 128); beamT = new T.CanvasTexture(c); } var m = new T.Mesh(new T.CylinderGeometry(7, 7, h || 260, 18, 1, true), new T.MeshBasicMaterial({ map: beamT, color: col, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.AdditiveBlending })); m.position.set(x, y + (h || 260) / 2, z); m.renderOrder = 3; m.onBeforeRender = function () { m.material.opacity = C((hd(m.position.x, m.position.z) - 45) / 160, 0, 1); }; return inScene(m); }
  /* predpoveď dopadu */
  function impact(kind) { // 0 debna s padákom, 1 voda
    var h = Math.max(2, F.pos.y - F.sp.gh - W.G(F.pos.x, F.pos.z)), t, k, w = F.wind || { x: 0, z: 0 }; if (kind) { t = Math.sqrt(2 * h / 15); k = (1 - Math.exp(-.35 * t)) / .35; } else { t = h / 15 + .5; k = (1 - Math.exp(-1.1 * t)) / 1.1; }
    return { x: F.pos.x + F.vel.x * k + (kind ? 0 : w.x * t * .5), z: F.pos.z + F.vel.z * k + (kind ? 0 : w.z * t * .5), t: t };
  }
  function Mark() { var m = this.m = new T.Mesh(new T.RingGeometry(9, 12, 28, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, depthTest: false, fog: false })); m.renderOrder = 8; inScene(m); this.set = function (p, on) { m.position.set(p.x, W.G(p.x, p.z) + 1.5, p.z); m.material.color.setHex(on ? 0x46ff5a : 0xffffff); m.scale.setScalar(on ? 1.3 : 1); m.visible = F.pos.y - m.position.y > 8; }; this.end = function () { out(m); }; }

  /* ---------- vzlet ---------- */
  ST.takeoff = function () {
    return { ic: '🛫', begin: function () { P.say(P.easy() ? 'Drž veľké tlačidlo a letíme!' : F.heli ? 'Páku hore a vrtuľník sa vznesie.' : 'Páku plynu hore. Keď sa rozbehneme, potiahni prstom nahor.'); this.h = F.heli ? 14 : 45; }, upd: function () { return !F.ground && F.alt > this.h; }, auto: function (a) { a.sx = 0; a.sy = F.heli ? 0 : F.v > F.vs * 1.15 || !F.ground ? .55 : 0; a.thr = F.heli ? .35 : 1; } };
  };
  /* ---------- let k bodu, cestou zlaté krúžky ---------- */
  ST.go = function (o) { // {x,z,y?,r,say,cells}
    return {
      ic: o.ic || '🧭', begin: function () {
        this.y = o.y || Math.max(W.G(o.x, o.z) + 150, 190); this.tgt = v3(o.x, this.y, o.z); if (o.say) P.say(o.say); this.co = []; this.k = 0; if (o.cells) { this.cells = o.cells; }
        var n = Math.min(7, Math.floor(hd(o.x, o.z) / 420) - 1), dx = o.x - F.pos.x, dz = o.z - F.pos.z, L = Math.hypot(dx, dz) || 1, r = P.rng(o.x * 7 | 0); if (F.heli) n = 0;
        for (var i = 1; i <= n; i++) { var t = i / (n + 1), s = Math.sin(i * 1.4 + r() * 2) * 90, x = F.pos.x + dx * t - dz / L * s, z = F.pos.z + dz * t + dx / L * s, y = Math.max(W.G(x, z), W.G(x + dx / L * 200, z + dz / L * 200)) + 95 + r() * 60, m = P.ringMesh(22, 0xffc21e); m.position.set(x, y, z); m.rotation.y = Math.atan2(-dx, -dz); this.co.push(inScene(m)); }
        this.ce = (o.cells || []).map(function (c) { return { x: c.x, z: c.z, r: c.r, t: 0 }; });
      },
      upd: function (dt) {
        var self = this; this.co = this.co.filter(function (m) { var d = m.position.distanceTo(F.pos); m.scale.setScalar(1 + .06 * Math.sin(P.U.time.value * 4)); if (d < 27 + F.size * .3) { P.A.star(self.k++); P.M.coin(5); P.M.burst(m.position, 1, .8, .2); out(m); return false; } return true; });
        F.turb = F.turb0; if (this.ce) this.ce.forEach(function (c) { for (var i = 0; i < 2; i++) if (Math.random() < dt * 9) { var a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * c.r; P.PA.add(c.x + Math.cos(a) * q, 60 + Math.random() * 420, c.z + Math.sin(a) * q, 4, 6, 0, 5, 120, 220, .16, .17, .22, .75); } var d = hd(c.x, c.z); c.on = d < c.r; if (Math.random() < dt * .22) W.bolt(c.x + (Math.random() - .5) * c.r, 460, c.z + (Math.random() - .5) * c.r); if (c.on) { F.turb = F.turb0 + 1.8 * (1 - d / c.r) + .8; c.t += dt; if (c.t > 1.6 && !P.easy()) { c.t = -3; W.bolt(F.pos.x, 520, F.pos.z); F.shake = 1; P.M.hit('Pozor, blesk! Obleť čierny mrak.'); } } });
        return hd(o.x, o.z) < (o.r || 260);
      }, end: function () { this.co.forEach(out); F.turb = F.turb0; },
      auto: function (a) { var t = this.tgt, x = t.x, z = t.z, d = hd(x, z); (this.ce || []).forEach(function (c) { var dx = c.x - F.pos.x, dz = c.z - F.pos.z, dd = Math.hypot(dx, dz), ux = (t.x - F.pos.x) / d, uz = (t.z - F.pos.z) / d, al = dx * ux + dz * uz, la = dx * uz - dz * ux; if (al > -50 && al < 1400 && al < d && Math.abs(la) < c.r + 170) { var s = la > 0 ? -1 : 1, q = c.r + 230; x = c.x + uz * s * q; z = c.z - ux * s * q; if (dd < c.r + 230) { x += ux * 300; z += uz * 300; } } }); var y = t.y, b = null, bd = 900; this.co.forEach(function (m) { var e = m.position.distanceTo(F.pos), al = (m.position.x - F.pos.x) * F.dir.x + (m.position.z - F.pos.z) * F.dir.z; if (al > e * .75 && e < bd) { bd = e; b = m.position; } }); if (b && x === t.x) { x = b.x; y = b.y; z = b.z; } P.M.apply(a, F.steer(x, y, z, {})); }
    };
  };
  /* ---------- pristátie ---------- */
  ST.land = function (s, o) {
    o = o || {}; var N = 6, am = s.deck ? 105 : 60;
    return {
      ic: '🛬', dest: s, begin: function () { F.strip = s; if (s.deck) F.decks = [s]; if (F.heli) { this.tgt = v3(s.x, s.h, s.z); this.bm = beam(s.x, s.h, s.z, 0x5affa0); this.pd = P.targetPad(15); this.pd.position.set(s.x, s.h + .6, s.z); inScene(this.pd); P.say(o.say || 'Leť na letisko a pristaň na terči. Páku celkom dolu.'); return; } this.mk = []; this.pick(); P.say(o.say || (P.easy() ? 'Ideme pristáť na letisku ' + s.name + '.' : 'Leť cez zelené kruhy k dráhe ' + s.name + '.')); },
      gate: function (i) { var u = s.len / 2 + [1700, 1300, 950, 640, 380, 175][i], e = this.e; return v3(s.x + s.dx * u * e, s.h + 9 + (u - s.len / 2 + am) * (o.dead ? .125 : .078), s.z + s.dz * u * e); },
      pick: function () { // z ktorej strany
        var b = 1e9, self = this; [-1, 1].forEach(function (e) { self.e = e; var g = self.gate(0), dx = g.x - F.pos.x, dz = g.z - F.pos.z, d = Math.hypot(dx, dz), cs = d < 60 ? 1 : (dx * -s.dx * e + dz * -s.dz * e) / d, q = d + 1000 * (1 - cs); if (q < b) { b = q; self.be = e; } }); this.e = this.be; if (o.e) this.e = o.e; this.k = 0; this.mk.forEach(out); this.mk = [];
        for (var i = 0; i < N; i++) { var p = this.gate(i), m = P.ringMesh(i ? 30 - i * 1.5 : 42, 0x46ff7a); m.position.copy(p); m.rotation.y = Math.atan2(s.dx, s.dz); this.mk.push(inScene(m)); } this.tgt = this.gate(0); this.yl = Math.atan2(s.dx * this.e, s.dz * this.e);
      },
      upd: function (dt) {
        if (F.heli) { var d0 = hd(s.x, s.z); this.bm.visible = d0 > 60; if (F.ground && d0 < 17) return true; if (F.ground && d0 < 80 && !this.w) { this.w = 1; P.say('Ešte kúsok, priamo na terč.'); } if (!F.ground) this.w = 0; return false; }
        if (F.ground) { if (F.v < 1.2 && this.td) { return true; } F.brake = true; return false; } F.brake = false;
        var u = ((F.pos.x - s.x) * s.dx + (F.pos.z - s.z) * s.dz) * this.e, v = Math.abs((F.pos.x - s.x) * s.dz - (F.pos.z - s.z) * s.dx); this.u = u; this.v = v;
        if (this.k < N) { var g = this.gate(this.k), d = g.distanceTo(F.pos), r = this.k ? 38 : 110; if (d < r || (this.k > 0 && u < g.dot(v3(s.dx * this.e, 0, s.dz * this.e)) - (s.x * s.dx + s.z * s.dz) * this.e - 10)) { if (d < r + 12) { P.A.ring(); P.M.burst(g, .3, 1, .5); this.hits = (this.hits || 0) + 1; } this.mk[this.k].visible = false; this.k++; if (this.k === 1) { if (o.dead && !F.noEng) { F.noEng = true; P.A.alarm(); P.say('Motor vysadil! Nič sa nedeje, plachti dolu cez kruhy až na dráhu.'); P.M.pop('⚠️'); } else if (!P.easy()) P.say('Uber plyn a drž sa v kruhoch.'); } if (this.k === N) P.say('Jemne dosadni.', true); } }
        for (var i = 0; i < N; i++) { this.mk[i].userData.m.color.setHex(i === this.k ? 0x46ff7a : 0x2a8a50); this.mk[i].scale.setScalar(i === this.k ? 1 + .05 * Math.sin(P.U.time.value * 6) : .85); }
        this.tgt = this.k < N ? this.gate(this.k) : v3(s.x + s.dx * this.e * (s.len / 2 - 60), s.h + 4, s.z + s.dz * this.e * (s.len / 2 - 60)); F.gearDn = this.k > 0;
        if (this.k > 0 && (u < -s.len / 2 - 30 || v > 700 || (u > s.len / 2 + 2500))) { if (F.noEng) F.noEng = false; P.say('Nevadí, obletíme to a skúsime ešte raz.'); P.M.stat.again++; this.pick(); }
        return false;
      },
      touch: function (vy, sf) { var on = P.onStrip(s, F.pos.x, F.pos.z, 4); if (!on && !F.heli) { P.say('To nie je dráha. Pridaj plyn a vzlietni znova.'); F.brake = false; this.td = false; return; } this.td = true; if (F.heli) { P.A.tyre(.4); return; } var q = vy < 2.6 ? 3 : vy < 5 ? 2 : 1; P.M.stat.land = Math.min(P.M.stat.land || 3, q); P.A.tyre(.4 + vy * .08); F.shake = vy * .06; P.M.pop(['', '👍', '⭐⭐', '⭐⭐⭐'][q]); for (var i = 0; i < 10; i++) P.PA.add(F.pos.x + (Math.random() - .5) * 5, F.pos.y - F.sp.gh + .4, F.pos.z + (Math.random() - .5) * 5, F.vel.x * .3, 1, F.vel.z * .3, 1.2, 1.5, 6, .8, .8, .82, .5); },
      offstrip: function () { return F.ground && !P.onStrip(s, F.pos.x, F.pos.z, 6); },
      end: function () { (this.mk || []).forEach(out); out(this.bm); out(this.pd); F.brake = false; F.gearDn = false; F.noEng = false; },
      auto: function (a) {
        if (F.heli) { var q = F.steer(s.x, 0, s.z, {}); P.M.apply(a, q); a.thr = q.d < 6 && F.v < 4 ? 0 : q.d < 60 ? .1 : .4; return; }
        if (F.ground) { a.sx = C((P.wrapA(F.yaw - this.yl)) * 3 + ((F.pos.x - s.x) * -Math.cos(this.yl) + (F.pos.z - s.z) * Math.sin(this.yl)) * -.03, -1, 1); a.sy = 0; a.thr = 0; return; }
        if (this.k === 0) { P.M.apply(a, F.steer(this.tgt.x, this.tgt.y, this.tgt.z, { thr: hd(this.tgt.x, this.tgt.z) < 900 ? .35 : .7 })); return; }
        var u = Math.max(this.u, 0), la = C(u - 330, -s.len / 2, 3000), px = s.x + s.dx * this.e * la, pz = s.z + s.dz * this.e * la, uo = u - s.len / 2 + am, gy = s.h + F.sp.gh + 2 + Math.max(0, uo) * (o.dead ? .12 : .076), bot = F.pos.y - F.sp.gh - s.h;
        var q2 = F.steer(px, 0, pz, { low: 1, noExt: 1 }); a.sx = q2.sx; var vt = F.vs * 1.38, wantV = -F.v * (o.dead ? .12 : .076) + (gy - F.pos.y) * .5; if (uo < 40 || bot < 9) { wantV = -Math.max(1.1, bot * .28); vt = F.vs * 1.24; } var sink = F.v < F.vs * 1.22 ? (F.vs * 1.22 - F.v) * .42 : 0, sl = Math.asin(C((wantV + sink) / F.v, -.45, .4)); a.sy = C(sl > 0 ? sl / .55 : sl / .5, -1, 1) + (sl - F.pitch) * 1.2; a.sy = C(a.sy, -1, 1); a.thr = C(.0 + (vt - F.v) * .12, 0, 1);
      }
    };
  };
  /* ---------- preteky cez kruhy ---------- */
  ST.race = function (o) { // {pts, riv, trick}
    return {
      ic: '🏁', begin: function () {
        var self = this; this.k = 0; this.miss = 0; this.pts = o.pts; this.mk = o.pts.map(function (p, i) { var q = o.pts[i + 1] || p, b = o.pts[i - 1] || F.pos, m = P.ringMesh(26, 0xffc21e); m.position.copy(p); m.rotation.y = Math.atan2(-(q.x - b.x), -(q.z - b.z)); m.visible = false; return inScene(m); }); this.t = 0; P.say(o.riv ? 'Preteky! Preleť cez všetky kruhy a predbehni ostatných.' : 'Leť cez všetky zlaté kruhy.');
        this.riv = []; for (var i = 0; i < (o.riv || 0); i++) { var pm = P.planeModel(P.SPECS[[2, 8, 2][F.sp.kind === 1 ? 1 : i]], P.PAINTS[[4, 9, 7][i]]); pm.rotation.order = 'YXZ'; inScene(pm); this.riv.push({ o: pm, k: 0, p: F.pos.clone().add(v3((i + 1) * 26 * (i % 2 ? 1 : -1), 12, 0)), yaw: F.yaw, pitch: 0, roll: 0, v: F.v, sp: .8 + i * .05, ph: i * 2.4 }); }
      },
      upd: function (dt) {
        var self = this, n = this.pts.length, p = this.pts[this.k]; this.t += dt; this.tgt = p;
        this.mk.forEach(function (m, i) { var j = i - self.k; m.visible = j >= 0 && j < 4; m.userData.m.color.setHex(j === 0 ? 0xffc21e : 0xb87818); m.scale.setScalar(j === 0 ? 1 + .05 * Math.sin(self.t * 6) : .85); });
        var d = p.distanceTo(F.pos), q = this.pts[this.k + 1], fw = this.mk[this.k].rotation.y, al = (F.pos.x - p.x) * -Math.sin(fw) + (F.pos.z - p.z) * -Math.cos(fw); if (d < 30 + F.size * .3) { P.A.star(this.k); P.M.burst(p, 1, .8, .2); P.M.coin(3); this.k++; } else if (al > 40 && d < 420) { this.miss++; P.A.nope(); this.k++; }
        this.riv.forEach(function (r, i) { if (r.k >= n) r.k = n - 1; var g = self.pts[r.k], dx = g.x - r.p.x, dy = g.y + Math.sin(self.t + r.ph) * 6 - r.p.y, dz = g.z - r.p.z, L = Math.hypot(dx, dz) || 1, a = P.wrapA(Math.atan2(-dx, -dz) - r.yaw); r.yaw += C(a * 1.6, -.75, .75) * dt; r.roll = P.damp(r.roll, C(a * 1.6, -1, 1), 3, dt); r.pitch = P.damp(r.pitch, C(Math.atan2(dy, L), -.5, .5), 2, dt); var lead = (r.k - self.k) + (hd(g.x, g.z) - L) / 500, v = F.vm * (r.sp * (.86 + .14 * o.d)) * (1 - C(lead * .16, -.12, .3)); r.v = P.damp(r.v, v, .8, dt); var c = Math.cos(r.pitch); r.p.x -= Math.sin(r.yaw) * c * r.v * dt; r.p.y = Math.max(W.G(r.p.x, r.p.z) + 12, r.p.y + Math.sin(r.pitch) * r.v * dt); r.p.z -= Math.cos(r.yaw) * c * r.v * dt; r.o.position.copy(r.p); r.o.rotation.set(r.pitch, r.yaw, r.roll); P.spin(r.o, dt, 1); if (L < 45 && !r.fin) { if (r.k === n - 1) r.fin = true; else r.k++; } r.pr = r.k * 1000 - L + (r.fin ? 1e6 : 0); });
        if (this.k < n) { var me = this.k * 1000 - d; this.rank = 1 + this.riv.filter(function (r) { return r.pr > me; }).length; }
        if (this.k >= n) { if (o.riv) { P.M.stat.rank = this.rank; P.say(this.rank === 1 ? 'Prvé miesto! Si víťaz!' : this.rank === 2 ? 'Druhé miesto! Výborne.' : 'Tretie miesto. Dobrý let.'); P.A.fanfare(); } P.M.stat.miss += this.miss; return true; } return false;
      },
      goal: function () { return (o.riv ? this.rank + '. ' : '') + '<small>' + Math.min(this.k, this.pts.length) + '/' + this.pts.length + '</small>'; },
      end: function () { this.mk.forEach(out); this.riv.forEach(function (r) { out(r.o); }); }, auto: function (a) { var p = this.pts[Math.min(this.k, this.pts.length - 1)]; P.M.apply(a, F.steer(p.x, p.y, p.z, { low: 1, thr: 1, noExt: 1 })); }
    };
  };
  P.course = function (r, x, z, yaw, n, d, y0) { // náhodná trať nad terénom
    var o = [], y = y0, b = 0; for (var i = 0; i < n; i++) { b = C(b + (r() - .5) * (.7 + d * .7), -.65 - d * .3, .65 + d * .3); yaw += b; var st = 430 + r() * 130; x -= Math.sin(yaw) * st; z -= Math.cos(yaw) * st; var g = 0; for (var q = 0; q < 5; q++) g = Math.max(g, W.G(x + Math.sin(yaw) * st * q / 5, z + Math.cos(yaw) * st * q / 5)); g = Math.max(g + 38, W.G(x, z) + 45); y = C(g + r() * 70, y - 120, y + 130); if (y < g) y = g; o.push(v3(x, y, z)); } return o;
  };
  /* ---------- zhadzovanie debien ---------- */
  ST.drop = function (o) { // {pts:[{x,z}], r}
    return {
      ic: '📦', begin: function () { this.i = 0; this.cr = []; this.mark = new Mark(); this.pads = o.pts.map(function (p) { var m = P.targetPad(o.r); P.drape(m, p.x, p.z, 1); inScene(m); var g = v3(p.x, W.G(p.x, p.z), p.z), h = P.person([0xe8483a, 0x3a8ee0, 0xf6b81e][Math.random() * 3 | 0], true); h.position.set(p.x + o.r + 4, W.G(p.x + o.r + 4, p.z), p.z); h.scale.setScalar(1.6); inScene(h); return { m: m, p: g, h: h, b: beam(p.x, g.y, p.z, 0xff7a4a) }; }); this.pass = 0; P.say(P.easy() ? 'Keď tlačidlo svieti, ťukni a zhoď balík.' : 'Zhoď balík na terč. Keď je krúžok zelený, stlač tlačidlo.'); },
      upd: function (dt) {
        var p = this.pads[this.i], self = this; this.tgt = p ? v3(p.p.x, p.p.y + 90, p.p.z) : null; this.pads.forEach(function (q) { P.wave(q.h, P.U.time.value); }); var im = impact(0), wait = this.cr.length; this.cool = Math.max(0, (this.cool || 0) - dt);
        this.ok = false; if (p) { var d = Math.hypot(im.x - p.p.x, im.z - p.p.z); this.ok = d < o.r * (P.easy() ? 3 : 1); this.mark.set(im, this.ok); this.dd = d; } else this.mark.m.visible = false;
        this.act = p && !wait ? { ic: '📦', hot: this.ok, fn: function () { self.rel(); } } : null;
        this.cr = this.cr.filter(function (c) { c.t += dt; if (c.vy < 12) c.vy += 15 * dt; c.vy = Math.min(c.vy, 15); if (c.home) { var q = c.home; c.x = P.damp(c.x, q.x, 1.6, dt); c.z = P.damp(c.z, q.z, 1.6, dt); } else { c.vx = P.damp(c.vx, F.wind.x * .5, 1.1, dt); c.vz = P.damp(c.vz, F.wind.z * .5, 1.1, dt); c.x += c.vx * dt; c.z += c.vz * dt; } c.y -= c.vy * dt; var ch = c.o.userData.ch; ch.scale.setScalar(C(c.t * 2 - .4, .05, 1)); c.o.position.set(c.x, c.y, c.z); c.o.rotation.z = Math.sin(c.t * 3) * .15; var g = W.G(c.x, c.z); if (c.y > g + 1.5) return true; ch.visible = false; c.o.rotation.z = 0; var q2 = self.pads[self.i], dd = Math.hypot(c.x - q2.p.x, c.z - q2.p.z);
          if (dd < o.r * 1.12 || c.home) { P.A.good(); P.A.buy(); P.M.burst(c.o.position, 1, .6, .2); P.M.coin(15); if (dd < o.r * .35) { P.M.pop('🎯'); P.M.coin(10); } else P.M.pop('👍'); out(q2.b); self.i++; self.left = c.o; self.done = self.done || []; self.done.push(c.o); P.say(self.i < self.pads.length ? 'Trafil si! Ideme na ďalší terč.' : 'Výborne, všetko doručené!'); } else { P.A.nope(); P.M.stat.miss++; P.say('Vedľa. Obleť to a skús znova.'); setTimeout(function () { out(c.o); }, 1500); } return false; });
        return this.i >= this.pads.length;
      },
      rel: function () { if (this.cool > 0) return; this.cool = 1; var c = { o: inScene(P.crate()), x: F.pos.x, y: F.pos.y - F.sp.gh, z: F.pos.z, vx: F.vel.x, vy: 1, vz: F.vel.z, t: 0 }; if (this.ok && P.easy()) c.home = this.pads[this.i].p; this.cr.push(c); P.A.whoosh(); }, goal: function () { return this.i + '<small>/' + o.pts.length + '</small>'; },
      end: function () { this.mark.end(); this.pads.forEach(function (p) { out(p.m); out(p.h); out(p.b); }); (this.done || []).forEach(out); this.cr.forEach(function (c) { out(c.o); }); },
      auto: function (a) { var p = this.pads[this.i]; if (!p) { P.M.apply(a, F.steer(F.pos.x + F.dir.x * 500, 200, F.pos.z + F.dir.z * 500)); return; } if (F.heli) { P.M.apply(a, F.steer(p.p.x, 0, p.p.z, { thr: .2 })); a.act = this.ok; return; } P.M.apply(a, F.steer(p.p.x, p.p.y + 85, p.p.z, { thr: hd(p.p.x, p.p.z) < 900 ? .45 : .9 })); a.act = this.ok; }
    };
  };
  /* ---------- hasenie lesa ---------- */
  ST.fire = function (o) { // {pts, water, max, grow}
    return {
      ic: '🔥', begin: function () { var self = this; this.f = o.pts.map(function (p) { return { x: p.x, z: p.z, y: W.G(p.x, p.z), h: 1 }; }); this.n0 = this.f.length; this.out = 0; this.gt = o.grow; this.mark = new Mark(); this.bm = beam(o.water.x, 0, o.water.z, 0x5ac0ff, 200); this.dr = null; F.tank = F.heli ? 1 : F.tank; this.tr = []; this.f.forEach(function (f) { self.burn(f); }); this.hint = 0; P.say(P.easy() ? 'Horí les! Naberieme vodu z jazera a uhasíme ho.' : 'Horí les! Preleť tesne nad vodou a naber ju do nádrže.'); },
      burn: function (f) { var r = Math.random, o1 = new T.Group(), b = new P.Builder(); for (var i = 0; i < 9; i++) { var a = r() * 6.28, q = 6 + r() * 26, x = Math.cos(a) * q, z = Math.sin(a) * q, y = W.G(f.x + x, f.z + z) - f.y; b.add(P.G.cone, 0x2a2320, x, y + 5, z, 0, 0, 0, 1.6, 10, 1.6); } o1.add(new T.Mesh(b.build(), P.mat.prop)); var g = new T.CircleGeometry(36, 24, 0, 6.2832); g = new T.RingGeometry(.1, 36, 24, 4); g.rotateX(-Math.PI / 2); var m = new T.Mesh(g, new T.MeshBasicMaterial({ map: P.mat.shadow.map, color: 0x0c0806, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); P.drape(m, f.x, f.z, 1); inScene(m); o1.position.set(f.x, f.y, f.z); inScene(o1); this.tr.push(o1, m); },
      upd: function (dt) {
        var self = this, r = Math.random, nf = null, bd = 1e9, live = this.f.filter(function (f) { return f.h > 0; });
        live.forEach(function (f) { var k = f.h, vis = hd(f.x, f.z) < 5200; if (!vis) return; f.h = Math.min(1, f.h + dt * .015); for (var i = 0; i < 2; i++) if (r() < dt * 13 * k) { var a = r() * 6.28, q = r() * 24; P.PG.add(f.x + Math.cos(a) * q, f.y + 3, f.z + Math.sin(a) * q, 0, 9 + r() * 9, 0, .8 + r() * .5, 17 * k + 5, 5, 1, .42 + r() * .2, .1, .85); } if (r() < dt * 3.2) P.PA.add(f.x, f.y + 22, f.z, 6 + F.wind.x * .5, 17, F.wind.z * .5, 7, 22, 100, .34, .32, .32, .42); });
        if (!P.easy() && live.length && live.length < o.max && this.f.length < o.lim && (this.gt -= dt) < 0) { this.gt = o.grow; var s = live[r() * live.length | 0], a = r() * 6.28, x = s.x + Math.cos(a) * 60, z = s.z + Math.sin(a) * 60; if (W.H(x, z) > 4) { var nw = { x: x, z: z, y: W.G(x, z), h: .6 }; this.f.push(nw); this.burn(nw); P.say('Oheň sa šíri! Rýchlo!', true); } }
        if (F.skim || (F.heli && W.H(F.pos.x, F.pos.z) < 0 && F.alt < 16)) { var t0 = F.tank; F.tank = Math.min(F.cap, F.tank + dt * F.cap / (P.easy() ? 1.2 : 2)); if (t0 < F.cap && F.tank >= F.cap) { P.A.good(); P.M.pop('💧'); P.say('Nádrž je plná. Hore a na oheň!'); } if (r() < dt * 3) P.A.splash(); }
        var im = impact(1); live.forEach(function (f) { var d = Math.hypot(f.x - im.x, f.z - im.z); if (d < bd) { bd = d; nf = f; } }); this.ok = F.tank > .15 && nf && bd < (P.easy() ? 105 : 44); this.mark.set(im, this.ok); if (F.tank < .15) this.mark.m.visible = false;
        var need = F.tank < .15, best = null, b2 = 1e9; live.forEach(function (f) { var d = hd(f.x, f.z); if (d < b2) { b2 = d; best = f; } }); this.tf = best; this.need = need; this.bm.visible = need || (F.skim && F.tank < F.cap); this.tgt = need ? v3(o.water.x, 3, o.water.z) : best ? v3(best.x, best.y + 60, best.z) : null; this.act = F.tank > .15 ? { ic: '💧', hot: this.ok, fn: function () { if (!self.dr) { self.dr = { t: 0, home: P.easy() && self.ok ? nf : null }; P.A.drop(); } } } : null;
        if (this.dr) { this.dr.t += dt; F.tank = Math.max(0, F.tank - dt * .95); var im2 = impact(1), hx = im2.x, hz = im2.z; if (this.dr.home) { hx = this.dr.home.x; hz = this.dr.home.z; } for (var i = 0; i < 5; i++) if (r() < dt * 60) P.PA.add(F.pos.x + (r() - .5) * 3, F.pos.y - F.sp.gh * .6, F.pos.z + (r() - .5) * 3, F.vel.x + (r() - .5) * 9, F.vel.y - 3, F.vel.z + (r() - .5) * 9, im2.t * .95 + .3, 4, 24, .82, .92, 1, .62, 15, .35); live.forEach(function (f) { var d = Math.hypot(f.x - hx, f.z - hz); if (d < 110) (self.q = self.q || []).push({ f: f, t: self.dr.home ? .7 : im2.t, a: dt * 3.4 * (1 - d / 125) }); }); if (F.tank <= 0 || this.dr.t > 1) this.dr = null; }
        if (this.q) this.q = this.q.filter(function (q) { q.t -= dt; if (q.t > 0) return true; var f = q.f; if (f.h > 0) { f.h -= q.a; if (r() < .35) P.PA.add(f.x + (r() - .5) * 40, f.y + 4, f.z + (r() - .5) * 40, 3, 13, 0, 3, 14, 48, .93, .95, .97, .6); if (f.h <= 0) { self.out++; P.A.hiss(); P.A.good(); P.M.pop('💦'); P.M.coin(12); P.say(live.length > 1 ? 'Uhasené! Ostáva ' + num(live.length - 1, 'oheň', 'ohne', 'ohňov') + '.' : 'Les je zachránený! Si hrdina!'); } } return false; });
        return !live.length;
      },
      goal: function () { var n = this.f.filter(function (f) { return f.h > 0; }).length; return n + ' <span class="tank"><u style="height:' + Math.round(F.tank / F.cap * 100) + '%"></u></span>'; }, end: function () { this.mark.end(); out(this.bm); this.tr.forEach(out); },
      auto: function (a) {
        if (this.need || (F.skim && F.tank < F.cap * .97)) { var w = o.water, d = hd(w.x, w.z); if (F.heli) { P.M.apply(a, F.steer(w.x, 0, w.z, { thr: d < 40 ? .02 : .3 })); if (d < 40) a.thr = .045; return; } P.M.apply(a, F.steer(w.x, d < 420 ? -30 : 60 + d * .08, w.z, { low: d < 1000, thr: d < 900 ? .45 : .7 })); if (d < 170 || F.skim) { a.sx = F.skim ? 0 : a.sx; a.sy = F.alt > 1.5 ? C(-F.alt * .06, -.7, 0) : 0; } if (!F.skim && d < 900) { var gz = F.ahead(2); if (gz > 1) a.sy = Math.max(a.sy, C((gz + 14 - F.pos.y) / 40, -1, 1)); } return; }
        var f = this.tf; if (!f) { P.M.apply(a, F.steer(F.pos.x + F.dir.x * 500, 200, F.pos.z + F.dir.z * 500)); return; } P.M.apply(a, F.steer(f.x, f.y + 62, f.z, { thr: F.heli ? .3 : .5 })); a.act = this.ok;
      }
    };
  };
  /* ---------- fotenie ---------- */
  ST.photo = function (o) { // {s: letisko, ktorého pamiatku fotíme}
    var l = o.s.lm;
    return {
      ic: '📷', begin: function () { this.ty = W.lmType(o.s); this.cy = l.h + (this.ty === 'balony' ? 120 : l.top * .55); this.c = v3(l.x, this.cy, l.z); this.tgt = v3(l.x, this.cy + 60, l.z); this.n = 0; P.say('Nájdi ' + P.LM[this.ty].a + ' a odfoť. Musí byť v rámiku a zblízka.'); P.UI.frame(true); },
      upd: function () { var self = this, d = this.c.distanceTo(F.pos), q = this.c.clone().project(P.cam); this.ok = q.z < 1 && Math.abs(q.x) < .42 && Math.abs(q.y) < .55 && d < (P.easy() ? 1100 : 720) && d > 60; P.UI.frame(true, this.ok); this.act = { ic: '📷', hot: this.ok, fn: function () { P.A.shut(); P.UI.flash(); if (self.ok) { P.UI.snap(self.ty); self.done = true; P.M.coin(20); P.M.stat.photo = P.LM[self.ty].a; P.say('Nádherná fotka! Je v albume.'); } else { P.A.nope(); P.say(d > 720 ? 'Leť bližšie.' : 'Musí byť v rámiku.'); } } }; return this.done; },
      goal: function () { return P.LM[this.ty].e; }, end: function () { P.UI.frame(false); }, auto: function (a) { P.M.apply(a, F.steer(l.x + 40, this.cy + (F.heli ? 0 : 45), l.z, { thr: F.heli ? .3 : hd(l.x, l.z) < 1000 ? .45 : .9, far: 6 })); a.act = this.ok; }
    };
  };
  /* ---------- naháňačka vzdušného piráta ---------- */
  ST.chase = function (o) { // {need, sp}
    return {
      ic: '🥷', begin: function () { this.o = P.planeModel(P.SPECS[F.sp.kind === 1 ? 8 : 2], P.PAINTS[6]); this.o.rotation.order = 'YXZ'; inScene(this.o); this.yaw = F.yaw + .2; this.p = F.pos.clone().addScaledVector(F.dir, 420); this.p.y = Math.max(W.G(this.p.x, this.p.z) + 110, F.pos.y); this.t = 0; this.lk = 0; this.fl = 0; this.pitch = this.roll = 0; this.v = F.vm * .5; P.say('Vzdušný pirát ukradol poklad! Drž sa za ním a maj ho v krúžku.'); P.UI.lock(0); },
      upd: function (dt) {
        this.t += dt; var t = this.t, d = this.p.distanceTo(F.pos), a, i, g = 0; if (this.fin) { this.fin -= dt; this.p.y += 14 * dt; } var tu = Math.sin(t * .37) * .34 + Math.sin(t * .9 + 1) * .3 * o.sp + (this.fin ? 0 : 0); if (P.easy()) tu *= .45; this.yaw += tu * dt; this.roll = P.damp(this.roll, tu * 1.6, 2.4, dt); var want = d > 520 ? F.v * .72 : d < 170 ? Math.min(F.vm * .97, F.v * 1.14) : F.vm * (.62 + .16 * o.sp); if (d < 140) want = Math.max(want, F.v * 1.08); this.v = P.damp(this.v, want, .9, dt);
        for (i = 1; i < 6; i++) g = Math.max(g, W.G(this.p.x - Math.sin(this.yaw) * i * 110, this.p.z - Math.cos(this.yaw) * i * 110)); var y = g + 90 + 45 * Math.sin(t * .5), vy = C((y - this.p.y) * .6, -22, 26); this.p.x -= Math.sin(this.yaw) * this.v * dt; this.p.z -= Math.cos(this.yaw) * this.v * dt; this.p.y = Math.max(W.G(this.p.x, this.p.z) + 18, this.p.y + vy * dt); this.pitch = P.damp(this.pitch, vy / 70, 3, dt); this.o.position.copy(this.p); this.o.rotation.set(this.pitch, this.yaw, this.roll); P.spin(this.o, dt, 1); this.tgt = this.p; if (Math.random() < dt * 24) P.PA.add(this.p.x, this.p.y, this.p.z, 0, 0, 0, 2.4, 2, 7, this.fin ? .95 : .3, this.fin ? .95 : .3, this.fin ? .95 : .34, .5);
        var dx = this.p.clone().sub(F.pos), cs = dx.normalize().dot(F.dir), on = d < 430 && cs > (P.easy() ? .82 : .95); this.on = on; if (!this.fin) { this.lk = C(this.lk + (on ? dt / o.need : -dt / 14), 0, 1); if (on && (this.bp = (this.bp || 0) - dt) < 0) { this.bp = .5 - this.lk * .35; P.A.beep(false); } var q = this.p.clone().project(P.cam); P.UI.lock(this.lk, q.z < 1 ? q : null, on); if (this.lk >= 1) { this.fin = 2.6; P.A.fanfare(); P.M.coin(30); P.UI.lock(-1); P.say('Vzdáva sa! Poklad je zachránený!'); P.M.pop('💰'); } } return this.fin !== undefined && this.fin <= 0;
      },
      goal: function () { return Math.round(this.lk * 100) + '<small>%</small>'; }, end: function () { out(this.o); P.UI.lock(-1); },
      auto: function (a) { var d = this.p.distanceTo(F.pos), g = W.G(F.pos.x, F.pos.z); P.M.apply(a, F.steer(this.p.x - Math.sin(this.yaw) * d * .25, this.p.y, this.p.z - Math.cos(this.yaw) * d * .25, { noExt: 1, low: F.pos.y > F.ahead(3) + 50, thr: d > 330 ? .95 : d < 230 ? .35 : .6 })); }
    };
  };
  /* ---------- záchrana na lane ---------- */
  ST.winch = function (o) { // {pts:[{x,z,sea}]}
    return {
      ic: '🆘', begin: function () { this.i = 0; this.pr = 0; this.p = o.pts.map(function (p) { var y = W.G(p.x, p.z), g = new T.Group(); g.position.set(p.x, y, p.z); if (p.sea) { var b = P.boat(0xf0843a); g.add(b); g.userData.b = b; } var h = P.person(0xff7a1e, true); h.scale.setScalar(1.7); h.position.y = p.sea ? 2 : 0; h.position.z = p.sea ? 4 : 0; g.add(h); inScene(g); return { g: g, h: h, x: p.x, z: p.z, y: y, sea: p.sea, b: beam(p.x, y, p.z, 0xff5a3a) }; }); this.rope = inScene(new T.Mesh(P.G.cyl6, new T.MeshBasicMaterial({ color: 0x22262c }))); this.rope.visible = false; P.G.cyl6.keep = true; P.say(o.pts.length > 1 ? 'Ľudia potrebujú pomoc! Leť nad človeka a spusti lano.' : 'Niekto potrebuje pomoc! Leť nad neho a spusti lano.'); },
      upd: function (dt) {
        var p = this.p[this.i], self = this, t = P.U.time.value; if (!p) return true; this.p.forEach(function (q, i) { if (i < self.i) return; P.wave(q.h, t); if (q.sea) { q.g.position.y = Math.sin(t * 1.1 + i) * .8 - .6; q.g.rotation.z = Math.sin(t * .9 + i) * .13; } if (Math.random() < dt * 5 && hd(q.x, q.z) > 90) P.PA.add(q.x + 5, q.y + 3, q.z, 3, 9, 1, 5, 4, 22, 1, .45, .15, .7); }); this.tgt = v3(p.x, p.y + 25, p.z);
        var d = hd(p.x, p.z), low = F.alt < 62; this.near = d < (P.easy() ? 20 : 16) && low; F.dn = d < 70 ? 1 : 0; if (d < 40 && !low && !this.sl) { this.sl = 1; P.say('Teraz nižšie.', true); }
        this.act = this.near && !this.w ? { ic: '🪢', hot: true, fn: function () { self.w = 1; self.pr = 0; F.hold = true; P.A.click(); P.say('Lano ide dolu. Drž sa!', true); } } : null;
        if (this.w) { this.pr += dt / (P.easy() ? 3.4 : 4); var top = F.pos.y - 1, bot, h = p.h; F.pos.x = P.damp(F.pos.x, p.x, 1.4, dt); F.pos.z = P.damp(F.pos.z, p.z + (p.sea ? 4 : 0), 1.4, dt); if (this.pr < .45) bot = P.lerp(top, p.g.position.y + h.position.y + 2.6, this.pr / .45); else { if (!this.up) { this.up = 1; P.A.click(); inScene(h); this.hy = p.g.position.y + (p.sea ? 2 : 0); } var k = (this.pr - .45) / .55; bot = P.lerp(this.hy + 2.6, top - .6, k); h.position.set(F.pos.x, bot - 2.8, F.pos.z); h.rotation.y += dt * 1.2; } this.rope.visible = true; this.rope.position.set(F.pos.x, (top + bot) / 2, F.pos.z); this.rope.scale.set(.07, Math.max(.1, top - bot), .07); if (this.pr >= 1) { this.w = 0; this.up = 0; this.sl = 0; F.hold = false; this.rope.visible = false; out(h); out(p.b); this.i++; P.A.good(); P.M.coin(20); P.M.pop('🧡'); P.say(this.i < this.p.length ? 'Zachránený! Letíme pre ďalšieho.' : 'Všetci sú na palube!'); } } return false;
      },
      goal: function () { return this.i + '<small>/' + o.pts.length + '</small>'; }, end: function () { F.hold = false; this.p.forEach(function (p) { out(p.g); out(p.b); out(p.h); }); P.scene.remove(this.rope); },
      auto: function (a) { var p = this.p[this.i]; if (!p) return; var q = F.steer(p.x, 0, p.z, {}); P.M.apply(a, q); a.thr = q.d < 70 ? .22 : .35; if (this.w) { a.sx = a.sy = 0; } a.act = this.near; }
    };
  };
  /* ---------- stavanie s vrtuľníkom: diely na lane ---------- */
  ST.sling = function (o) { // {a:{x,z}, b:{x,z}, n}
    return {
      ic: '🏗️', begin: function () { var ya = W.G(o.a.x, o.a.z), yb = W.G(o.b.x, o.b.z), i, self = this; this.n = o.n; this.i = 0; this.H = 7; this.parts = []; for (i = 0; i < o.n; i++) { var b = new P.Builder(), c = [0xf4f4f0, 0xd8342c][i % 2]; if (i === o.n - 1) { b.add(new T.CylinderGeometry(6.4, 5, 4.4, 12), 0x274a63, 0, -1, 0); b.add(P.G.cone, 0xd8342c, 0, 3.4, 0, 0, 0, 0, 7.4, 4.6, 7.4); b.add(P.G.cyl6, 0xffffff, 0, 7, 0, 0, 0, 0, .2, 5, .2); } else { b.add(new T.CylinderGeometry(4.6 - i * .15, 4.75 - i * .15, 6.9, 14), c, 0, 0, 0); b.add(P.G.box, 0x274a63, 0, 0, 0, 0, i, 0, 1.6, 2.2, 9.7); } var m = new T.Mesh(b.build(), P.mat.prop); m.castShadow = true; m.position.set(o.a.x + (i - o.n / 2) * 17, 0, o.a.z); m.position.y = W.G(m.position.x, m.position.z) + 3.5; this.parts.push(inScene(m)); } var pd = this.pd = P.targetPad(11); P.drape(pd, o.b.x, o.b.z, .8); inScene(pd); this.yb = yb; this.rope = inScene(new T.Mesh(P.G.cyl6, new T.MeshBasicMaterial({ color: 0x22262c }))); P.G.cyl6.keep = true; this.rope.visible = false; this.bm = beam(0, 0, 0, 0xffc21e); this.L = 17; this.c = null; P.say('Postavíme vežu! Leť nad diel, hák ho chytí sám.'); },
      upd: function (dt) {
        var p = this.parts[this.i], top = F.pos.y - 1.4, k; if (!p) return true; if (!this.c) { this.tgt = v3(p.position.x, p.position.y + 24, p.position.z); this.bm.position.set(p.position.x, p.position.y + 130, p.position.z); if (hd(p.position.x, p.position.z) < (P.easy() ? 16 : 11) && F.alt < 40) { this.c = { x: p.position.x, y: p.position.y, z: p.position.z, vx: 0, vz: 0, l: Math.max(8, top - p.position.y) }; P.A.click(); P.A.good(); P.say('Mám ho! Teraz ho polož na vežu.'); } this.rope.visible = false; F.dn = hd(p.position.x, p.position.z) < 60 ? 1 : 0; return false; }
        var c = this.c, ty = this.yb + 3.5 + this.i * 6.9; F.dn = 1; this.tgt = v3(o.b.x, ty + 24, o.b.z); this.bm.position.set(o.b.x, this.yb + 130, o.b.z); c.l = P.damp(c.l, this.L, .8, dt); var ax = (F.pos.x - c.x) * 9.8 / this.L * 2.2, az = (F.pos.z - c.z) * 9.8 / this.L * 2.2; c.vx += ax * dt; c.vz += az * dt; k = Math.exp(-1.3 * dt); c.vx = (c.vx - F.vel.x) * k + F.vel.x; c.vz = (c.vz - F.vel.z) * k + F.vel.z; c.x += c.vx * dt; c.z += c.vz * dt; var dx = c.x - F.pos.x, dz = c.z - F.pos.z, h = Math.hypot(dx, dz), mx = c.l * .8; if (h > mx) { dx *= mx / h; dz *= mx / h; c.x = F.pos.x + dx; c.z = F.pos.z + dz; h = mx; } c.y = Math.max(top - Math.sqrt(c.l * c.l - h * h), W.G(c.x, c.z) + 3.5);
        var bd = Math.hypot(c.x - o.b.x, c.z - o.b.z); this.bd = bd; if (bd < 16 && Math.abs(F.v) < 5) { var mg = (1 - o.d * .8) * .7; F.pos.x = P.damp(F.pos.x, o.b.x, mg, dt); F.pos.z = P.damp(F.pos.z, o.b.z, mg, dt); } if (bd < 12 && c.y < ty) c.y = ty; if (bd < 6.5 && c.y > ty + 3 && Math.abs(F.v) < 6) this.L = Math.min(60, this.L + 7 * dt); // hák sa dospúšťa sám
         p.position.set(c.x, c.y, c.z); p.rotation.set(dz / c.l * .6, 0, -dx / c.l * .6); this.rp(top, c);
        if (bd < (P.easy() ? 9 : 6.5 - 2 * o.d) && c.y < ty + 3.4) { p.position.set(o.b.x, ty, o.b.z); p.rotation.set(0, 0, 0); this.c = null; this.L = 17; this.i++; F.shake = .2; P.A.tyre(.8); P.A.good(); P.M.coin(18); P.M.pop('👷'); P.say(this.i < this.n ? 'Sedí ako uliaty! Ešte ' + num(this.n - this.i, 'diel', 'diely', 'dielov') + '.' : 'Veža stojí! Skvelá práca!'); } return false;
      },
      rp: function (top, c) { var r = this.rope, a = v3(F.pos.x, top, F.pos.z), b = v3(c.x, c.y + 3, c.z); r.visible = true; r.position.copy(a).add(b).multiplyScalar(.5); r.scale.set(.08, a.distanceTo(b), .08); r.quaternion.setFromUnitVectors(v3(0, 1, 0), a.sub(b).normalize()); },
      goal: function () { return this.i + '<small>/' + this.n + '</small>'; }, end: function () { this.parts.forEach(out); out(this.pd); out(this.bm); P.scene.remove(this.rope); },
      auto: function (a) { var p = this.parts[this.i]; if (!p) return; var q; if (!this.c) { q = F.steer(p.position.x, 0, p.position.z, {}); P.M.apply(a, q); a.thr = q.d < 40 ? .14 : .3; return; } q = F.steer(o.b.x, 0, o.b.z, {}); P.M.apply(a, q); a.sy *= .6; a.thr = P.hl(this.i * 6.9 + (q.d < 12 && this.bd < 6 ? 19 : 34)); }
    };
  };

  /* ---------- priebeh úlohy ---------- */
  var M = P.M = { on: false, stat: {}, free: false };
  M.apply = function (a, q) { a.sx = q.sx; a.sy = q.sy; a.thr = q.thr; };
  M.coin = function (n) { M.coins += n; P.UI.coin(M.coins); };
  M.pop = function (t) { P.UI.pop(t); };
  M.burst = function (p, r, g, b) { for (var i = 0; i < 16; i++) { var a = i / 16 * 6.28, v = 14 + Math.random() * 10; P.PG.add(p.x, p.y, p.z, Math.cos(a) * v * Math.cos(F.yaw) + F.vel.x * .6, Math.sin(a) * v, -Math.cos(a) * v * Math.sin(F.yaw) + F.vel.z * .6, .7, 3.2, .6, r, g, b, .8); } };
  M.hit = function (t) { if (t) P.say(t); if (P.easy()) return; M.stat.hits++; P.UI.hearts(3 - M.stat.hits); P.UI.warn(); };
  M.start = function (m) {
    M.m = m; M.i = -1; M.s = null; M.coins = 0; M.on = true; M.t = 0; M.over = 0; M.stat = { hits: 0, miss: 0, land: 0, again: 0, rank: 0, calm: 1 }; F.turb0 = F.turb = m.turb || 0; F.wind = m.wind || { x: 0, z: 0 }; F.tank = 0; F.dn = 0; F.noEng = F.hold = F.brake = F.gearDn = false; F.decks = []; F.ext = false; M.saf = null; M.safT = 0; P.UI.coin(0); P.UI.hearts(3); M.next();
  };
  M.next = function () {
    if (M.s && M.s.end) M.s.end(); F.dn = 0; M.i++; var q = M.m.stages[M.i]; if (!q) { M.s = null; M.over = .9; return; } F.ext = false; M.s = ST[q[0]](q[1], q[2]); M.s.type = q[0]; if (M.i > 1) P.A.good(); M.s.begin(); P.UI.stage(M.i, M.m.stages);
  };
  M.stop = function () { if (M.s && M.s.end) M.s.end(); M.s = null; M.on = false; F.turb = F.turb0 = 0; F.hold = F.brake = F.noEng = false; P.UI.frame(false); P.UI.lock(-1); };
  F.onTouch = function (vy, sf) { if (M.s && M.s.touch) M.s.touch(vy, sf); else P.A.tyre(.5); };
  F.onCrash = function () { M.hit(); if (!M.on) return; P.say(P.easy() ? 'Hop! Letíme ďalej.' : ['Au! Nič sa nestalo, skúsime znova.', 'Pozor na zem! Ešte raz.', 'Nevadí, aj piloti sa učia.'][Math.random() * 3 | 0]); M.back = 1.2; };
  F.onTrick = function () { if (!M.on) return; M.stat.tricks = (M.stat.tricks || 0) + 1; if (M.stat.tricks <= 6) M.coin(5); P.M.pop('🌀'); };
  function respawn() {
    var s = M.saf || { x: F.pos.x, y: F.pos.y, z: F.pos.z, yaw: F.yaw }, y = s.yaw; F.noEng = false; if (M.s && M.s.k && M.s.pick && M.s.mk) { M.s.pick(); } // zlé pristátie → znova od prvého kruhu
    if (M.s && M.s.type === 'takeoff') { F.onStart(P.cur); return; } if (M.s && M.s.tgt && !(M.s.pick)) y = Math.atan2(-(M.s.tgt.x - s.x), -(M.s.tgt.z - s.z)); if (M.s && M.s.pick && M.s.e) { var g = M.s.gate(0), ux = M.s.dest.dx * M.s.e, uz = M.s.dest.dz * M.s.e; s = { x: g.x + ux * 420, y: g.y, z: g.z + uz * 420 }; y = Math.atan2(ux, uz); }
    var h = 0; for (var i = 0; i < 6; i++) h = Math.max(h, W.G(s.x - Math.sin(y) * i * 90, s.z - Math.cos(y) * i * 90)); F.place(s.x, F.heli ? h + 40 : Math.max(s.y, h + 110), s.z, y, F.heli ? 0 : F.vs * 1.8, false); F.thr = .6;
  }
  M.update = function (dt) {
    if (!M.on) return; M.t += dt; if (M.back) { M.back -= dt; if (M.back <= 0) { M.back = 0; P.UI.fade(); respawn(); } return; }
    if ((M.safT -= dt) < 0 && !F.ground && F.alt > 45 && !F.trick) { M.safT = 3; M.saf = M.saf2 || null; M.saf2 = { x: F.pos.x, y: F.pos.y, z: F.pos.z, yaw: F.yaw }; if (!M.saf) M.saf = M.saf2; }
    if (M.m.pax && !F.ground) { var b = Math.max(0, Math.abs(F.roll) - .82) + Math.max(0, Math.abs(F.pitch) - .36) * 1.5 + (F.trick ? 1.2 : 0) + (F.turb || 0) * .05; M.stat.calm = C(M.stat.calm - b * dt * .22 / F.calm + dt * .012, 0, 1); }
    if (M.over) { M.over -= dt; if (M.over <= 0) { M.on = false; P.finish(M); } return; } if (M.s && M.s.offstrip && M.s.offstrip() && F.v < 1) { P.say('To nie je dráha, skúsime znova.'); respawn(); return; } if (M.s && M.s.upd(dt)) M.next();
  };
  M.stars = function () { var s = M.stat, k = 3; if (s.land === 1 || s.land === 2 && s.again > 1) k--; if (s.hits) k -= s.hits > 1 ? 2 : 1; if (s.miss > 2) k--; if (s.rank === 3 || s.rank === 4) k--; if (M.m.pax && s.calm < .5) k--; return P.easy() ? 3 : C(k, 1, 3); };

  /* ---------- generátor: stále nové úlohy ---------- */
  P.TY = {
    ludia: { n: 'Cestujúci', ic: '🧳', tag: 'os', lv: 1 }, naklad: { n: 'Balíky z neba', ic: '📦', tag: 'nk', lv: 1 }, foto: { n: 'Letecká fotka', ic: '📷', tag: 'os', lv: 1 },
    poziar: { n: 'Lesný požiar', ic: '🔥', tag: 'vd', lv: 2 }, zachrana: { n: 'Záchrana', ic: '🚁', tag: 'vr', lv: 2 }, preteky: { n: 'Letecké preteky', ic: '🏁', tag: 'ak', lv: 3 }, burka: { n: 'Lieky cez búrku', ic: '⛈️', tag: 'os', lv: 4 },
    nahanacka: { n: 'Vzdušný pirát', ic: '🥷', tag: 'ak', lv: 4 }, zeriav: { n: 'Stavba veže', ic: '🏗️', tag: 'vr', lv: 5 }, motor: { n: 'Bez motora', ic: '🪂', tag: 'os', lv: 6 }, lod: { n: 'Lietadlová loď', ic: '🚢', tag: 'ak', lv: 6 }, velka: { n: 'Veľká misia', ic: '🏆', tag: '', lv: 5 }
  };
  P.level = function (p) { p = p || P.me(); return 1 + Math.floor(Math.sqrt(p.xp / 1.6)); };
  P.lvXp = function (l) { return 1.6 * (l - 1) * (l - 1); };
  function near(cur, r) { var o = []; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) if (i || j) { var s = W.site(cur.i + i, cur.j + j); o.push(s); } var sn = P.me().seen; o.sort(function (a, b) { return (sn[a.key] ? 1 : 0) + r() * .9 - (sn[b.key] ? 1 : 0) - r() * .9; }); return o; }
  function carrier(r, cur) { var w = W.findWater(cur.x, cur.z, 330, 1200, 5200); if (!w) return null; var a = r() * 6.28; return { x: w.x, z: w.z, ang: a, dx: -Math.sin(a), dz: -Math.cos(a), nx: Math.cos(a), nz: -Math.sin(a), h: 14.2, len: 330, w: 42, name: 'lietadlová loď', deck: 1 }; }
  P.gen = function (ty, seed, cur) {
    var r = P.rng(seed), lv = P.level(), d = P.easy() ? 0 : 1 - Math.exp(-(lv - 1) / 11), Q = P.TY[ty], m = { ty: ty, seed: seed, n: Q.n, ic: Q.ic, tag: Q.tag, stages: [['takeoff']], d: d }, N = near(cur, r), to = N[0], mx = (cur.x + to.x) / 2, mz = (cur.z + to.z) / 2, i, p, w, mid;
    m.tod = r.weighted({ den: 5, rano: 2, vecer: 2, noc: lv > 3 ? 1 + d : 0 }); m.wx = r.weighted({ jasno: 5, oblacno: 3, dazd: lv > 2 ? 1 : 0, hmla: lv > 6 ? .6 : 0, sneh: 0 }); if (cur.bio === 0 && r() < .5) m.wx = 'sneh'; if (cur.bio === 4 && m.wx !== 'jasno') m.wx = 'oblacno';
    var ws = d * r() * 9, wa = r() * 6.28; m.wind = { x: Math.cos(wa) * ws, z: Math.sin(wa) * ws }; m.turb = d * .35 * r() + (m.wx === 'dazd' ? .25 : 0);
    function drops(cx, cz, n) { var o = []; for (var i = 0; i < n; i++) { p = W.findLand(cx, cz, 0, 900, r, function (x, z) { return Math.abs(W.H(x + 25, z) - W.H(x - 25, z)) + Math.abs(W.H(x, z + 25) - W.H(x, z - 25)) < 26 && o.every(function (q) { return Math.hypot(q.x - x, q.z - z) > 380; }); }); if (p) o.push(p); } return o; }
    function fires(cx, cz) { var c = W.findLand(cx, cz, 0, 1300, r, function (x, z, h) { return W.forest(x, z) > .05 && h < 260; }) || W.findLand(cx, cz, 0, 2200, r); if (!c) return null; w = W.findWater(c.x, c.z, 170, 500, 4200) || W.findWater(c.x, c.z, 115, 400, 4800); if (!w) return null; var o = [], n = P.easy() ? 2 : 2 + Math.round(d * 5 + r()); for (var i = 0; i < n; i++) { p = i ? W.findLand(c.x, c.z, 45, 85 + n * 16, r) : c; if (p && o.every(function (q) { return Math.hypot(q.x - p.x, q.z - p.z) > 44; })) o.push(p); } return ['fire', { pts: o, water: w, max: 3 + Math.round(d * 7), lim: o.length + 1 + Math.round(d * 4), grow: 80 - d * 40 }]; }
    function cells(a, b) { var o = [], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), n = 2 + Math.round(d * 4); for (var i = 0; i < n; i++) { var t = (i + 1) / (n + 1), s = (i % 2 ? 1 : -1) * r() * 260; o.push({ x: a.x + dx * t - dz / L * s, z: a.z + dz * t + dx / L * s, r: 170 + r() * 90 }); } return o; }
    function people(cx, cz) { var o = [], n = P.easy() ? 1 : 1 + Math.round(d * 2.4 + r() * .8), sea = r() < .5 && W.findWater(cx, cz, 60, 0, 2400); for (var i = 0; i < n; i++) { if (sea) { var a = i * 2.2; p = { x: sea.x + Math.cos(a) * i * 55, z: sea.z + Math.sin(a) * i * 55, sea: 1 }; if (W.H(p.x, p.z) > -1) p = { x: sea.x + i * 12, z: sea.z + i * 12, sea: 1 }; } else p = i ? W.findLand(o[0].x, o[0].z, 150, 700, r) : W.findLand(cx, cz, 0, 1200, r, function (x, z, h) { return h > 40; }) || W.findLand(cx, cz, 0, 1600, r); if (p) o.push(p); } return o; }
    function race(n) { var e = cur.len / 2 + 700, g = P.course(r, cur.x + cur.dx * e, cur.z + cur.dz * e, Math.atan2(-cur.dx, -cur.dz), n, d, cur.h + 120); return g; }
    function goTo(s, say) { return ['go', { x: s.x, z: s.z, r: 1350, y: Math.max(s.h + 210, 210), say: say }]; }
    var hy = { x: mx, z: mz };
    if (ty === 'ludia') { m.pax = 1; m.say = 'Odvez cestujúcich na letisko ' + to.name + '. Leť pokojne, nech im nie je zle.'; m.stages.push(goTo(to, 'Smer ' + to.name + '. Sleduj šípku.')); if (r() < .3 + d * .3) m.wx = m.wx === 'jasno' ? 'oblacno' : m.wx; }
    else if (ty === 'naklad') { p = drops(mx, mz, P.easy() ? 2 : 2 + Math.round(d * 3 + r())); if (!p.length) return null; m.say = 'Zhoď ' + num(p.length, 'balík', 'balíky', 'balíkov') + ' ľuďom v divočine a potom pristaň.'; m.stages.push(['drop', { pts: p, r: 34 - d * 14 }]); }
    else if (ty === 'foto') { var c1 = N[1 + (r() * 3 | 0)], a1 = r() < .5 ? cur : to; W.lmType(a1); W.lmType(c1); if (m.wx === 'hmla') m.wx = 'jasno'; m.stages.push(['photo', { s: a1 }]); if (d > .25 && c1 !== a1) m.stages.push(['photo', { s: c1 }]); m.say = 'Odfoť zo vzduchu ' + P.LM[a1.lm.type].a + (m.stages.length > 2 ? ' aj ' + P.LM[c1.lm.type].a : '') + '.'; m.e2 = P.LM[a1.lm.type].e; to = c1 === a1 ? to : r() < .5 ? c1 : to; }
    else if (ty === 'poziar') { p = fires(cur.x + (to.x - cur.x) * .4, cur.z + (to.z - cur.z) * .4); if (!p) return null; if (m.wx === 'dazd' || m.wx === 'hmla' || m.wx === 'sneh') m.wx = 'jasno'; m.stages.push(p); m.say = 'Horí les! Naber vodu z jazera a uhas ' + num(p[1].pts.length, 'oheň', 'ohne', 'ohňov') + '.'; }
    else if (ty === 'zachrana') { p = people(mx, mz); if (!p.length) return null; if (p[0].sea && r() < .3 + d) { m.wx = 'burka'; m.turb = .5; } m.stages.push(['winch', { pts: p }]); m.say = (p[0].sea ? 'Loď na vode má poruchu. ' : 'V horách sa stratili turisti. ') + 'Zachráň ľudí vrtuľníkom.'; to = r() < .5 ? cur : to; }
    else if (ty === 'preteky') { p = race(P.easy() ? 7 : 8 + Math.round(d * 9)); m.stages.push(['race', { pts: p, riv: 3, d: d }]); m.say = 'Preteky lietadiel! Preleť cez ' + num(p.length, 'kruh', 'kruhy', 'kruhov') + ' a predbehni súperov.'; var e1 = p[p.length - 1], b = 1e9; N.concat([cur]).forEach(function (s) { var q = Math.hypot(s.x - e1.x, s.z - e1.z); if (q < b) { b = q; to = s; } }); }
    else if (ty === 'burka') { m.wx = 'burka'; if (m.tod === 'noc') m.tod = 'vecer'; m.turb = .4 + d * .5; m.stages.push(['go', { x: to.x, z: to.z, r: 1350, y: 260, cells: cells(cur, to), say: 'Obleť čierne mraky, bijú v nich blesky.' }]); m.say = 'Nemocnica ' + to.name + ' čaká na lieky. Preleť cez búrku.'; }
    else if (ty === 'nahanacka') { if (m.wx === 'hmla') m.wx = 'jasno'; m.stages.push(['chase', { need: 7 + d * 9, sp: .3 + d }]); m.say = 'Vzdušný pirát ukradol poklad. Dobehni ho!'; }
    else if (ty === 'zeriav') { p = W.findLand(cur.x + cur.nx * 800, cur.z + cur.nz * 800, 0, 700, r, function (x, z, h) { return Math.abs(W.H(x + 20, z) - W.H(x - 20, z)) + Math.abs(W.H(x, z + 20) - W.H(x, z - 20)) < 12; }) || W.findLand(cur.x, cur.z, 500, 1200, r); w = p && W.findLand(p.x, p.z, 170, 380, r, function (x, z) { return Math.abs(W.H(x + 25, z) - W.H(x - 25, z)) < 9; }); if (!w) return null; m.stages.push(['sling', { a: w, b: p, n: P.easy() ? 2 : 3 + Math.round(d * 3), d: d }]); m.say = 'Postav vrtuľníkom vysokú vežu. Diely visia na lane.'; to = cur; }
    else if (ty === 'motor') { m.stages.push(goTo(to, 'Leť na letisko ' + to.name + '.')); m.stages.push(['land', to, { dead: 1, say: 'Vystúpaj vysoko k prvému kruhu.' }]); m.say = 'Skúška odvahy: motor vysadí a ty pristaneš ako vetroň.'; }
    else if (ty === 'lod') { p = carrier(r, cur); if (!p) return null; m.deck = p; m.stages.push(goTo(p, 'Leť k lietadlovej lodi.')); m.stages.push(['land', p, { say: 'Pristaň na lodi! Dráha je krátka.' }]); m.say = 'Pristaň na lietadlovej lodi uprostred vody.'; m.end = cur; }
    else { // veľká misia: spojenie dvoch až troch úloh
      m.big = 1; var k = ['naklad', 'foto', 'preteky', 'nahanacka', 'burka', 'poziar', 'zachrana'], a = [], n = 2 + (d > .4 ? 1 : 0), tg = null; for (i = 0; i < 20 && a.length < n; i++) { var x = r.pick(k); if (a.some(function (q) { return q.t === x; }) || (x === 'zachrana' && a.some(function (q) { return q.t === 'preteky' || q.t === 'poziar' || q.t === 'nahanacka' || q.t === 'burka'; })) || (a.some(function (q) { return q.t === 'zachrana'; }) && 'preteky poziar nahanacka burka'.indexOf(x) >= 0)) continue; mid = P.gen(x, seed + i * 31 + 7, cur); if (!mid) continue; a.push({ t: x, m: mid }); }
      if (a.length < 2) return null; var hs = a.map(function (q) { return q.t; }).join(' '); m.tag = /poziar/.test(hs) ? 'vd' : /zachrana/.test(hs) ? 'vr' : /preteky|nahanacka/.test(hs) ? 'ak' : 'os'; var OR = { preteky: 0, foto: 1, naklad: 2, poziar: 3, zachrana: 3, nahanacka: 4, burka: 5 }; a.sort(function (p, q) { return OR[p.t] - OR[q.t]; }); a.forEach(function (q) { m.stages.push(q.m.stages[1]); if (q.t === 'burka') { m.wx = 'burka'; m.turb = .5; to = q.m.to; } }); m.ics = a.map(function (q) { return P.TY[q.t].ic; }); if (/poziar|foto/.test(hs) && m.wx !== 'burka') m.wx = 'oblacno'; m.say = 'Veľká misia! ' + { naklad: 'Zhoď balíky', foto: 'Odfoť pamiatku', preteky: 'Vyhraj preteky', nahanacka: 'Chyť piráta', burka: 'Preleť búrku', poziar: 'Uhas požiar', zachrana: 'Zachráň ľudí' }[a[0].t] + (a.length > 2 ? ', ' : ' a ') + a.slice(1).map(function (q) { return { naklad: 'zhoď balíky', foto: 'odfoť pamiatku', preteky: 'vyhraj preteky', nahanacka: 'chyť piráta', burka: 'preleť búrku', poziar: 'uhas požiar', zachrana: 'zachráň ľudí' }[q.t]; }).join(' a ') + '.';
    }
    if (m.stages[m.stages.length - 1][0] !== 'land') m.stages.push(['land', to]); m.to = m.end || to; m.pay = Math.round((55 + m.stages.length * 14 + d * 90) * (m.big ? 2.1 : 1) / 5) * 5; m.xp = m.big ? 2 : 1; return m;
  };
  P.cards = function () { // tri rôzne úlohy z aktuálneho letiska
    var me = P.me(), lv = P.level(), r = P.rng(P.hash(me.n * 3 + 11, me.off * 101 + W.seed) ^ P.hash(P.cur.i, P.cur.j)), k = Object.keys(P.TY).filter(function (t) { return t !== 'velka' && (P.easy() ? t !== 'motor' && t !== 'lod' && t !== 'burka' : P.TY[t].lv <= lv); }), o = [], g = 0; if (P.easy()) lv = 9;
    k.sort(function (a, b) { return (me.cnt[a] || 0) + r() * 2.2 - (me.cnt[b] || 0) - r() * 2.2; }); if (!P.easy() && lv >= 5 && me.n % 4 === 3) k.unshift('velka');
    for (var i = 0; i < k.length && o.length < 3; i++) { var m = P.gen(k[i], r() * 1e9 | 0, P.cur); if (m && !(o.filter(function (q) { return q.tag === m.tag; }).length > 1)) o.push(m); } while (o.length < 3 && g++ < 9) { m = P.gen(['ludia', 'foto', 'naklad'][g % 3], r() * 1e9 | 0, P.cur); if (m) o.push(m); } return o;
  };
})();
