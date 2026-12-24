'use strict';
/* ===== Biely štít – guľovačka: úkryty, vlny súperov, oživení snehuliaci, ľadový obor ===== */
(function () {
  var T = THREE, W = Z.W, C = Z.C, FX = Z.FX, A = Z.A, F = Z.F = { on: false }, V = T.Vector3, GR = 11, PZ = 9;
  var ground, walls, balls, dots, ring, warnR, N, rig, hero, ray = new T.Raycaster(), v1 = new V(), v2 = new V(), white = new T.Color(1, 1, 1), parts = {}, scarf;

  F.init = function (scene) {
    F.scene = scene; var B = new Z.Builder(), r = Z.rng(4), i, j;
    for (j = 0; j < 4; j++) for (i = 0; i < 5; i++) { var x = (i - 2) * .66 + (j % 2 ? .33 : 0); if (j % 2 && i === 4) continue; B.add(Z.G.box, j % 2 ? 0xe4edf8 : 0xd6e4f3, x, .16 + j * .3, 0, (r() - .5) * .07, (r() - .5) * .12, (r() - .5) * .06, .64, .28, .62 - j * .05); }
    for (i = 0; i < 5; i++) B.add(Z.G.sph, 0xf2f6fc, (i - 2) * .66, 1.22, 0, 0, 0, 0, .42, .14, .33); for (i = 0; i < 7; i++) B.add(Z.G.sph, 0xf2f6fc, (i - 3) * .55, 0, .3, 0, 0, 0, .5, .16, .36);
    walls = new Z.Pool(scene, B.build(), Z.mat.propInst, 24, { cast: true, recv: true });
    B = new Z.Builder(); B.add(Z.G.sph, 0xf4f8fd, 0, 0, 0); balls = new Z.Pool(scene, B.build(), Z.mat.propInst, 60, { cast: true, color: true });
    dots = new Z.Pool(scene, new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .9 }), 30, {});
    var rg = new T.RingGeometry(.78, 1, 30); rg.rotateX(-Math.PI / 2); ring = new T.Mesh(rg, new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .9, depthTest: false })); ring.visible = false; ring.renderOrder = 6; scene.add(ring);
    warnR = new Z.Pool(scene, rg, new T.MeshBasicMaterial({ color: 0xff3b2a, transparent: true, opacity: .75, depthWrite: false }), 8, {});
    // diely snehuliaka zvlášť, aby sa dal rozstrieľať po guliach
    var g = Z.G, sw = 0xeef4fb, k; B = new Z.Builder(); B.add(g.sphH, sw, 0, .5, 0, 0, 0, 0, .64, .56, .64); parts.a = B.build();
    B = new Z.Builder(); B.add(g.sphH, sw, 0, 0, 0, 0, 0, 0, .46); for (k = 0; k < 3; k++) B.add(g.sphL, 0x15181d, 0, -.18 + k * .16, .44 - Math.abs(k - 1) * .03, 0, 0, 0, .045); for (k = -1; k <= 1; k += 2) { B.add(g.cyl6, 0x4b3524, k * .68, .16, .12, .5, 0, -k * 1.05, .03, .75, .03); for (i = -1; i <= 1; i++) B.add(g.cyl6, 0x4b3524, k * 1.03, .38 + i * .06, .24, .5, 0, -k * (1 + i * .5), .015, .2, .015); } parts.b = B.build();
    B = new Z.Builder(); B.add(g.sphH, sw, 0, 0, 0, 0, 0, 0, .32).add(g.cone, 0xf07818, 0, 0, .46, Math.PI / 2, 0, 0, .065, .38, .065).add(g.cyl, 0x22262e, 0, .27, 0, 0, 0, 0, .35, .04, .35).add(g.cyl, 0x22262e, 0, .45, 0, 0, 0, 0, .22, .34, .22).add(g.cyl, 0x1f9ad0, 0, .33, 0, 0, 0, 0, .23, .08, .23).add(g.tor, 0x1f9ad0, 0, -.25, 0, Math.PI / 2, 0, 0, .3, .3, .45); for (k = -1; k <= 1; k += 2) B.add(g.sph, 0x15181d, k * .12, .08, .27, 0, 0, 0, .055, .07, .04).add(g.sphL, 0xff5a2a, k * .12, .08, .305, 0, 0, 0, .026).add(g.box, 0x15181d, k * .12, .18, .28, 0, 0, k * .45, .14, .03, .03); B.add(g.box, 0x15181d, 0, -.13, .28, .2, 0, 0, .2, .05, .03); parts.c = B.build();
    // ľadový obor
    B = new Z.Builder(); var rk = Z.rockGeo(8), ice = 0x3f8fd0; B.add(rk, 0xa9c8e6, 0, 2.5, 0, 0, 0, 0, 1.75, 1.7, 1.35).add(rk, 0x86b3dc, 0, 4.3, .1, 0, 1, 0, 1.55, 1.1, 1.15).add(rk, ice, 0, 1.2, 0, 0, 2, 0, 1.25, .8, 1); for (k = -1; k <= 1; k += 2) { B.add(rk, 0x9cc0e2, k * .8, .65, .1, 0, k, 0, .65, .95, .75).add(rk, ice, k * 1.75, 4.7, 0, 0, k, 0, .85, .75, .85); for (i = 0; i < 3; i++) B.add(g.cone, 0xb8e4fa, k * (1.5 + i * .3), 5.4 + (i % 2) * .15, -.1, 0, 0, -k * (.2 + i * .25), .16, 1, .16); } parts.boss = B.build();
    B = new Z.Builder(); B.add(rk, 0xb4d2ec, 0, .3, 0, 0, 3, 0, .8, .85, .75).add(g.box, 0x1a2a3e, 0, .1, .66, 0, 0, 0, .7, .2, .2); for (k = -1; k <= 1; k += 2) B.add(g.sph, 0x1a2a3e, k * .3, .5, .6, 0, 0, 0, .17, .13, .12).add(g.cone, 0xb8e4fa, k * .55, 1.15, 0, 0, 0, -k * .5, .2, .9, .2).add(g.cone, 0xf2f8fd, k * .2, .08, .78, Math.PI, 0, 0, .06, .22, .06); B.add(g.cone, 0xb8e4fa, 0, 1.3, 0, 0, 0, 0, .2, .9, .2); parts.bossH = B.build();
    B = new Z.Builder(); for (k = -1; k <= 1; k += 2) B.add(g.sph, 0x35e6ff, k * .3, .51, .7, 0, 0, 0, .08); parts.bossE = B.build();
    B = new Z.Builder(); B.add(rk, 0x94bbe0, 0, -.9, 0, 0, 0, 0, .52, 1.05, .52).add(rk, ice, 0, -2.1, .15, 0, 2, 0, .62, .85, .62).add(rk, 0xeef4fb, 0, -3, .25, 0, 1, 0, .66, .55, .66); parts.bossA = B.build();
    B = new Z.Builder(); B.add(g.ico, 0xffb02a, 0, 0, 0); parts.weak = B.build();
    for (k in parts) parts[k].userData = { shared: true };
  };
  function part(k, mat) { var m = new T.Mesh(parts[k], mat || Z.mat.prop); m.castShadow = true; m.userData.shared = true; return m; }
  function fh(x, z) { var r = Math.sqrt(x * x + (z + 4) * (z + 4)), y = N(x * .13, z * .13) * .16; if (r > 24) y += (r - 24) * .12 + Math.pow(Math.max(0, r - 24) / 20, 2) * 2.6 + N.fbm(x * .05, z * .05, 3) * Math.min(5, (r - 24) * .25); return y; }
  function makeGround() {
    if (ground) { F.scene.remove(ground); ground.geometry.dispose(); }
    var n = 84, S = 150, p = [], ix = [], i, j, col = [], aux = []; for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) { var a = i / n * 2 - 1, b = j / n * 2 - 1; var x = a * (.35 + .65 * a * a) * S / 2, z = b * (.35 + .65 * b * b) * S / 2 - 6; p.push(x, fh(x, z), z); col.push(.9, .93, .975); aux.push(x, 0, 0); if (i < n && j < n) { var q = j * (n + 1) + i, w = q + n + 1; if ((i + j) & 1) ix.push(q, w, q + 1, q + 1, w, w + 1); else ix.push(q, w, w + 1, q, w + 1, q + 1); } }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('aux', new T.Float32BufferAttribute(aux, 3)); g.setIndex(ix); g.computeVertexNormals(); ground = new T.Mesh(g, Z.mat.snow); ground.receiveShadow = true; F.scene.add(ground);
  }

  F.start = function (m) {
    F.clean(); F.m = m; F.on = true; F.t = 0; F.done = 0; F.ez = Z.easy(); N = Z.makeNoise(m.seed); W.cfg = W.cfg || {}; W.hide(); W.ensureTree(W.BIO[m.bio].snowT); W.mood(m.tod, m.weather, m.seed, m.bio); FX.clear(); FX.mood(); makeGround();
    var r = Z.rng(m.seed + 1), P = W.pools, i, a, d, c = new T.Color(), nt = m.bio === 'ladovec' ? 14 : m.bio === 'hrebene' ? 50 : 150;
    ['near', 'far', 'rock', 'house', 'win', 'lamp', 'lampG', 'lampL', 'snowman', 'pole'].forEach(function (k) { P[k].begin(); });
    for (i = 0; i < nt; i++) { a = r() * 6.28; d = 27 + Math.pow(r(), 1.3) * 42; var x = Math.cos(a) * d, z = Math.sin(a) * d - 6; if (z > 8 && Math.abs(x) < 10) continue; c.setScalar(r.range(.8, 1.1)); P[d < 40 ? 'near' : 'far'].put(x, fh(x, z) - .2, z, r() * 6, r.range(.7, 1.4), 0, 0, 0, c); }
    for (i = 0; i < 22; i++) { a = r() * 6.28; d = r.range(25, 55); x = Math.cos(a) * d; z = Math.sin(a) * d - 6; if (z > 8 && Math.abs(x) < 10) continue; P.rock.put(x, fh(x, z) - .5, z, r() * 6, r.range(1, m.bio === 'kanon' || m.bio === 'hrebene' ? 5 : 2.2)); }
    if (m.bio === 'dedina' || m.bio === 'les') for (i = 0; i < 3; i++) { x = -26 + i * 24 + r() * 5; z = -31 - r() * 5; P.house.put(x, fh(x, z) - .8, z, 0, 1.15, 0, 0, 0, white); P.win.put(x, fh(x, z) - .8, z, 0, 1.15); }
    if (W.night > .8) for (i = -1; i <= 1; i += 2) { P.lamp.put(i * 13, fh(i * 13, -6), -6, i > 0 ? Math.PI : 0, 1); P.lampG.put(i * 13, fh(i * 13, -6), -6, i > 0 ? Math.PI : 0, 1); P.lampL.put(i * 10, .25, -6, 0, 15, 1); }
    ['near', 'far', 'rock', 'house', 'win', 'lamp', 'lampG', 'lampL', 'snowman', 'pole'].forEach(function (k) { P[k].end(); });
    var me = Z.me(); hero = F.hero = new T.Group(); rig = C.make({ seed: me.look.jacket, beanie: true, pack: false }); hero.add(rig.root); hero.rotation.order = 'YXZ'; hero.scale.setScalar(1.12); F.scene.add(hero); scarf = new C.Scarf(C.design(me.look.jacket).c); F.scene.add(scarf.m);
    F.W = [-6.4, 0, 6.4].map(function (x) { return { x: x, z: PZ - 1.35, hp: 1, mine: true }; }); if (m.type !== 'obrana') for (i = 0; i < 6; i++) F.W.push({ x: (i % 3 - 1) * 7 + r.range(-1.6, 1.6), z: -.5 - Math.floor(i / 3) * 5.5 + r.range(-.8, .8), hp: .85 });
    var ud = me.up; F.max = 5 + Math.min(7, ud.snow); F.rate = .42 / (1 + .05 * ud.snow); F.p = { x: 0, up: 0, cd: 0, ammo: F.max, hit: 0, mega: 0, vx: 0 }; F.hearts = 5; F.pr = []; F.en = []; F.wave = 0; F.waitW = 2.2; F.res = { flakes: 0, hits: 0, thrown: 0, wave: 0, points: 0, ko: 0 }; F.aim = null; F.camA = 0; F.shake = 0; F.total = m.goal.waves || 1e9; F.queue = []; F.poseT = 0; F.thr = 0; F.lastAmmo = -1;
    Z.UI.hearts(5); Z.UI.goal(0, m.goal.waves || 0); F.camera(0, true);
  };
  F.clean = function () { if (!F.on) return; F.on = false; F.en.forEach(function (e) { kill(e); }); F.en = []; if (hero) { C.dispose(hero); hero = null; } if (scarf) { F.scene.remove(scarf.m); scarf.m.geometry.dispose(); scarf = null; } if (ground) { F.scene.remove(ground); ground.geometry.dispose(); ground = null; }[walls, balls, dots, warnR].forEach(function (p) { p.begin(); p.end(); }); ring.visible = false; FX.clear(); W.hide(); A.quiet(); };
  function kill(e) { if (e.g) C.dispose(e.g); }

  function spawn(k) {
    var m = F.m, e = { k: k, t: 0, st: 'in', hp: 1, x: (Math.random() - .5) * 26, z: -26, g: new T.Group(), ph: Math.random() * 6, dir: 0 }, d = m.hz; e.g.rotation.order = 'YXZ';
    if (k === 'snehuliak') { e.hp = d < .2 && Math.random() < .6 ? 2 : 3; e.a = part('a'); e.b = part('b'); e.c = part('c'); e.g.add(e.a, e.b, e.c); e.s = .95 + Math.random() * .35; e.g.scale.setScalar(e.s); e.v = 1.05 + d * 1.1 + Math.random() * .4; e.x = (Math.random() - .5) * 18; e.z = -25; }
    else if (k === 'obor') { e.hp = e.mhp = Math.round(m.goal.hp); e.a = part('boss'); e.h = part('bossH'); e.h.position.set(0, 5.35, .5); e.eye = part('bossE', Z.mat.glow); e.h.add(e.eye); e.l = part('bossA'); e.r = part('bossA'); e.l.position.set(-2, 4.7, .1); e.r.position.set(2, 4.7, .1); e.g.add(e.a, e.h, e.l, e.r); e.wk = part('weak', new T.MeshBasicMaterial({ vertexColors: true })); e.wk.scale.setScalar(.34); e.g.add(e.wk); e.x = 0; e.z = -26; e.wi = 0; e.g.scale.setScalar(1.05); }
    else { var seed = 30 + Math.floor(Math.random() * 5000); e.rig = C.make({ seed: seed, beanie: k !== 'velky', pack: false }); e.g.add(e.rig.root); e.s = k === 'velky' ? 1.35 : 1.05; e.g.scale.setScalar(e.s); e.hp = k === 'velky' ? 3 : d > .5 && Math.random() < .6 ? 2 : 1; e.v = k === 'bezec' ? 5.4 : 4 + d * 1.5; if (k === 'stit') { e.sh = C.sled(1 + Math.floor(Math.random() * 20)); e.sh.rotation.set(-1.35, 0, 0); e.sh.position.set(0, .55, -.62); e.g.add(e.sh); } e.ball = new T.Mesh(balls.m.geometry, Z.mat.prop); e.ball.userData.shared = true; e.ball.scale.setScalar(k === 'velky' ? .3 : .11); e.ball.visible = false; e.rig.j.handR.add(e.ball); }
    F.scene.add(e.g); F.en.push(e); if (k !== 'snehuliak' && k !== 'obor') pickSpot(e); return e;
  }
  function pickSpot(e) { var w = F.W.filter(function (q) { return !q.mine && q.hp > .25 && !F.en.some(function (o) { return o !== e && o.w === q; }); }); if (e.k === 'bezec' || !w.length) { e.w = null; e.tx = (Math.random() - .5) * 20; e.tz = -1.5 - Math.random() * 7; } else { e.w = Z.pick(w); e.tx = e.w.x + (Math.random() - .5) * 1.6; e.tz = e.w.z - 1.15; } e.st = 'run'; }
  function nextWave() {
    F.wave++; F.res.wave = F.wave - 1; var m = F.m, n, i, q = [], d = m.hz + (m.goal.waves ? F.wave * .02 : F.wave * .035); Z.UI.goal(F.wave, m.goal.waves || 0); Z.UI.pop('⚑ ' + F.wave); A.beep(true); F.W.forEach(function (w) { w.hp = w.mine ? 1 : Math.max(w.hp, .75); });
    if (m.type === 'obor') { q = ['obor']; Z.say('Pozor! Ľadový obor! Mier na svietiaci kameň!'); }
    else if (m.type === 'obrana' || (m.type === 'prezitie' && F.wave % 2 === 0)) { n = Math.round(2 + d * 6 + F.wave * .6); if (F.ez) n = 3 + Math.min(3, F.wave); for (i = 0; i < n; i++) q.push('snehuliak'); }
    else { n = Math.round(2 + d * 4 + F.wave * .5); if (F.ez) n = Math.min(3, 1 + F.wave); for (i = 0; i < n; i++) { var r = Math.random(); q.push(!F.ez && d > .25 && r < .2 ? 'stit' : !F.ez && d > .15 && r < .38 ? 'velky' : r < .55 && d > .08 ? 'bezec' : 'chlapec'); } }
    F.queue = q; F.qt = 0;
  }
  function throwBall(o) { F.pr.push(o); }
  function lob(from, to, tt, big, foe) { return { x: from.x, y: from.y, z: from.z, vx: (to.x - from.x) / tt, vy: (to.y - from.y) / tt + .5 * GR * tt, vz: (to.z - from.z) / tt, r: big ? .48 : .15, big: big, foe: foe, t: 0, tt: tt, tx: to.x, tz: to.z }; }

  F.step = function (dt) {
    var p = F.p, I = Z.I, m = F.m, i, e; F.t += dt; if (!F.done) { if (F.waitW > 0) { F.waitW -= dt; if (F.waitW <= 0) nextWave(); } else if (!F.queue.length && !F.en.some(function (q) { return q.st !== 'out'; })) { F.res.wave = F.wave; if (F.wave >= F.total) F.finish(true); else { F.waitW = 2; F.res.flakes += 3; Z.UI.flakes(F.res.flakes); A.good(); Z.say(Z.pick(['Výborne! Ďalšia vlna!', 'Super! Priprav sa!', 'Idú ďalší!']), true); } } }
    F.qt -= dt; var cap = F.m.type === 'obrana' ? 7 : 5; if (F.queue.length && F.qt <= 0 && F.en.length < cap) { spawn(F.queue.shift()); F.qt = F.ez ? 2.6 : 1.1; }
    // hráč
    var aim = F.aim && !F.done, tgt = Z.clamp(I.steer, -1, 1) * (aim ? 3 : 5.6); p.vx = Z.damp(p.vx, tgt, 10, dt); p.x = Z.clamp(p.x + p.vx * dt, -9.2, 9.2); p.cd -= dt; if (p.hit > 0) p.hit -= dt; if (p.thr > 0) p.thr -= dt; if (!aim && p.ammo < F.max) { p.re = (p.re || 0) + dt; if (p.re > .36) { p.re = 0; p.ammo++; } } p.up = Z.damp(p.up, aim || p.thr > 0 ? 1 : 0, 12, dt); if (p.ammo !== F.lastAmmo) { F.lastAmmo = p.ammo; Z.UI.ammo(p.ammo, F.max); }
    var moving = Math.abs(p.vx) > .8, pose = F.done === 1 ? C.POSE.cheer : F.done ? C.POSE.sad : p.hit > 0 ? C.POSE.fall : p.thr > 0 ? C.POSE.thrown : aim ? C.POSE.aim : moving ? C.run(F.t * 13, 1) : C.POSE.duck; rig.pose(pose, dt, 14); var ry = F.done ? Math.PI : moving && !aim ? -Math.sign(p.vx) * 1.2 : aim && F.hitP ? -Math.atan2(F.hitP.x - p.x, PZ - F.hitP.z) : 0; hero.rotation.y = Z.damp(hero.rotation.y, ry, 10, dt); hero.position.set(p.x, fh(p.x, PZ), PZ);
    hero.updateMatrixWorld(true); v1.set(0, .06, .12); rig.j.head.localToWorld(v1); scarf.update(v1, v2.set(.2, 1, 0).normalize(), new V(-p.vx * .1 + .25, -.55, .5).normalize(), F.t);
    if (aim) target(); else { dots.begin(); dots.end(); ring.visible = false; }
    for (i = F.en.length - 1; i >= 0; i--) { e = F.en[i]; think(e, dt); if (e.dead) { kill(e); F.en.splice(i, 1); } }
    flight(dt); walls.begin(); F.W.forEach(function (w) { if (w.hp > .12) walls.put(w.x, fh(w.x, w.z) - .06, w.z, w.mine ? 0 : (w.x * 7 % 1) * .25, 1, Math.max(.2, w.hp)); }); walls.end(); A.ride(.25 + (W.weather === 'fujavica' ? .5 : 0), 0, 0, 0, 4); F.shake = Math.max(0, F.shake - dt);
  };
  /* mierenie: lúč z prsta → súper alebo zem */
  function target() {
    ray.setFromCamera(F.aim, Z.cam); var o = ray.ray.origin, d = ray.ray.direction, best = null, bd = 1e9; F.en.forEach(function (e) { if (e.st === 'out') return; var h = e.k === 'obor' ? 6 : e.k === 'snehuliak' ? 2 : 1.7 * (e.s || 1), t = (e.z - o.z) / d.z; if (t < 0) return; var x = o.x + d.x * t, y = o.y + d.y * t, dx = Math.abs(x - e.x), w = e.k === 'obor' ? 2.6 : F.ez ? 2.6 : 1.15; if (dx < w && y > -1.2 && y < h + (F.ez ? 2 : .8) && t + dx < bd) { bd = t + dx; best = { e: e, x: x, y: y }; } });
    var from = v2.set(F.p.x + .3, fh(F.p.x, PZ) + 1.75, PZ - .3).clone(), to, tt;
    if (best) { var e = best.e, ch = e.k === 'obor' ? 0 : e.k === 'snehuliak' ? topY(e) : (e.st === 'hide' ? .85 : e.st === 'run' ? 1.2 : 1.45) * e.s; to = new V(e.x, fh(e.x, e.z) + ch, e.z); if (e.k === 'obor') { to.set(best.x, Math.max(.6, best.y), e.z + 1.2); e.wk.getWorldPosition(v1); if (F.ez || v1.distanceTo(to) < 1.5) to.copy(v1); } tt = from.distanceTo(to) / 21 + .1; if (e.vx !== undefined) { to.x += e.vx * tt * (F.ez ? 1 : .75); to.z += (e.vz || 0) * tt * (F.ez ? 1 : .75); } }
    else { var t = d.y < -.01 ? -(o.y - .3) / d.y : 60; t = Math.min(t, 55); to = new V(o.x + d.x * t, Math.max(.2, o.y + d.y * t), o.z + d.z * t); tt = from.distanceTo(to) / 21 + .1; }
    F.hitP = to; F.shot = lob(from, to, tt, false, false); F.shot.tgt = best ? best.e : null; dots.begin(); for (var i = 1; i < 16; i++) { var q = i / 16 * tt; dots.put(from.x + F.shot.vx * q, from.y + F.shot.vy * q - .5 * GR * q * q, from.z + F.shot.vz * q, 0, .035 + .03 * i / 16); } dots.end(); ring.visible = true; ring.position.copy(to); ring.rotation.set(best ? Math.PI / 2 : 0, 0, 0); ring.scale.setScalar(best ? .62 : .5); ring.material.color.setHex(best ? 0xff7a1a : 0xffd23a);
  }
  F.release = function () { var p = F.p; if (!F.on || F.done || !F.aim) { F.aim = null; return; } if (F.shot && p.cd <= 0 && p.hit <= 0) { if (p.ammo > 0) { p.ammo--; p.cd = F.rate; p.thr = .3; if (p.megaOn) { p.megaOn = false; F.shot.big = true; F.shot.r = .6; F.shot.mega = true; Z.UI.mega(0); } throwBall(F.shot); F.res.thrown++; A.whoosh(); } else { A.nope(); Z.UI.pop('…'); } } F.shot = null; F.aim = null; };
  F.megaPress = function () { var p = F.p; if (p.mega >= 1) { p.mega = 0; p.megaOn = true; Z.UI.mega(2); A.good(); } else A.nope(); };
  function topY(e) { return (e.hp >= 3 ? 1.75 : e.hp === 2 ? 1.2 : .55) * e.s; }

  function hitE(e, b) {
    var p = F.p, dmg = b.mega ? 3 : 1, x = b.x, y = b.y, z = b.z; if (e.k === 'stit' && e.st !== 'aim' && !b.mega) { A.splat(.7); FX.burst(x, y, z, 6, 2, .4); e.sh.rotation.z = .3; Z.UI.pop('🛡'); e.brk = (e.brk || 0) + 1; if (e.brk >= 3) { e.k = 'chlapec'; C.dispose(e.sh); e.sh = null; e.hitT = .5; A.crash(); } return; }
    if (e.k === 'obor') { e.wk.getWorldPosition(v1); var wk = v1.distanceTo(v2.set(x, y, z)) < 1.25; dmg = wk ? 4 : 1; if (b.mega) dmg *= 2.5; if (wk) { e.wi = (e.wi + 1 + Math.floor(Math.random() * 2)) % 4; A.good(); e.flinch = .5; Z.UI.pop('★'); } }
    e.hp -= dmg; F.res.hits++; F.res.points += 10; if (!p.megaOn) { p.mega = Math.min(1, p.mega + (F.ez ? .2 : .13 + .012 * Math.min(10, Z.me().up.snow))); Z.UI.mega(p.mega); } A.splat(1.2); FX.burst(x, y, z, b.mega ? 26 : 12, b.mega ? 5 : 3, b.mega ? 1.1 : .55, 2); e.hitT = .45; if (e.k === 'obor') Z.UI.boss(Math.max(0, e.hp / e.mhp));
    if (e.hp <= 0) { e.st = 'out'; e.t = 0; e.vx = e.vz = 0; F.res.ko++; F.res.flakes += e.k === 'obor' ? 25 : e.k === 'velky' ? 3 : 2; Z.UI.flakes(F.res.flakes); A.flake(F.res.ko % 8); if (e.k === 'obor') { A.crash(); A.roar(); F.shake = 1; FX.burst(e.x, 3, e.z, 50, 7, 2.6, 4); F.en.forEach(function (o) { if (o !== e && o.st !== 'out') { o.st = 'out'; o.t = 0; } }); F.queue = []; } if (e.k === 'snehuliak') FX.burst(e.x, .6, e.z, 16, 4, .9); }
  }
  function hurt(b) { var p = F.p; if (p.hit > 0 || F.done) return; A.splat(1.4); FX.burst(p.x, 1.2, PZ - .3, 16, 3, .55); F.shake = .5; if (F.ez) { p.hit = .4; return; } p.hit = .7; F.aim = null; F.hearts--; Z.UI.hearts(F.hearts); Z.UI.splat(); if (F.hearts <= 0) F.finish(false); }

  function flight(dt) {
    balls.begin(); warnR.begin(); F.pr = F.pr.filter(function (b) {
      b.t += dt; if (b.tgt && b.tgt.st !== 'out' && F.ez) { b.vx += ((b.tgt.x - b.x) / Math.max(.08, b.tt - b.t) - b.vx) * Math.min(1, dt * 10); }
      var oz = b.z; b.x += b.vx * dt; b.vy -= GR * dt; b.y += b.vy * dt; b.z += b.vz * dt; var g = fh(b.x, b.z), i, w, e; if (b.big && Math.random() < dt * 25) FX.puff(b.x, b.y, b.z, 0, 0, 0, .5, .4, 1, .6, 1);
      for (i = 0; i < F.W.length; i++) { w = F.W[i]; if (w.hp <= .12 || Math.abs(b.x - w.x) > 1.75 || (oz - w.z) * (b.z - w.z) > .02 || b.y - g > 1.28 * w.hp + .1) continue; if (!!w.mine !== !!b.foe) continue; FX.burst(b.x, b.y, w.z, 9, 2.5, .5); A.splat(.6); w.hp -= b.big ? .45 : w.mine ? .1 : .14; if (b.mega) { boom(b); } return false; }
      if (b.foe) { warnR.put(b.tx, .12 + fh(b.tx, b.tz), b.tz, 0, (b.big ? 1.3 : .55) * (1.25 - .25 * Math.min(1, b.t / b.tt))); if (Math.abs(b.z - PZ) < .5 && Math.abs(b.x - F.p.x) < (b.big ? 1.15 : .5) && b.y < (F.p.up > .5 ? 1.95 : 1.15)) { hurt(b); return false; }
        for (i = 0; i < F.pr.length; i++) { e = F.pr[i]; if (!e.foe && b.big && Math.abs(e.z - b.z) < 1.3 && Math.abs(e.x - b.x) < .9 && Math.abs(e.y - b.y) < .9) { e.t = 99; FX.burst(b.x, b.y, b.z, 20, 4, .8); A.splat(1.3); F.res.points += 15; Z.UI.pop('💥'); return false; } } }
      else for (i = 0; i < F.en.length; i++) { e = F.en[i]; if (e.st === 'out') continue; var R = e.k === 'obor' ? 2 : e.k === 'snehuliak' ? .75 : .5 * e.s + .08, H = e.k === 'obor' ? 6.6 : e.k === 'snehuliak' ? topY(e) + .5 : (e.st === 'hide' ? 1.05 : 1.75) * e.s, dz = e.k === 'obor' ? 1.5 : .55; if (Math.abs(b.x - e.x) < R + b.r && b.y - g < H + b.r && (Math.abs(b.z - e.z) < dz || (oz - e.z) * (b.z - e.z) < 0)) { hitE(e, b); if (b.mega) boom(b, e); return false; } }
      if (b.y < g + .05 || b.t > 6) { if (b.t < 6) { FX.burst(b.x, g + .1, b.z, b.big ? 14 : 5, b.big ? 4 : 2, b.big ? .8 : .4, 1); A.splat(b.big ? .8 : .3); if (b.mega) boom(b); if (b.foe && b.big && Math.abs(b.x - F.p.x) < 1.3 && Math.abs(b.z - PZ) < 1.6) hurt(b); } return false; }
      balls.put(b.x, b.y, b.z, b.t * 6, b.r, 0, b.t * 5, 0, white); return true;
    }); balls.end(); warnR.end();
  }
  function boom(b, not) { FX.burst(b.x, b.y, b.z, 30, 7, 1.2, 3); F.shake = .4; F.en.slice().forEach(function (e) { if (e !== not && e.st !== 'out' && Math.abs(e.x - b.x) < 4 && Math.abs(e.z - b.z) < 4) hitE(e, { x: e.x, y: 1, z: e.z, mega: e.k !== 'obor' }); }); }

  function think(e, dt) {
    var m = F.m, p = F.p, y, d = m.hz; e.t += dt; if (e.hitT > 0) e.hitT -= dt; var ox = e.x, oz = e.z;
    if (e.k === 'snehuliak') {
      if (e.st === 'out') { e.g.scale.setScalar(Math.max(.01, e.s * (1 - e.t * 2.5))); if (e.t > .4) e.dead = true; return; } e.st = 'go'; var sp = e.v * (e.hitT > 0 ? .1 : 1) * (F.ez ? .5 : 1) * (F.done ? 0 : 1), hop = Math.abs(Math.sin(e.t * 5 + e.ph)); e.z += sp * dt; e.x += Math.sin(e.t * .9 + e.ph) * .8 * dt; y = fh(e.x, e.z) + hop * .28; e.g.position.set(e.x, y, e.z); e.g.rotation.set(0, Math.sin(e.t * 2.5) * .15, Math.sin(e.t * 5 + e.ph) * .09);
      e.b.visible = e.hp >= 2; e.c.visible = true; e.b.position.y = 1.18; e.c.position.y = e.hp >= 3 ? 1.76 : e.hp === 2 ? 1.76 - .1 : 1.18; if (e.hp === 2) { e.c.position.y = 1.74; e.a.visible = true; e.b.scale.setScalar(.86); }
      if (e.hp === 2) { e.b.position.y = 1.1; e.c.position.y = 1.62; }
      if (e.z > PZ - 2.3 && !F.done) { e.st = 'out'; e.t = 0; FX.burst(e.x, .8, e.z, 24, 5, 1); F.W.forEach(function (w) { if (w.mine && Math.abs(w.x - e.x) < 3.2) w.hp -= .5; }); if (F.ez) { A.splat(1); } else { F.shake = .5; A.crash(); F.hearts--; Z.UI.hearts(F.hearts); if (F.hearts <= 0) F.finish(false); } }
    } else if (e.k === 'obor') boss(e, dt);
    else {
      var P = C.POSE, pose; if (e.st === 'out') { pose = P.fall; e.rig.pose(pose, dt, 8); e.g.rotation.x = Z.damp(e.g.rotation.x, 1.35, 6, dt); e.g.position.y = fh(e.x, e.z) + .15 - Math.max(0, e.t - 1) * 1.2; if (e.ball) e.ball.visible = false; if (e.t > 2) e.dead = true; return; }
      if (F.done) { e.rig.pose(F.done === 1 ? P.sad : P.cheer, dt, 8); return; }
      if (e.st === 'run') { var dx = e.tx - e.x, dz = e.tz - e.z, l = Math.sqrt(dx * dx + dz * dz); if (l < .25) { e.st = e.k === 'bezec' ? 'aim' : 'hide'; e.t = 0; e.wait = (F.ez ? 1.6 : .6) + Math.random() * (1.3 - d * .5); } else { var s = Math.min(l, e.v * (F.ez ? .75 : 1) * dt); e.x += dx / l * s; e.z += dz / l * s; pose = C.run(F.t * 12 + e.ph, 1); e.ry = -Math.atan2(dx, -dz); } }
      else if (e.st === 'hide') { pose = e.k === 'stit' ? P.shield : P.duck; e.ry = Math.PI; if (e.t > e.wait) { e.st = 'aim'; e.t = 0; } if (e.w && e.w.hp < .25) pickSpot(e); }
      else if (e.st === 'aim') { pose = P.aim; e.ry = Math.PI; e.ball.visible = true; if (e.t > (F.ez ? 1.7 : 1.05 - d * .35)) { e.ball.visible = false; e.st = 'after'; e.t = 0; var big = e.k === 'velky', tt = big ? 1.75 : 1.2 - d * .25; if (F.ez) tt = 1.7; var ax = p.x + p.vx * tt * d * .6 + (Math.random() - .5) * (F.ez ? 5 : 2.6 - 1.5 * d); throwBall(lob({ x: e.x, y: 1.6 * e.s, z: e.z + .4 }, { x: ax, y: big ? .2 : 1.45, z: PZ }, tt, big, true)); A.whoosh(); } }
      else if (e.st === 'after') { pose = P.thrown; if (e.t > .45) { if (Math.random() < .55 || e.k === 'bezec') pickSpot(e); else { e.st = 'hide'; e.t = 0; e.wait = .8 + Math.random() * 1.5; } } }
      if (e.hitT > 0) pose = P.fall; if (pose) e.rig.pose(pose, dt, 13); e.g.rotation.y = e.g.rotation.y + Z.wrapA((e.ry || 0) - e.g.rotation.y) * Math.min(1, dt * 10); if (e.sh) e.sh.rotation.z = Z.damp(e.sh.rotation.z, 0, 5, dt); e.g.position.set(e.x, fh(e.x, e.z), e.z);
    }
    if (dt > 0) { e.vx = (e.x - ox) / dt; e.vz = (e.z - oz) / dt; }
  }
  var WP = [[0, 3, 1.5], [-1.1, 4.4, 1.15], [1.1, 4.4, 1.15], [0, 1.5, 1.25]];
  function boss(e, dt) {
    var d = F.m.hz, p = F.p; if (e.st === 'out') { e.g.position.y -= dt * 2.4; e.g.rotation.x += dt * .5; if (Math.random() < dt * 25) FX.burst(e.x + (Math.random() - .5) * 3, 1, e.z, 3, 3, 1.6); if (e.t > 2.4) e.dead = true; return; }
    if (e.st === 'in') { e.z = Math.min(-9, e.z + dt * 5.5); if (e.z >= -9) { e.st = 'idle'; e.t = 0; A.roar(); F.shake = .6; } Z.UI.boss(1); } var ph = Math.sin(F.t * 1.3), w = WP[e.wi]; e.wk.position.set(w[0], w[1], w[2]); e.wk.rotation.y += dt * 2; e.wk.scale.setScalar(.34 + .06 * Math.sin(F.t * 7));
    var walk = e.st === 'in' || e.st === 'idle', la = Math.sin(F.t * 3) * .35, ra = -la; if (e.st === 'idle') { e.tx = e.tx === undefined ? 0 : e.tx; e.x = Z.damp(e.x, e.tx, .9, dt); if (e.t > (F.ez ? 3 : 1.9 - d * .7)) { e.t = 0; e.tx = (Math.random() - .5) * 13; e.n = (e.n || 0) + 1; e.st = e.n % 4 === 0 && F.en.length < 3 ? 'call' : 'wind'; } }
    if (e.st === 'wind') { ra = 2.9 * Z.smooth(0, .7, e.t); if (e.t > (F.ez ? 1.5 : .95)) { e.st = 'throw'; e.t = 0; var k = e.hp / e.mhp < .5 && !F.ez ? 2 : 1; for (var i = 0; i < k; i++) { var tt = F.ez ? 2.2 : 1.65 - d * .3 + i * .35; throwBall(lob({ x: e.x + 2, y: 7.4, z: e.z + 1 }, { x: p.x + (i ? (Math.random() - .5) * 6 : 0), y: .2, z: PZ }, tt, true, true)); } A.whoosh(); } } if (e.st === 'throw') { ra = 2.9 - 2.6 * Z.smooth(0, .22, e.t); if (e.t > .8) { e.st = 'idle'; e.t = 0; } }
    if (e.st === 'call') { la = ra = 2.7; if (e.t > .9) { e.st = 'idle'; e.t = 0; A.roar(); F.shake = .4; for (i = 0; i < (F.ez ? 1 : 2); i++) { var s = spawn('snehuliak'); s.x = e.x + (i ? 4 : -4); s.z = e.z; } } }
    if (e.flinch > 0) { e.flinch -= dt; } e.l.rotation.x = -Z.damp(-e.l.rotation.x, la, 9, dt); e.r.rotation.x = -Z.damp(-e.r.rotation.x, ra, 12, dt); e.h.rotation.y = Z.clamp((p.x - e.x) * .05, -.6, .6); e.h.rotation.x = e.flinch > 0 ? -.5 : .1; e.g.position.set(e.x, fh(e.x, e.z) + Math.abs(ph) * .1 + (walk ? Math.abs(Math.sin(F.t * 3)) * .12 : 0), e.z); e.g.rotation.set(e.flinch > 0 ? -.16 : 0, 0, Math.sin(F.t * 3) * .03 * (walk ? 1 : 0));
  }
  F.finish = function (ok) { if (F.done) return; F.done = ok ? 1 : 2; F.aim = null; ok ? (A.fanfare(), A.cheer()) : A.sad(); setTimeout(function () { if (F.on && F.done) Z.rideEnd(F.m, F.res, ok); }, ok ? 2600 : 1700); };
  F.camera = function (dt, snap) {
    var c = Z.cam, p = F.p, x = p.x * .82, up = Z.lerp(3.1, 2.75, p.up), z = PZ + 4.6, ex = Z.clamp(p.x * .28, -4, 4), sh = F.shake * F.shake * .5; F.cx = snap ? x : Z.damp(F.cx, x, 6, dt); if (F.done === 1) { z -= 1; }
    c.up.set(0, 1, 0); c.position.set(F.cx + 1.25 + (Math.random() - .5) * sh, up + (Math.random() - .5) * sh, z); c.lookAt(F.cx + ex * .4 + 1, F.m.type === 'obor' ? 1.8 : .25, -4); if (c.fov !== 50) { c.fov = 50; c.updateProjectionMatrix(); }
  };
  F.focus = function () { return v1.set(0, 0, -4); };
})();
