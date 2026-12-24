'use strict';
/* ===== Biely štít – grafické nástroje: stavanie tvarov, textúry, snehový materiál, obloha ===== */
(function () {
  var T = THREE;
  Z.col = function (hex) { return new T.Color(hex).convertSRGBToLinear(); };
  Z.U = { time: { value: 0 }, noise: { value: null }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color(1, 1, 1) }, sky: { value: new T.Color(.5, .7, 1) }, fogC: { value: new T.Color(1, 1, 1) }, rim: { value: .35 } };

  /* zlučovač tvarov do jednej geometrie s farbami vrcholov */
  Z.Builder = function () { this.p = []; this.n = []; this.c = []; this.i = []; this.v = 0; };
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _t = new T.Vector3(), _v = new T.Vector3(), _nm = new T.Matrix3();
  Z.Builder.prototype.add = function (g, color, x, y, z, rx, ry, rz, sx, sy, sz, snow) {
    if (sx === undefined || sx === null) sx = 1; if (sy === undefined || sy === null) sy = sx; if (sz === undefined || sz === null) sz = sx;
    _m.compose(_t.set(x || 0, y || 0, z || 0), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), _s.set(sx, sy, sz)); _nm.getNormalMatrix(_m);
    var P = g.attributes.position, N = g.attributes.normal, c = color.isColor ? color : Z.col(color), w = Z.SNOWC, n = P.count, k;
    for (k = 0; k < n; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      var a = snow ? Z.smooth(snow - .15, snow + .1, _v.y) : 0;
      this.c.push(c.r + (w.r - c.r) * a, c.g + (w.g - c.g) * a, c.b + (w.b - c.b) * a);
    }
    if (g.index) for (k = 0; k < g.index.count; k++) this.i.push(g.index.getX(k) + this.v); else for (k = 0; k < n; k++) this.i.push(k + this.v);
    this.v += n; return this;
  };
  Z.Builder.prototype.build = function () {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  };
  Z.SNOWC = Z.col(0xf2f6fc);
  Z.G = { // základné tvary na opakované použitie
    box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(1, 14, 10), sphL: new T.SphereGeometry(1, 8, 6), sphH: new T.SphereGeometry(1, 22, 16),
    cyl: new T.CylinderGeometry(1, 1, 1, 10), cone: new T.ConeGeometry(1, 1, 10), cyl6: new T.CylinderGeometry(1, 1, 1, 6), tor: new T.TorusGeometry(1, .2, 8, 18),
    cap: new T.CapsuleGeometry(1, 1, 4, 10), ico: new T.IcosahedronGeometry(1, 1)
  };
  Z.capsule = function (r, l) { return new T.CapsuleGeometry(r, l, 4, 10); };
  /* skala: zdeformovaná guľa */
  Z.rockGeo = function (seed, det) {
    var g = new T.IcosahedronGeometry(1, det || 2), n = Z.makeNoise(seed), p = g.attributes.position, v = new T.Vector3();
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var k = 1 + .45 * n(v.x * 1.6 + 5 + v.y, v.z * 1.6 + 9 - v.y) + .2 * n(v.x * 4 + v.y * 3, v.z * 4); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return smoothN(g);
  };
  function smoothN(g) { // spoločné normály v rovnakých bodoch = hladký povrch
    var p = g.attributes.position, n = g.attributes.normal, m = {}, i, k; for (i = 0; i < p.count; i++) { k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); (m[k] = m[k] || []).push(i); }
    for (k in m) { var x = 0, y = 0, z = 0; m[k].forEach(function (i) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); }); var l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); m[k].forEach(function (i) { n.setXYZ(i, x * l, y * l, z * l); }); } return g;
  }

  /* ---------- materiály ---------- */
  function rim(m) {
    m.onBeforeCompile = function (s) {
      s.uniforms.uSky = Z.U.sky; s.uniforms.uRim = Z.U.rim;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSky;uniform float uRim;')
        .replace('#include <output_fragment>', 'float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=uSky*fr*uRim;\n#include <output_fragment>');
    };
    return m;
  }
  Z.mat = {};
  Z.initMats = function () {
    Z.U.noise.value = noiseTex();
    Z.mat.prop = rim(new T.MeshLambertMaterial({ vertexColors: true }));
    Z.mat.propInst = rim(new T.MeshLambertMaterial({ vertexColors: true })); // inštancie môžu mať vlastnú farbu
    Z.mat.ice = new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x9fd0ff, transparent: true, opacity: .86 });
    Z.mat.glow = new T.MeshBasicMaterial({ vertexColors: true });
    Z.mat.snow = snowMat();
    Z.mat.shadow = new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, color: 0x1c3560, opacity: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  };
  function noiseTex() {
    var N = 256, d = new Uint8Array(N * N * 4), r = Z.rng(77), h = new Float32Array(N * N), i, o, x, y;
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
      d[i * 4] = Z.clamp(128 + dx * 420, 0, 255); d[i * 4 + 1] = Z.clamp(128 + dy * 420, 0, 255); d[i * 4 + 2] = Z.clamp(h[i] / 2.1 * 255, 0, 255); d[i * 4 + 3] = r() * 255;
    }
    var t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  function blobTex() {
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
  }
  Z.puffTex = function () {
    var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), r = Z.rng(3);
    for (var i = 0; i < 46; i++) {
      var a = r() * 6.28, q = r() * 34, px = 64 + Math.cos(a) * q, py = 64 + Math.sin(a) * q, R = 12 + r() * 16, g = x.createRadialGradient(px, py - 3, 1, px, py, R);
      g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(225,235,250,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
    return new T.CanvasTexture(c);
  };

  /* sneh: Lambert + zrno, upravené pásy z ratraku, trblietanie, ľad s odleskom */
  function snowMat() {
    var m = new T.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = function (s) {
      s.uniforms.uNoise = Z.U.noise; s.uniforms.uSun = Z.U.sunDir; s.uniforms.uSunC = Z.U.sunCol; s.uniforms.uSky = Z.U.sky;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aux;varying vec3 vAux;varying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux=aux;vW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAux;varying vec3 vW;uniform sampler2D uNoise;uniform vec3 uSun;uniform vec3 uSunC;uniform vec3 uSky;')
        .replace('#include <normal_fragment_maps>', [
          'float dist=length(vViewPosition);',
          'vec4 t1=texture2D(uNoise,vW.xz*.035);vec4 t2=texture2D(uNoise,vW.xz*.21);',
          'vec2 pr=(t1.xy-.5)*.55+(t2.xy-.5)*.5*(1.-smoothstep(18.,70.,dist));',
          'float ice=vAux.z;pr*=1.-ice*.75;',
          'float gf=vAux.y*(1.-smoothstep(5.,19.,dist))*(1.-ice);',
          'pr.x+=sin(vAux.x*21.)*.13*gf;',
          'normal=normalize(normal+(viewMatrix*vec4(-pr.x,0.,-pr.y,0.)).xyz);'].join('\n'))
        .replace('#include <output_fragment>', [
          'vec3 V=normalize(vViewPosition);',
          'vec3 S=normalize((viewMatrix*vec4(uSun,0.)).xyz);',
          'float sh=clamp(dot(outgoingLight,vec3(.4)),0.,1.);',
          'vec4 g1=texture2D(uNoise,vW.xz*1.3+V.xy*.02);',
          'float gl=step(.985,fract(g1.a+dot(V,vec3(3.1,5.3,1.7))*2.))*(1.-smoothstep(5.,26.,dist))*(1.-ice);',
          'outgoingLight+=uSunC*gl*.8*sh;',
          'float fr=pow(1.-clamp(dot(V,normal),0.,1.),4.);',
          'float sp=pow(clamp(dot(reflect(-V,normal),S),0.,1.),mix(14.,90.,ice));',
          'outgoingLight+=uSunC*sp*mix(.05,.9,ice)*sh;',
          'outgoingLight=mix(outgoingLight,uSky*1.1,ice*(.22+.6*fr));',
          'if(ice>.02){float cr=smoothstep(.47,.5,t1.b)*(1.-smoothstep(.5,.53,t1.b));outgoingLight+=vec3(.35,.45,.5)*cr*ice*sh;}',
          '#include <output_fragment>'].join('\n'));
    };
    return m;
  }

  /* ---------- obloha ---------- */
  Z.makeSky = function () {
    var u = { top: { value: new T.Color() }, mid: { value: new T.Color() }, hor: { value: new T.Color() }, sun: Z.U.sunDir, sunC: { value: new T.Color() }, noise: Z.U.noise, time: Z.U.time, cloud: { value: .5 }, stars: { value: 0 }, aur: { value: 0 }, aurC: { value: new T.Color(.2, 1, .6) }, sunS: { value: 1 } };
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

  /* prstenec ďalekých štítov */
  Z.makePeaks = function (seed, rocky) {
    var A = 180, R = 13, n = Z.makeNoise(seed), pos = [], idx = [], haze = [], i, j;
    function ridge(x, z) { var s = 0, a = 1, f = 1, t = 0; for (var o = 0; o < 5; o++) { var v = 1 - Math.abs(n(x * f + o * 31, z * f - o * 13)); s += v * v * a; t += a; a *= .5; f *= 2.1; } return s / t; }
    for (j = 0; j < R; j++) for (i = 0; i <= A; i++) {
      var a = i / A * 2 * Math.PI, rr = 560 + j * 85, k = j / (R - 1), ca = Math.cos(a), sa = Math.sin(a), wx = ca * rr / 260, wz = sa * rr / 260;
      var env = Math.sin(Math.min(1, k * 1.25) * Math.PI * .62), front = .62 + .38 * Math.abs(ca) + (sa > 0 ? .2 : 0);
      var h = (Math.pow(ridge(wx * 1.5 + 40, wz * 1.5 + 40), 1.5) * 400 + 30) * env * front - 60;
      pos.push(ca * rr, h, sa * rr); haze.push(Z.clamp(1.02 - (h + 40) / 330, .22, 1));
    }
    for (j = 0; j < R - 1; j++) for (i = 0; i < A; i++) { var p = j * (A + 1) + i, q = p + A + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('haze', new T.Float32BufferAttribute(haze, 1)); g.setIndex(idx); g.computeVertexNormals();
    var N = g.attributes.normal, col = [], rock = Z.col(0x4b5566), sn = Z.SNOWC;
    for (i = 0; i < N.count; i++) { var t = Z.smooth(.5, .78, N.getY(i) + .12 * n(pos[i * 3] * .03, pos[i * 3 + 2] * .03) - rocky * .1); col.push(Z.lerp(rock.r, sn.r, t), Z.lerp(rock.g, sn.g, t), Z.lerp(rock.b, sn.b, t)); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    var m = new T.MeshLambertMaterial({ vertexColors: true, fog: false, side: T.DoubleSide });
    m.onBeforeCompile = function (s) {
      s.uniforms.uFogC = Z.U.fogC; s.uniforms.uNoise = Z.U.noise;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float haze;varying float vHz;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHz=haze;vP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHz;varying vec3 vP;uniform vec3 uFogC;uniform sampler2D uNoise;')
        .replace('#include <normal_fragment_maps>', 'vec3 q1=texture2D(uNoise,vP.xz*.004+vP.y*.003).xyz-.5;vec3 q2=texture2D(uNoise,vP.xz*.016+vP.y*.01).xyz-.5;normal=normalize(normal+(viewMatrix*vec4(q1.x*1.5+q2.x,0.,q1.y*1.5+q2.y,0.)).xyz);diffuseColor.rgb*=.78+.9*(q1.z+.5)*.5;')
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,uFogC,vHz);');
    };
    var o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -5; return o;
  };

  /* ---------- ihličnan: vrstvy vetiev s textúrou, vzdialené stromy z jeho odtlačku ---------- */
  function branchTex(seed, snow) {
    var W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), r = Z.rng(seed), b, i, k;
    x.lineCap = 'round';
    var n = 11;
    for (var pass = 0; pass < 2; pass++) for (b = 0; b < n; b++) {
      var cx = (b + .5 + (r() - .5) * .3 + pass * .5) / n * W, len = H * (pass ? .8 : .72 + r() * .27), wd = W / n * (pass ? .5 : .74);
      if (cx > W) cx -= W;
      for (var off = -W; off <= W; off += W) for (i = 0; i < 95; i++) {
        var rr = Z.rng(seed * 31 + b * 977 + pass * 5003 + i * 13), t = Math.pow(rr(), .85), y = t * len, half = wd * (.95 - .75 * t * t) * (.6 + .4 * Math.min(1, t * 5)), sd = rr() < .5 ? -1 : 1, l = half * (.55 + .5 * rr());
        var g = 62 + rr() * 58, px = cx + off, ex = px + sd * l, ey = y + l * .55 + rr() * 7;
        if (pass === 0) g *= .7;
        x.strokeStyle = 'rgb(' + (g * .38 | 0) + ',' + (g * .84 | 0) + ',' + (g * .55 | 0) + ')'; x.lineWidth = 3 + rr() * 3.5;
        x.beginPath(); x.moveTo(px, y); x.quadraticCurveTo(px + sd * l * .5, y + 1, ex, ey); x.stroke();
        if (rr() < snow * (pass ? .62 : .4)) { var w = 214 + rr() * 38; x.strokeStyle = 'rgba(' + (w | 0) + ',' + (w + 6 | 0) + ',' + Math.min(255, w + 14 | 0) + ',' + (.55 + rr() * .4) + ')'; x.lineWidth = 2 + rr() * 6 * snow; x.beginPath(); x.moveTo(px + sd * l * .08, y - 2); x.quadraticCurveTo(px + sd * l * .45, y - 3, px + sd * l * .85, y + l * .34); x.stroke(); }
      }
    }
    x.globalCompositeOperation = 'destination-over'; var gr = x.createLinearGradient(0, 0, 0, H * .45); gr.addColorStop(0, 'rgba(16,30,24,1)'); gr.addColorStop(.8, 'rgba(16,30,24,1)'); gr.addColorStop(1, 'rgba(16,30,24,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H * .45);
    var tx = new T.CanvasTexture(c); tx.wrapS = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; return tx;
  }
  Z.makeTree = function (renderer, seed, snow) {
    var r = Z.rng(seed), tiers = 9, SG = 9, H = 10, pos = [], nor = [], uv = [], col = [], idx = [], v = 0, i, j;
    for (i = 0; i < tiers; i++) {
      var k = i / (tiers - 1), y0 = 1.5 + k * 7.6 + 1.1, R = Z.lerp(2.5, .5, Math.pow(k, .85)) * (.93 + r() * .14), drop = R * (.62 + .25 * k) + .25, ph = r() * 6.28, uo = r(), ao = .55 + .45 * k;
      for (j = 0; j <= SG; j++) {
        var a = ph + j / SG * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), w = 1 + .1 * Math.sin(j * 2.4 + i);
        pos.push(ca * .06, y0, sa * .06, ca * R * .55 * w, y0 - drop * .42, sa * R * .55 * w, ca * R * w, y0 - drop, sa * R * w);
        for (var q = 0; q < 3; q++) { var up = 1 - q * .2; nor.push(ca * (.4 + q * .25), up, sa * (.4 + q * .25)); uv.push(uo + j / SG * (k > .6 ? .5 : 1), 1 - q * .5); }
        col.push(ao * .45, ao * .45, ao * .45, ao * .85, ao * .85, ao * .85, 1, 1, 1);
        if (j < SG) idx.push(v, v + 1, v + 3, v + 1, v + 4, v + 3, v + 1, v + 2, v + 4, v + 2, v + 5, v + 4);
        v += 3;
      }
    }
    // kmeň – využije tmavý vrch textúry
    for (j = 0; j <= 6; j++) { var b = j / 6 * 6.283; for (q = 0; q < 2; q++) { pos.push(Math.cos(b) * (q ? .06 : .24), q ? 9.6 : -.5, Math.sin(b) * (q ? .06 : .24)); nor.push(Math.cos(b), .2, Math.sin(b)); uv.push(.5, .97); col.push(2.2, 1.5, 1.3); } if (j < 6) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 2; }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    var tex = branchTex(seed, snow), near = new T.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .42, side: T.DoubleSide });
    fixBack(near);
    // odtlačok
    var rt = new T.WebGLRenderTarget(128, 256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), sc = new T.Scene(), cam = new T.OrthographicCamera(-2.7, 2.7, 10.4, -.4, .1, 20);
    cam.position.set(0, 0, 10); sc.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: .42, side: T.DoubleSide, toneMapped: false })));
    var oc = new T.Color(), oa = renderer.getClearAlpha(); renderer.getClearColor(oc); renderer.setClearColor(0x1c2c28, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null); renderer.setClearColor(oc, oa);
    var fp = [], fn = [], fu = [], fi = [], fv = 0;
    for (i = 0; i < 2; i++) { var an = i * Math.PI / 2 + .5, cx = Math.cos(an) * 2.7, cz = Math.sin(an) * 2.7; fp.push(-cx, -.4, -cz, cx, -.4, cz, cx, 10.4, cz, -cx, 10.4, -cz); for (q = 0; q < 4; q++) fn.push(0, 1, .3); fu.push(0, 0, 1, 0, 1, 1, 0, 1); fi.push(fv, fv + 1, fv + 2, fv, fv + 2, fv + 3); fv += 4; }
    var fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('normal', new T.Float32BufferAttribute(fn, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(fu, 2)); fg.setIndex(fi);
    var far = new T.MeshLambertMaterial({ map: rt.texture, color: 0xa8b4ae, alphaTest: .4, side: T.DoubleSide }); fixBack(far);
    return { near: g, nearM: near, far: fg, farM: far, dispose: function () { g.dispose(); fg.dispose(); tex.dispose(); rt.dispose(); near.dispose(); far.dispose(); } };
  };
  // listy majú rovnaké svetlo z oboch strán (bez otáčania normály)
  function fixBack(m) { m.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'); }; }

  /* ---------- inštancie ---------- */
  Z.Pool = function (parent, geo, mat, max, o) {
    o = o || {}; var m = this.m = new T.InstancedMesh(geo, mat, max); m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; this.max = max; this.n = 0;
    if (o.color) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
    parent.add(m);
  };
  var pm = new T.Matrix4(), pq = new T.Quaternion(), pe = new T.Euler(0, 0, 0, 'YXZ'), pp = new T.Vector3(), ps = new T.Vector3();
  Z.Pool.prototype.begin = function () { this.n = 0; };
  Z.Pool.prototype.put = function (x, y, z, ry, s, sy, rx, rz, c) {
    if (this.n >= this.max) return; pm.compose(pp.set(x, y, z), pq.setFromEuler(pe.set(rx || 0, ry || 0, rz || 0)), ps.set(s, sy || s, s)); this.m.setMatrixAt(this.n, pm);
    if (c) this.m.setColorAt(this.n, c); this.n++;
  };
  Z.Pool.prototype.end = function () { var m = this.m; m.count = this.n; m.visible = this.n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
})();
