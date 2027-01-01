'use strict';
/* ===== Ochranár zvierat v2 – svet zo semienka: kopce, rieka, cesty, lesy, tráva, počasie ===== */
(function () {
  var T = THREE, C = P.clamp, sm = P.smooth, c_ = P.col, W = P.W, SEAS = W.SEAS;
  var N = 256, S = 3.75, HF = W.HF = 480, PN = 480, WL = W.WL = -.9; // bunky terénu, polovica mapy, maľovaná mapa 2 m/bod, hladina

  /* ---------- kraje ---------- g = farby zeme, gr = rastliny [podiel, obrázok, výška, rozptyl, šírka], gp = redšie miesta */
  var EU = [[.42, 10, .4, .5, 1.3], [.56, 12, .4, .4, 1.3], [.62, 13, .35, .35, 1.3]];
  var BIO = P.BIO = [
    { k: 'tatry', n: 'Tatry', eu: 1, amp: 19, mt: 980, g: [0x46602f, 0x5c723c], tr: ['smrek', 'smrek', 'smrek', 'breza'], fo: .5, stone: 0x93938f, dirt: 0x7a6248, gr: EU, ti: 0xffffff, gp: .4, amb: 'birdy' },
    { k: 'les', n: 'Bukový les', eu: 1, amp: 15, mt: 430, g: [0x44602c, 0x5a7038], tr: ['list', 'list', 'breza', 'list', 'smrek'], fo: .56, stone: 0x8c8a80, dirt: 0x6e5640, gr: [[.34, 10, .4, .4, 1.3], [.46, 6, .5, .5, 1.6], [.54, 12, .4, .3, 1.3]], ti: 0xffffff, gp: .4, amb: 'birdy' },
    { k: 'luhy', n: 'Lužný les', eu: 1, amp: 6, mt: 210, g: [0x526c34, 0x6e8444], tr: ['list', 'topol', 'breza', 'list'], fo: .32, stone: 0x9a968c, dirt: 0x80684c, gr: [[.5, 10, .5, .5, 1.3], [.62, 11, .8, .5, 1.6], [.72, 12, .5, .4, 1.3]], ti: 0xffffff, gp: .3, amb: 'crick', river: 1 },
    { k: 'savana', n: 'Savana', amp: 9, mt: 620, g: [0xa08c48, 0xb8a058], tr: ['akacia', 'akacia', 'akacia', 'baobab', 'mrtvy'], fo: .16, stone: 0xb09a7c, dirt: 0xa06a40, gr: [[.62, 0, .5, .55, 1.5], [.76, 10, .35, .3, 1.2], [.8, 15, .4, .3, 1.4]], ti: 0xfff0d0, gp: .1, amb: 'crick' },
    { k: 'dzungla', n: 'Džungľa', amp: 17, mt: 420, g: [0x34502a, 0x486436], tr: ['prales', 'prales', 'palma', 'prales', 'bambus'], fo: .66, stone: 0x7c8078, dirt: 0x6a4a34, gr: [[.3, 10, .4, .4, 1.3], [.46, 6, .7, .7, 1.8], [.6, 5, .8, .9, 1.7], [.65, 7, .9, .5, 1.5], [.75, 13, .5, .5, 1.4]], ti: 0xffffff, gp: .5, amb: 'birdy' },
    { k: 'mokrad', n: 'Mokrade', amp: 7, mt: 300, g: [0x56703a, 0x728444], tr: ['palma', 'akacia', 'list', 'palma'], fo: .3, stone: 0x9c9480, dirt: 0x7a5c40, gr: [[.45, 10, .45, .4, 1.3], [.68, 11, .8, .5, 1.6], [.72, 12, .5, .4, 1.3]], ti: 0xffffff, gp: .4, amb: 'crick', river: 1 },
    { k: 'pust', n: 'Polopúšť', amp: 13, mt: 520, g: [0xb87848, 0xc89058], tr: ['eufor', 'mrtvy', 'eufor', 'akacia'], fo: .1, stone: 0xb87850, dirt: 0xb0744a, dry: 1, gr: [[.13, 0, .3, .4, 1.3], [.18, 15, .4, .3, 1.4], [.19, 14, .5, .4, 1.2]], ti: 0xffe8c8, gp: .6, amb: 'crick' },
    { k: 'hory', n: 'Bambusové hory', amp: 24, mt: 950, g: [0x40602f, 0x566e3a], tr: ['bambus', 'bambus', 'smrek', 'bambus', 'list'], fo: .5, stone: 0x90908c, dirt: 0x6c5440, gr: [[.5, 10, .4, .4, 1.3], [.6, 6, .5, .5, 1.6], [.68, 12, .45, .4, 1.3]], ti: 0xffffff, gp: .4, amb: 'birdy' },
    { k: 'sever', n: 'Snežný sever', amp: 14, mt: 820, g: [0x66745a, 0x7c8460], tr: ['smrek', 'smrek', 'breza', 'smrek'], fo: .3, stone: 0x8c949c, dirt: 0x5c5448, snow: 1, gr: [[.2, 15, .3, .5, 1.3]], ti: 0xffffff, gp: .5 }
  ];

  var ctx = null, HG = new Float32Array((N + 1) * (N + 1)), pd = new Uint8Array(PN * PN * 4), nz1, nz2, R1 = {}, pads = [], rd = null;
  var U = W.U = { uPd: { value: null }, uG1: { value: new T.Color() }, uG2: { value: new T.Color() }, uDirt: { value: new T.Color() }, uRock: { value: new T.Color() }, uSnow: { value: 0 }, uWet: { value: 0 }, uMt: { value: 400 } };
  W.ctx = function () { return ctx; };
  /* os hlavnej cesty (x podľa z) a rieky (z podľa x) */
  function rx(z) { return W.flatRoad ? 0 : R1.a * Math.sin(z * .0085 + R1.p) * sm(0, 90, Math.abs(z)) + R1.b * Math.sin(z * .021 + R1.q) * sm(0, 60, Math.abs(z)); }
  function rz(x) { return R1.z + 34 * Math.sin(x * .009 + R1.s) + 13 * Math.sin(x * .023 + R1.t); }
  W.roadX = rx; W.riverZ = rz; W.rivD = function (x, z) { return rivD(x, z); };
  function rivD(x, z) { if (!R1.river) return 999; var d = (rz(x + 2) - rz(x - 2)) / 4; return Math.abs(z - rz(x)) / Math.sqrt(1 + d * d); }
  W.rivD = rivD;
  function base(x, z) {
    var B = BIO[ctx.bio], h = (nz1.fbm(x * .0046 + 3, z * .0046 + 7, 3) * 1.5 + .25) * B.amp, r = Math.hypot(x, z), k = sm(520, 1900, r);
    if (k > 0) { var m = nz2(x * .00105, z * .00105) * .5 + .5, q = 1 - Math.abs(nz2(x * .0031 + 9, z * .0031)); h += k * B.mt * (m * m * .9 + q * q * m * .75 + .05 * nz2.fbm(x * .011, z * .011, 2)); }
    var d = rivD(x, z); if (d < 95) { h = P.lerp(.7 + nz1(x * .05, z * .05) * .4, h, sm(13, 95, d)); h -= 3.4 * (1 - sm(5.5, 12, d)); }
    for (var i = 0; i < pads.length; i++) { var p = pads[i]; d = Math.hypot(x - p.x, z - p.z); if (d < p.r + p.f) { h = P.lerp(p.h, h, sm(p.r, p.r + p.f, d)); if (p.w) h -= 2.6 * (1 - sm(p.w * .55, p.w * 1.25, d + nz1(x * .09, z * .09) * 3)); } }
    return h;
  }
  W.H = function (x, z) {
    var u = (x + HF) / S, v = (z + HF) / S; if (u < 0 || v < 0 || u >= N || v >= N) return base(x, z);
    var i = u | 0, j = v | 0, fx = u - i, fz = v - j, k = j * (N + 1) + i, a = HG[k], b = HG[k + 1], c = HG[k + N + 1], d = HG[k + N + 2];
    return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  };
  W.nrm = function (x, z, o) { var e = 2, h = W.H(x, z); return (o || new T.Vector3()).set(h - W.H(x + e, z), e, h - W.H(x, z + e)).normalize(); };
  W.paint = function (x, z, c) { var i = Math.floor((x + HF) / 2), j = Math.floor((z + HF) / 2); return i < 0 || j < 0 || i >= PN || j >= PN ? 0 : pd[(j * PN + i) * 4 + (c || 0)] / 255; };
  function splat(x, z, r, val, ch, soft) { var a = Math.ceil(r / 2) + 1, ci = Math.round((x + HF) / 2), cj = Math.round((z + HF) / 2); for (var j = cj - a; j <= cj + a; j++) for (var i = ci - a; i <= ci + a; i++) { if (i < 1 || j < 1 || i >= PN - 1 || j >= PN - 1) continue; var d = Math.hypot(i * 2 + 1 - HF - x, j * 2 + 1 - HF - z), v = val * (1 - sm(r - (soft || 1.6), r + 1, d)) * 255, k = (j * PN + i) * 4 + ch; if (v > pd[k]) pd[k] = v; } }
  W.splat = splat;
  W.road = function (pts, w, v) { for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (var k = 0; k <= n; k++) splat(P.lerp(a[0], b[0], k / n), P.lerp(a[1], b[1], k / n), w, v, 0); } };
  function curve(a, b, bend, r) { var p = [], dx = b[0] - a[0], dz = b[1] - a[1], q = (r() - .5) * bend, w = (r() - .5) * bend * .5; for (var i = 0; i <= 14; i++) { var t = i / 14, o = Math.sin(t * Math.PI) * q + Math.sin(t * Math.PI * 2) * w; p.push([a[0] + dx * t - dz * o, a[1] + dz * t + dx * o]); } return p; }

  /* ---------- zem ---------- */
  var gmat = null, chunks = [], farM = null, CN = 8, CC = N / CN, IXF = null, IXH = null;
  function groundMat() {
    var m = new T.MeshLambertMaterial({ color: 0xffffff }); m.extensions = { derivatives: true };
    m.onBeforeCompile = function (s) {
      for (var u in U) s.uniforms[u] = U[u]; s.uniforms.nz = P.U.noise; s.uniforms.tm = P.U.time; s.uniforms.shd = P.U.shade; s.uniforms.uPt = P.U.pat;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNw=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vNw;uniform sampler2D nz,uPd,uPt;uniform vec3 uG1,uG2,uDirt,uRock;uniform float uSnow,uWet,tm,shd,uMt;')
        .replace('#include <color_fragment>', [
          'float dst=length(vViewPosition);float nr=smoothstep(150.,15.,dst);vec4 a1=texture2D(nz,vW.xz*.0037);vec4 a2=texture2D(nz,vW.xz*.027);vec4 a3=texture2D(nz,vW.xz*.19);vec4 a4=texture2D(nz,vW.xz*.9);',
          'vec2 pu=(vW.xz+480.)/960.;vec4 pn=texture2D(uPd,pu+(a3.xy-.5)*.0016)*step(abs(pu.x-.5),.5)*step(abs(pu.y-.5),.5);float ny=normalize(vNw).y;',
          'vec3 gr=mix(uG1,uG2,smoothstep(.3,.7,a1.b*.6+a2.b*.4));gr*=.72+.56*mix(.5,a3.b,.3+.7*nr);gr*=1.+(a4.b-.5)*.7*nr;vec3 col=gr;vec2 bmp=vec2(0.);float snw=1.;',
          'float fo=smoothstep(.25,.6,pn.g)*(1.-smoothstep(.75,.85,pn.g));col=mix(col,mix(uG1*.38,uDirt*.55,a2.b*.8)*(.7+.6*a3.b),fo*.8);',
          'float wh=smoothstep(.85,.95,pn.g);col=mix(col,vec3(.52,.36,.10)*(.7+.6*a3.b)*(1.+.25*sin(vW.x*2.6)*nr),wh);',
          'float st=smoothstep(.86,.72,ny+(a2.b-.5)*.12);col=mix(col,uRock*(.55+.8*a3.b)*(.8+.4*a2.b),st);bmp+=(a3.xy-.5)*1.6*st;snw=1.-.7*st;',
          'float rd=smoothstep(.12,.42,pn.r+(a3.b-.5)*.22);vec3 dc=uDirt*(.72+.55*a4.b)*(.85+.4*a2.b);dc=mix(dc,dc*.7,smoothstep(.2,.8,a3.b)*.5);col=mix(col,dc,rd*.92);bmp+=(a4.xy-.5)*.9*rd*nr;snw*=1.-.5*rd;',
          'float cb=smoothstep(.62,.8,pn.r);if(cb>0.){vec4 pt=texture2D(uPt,vW.xz*.42);col=mix(col,uRock*.8*pt.r*2.*(.8+.4*a2.b),cb);snw*=1.-.3*cb;}',
          'float bk=smoothstep(.9,-.2,vW.y)*step(.02,pn.a);col=mix(col,mix(vec3(.30,.24,.15),vec3(.12,.11,.08),smoothstep(-.6,-1.6,vW.y))*(.7+.6*a4.b),bk*pn.a);snw*=1.-bk;',
          'float far=smoothstep(520.,760.,length(vW.xz));float fm=far*smoothstep(uMt*.04,uMt*.2,vW.y);col=mix(col,mix(uG1*.36,uG2*.7,smoothstep(.42,.6,a2.b*.5+a1.b*.5)),max(fm,far*smoothstep(.5,.6,a1.b)*.75));',
          'float mth=smoothstep(uMt*.24,uMt*.55,vW.y+(a1.b-.5)*uMt*.3)*far;col=mix(col,mix(uRock*.35,uRock*.75,a2.b),mth*.9);col=mix(col,vec3(.8,.85,.93),smoothstep(uMt*.6,uMt*.78,vW.y+(a1.b-.5)*uMt*.35)*step(560.,uMt)*far);',
          'col=mix(col,vec3(.5,.56,.66)*(.8+.3*a3.b)*(.9+.2*a1.b),clamp(uSnow*snw*1.15-(1.-a3.b)*.22*step(snw,.97),0.,1.));col*=1.-uWet*.32;diffuseColor.rgb*=col;',
          'float cs=texture2D(nz,vW.xz*.0011+tm*.0022).b;float cloudS=1.-shd*smoothstep(.5,.66,cs);'].join('\n'))
        .replace('#include <normal_fragment_maps>', 'bmp+=(a2.xy-.5)*.35+(a3.xy-.5)*.35*nr;normal=normalize(normal+(viewMatrix*vec4(-bmp.x,0.,-bmp.y,0.)).xyz);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=cloudS;');
    };
    return m;
  }
  function mkGround() {
    gmat = groundMat(); var i, j, a, n = CC + 1, f = [], h = [];
    for (j = 0; j < CC; j++) for (i = 0; i < CC; i++) { a = j * n + i; f.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } for (j = 0; j < CC; j += 2) for (i = 0; i < CC; i += 2) { a = j * n + i; h.push(a, a + 2 * n, a + 2, a + 2, a + 2 * n, a + 2 * n + 2); }
    var sk = n * n; function side(s0, st, inv, ix, step) { for (var k = 0; k < CC; k += step) { var p = s0 + st * k, q = p + st * step, P2 = skv[p], Q2 = skv[q]; if (inv) ix.push(p, q, P2, q, Q2, P2); else ix.push(p, P2, q, q, P2, Q2); } }
    var skv = {}, sl = [], add = function (k) { if (skv[k] === undefined) { skv[k] = sk + sl.length; sl.push(k); } }; for (i = 0; i <= CC; i++) { add(i); add(CC * n + i); add(i * n); add(i * n + CC); }
    [[f, 1], [h, 2]].forEach(function (q) { side(0, 1, true, q[0], q[1]); side(CC * n, 1, false, q[0], q[1]); side(0, n, false, q[0], q[1]); side(CC, n, true, q[0], q[1]); });
    IXF = new T.Uint16BufferAttribute(f, 1); IXH = new T.Uint16BufferAttribute(h, 1); var tot = n * n + sl.length;
    for (j = 0; j < CN; j++) for (i = 0; i < CN; i++) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(tot * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(tot * 3), 3)); g.setIndex(IXF); var m = new T.Mesh(g, gmat); m.receiveShadow = true; m.renderOrder = -2; m.ci = i; m.cj = j; m.sl = sl; m.matrixAutoUpdate = false; chunks.push(m); W.scene.add(m); }
    /* ďaleká krajina s horami */
    var R = 34, A = 96, p = [], ix = [], k; for (k = 0; k <= R; k++) { var r = 400 * Math.pow(9.5, Math.pow(k / R, 1.15)); for (a = 0; a < A; a++) p.push(Math.cos(a / A * 6.28318) * r, 0, Math.sin(a / A * 6.28318) * r); }
    for (k = 0; k < R; k++) for (a = 0; a < A; a++) { var b = k * A, q = (a + 1) % A; ix.push(b + a, b + q, b + A + a, b + q, b + A + q, b + A + a); }
    g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); farM = new T.Mesh(g, gmat); farM.frustumCulled = false; farM.renderOrder = -3; W.scene.add(farM);
  }
  function fillGround() {
    var i, j, n = CC + 1, w = N + 1; for (j = 0; j <= N; j++) for (i = 0; i <= N; i++) HG[j * w + i] = base(i * S - HF, j * S - HF);
    chunks.forEach(function (m) {
      var P0 = m.geometry.attributes.position, N0 = m.geometry.attributes.normal, a = P0.array, b = N0.array, q = 0, oi = m.ci * CC, oj = m.cj * CC, mn = 1e9, mx = -1e9;
      function v(i, j, dy) { var gi = oi + i, gj = oj + j, k = gj * w + gi, h = HG[k], hx = (HG[gj * w + Math.min(N, gi + 1)] - HG[gj * w + Math.max(0, gi - 1)]) / (2 * S), hz = (HG[Math.min(N, gj + 1) * w + gi] - HG[Math.max(0, gj - 1) * w + gi]) / (2 * S), l = 1 / Math.sqrt(hx * hx + hz * hz + 1); a[q] = gi * S - HF; a[q + 1] = h - dy; a[q + 2] = gj * S - HF; b[q] = -hx * l; b[q + 1] = l; b[q + 2] = -hz * l; q += 3; if (h < mn) mn = h; if (h > mx) mx = h; }
      for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) v(i, j, 0); m.sl.forEach(function (k) { v(k % n, k / n | 0, m.ci % 7 && m.cj % 7 ? 2.5 : 14); });
      P0.needsUpdate = N0.needsUpdate = true; var cx = (oi + CC / 2) * S - HF, cz = (oj + CC / 2) * S - HF; m.cx = cx; m.cz = cz; m.geometry.boundingSphere = new T.Sphere(new T.Vector3(cx, (mn + mx) / 2, cz), Math.hypot(CC * S * .75, (mx - mn) / 2 + 8));
    });
    var F = farM.geometry.attributes.position; for (i = 0; i < F.count; i++) { var x = F.getX(i), z = F.getZ(i), e = Math.max(Math.abs(x), Math.abs(z)); F.setY(i, base(x, z) - (e < HF - 5 ? 14 : e < HF + 40 ? 1.2 : 0)); } F.needsUpdate = true; farM.geometry.computeVertexNormals();
  }

  /* ---------- tráva: dlaždice okolo kamery ---------- */
  var TS = 10, tf = null;
  function mkTuft() {
    var R = W.quality ? 6 : 4, K = W.quality ? 76 : 34, D = 2 * R + 1, n = D * D * K, g = new T.InstancedBufferGeometry(), p = [], u = [], ix = [];
    for (var k = 0; k < 2; k++) { var a = k * 1.57 + .4, c = Math.cos(a) * .5, d = Math.sin(a) * .5, b = k * 4; p.push(-c, 0, -d, c, 0, d, c, 1, d, -c, 1, -d); u.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    var A = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('ofs', A); g.setAttribute('typ', B); g.instanceCount = n;
    var un = { tx: { value: W.atlas }, tm: P.U.time, uE: { value: new T.Vector3() }, uR: { value: R * TS }, sunC: { value: new T.Color() }, amb: { value: new T.Color() }, fogColor: P.U.fogC, fogDensity: { value: .0006 }, uTint: { value: new T.Color(1, 1, 1) }, uSnow: U.uSnow };
    var m = new T.ShaderMaterial({ uniforms: un, side: T.DoubleSide, vertexShader: 'attribute vec4 ofs,typ;uniform vec3 uE;uniform float uR,tm;varying vec2 vU;varying float vF,vD,vH;void main(){float id=typ.x,h=typ.y;float d=distance(ofs.xz,uE.xz);float fd=1.-smoothstep(uR*.6,uR*.98,d);if(h*fd<.05){gl_Position=vec4(2.,2.,2.,0.);return;}float ro=ofs.w*6.28;mat2 R=mat2(cos(ro),sin(ro),-sin(ro),cos(ro));vec3 v=position;v.xz=R*v.xz*typ.z;v.y*=h*fd;float sw=sin(tm*1.7+ofs.x*.11+ofs.z*.07)*.6+sin(tm*3.1+ofs.x*.4+ofs.w*6.)*.4;v.x+=sw*.16*position.y*position.y*h;vec4 mv=viewMatrix*vec4(ofs.xyz+v,1.);gl_Position=projectionMatrix*mv;vD=length(mv.xyz);vU=vec2((id+uv.x*.96+.02)/16.,uv.y*.95);vH=uv.y;vF=typ.w;}',
      fragmentShader: 'uniform sampler2D tx;uniform vec3 sunC,amb,fogColor,uTint;uniform float fogDensity,uSnow;varying vec2 vU;varying float vF,vD,vH;void main(){vec4 t=texture2D(tx,vU);if(t.a<.42)discard;vec3 c=t.rgb*t.rgb*uTint*vF;c=mix(vec3(dot(c,vec3(.3,.58,.12))),c,.66)*.86;c=mix(c,vec3(.55,.6,.68),uSnow*.5*vH);c*=(sunC*.85+amb)*(.5+.6*vH);float g=vD*fogDensity;c=mix(c,fogColor,1.-exp(-g*g*(.25+g)));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
    var o = new T.Mesh(g, m); o.frustumCulled = false; o.u = un; tf = { R: R, K: K, D: D, A: A, B: B, own: {} }; return o;
  }
  /* vzdialenosť od brehu najbližšieho napájadla (záporná = vo vode) */
  W.wetD = function (x, z) { var m = 999; for (var i = 0; i < pads.length; i++) if (pads[i].w) m = Math.min(m, Math.hypot(x - pads[i].x, z - pads[i].z) - pads[i].w); return m; };
  W.keepN = 0; W.noGrass = []; // kruhy bez trávy {x,z,r}
  function grow(cx, cz) {
    var ci = Math.floor(cx / TS), cj = Math.floor(cz / TS), k = ci + ',' + cj; if (tf.last === k) return; tf.last = k; var a = tf.A.array, b = tf.B.array, D = tf.D, ch = false, B = BIO[ctx.bio];
    for (var j = cj - tf.R; j <= cj + tf.R; j++) for (var i = ci - tf.R; i <= ci + tf.R; i++) {
      var sl = ((j % D) + D) % D * D + ((i % D) + D) % D, key = i + ',' + j; if (tf.own[sl] === key) continue; tf.own[sl] = key; ch = true; var r = P.rng(P.hash(i * 73 + ctx.seed, j * 151 + 7)), q = sl * tf.K * 4;
      for (var n = 0; n < tf.K; n++, q += 4) {
        var x = (i + r()) * TS, z = (j + r()) * TS, e = r(), y = W.H(x, z), ro = W.paint(x, z, 0), co = W.paint(x, z, 1), id = 10, h = 0, w = 1.2; a[q + 3] = r();
        if (ro < .14 && y > WL + .35 && W.wetD(x, z) > 0) {
          var pt = nz1(x * .021 + 40, z * .021), e2 = e + (pt < 0 ? -pt * B.gp * .8 : 0); for (var gi = 0; gi < B.gr.length; gi++) { var gg = B.gr[gi]; if (e2 < gg[0]) { id = gg[1]; h = gg[2] + a[q + 3] * gg[3]; w = gg[4]; break; } } if (U.uSnow.value) { if (id === 12 || id === 13) id = 10; h *= .55; } else if (id === 12 && a[q + 3] > .35) id = 10; if (co > .3 && B.k !== 'dzungla' && B.k !== 'hory') h *= .6;
          if (y < .6 && h && a[q + 3] < .4 && !U.uSnow.value) { id = 11; h = 1.3; } // rákosie
        }
        if (h) for (var s = 0; s < W.noGrass.length; s++) { var g = W.noGrass[s]; if (Math.hypot(x - g.x, z - g.z) < g.r) { h = 0; break; } }
        a[q] = x; a[q + 1] = y - .03; a[q + 2] = z; b[q] = id; b[q + 1] = h; b[q + 2] = w; b[q + 3] = .84 + .3 * r();
      }
    }
    if (ch) { tf.A.needsUpdate = tf.B.needsUpdate = true; }
  }

  /* ---------- stromy a skaly ---------- */
  var trs = {}, TN = 420, TF = 1400, TL = [], rocks = null, RL = [];
  function setTrees(B, sea) {
    var need = B.tr.concat(['ker']), k; for (k in trs) ['a', 'b'].forEach(function (q) { W.scene.remove(trs[k][q]); trs[k][q].geometry.dispose(); trs[k][q].dispose(); }); trs = {};
    need.forEach(function (n) { if (trs[n]) return; var a = new T.InstancedMesh(W.treeGeo(n, sea, 0), P.mat.tree, TN), b = new T.InstancedMesh(W.treeGeo(n, sea, 1), P.mat.tree, TF); a.castShadow = true; a.frustumCulled = b.frustumCulled = false; a.count = b.count = 0; trs[n] = { a: a, b: b }; W.scene.add(a, b); });
    if (!rocks) { rocks = new T.InstancedMesh(P.rockGeo(5, 2), new T.MeshLambertMaterial({ color: 0xffffff }), 260); rocks.castShadow = rocks.receiveShadow = true; rocks.frustumCulled = false; W.scene.add(rocks); } rocks.material.color.copy(U.uRock.value).multiplyScalar(1.15);
  }
  function clear(x, z, m) { for (var i = 0; i < W.clear.length; i++) { var c = W.clear[i]; if (Math.hypot(x - c.x, z - c.z) < c.r + m) return false; } return true; }
  W.isClear = clear;
  function plant() {
    var B = BIO[ctx.bio], r = P.rng(ctx.seed * 13 + 5), st = 6.2; TL = []; RL = [];
    for (var z = -470; z < 470; z += st) for (var x = -470; x < 470; x += st) {
      var px = x + r() * st, pz = z + r() * st, e = r(), t = r(), f = nz2.fbm(px * .008 + 20, pz * .008, 2) * .5 + .5, thr = 1 - B.fo; if (W.paint(px, pz, 0) > .02 || rivD(px, pz) < 11 || !clear(px, pz, 2)) continue; var co = W.paint(px, pz, 1); if (co > .85) continue;
      if (f > thr) { if (e < .5) { TL.push({ t: e < .06 ? 'ker' : B.tr[t * B.tr.length | 0], x: px, z: pz, s: .8 + r() * .6, r: r() * 6.28 }); splat(px, pz, 5, .55, 1, 4); } } else if (e < .012 + (B.dry ? 0 : .012)) TL.push({ t: t < .35 ? 'ker' : B.tr[t * B.tr.length | 0], x: px, z: pz, s: .85 + r() * .7, r: r() * 6.28 }); else if (e > .992) RL.push({ x: px, z: pz, s: .4 + t * t * 1.9, r: r() * 6 });
    }
    TL.forEach(function (t) { t.y = W.H(t.x, t.z) - .12; });
  }
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3(), _y = new T.Vector3(0, 1, 0);
  /* vyrúbanie priechodu pozdĺž bodov */
  W.cut = function (pts, r) { function near(t) { for (var i = 0; i < pts.length; i++) if (Math.abs(pts[i][0] - t.x) < r && Math.abs(pts[i][1] - t.z) < r) return true; return false; } TL = TL.filter(function (t) { return t.keep || !near(t); }); RL = RL.filter(function (t) { return !near(t); }); W.lastK = ''; };
  W.clearAt = function (x, z, r) { TL = TL.filter(function (t) { return Math.hypot(t.x - x, t.z - z) > r; }); W.lastK = ''; };
  W.addTree = function (t, x, z, s, r) { if (!trs[t]) return; TL.push({ t: t, x: x, z: z, s: s || 1, r: r || 0, y: W.H(x, z) - .12, keep: 1 }); W.lastK = ''; };
  W.solids = []; W.statics = []; W.clear = [];
  W.stream = function (x, z, force) {
    var kk = Math.floor(x / 26) + '|' + Math.floor(z / 26); if (kk === W.lastK && !force) return; W.lastK = kk; var Q = W.quality, nr = Q ? 95 : 55, fr = Q ? 420 : 250, cn = {}, n, i; for (n in trs) cn[n] = [0, 0]; W.solids.length = 0;
    for (i = 0; i < TL.length; i++) { var t = TL[i], d = Math.hypot(t.x - x, t.z - z); if (d > fr || t.gone) continue; var o = trs[t.t], w = d < nr ? 0 : 1, c = cn[t.t]; if (w && t.t === 'ker' && d > 200) continue; if (w === 0 && c[0] >= TN) w = 1; if (c[w] >= (w ? TF : TN)) continue; _m.compose(_p.set(t.x, t.y, t.z), _q.setFromAxisAngle(_y, t.r), _s.setScalar(t.s)); (w ? o.b : o.a).setMatrixAt(c[w]++, _m); if (d < 90 && t.t !== 'ker') W.solids.push({ x: t.x, z: t.z, r: .5 * t.s }); }
    for (n in trs) { trs[n].a.count = cn[n][0]; trs[n].b.count = cn[n][1]; trs[n].a.instanceMatrix.needsUpdate = trs[n].b.instanceMatrix.needsUpdate = true; }
    var rc = 0; for (i = 0; i < RL.length && rc < 260; i++) { t = RL[i]; d = Math.hypot(t.x - x, t.z - z); if (d > 260) continue; _m.compose(_p.set(t.x, W.H(t.x, t.z) + t.s * .1, t.z), _q.setFromAxisAngle(_y, t.r), _s.set(t.s, t.s * .75, t.s * 1.1)); rocks.setMatrixAt(rc++, _m); if (d < 90 && t.s > .7) W.solids.push({ x: t.x, z: t.z, r: t.s * .95 }); } rocks.count = rc; rocks.instanceMatrix.needsUpdate = true;
    chunks.forEach(function (m) { var ix = Math.hypot(m.cx - x, m.cz - z) < (Q ? 260 : 150) ? IXF : IXH; if (m.geometry.index !== ix) m.geometry.setIndex(ix); });
    W.statics.forEach(function (s) { if (Math.abs(s.x - x) < 90 && Math.abs(s.z - z) < 90) W.solids.push(s); });
  };

  /* ---------- kraj: ctx {seed,bio,sea,snow,A,B,noRiver} – A je pri z=-330, B v strede (0,0), C pri z=330 ---------- */
  W.root = null;
  W.reset = function (c) {
    ctx = c; W.killRoot(); var B = BIO[c.bio], r = P.rng(c.seed * 7 + 1), se = SEAS[c.sea], i, dry = B.eu ? 1 : 0; nz1 = P.makeNoise(c.seed * 3 + 11); nz2 = P.makeNoise(c.seed * 5 + 23);
    R1 = { a: r.range(22, 58), b: r.range(4, 14), p: r() * 6, q: r() * 6, z: r.pick([-170, 165]), s: r() * 6, t: r() * 6, river: !!c.river || !c.noRiver && !B.dry && (!!B.river || r() < .45) }; pd.fill(0); pads = []; W.clear = []; W.statics = []; W.noGrass = [];
    U.uG1.value.copy(c_(B.g[0])).lerp(c_(se.t), se.k * dry); U.uG2.value.copy(c_(B.g[1])).lerp(c_(se.t), se.k * dry); U.uDirt.value.copy(c_(B.dirt)); U.uRock.value.copy(c_(B.stone)); U.uSnow.value = c.snow ? 1 : 0; U.uMt.value = B.mt;
    /* miesta */
    var Z = [-330, 0, 330], ty = [c.A || 'dedina', c.B || 'nic', c.C || 'dedina']; W.places = []; var PR = { stanica: [40, 5, 56], tabor: [26, 3.5, 50], dedina: [36, 3, 50], nic: [0, 0, 0] };
    ty.forEach(function (t, i) { if (t === 'nic') return; var q = PR[t], z = Z[i], x = rx(z), rr = q[0]; var p = { i: i, t: t, x: x, z: z, r: rr, h: q[1], f: q[2], yaw: i === 2 ? Math.PI : 0 }; W.places[i] = p; pads.push(p); W.clear.push({ x: x, z: z, r: rr }); });
    /* čistinky a napájadlo bokom od cesty */
    W.side = []; var sz = r() < .5 ? 1 : -1;[[-1, r.range(-150, -80), 'cistina'], [1, r.range(40, 100), 'napaj'], [-1, r.range(150, 215), 'cistina']].forEach(function (q, i) { var z = q[1], x = rx(z) + q[0] * sz * r.range(140, 215); if (R1.river) for (var k = 0; k < 9 && rivD(x, z) < 64; k++) z += z > rz(x) ? 16 : -16; if (Math.abs(x - rx(z)) < 90) x = rx(z) + q[0] * sz * 110; var wt = q[2] === 'napaj' ? r.range(13, 18) : 0, p = { t: q[2], x: x, z: z, r: wt ? 30 : 17, h: wt ? 1.6 : 2 + nz1(x * .01, z * .01) * B.amp * .5, f: 40, w: wt, side: 1, yaw: Math.atan2(rx(z) - x, .01) }; W.side.push(p); pads.push(p); W.clear.push({ x: x, z: z, r: wt ? wt + 7 : 17 }); });
    /* cesty */
    var m = []; for (i = -470; i <= 470; i += 6) m.push([rx(i), i]); W.road(m, 3.6, .55); var np = W.side[1]; if (!c.home) W.road(curve([rx(np.z * .8), np.z * .8], [np.x + (rx(np.z) > np.x ? 1 : -1) * (np.w + 7), np.z], .3, r), 2.4, .5); splat(np.x, np.z, np.w * 1.35, 1, 3, 6);
    if (R1.river) { for (i = -478; i < 478; i += 3) { splat(i, rz(i), 13, 1, 3, 8); } }
    /* most */
    W.bridge = null; if (R1.river) { var bz = R1.z; for (i = 0; i < 12; i++) bz = rz(rx(bz)); W.bridge = { x: rx(bz), z: bz, yaw: Math.atan2(rx(bz + 3) - rx(bz - 3), 6), h: 1.1, L: 14, w: 3.4 }; }
    fillGround(); setTrees(B, c.sea); plant(); if (P.B) P.B.region(c, P.rng(c.seed * 17 + 3));
    U.uPd.value.needsUpdate = true; river(); if (tf) { tf.own = {}; tf.last = ''; } W.lastK = ''; if (P.PA) { P.PA.clear(); P.PG.clear(); }
  };
  W.repaint = function () { U.uPd.value.needsUpdate = true; tf.own = {}; tf.last = ''; };
  W.killRoot = function () { if (W.root) { W.scene.remove(W.root); W.root.traverse(function (o) { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); } W.root = new T.Group(); W.scene.add(W.root); W.spin = []; W.smoke = []; W.flags = []; };
  /* výška povrchu vrátane mosta */
  W.floor = function (x, z) { var h = W.H(x, z), b = W.bridge; if (b) { var dx = x - b.x, dz = z - b.z, s = Math.sin(b.yaw), c = Math.cos(b.yaw), l = dx * s + dz * c, w = dx * c - dz * s; if (Math.abs(w) < b.w && Math.abs(l) < b.L) h = Math.max(h, b.h + 1.1 * (1 - l * l / (b.L * b.L)) - .25); } return h; };
  var wat = null, ponds = [];
  function river() { if (wat) { W.scene.remove(wat); wat.geometry.dispose(); wat = null; } ponds.forEach(function (m) { W.scene.remove(m); m.geometry.dispose(); }); ponds = pads.filter(function (p) { return p.w; }).map(function (p) { var m = new T.Mesh(new T.CircleGeometry(p.w * 1.35, 30).rotateX(-Math.PI / 2), P.mat.water); m.position.set(p.x, p.h - .75, p.z); W.scene.add(m); return m; }); if (!R1.river) return; var p = [], ix = [], n = 0; for (var x = -500; x <= 500; x += 8, n++) { p.push(x, WL, rz(x) - 14, x, WL, rz(x) + 14); if (n) { var a = n * 2; ix.push(a - 2, a - 1, a, a, a - 1, a + 1); } } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); wat = new T.Mesh(g, P.mat.water); W.scene.add(wat); }

  /* povodeň: voda vystúpi z koryta */
  W.flood = function (y) { var p = [], ix = [], n = 0, x; for (x = -500; x <= 500; x += 10, n++) { p.push(x, y, rz(x) - 95, x, y, rz(x) + 95); if (n) { var a = n * 2; ix.push(a - 2, a - 1, a, a, a - 1, a + 1); } } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); var m = new T.Mesh(g, P.mat.water); m.frustumCulled = false; W.root.add(m); return m; };

  /* ---------- počasie ---------- */
  var TOD = {
    den: { top: 0x2766b4, mid: 0x5f9cd8, hor: 0xc4dbea, sun: 0xfff0d8, si: 1.75, amb: 0xa8c4e4, gr: 0x7a7458, ai: .74, el: .85, st: 0 },
    rano: { top: 0x3f6cae, mid: 0x9fb4d0, hor: 0xf6d3b0, sun: 0xffcf98, si: 1.9, amb: 0xb4bcd8, gr: 0x7a6650, ai: .8, el: .32, st: 0 },
    vecer: { top: 0x32406e, mid: 0xa26a78, hor: 0xf2b88a, sun: 0xffb67c, si: 2.1, amb: 0x9c90b8, gr: 0x6a5048, ai: .92, el: .24, st: .15 },
    noc: { top: 0x050a1c, mid: 0x0d1936, hor: 0x1e3050, sun: 0x9db8ee, si: .5, amb: 0x4a64a0, gr: 0x1c2434, ai: .5, el: .7, st: 1 }
  };
  W.env = function (tod, wx) { // jasno, oblacno, dazd, burka, hmla, sneh
    if (tod !== 'noc' && /dazd|burka|hmla|sneh/.test(wx)) tod = 'den'; var E = TOD[tod], gray = { jasno: 0, oblacno: .3, dazd: .75, burka: .92, hmla: .7, sneh: .7 }[wx] || 0, dk = { dazd: .72, burka: .5, hmla: .95, sneh: .95 }[wx] || 1, u = W.sky.userData.u; W.tod = tod; W.wx = wx;
    function c(h, gc) { var a = new T.Color(h), l = a.r * .3 + a.g * .55 + a.b * .15, g = new T.Color(l * .96 * dk, l * dk, l * 1.05 * dk); return a.lerp(g, gray * gc); }
    var hor = c(E.hor, 1); u.top.value.copy(c(E.top, 1)).lerp(hor, gray * .55); u.mid.value.copy(c(E.mid, 1)).lerp(hor, gray * .7); u.hor.value.copy(hor); u.sunC.value.set(E.sun).multiplyScalar(1 - gray); u.stars.value = E.st * (1 - gray); u.cloud.value = wx === 'jasno' ? .45 : 1; u.sunS.value = tod === 'noc' ? .4 : 1;
    P.U.fogC.value.copy(c_(hor.getHex())); W.scene.fog.color.copy(P.U.fogC.value); var R = 2900 * ({ hmla: .055, dazd: .4, burka: .4, sneh: .2 }[wx] || 1), dn = 1.18 / R; W.scene.fog.density = dn; W.tuft.u.fogDensity.value = P.PA.u.dens.value = P.PG.u.dens.value = dn;
    var az = 2.3; P.U.sunDir.value.set(Math.sin(az) * Math.cos(E.el), Math.sin(E.el), Math.cos(az) * Math.cos(E.el)); P.U.sunCol.value.copy(c_(E.sun)).multiplyScalar((1 - gray) * (tod === 'noc' ? .3 : 1)); P.U.sky.value.copy(c_(E.mid)).multiplyScalar(dk); P.U.rim.value = tod === 'noc' ? .08 : .22;
    W.sun.color.copy(c_(E.sun)); W.sun.intensity = E.si * (1 - gray * .82); W.hemi.color.copy(c_(E.amb)); W.hemi.groundColor.copy(c_(E.gr)); W.hemi.intensity = E.ai * (1 + gray * .5) * (wx === 'burka' ? .75 : 1); W.hemi0 = W.hemi.intensity;
    W.dark = tod === 'noc' ? 1 : tod === 'vecer' ? .35 : wx === 'burka' ? .5 : 0; P.U.shade.value = gray > .5 ? 0 : wx === 'oblacno' ? .5 : .3; P.mat.win.color.copy(W.dark > .3 ? c_(0xffc070) : c_(0x31465c)).multiplyScalar(W.dark > .3 ? 1.1 : 1); P.U.wave.value = wx === 'burka' ? 1.6 : .8; W.rainOn = wx === 'dazd' || wx === 'burka' ? 1 : wx === 'sneh' ? 2 : 0; var M = W.rain.material; M.opacity = W.rainOn === 2 ? .85 : .34; W.rain.visible = !!W.rainOn; W.boltT = 3; U.uWet.value = W.rainOn === 1 ? 1 : 0;
    var t = W.tuft.u; t.sunC.value.copy(W.sun.color).multiplyScalar(W.sun.intensity * .5); var bi = BIO[ctx ? ctx.bio : 0]; t.uTint.value.copy(c_(bi.eu && ctx && ctx.sea === 2 ? 0xffd8a0 : bi.ti)); t.amb.value.copy(W.hemi.color).multiplyScalar(W.hemi.intensity * .62); W.torch.intensity = W.dark * 1.6;
  };
  function mkRain() { var n = 700, p = new Float32Array(n * 6), r = P.rng(2); for (var i = 0; i < n; i++) { p[i * 6] = p[i * 6 + 3] = (r() - .5) * 60; p[i * 6 + 1] = (r() - .5) * 40; p[i * 6 + 4] = p[i * 6 + 1] + 1; p[i * 6 + 2] = p[i * 6 + 5] = (r() - .5) * 60; } var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); var o = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xdfe8f4, transparent: true, opacity: .35, fog: false, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 7; return o; }
  var bolt = null, flash = 0;
  W.bolt = function (x, y, z) {
    var p = [], r = Math.random, bx = x, bz = z, g = 0, n = 12, L1 = [[x, y, z]]; for (var i = 1; i <= n; i++) { bx += (r() - .5) * 40; bz += (r() - .5) * 40; L1.push([bx, y + (g - y) * i / n, bz]); }
    for (i = 0; i < n; i++) for (var k = -1; k <= 1; k++) p.push(L1[i][0] + k * 1.2, L1[i][1], L1[i][2], L1[i + 1][0] + k * 1.2, L1[i + 1][1], L1[i + 1][2]);
    if (bolt) { W.scene.remove(bolt); bolt.geometry.dispose(); } var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(p, 3)); bolt = new T.LineSegments(ge, new T.LineBasicMaterial({ color: 0xf2f0ff, fog: false, transparent: true })); bolt.frustumCulled = false; bolt.t = .35; W.scene.add(bolt); flash = 1;
    var d = Math.hypot(x - P.cam.position.x, z - P.cam.position.z); setTimeout(function () { P.A.thunder(C(1.1 - d / 2200, .2, .9)); }, Math.min(1800, d));
  };

  W.setQuality = function () { if (W.tuft) { W.scene.remove(W.tuft); W.tuft.geometry.dispose(); } W.tuft = mkTuft(); W.scene.add(W.tuft); if (W.tod) W.env(W.tod, W.wx); W.lastK = ''; };
  W.init = function (scene) {
    W.scene = scene; scene.fog = new T.FogExp2(0xffffff, .0003); W.atlas = W.mkAtlas(); P.mat.tree.map = P.leafTex(); P.mat.tree.alphaTest = .4; P.mat.tree.side = T.DoubleSide; P.mat.tree.onBeforeCompile = function (s) { s.uniforms.uNz = P.U.noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTp=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNz;varying vec3 vTp;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <output_fragment>', 'outgoingLight+=diffuseColor.rgb*.12*uSkT;\n#include <output_fragment>').replace('varying vec3 vTp;', 'varying vec3 vTp;uniform vec3 uSkT;'); s.uniforms.uSkT = P.U.sky; s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nfloat nd=length(vViewPosition);diffuseColor.rgb*=.34+1.28*texture2D(uNz,vec2(vTp.x+vTp.z*.7,vTp.y+vTp.z*.35)*.16).b*(.6+.8*texture2D(uNz,vec2(vTp.x-vTp.z*.6,vTp.y)*.55).b);if(nd<7.&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.98,78.2)))*437.)>(nd-3.)/4.)discard;'); };
    var t = new T.DataTexture(pd, PN, PN, T.RGBAFormat); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; U.uPd.value = t; W.sky = P.makeSky(); scene.add(W.sky); mkGround();
    W.sun = new T.DirectionalLight(0xffffff, 2); scene.add(W.sun, W.sun.target); W.hemi = new T.HemisphereLight(0xffffff, 0x888888, .7); scene.add(W.hemi); W.torch = new T.PointLight(0xffa850, 0, 34, 1.6); scene.add(W.torch);
    var c = W.sun.shadow.camera; W.shR = 46; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 10; c.far = 420; W.sun.shadow.mapSize.set(2048, 2048); W.sun.shadow.bias = -.0006; W.sun.shadow.normalBias = .09;
    P.PA = new P.Parts(520, false); P.PG = new P.Parts(260, true); scene.add(P.PA.o, P.PG.o); W.rain = mkRain(); scene.add(W.rain); W.setQuality();
  };
  W.shadowR = function (r) { if (W.shR === r) return; W.shR = r; var c = W.sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); W.sun.shadow.normalBias = r * .002; };
  W.update = function (dt, cam, focus, fw) { // fw = smer jazdy {x,z}
    P.U.time.value += dt; var p = cam.position, t = P.U.time.value; P.U.cam.value.copy(p); W.sky.position.copy(p);
    var q = 1.5; W.sun.target.position.set(Math.round(focus.x / q) * q, focus.y, Math.round(focus.z / q) * q); W.sun.position.copy(W.sun.target.position).addScaledVector(P.U.sunDir.value, 200); P.PA.update(dt); P.PG.update(dt);
    var vx = focus.x - p.x, vz = focus.z - p.z, l = Math.hypot(vx, vz) || 1, R = tf.R * TS * .5, k = Math.min(R, l + 12); grow(p.x + vx / l * k, p.z + vz / l * k); W.tuft.u.uE.value.set(p.x + vx / l * k, 0, p.z + vz / l * k);
    if (W.rainOn) { var ar = W.rain.geometry.attributes.position.array, v = W.rainOn === 2 ? 5 : 30, ln = W.rainOn === 2 ? .12 : 1.5; W.rain.position.copy(p); var rx = -fw.x + (W.rainOn === 2 ? 2 : 4), ry = -v, rz = -fw.z; for (var i = 0; i < ar.length; i += 6) { var x = ar[i] + rx * dt, y = ar[i + 1] + ry * dt, z = ar[i + 2] + rz * dt; x = ((x + 30) % 60 + 60) % 60 - 30; y = ((y + 20) % 40 + 40) % 40 - 20; z = ((z + 30) % 60 + 60) % 60 - 30; ar[i] = x; ar[i + 1] = y; ar[i + 2] = z; ar[i + 3] = x - rx * .022 * ln; ar[i + 4] = y - ry * .022 * ln + (W.rainOn === 2 ? .08 : 0); ar[i + 5] = z - rz * .022 * ln; } W.rain.geometry.attributes.position.needsUpdate = true; }
    if (W.wx === 'burka' && (W.boltT -= dt) < 0) { W.boltT = 4 + Math.random() * 7; var A = Math.random() * 6.28, D = 500 + Math.random() * 1200; W.bolt(p.x + Math.cos(A) * D, 380, p.z + Math.sin(A) * D); }
    if (flash > 0) flash = Math.max(0, flash - dt * 3.2); W.hemi.intensity = W.hemi0 * (1 + flash * 2.2); if (bolt) { bolt.t -= dt; bolt.material.opacity = Math.random() < .3 ? .4 : 1; if (bolt.t < 0) { W.scene.remove(bolt); bolt.geometry.dispose(); bolt = null; } }
    W.spin.forEach(function (s) { s[0].rotation[s[1]] += s[2] * dt; }); W.smoke.forEach(function (s) { if (Math.random() < dt * (s.wat ? 26 : s.fire ? 9 : 2.4) && Math.hypot(s.x - p.x, s.z - p.z) < 220) { if (s.wat) { for (var q = 0; q < 2; q++) { var an = Math.random() * 6.28; P.PA.add(s.x, s.y - .2, s.z, Math.cos(an) * .9, 2.2, Math.sin(an) * .9, 1, .16, .1, .8, .92, 1, .7, 7); } } else if (s.fire) { P.PG.add(s.x + (Math.random() - .5) * .3 * s.fire, s.y, s.z + (Math.random() - .5) * .3 * s.fire, 0, 1.4, 0, .6, .7 * s.fire, .15, 1, .5, .12, .8); if (Math.random() < .25) P.PA.add(s.x, s.y + .5, s.z, .4, 1.6, 0, 3, .4, 2, .3, .3, .32, .3); } else P.PA.add(s.x, s.y, s.z, .7, 1.5, 0, 5, .5, 3, .75, .75, .78, .32); } });
    W.flags.forEach(function (f, i) { f.rotation.y = f.y0 + Math.sin(t * 2.1 + i) * .22; f.scale.x = 1 + .06 * Math.sin(t * 5 + i * 2); });
  };
})();
