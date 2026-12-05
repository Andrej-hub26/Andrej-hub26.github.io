'use strict';
/* ===== Rallye Tatry – auto: model, fyzika, poškodzovanie; častice a trosky ===== */

var V3 = THREE.Vector3;

/* ---------- častice (prach, sneh, dym, iskry) ---------- */
R.FX = function (scene, fogColor, night) {
  var MAX = 1100, fx = {};
  var pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), al = new Float32Array(MAX), sz = new Float32Array(MAX);
  var vel = new Float32Array(MAX * 3), life = new Float32Array(MAX), ml = new Float32Array(MAX), grow = new Float32Array(MAX), a0 = new Float32Array(MAX), grav = new Float32Array(MAX);
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('pcol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('palpha', new THREE.BufferAttribute(al, 1));
  g.setAttribute('psize', new THREE.BufferAttribute(sz, 1));
  var mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { scale: { value: 600 }, fogC: { value: new THREE.Color(fogColor) }, fogN: { value: 60 }, fogF: { value: 500 } },
    vertexShader: 'attribute vec3 pcol; attribute float palpha; attribute float psize; uniform float scale; uniform float fogN; uniform float fogF; varying vec3 vC; varying float vA; varying float vF;' +
      'void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; float d = -mv.z; gl_PointSize = clamp(psize*scale/max(d,0.5), 1.0, 400.0); vC = pcol; vA = palpha; vF = smoothstep(fogN, fogF, d); }',
    fragmentShader: 'uniform vec3 fogC; varying vec3 vC; varying float vA; varying float vF; void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); float a = smoothstep(0.5, 0.05, d)*vA; if(a<0.01) discard; gl_FragColor = vec4(mix(vC, fogC, vF), a*(1.0-vF*0.8)); }'
  });
  var pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  fx.mat = mat;
  var next = 0;
  fx.emit = function (x, y, z, vx, vy, vz, r, gC, b, alpha, size, growR, lifeS, gravity) {
    var i = next; next = (next + 1) % MAX;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
    col[i * 3] = r; col[i * 3 + 1] = gC; col[i * 3 + 2] = b; a0[i] = alpha; al[i] = alpha; sz[i] = size; grow[i] = growR; life[i] = lifeS; ml[i] = lifeS; grav[i] = gravity || 0;
  };
  fx.update = function (dt) {
    for (var i = 0; i < MAX; i++) {
      if (life[i] <= 0) { if (al[i] !== 0) al[i] = 0; continue; }
      life[i] -= dt;
      var k = i * 3; vel[k + 1] -= grav[i] * dt;
      var drag = grav[i] > 0 ? 0.995 : 0.97;
      vel[k] *= drag; vel[k + 1] *= drag; vel[k + 2] *= drag;
      pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      sz[i] += grow[i] * dt;
      var f = life[i] / ml[i]; al[i] = a0[i] * Math.min(1, f * 1.6) * Math.min(1, (1 - f) * 8 + 0.2);
      if (life[i] <= 0) al[i] = 0;
    }
    g.attributes.position.needsUpdate = true; g.attributes.palpha.needsUpdate = true; g.attributes.psize.needsUpdate = true; g.attributes.pcol.needsUpdate = true;
  };
  return fx;
};

/* trosky (odpadnuté diely, kolesá, tabule, slama) */
R.Debris = function (world, scene) {
  var list = [], D = {};
  D.add = function (obj, v, w, bounce) {
    scene.add(obj);
    list.push({ o: obj, v: v.clone(), w: w.clone(), life: 40, b: bounce || 0.3, rest: false });
    if (list.length > 70) { var old = list.shift(); scene.remove(old.o); }
  };
  var tmpQ = new THREE.Quaternion(), tmpV = new V3();
  D.update = function (dt) {
    for (var i = 0; i < list.length; i++) {
      var d = list[i]; if (d.rest) continue;
      d.v.y -= 9.81 * dt; d.o.position.addScaledVector(d.v, dt);
      var wl = d.w.length(); if (wl > 0.001) { tmpQ.setFromAxisAngle(tmpV.copy(d.w).multiplyScalar(1 / wl), wl * dt); d.o.quaternion.premultiply(tmpQ); }
      var h = world.heightAt(d.o.position.x, d.o.position.z) + 0.1;
      if (d.o.position.y < h) {
        d.o.position.y = h;
        if (d.v.y < 0) d.v.y = -d.v.y * d.b;
        d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.7);
        if (d.v.lengthSq() < 0.3 && Math.abs(d.v.y) < 0.6) { d.rest = true; }
      }
    }
  };
  D.clear = function () { list.forEach(function (d) { scene.remove(d.o); }); list.length = 0; };
  return D;
};

/* ---------- textúry karosérie ---------- */
R.LIVERIES = [
  { c1: '#1f4fa8', c2: '#f2f4f8', c3: '#f0b400' }, // modrá
  { c1: '#c4161c', c2: '#ffffff', c3: '#1b1b1b' }, // červená
  { c1: '#f3f3f0', c2: '#0f7a3a', c3: '#e0162b' }, // biela
  { c1: '#1b1d21', c2: '#f07d00', c3: '#ffffff' }, // čierna
  { c1: '#f2c200', c2: '#1a1a1a', c3: '#2a6dd8' }, // žltá
  { c1: '#0f8a8c', c2: '#ffffff', c3: '#f25c05' }  // tyrkys
];

function sideCanvas(L, num, frontOnLeft) {
  var c = document.createElement('canvas'); c.width = 512; c.height = 256; var g = c.getContext('2d'), W = 512, H = 256;
  function X(t) { return frontOnLeft ? (1 - t) * W : t * W; }
  function Y(s) { return (1 - s) * H; }
  g.fillStyle = L.c1; g.fillRect(0, 0, W, H);
  // ozdobný pruh
  g.fillStyle = L.c2; g.beginPath();
  g.moveTo(X(0), Y(0.18)); g.lineTo(X(0.55), Y(0.22)); g.lineTo(X(1), Y(0.48)); g.lineTo(X(1), Y(0.36)); g.lineTo(X(0.55), Y(0.32)); g.lineTo(X(0), Y(0.3)); g.fill();
  g.fillStyle = L.c3; g.beginPath();
  g.moveTo(X(0), Y(0.31)); g.lineTo(X(0.55), Y(0.33)); g.lineTo(X(1), Y(0.5)); g.lineTo(X(1), Y(0.54)); g.lineTo(X(0.55), Y(0.37)); g.lineTo(X(0), Y(0.35)); g.fill();
  // okná
  var gr = g.createLinearGradient(0, Y(0.97), 0, Y(0.62)); gr.addColorStop(0, '#2b3646'); gr.addColorStop(0.5, '#151c26'); gr.addColorStop(1, '#0d1118');
  g.fillStyle = gr;
  g.fillRect(Math.min(X(0.12), X(0.75)), Y(0.985), Math.abs(X(0.75) - X(0.12)), Y(0.64) - Y(0.985));
  g.fillStyle = L.c1; // stĺpiky
  g.fillRect(Math.min(X(0.43), X(0.455)), Y(1), Math.abs(X(0.455) - X(0.43)), Y(0.62) - Y(1));
  // lesk na skle
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(X(0.2), Y(0.95)); g.lineTo(X(0.3), Y(0.95)); g.lineTo(X(0.24), Y(0.66)); g.lineTo(X(0.14), Y(0.66)); g.fill();
  // škáry dverí
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2;
  [0.3, 0.6].forEach(function (t) { g.beginPath(); g.moveTo(X(t), Y(0.62)); g.lineTo(X(t), Y(0.05)); g.stroke(); });
  g.beginPath(); g.moveTo(X(0.52), Y(0.5)); g.lineTo(X(0.56), Y(0.5)); g.stroke();
  // podbehy
  g.fillStyle = '#0b0b0b';
  [0.195, 0.805].forEach(function (t) { g.beginPath(); g.ellipse(X(t), Y(0.0), 0.1 * W, 0.36 * H, 0, Math.PI, 0); g.fill(); });
  // štartové číslo
  var nx = (X(0.37) + X(0.53)) / 2, ny = Y(0.43);
  g.fillStyle = '#ffffff'; g.beginPath(); if (g.roundRect) g.roundRect(nx - 34, ny - 30, 68, 60, 8); else g.rect(nx - 34, ny - 30, 68, 60); g.fill();
  g.fillStyle = '#111'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num), nx, ny + 2);
  // malé „sponzorské“ plochy bez značiek
  g.fillStyle = L.c3; g.fillRect(X(0.68) - 24, Y(0.28), 48, 12);
  g.fillStyle = L.c2; g.fillRect(X(0.18) - 20, Y(0.3), 40, 10);
  // blato na spodku
  var dg = g.createLinearGradient(0, H, 0, Y(0.3)); dg.addColorStop(0, 'rgba(90,70,45,0.85)'); dg.addColorStop(1, 'rgba(90,70,45,0)');
  g.fillStyle = dg; g.fillRect(0, Y(0.3), W, H - Y(0.3));
  return c;
}
function topCanvas(L, num) {
  var c = document.createElement('canvas'); c.width = 256; c.height = 512; var g = c.getContext('2d'), W = 256, H = 512;
  function Y(t) { return t * H; } // hore = zadok
  g.fillStyle = L.c1; g.fillRect(0, 0, W, H);
  g.fillStyle = L.c2; g.fillRect(W * 0.38, 0, W * 0.08, H); g.fillStyle = L.c3; g.fillRect(W * 0.54, 0, W * 0.08, H);
  var gr = g.createLinearGradient(0, Y(0.58), 0, Y(0.75)); gr.addColorStop(0, '#0e131b'); gr.addColorStop(1, '#2d3949');
  g.fillStyle = gr; g.fillRect(W * 0.04, Y(0.585), W * 0.92, Y(0.745) - Y(0.585));
  g.fillStyle = '#151b24'; g.fillRect(W * 0.06, Y(0.07), W * 0.88, Y(0.235) - Y(0.07));
  g.fillStyle = '#fff'; g.save(); g.translate(W / 2, Y(0.4)); g.rotate(Math.PI);
  g.fillRect(-46, -40, 92, 80); g.fillStyle = '#111'; g.font = 'bold 60px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num), 0, 3); g.restore();
  // vetracie mriežky na kapote
  g.fillStyle = 'rgba(0,0,0,0.6)'; for (var i = 0; i < 5; i++) { g.fillRect(W * 0.2, Y(0.8 + i * 0.02), W * 0.15, 4); g.fillRect(W * 0.65, Y(0.8 + i * 0.02), W * 0.15, 4); }
  return c;
}
function frontCanvas(L, back) {
  var c = document.createElement('canvas'); c.width = 256; c.height = 96; var g = c.getContext('2d'), W = 256, H = 96;
  g.fillStyle = L.c1; g.fillRect(0, 0, W, H);
  if (!back) {
    g.fillStyle = '#0c0c0c'; g.fillRect(W * 0.28, H * 0.35, W * 0.44, H * 0.4);
    g.strokeStyle = '#333'; for (var i = 0; i < 6; i++) { g.beginPath(); g.moveTo(W * 0.28, H * (0.4 + i * 0.06)); g.lineTo(W * 0.72, H * (0.4 + i * 0.06)); g.stroke(); }
    g.fillStyle = '#e9eef2'; g.fillRect(W * 0.05, H * 0.12, W * 0.2, H * 0.24); g.fillRect(W * 0.75, H * 0.12, W * 0.2, H * 0.24);
    g.fillStyle = '#9fb3c4'; g.fillRect(W * 0.08, H * 0.16, W * 0.06, H * 0.16); g.fillRect(W * 0.86, H * 0.16, W * 0.06, H * 0.16);
  } else {
    g.fillStyle = '#151b24'; g.fillRect(W * 0.06, 0, W * 0.88, H * 0.1);
    g.fillStyle = '#9c0d0d'; g.fillRect(W * 0.04, H * 0.18, W * 0.2, H * 0.2); g.fillRect(W * 0.76, H * 0.18, W * 0.2, H * 0.2);
    g.fillStyle = '#f2f2f2'; g.fillRect(W * 0.36, H * 0.3, W * 0.28, H * 0.22);
  }
  g.fillStyle = L.c2; g.fillRect(0, H * 0.8, W, H * 0.2);
  return c;
}

/* ---------- auto ---------- */
R.Car = function (world, scene, opt) {
  var car = this;
  car.W = world; car.scene = scene; car.opt = opt; car.name = opt.name; car.num = opt.num; car.isPlayer = !!opt.player;
  car.L = R.LIVERIES[opt.liv % R.LIVERIES.length];
  car.m = 1250; car.I = new V3(car.m / 12 * (1.2 * 1.2 + 4.1 * 4.1), car.m / 12 * (1.82 * 1.82 + 4.1 * 4.1), car.m / 12 * (1.82 * 1.82 + 1.2 * 1.2));
  car.p = new V3(); car.v = new V3(); car.q = new THREE.Quaternion(); car.w = new V3();
  car.ctl = { thr: 0, brk: 0, steer: 0, hand: 0 };
  car.steerA = 0; car.rev = false; car.revT = 0;
  car.dmg = 0; car.zone = { f: 0, b: 0, l: 0, r: 0, roof: 0 }; car.corner = [0, 0, 0, 0]; car.wrecked = false; car.invuln = 0;
  car.gear = 1; car.rpm = 1000; car.shiftT = 0;
  car.air = 0; car.onRoad = 1; car.slip = 0; car.wheelSpin = 0;
  car.mu = world.def.mu;
  car.progress = 0; car.idx = 0; car.lap = 0; car.finished = false; car.finishT = 0;
  car.lastHitT = -10;
  car.fx = opt.fx; car.debris = opt.debris; car.onHit = opt.onHit;

  /* ---- model ---- */
  var g = new THREE.Group(); car.mesh = g; scene.add(g);
  var BW = 1.82, BL = 4.1, BOT = -0.3;
  function topY(t) {
    if (t > 0.75) return R.lerp(0.47, 0.3, R.smooth(0.75, 1.0, t) * 0.9 + (t - 0.75) * 0.4);
    if (t > 0.58) return R.lerp(0.97, 0.47, (t - 0.58) / 0.17);
    if (t > 0.24) return 0.98 - Math.pow((t - 0.41) / 0.17, 2) * 0.03;
    if (t > 0.04) return R.lerp(0.52, 0.95, (t - 0.04) / 0.2);
    return 0.5;
  }
  var geo = new THREE.BoxGeometry(1, 1, 1, 6, 8, 20), P = geo.attributes.position;
  for (var i = 0; i < P.count; i++) {
    var x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    var t = z + 0.5, s = y + 0.5, top = topY(t), belt = Math.min(top, 0.42), yy;
    if (s <= 0.6) yy = BOT + s / 0.6 * (belt - BOT); else yy = belt + (s - 0.6) / 0.4 * (top - belt);
    var xx = x * BW;
    if (s > 0.6) xx *= 1 - 0.16 * (s - 0.6) / 0.4;
    var e = Math.max(R.smooth(0.9, 1.0, t), R.smooth(0.08, 0.0, t)); xx *= 1 - 0.07 * e;
    if (s < 0.08) xx *= 0.97;
    var zz = z * BL; if (s < 0.1) zz *= 0.985;
    if (s > 0.6 && t > 0.97) zz -= 0.05;
    P.setXYZ(i, xx, yy, zz);
  }
  geo.computeVertexNormals();
  car.orig = new Float32Array(P.array); car.disp = new Float32Array(P.array.length); car.geo = geo;
  var env = opt.env;
  car.sideL = sideCanvas(car.L, car.num, true); car.sideR = sideCanvas(car.L, car.num, false); car.topC = topCanvas(car.L, car.num);
  // všetky strany karosérie v jednej textúre (menej volaní kreslenia)
  car.frontC = frontCanvas(car.L, false); car.backC = frontCanvas(car.L, true);
  var atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 1024; car.atlas = atlas;
  car.regions = [[0, 0, 512, 256, car.sideL], [512, 0, 512, 256, car.sideR], [0, 256, 256, 512, car.topC], [256, 448, 256, 64, null], [256, 256, 256, 96, car.frontC], [256, 352, 256, 96, car.backC]];
  car.refreshAtlas();
  var uv = geo.attributes.uv;
  geo.groups.forEach(function (gr, gi) {
    var rg = car.regions[gi];
    for (var v = gr.start; v < gr.start + gr.count; v++) {
      var vi = geo.index.array[v];
      if (uv.userData && uv.userData['d' + vi]) continue;
      (uv.userData || (uv.userData = {}))['d' + vi] = 1;
      var u0 = uv.getX(vi), v0 = uv.getY(vi);
      uv.setXY(vi, (rg[0] + u0 * rg[2]) / 1024, 1 - (rg[1] + (1 - v0) * rg[3]) / 1024);
    }
  });
  geo.clearGroups();
  car.atlasTex = new THREE.CanvasTexture(atlas); car.atlasTex.encoding = THREE.sRGBEncoding; car.atlasTex.anisotropy = 4;
  car.bodyMat = new THREE.MeshPhongMaterial({ map: car.atlasTex, shininess: 70, specular: 0x555555, envMap: env, reflectivity: 0.22, combine: THREE.MixOperation });
  car.body = new THREE.Mesh(geo, car.bodyMat); g.add(car.body);

  var dark = new THREE.MeshLambertMaterial({ color: 0x151515 }), c2m = new THREE.MeshPhongMaterial({ color: car.L.c2, shininess: 40 });
  car.parts = [];
  function part(mesh, x, y, z, hp) { mesh.position.set(x, y, z); g.add(mesh); car.parts.push({ m: mesh, lp: new V3(x, y, z), hp: hp, on: true }); return mesh; }
  part(new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.26, 0.32), dark), 0, -0.2, 2.0, 7);           // predný nárazník
  part(new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.26, 0.26), dark), 0, -0.18, -2.02, 7);         // zadný nárazník
  var vcm = R.tex.vcm || (R.tex.vcm = new THREE.MeshLambertMaterial({ vertexColors: true }));
  var sp = new THREE.Mesh(R.mergeGeos([R.colorGeo(new THREE.BoxGeometry(1.6, 0.05, 0.42).translate(0, 0.18, 0), new THREE.Color(car.L.c2)), R.colorGeo(new THREE.BoxGeometry(0.05, 0.2, 0.2).translate(0.55, 0.08, 0), new THREE.Color(0x151515)), R.colorGeo(new THREE.BoxGeometry(0.05, 0.2, 0.2).translate(-0.55, 0.08, 0), new THREE.Color(0x151515))]), vcm);
  part(sp, 0, 0.92, -1.86, 6);                                                                   // krídlo
  part(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.2), c2m), 0.98, 0.5, 0.95, 3);           // zrkadlá
  part(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.2), c2m), -0.98, 0.5, 0.95, 3);
  part(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.5), dark), 0, 1.02, 0.15, 9);            // strešný vetrák
  var flapM = new THREE.MeshLambertMaterial({ color: car.L.c3 });
  [[0.78, -1.75], [-0.78, -1.75]].forEach(function (f) { part(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.02), flapM), f[0], -0.38, f[1], 4); });
  // svetlá
  car.headM = new THREE.MeshBasicMaterial({ color: 0xfff6d8 }); car.tailM = new THREE.MeshBasicMaterial({ color: 0x5a0505 });
  var hg = new THREE.PlaneGeometry(0.34, 0.14), hg2 = hg.clone(); hg.translate(0.66, 0.17, 2.052); hg2.translate(-0.66, 0.17, 2.052);
  var tg = new THREE.PlaneGeometry(0.3, 0.12).rotateY(Math.PI), tg2 = tg.clone(); tg.translate(0.66, 0.38, -2.06); tg2.translate(-0.66, 0.38, -2.06);
  function join(a, b) { var m = new THREE.BufferGeometry(), pa = a.attributes.position.array, pb = b.attributes.position.array, ar = new Float32Array(pa.length + pb.length); ar.set(pa); ar.set(pb, pa.length); m.setAttribute('position', new THREE.BufferAttribute(ar, 3)); var ia = a.index.array, ib = b.index.array, ix = []; for (var i = 0; i < ia.length; i++) ix.push(ia[i]); for (var j = 0; j < ib.length; j++) ix.push(ib[j] + pa.length / 3); m.setIndex(ix); return m; }
  g.add(new THREE.Mesh(join(hg, hg2), car.headM)); g.add(new THREE.Mesh(join(tg, tg2), car.tailM));
  if (opt.night) {
    var pl = [];
    for (var k = 0; k < 4; k++) { pl.push(R.colorGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12).rotateX(Math.PI / 2).translate(-0.45 + k * 0.3, 0, 0.01), new THREE.Color(0xfffbe8))); pl.push(R.colorGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12).rotateX(Math.PI / 2).translate(-0.45 + k * 0.3, 0, -0.03), new THREE.Color(0x111111))); }
    var pod = new THREE.Mesh(R.mergeGeos(pl), R.tex.vcb || (R.tex.vcb = new THREE.MeshBasicMaterial({ vertexColors: true })));
    part(pod, 0, 0.5, 1.75, 5);
    // svetelný kužeľ (len vizuál pre súperov)
    var coneTex = R.canvasTex(64, 128, function (cg, w, h) { var gr = cg.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,245,210,0.5)'); gr.addColorStop(1, 'rgba(255,245,210,0)'); cg.fillStyle = gr; cg.beginPath(); cg.moveTo(w * 0.4, h); cg.lineTo(w * 0.6, h); cg.lineTo(w, 0); cg.lineTo(0, 0); cg.fill(); });
    var beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 30), new THREE.MeshBasicMaterial({ map: coneTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true }));
    beam.rotation.x = -Math.PI / 2; beam.position.set(0, -0.55, 17); g.add(beam); car.beam = beam;
  }

  // kolesá
  var wheelG = R.tex['wheel' + (opt.liv % 2)];
  if (!wheelG) {
    var rimC = new THREE.Color(opt.liv % 2 ? 0xe8e8e8 : 0xc9a02a);
    wheelG = R.tex['wheel' + (opt.liv % 2)] = R.mergeGeos([
      R.colorGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 16).rotateZ(Math.PI / 2), new THREE.Color(0x161616)),
      R.colorGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.27, 10).rotateZ(Math.PI / 2), rimC),
      R.colorGeo(new THREE.BoxGeometry(0.275, 0.06, 0.38), new THREE.Color(0x222222)),
      R.colorGeo(new THREE.BoxGeometry(0.275, 0.38, 0.06), new THREE.Color(0x222222))
    ]);
  }
  var wheelM = R.tex.wheelM || (R.tex.wheelM = new THREE.MeshLambertMaterial({ vertexColors: true }));
  car.wheels = [];
  [[0.8, -0.05, 1.25, 1], [-0.8, -0.05, 1.25, 1], [0.8, -0.05, -1.3, 0], [-0.8, -0.05, -1.3, 0]].forEach(function (w, i) {
    var steerG = new THREE.Group(), spin = new THREE.Group();
    spin.add(new THREE.Mesh(wheelG, wheelM));
    steerG.add(spin); steerG.position.set(w[0], w[1] - 0.3, w[2]); g.add(steerG);
    car.wheels.push({ lp: new V3(w[0], w[1], w[2]), front: !!w[3], rest: 0.36, rad: 0.34, comp: 0, prev: 0, contact: false, spin: 0, lost: false, g: steerG, s: spin, slip: 0, side: w[0] > 0 ? 'l' : 'r', i: i, F: 0 });
  });

  // tieň pod autom
  var shTex = R.tex.shadow || (R.tex.shadow = R.canvasTex(64, 128, function (sg, w, h) { var gr = sg.createRadialGradient(w / 2, h / 4, 4, w / 2, h / 4, w / 2); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.save(); sg.scale(1, 2); sg.fillStyle = gr; sg.fillRect(0, 0, w, h / 2); sg.restore(); }));
  car.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.0), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: opt.night ? 0.5 : 0.8 }));
  car.shadow.renderOrder = 2; scene.add(car.shadow);

  car.contactPts = [
    [0.85, -0.3, 1.95], [-0.85, -0.3, 1.95], [0.85, -0.3, -1.95], [-0.85, -0.3, -1.95], [0.85, -0.3, 0], [-0.85, -0.3, 0],
    [0.72, 0.95, 0.9], [-0.72, 0.95, 0.9], [0.72, 0.95, -0.9], [-0.72, 0.95, -0.9], [0, 1.0, 0],
    [0.82, 0.35, 2.0], [-0.82, 0.35, 2.0], [0.82, 0.5, -2.0], [-0.82, 0.5, -2.0],
    [0.92, 0.4, 1.2], [-0.92, 0.4, 1.2], [0.92, 0.4, -1.2], [-0.92, 0.4, -1.2]
  ].map(function (a) { return new V3(a[0], a[1], a[2]); });
  car.circles = [1.35, 0, -1.35];
};

var _f = new V3(), _u = new V3(), _l = new V3(), _A = new V3(), _C = new V3(), _n = new V3(), _fw = new V3(), _sw = new V3(), _vc = new V3(), _r = new V3(), _F = new V3(), _T = new V3(), _tmp = new V3(), _tmp2 = new V3(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion();

R.Car.prototype.place = function (i, off, back) {
  var W = this.W, N = W.N; i = (i + N) % N;
  var x = W.xs[i] + W.tz[i] * off - W.tx[i] * (back || 0), z = W.zs[i] - W.tx[i] * off - W.tz[i] * (back || 0);
  this.p.set(x, W.heightAt(x, z) + 0.75, z);
  this.q.setFromAxisAngle(_tmp.set(0, 1, 0), Math.atan2(W.tx[i], W.tz[i]));
  this.v.set(0, 0, 0); this.w.set(0, 0, 0);
  this.idx = W.nearest(x, z, i);
  this.wheels.forEach(function (w) { w.comp = 0.08; w.prev = 0.08; });
  this.syncMesh();
};

R.Car.prototype.forceAt = function (F, point) {
  _F.add(F); _r.subVectors(point, this.p); _tmp2.crossVectors(_r, F); _T.add(_tmp2);
};
R.Car.prototype.invI = function (vec, out) { // svetová inverzná zotrvačnosť * vektor
  _qi.copy(this.q).invert(); out.copy(vec).applyQuaternion(_qi);
  out.x /= this.I.x; out.y /= this.I.y; out.z /= this.I.z; return out.applyQuaternion(this.q);
};
R.Car.prototype.applyImpulse = function (J, point) {
  this.v.addScaledVector(J, 1 / this.m);
  _r.subVectors(point, this.p); var c = _tmp2.crossVectors(_r, J); var dw = this.invI(c, new V3()); this.w.add(dw);
};
R.Car.prototype.velAt = function (point, out) {
  _r.subVectors(point, this.p); return out.crossVectors(this.w, _r).add(this.v);
};
R.Car.prototype.effMass = function (point, n) { // 1/m + n·((I^-1 (r×n))×r)
  _r.subVectors(point, this.p); var rn = new V3().crossVectors(_r, n); var a = this.invI(rn, new V3()); return 1 / this.m + n.dot(new V3().crossVectors(a, _r));
};

R.Car.prototype.speed = function () { return this.v.length(); };
R.Car.prototype.fwdSpeed = function () { return _f.set(0, 0, 1).applyQuaternion(this.q).dot(this.v); };

R.Car.prototype.step = function (dt) {
  var car = this, W = car.W, q = car.q, ctl = car.ctl;
  var fwd = _f.set(0, 0, 1).applyQuaternion(q), up = _u.set(0, 1, 0).applyQuaternion(q), left = _l.set(1, 0, 0).applyQuaternion(q);
  _F.set(0, -9.81 * car.m, 0); _T.set(0, 0, 0);
  var vF = car.v.dot(fwd), spd = car.v.length();

  // riadenie: max. uhol klesá s rýchlosťou
  var dmax = 0.58 / (1 + Math.abs(vF) / 14);
  var target = R.clamp(ctl.steer, -1, 1) * dmax + (car.corner[0] - car.corner[1]) * 0.0025;
  car.steerA += R.clamp(target - car.steerA, -3.2 * dt, 3.2 * dt);

  // motor
  var health = car.wrecked ? 0 : Math.max(0.25, 1 - car.zone.f * 0.008 - car.dmg * 0.004);
  var gearTop = [0, 13, 21, 29, 37, 46, 56];
  var av = Math.abs(vF);
  if (car.shiftT > 0) car.shiftT -= dt;
  var rpmT = 1000 + R.clamp(av / gearTop[car.gear], 0, 1.05) * 6600;
  if (!car.air && car.wheelSpin > 0.3) rpmT = Math.max(rpmT, 3000 + ctl.thr * 4500);
  if (car.air) rpmT = 1200 + ctl.thr * 6400;
  car.rpm += (rpmT - car.rpm) * Math.min(1, dt * 12);
  if (car.rpm > 7300 && car.gear < 6 && ctl.thr > 0.2) { car.gear++; car.shiftT = 0.16; if (car.onShift) car.onShift(1); }
  else if (car.gear > 1 && av < gearTop[car.gear - 1] * 0.6) { car.gear--; car.shiftT = 0.08; if (car.onShift) car.onShift(-1); }

  if (ctl.brk > 0.5 && vF < 0.8 && !car.rev && !car.noRev) { car.revT += dt; if (car.revT > 0.45) car.rev = true; } else if (!car.rev) car.revT = 0;
  if (car.rev && (ctl.thr > 0.1 || ctl.brk < 0.1)) { if (ctl.thr > 0.1 || vF > 0.3) car.rev = false; }
  var drive = 0;
  if (car.rev) drive = -ctl.brk * 4200 * health * (vF > -9 ? 1 : 0);
  else if (car.shiftT <= 0) drive = ctl.thr * Math.min(9800, 135000 / Math.max(av, 1)) * health;
  var brake = car.rev ? 0 : ctl.brk;

  var contacts = 0, slipSum = 0, spinSum = 0, roadSum = 0;
  var wh = car.wheels, compArr = [0, 0, 0, 0];
  for (var i = 0; i < 4; i++) {
    var w = wh[i]; w.contact = false;
    if (w.lost) continue;
    var A = _A.copy(w.lp).applyQuaternion(q).add(car.p);
    if (up.y < 0.3) { w.comp = 0; continue; }
    var h = W.heightAt(A.x, A.z), Lr = (A.y - h) / up.y;
    _C.copy(A).addScaledVector(up, -Lr); h = W.heightAt(_C.x, _C.z); Lr = (A.y - h) / up.y;
    var comp = w.rest + w.rad - Lr;
    if (comp <= 0) { w.comp = 0; w.prev = 0; continue; }
    if (comp > 0.42) comp = 0.42 + (comp - 0.42) * 0.3;
    w.contact = true; contacts++;
    _C.copy(A).addScaledVector(up, -Lr);
    var cv = (comp - w.prev) / dt; w.prev = comp; w.comp = comp;
    var Fs = 38000 * comp + 4200 * cv + (comp > 0.4 ? (comp - 0.4) * 300000 : 0);
    if (Fs < 0) Fs = 0; if (Fs > 60000) Fs = 60000;
    compArr[i] = comp;
    W.normalAt(_C.x, _C.z, _n);
    _tmp.copy(up).multiplyScalar(Fs); car.forceAt(_tmp, A);
    // pneumatika
    var Fz = Fs * Math.max(0.2, up.dot(_n));
    var ang = w.front ? -car.steerA : 0;
    _fw.copy(fwd); if (ang) _fw.applyAxisAngle(up, ang);
    _fw.addScaledVector(_n, -_fw.dot(_n)).normalize();
    _sw.crossVectors(_n, _fw);
    car.velAt(_C, _vc);
    var vl = _vc.dot(_fw), vs = _vc.dot(_sw);
    var dr = W.distRoad(_C.x, _C.z), onRoad = dr < R.HW + 0.4 ? 1 : 0; roadSum += onRoad;
    var mu = car.mu * (onRoad ? 1 : 0.78);
    if (w.lost) mu *= 0.2;
    var hand = !w.front && ctl.hand > 0.5;
    var alpha = Math.atan2(vs, Math.max(Math.abs(vl), 3)), xa = Math.abs(alpha) / 0.14;
    var cf = xa <= 1 ? Math.sin(xa * Math.PI / 2) : Math.max(0.72, 1 - (xa - 1) * 0.1);
    var latMu = mu * (hand ? 0.5 : 1) * (w.front ? 1.0 : 0.96);
    var Fy = -Math.sign(alpha) * cf * latMu * Fz;
    var Fx = drive / 4 * (w.front ? 0.9 : 1.1);
    var Fb = (brake * 1.0 + (hand ? 1.2 : 0)) * mu * Fz;
    if (Fb > 0) Fx += -R.clamp(vl * 5000, -Fb, Fb);
    Fx -= vl * 14;
    var lim = mu * Fz * 1.05, mag = Math.sqrt(Fx * Fx + Fy * Fy);
    var spin = 0;
    if (mag > lim) { var sc = lim / mag; spin = Math.abs(Fx) > Math.abs(Fy) ? 1 - sc : 0; Fx *= sc; Fy *= sc * (Math.abs(drive) > 0 && !hand ? 0.95 : 1); }
    _tmp.copy(_fw).multiplyScalar(Fx).addScaledVector(_sw, Fy);
    _A.copy(_C).lerp(car.p, 0.55);
    car.forceAt(_tmp, _A);
    w.slip = Math.min(1, Math.abs(vs) / 5 + spin * 1.5 + (Fb > 0 && Math.abs(vl) > 3 && brake > 0.9 ? 0.3 : 0));
    slipSum += w.slip; spinSum += spin;
    w.spin += (vl / w.rad) * dt * (spin > 0.2 ? 1.6 : 1);
    w.F = Fz;
    w.cp = w.cp || new V3(); w.cp.copy(_C);
  }
  // stabilizátory
  [[0, 1], [2, 3]].forEach(function (pr) {
    var a = wh[pr[0]], b = wh[pr[1]];
    if (!a.contact || !b.contact) return;
    var d = (compArr[pr[0]] - compArr[pr[1]]) * 26000;
    _tmp.copy(up).multiplyScalar(d); car.forceAt(_tmp, _A.copy(a.lp).applyQuaternion(q).add(car.p));
    _tmp.copy(up).multiplyScalar(-d); car.forceAt(_tmp, _A.copy(b.lp).applyQuaternion(q).add(car.p));
  });
  car.air = contacts === 0 ? car.air + dt : 0;
  car.contacts = contacts;
  car.slip = contacts ? slipSum / contacts : 0; car.wheelSpin = contacts ? spinSum / contacts : 0;
  car.onRoad = contacts ? roadSum / contacts : car.onRoad;

  // karoséria o zem
  var pts = car.contactPts, bodyHit = 0;
  for (var k = 0; k < pts.length; k++) {
    var P = _A.copy(pts[k]).applyQuaternion(q).add(car.p);
    var hg = W.heightAt(P.x, P.z);
    if (P.y >= hg) continue;
    var pen = hg - P.y; W.normalAt(P.x, P.z, _n);
    car.velAt(P, _vc); var vn = _vc.dot(_n);
    var Fn = 110000 * pen - 7000 * vn; if (Fn < 0) Fn = 0;
    _tmp.copy(_n).multiplyScalar(Fn);
    _vc.addScaledVector(_n, -vn); var vt = _vc.length();
    if (vt > 0.01) _tmp.addScaledVector(_vc, -Math.min(0.55 * Fn, vt * 6000) / vt);
    car.forceAt(_tmp, P);
    if (car.invuln <= 0 && ((pts[k].y > 0 && vn < -3) || vn < -9)) { bodyHit = Math.max(bodyHit, -vn); car.hitLocal(pts[k], _tmp2.copy(_n).applyQuaternion(_qi.copy(q).invert()), pts[k].y > 0 ? -vn + 0.8 : -vn - 1.0, P.clone()); }
    if (vt > 3 && pts[k].y > 0.2 && car.invuln <= 0) {
      car.scrape = (car.scrape || 0) + vt * dt * 0.6;
      if (car.scrape > 1.5) { car.scrape = 0; car.hitLocal(pts[k], _tmp2.copy(_n).applyQuaternion(_qi.copy(q).invert()), 4.6, P.clone()); }
    }
    if (vt > 3 && pts[k].y > 0.2 && car.fx && Math.random() < 0.3) car.fx.emit(P.x, P.y, P.z, (Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4, 1, 0.75, 0.3, 1, 0.12, 0, 0.35, 9);
  }

  // aerodynamika
  _F.addScaledVector(car.v, -0.42 * spd);
  // integrácia
  car.v.addScaledVector(_F, dt / car.m);
  car.p.addScaledVector(car.v, dt);
  _qi.copy(q).invert(); _tmp.copy(_T).applyQuaternion(_qi); _tmp.x /= car.I.x; _tmp.y /= car.I.y; _tmp.z /= car.I.z; _tmp.applyQuaternion(q);
  car.w.addScaledVector(_tmp, dt);
  car.w.multiplyScalar(1 - (contacts ? 0.6 : 0.08) * dt);
  var wl = car.w.length();
  if (wl > 0) { _q.setFromAxisAngle(_tmp.copy(car.w).multiplyScalar(1 / wl), wl * dt); q.premultiply(_q).normalize(); }
  // nikdy nie pod terénom
  var hc = W.heightAt(car.p.x, car.p.z);
  if (car.p.y < hc - 0.2) { car.p.y = hc - 0.2; if (car.v.y < 0) car.v.y = 0; }
  if (car.invuln > 0) car.invuln -= dt;

  // dopad
  if (contacts && car.wasAir > 0.35) { var imp = car.landV || 0; if (car.onLand) car.onLand(car, imp); }
  car.landV = car.v.y < 0 ? -car.v.y : 0;
  car.wasAir = car.air > 0 ? car.air : (contacts ? 0 : car.wasAir);
};

/* náraz: lokálny bod, smer tlačenia (lokálne, do auta), sila v m/s */
R.Car.prototype.hitLocal = function (lp, ldir, s, worldP) {
  var car = this;
  if (s < 2.5 || car.invuln > 0) return;
  var sev = s - 2.5;
  var dm = sev * sev * 0.14 + sev * 1.0;
  if (car.opt.soft) dm *= 0.5;
  if (!car.isPlayer) dm *= 0.55;
  car.dmg = Math.min(100, car.dmg + dm);
  // zóny
  if (lp.y > 0.85 && Math.abs(lp.z) < 1.2) car.zone.roof += dm;
  else if (lp.z > 1.3) car.zone.f += dm; else if (lp.z < -1.3) car.zone.b += dm; else if (lp.x > 0) car.zone.l += dm; else car.zone.r += dm;
  var ci = (lp.z > 0 ? 0 : 2) + (lp.x > 0 ? 0 : 1);
  car.corner[ci] += dm * (Math.abs(lp.z) > 0.6 ? 1 : 0.5);
  car.deform(lp, ldir, sev);
  // diely
  car.parts.forEach(function (p) {
    if (!p.on) return;
    var d = p.lp.distanceTo(lp);
    if (d < 0.9 + sev * 0.06) { p.hp -= sev * (1.4 - d); if (p.hp <= 0) car.detach(p); }
  });
  // koleso odletí pri veľkom poškodení rohu
  if (!car.opt.soft) car.wheels.forEach(function (w, i) {
    if (!w.lost && car.corner[i] > 34 && Math.random() < 0.5) car.loseWheel(w);
  });
  var glass = false;
  if ((car.zone.f > 18 || car.zone.roof > 10) && !car.cracked) { car.cracked = true; glass = true; car.crack(); }
  if (lp.x !== 0) car.scratch(lp, sev);
  car.lastHitT = performance.now() / 1000;
  if (car.onHit) car.onHit(car, sev, glass, worldP);
  if (car.dmg >= 100 && !car.opt.soft && !car.wrecked) { car.wrecked = true; if (car.onWreck) car.onWreck(car); }
};

R.Car.prototype.deform = function (lp, ldir, sev) {
  var car = this, P = car.geo.attributes.position, o = car.orig, d = car.disp;
  var rad = Math.min(1.4, 0.55 + sev * 0.06), amt = Math.min(0.32, sev * 0.03) * (car.opt.soft ? 0.6 : 1);
  var lim = car.opt.soft ? 0.25 : 0.55;
  for (var i = 0; i < P.count; i++) {
    var k = i * 3, dx = o[k] - lp.x, dy = o[k + 1] - lp.y, dz = o[k + 2] - lp.z, dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > rad) continue;
    var f = 1 - dist / rad; f *= f;
    var h = Math.sin(o[k] * 13.1 + o[k + 1] * 7.7 + o[k + 2] * 11.3) * 0.35 + 1; // pokrčenie
    d[k] += ldir.x * amt * f * h; d[k + 1] += ldir.y * amt * f * h; d[k + 2] += ldir.z * amt * f * h;
    var l = Math.sqrt(d[k] * d[k] + d[k + 1] * d[k + 1] + d[k + 2] * d[k + 2]);
    if (l > lim) { d[k] *= lim / l; d[k + 1] *= lim / l; d[k + 2] *= lim / l; }
    P.array[k] = o[k] + d[k]; P.array[k + 1] = o[k + 1] + d[k + 1]; P.array[k + 2] = o[k + 2] + d[k + 2];
  }
  P.needsUpdate = true; car.geo.computeVertexNormals();
};

R.Car.prototype.refreshAtlas = function () {
  var g = this.atlas.getContext('2d');
  this.regions.forEach(function (r) { if (r[4]) g.drawImage(r[4], r[0], r[1], r[2], r[3]); else { g.fillStyle = '#111'; g.fillRect(r[0], r[1], r[2], r[3]); } });
};
R.Car.prototype.scratch = function (lp, sev) {
  var car = this, left = lp.x > 0, cv = left ? car.sideL : car.sideR, g = cv.getContext('2d');
  var t = R.clamp(lp.z / 4.1 + 0.5, 0, 1), s = R.clamp((lp.y + 0.3) / 1.3, 0, 1);
  var X = left ? (1 - t) * 512 : t * 512, Y = (1 - s) * 256;
  g.save(); g.globalAlpha = Math.min(0.85, 0.3 + sev * 0.05);
  for (var i = 0; i < 6 + sev; i++) {
    g.strokeStyle = Math.random() < 0.5 ? '#c9c9c9' : '#3a3a3a'; g.lineWidth = 1 + Math.random() * 2;
    g.beginPath(); var x = X + (Math.random() - 0.5) * 60, y = Y + (Math.random() - 0.5) * 40; g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 12); g.stroke();
  }
  var gr = g.createRadialGradient(X, Y, 2, X, Y, 20 + sev * 4); gr.addColorStop(0, 'rgba(40,30,20,0.5)'); gr.addColorStop(1, 'rgba(40,30,20,0)');
  g.fillStyle = gr; g.fillRect(X - 80, Y - 80, 160, 160); g.restore();
  car.refreshAtlas(); car.atlasTex.needsUpdate = true;
};
R.Car.prototype.crack = function () {
  var g = this.topC.getContext('2d'), W = 256, H = 512;
  g.save(); g.strokeStyle = 'rgba(230,235,240,0.85)'; g.lineWidth = 1.2;
  var cx = W * (0.3 + Math.random() * 0.4), cy = H * 0.665;
  for (var i = 0; i < 16; i++) {
    var a = Math.random() * Math.PI * 2, l = 20 + Math.random() * 70, x = cx, y = cy; g.beginPath(); g.moveTo(x, y);
    for (var k = 0; k < 4; k++) { x += Math.cos(a) * l / 4 + (Math.random() - 0.5) * 8; y += Math.sin(a) * l / 4 * 0.5 + (Math.random() - 0.5) * 6; g.lineTo(x, y); }
    g.stroke();
  }
  for (var r = 8; r < 40; r += 10) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
  g.restore(); this.refreshAtlas(); this.atlasTex.needsUpdate = true;
};
R.Car.prototype.detach = function (p) {
  var car = this; p.on = false;
  if (!car.debris) { p.m.visible = false; return; }
  p.m.updateMatrixWorld(); var wp = new V3(), wq = new THREE.Quaternion(); p.m.getWorldPosition(wp); p.m.getWorldQuaternion(wq);
  car.mesh.remove(p.m); p.m.position.copy(wp); p.m.quaternion.copy(wq);
  var v = car.v.clone().multiplyScalar(0.6).add(new V3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4));
  car.debris.add(p.m, v, new V3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4), 0.25);
};
R.Car.prototype.loseWheel = function (w) {
  var car = this; w.lost = true; w.contact = false;
  if (!car.debris) { w.g.visible = false; return; }
  var wp = new V3(), wq = new THREE.Quaternion(); w.g.updateMatrixWorld(); w.g.getWorldPosition(wp); w.g.getWorldQuaternion(wq);
  car.mesh.remove(w.g); w.g.position.copy(wp); w.g.quaternion.copy(wq);
  var side = new V3(w.lp.x > 0 ? 1 : -1, 0, 0).applyQuaternion(car.q);
  car.debris.add(w.g, car.v.clone().multiplyScalar(0.9).addScaledVector(side, 4).add(new V3(0, 3, 0)), new V3(Math.random() * 10, 0, Math.random() * 10), 0.45);
  if (car.onWheel) car.onWheel(car);
};

R.Car.prototype.syncMesh = function () {
  var car = this, g = car.mesh;
  g.position.copy(car.p); g.quaternion.copy(car.q);
  for (var i = 0; i < 4; i++) {
    var w = car.wheels[i]; if (w.lost) continue;
    var ext = w.contact ? w.rest - w.comp : w.rest;
    if (ext < -0.05) ext = -0.05;
    w.g.position.set(w.lp.x, w.lp.y - ext, w.lp.z);
    w.g.rotation.y = w.front ? -car.steerA : 0;
    w.s.rotation.x = w.spin;
  }
  // tieň
  var h = car.W.heightAt(car.p.x, car.p.z), sh = car.shadow, hgt = car.p.y - h;
  sh.visible = hgt < 6;
  sh.position.set(car.p.x, h + 0.09, car.p.z);
  car.W.normalAt(car.p.x, car.p.z, _n);
  _f.set(0, 0, 1).applyQuaternion(car.q); var yaw = Math.atan2(_f.x, _f.z);
  sh.quaternion.setFromUnitVectors(_tmp.set(0, 0, 1), _n); sh.rotateZ(-yaw);
  sh.material.opacity = (car.opt.night ? 0.45 : 0.8) * R.clamp(1 - hgt / 6, 0, 1);
  if (car.beam) car.beam.visible = !car.wrecked;
};

/* kontakt s prekážkami a s inými autami */
var _obs = [];
R.Car.prototype.collide = function (cars, t) {
  var car = this, W = car.W, q = car.q;
  for (var c = 0; c < car.circles.length; c++) {
    var C = _A.set(0, 0, car.circles[c]).applyQuaternion(q).add(car.p), rc = 0.95;
    W.obstNear(C.x, C.z, _obs);
    for (var k = 0; k < _obs.length; k++) {
      var o = _obs[k]; if (o.dead) continue;
      var dx = C.x - o.x, dz = C.z - o.z, d2 = dx * dx + dz * dz, rr = rc + o.r;
      if (d2 >= rr * rr) continue;
      var d = Math.sqrt(d2) || 0.01, pen = rr - d;
      _n.set(dx / d, 0, dz / d);
      var cp = _C.set(o.x + _n.x * o.r, C.y, o.z + _n.z * o.r);
      if (!o.solid) { // rozbitná vec
        o.dead = true;
        var vv = car.v.clone().multiplyScalar(0.7).add(new V3(0, 3 + Math.random() * 2, 0));
        if (car.debris && o.mesh) car.debris.add(o.mesh, vv, new V3(Math.random() * 6 - 3, Math.random() * 4, Math.random() * 6 - 3), 0.35);
        car.v.multiplyScalar(o.mass > 100 ? 0.86 : 0.97);
        if (car.onProp) car.onProp(car, o);
        var spd = car.v.length();
        if (o.mass > 100 && spd > 8) car.hitLocal(_tmp.set(0, 0.1, car.circles[c] > 0 ? 2 : -2), _tmp2.set(0, 0, car.circles[c] > 0 ? -1 : 1), spd * 0.3, cp);
        continue;
      }
      car.p.addScaledVector(_n, pen);
      car.velAt(cp, _vc); var vn = _vc.dot(_n);
      if (vn < 0) {
        var em = car.effMass(cp, _n), j = -(1 + 0.15) * vn / em;
        var J = _tmp.copy(_n).multiplyScalar(j);
        _vc.addScaledVector(_n, -vn); var vt = _vc.length();
        if (vt > 0.01) J.addScaledVector(_vc, -Math.min(0.4 * j, vt / em) / vt);
        car.applyImpulse(J, cp);
        _qi.copy(q).invert();
        var lp = cp.clone().sub(car.p).applyQuaternion(_qi), ld = _n.clone().applyQuaternion(_qi);
        car.hitLocal(lp, ld, -vn, cp.clone());
      }
    }
  }
  // autá medzi sebou
  for (var i = 0; i < cars.length; i++) {
    var o2 = cars[i]; if (o2 === car || o2.idN <= car.idN) continue;
    if (car.p.distanceToSquared(o2.p) > 36) continue;
    for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) {
      var CA = new V3(0, 0, car.circles[a]).applyQuaternion(car.q).add(car.p), CB = new V3(0, 0, o2.circles[b]).applyQuaternion(o2.q).add(o2.p);
      var dx2 = CA.x - CB.x, dz2 = CA.z - CB.z, dy2 = CA.y - CB.y, dd = dx2 * dx2 + dz2 * dz2;
      if (dd >= 1.85 * 1.85 || Math.abs(dy2) > 1.6) continue;
      var dist = Math.sqrt(dd) || 0.01, pn = 1.85 - dist, n = new V3(dx2 / dist, 0, dz2 / dist);
      car.p.addScaledVector(n, pn * 0.5); o2.p.addScaledVector(n, -pn * 0.5);
      var cpt = CA.clone().add(CB).multiplyScalar(0.5);
      var va = car.velAt(cpt, new V3()), vb = o2.velAt(cpt, new V3()), rel = va.sub(vb), vn2 = rel.dot(n);
      if (vn2 >= 0) continue;
      var e2 = car.effMass(cpt, n) + o2.effMass(cpt, n), jj = -(1.2) * vn2 / e2;
      car.applyImpulse(n.clone().multiplyScalar(jj), cpt); o2.applyImpulse(n.clone().multiplyScalar(-jj), cpt);
      _qi.copy(car.q).invert(); car.hitLocal(cpt.clone().sub(car.p).applyQuaternion(_qi), n.clone().applyQuaternion(_qi), -vn2 * 0.8, cpt.clone());
      _qi.copy(o2.q).invert(); o2.hitLocal(cpt.clone().sub(o2.p).applyQuaternion(_qi), n.clone().negate().applyQuaternion(_qi), -vn2 * 0.8, cpt.clone());
      if (car.onBump) car.onBump(car, o2, -vn2);
    }
  }
};

/* prach, dym, sneh od kolies */
R.Car.prototype.emitFX = function (dt, winter, camPos) {
  var car = this, fx = car.fx; if (!fx) return;
  var dCam = car.p.distanceTo(camPos); if (dCam > 160) return;
  var spd = car.v.length();
  for (var i = 2; i < 4; i++) {
    var w = car.wheels[i]; if (!w.contact || !w.cp) continue;
    var rate = (spd > 4 ? spd * 0.12 : 0) + w.slip * 4;
    if (car.W.distRoad(w.cp.x, w.cp.z) > R.HW + 1) rate *= winter ? 0.8 : 0.45;
    if (winter) rate *= 0.7;
    var n = rate * dt * (dCam < 60 ? 1 : 0.5); if (Math.random() < n % 1) n += 1; n = n | 0;
    for (var k = 0; k < n; k++) {
      var c = winter ? [0.95, 0.97, 1.0] : car.W.def.season === 'autumn' ? [0.62, 0.53, 0.4] : car.W.def.season === 'night' ? [0.36, 0.33, 0.29] : [0.68, 0.6, 0.48];
      var j = 0.9 + Math.random() * 0.2;
      fx.emit(w.cp.x + (Math.random() - 0.5) * 0.4, w.cp.y + 0.2, w.cp.z + (Math.random() - 0.5) * 0.4,
        -car.v.x * 0.15 + (Math.random() - 0.5) * 2.5, 0.6 + Math.random() * 1.6, -car.v.z * 0.15 + (Math.random() - 0.5) * 2.5,
        c[0] * j, c[1] * j, c[2] * j, winter ? 0.22 : 0.3, 0.6 + Math.random() * 0.5, winter ? 1.2 + Math.random() : 1.8 + Math.random() * 1.4, winter ? 0.9 + Math.random() * 0.6 : 1.3 + Math.random() * 1.1, 0);
    }
  }
  // dym z poškodeného motora
  var eng = car.zone.f + car.dmg * 0.3;
  if (eng > 22 || car.wrecked) {
    var rate2 = car.wrecked ? 22 : (eng - 22) * 0.3 + 3;
    if (Math.random() < rate2 * dt) {
      var hp = _tmp.set(0, 0.5, 1.4).applyQuaternion(car.q).add(car.p), dk = car.wrecked || eng > 55 ? 0.12 : 0.55;
      fx.emit(hp.x, hp.y, hp.z, car.v.x * 0.3 + (Math.random() - 0.5), 1.4 + Math.random(), car.v.z * 0.3 + (Math.random() - 0.5), dk, dk, dk * 1.05, car.wrecked ? 0.6 : 0.45, 0.6, 2.4, 2.6, -0.6);
      if (car.wrecked && Math.random() < 0.35) fx.emit(hp.x, hp.y, hp.z, (Math.random() - 0.5), 1.5, (Math.random() - 0.5), 1, 0.45 + Math.random() * 0.3, 0.08, 0.9, 0.5, 0.4, 0.5, -1);
    }
  }
};
