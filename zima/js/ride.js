'use strict';
/* ===== Biely štít – jazda: fyzika lyží a saní, triky, súperi, lavína, úlohy na trati ===== */
(function () {
  var T = THREE, W = Z.W, C = Z.C, FX = Z.FX, A = Z.A, R = Z.R = { on: false }, V = T.Vector3;
  var G_SLOPE = 10.5, G_AIR = 12;
  var hero, body, piv, scarf, blob, tr1, tr2, marks, balls, dynG, matB, tmp = new V(), tmp2 = new V(), qd = new T.Object3D();

  R.init = function (scene) {
    R.scene = scene; tr1 = new FX.Trail(.055, 150, .3); tr2 = new FX.Trail(.055, 150, .3);
    var pg = new T.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); blob = new T.Mesh(pg, Z.mat.shadow); blob.renderOrder = 2; blob.visible = false; scene.add(blob);
    var B = new Z.Builder(); B.add(Z.G.cone, 0xffc81e, 0, 0, 0, Math.PI, 0, 0, .55, 1.1, .55).add(Z.G.cyl, 0xffc81e, 0, .9, 0, 0, 0, 0, .22, .9, .22); marks = new Z.Pool(scene, B.build(), new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xc27a00, emissiveIntensity: .6 }), 12, {});
    B = new Z.Builder(); B.add(Z.rockGeo(3), 0xf0f5fc, 0, 0, 0); R.ballGeo = B.build(); balls = new Z.Pool(scene, R.ballGeo, Z.mat.propInst, 40, { cast: true, color: true });
    B = new Z.Builder(); var q = Z.G, k; // ratrak
    B.add(q.box, 0xd8232f, 0, 1.7, .3, 0, 0, 0, 2.9, 1.1, 3.6).add(q.box, 0x1b2430, 0, 2.7, -.5, -.08, 0, 0, 2.5, 1.2, 1.7).add(q.box, 0xd8232f, 0, 3.35, -.4, 0, 0, 0, 2.6, .15, 1.9).add(q.box, 0xf2b21d, 0, .8, -3, .25, 0, 0, 4.6, 1.1, .2).add(q.box, 0xf2b21d, 0, .55, 3, 0, 0, 0, 4.4, .5, .9);
    for (k = -1; k <= 1; k += 2) { B.add(q.box, 0x16191f, k * 1.75, .62, .1, 0, 0, 0, 1, 1, 4.4); for (var i = 0; i < 4; i++) B.add(q.cyl, 0x59616e, k * 2.27, .6, -1.5 + i * 1.05, 0, 0, Math.PI / 2, .36, .06, .36); B.add(q.sph, 0xffb300, k * .9, 3.55, -.4, 0, 0, 0, .16); }
    R.catGeo = B.build(); dynG = new T.Group(); scene.add(dynG);
  };

  R.buildHero = function (kind) {
    if (hero) C.dispose(hero); var me = Z.me(); hero = R.hero = new T.Group(); piv = new T.Group(); body = new T.Group(); piv.position.y = .75; body.position.y = -.75; hero.add(piv); piv.add(body);
    R.rig = C.make({ seed: me.look.jacket, pack: kind !== 'sane' }); body.add(R.rig.root); R.kind = kind; R.sled = null;
    if (kind === 'sane') { R.sled = C.sled(me.look.sled); body.add(R.sled); R.rig.pose(C.POSE.sled); } else { C.addSkis(R.rig, me.look.board); R.rig.pose(C.POSE.ski); }
    if (scarf) { R.scene.remove(scarf.m); scarf.m.geometry.dispose(); } scarf = new C.Scarf(C.design(me.look.jacket).c); R.scene.add(scarf.m); R.scene.add(hero); hero.scale.setScalar(1.12); hero.rotation.order = 'YXZ';
  };

  /* štart misie */
  R.start = function (m) {
    R.clean(); R.m = m; R.on = true; R.t = 0; R.done = 0; R.ez = Z.easy(); m.kind = m.kind || 'lyze';
    m.spots = null; if (m.type === 'zachrana') { m.spots = []; for (var i = 0; i < m.goal.n; i++) m.spots.push(130 + i * (m.L - 220) / m.goal.n + 20); }
    m.items = m.type === 'preteky'; W.setup(m); FX.mood(); R.buildHero(m.kind);
    var up = Z.me().up, eff = function (l) { return 1 - Math.exp(-l * .09); };
    R.st = { cd: (m.kind === 'sane' ? .0058 : .0062) * (1 - .38 * eff(up.speed)), grip: (m.kind === 'sane' ? 2.6 : 4.4) * (1 + .7 * eff(up.grip)), jump: 3.4 * (1 + .5 * eff(up.jump)) };
    if (R.ez) R.st.cd *= 1.9;
    var S0 = m.s0 || 12; R.p = { x: W.cx(S0), s: S0, y: 0, vx: 0, vs: 0, vy: 0, a: W.dir(S0), air: false, airT: 0, spin: 0, flip: 0, ws: 0, wf: 0, ch: 0, crash: 0, inv: 0, lean: 0, pitch: 0, roll: 0, turbo: 0, shield: 0, item: null, skid: 0, tuck: 0 };
    R.p.y = W.height(0, S0); W.update(S0, true); R.res = { flakes: 0, crashes: 0, points: 0, gates: 0, missed: 0, got: 0, place: 1, dist: 0, best: 0, smash: 0, tricks: 0 }; R.combo = 1; R.hearts = 3; R.flk = 0; R.nextGate = 0;
    R.go = m.type === 'demo' ? 0 : 3.4; R.beeps = 0; R.pr = []; R.dyn = []; R.throwT = 7; R.animals = []; R.trig = {};
    R.cam = { a: R.p.a, x: 0, y: 0, z: 0, init: true, shake: 0, fov: 62 };
    if (m.type === 'preteky') { R.riv = []; for (i = 0; i < m.goal.rivals; i++) { var champ = m.boss && i === 0, me = C.rider(champ ? 7 : 20 + Z.hash(m.seed, i) % 900, m.kind === 'sane' ? 1 + Z.hash(m.seed, i + 40) % 60 : undefined, { crown: champ }); me.scale.setScalar(1.12); me.rotation.order = 'YXZ'; R.scene.add(me); R.riv.push({ m: me, s: 12 + 3 * (1 - i % 3) + (i > 2 ? -3 : 1), u: [-4, 4, -8, 8, -2.2][i], off: [-2.4, 2.4, -1.2, 1.2, 0][i], y: 0, vy: 0, v: 0, pace: m.goal.pace * (champ ? 1.035 : 1 - i * .022), stun: 0, champ: champ, ph: i * 1.7 }); } } else R.riv = [];
    if (m.type === 'lavina') R.av = { s: -75, v: 0 }; else R.av = null;
    if (m.type === 'zachrana') for (i = 0; i < m.goal.n; i++) { var an = C.animal(Z.hash(m.seed, i) % 4); an.userData.k = i; an.visible = false; R.scene.add(an); R.animals.push(an); }
    scarf.reset = true; R.step(0); R.camera(0, true);
  };
  R.clean = function () { if (!R.on) return; R.on = false; (R.riv || []).forEach(function (r) { C.dispose(r.m); }); (R.animals || []).forEach(C.dispose); R.animals = []; R.riv = []; while (dynG.children.length) { dynG.remove(dynG.children[0]); } FX.clear(); balls.begin(); balls.end(); marks.begin(); marks.end(); if (hero) { C.dispose(hero); hero = null; } if (scarf) { R.scene.remove(scarf.m); scarf.m.geometry.dispose(); scarf = null; } blob.visible = false; W.hide(); A.quiet(); };

  function forwardSpeed(p) { return p.vx * Math.sin(p.a) + p.vs * Math.cos(p.a); }
  R.crash = function (hard, bx) {
    var p = R.p; if (p.inv > 0 || p.crash > 0 || R.done) return;
    if (p.shield > 0) { p.shield = 0; p.inv = 1.2; A.splat(1.4); FX.burst(p.x, p.y + .8, -p.s, 16, 4, .8); return; }
    FX.burst(p.x, p.y + .5, -p.s, 18, 4, .7); R.cam.shake = .5;
    if (R.ez || !hard) { p.vx *= .45; p.vs *= .45; p.inv = 1; A.splat(1); if (R.ez && Math.random() < .4) Z.say(Z.pick(['Hopla!', 'Nič sa nestalo!', 'Ups!'])); return; }
    A.crash(); p.crash = 1.25; p.vx *= .3; p.vs *= .3; p.vy = Math.max(p.vy, 2); R.res.crashes++; R.combo = 1; R.combT = 0; p.spin = p.flip = 0;
    if (R.m.type === 'nekonecno') { R.hearts--; Z.UI.hearts(R.hearts); if (R.hearts <= 0) R.finish(false); }
  };

  R.step = function (dt) {
    var m = R.m, p = R.p, I = Z.I, i, ez = R.ez, demo = m.type === 'demo', demoOr = demo || R.done || (R.auto && !(R.trickBot && R.p.air)); R.t += dt;
    if (R.go > 0) { var n0 = Math.ceil(R.go - .4); R.go -= dt; var n1 = Math.ceil(R.go - .4); if (n1 !== n0 && n1 >= 0 && n1 < 3) { A.beep(n1 === 0); Z.UI.count(n1); } if (R.go < .4 && !R.gone) { R.gone = true; R.go = 0; p.vs = 9; if (!n1) A.cheer(); } if (R.go > 0) { place(dt); return; } } R.gone = false;
    var u = p.x - W.cx(p.s), pd = W.dir(p.s), v = Math.sqrt(p.vx * p.vx + p.vs * p.vs), hw = W.hw(p.s);
    // riadenie, pomocník pre Adamka
    var want = 0, st = Z.clamp(I.steer, -1, 1), la = R.m.type === 'slalom' ? 6 + v * .36 : 9 + v * .75, ts = p.s + la, auto = Z.clamp(Z.wrapA(Math.atan2(W.cx(ts) + W.safeU(ts) - p.x, la) - p.a) * 3.2, -1, 1);
    if (demoOr) st = auto; else if (ez) { st = Z.clamp(auto * (Math.abs(st) > .1 ? .35 : 1) + st * .8, -1, 1); if (Math.abs(u + p.vx * .5) > hw - 1) st = auto; }
    if (p.crash > 0) { p.crash -= dt; st = 0; if (p.crash <= 0) { p.inv = 1.6; p.a = pd; } }
    if (p.inv > 0) p.inv -= dt; if (p.turbo > 0) p.turbo -= dt; if (p.shield > 0) p.shield -= dt;
    p.st = Z.damp(p.st || 0, st, 9, dt);
    var h = W.height(u, p.s), e = .5, gx = (W.height(u + e, p.s) - W.height(u - e, p.s)) / (2 * e), dcx = (W.cx(p.s + e) - W.cx(p.s - e)) / (2 * e), gb = (h - W.height(u, p.s - e)) / e, gf = (W.height(u, p.s + e) - h) / e, gsu = gf < gb - .5 ? gb : (gf + gb) / 2, gs = gsu - gx * dcx;
    if (Math.abs(gx) > 1.6) gx = 0; if (Math.abs(gs) > 1.6) gs = 0;
    var fx = Math.sin(p.a), fs = Math.cos(p.a), vf = p.vx * fx + p.vs * fs, vl = p.vx * fs - p.vs * fx;
    if (!p.air) {
      var ice = W.isIce(u, p.s), soft = Math.max(0, Math.abs(u) - hw), grip = R.st.grip * (1 - ice * .78);
      if (p.crash <= 0) { p.a += p.st * (2.1 - Math.min(v, 30) * .034) * dt; if (Math.abs(st) < .12) p.a += Z.clamp(Z.wrapA(pd - p.a), -1, 1) * 1.1 * dt; }
      var rel = Z.wrapA(p.a - pd); if (Math.abs(rel) > 1.05) p.a = pd + Math.sign(rel) * 1.05;
      vf += -(gx * fx + gs * fs) * G_SLOPE * dt; vl += -(gx * fs - gs * fx) * G_SLOPE * .55 * dt;
      var lost = vl * (1 - Math.exp(-grip * dt)); vl -= lost; vf += Math.abs(lost) * (R.kind === 'sane' ? .35 : .25);
      if (dt > 0) p.skid = Z.damp(p.skid, Math.min(1, Math.abs(lost) / dt / 16 + Math.abs(p.st) * v / 60), 12, dt);
      var tuck = p.tuck = Z.damp(p.tuck, I.jump && !demoOr ? 1 : Math.abs(st) < .2 ? .45 : 0, 5, dt), cd = R.st.cd * (1.22 - .3 * tuck);
      if (p.turbo > 0) vf += 15 * dt; vf -= (cd * vf * Math.abs(vf) + .3 + soft * .55 * Math.min(1, vf / 8)) * dt; if (p.skid > .3) vf -= vf * .05 * p.skid * dt;
      if (vf < 7 && p.crash <= 0 && !(R.done && m.L)) vf += 6 * dt; if (vf < 0) vf = 0;
      if (R.done && m.L) vf -= vf * .75 * dt;
      p.vx = vf * fx + vl * fs; p.vs = vf * fs - vl * fx;
      if (soft > 0) p.vx -= Math.sign(u) * soft * (2 + (ez ? 4 : 0)) * dt * 2.2;
      p.vy = gx * p.vx + gs * p.vs;
      // odraz tlačidlom (podržať = silnejší)
      if (!demoOr && p.crash <= 0) { if (I.jump) p.ch = Math.min(1, p.ch + dt * 2.4); else if (p.ch > 0) { p.vy = Math.max(p.vy, -1) + R.st.jump * (.75 + .5 * p.ch); p.ch = 0; p.air = true; p.airT = 0; A.jump(); } }
      if ((ez || demo || R.auto) && p.crash <= 0) { var sg = W.seg(Math.floor((p.s + 5) / W.SEG)); for (i = 0; i < sg.items.length; i++) { var q = sg.items[i]; if (q.t === 'log' && q.s - p.s > 2 && q.s - p.s < 2.5 + v * .25 && Math.abs(q.u - u) < q.w + 1) { p.vy = Math.max(p.vy, -1) + 4.6; p.air = true; p.airT = 0; A.jump(); break; } } }
    } else {
      p.airT += dt; p.vy -= G_AIR * dt; p.vx += fs * p.st * 3 * dt; p.ch = 0;
      var toG = p.y - h, land = p.vy < 0 && toG < Math.abs(p.vy + G_SLOPE * .2) * .33;
      if (p.crash <= 0 && !demoOr) {
        var ws = land ? 0 : p.airT > .12 ? st * 8.2 : 0, wf = land ? 0 : I.jump && p.airT > .15 ? 7.6 : 0; if (ez) { wf = 0; ws = land || p.airT < .12 || !(I.jump || p.big) ? 0 : 8.5; }
        p.ws = Z.damp(p.ws, ws, 9, dt); p.wf = Z.damp(p.wf, wf, 10, dt); p.spin += p.ws * dt; p.flip += p.wf * dt;
        var as = Math.round(p.spin / 6.2832) * 6.2832, af = Math.round(p.flip / 6.2832) * 6.2832, k = land ? (ez ? 14 : 7) : (ws || wf) ? 0 : 3.2; if (k) { p.spin = Z.damp(p.spin, as, k, dt); p.flip = Z.damp(p.flip, af, k, dt); }
      }
      if (Math.abs(p.a - pd) > .5) p.a = Z.damp(p.a, pd, 1, dt);
    }
    // na plnej šírke pred priepasťou treba rozbeh
    var g = W.seg(Math.floor(p.s / W.SEG)); if (g.gap && p.s < g.gap.s && p.s > g.gap.s - 26 && p.vs < 15 && p.crash <= 0) p.vs += 16 * dt;
    var ox = p.x, os = p.s; p.x += p.vx * dt; p.s += p.vs * dt; u = p.x - W.cx(p.s); h = W.height(u, p.s);
    var yb = p.y + p.vy * dt;
    if (!p.air) {
      if (h - p.y > .75 + v * dt * .7 && !(g.gap && p.s > g.gap.s)) { p.x = ox; p.a = pd; u = p.x - W.cx(p.s); h = W.height(u, p.s); if (h - p.y > .75 + v * dt) { p.x += (W.cx(p.s) - p.x) * .2 + (Math.random() - .5); R.crash(true); h = Math.max(h, p.y); } p.vx *= .5; A.splat(.6); }
      if (yb - .5 * G_AIR * dt * dt > h + .05 + v * .0016) { p.air = true; p.airT = 0; p.y = yb; p.big = p.vy > .6; if (p.vy > -1) A.jump(); } else p.y = h;
    } else { p.y = yb; if (p.y <= h) { if (g.gap && p.s > g.gap.s - .5 && p.s < g.gap.s + g.gap.w + .5 && h < W.base(p.s) - 2.5) fell(g); else if (h - p.y > 3) fell(g); else landed(h, v, u); } }
    if (g.gap && !p.air && h < W.base(p.s) - 3) fell(g);
    if (Math.abs(u) > hw + 15) { p.x = W.cx(p.s) + Math.sign(u) * (hw + 15); p.a = pd - Math.sign(u) * .4; }
    v = Math.sqrt(p.vx * p.vx + p.vs * p.vs);
    if (!demo) { collide(u, v, dt); if (!R.done) mission(u, v, dt); }
    rivals(dt); if (R.av) avalanche(dt); shots(dt); dynamic(dt); fxRide(u, v, h, dt);
    if (p.crash > 0 && !p.air) { if (Math.random() < dt * 30) FX.puff(p.x, p.y + .3, -p.s, 0, 1.5, 0, .7, .6, 1.5, .7); }
    R.res.dist = p.s; R.v = v; place(dt);
  };
  Z.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };

  function fell(g) { // pád do trhliny: návrat za ňu
    var p = R.p; Z.UI.flash(); A.crash(); p.s = g.gap ? g.gap.s + g.gap.w + 4 : p.s + 3; p.x = W.cx(p.s) + W.safeU(p.s); p.y = W.height(p.x - W.cx(p.s), p.s); p.air = false; p.vx = 0; p.vs = 6; p.vy = 0; p.a = W.dir(p.s); p.spin = p.flip = 0; p.inv = 2; R.cam.init = true;
    if (R.ez) return; R.res.crashes++; R.combo = 1; if (R.m.type === 'nekonecno') { R.hearts--; Z.UI.hearts(R.hearts); if (R.hearts <= 0) R.finish(false); }
  }
  function landed(h, v) {
    var p = R.p, imp = Math.min(1, Math.max(0, -p.vy - v * .15) / 9), T2 = 6.2832; p.y = h; p.air = false;
    var ns = Math.round(p.spin / T2), nf = Math.round(p.flip / T2), rs = Math.abs(p.spin - ns * T2), rf = Math.abs(p.flip - nf * T2);
    if (p.airT > .35) { A.land(.3 + imp * .7); FX.burst(p.x, h + .1, -p.s, 5 + imp * 12, 2.5, .6, 1); R.cam.shake = Math.max(R.cam.shake, imp * .35); }
    if (p.crash > 0) { p.spin = p.flip = 0; return; }
    if (rs > 1.25 || rf > 1.15) { p.spin = p.flip = 0; R.crash(true); return; }
    p.spin -= ns * T2; p.flip -= nf * T2; ns = Math.abs(ns); nf = Math.abs(nf);
    if (R.m.type === 'demo' || R.done) return;
    var pts = ns * 100 + nf * 160 + (ns && nf ? 150 : 0) + (p.airT > 1 ? Math.round((p.airT - 1) * 60 / 10) * 10 : 0);
    if (pts > 0) {
      pts *= R.combo; R.res.points += pts; R.res.best = Math.max(R.res.best, pts); if (ns || nf) R.res.tricks++; Z.UI.trick((ns ? ns * 360 + '°' : '') + (ns && nf ? ' + ' : '') + (nf ? (nf > 1 ? nf + '× ' : '') + '⟲' : '') + (!ns && !nf ? '⤴' : ''), pts, R.combo); A.good();
      if (ns || nf) { p.turbo = Math.max(p.turbo, .5 + .25 * (ns + nf)); if (R.combo < 5) R.combo++; R.combT = 9; if (ns + nf >= 2 || Math.random() < .5) Z.say(nf && ns ? 'Fantastická kombinácia!' : nf > 1 ? 'Dvojité salto!' : nf ? 'Salto! Paráda!' : ns > 1 ? 'Dvojitá otočka!' : 'Výborná otočka!', true); }
    }
  }

  function collide(u, v, dt) {
    var p = R.p, i0 = Math.floor((p.s - 3) / W.SEG), i1 = Math.floor((p.s + 3) / W.SEG), i, j, q, m = R.m, py = p.y;
    for (i = i0; i <= i1; i++) {
      var g = W.seg(i); for (j = 0; j < g.items.length; j++) {
        q = g.items[j]; if (q.hit || q.ghost) continue; var ds = Math.abs(q.s - p.s); if (ds > 3.5) continue; var du = Math.abs(q.u - u);
        if (q.t === 'flake') { if (ds < 1.6 && du < q.r + .3 && Math.abs(q.y - py - .7) < 2.1) { q.hit = true; R.res.flakes++; R.flk++; A.flake(R.flk % 8); Z.UI.flakes(R.res.flakes); FX.puff(q.x, q.y, -q.s, 0, 1, -p.vs * .7, .5, .3, 2, .8, 0); } }
        else if (q.t === 'box') { if (ds < 1.7 && du < 1.7 && py - q.y < 1.5) { q.hit = true; FX.burst(q.x, q.y, -q.s, 8, 3, .4); A.good(); R.give(Z.pick(['gula', 'gula', 'turbo', 'stit'])); } }
        else if (q.t === 'log') { if (ds < .75 && du < q.w + .2 && py - q.y < .6) { R.crash(true); if (!R.ez) { p.s = q.s + 1; } } }
        else if (q.t === 'house') { if (ds < 4 && du < 4 && py - q.y < 5) R.crash(true); }
        else { var rad = q.t === 'rock' ? q.sc * .85 : q.t === 'snowman' ? .85 * q.sc : .5; if (ds < rad + .5 && du < rad + .38 && py - q.y < q.h * (q.t === 'rock' ? .75 : 1)) {
          if (q.t === 'snowman') { q.hit = true; W.dirty = true; A.splat(1.2); FX.burst(q.x, q.y + 1, -q.s, 22, 5, .9, 3); R.res.smash++; R.res.points += 20; R.res.flakes += 2; Z.UI.flakes(R.res.flakes); p.vx *= .93; p.vs *= .93; R.cam.shake = .25; Z.UI.pop('+2 ❄'); }
          else if (du > rad * .72 && !R.ez) { p.vx += Math.sign(u - q.u) * 4; p.vs *= .86; A.splat(.8); p.inv = Math.max(p.inv, .3); R.cam.shake = .2; }
          else { R.crash(true); p.x += Math.sign(u - q.u || 1) * (rad + .6 - du); } } }
      }
      if (Math.abs(u) > W.hw(p.s) + 3) for (j = 0; j < g.trees.length; j++) { q = g.trees[j]; if (Math.abs(q.s - p.s) < .7 && Math.abs(q.u - u) < .55 && py - q.y < 6) { R.crash(true); p.x -= Math.sign(u) * 1.2; } }
    }
  }
  R.give = function (it) { R.p.item = it; R.p.cnt = it === 'gula' ? 3 : 1; if (R.ez && it !== 'gula') return R.use(); Z.UI.item(it, R.p.cnt); };
  R.use = function () {
    var p = R.p, m = R.m; if (p.crash > 0 || R.done || R.go > 0) return;
    if (m.type === 'darceky') return throwGift();
    if (!p.item) return; if (p.item === 'turbo') { p.turbo = 2.2; A.whoosh(); } else if (p.item === 'stit') { p.shield = 12; A.good(); } else { var t = null; R.riv.forEach(function (r) { var d = r.s - p.s; if (d > 1 && d < 85 && r.stun <= 0 && (!t || d < t.s - p.s)) t = r; }); R.pr.push({ x: p.x, y: p.y + 1.5, s: p.s + 1, vx: p.vx, vy: 3, vs: p.vs + 24, tgt: t, life: 3, me: true }); A.whoosh(); R.throwPose = .35; }
    if (--p.cnt <= 0) p.item = null; Z.UI.item(p.item, p.cnt);
  };
  function throwGift() {
    var p = R.p, best = null, i, g; if (R.giftCd > 0) return; R.giftCd = .45; for (i = -1; i <= 1; i++) { g = W.seg(Math.floor(p.s / W.SEG) + i); g.items.forEach(function (q) { var d = q.s - p.s; if (q.t === 'house' && !q.done && d > -4 && d < 27 && (!best || Math.abs(d - 10) < Math.abs(best.s - p.s - 10))) best = q; }); }
    A.whoosh(); R.throwPose = .35; var o = { x: p.x, y: p.y + 1.6, s: p.s, gift: true, life: 2.2, col: Z.pick([0xffffff, 0x9fd0ff, 0xffd0a0]) };
    if (best && best.y !== undefined) { best.done = true; var tt = .75; o.tgtH = best; o.vx = (best.x - o.x) / tt; o.vs = (best.s - o.s) / tt; o.vy = (best.y + 5.6 - o.y) / tt + .5 * 12 * tt; o.tt = tt; } else { R.giftCd = 1.1; o.vx = p.vx + (Math.random() - .5) * 6; o.vs = p.vs + 7; o.vy = 5; o.miss = true; }
    R.pr.push(o);
  }
  function shots(dt) {
    balls.begin(); var p = R.p, wh = new T.Color(1, 1, 1); R.giftCd = Math.max(0, (R.giftCd || 0) - dt);
    R.pr = R.pr.filter(function (o) {
      o.life -= dt; if (o.tgt) { var k = Math.min(1, dt * 5), tx = W.cx(o.tgt.s) + o.tgt.u; o.vx += (((tx - o.x) * 4) - o.vx) * k; o.vy += (((o.tgt.y + 1 - o.y) * 5) - o.vy) * k; if (Math.abs(o.tgt.s - o.s) < 1.6 && Math.abs(tx - o.x) < 1.6) { o.tgt.stun = 1.7; o.tgt.v *= .4; A.splat(1.2); FX.burst(tx, o.tgt.y + 1, -o.tgt.s, 14, 3, .6); Z.UI.pop('💥'); return false; } } else o.vy -= 12 * dt * (o.me ? .4 : 1);
      o.x += o.vx * dt; o.y += o.vy * dt; o.s += o.vs * dt;
      if (o.foe) { o.vx = (o.tx - o.x) / Math.max(.1, (p.s - o.s) / Math.max(4, o.vs - p.vs)); if (o.s >= p.s) { if (Math.abs(p.x - o.x) < 1.15 && !p.air) { if (p.shield > 0) R.crash(true); else { p.vx *= .55; p.vs *= .55; A.splat(1.3); FX.burst(p.x, p.y + 1, -p.s, 12, 3, .5); R.cam.shake = .4; } } return false; } }
      if (o.gift) { if (o.tgtH && (o.tt -= dt) <= 0) { R.res.got++; A.bell(); FX.burst(o.x, o.y, -o.s, 10, 3, .5); Z.UI.goal(R.res.got, R.m.goal.n); Z.UI.pop('🎁'); R.res.flakes += 3; Z.UI.flakes(R.res.flakes); return false; } R.giftM = R.giftM || new T.Mesh(W.boxGeo, Z.mat.prop); if (o.miss && o.y < W.ground(o.x - W.cx(o.s), o.s)) { FX.burst(o.x, o.y, -o.s, 6, 2, .4); return false; } }
      balls.put(o.x, o.y, -o.s, R.t * 9, o.gift ? .32 : .26, 0, R.t * 7, 0, o.gift ? tmpC.setHex(0xff5a4a) : wh); return o.life > 0;
    });
    dynBalls(wh); balls.end();
  }
  var tmpC = new T.Color();
  function dynBalls(wh) { R.dyn.forEach(function (d) { if (d.t === 'ball' && d.act) balls.put(d.x, d.y + d.r * .85, -d.s, 0, d.r, 0, -d.roll, 0, wh); }); }

  /* valiace sa gule a ratrak */
  function dynamic(dt) {
    var p = R.p, i = Math.floor(p.s / W.SEG) + 1, g = W.seg(i), u = p.x - W.cx(p.s);
    if (!g.dynOn && R.m.type !== 'demo') { g.dynOn = true; g.dyn.forEach(function (d) { if (d.t === 'cat') { var c = new T.Mesh(R.catGeo, Z.mat.prop); c.castShadow = true; c.rotation.order = 'YXZ'; dynG.add(c); R.dyn.push({ t: 'cat', s: d.s + 40, u: d.u, m: c, v: 3.5, act: true }); } else for (var k = 0; k < d.n; k++) { var sd = k % 2 ? 1 : -1, r = 1.1 + Math.random() * .8; R.dyn.push({ t: 'ball', s: d.s + 12 + k * 46 / d.n, u: sd * (W.hw(d.s) + 16), sd: sd, r: r, v: 0, roll: 0 }); } }); }
    R.dyn = R.dyn.filter(function (d) {
      if (d.s < p.s - 25) { if (d.m) dynG.remove(d.m); return false; }
      if (d.t === 'cat') { d.s += d.v * dt; var y = W.ground(d.u, d.s), y2 = W.ground(d.u, d.s + 3); d.m.position.set(W.cx(d.s) + d.u, y, -d.s); d.m.rotation.set(Math.atan((y2 - y) / 3), -W.dir(d.s), 0); if (Math.abs(d.s - p.s) < 2.9 && Math.abs(d.u - u) < 2.6 && p.y - y < 3) { R.crash(true); p.x = W.cx(p.s) + d.u + Math.sign(u - d.u || 1) * 3.4; } else if (d.s - p.s < 45 && !d.bp) { d.bp = true; A.beep(false); } return true; }
      if (!d.act && d.s - p.s < 34 + p.vs * .8) { d.act = true; d.v = 5 + R.m.hz * 4; }
      if (d.act) { d.u -= d.sd * d.v * dt; d.s += 2.5 * dt; d.roll += d.v / d.r * dt; d.x = W.cx(d.s) + d.u; d.y = W.ground(d.u, d.s); if (Math.random() < dt * 14) FX.puff(d.x, d.y + .2, -d.s, d.sd * 2, 1, 0, .8, .6, 1.5, .6); if (Math.abs(d.s - p.s) < d.r + .5 && Math.abs(d.u - u) < d.r + .4 && p.y - d.y < d.r * 1.7) { FX.burst(d.x, d.y + 1, -d.s, 16, 4, .9); R.crash(true); return false; } if (d.u * d.sd < -W.hw(d.s) - 8) return false; }
      return true;
    });
  }

  function rivals(dt) {
    var p = R.p, place = 1, m = R.m; R.riv.forEach(function (r) {
      if (R.go > 0) { r.y = W.height(r.u, r.s); } else {
        var tv = r.pace * (r.s < 60 ? 1.1 : 1) + 1.2 * Math.sin(R.t * .5 + r.ph), gap = r.s - p.s; if (!R.done) tv *= 1 - Z.clamp(gap / 260, -.24, R.ez ? .4 : .14); if (r.stun > 0) { r.stun -= dt; tv = 5; } if (m.L && r.s > m.L + 8) { tv = Math.max(0, 9 - (r.s - m.L) * .22); if (!r.fin) { r.fin = true; } }
        r.v = Z.damp(r.v, tv, 1.3, dt); r.s += r.v * dt; var tu = W.safeU(r.s + 6) + r.off; r.u += Z.clamp(tu - r.u, -5 * dt, 5 * dt) * 1.0; var h = W.height(r.u, r.s), h0 = r.y;
        if (r.air) { r.vy -= G_AIR * dt; r.y += r.vy * dt; if (r.y <= h) { r.y = h; r.air = false; if (Math.abs(gap) < 50) FX.burst(W.cx(r.s) + r.u, h, -r.s, 4, 2, .5, 1); } } else { var vy = (h - h0) / Math.max(dt, .001); if (h < h0 + (r.vy || 0) * dt - .09 && r.vy > -20) { r.air = true; r.y = h0 + r.vy * dt; } else { r.y = h; r.vy = Z.clamp(vy, -14, 9); } }
        var sg = W.seg(Math.floor(r.s / W.SEG)); if (sg.gap && h < W.base(r.s) - 3 && !r.air) r.y = W.base(r.s); if (sg.gap && r.air && r.s > sg.gap.s && r.s < sg.gap.s + sg.gap.w) r.y = Math.max(r.y, W.base(r.s) + .2);
        var du = p.x - W.cx(p.s) - r.u; if (Math.abs(gap) < 1.7 && Math.abs(du) < 1 && Math.abs(p.y - r.y) < 1.2 && !R.done) { var s = Math.sign(du) || 1; p.vx += s * 2.6; r.u -= s * .5; if (!r.bump) A.splat(.6); r.bump = true; if (p.turbo > 0) r.stun = 1; } else r.bump = false;
      }
      var x = W.cx(r.s) + r.u, y2 = W.height(r.u, r.s + 1), lat = W.safeU(r.s + 9) + r.off - r.u; r.m.position.set(x, r.y, -r.s); r.m.rotation.set(r.air ? Z.clamp(r.vy * .03, -.3, .3) : Math.atan(Z.clamp(y2 - W.height(r.u, r.s), -1, 1)), -W.dir(r.s) - Z.clamp(lat * .09, -.35, .35) + (r.stun > 0 ? r.stun * 7.4 : 0), -Z.clamp(lat * .1, -.4, .4)); r.m.visible = Math.abs(r.s - p.s) < 260 && r.m.position.distanceToSquared(Z.cam.position) > 7;
      if (r.v > 6 && !r.air && Math.random() < dt * 12 && Math.abs(r.s - p.s) < 60) FX.puff(x, r.y + .1, -r.s + .5, 0, 1, 0, .5, .5, 1.5, .55); if (r.s > p.s) place++;
    });
    if (R.riv.length && !R.done) { if (place !== R.res.place) { R.res.place = place; Z.UI.place(place, R.riv.length + 1); } R.throwT -= dt; if (R.throwT < 0 && !R.ez && m.hz > .12) { R.throwT = 9 + Math.random() * 6 - m.hz * 4; var f = R.riv.filter(function (r) { var d = p.s - r.s; return d > 4 && d < 45 && r.stun <= 0; })[0]; if (f) { R.pr.push({ x: W.cx(f.s) + f.u, y: f.y + 1.4, s: f.s, vx: 0, vy: 4, vs: p.vs + 17, tx: p.x, foe: true, life: 4 }); Z.UI.warn(); A.beep(false); } } }
  }

  function avalanche(dt) {
    var a = R.av, p = R.p, i; if (R.go > 0) { a.s = -62; } else { var gap = p.s - a.s, tv = R.m.goal.av * (gap > 95 ? 1.45 : gap > 48 ? 1.2 : gap < 16 ? .86 : 1); if (p.crash > 0 || p.inv > .5) tv *= .45; if (R.ez) tv = Math.min(tv, gap < 32 ? p.vs * .9 : 30); if (R.done) tv = Math.max(0, 14 - (R.t - R.doneT) * 9); a.v = Z.damp(a.v, tv, 1, dt); a.s += a.v * dt; gap = p.s - a.s; Z.UI.aval(gap); R.cam.shake = Math.max(R.cam.shake, Z.clamp(.3 - gap / 110, 0, .22)); if (gap < 2.5 && !R.done && !R.ez) { FX.burst(p.x, p.y, -p.s, 40, 8, 3, 3); A.crash(); R.finish(false, 'zasypany'); } if (gap < 26 && !a.w) { a.w = true; Z.say(Z.pick(['Lavína je blízko! Rýchlo!', 'Utekaj! Lavína!'])); } if (gap > 50) a.w = false; }
    var n = W.tier ? 2 : 1; for (i = 0; i < n; i++) if (a.v > 1 && Math.random() < dt * 62) { var u = (Math.random() * 2 - 1) * (W.hw(Math.max(0, a.s)) + 12), s = a.s - Math.random() * 7; FX.puff(W.cx(s) + u, W.ground(u, s) + .8 + Math.random() * 3, -s, (Math.random() - .5) * 5, 2 + Math.random() * 4, -a.v * (.85 + Math.random() * .4), 4.5 + Math.random() * 4.5, 1.2 + Math.random() * .6, .8, .95, 3); }
  }

  function mission(u, v, dt) {
    var m = R.m, p = R.p, i, q; if (R.combT > 0) { R.combT -= dt; if (R.combT <= 0) { R.combo = 1; } }
    if (m.type === 'slalom') { while (R.nextGate < m.goal.gates && W.gateAt(R.nextGate).s < p.s) { q = W.gateAt(R.nextGate); if (Math.abs(u - q.u) < m.gateW + (R.ez ? 3 : .35)) { R.res.gates++; A.gate(); R.res.flakes++; Z.UI.flakes(R.res.flakes); Z.UI.pop('✔'); } else { R.res.missed++; A.nope(); Z.UI.pop('✖'); } R.nextGate++; Z.UI.goal(R.res.gates, m.goal.gates, R.res.missed); } }
    marks.begin(); var up = 3.4 + Math.sin(R.t * 5) * .3, i0 = Math.floor(p.s / W.SEG); if (m.type === 'darceky' || m.type === 'zachrana') for (i = i0; i <= i0 + 2; i++) W.seg(i).items.forEach(function (q) { if (q.s < p.s - 5) return; if (q.t === 'house' && !q.done && m.type === 'darceky' && q.y !== undefined) marks.put(q.x, q.y + 9.3 + up * .2, -q.s, R.t * 2, 1.5); if (q.t === 'npc' && !q.hit) { if (q.y === undefined) { q.x = W.cx(q.s) + q.u; q.y = W.ground(q.u, q.s); } marks.put(q.x, q.y + up, -q.s, R.t * 2, 1); var an = R.animals[q.k]; an.visible = true; an.position.set(q.x, q.y + Math.abs(Math.sin(R.t * 4 + q.k)) * .16, -q.s); an.rotation.y = Math.PI + Math.sin(R.t + q.k) * .5; if (Math.abs(q.s - p.s) < 2.4 && Math.abs(q.u - u) < q.r + (R.ez ? 2.5 : 0) && p.y - q.y < 2.5) { q.hit = true; R.res.got++; an.userData.on = R.res.got; A.good(); A.bell(); Z.say(Z.pick(['Zachránený!', 'Máme ho! Ideme ďalej!', 'Naskoč si!']), true); Z.UI.goal(R.res.got, m.goal.n); R.res.flakes += 4; Z.UI.flakes(R.res.flakes); } } }); marks.end();
    if (m.type === 'triky') Z.UI.goal(R.res.points, m.goal.pts); if (m.type === 'nekonecno') { Z.UI.goal(Math.floor(p.s), Math.max(m.goal.best, 0)); if (Math.floor(p.s / 500) > (R.km || 0)) { R.km = Math.floor(p.s / 500); if (R.km) { Z.say(R.km * 500 + ' metrov!', true); A.good(); R.res.flakes += 10; } } }
    if (m.L) { Z.UI.prog(p.s / m.L, R.riv.map(function (r) { return r.s / m.L; }), R.av ? R.av.s / m.L : null); if (p.s >= m.L) R.finish(true); }
  }
  R.finish = function (ok, why) { if (R.done) return; R.done = ok ? 1 : 2; R.doneT = R.t; R.why = why; if (ok) { A.fanfare(); A.cheer(); var p = R.p; for (var i = 0; i < 24; i++) FX.puff(p.x + (Math.random() - .5) * 24, p.y + 5, -p.s - 6, 0, 3, -4, 1, 1.4, 1, .8, 3); } else A.sad(); setTimeout(function () { if (R.on && R.done) Z.rideEnd(R.m, R.res, ok, why); }, ok ? 2600 : 1700); };

  /* póza a umiestnenie jazdca */
  function place(dt) {
    var p = R.p, u = p.x - W.cx(p.s), P = C.POSE, sane = R.kind === 'sane', pose, ph = R.t; if (!hero) return;
    var f = 1.1, sa = Math.sin(p.a), ca = Math.cos(p.a), hh = function (dx, ds) { return W.height(p.x + dx - W.cx(p.s + ds), p.s + ds); }, pi = Math.atan(Z.clamp((hh(sa * f, ca * f) - hh(-sa * f, -ca * f)) / (2 * f), -1, 1)), ro = Math.atan(Z.clamp((hh(ca * .5, -sa * .5) - hh(-ca * .5, sa * .5)), -.7, .7));
    if (p.air) { pi = Z.clamp(Math.atan2(p.vy, 16) * .8, -.5, .5); ro = 0; }
    p.pitch = Z.damp(p.pitch, pi, p.air ? 3 : 14, dt); p.roll = Z.damp(p.roll, ro, p.air ? 3 : 12, dt); p.lean = Z.damp(p.lean, (p.st || 0) * Math.min(1, (R.v || 0) / 14) * (sane ? .3 : .55), 9, dt);
    hero.position.set(p.x, p.y + .05, -p.s); hero.rotation.set(p.pitch, -p.a - (p.st || 0) * .12, p.roll - (p.air ? p.lean * .3 : p.lean)); piv.rotation.set(0, 0, 0); if (p.crash > 0 && !sane) piv.rotation.set((1.25 - p.crash) * 9, (1.25 - p.crash) * 3, 0); else if (p.crash > 0) piv.rotation.set(0, (1.25 - p.crash) * 10, Math.sin(p.crash * 5) * .4); else { piv.rotation.set(p.flip, -p.spin, 0); }
    if (R.done === 1) pose = sane ? P.sledUp : P.cheer; else if (p.crash > 0) pose = P.fall; else if (sane) pose = p.air && p.airT > .3 ? P.sledUp : p.tuck > .7 ? P.sledTuck : P.sled; else pose = p.air ? (Math.abs(p.ws) + Math.abs(p.wf) > 2 ? P.grab : P.air) : p.ch > .05 || p.tuck > .7 ? P.tuck : P.ski;
    if (R.throwPose > 0) { R.throwPose -= dt; var tp = {}; for (var k in pose) tp[k] = pose[k]; tp.armR = [2.6 - (.35 - R.throwPose) * 4, 0, .5]; tp.foreR = [.4, 0, 0]; pose = tp; }
    R.rig.pose(pose, dt || 1, 11); var j = R.rig.j; j.tor.rotation.z = p.lean * .7; j.head.rotation.z = -p.lean * .4; j.head.rotation.y = -(p.st || 0) * .35; if (!sane && !p.air && p.crash <= 0) { j.thL.rotation.x += .1 * (p.st || 0); j.shL.rotation.x -= .2 * (p.st || 0); j.thR.rotation.x -= .1 * (p.st || 0); j.shR.rotation.x += .2 * (p.st || 0); }
    hero.visible = !(p.inv > 0 && p.crash <= 0 && !R.ez && Math.floor(R.t * 12) % 2 && R.res && R.res.crashes); hero.updateMatrixWorld(true);
    // šál
    tmp.set(.0, .06, .12); j.head.localToWorld(tmp); var v = R.v || 0, bk = tmp2.set(-p.vx, 0, p.vs); if (v < 1) bk.set(0, -1, .4); bk.normalize(); bk.y += v < 6 ? -.7 : -.12; scarf.update(tmp, new V(ca * .25, 1, sa * .25).normalize(), bk, R.t); scarf.m.visible = hero.visible;
    var gy = W.height(u, p.s); blob.visible = W.tier === 0 || p.air; blob.position.set(p.x, gy + .05, -p.s); blob.rotation.x = Math.atan((W.height(u, p.s + 1) - gy)); blob.scale.set(1.5, 1, 1.9);
    if (R.animals.length) { var n = 0; R.animals.forEach(function (an) { var o = an.userData.on; if (!o) { if (an.position.z > -p.s + 12) an.visible = false; return; } if (o <= R.res.got - 3) { an.visible = false; return; } n = R.res.got - o; tmp.set([0, -.16, .16][n], .42 + n * .12, .72 + n * .34); body.localToWorld(tmp); an.position.copy(tmp); an.rotation.set(0, -p.a, 0); an.scale.setScalar(.72); an.visible = true; }); }
  }
  function fxRide(u, v, h, dt) {
    var p = R.p, sa = Math.sin(p.a), ca = Math.cos(p.a), sane = R.kind === 'sane', off = sane ? .27 : .13; if (p.air) { tr1.lift(); tr2.lift(); } else { [[tr1, -off], [tr2, off]].forEach(function (q) { var x = p.x + ca * q[1], s = p.s - sa * q[1], y = W.height(x - W.cx(s), s) + .035; q[0].add(x, y, -s, ca, sa); }); }
    var ice = p.air ? 0 : W.isIce(u, p.s), n = p.air ? 0 : (p.skid * 70 + v * .9) * (1 - ice * .8) * dt; while (n > 0) { if (Math.random() < n) { var sd = p.skid > .25 ? Math.sign(p.st || 0) * -1 : (Math.random() < .5 ? -1 : 1); FX.puff(p.x + ca * sd * .3 - sa * .4, p.y + .1, -p.s - sa * sd * .3 + ca * .4, p.vx * .45 + ca * sd * (1 + p.skid * 4) * Math.random(), .8 + Math.random() * (1 + p.skid * 3), -p.vs * .45 + sa * sd, .35 + p.skid * .55, .45 + Math.random() * .35, 1.8, .55 + p.skid * .3); } n--; }
    if (p.turbo > 0 && Math.random() < dt * 40) FX.puff(p.x, p.y + .4, -p.s + 1, 0, .5, -p.vs * .5, .5, .4, 2, .9, 0);
    if (p.shield > 0 && Math.random() < dt * 14) { var an = Math.random() * 6.28; FX.puff(p.x + Math.cos(an) * 1.2, p.y + 1, -p.s + Math.sin(an) * 1.2, p.vx, .3, -p.vs, .35, .5, .5, .9, 0); }
    A.ride(Z.clamp(v / 30, 0, 1) * (p.air ? 1.3 : .8) + (W.weather === 'fujavica' ? .5 : 0), p.air ? 0 : Z.clamp(v / 14, 0, 1), p.air ? 0 : p.skid * (1 + ice), R.av ? Z.clamp(1 - (p.s - R.av.s) / 90, .1, 1) : 0, v);
  }

  /* kamera */
  R.camera = function (dt, snap) {
    var c = R.cam, p = R.p, cam = Z.cam, v = R.v || 0, demo = R.m.type === 'demo', pd = W.dir(p.s + 8); if (!c || !hero) return;
    if (demo && R.view) { R.view(cam, p, dt, c); return; }
    var ta = Z.lerp(p.a, pd, .45); c.a = snap || c.init ? ta : Z.damp(c.a, ta, 4.5, dt); var intro = R.go > 0 ? Z.smooth(.6, 3.2, R.go) : 0, d = Z.lerp(5.2 + v * .05, 4, intro), hi = Z.lerp(2.35 + v * .012, 1.3, intro), ang = c.a + intro * 2.6;
    if (R.done === 1) { var k = Z.smooth(0, 2, R.t - R.doneT); ang += k * 2.5; hi -= k * .5; }
    var x = p.x - Math.sin(ang) * d, s = p.s - Math.cos(ang) * d, gy = W.ground(p.x - W.cx(p.s), p.s), py = Math.max(gy, Math.min(p.y, gy + 6)); c.py = snap || c.init ? py : Z.damp(c.py, py, p.air ? 5 : 13, dt);
    var y = Math.max(c.py + hi + .2 * d * Math.cos(ang) * (1 - intro), W.ground(x - W.cx(s), s) + .9); c.y = snap || c.init ? y : Z.damp(c.y, y, 10, dt); c.init = false; c.shake = Math.max(0, c.shake - dt * .9); var sh = c.shake * c.shake * 2.2;
    cam.position.set(x + (Math.random() - .5) * sh, c.y + (Math.random() - .5) * sh, -s); var la = Z.lerp(5.5, 0, intro) * (R.done === 1 ? 0 : 1), ls = p.s + Math.cos(c.a) * la, lx = p.x + Math.sin(c.a) * la; cam.up.set(Math.sin(p.lean * .16) * Math.cos(c.a), 1, 0).normalize(); cam.lookAt(lx, c.py + .95 - W.cfg.slope * la * .75, -ls);
    c.fov = Z.damp(c.fov, 60 + Z.clamp(v - 12, 0, 18) * .75 + (p.turbo > 0 ? 7 : 0), 4, dt); cam.fov = c.fov; cam.updateProjectionMatrix();
  };
  R.focus = function () { return hero ? hero.position : Z.cam.position; };
})();
