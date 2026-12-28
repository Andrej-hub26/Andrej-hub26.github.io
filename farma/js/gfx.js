'use strict';
/* ===== Veľká farma – grafické nástroje: stavanie tvarov, textúry, obloha ===== */
(function () {
  var T = THREE;
  P.col = function (hex) { return new T.Color(hex).convertSRGBToLinear(); };
  P.U = { time: { value: 0 }, noise: { value: null }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color(1, 1, 1) }, sky: { value: new T.Color(.5, .7, 1) }, fogC: { value: new T.Color(1, 1, 1) }, rim: { value: .35 }, shade: { value: .3 } };

  /* zlučovač tvarov do jednej geometrie s farbami vrcholov */
  P.Builder = function () { this.p = []; this.n = []; this.c = []; this.i = []; this.v = 0; };
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _t = new T.Vector3(), _v = new T.Vector3(), _nm = new T.Matrix3();
  P.Builder.prototype.add = function (g, color, x, y, z, rx, ry, rz, sx, sy, sz, snow) {
    if (sx === undefined || sx === null) sx = 1; if (sy === undefined || sy === null) sy = sx; if (sz === undefined || sz === null) sz = sx;
    _m.compose(_t.set(x || 0, y || 0, z || 0), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), _s.set(sx, sy, sz)); _nm.getNormalMatrix(_m);
    var PO = g.attributes.position, N = g.attributes.normal, c = color.isColor ? color : P.col(color), w = P.SNOWC, n = PO.count, k;
    for (k = 0; k < n; k++) {
      _v.fromBufferAttribute(PO, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      var a = snow ? P.smooth(snow - .15, snow + .1, _v.y) : 0;
      this.c.push(c.r + (w.r - c.r) * a, c.g + (w.g - c.g) * a, c.b + (w.b - c.b) * a);
    }
    if (g.index) for (k = 0; k < g.index.count; k++) this.i.push(g.index.getX(k) + this.v); else for (k = 0; k < n; k++) this.i.push(k + this.v);
    this.v += n; return this;
  };
  P.Builder.prototype.build = function () {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  };
  P.SNOWC = P.col(0xf2f6fc);
  P.G = { // základné tvary na opakované použitie
    box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(1, 14, 10), sphL: new T.SphereGeometry(1, 8, 6), sphH: new T.SphereGeometry(1, 22, 16),
    cyl: new T.CylinderGeometry(1, 1, 1, 10), cone: new T.ConeGeometry(1, 1, 10), cyl6: new T.CylinderGeometry(1, 1, 1, 6), tor: new T.TorusGeometry(1, .2, 8, 18),
    cap: new T.CapsuleGeometry(1, 1, 4, 10), ico: new T.IcosahedronGeometry(1, 1), ico0: new T.IcosahedronGeometry(1, 0)
  };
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
  function rim(m) {
    m.onBeforeCompile = function (s) {
      s.uniforms.uSky = P.U.sky; s.uniforms.uRim = P.U.rim;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSky;uniform float uRim;')
        .replace('#include <output_fragment>', 'float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=uSky*fr*uRim;\n#include <output_fragment>');
    };
    return m;
  }
  P.mat = {};
  P.initMats = function () {
    P.U.noise.value = noiseTex();
    P.mat.prop = rim(new T.MeshLambertMaterial({ vertexColors: true }));
    P.mat.paint = rim(new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x555555, side: T.DoubleSide }));
    P.mat.glass = new T.MeshPhongMaterial({ color: 0x1a2a3a, shininess: 140, specular: 0xffffff, transparent: true, opacity: .62, side: T.DoubleSide });
    P.mat.glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    P.mat.win = new T.MeshBasicMaterial({ vertexColors: true });
    P.mat.gls = new T.MeshLambertMaterial({ color: 0xcfe8f4, transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide });
    P.mat.tree = new T.MeshLambertMaterial({ vertexColors: true });
    P.mat.water = waterMat();
    P.mat.shadow = new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, color: 0x0a1420, opacity: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  };
  /* hmla: blízko čisto, ďaleko splynie s obzorom; smerom k slnku teplejšia */
  T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif';
  T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogP=mvPosition.xyz;\n#endif';
  T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogP;uniform float fogDensity;\n#endif';
  T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\nfloat fgD=length(vFogP)*fogDensity;float fgF=1.-exp(-fgD*fgD*(.25+fgD));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fgF);\n#endif';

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
