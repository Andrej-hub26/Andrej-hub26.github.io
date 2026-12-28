'use strict';
/* ===== Pilot – let: fyzika lietadla a vrtuľníka, autopilot, kamera ===== */
(function () {
  var T = THREE, W = P.W, C = P.clamp;
  var F = P.F = { pos: new T.Vector3(), vel: new T.Vector3(), dir: new T.Vector3(0, 0, -1), yaw: 0, pitch: 0, roll: 0, v: 0, thr: 0, ground: true, tank: 0, cam: 0, trick: null, decks: [], lift: 0 };
  F.setPlane = function (id, paint) {
    var sp = P.spec(id); if (F.o) { P.scene.remove(F.o); F.o.traverse(function (m) { if (m.geometry && !m.geometry.keep) m.geometry.dispose(); }); F.o.userData.fus.material.map.dispose(); if (F.shT) F.shT.dispose(); }
    F.sp = sp; F.o = P.planeModel(sp, paint || P.paintOf(id)); F.o.rotation.order = 'YXZ'; P.scene.add(F.o); var u = P.me().up, k = function (n) { return 1 - Math.exp(-n / 9); };
    F.vs = sp.vs; F.vm = sp.vm * (1 + .3 * k(u.speed)); F.tr = sp.tr * (1 + .4 * k(u.turn)); F.cap = Math.round((1 + .9 * k(u.tank)) * 10) / 10; F.calm = 1 + k(u.comfort) * 1.2; F.bank = sp.L > 25 ? .85 : 1.1; F.size = Math.max(sp.L, sp.w ? sp.w.s : 11) / 2;
    F.shT = P.shadowTex(P.rn, F.o, F.size + 1); if (!F.sh) { F.sh = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .42, color: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); F.sh.renderOrder = 2; P.scene.add(F.sh); }
    F.sh.material.alphaMap = F.shT.texture; F.sh.material.needsUpdate = true; F.heli = sp.kind === 2;
  };
  /* pevné plochy: paluby a dráhy; inak zem (alebo hladina) */
  F.surf = function (x, z) {
    for (var i = 0; i < F.decks.length; i++) { var d = F.decks[i], px = x - d.x, pz = z - d.z; if (Math.abs(px * d.dx + pz * d.dz) < d.len / 2 && Math.abs(px * d.dz - pz * d.dx) < d.w / 2 + 6) { F.sf = 'deck'; return d.h; } }
    var h = W.H(x, z); if (h <= .3) { F.sf = 'water'; return 0; } var s = F.strip && P.onStrip(F.strip, x, z); F.sf = s ? 'strip' : 'land'; return h + (s ? .35 : 0);
  };
  P.onStrip = function (s, x, z, pad) { var px = x - s.x, pz = z - s.z; return Math.abs(px * s.dx + pz * s.dz) < s.len / 2 + (pad || 0) && Math.abs(px * s.dz - pz * s.dx) < s.w / 2 + 3 + (pad || 0); };
  F.place = function (x, y, z, yaw, v, ground) { F.pos.set(x, y, z); F.yaw = yaw; F.pitch = F.roll = F.lift = 0; F.v = v; F.ground = !!ground; F.trick = null; F.dead = 0; F.agl = 30; F.hy = y; F.vx = F.vz = 0; F.vel.set(-Math.sin(yaw) * v, 0, -Math.cos(yaw) * v); sync(); F.snap = true; };
  F.onStart = function (s) { var e = -s.len / 2 + (s.len < 300 ? 40 : 60), yaw = Math.atan2(-s.dx, -s.dz); F.strip = s; F.place(s.x + s.dx * e, 0, s.z + s.dz * e, yaw, 0, true); F.pos.y = F.surf(F.pos.x, F.pos.z) + F.sp.gh; F.hy = F.pos.y; sync(); };
  function sync() { var c = Math.cos(F.pitch); F.dir.set(-Math.sin(F.yaw) * c, Math.sin(F.pitch), -Math.cos(F.yaw) * c); if (F.o) { F.o.position.copy(F.pos); F.o.rotation.set(F.pitch + (F.vp || 0), F.yaw, F.roll + (F.tRoll || 0)); } }
  F.sync = sync;

  F.update = function (dt, sx, sy, thr) {
    if (F.dead > 0) { F.dead -= dt; return; }
    F.thr = P.damp(F.thr, F.noEng ? 0 : thr, 4, dt); var s0 = F.surf(F.pos.x, F.pos.z);
    if (F.heli) heli(dt, sx, sy, thr, s0); else plane(dt, sx, sy, s0);
    F.alt = F.pos.y - F.sp.gh - s0; sync();
  };
  function plane(dt, sx, sy, s0) {
    var gh = F.sp.gh, tb = F.turb || 0, t = P.U.time.value; F.skim = false;
    if (F.ground) {
      var ac = F.thr * (F.sf === 'deck' ? 11 : 5.6) * (1 - .5 * F.v / F.vm); if (F.thr < .12 || F.brake) ac = -(F.sf === 'deck' ? 15 : F.brake ? 7.5 : 4) ; ac -= F.v * .012 + (F.sf === 'land' ? 1 : 0);
      F.v = Math.max(0, F.v + ac * dt); F.yaw -= sx * .55 * Math.min(1, F.v / 9) * dt; F.roll = P.damp(F.roll, 0, 6, dt); F.pitch = P.damp(F.pitch, F.sp.tail && F.v < F.vs * .7 ? .11 : 0, 4, dt); F.vp = 0;
      F.pos.x -= Math.sin(F.yaw) * F.v * dt; F.pos.z -= Math.cos(F.yaw) * F.v * dt; var s1 = F.surf(F.pos.x, F.pos.z);
      if (s1 < s0 - 1.2 || (F.sf === 'water' && F.sp.tg.indexOf('vd') < 0)) { if (F.v > F.vs) F.ground = false; else return F.crash(); } else F.pos.y = s1 + gh;
      if (!F.brake && F.v > F.vs * 1.12 && (sy > .12 || F.v > F.vs * (F.assist ? 1.3 : 2.2))) { F.ground = false; F.pitch = .09; F.lift = 1; }
      F.vel.set(-Math.sin(F.yaw) * F.v, 0, -Math.cos(F.yaw) * F.v); return;
    }
    if (F.trick) { trick(dt); } else {
      F.roll = P.damp(F.roll, -sx * F.bank, 2.7 * Math.sqrt(F.tr), dt) + Math.sin(t * 5.3) * tb * .012; F.tRoll = 0;
      var pt = sy > 0 ? sy * .55 : sy * .5; if (F.v < F.vs) pt = Math.min(pt, -.25 * (1 - F.v / F.vs) * 4); if (F.pos.y > 900) pt = Math.min(pt, (980 - F.pos.y) / 200);
      F.pitch = P.damp(F.pitch, pt, 2.3, dt); F.yaw += Math.sin(F.roll) * .62 * F.tr * Math.sqrt(58 / (F.v + 12)) * dt;
    }
    var idle = F.vs * 1.02, vt = F.noEng ? F.vs * 1.14 : idle + (F.vm - idle) * F.thr; F.v += ((vt - F.v) * .34 - Math.sin(F.pitch) * 9 - (F.noEng ? .2 : 0)) * dt; F.v = Math.max(F.vs * .6, F.v);
    var sink = F.v < F.vs * 1.22 ? (F.vs * 1.22 - F.v) * .42 : 0; F.stall = F.v < F.vs * 1.0 && F.pos.y - s0 > 12; F.vp = F.v < F.vs * 1.5 ? (F.vs * 1.5 - F.v) / F.vs * .16 : 0; // pri pomalom lete zdvihnutý nos
    var c = Math.cos(F.pitch), wy = tb ? Math.sin(t * 2.1) * Math.sin(t * 3.7) * tb * 5 : 0; F.vel.set(-Math.sin(F.yaw) * c * F.v, Math.sin(F.pitch) * F.v - sink + wy, -Math.cos(F.yaw) * c * F.v); F.vel.x += (F.wind ? F.wind.x : 0) * .5; F.vel.z += (F.wind ? F.wind.z : 0) * .5;
    F.pos.addScaledVector(F.vel, dt); var s2 = F.surf(F.pos.x, F.pos.z), bot = F.pos.y - gh;
    if (F.sf === 'water' && F.sp.tg.indexOf('vd') >= 0 && bot < 3.5) { F.skim = true; if (bot < .1) { F.pos.y = gh + .1; if (F.pitch < 0) F.pitch *= Math.exp(-6 * dt); F.v = Math.max(F.vs * 1.15, F.v - 3 * dt); } return; }
    if (bot <= s2) {
      var vy = -F.vel.y, sl = Math.abs(F.surf(F.pos.x + F.dir.x * 9, F.pos.z + F.dir.z * 9) - s2); F.surf(F.pos.x, F.pos.z);
      if (F.sf === 'water' || vy > 13 || Math.abs(P.wrapA(F.roll)) > .75 || (sl > 2.6 && F.sf === 'land') || s2 - bot > 5 || F.trick) return F.crash();
      F.pos.y = s2 + gh; F.ground = true; F.lift = 0; if (F.onTouch) F.onTouch(vy, F.sf);
    }
  }
  function heli(dt, sx, sy, thr, s0) {
    var tb = F.turb || 0, t = P.U.time.value, up = thr > .04, gh = F.sp.gh; if (F.hold) { sx = 0; sy = 0; }
    F.v = P.damp(F.v, F.ground ? 0 : (sy > 0 ? sy * F.vm : sy * F.vm * .35), F.hold ? 3 : 1.1, dt); F.yaw -= sx * 1.15 * Math.sqrt(F.tr) * (1 - .35 * Math.abs(F.v) / F.vm) * dt * (F.ground ? 0 : 1);
    var dx = -Math.sin(F.yaw), dz = -Math.cos(F.yaw); F.pos.x += dx * F.v * dt + Math.sin(t * 1.3) * tb * 1.6 * dt * (F.ground ? 0 : 1); F.pos.z += dz * F.v * dt + Math.cos(t * 1.1) * tb * 1.6 * dt * (F.ground ? 0 : 1);
    var g = s0; for (var i = 1; i < 5; i++) g = Math.max(g, W.G(F.pos.x + dx * F.v * i * .55, F.pos.z + dz * F.v * i * .55)); if (!up) g = s0;
    var des = g + gh + (up ? 4 + 150 * Math.pow(thr, 1.6) : 0), vy = C((des - F.pos.y) * 1.1, up ? -13 : -5, 15); F.vyh = P.damp(F.vyh || 0, vy, 3, dt); if (!F.ground || up) F.pos.y += F.vyh * dt; if (F.pos.y <= s0 + gh) { if (!F.ground && F.sf === 'water') { F.pos.y = s0 + gh; } if (!F.ground && !up && F.sf !== 'water') { F.ground = true; if (F.onTouch) F.onTouch(-F.vyh * .4, F.sf); } F.pos.y = s0 + gh; F.vyh = Math.max(0, F.vyh); } if (up && F.pos.y > s0 + gh + .3) F.ground = false;
    F.pitch = P.damp(F.pitch, F.ground ? 0 : -(sy * .26) - (F.v / F.vm) * .1, 2.6, dt); F.roll = P.damp(F.roll, F.ground ? 0 : -sx * .38, 3, dt) + Math.sin(t * 4) * tb * .01; F.vel.set(dx * F.v, F.ground ? 0 : F.vyh, dz * F.v); F.vp = 0; F.stall = false; F.skim = false;
  }
  /* figúry: výkrut a slučka */
  F.doTrick = function (sx, sy) { if (F.heli || F.ground || F.trick || F.v < F.vs * 1.35 || F.alt < 25) return false; F.trick = { t: 0, k: Math.abs(sx) > .35 || F.sp.L > 25 ? 'roll' : 'loop', s: sx > 0 ? -1 : 1, d: Math.abs(sx) > .35 || F.sp.L > 25 ? 1.25 : 3.1 / Math.sqrt(F.tr), p0: F.pitch, y0: F.yaw }; return F.trick.k; };
  function trick(dt) {
    var q = F.trick; q.t += dt; var k = Math.min(1, q.t / q.d), e = k * k * (3 - 2 * k);
    if (q.k === 'roll') { F.tRoll = q.s * e * Math.PI * 2; F.pitch = P.damp(F.pitch, .06, 3, dt); F.roll = P.damp(F.roll, 0, 3, dt); } else { F.pitch = q.p0 * (1 - e) + e * Math.PI * 2; F.roll = P.damp(F.roll, 0, 4, dt); F.v = Math.max(F.v, F.vs * 1.4); }
    if (k >= 1) { F.trick = null; F.tRoll = 0; F.pitch = q.k === 'loop' ? 0 : F.pitch; if (F.onTrick) F.onTrick(q.k); }
  }
  P.hl = function (h) { return Math.pow(C((h - 4) / 150, .002, 1), 1 / 1.6); }; // výška nad zemou → poloha páky
  F.crash = function () {
    if (F.dead > 0 || F.god) return; P.A.crash(); for (var i = 0; i < 26; i++) { var a = Math.random() * 6.28, r = Math.random() * 14; P.PA.add(F.pos.x, F.pos.y + 1, F.pos.z, Math.cos(a) * r, 3 + Math.random() * 12, Math.sin(a) * r, 1.6 + Math.random(), 4, 18, .85, .85, .88, .7, 3, .9); } F.dead = 1.3; F.v = 0; F.shake = 1; if (F.onCrash) F.onCrash();
  };

  /* ---------- autopilot ---------- */
  var ap = { sx: 0, sy: 0, thr: .7 };
  F.ahead = function (tm) { var m = 0, d = Math.max(F.v, 30); for (var i = 1; i <= 6; i++) m = Math.max(m, W.G(F.pos.x + F.dir.x * d * tm * i / 6, F.pos.z + F.dir.z * d * tm * i / 6)); return m; };
  F.steer = function (tx, ty, tz, o) { // smer k bodu; o.low = nízky let bez vyhýbania, o.thr
    o = o || {}; var dx = tx - F.pos.x, dz = tz - F.pos.z, d = Math.sqrt(dx * dx + dz * dz), a = P.wrapA(Math.atan2(-dx, -dz) - F.yaw), Rt = F.v / (.5 * F.tr);
    if (F.heli) {
      if (Math.abs(a) > 1.2 && d > 12) { ap.sx = -Math.sign(a); ap.sy = 0; } else { ap.sx = d < 4 ? 0 : C(-a * 1.8, -1, 1); ap.sy = d < 2 ? 0 : C(d / 60 - F.v / F.vm * .55, -.6, 1) * Math.max(0, Math.cos(a * 1.4)); } ap.thr = o.thr !== undefined ? o.thr : .38; ap.d = d; return ap;
    }
    if (F.ext) { if (d > Rt * (o.far || 3.6) || Math.abs(a) < .5) F.ext = false; } else if (Math.abs(a) > .75 && d < Rt * 1.9 && !o.noExt) F.ext = true;
    ap.sx = F.ext ? 0 : C(-a * 2.4 + 0, -1, 1);
    var g = o.low ? 0 : Math.max(F.ahead(5) + 75, F.ahead(2.5) + 95), y = Math.max(ty, g), sl = Math.atan2(y - F.pos.y, C(d, 160, 420)); if (F.ext) sl = Math.max(sl, Math.atan2(g - F.pos.y, 160), 0);
    ap.sy = C(sl / .5 * 1.25, -1, 1); if (ap.sy > .5) ap.sx *= .75; ap.thr = o.thr !== undefined ? o.thr : .9; ap.d = d; return ap;
  };

  /* ---------- kamera ---------- */
  var cp = new T.Vector3(), cl = new T.Vector3(), tv = new T.Vector3(), yawS = 0, pitS = 0, dk = 0, shk = new T.Vector3();
  F.camera = function (dt, cam, asp) {
    var o = F.o, L = Math.max(F.sp.L, (F.sp.w ? F.sp.w.s : 10) * .85), d = L * 1.45 + 5.5; if (F.snap) { yawS = F.yaw; pitS = F.pitch; } var kk = F.snap ? 1e3 : 1;
    yawS += P.wrapA(F.yaw - yawS) * (1 - Math.exp(-3.4 * dt * kk)); var pc = F.trick && F.trick.k === 'loop' ? 0 : P.wrapA(F.pitch); pitS = P.damp(pitS, pc, 2.6 * kk, dt);
    dk = P.damp(dk, F.dn ? 1 : 0, 2 * kk, dt);
    F.shake = Math.max(0, (F.shake || 0) - dt * 1.6); var sh = F.shake * .8 + (F.turb || 0) * .16 + (F.ground && F.v > 5 && F.sf === 'land' ? .12 : 0) + (F.ground ? Math.min(.05, F.v * .001) : 0), t = P.U.time.value; shk.set(Math.sin(t * 43) * sh, Math.sin(t * 51 + 1) * sh, Math.sin(t * 38 + 2) * sh);
    var ck = F.cam === 1 && !(F.dead > 0); o.visible = !ck; var fv = 58;
    if (ck) { cam.position.set(F.sp.eye[0] * .4, F.sp.eye[1], F.sp.eye[2]).applyEuler(o.rotation).add(F.pos).addScaledVector(shk, .25); cam.quaternion.copy(o.quaternion); fv = 64; }
    else if (F.cam === 2) { cp.set(-Math.sin(yawS + 1.25), .12, -Math.cos(yawS + 1.25)).multiplyScalar(d * 1.05).add(F.pos); cp.y = Math.max(cp.y, W.G(cp.x, cp.z) + 2); cam.position.copy(cp).add(shk); cam.up.set(0, 1, 0); cam.lookAt(F.pos); }
    else {
      var c = Math.cos(pitS * .75), back = d * (1 + .12 * C(F.v / (F.vm || 60), 0, 1)); cp.set(Math.sin(yawS) * c, -Math.sin(pitS * .75) + (F.ground ? .24 : .27) + dk * .62, Math.cos(yawS) * c).multiplyScalar(back).add(F.pos); var g = F.surf(cp.x, cp.z) + 1.8; F.surf(F.pos.x, F.pos.z); if (cp.y < g) cp.y = g;
      cam.position.copy(cp).add(shk); cl.set(-Math.sin(yawS), Math.sin(pitS * .8), -Math.cos(yawS)).multiplyScalar(d * (1.6 - 1.5 * dk)).add(F.pos); cl.y += L * .1 - dk * 7; cam.up.set(Math.sin(F.roll * .28) * Math.cos(yawS) * -1, 1, Math.sin(F.roll * .28) * Math.sin(yawS)); cam.lookAt(cl); fv = 56 + 10 * C(F.v / 110, 0, 1);
    }
    if (asp < 1.45) fv += 4; if (Math.abs(cam.fov - fv) > .05) { cam.fov = P.damp(cam.fov, fv, 3, dt); cam.updateProjectionMatrix(); } F.snap = false; cam.updateMatrixWorld();
  };
  /* tieň, vrtule, stopy */
  F.visual = function (dt) {
    P.spin(F.o, dt, F.noEng ? .015 : F.dead > 0 ? 0 : (F.ground && F.v < 1 && F.thr < .05 ? (F.idle ? .3 : 0) : .35 + F.thr * .65)); if (F.o.userData.gear) { var dn = F.ground || F.gearDn || F.alt < 60 && F.v < F.vs * 1.9; F.gk = P.damp(F.gk === undefined ? 1 : F.gk, dn || F.sp.id === 0 || F.sp.strut ? 1 : 0, 3, dt); F.o.userData.gear.visible = F.gk > .05; F.o.userData.gear.position.y = (1 - F.gk) * F.sp.gh * .7; }
    var s = F.surf(F.pos.x, F.pos.z), h = F.pos.y - s, m = F.sh, sd = P.U.sunDir.value, k = Math.min(h, 400), near = W.quality && h < 90; m.visible = !near && h < 420 && W.sun.intensity > .4; if (m.visible) { var x = F.pos.x - sd.x / sd.y * k * .6, z = F.pos.z - sd.z / sd.y * k * .6, y = F.surf(x, z), e = 6, nx = W.G(x - e, z) - W.G(x + e, z), nz = W.G(x, z - e) - W.G(x, z + e); F.surf(F.pos.x, F.pos.z); m.position.set(x, y + .7, z); tv.set(nx, 2 * e, nz).normalize(); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tv).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), F.yaw)); m.scale.setScalar(F.size + 1); m.material.opacity = .45 * (1 - h / 460); }
    var r = Math.random; if (F.skim && r() < dt * 60) { var c = F.pos; for (var i = -1; i < 2; i += 2) P.PA.add(c.x + F.dir.x * -2, .6, c.z + F.dir.z * -2, F.dir.z * i * 9 + F.dir.x * F.v * .4, 7 + r() * 5, -F.dir.x * i * 9 + F.dir.z * F.v * .4, 1, 3, 11, .95, .97, 1, .6, 12); }
    if (F.heli && !F.ground && h < 30 && r() < dt * 22) { var a = r() * 6.28; P.PA.add(F.pos.x + Math.cos(a) * 5, s + .6, F.pos.z + Math.sin(a) * 5, Math.cos(a) * 17, 1, Math.sin(a) * 17, .9, 3, 9, F.sf === 'water' ? .95 : .72, F.sf === 'water' ? .97 : .66, F.sf === 'water' ? 1 : .55, .3 * (1 - h / 30), 0, 1.5); }
    if (F.trick || (F.smoke > 0)) { F.smoke = Math.max(0, (F.smoke || 0) - dt); if (r() < dt * 70) P.PA.add(F.pos.x - F.dir.x * F.sp.L * .5, F.pos.y - F.dir.y * 4, F.pos.z - F.dir.z * F.sp.L * .5, 0, 0, 0, 2.6, 2.5, 8, F.smc ? F.smc[0] : 1, F.smc ? F.smc[1] : 1, F.smc ? F.smc[2] : 1, .75); }
    if (F.noEng && r() < dt * 12) P.PA.add(F.pos.x, F.pos.y + .5, F.pos.z, 0, 2, 0, 2, 2, 9, .25, .25, .27, .6);
    if (F.sp.kind === 1 && F.sp.id % 10 === 8 && F.thr > .85 && !F.ground) F.sp.eng.forEach(function (e) { tv.set(e.x, e.y, e.z + 1.6).applyEuler(F.o.rotation).add(F.pos); P.PG.add(tv.x, tv.y, tv.z, F.vel.x, F.vel.y, F.vel.z, .07, 1.7, .8, 1, .55, .25, .8); });
    if (W.mLight.visible) F.o.userData.nav.forEach(function (n) { if (r() < dt * 30) { tv.set(n[0], n[1], n[2]).applyEuler(F.o.rotation).add(F.pos); P.PG.add(tv.x, tv.y, tv.z, F.vel.x, F.vel.y, F.vel.z, .06, .5 + F.size * .06, .5 + F.size * .06, n[3], n[4], n[5], .9); } });
  };
})();
