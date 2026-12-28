'use strict';
/* ===== Dielňa robotov – grafické nástroje: stavanie tvarov, textúry, obloha ===== */
(function () {
  var T = THREE;
  P.col = function (hex) { return new T.Color(hex).convertSRGBToLinear(); };
  P.U = { time: { value: 0 }, noise: { value: null }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color(1, 1, 1) }, sky: { value: new T.Color(.5, .7, 1) }, fogC: { value: new T.Color(1, 1, 1) }, rim: { value: .35 }, night: { value: 0 }, studio: { value: 0 } };

  /* zlučovač tvarov do jednej geometrie: farba vrcholov, vzor povrchu (kd.x), kov (kd.y), kosti */
  P.Builder = function (skin) { this.p = []; this.n = []; this.c = []; this.i = []; this.u = []; this.k = []; this.v = 0; this.kind = 0; this.mt = 0; this.skin = !!skin; this.si = []; this.sw = []; this.b = [0, 0, 0]; };
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _t = new T.Vector3(), _v = new T.Vector3(), _nm = new T.Matrix3();
  var BP = P.Builder.prototype;
  BP.pat = function (kind, metal) { this.kind = kind || 0; this.mt = metal || 0; return this; }; // 0 hladké, 1 kamene, 2 škridla, 3 dosky, 4 omietka/slama
  BP.bone = function (a, b, w) { this.b = [a, b === undefined ? a : b, w || 0]; return this; };
  /* základná poloha pre ďalšie tvary (posun, otočenie, mierka) */
  BP.at = function (x, y, z, yaw, s) { this.B = x === undefined ? null : new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw || 0), new T.Vector3(s || 1, s || 1, s || 1)); return this; };
  BP.vert = function (x, y, z, nx, ny, nz, c, u, v, bn) { if (this.B) { _v.set(x, y, z).applyMatrix4(this.B); x = _v.x; y = _v.y; z = _v.z; _v.set(nx, ny, nz).transformDirection(this.B); nx = _v.x; ny = _v.y; nz = _v.z; } this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c.r, c.g, c.b); this.u.push(u || 0, v || 0); this.k.push(this.kind, this.mt); if (this.skin) { bn = bn || this.b; this.si.push(bn[0], bn[1], 0, 0); this.sw.push(1 - bn[2], bn[2], 0, 0); } return this.v++; };
  BP.add = function (g, color, x, y, z, rx, ry, rz, sx, sy, sz, snow) {
    x = x || 0; y = y || 0; z = z || 0; if (sx === undefined || sx === null) sx = 1; if (sy === undefined || sy === null) sy = sx; if (sz === undefined || sz === null) sz = sx;
    _m.compose(_t.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), _s.set(sx, sy, sz)); if (this.B) _m.premultiply(this.B); _nm.getNormalMatrix(_m);
    var PO = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, c = color.isColor ? color : P.col(color), w = P.SNOWC, n = PO.count, k, rd = g.userData.rd, ci = rd ? Math.max(1, Math.round(6.2832 * Math.max(sx, sz) / .8)) * .8 : 0;
    for (k = 0; k < n; k++) {
      var lx = PO.getX(k) * sx, ly = PO.getY(k) * sy, lz = PO.getZ(k) * sz, ax = Math.abs(N.getX(k)), ay = Math.abs(N.getY(k)), az = Math.abs(N.getZ(k)), u, v;
      if (rd && ay < .95 && UV) { u = UV.getX(k) * ci; v = rd === 2 ? UV.getY(k) * Math.hypot(sx, sy) : ly + y; } else if (ay > ax && ay > az) { u = lx + x; v = lz + z; } else if (ax > az) { u = lz + z; v = ly + y; } else { u = lx + x; v = ly + y; }
      this.u.push(u, v); this.k.push(this.kind, this.mt); if (this.skin) { this.si.push(this.b[0], this.b[1], 0, 0); this.sw.push(1 - this.b[2], this.b[2], 0, 0); }
      _v.fromBufferAttribute(PO, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      var a = snow ? P.smooth(snow - .15, snow + .1, _v.y) : 0;
      this.c.push(c.r + (w.r - c.r) * a, c.g + (w.g - c.g) * a, c.b + (w.b - c.b) * a);
    }
    if (g.index) for (k = 0; k < g.index.count; k++) this.i.push(g.index.getX(k) + this.v); else for (k = 0; k < n; k++) this.i.push(k + this.v);
    this.v += n; return this;
  };
  /* plocha z mriežky bodov: f(u,v)->[x,y,z], farba col(u,v), kosti bn(u,v) */
  BP.grid = function (nu, nv, f, col, bn, flat) {
    var i, j, q = [], a, b, c = new T.Vector3(), d = new T.Vector3(), s = this, cc = typeof col === 'function' ? null : col.isColor ? col : P.col(col);
    function nrm(u, v) { var e = .01, p = f(u, v), pu = f(Math.min(1, u + e), v), pv = f(u, Math.min(1, v + e)), k1 = 1, k2 = 1; if (u + e > 1) { pu = f(u - e, v); k1 = -1; } if (v + e > 1) { pv = f(u, v - e); k2 = -1; } c.set((pu[0] - p[0]) * k1, (pu[1] - p[1]) * k1, (pu[2] - p[2]) * k1); d.set((pv[0] - p[0]) * k2, (pv[1] - p[1]) * k2, (pv[2] - p[2]) * k2); c.cross(d).normalize(); return p; }
    function V(u, v, uc, vc) { var p = nrm(u, v); return s.vert(p[0], p[1], p[2], c.x, c.y, c.z, cc || col(uc, vc), u, v, bn && bn(u, v)); }
    if (flat) { for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { var u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv, uc = (u0 + u1) / 2, vc = (v0 + v1) / 2; a = V(u0, v0, uc, vc); V(u1, v0, uc, vc); V(u1, v1, uc, vc); V(u0, v1, uc, vc); this.i.push(a, a + 1, a + 2, a, a + 2, a + 3); } return this; }
    for (i = 0; i <= nu; i++) for (j = 0; j <= nv; j++) q.push(V(i / nu, j / nv, i / nu, j / nv));
    for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { a = q[i * (nv + 1) + j]; b = q[(i + 1) * (nv + 1) + j]; this.i.push(a, b, b + 1, a, b + 1, a + 1); } return this;
  };
  /* hladká rúra: kruhy [x,y,z,rx,ry,farba,[kosť,kosť,váha],exp] pozdĺž chrbtice; rx do strany, ry kolmo */
  BP.tube = function (R, seg, side, caps) {
    var i, j, t = new T.Vector3(), sd = new T.Vector3(), up = new T.Vector3(), nn = new T.Vector3(), n = R.length, st = this.v, sv = side ? new T.Vector3().fromArray(side) : new T.Vector3(1, 0, 0), cl = R.map(function (r) { return r[5].isColor ? r[5] : P.col(r[5]); });
    for (i = 0; i < n; i++) { var r = R[i], a = R[Math.max(0, i - 1)], b = R[Math.min(n - 1, i + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); up.crossVectors(t, sv).normalize(); sd.crossVectors(up, t).normalize(); var L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, sl = -((b[3] + b[4]) - (a[3] + a[4])) / 2 / L;
      for (j = 0; j <= seg; j++) { var h = j / seg * 6.28318, co = Math.cos(h), si = Math.sin(h), px = r[0] + sd.x * co * r[3] + up.x * si * r[4], py = r[1] + sd.y * co * r[3] + up.y * si * r[4], pz = r[2] + sd.z * co * r[3] + up.z * si * r[4]; nn.set(sd.x * co / (r[3] + .001) + up.x * si / (r[4] + .001), sd.y * co / (r[3] + .001) + up.y * si / (r[4] + .001), sd.z * co / (r[3] + .001) + up.z * si / (r[4] + .001)).normalize().addScaledVector(t, sl).normalize(); this.vert(px, py, pz, nn.x, nn.y, nn.z, cl[i], j / seg * Math.max(1, Math.round(6.28 * r[3] / .8)) * .8, i * .3, r[6]); } }
    for (i = 0; i < n - 1; i++) for (j = 0; j < seg; j++) { a = st + i * (seg + 1) + j; b = a + seg + 1; this.i.push(a, a + 1, b, b, a + 1, b + 1); }
    if (caps !== false) for (var e = 0; e < 2; e++) { r = R[e ? n - 1 : 0]; a = R[e ? n - 2 : 1]; t.set(r[0] - a[0], r[1] - a[1], r[2] - a[2]).normalize(); var q = (r[3] + r[4]) * .3, m = this.vert(r[0] + t.x * q, r[1] + t.y * q, r[2] + t.z * q, t.x, t.y, t.z, cl[e ? n - 1 : 0], 0, 0, r[6]), s0 = st + (e ? n - 1 : 0) * (seg + 1); for (j = 0; j < seg; j++) if (e) this.i.push(s0 + j, s0 + j + 1, m); else this.i.push(s0 + j + 1, s0 + j, m); }
    return this;
  };
  /* skosený kváder; tx,tz = zúženie hornej strany */
  BP.cham = function (color, x, y, z, w, h, d, bv, rx, ry, rz, tx, tz) {
    var c = color.isColor ? color : P.col(color), s = this, X = w / 2, Y = h / 2, Z = d / 2, q = Math.min(bv === undefined ? .04 : bv, X * .9, Y * .9, Z * .9), m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1)), a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3(); tx = tx === undefined ? 1 : tx; tz = tz === undefined ? 1 : tz;
    function pt(sx, sy, sz, ax) { var px = sx * (ax === 0 ? X : X - q), py = sy * (ax === 1 ? Y : Y - q), pz = sz * (ax === 2 ? Z : Z - q), k = (py + Y) / h; return new T.Vector3(px * (1 + (tx - 1) * k), py, pz * (1 + (tz - 1) * k)); }
    function poly(P4) { a.subVectors(P4[1], P4[0]); b.subVectors(P4[2], P4[0]); n.crossVectors(a, b).normalize(); if (n.dot(P4[0]) + n.dot(P4[2]) < 0) { P4.reverse(); n.negate(); } var ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), N = n.clone().transformDirection(m), st = s.v; P4.forEach(function (p) { var u = ay > ax && ay > az ? p.x + x : ax > az ? p.z + z : p.x + x, v = ay > ax && ay > az ? p.z + z : p.y + y; p = p.clone().applyMatrix4(m); s.vert(p.x, p.y, p.z, N.x, N.y, N.z, c, u, v); }); for (var i = 2; i < P4.length; i++) s.i.push(st, st + i - 1, st + i); }
    [-1, 1].forEach(function (e) { poly([pt(e, -1, -1, 0), pt(e, 1, -1, 0), pt(e, 1, 1, 0), pt(e, -1, 1, 0)]); poly([pt(-1, e, -1, 1), pt(1, e, -1, 1), pt(1, e, 1, 1), pt(-1, e, 1, 1)]); poly([pt(-1, -1, e, 2), pt(1, -1, e, 2), pt(1, 1, e, 2), pt(-1, 1, e, 2)]);
      [-1, 1].forEach(function (f) { poly([pt(e, f, -1, 0), pt(e, f, 1, 0), pt(e, f, 1, 1), pt(e, f, -1, 1)]); poly([pt(e, -1, f, 0), pt(e, 1, f, 0), pt(e, 1, f, 2), pt(e, -1, f, 2)]); poly([pt(-1, e, f, 1), pt(1, e, f, 1), pt(1, e, f, 2), pt(-1, e, f, 2)]); [-1, 1].forEach(function (k) { poly([pt(e, f, k, 0), pt(e, f, k, 1), pt(e, f, k, 2)]); }); }); });
    return this;
  };
  /* rotačné teleso z profilu [[r,y],...] */
  BP.lathe = function (color, prof, x, y, z, rx, ry, rz, seg) { var g = new T.LatheGeometry(prof.map(function (p) { return new T.Vector2(Math.max(p[0], .0001), p[1]); }), seg || 20); return this.add(g, color, x, y, z, rx, ry, rz); };
  BP.build = function () {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    if (this.k.length === this.v * 2) { g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('kd', new T.Float32BufferAttribute(this.k, 2)); }
    if (this.skin) { g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); }
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  };
  P.SNOWC = P.col(0xf2f6fc);
  P.G = { // základné tvary na opakované použitie
    box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(1, 14, 10), sphL: new T.SphereGeometry(1, 8, 6), sphH: new T.SphereGeometry(1, 22, 16),
    cyl: new T.CylinderGeometry(1, 1, 1, 10), cone: new T.ConeGeometry(1, 1, 10), cyl6: new T.CylinderGeometry(1, 1, 1, 6), tor: new T.TorusGeometry(1, .2, 8, 18),
    cap: new T.CapsuleGeometry(1, 1, 4, 10), ico: new T.IcosahedronGeometry(1, 1), ico0: new T.IcosahedronGeometry(1, 0)
  };
  P.G.cyl.userData.rd = P.G.cyl6.userData.rd = 1; P.G.cone.userData.rd = 2; P.G.cyl16 = new T.CylinderGeometry(1, 1, 1, 16); P.G.cyl16.userData.rd = 1; P.G.cone16 = new T.ConeGeometry(1, 1, 16); P.G.cone16.userData.rd = 2; P.G.cone4 = new T.ConeGeometry(Math.SQRT2, 1, 4).rotateY(Math.PI / 4).toNonIndexed(); P.G.cone4.computeVertexNormals(); P.G.tube16 = new T.CylinderGeometry(1, 1, 1, 16, 1, true); P.G.tube16.userData.rd = 1;
  P.G.ring = new T.TorusGeometry(1, .02, 6, 72);
  P.G.prism = new T.BufferGeometry(); (function (g) { var a = [-.5, 0, .5], b = [.5, 0, .5], c = [0, 1, .5], d = [-.5, 0, -.5], e = [.5, 0, -.5], f = [0, 1, -.5]; g.setAttribute('position', new T.Float32BufferAttribute([].concat(a, b, c, e, d, f, b, e, f, b, f, c, d, a, c, d, c, f, d, e, b, d, b, a), 3)); g.computeVertexNormals(); })(P.G.prism);
  P.capsule = function (r, l) { return new T.CapsuleGeometry(r, l, 4, 10); };
  /* skala: zdeformovaná guľa */
  P.rockGeo = function (seed, det) {
    var g = new T.IcosahedronGeometry(1, det || 2), n = P.makeNoise(seed), p = g.attributes.position, v = new T.Vector3();
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var k = 1 + .45 * n(v.x * 1.6 + 5 + v.y, v.z * 1.6 + 9 - v.y) + .2 * n(v.x * 4 + v.y * 3, v.z * 4); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return smoothN(g);
  };
  P.smoothN = smoothN;
  function smoothN(g) { // spoločné normály v rovnakých bodoch = hladký povrch
    var p = g.attributes.position, n = g.attributes.normal, m = {}, i, k; for (i = 0; i < p.count; i++) { k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); (m[k] = m[k] || []).push(i); }
    for (k in m) { var x = 0, y = 0, z = 0; m[k].forEach(function (i) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); }); var l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); m[k].forEach(function (i) { n.setXYZ(i, x * l, y * l, z * l); }); } return g;
  }

  /* ---------- materiály ---------- */
  /* spoločný povrch: vzory kameňov, škridly, dosiek a omietky + lesk kovu s odrazom oblohy */
  function rim(m, o) {
    o = o || {};
    m.onBeforeCompile = function (s) {
      s.uniforms.uPs = { value: o.ps || .25 }; s.uniforms.uNt = P.U.night; s.uniforms.uSt = P.U.studio; s.uniforms.uSky = P.U.sky; s.uniforms.uRim = P.U.rim; s.uniforms.uPt = P.U.pat; s.uniforms.uSun = P.U.sunDir; s.uniforms.uSc = P.U.sunCol; s.uniforms.uHz = P.U.fogC; s.uniforms.uHit = o.hit || { value: 0 };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kd;varying vec2 vKd;varying vec2 vPu;varying vec3 vBp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKd=kd;vPu=uv;vBp=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSky,uSun,uSc,uHz;uniform float uRim,uHit,uPs,uNt,uSt;uniform sampler2D uPt;varying vec2 vKd;varying vec2 vPu;varying vec3 vBp;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gWin=0.;if(vKd.x>.5){vec4 pt=texture2D(uPt,vPu*uPs);'+
          'if(vKd.x>4.5&&vKd.x<5.5){vec2 wc=vPu*vec2(.42,.31),wf=fract(wc);float wm=smoothstep(.16,.2,wf.x)*smoothstep(.84,.8,wf.x)*smoothstep(.2,.24,wf.y)*smoothstep(.86,.82,wf.y);vec2 wi=floor(wc);float wh=fract(sin(dot(wi,vec2(12.98,78.23)))*43758.5);diffuseColor.rgb*=mix(.75+.5*pt.a,.16+.1*wh,wm);gWin=wm*step(.45,wh)*uNt;}'+
          'else{float pk=vKd.x<1.5?pt.r:vKd.x<2.5?pt.g:vKd.x<3.5?pt.b:vKd.x<4.5?pt.a:pt.r;'+
          'if(vKd.x>5.5){float m=vKd.x<6.5?smoothstep(.055,.065,abs(abs(vBp.x)-.12)):vKd.x<7.5?smoothstep(.49,.51,texture2D(uPt,vBp.zy*.35+vBp.x*.2).a):smoothstep(.2,.24,length(fract(vBp.xy*5.+vBp.z*2.)-.5));diffuseColor.rgb=mix(vec3(.82,.84,.86),diffuseColor.rgb,m);}'+
          'diffuseColor.rgb*=pk*2.;}}')
        .replace('#include <output_fragment>', 'vec3 vv=normalize(vViewPosition);float ndv=clamp(dot(vv,normal),0.,1.);float fr=pow(1.-ndv,3.);outgoingLight+=uSky*fr*uRim*(1.-vKd.y);if(vKd.y>.02){vec3 rf=reflect(-vv,normal);float up=dot(rf,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 ev=mix(vec3(.05,.05,.04),uHz*.8,smoothstep(-.3,.12,up));ev=mix(ev,uSky*.62,smoothstep(.12,.55,up));ev+=uSt*(smoothstep(.42,.47,up)*smoothstep(.72,.67,up)+smoothstep(.86,.9,up))*vec3(1.,.96,.88);float sp=pow(max(dot(rf,(viewMatrix*vec4(uSun,0.)).xyz),0.),40.);outgoingLight=mix(outgoingLight,diffuseColor.rgb*ev*1.35+outgoingLight*.3+uSc*sp*.9,vKd.y);}outgoingLight+=gWin*vec3(1.,.72,.34);outgoingLight=mix(outgoingLight,vec3(1.,.95,.8),uHit);\n#include <output_fragment>');
    };
    return m;
  }
  P.rim = rim;
  function patTex() { // R plechy s nitmi, G ryhovaný plech, B výstražné pruhy, A opotrebenie; 128 = bez zmeny
    var N = 512, d = new Uint8Array(N * N * 4), nz = P.makeNoise(31), r = P.rng(8), i, x, y, k, PL = [], id = new Int16Array(N * N), sc = new Float32Array(N * N);
    (function cut(x0, y0, w, h, dp) { if (dp > 0 && (w > 96 || h > 96)) { if (w > h) { var c = Math.round(w * r.pick([.5, .375, .625]) / 16) * 16; cut(x0, y0, c, h, dp - 1); cut(x0 + c, y0, w - c, h, dp - 1); } else { c = Math.round(h * r.pick([.5, .375, .625]) / 16) * 16; cut(x0, y0, w, c, dp - 1); cut(x0, y0 + c, w, h - c, dp - 1); } } else { PL.push([x0, y0, w, h, r()]); for (var yy = y0; yy < y0 + h; yy++) for (var xx = x0; xx < x0 + w; xx++) id[yy * N + xx] = PL.length - 1; } })(0, 0, N, N, 7);
    for (k = 0; k < 170; k++) { var a = r() * 6.28, l = 8 + r() * 46, sx = r() * N, sy = r() * N, s = (r() < .6 ? 1 : -1) * (10 + r() * 26); for (i = 0; i < l; i++) sc[((sy + Math.sin(a) * i) & 511) * N + ((sx + Math.cos(a) * i) & 511)] += s * (1 - i / l); }
    function pn(x, y, f) { var a = x / N, b = y / N; return (nz(a * f, b * f) * (1 - a) + nz((a - 1) * f, b * f) * a) * (1 - b) + (nz(a * f, (b - 1) * f) * (1 - a) + nz((a - 1) * f, (b - 1) * f) * a) * b; }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      i = (y * N + x) * 4; var n1 = pn(x, y, 12), n2 = pn(x, y, 60), n3 = pn(x, y, 4), q = PL[id[y * N + x]], bx = x - q[0], by = y - q[1], e = Math.min(bx, q[2] - bx, by, q[3] - by), v = 126 + (q[4] - .5) * 22 + n1 * 9 + n2 * 6 + sc[y * N + x] - (1 - Math.min(1, e / 16)) * 9;
      if (e < 1.6) v = 58; else if (e < 3.2) v += 26; var cx = Math.min(bx, q[2] - bx) - 11, cy = Math.min(by, q[3] - by) - 11, cr = Math.hypot(cx, cy); if (cr < 4.2) v = cx + cy < 0 ? 172 : 92; else if (cr < 5.4) v = 78; d[i] = P.clamp(v, 0, 255);
      var u = x & 31, w = y & 31, o = ((x >> 5) + (y >> 5)) & 1, p1 = o ? (u - 16) + (w - 16) : (u - 16) - (w - 16), p2 = o ? (u - 16) - (w - 16) : (u - 16) + (w - 16); v = 118 + n1 * 14 + n2 * 8 + sc[y * N + x] * .6; if (Math.abs(p1) < 5 - Math.abs(p2) * .12 && Math.abs(p2) < 20) v = p1 < 0 ? 176 : 142; else if (Math.abs(p1) < 7 && Math.abs(p2) < 20) v = 84; d[i + 1] = P.clamp(v, 0, 255);
      var hz = ((x + y) & 127) < 64; v = (hz ? 122 : 16) + n1 * (hz ? 22 : 6) + sc[y * N + x] * .7; if (n2 * .6 + n1 * .5 > .5) v = 70; d[i + 2] = P.clamp(v, 0, 255);
      d[i + 3] = P.clamp(126 + n3 * 26 + n1 * 18 + n2 * 14 + sc[y * N + x] * .5, 0, 255);
    }
    var t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  P.mat = {};
  P.initMats = function () {
    P.U.noise.value = noiseTex();
    P.U.pat = { value: patTex() }; P.mat.bot = rim(new T.MeshLambertMaterial({ vertexColors: true }), { ps: .9 }); P.mat.glass = new T.MeshPhongMaterial({ color: 0xa8d8f0, transparent: true, opacity: .28, shininess: 120, specular: 0xffffff, depthWrite: false }); P.mat.lava = lavaMat();
    P.mat.prop = rim(new T.MeshLambertMaterial({ vertexColors: true }));
    P.mat.fig = rim(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    P.mat.cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    P.mat.glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    P.mat.win = new T.MeshBasicMaterial({ vertexColors: true });
    P.mat.tree = new T.MeshLambertMaterial({ vertexColors: true });
    P.mat.water = waterMat();
    P.mat.shadow = new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, color: 0x0a1420, opacity: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  };
  /* hmla: blízko čisto, ďaleko splynie s obzorom; smerom k slnku teplejšia */
  T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif';
  T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogP=mvPosition.xyz;\n#endif';
  T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogP;uniform float fogDensity;\n#endif';
  T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\nfloat fgD=length(vFogP)*fogDensity;float fgF=1.-exp(-fgD*fgD*(.25+fgD));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fgF);\n#endif';

  function lavaMat() {
    return new T.ShaderMaterial({ uniforms: { n: P.U.noise, t: P.U.time, fc: P.U.fogC, dn: { value: .006 } }, toneMapped: false,
      vertexShader: 'varying vec3 w;varying float q;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;p=viewMatrix*p;q=length(p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec3 w;varying float q;uniform sampler2D n;uniform float t,dn;uniform vec3 fc;void main(){float a=texture2D(n,w.xz*.012+t*vec2(.004,.003)).b;float b=texture2D(n,w.xz*.037-t*.006+a*.2).b;float k=a*.6+b*.4;vec3 c=mix(vec3(1.,.72,.2),vec3(.95,.26,.03),smoothstep(.32,.45,k));c=mix(c,vec3(.13,.035,.02),smoothstep(.45,.56,k));float f=q*dn;gl_FragColor=vec4(mix(c,fc,1.-exp(-f*f)),1.);}' });
  }

  function waterMat() {
    var m = new T.MeshBasicMaterial({ color: 0xffffff }); P.U.deep = { value: new T.Color(.02, .09, .13) }; P.U.wave = { value: 1 }; P.U.cam = { value: new T.Vector3() }; // three.js neposiela cameraPosition do MeshBasicMaterial
    m.onBeforeCompile = function (s) {
      var U = P.U; s.uniforms.n_ = U.noise; s.uniforms.t_ = U.time; s.uniforms.sun_ = U.sunDir; s.uniforms.sc_ = U.sunCol; s.uniforms.sk_ = U.sky; s.uniforms.hz_ = U.fogC; s.uniforms.dp_ = U.deep; s.uniforms.wv_ = U.wave; s.uniforms.cam_ = U.cam;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform sampler2D n_;uniform float t_,wv_;uniform vec3 sun_,sc_,sk_,hz_,dp_,cam_;')
        .replace('#include <output_fragment>', [
          'vec3 V=cam_-vW;float d=length(V);V/=d;',
          'vec2 a=texture2D(n_,vW.xz*.011+t_*vec2(.012,.007)).xy-.5;vec2 b=texture2D(n_,vW.xz*.043-t_*vec2(.02,.031)).xy-.5;vec2 c=texture2D(n_,vW.xz*.0017+t_*.0015).xy-.5;',
          'float k=1./(1.+d*.0016);vec3 N=normalize(vec3((a.x+b.x*k)*.42*wv_+c.x*.12,1.,(a.y+b.y*k)*.42*wv_+c.y*.12));',
          'float fr=.03+.97*pow(1.-max(dot(V,N),0.),5.);fr=min(fr,.62);vec3 R=reflect(-V,N);',
          'vec3 sky=mix(hz_*hz_*vec3(.72,.85,.95),sk_,smoothstep(0.,.45,R.y));vec3 col=mix(dp_*(.7+.6*texture2D(n_,vW.xz*.0009).b),sky,fr);',
          'float sp=pow(max(dot(R,sun_),0.),220.);col+=sc_*sp*2.2+sc_*pow(max(dot(R,sun_),0.),18.)*.07;',
          'float fo=smoothstep(.72,.86,texture2D(n_,vW.xz*.02+t_*.01).b+(wv_-1.)*.09)*k;col+=vec3(.5)*fo*wv_*.5;',
          'outgoingLight=col;','#include <output_fragment>'].join('\n'));
    };
    return m;
  }
  function noiseTex() {
    var N = 256, d = new Uint8Array(N * N * 4), r = P.rng(77), h = new Float32Array(N * N), i, o, x, y;
    for (o = 0; o < 5; o++) { // dlaždicový šum
      var f = 8 << o, a = Math.pow(.55, o), g = new Float32Array(f * f); for (i = 0; i < f * f; i++) g[i] = r();
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var u = x / N * f, v = y / N * f, ix = u | 0, iy = v | 0, fx = u - ix, fy = v - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var x1 = (ix + 1) % f, y1 = (iy + 1) % f;
        h[y * N + x] += a * ((g[iy * f + ix] * (1 - fx) + g[iy * f + x1] * fx) * (1 - fy) + (g[y1 * f + ix] * (1 - fx) + g[y1 * f + x1] * fx) * fy);
      }
    }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      i = y * N + x; var dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
      d[i * 4] = P.clamp(128 + dx * 420, 0, 255); d[i * 4 + 1] = P.clamp(128 + dy * 420, 0, 255); d[i * 4 + 2] = P.clamp(h[i] / 2.1 * 255, 0, 255); d[i * 4 + 3] = r() * 255;
    }
    var t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  function blobTex() {
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
  }
  P.puffTex = function () {
    var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), r = P.rng(3);
    for (var i = 0; i < 46; i++) {
      var a = r() * 6.28, q = r() * 34, px = 64 + Math.cos(a) * q, py = 64 + Math.sin(a) * q, R = 12 + r() * 16, g = x.createRadialGradient(px, py - 3, 1, px, py, R);
      g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(225,235,250,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
    return new T.CanvasTexture(c);
  };

  /* ---------- obloha ---------- */
  P.makeSky = function () {
    var u = { top: { value: new T.Color() }, mid: { value: new T.Color() }, hor: { value: new T.Color() }, sun: P.U.sunDir, sunC: { value: new T.Color() }, noise: P.U.noise, time: P.U.time, cloud: { value: .5 }, stars: { value: 0 }, aur: { value: 0 }, aurC: { value: new T.Color(.2, 1, .6) }, sunS: { value: 1 } };
    var m = new T.ShaderMaterial({
      uniforms: u, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: [
        'varying vec3 d;uniform vec3 top,mid,hor,sun,sunC,aurC;uniform sampler2D noise;uniform float time,cloud,stars,aur,sunS;',
        'void main(){vec3 v=normalize(d);float y=v.y;',
        'vec3 c=mix(hor,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.15,.75,y));',
        'float s=max(dot(v,normalize(sun)),0.);',
        'if(y>.0){vec2 p=v.xz/(y+.18);',
        ' if(stars>0.){vec4 n=texture2D(noise,v.xz/(y+.6)*.9);float st=step(.9925,n.a)*smoothstep(.02,.25,y);c+=stars*st*(.55+.45*sin(time*2.+n.b*60.));}',
        ' if(aur>0.){float w=texture2D(noise,vec2(p.x*.05+time*.004,.3)).b;float b=texture2D(noise,vec2(p.x*.05+w*.25-time*.003,p.y*.012+.1)).b;float a=smoothstep(.45,.62,b)*(1.-smoothstep(.62,.8,b));float r=.6+.4*texture2D(noise,vec2(p.x*.9+w*3.,.5)).b;c+=aur*a*r*smoothstep(.04,.3,y)*(1.-smoothstep(.55,.95,y))*mix(aurC,vec3(.65,.25,1.),smoothstep(.2,.7,y));}',
        ' float n1=texture2D(noise,p*.055+time*.0011).b;float n2=texture2D(noise,p*.21-time*.0016).b;float q=n1*.72+n2*.28;',
        ' float k=smoothstep(.74-cloud*.42,.92-cloud*.3,q)*smoothstep(.02,.24,y);',
        ' vec3 cc=mix(hor*.97,vec3(1.)*max(max(hor.r,hor.g),hor.b),.45)+sunC*pow(s,6.)*.25;c=mix(c,cc,k*.85);}',
        'c+=sunC*(pow(s,900.)*1.6*sunS+pow(s,60.)*.28*sunS+pow(s,7.)*.17);',
        'gl_FragColor=vec4(c,1.);}'].join('\n')
    });
    var o = new T.Mesh(new T.SphereGeometry(10, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; o.userData.u = u; return o;
  };

  /* ---------- častice: dve sústavy (dym/voda a žiara) ---------- */
  P.Parts = function (n, add) {
    var g = new T.BufferGeometry(), pos = new Float32Array(n * 3), dat = new Float32Array(n * 2), col = new Float32Array(n * 3), L = [], i;
    for (i = 0; i < n; i++) L.push({ t: 0, l: 0 });
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('dat', new T.BufferAttribute(dat, 2)); g.setAttribute('col', new T.BufferAttribute(col, 3));
    var u = { tx: { value: P.puffTex() }, h: { value: 600 }, dens: { value: .0003 }, fc: P.U.fogC };
    var m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, toneMapped: false,
      vertexShader: 'attribute vec2 dat;attribute vec3 col;uniform float h;varying vec3 c;varying float a;varying float f;uniform float dens;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(dat.x*h/max(.5,-p.z),500.);c=col;a=dat.y;float q=length(p.xyz)*dens;f=1.-exp(-q*q*(.25+q));}',
      fragmentShader: 'uniform sampler2D tx;uniform vec3 fc;varying vec3 c;varying float a;varying float f;void main(){if(a<=.004)discard;vec4 t=texture2D(tx,gl_PointCoord);' + (add ? 'gl_FragColor=vec4(c*t.a*a*(1.-f),1.);' : 'gl_FragColor=vec4(mix(c*(.75+.25*t.r),fc,f),t.a*a);') + '}' });
    var o = this.o = new T.Points(g, m), h = 0; o.frustumCulled = false; o.renderOrder = add ? 6 : 5; this.u = u;
    this.add = function (x, y, z, vx, vy, vz, life, s0, s1, r, gg, b, al, grav, drag) { var p = L[h]; h = (h + 1) % n; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = life; p.t = life; p.s0 = s0; p.s1 = s1; p.r = r; p.g = gg; p.b = b; p.a = al; p.gr = grav || 0; p.dr = drag || 0; };
    this.clear = function () { for (var i = 0; i < n; i++) L[i].t = 0; };
    this.update = function (dt) {
      for (var i = 0; i < n; i++) { var p = L[i]; if (p.t <= 0) { if (dat[i * 2 + 1]) dat[i * 2 + 1] = 0; continue; } p.t -= dt; var k = 1 - Math.max(0, p.t) / p.l, e = Math.exp(-p.dr * dt); p.vx *= e; p.vz *= e; p.vy = p.vy * e - p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; dat[i * 2] = p.s0 + (p.s1 - p.s0) * k; dat[i * 2 + 1] = p.t > 0 ? p.a * Math.min(1, k * 8) * (1 - k * k) : 0; col[i * 3] = p.r; col[i * 3 + 1] = p.g; col[i * 3 + 2] = p.b; }
      g.attributes.position.needsUpdate = g.attributes.dat.needsUpdate = g.attributes.col.needsUpdate = true;
    };
  };
})();
