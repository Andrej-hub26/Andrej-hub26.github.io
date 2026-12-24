'use strict';
/* ===== Biely štít – snehový prach, stopy, letiace gule ===== */
(function () {
  var T = THREE, F = Z.FX = {};
  F.init = function (scene) {
    var N = F.N = 340, q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    F.a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); F.b = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2); F.a.setUsage(T.DynamicDrawUsage); F.b.setUsage(T.DynamicDrawUsage); g.setAttribute('ia', F.a); g.setAttribute('ib', F.b); g.instanceCount = N;
    F.U = { map: { value: Z.puffTex() }, tint: { value: new T.Color(1, 1, 1) }, fogC: Z.U.fogC, fogF: { value: 300 } };
    F.m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: F.U, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 ia;attribute vec2 ib;varying vec2 vU;varying float vA;varying float vF;uniform float fogF;void main(){vU=uv;vA=ib.x;vec4 v=viewMatrix*vec4(ia.xyz,1.);float c=cos(ib.y),s=sin(ib.y);v.xy+=mat2(c,s,-s,c)*position.xy*ia.w;vF=clamp(-v.z/fogF,0.,1.);vA*=smoothstep(.3,1.6,-v.z);gl_Position=projectionMatrix*v;}',
      fragmentShader: 'uniform sampler2D map;uniform vec3 tint;uniform vec3 fogC;varying vec2 vU;varying float vA;varying float vF;void main(){vec4 t=texture2D(map,vU);gl_FragColor=vec4(mix(tint*(.86+.14*t.r)*(.88+.16*vU.y),fogC,vF*vF),t.a*vA);if(gl_FragColor.a<.01)discard;}' }));
    F.m.frustumCulled = false; F.m.renderOrder = 4; scene.add(F.m); F.p = []; for (var i = 0; i < N; i++) F.p.push({ l: 0 }); F.i = 0;
    F.trails = []; F.scene = scene;
  };
  F.puff = function (x, y, z, vx, vy, vz, size, life, grow, alpha, grav) { var p = F.p[F.i = (F.i + 1) % F.N]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = size; p.l = p.L = life; p.g = grow || 1; p.a = alpha === undefined ? .8 : alpha; p.gr = grav === undefined ? 5 : grav; p.r = Math.random() * 6.28; p.vr = Math.random() - .5; };
  F.burst = function (x, y, z, n, sp, size, up) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = sp * (.3 + Math.random() * .7); F.puff(x, y, z, Math.cos(a) * v, (up || 1.5) + Math.random() * sp * .8, Math.sin(a) * v, size * (.5 + Math.random()), .5 + Math.random() * .5, 1.6, .85, 6); } };
  F.update = function (dt) {
    var A = F.a.array, B = F.b.array, any = 0; for (var i = 0; i < F.N; i++) { var p = F.p[i]; if (p.l > 0) { p.l -= dt; p.vy -= p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; var k = Math.max(0, p.l / p.L); A[i * 4] = p.x; A[i * 4 + 1] = p.y; A[i * 4 + 2] = p.z; A[i * 4 + 3] = p.s * (1 + p.g * (1 - k)); B[i * 2] = p.a * Math.min(1, k * 1.6); B[i * 2 + 1] = p.r; any = 1; } else A[i * 4 + 3] = 0; }
    F.a.needsUpdate = F.b.needsUpdate = true; F.m.visible = !!any;
  };
  F.clear = function () { F.p.forEach(function (p) { p.l = 0; }); F.trails.forEach(function (t) { t.clear(); }); };
  F.mood = function () { var n = Z.W.night; F.U.tint.value.setRGB(1, 1, 1).lerp(Z.U.fogC.value, .3); if (n) F.U.tint.value.set(n > .8 ? 0x9db6ec : 0xd9cdea); F.U.fogF.value = Z.W.scene.fog.far; };
  /* stopa v snehu */
  F.Trail = function (w, N, alpha) {
    this.N = N; this.w = w; this.al = alpha; this.i = 0; this.last = null; var g = new T.BufferGeometry(); this.P = new T.BufferAttribute(new Float32Array(N * 4 * 3), 3); this.C = new T.BufferAttribute(new Float32Array(N * 4 * 4), 4); g.setAttribute('position', this.P); g.setAttribute('color', this.C); var ix = []; for (var i = 0; i < N; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(ix);
    this.m = new T.Mesh(g, F.trM = F.trM || new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.m.frustumCulled = false; this.m.renderOrder = 1; F.scene.add(this.m); F.trails.push(this);
  };
  F.Trail.prototype.add = function (x, y, z, rx, rz) { // rx,rz = smer doprava
    var L = this.last, w = this.w; if (L && (Math.abs(L.x - x) + Math.abs(L.z - z)) < .7) return; var n = { x: x, y: y, z: z, rx: rx * w, rz: rz * w };
    if (L && Math.abs(L.x - x) + Math.abs(L.z - z) < 6) { var o = this.i * 12, P = this.P.array, C = this.C.array, k, a = this.al; P[o] = L.x - L.rx; P[o + 1] = L.y; P[o + 2] = L.z - L.rz; P[o + 3] = L.x + L.rx; P[o + 4] = L.y; P[o + 5] = L.z + L.rz; P[o + 6] = x - n.rx; P[o + 7] = y; P[o + 8] = z - n.rz; P[o + 9] = x + n.rx; P[o + 10] = y; P[o + 11] = z + n.rz; for (k = 0; k < 4; k++) { C[this.i * 16 + k * 4] = .13; C[this.i * 16 + k * 4 + 1] = .24; C[this.i * 16 + k * 4 + 2] = .46; C[this.i * 16 + k * 4 + 3] = a; } this.i = (this.i + 1) % this.N; this.P.needsUpdate = this.C.needsUpdate = true; }
    this.last = n;
  };
  F.Trail.prototype.lift = function () { this.last = null; };
  F.Trail.prototype.clear = function () { this.last = null; this.C.array.fill(0); this.P.array.fill(0); this.C.needsUpdate = this.P.needsUpdate = true; };
})();
