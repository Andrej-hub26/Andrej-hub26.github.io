'use strict';
/* ===== Veľká farma – svet zo semienka: zakrivená mriežka pozemkov, terén, plodiny, stromy, stavby, počasie ===== */
(function () {
  var T = THREE, C = P.clamp, S = Math.sin, sm = P.smooth, c_ = P.col;
  var PU = 120, PV = 90, MG = 8, FW = 104, FH = 74, IN = 64, W = P.W = { PU: PU, PV: PV, MG: MG, FW: FW, FH: FH, quality: 1, solids: [], extra: [] };

  /* ---------- plodiny: h výška, w šírka trsu, far farba z diaľky, r = spôsob zberu ---------- */
  var CR = P.CROPS = [
    { k: 'psenica', n: 'pšenica', a: 'pšenicu', g: 'pšenice', e: '🌾', h: 1.0, w: 1.5, far: 0xc99a35, yg: 0x5f9a2c, p: 1 },
    { k: 'kukurica', n: 'kukurica', a: 'kukuricu', g: 'kukurice', e: '🌽', h: 2.5, w: 1.25, far: 0x7f8f32, yg: 0x4f8a28, p: 1.3 },
    { k: 'slnecnica', n: 'slnečnica', a: 'slnečnice', g: 'slnečníc', e: '🌻', h: 2.1, w: 1.25, far: 0xd9a51d, yg: 0x4f8a28, p: 1.5 },
    { k: 'repka', n: 'repka', a: 'repku', g: 'repky', e: '💛', h: 1.35, w: 1.5, far: 0xe0c81c, yg: 0x5c9432, p: 1.6 },
    { k: 'zemiaky', n: 'zemiaky', a: 'zemiaky', g: 'zemiakov', e: '🥔', h: .8, w: 1.2, far: 0x4c7a2c, yg: 0x4f8a30, p: 1.8 },
    { k: 'tekvice', n: 'tekvice', a: 'tekvice', g: 'tekvíc', e: '🎃', h: 1.0, w: 1.15, far: 0xa86a22, yg: 0x4a8030, p: 2.1 },
    { k: 'kapusta', n: 'kapusta', a: 'kapustu', g: 'kapusty', e: '🥬', h: .92, w: .95, far: 0x7fae72, yg: 0x64a050, p: 2.3 },
    { k: 'jahody', n: 'jahody', a: 'jahody', g: 'jahôd', e: '🍓', h: .75, w: 1.05, far: 0x8a4a30, yg: 0x3f8430, p: 2.7 },
    { k: 'levandula', n: 'levanduľa', a: 'levanduľu', g: 'levandule', e: '💜', h: .8, w: 1.2, far: 0x6d55a8, yg: 0x6c8a68, p: 3.1 },
    { k: 'ryza', n: 'ryža', a: 'ryžu', g: 'ryže', e: '🍚', h: .9, w: 1.4, far: 0xb5a03c, yg: 0x58a83c, p: 2.5 }
  ];
  var GRASS = 10, HAY = 11, FLW = 12;

  /* ---------- podnebia ---------- */
  var BIO = P.BIO = [
    { k: 'nizina', n: 'Zelená nížina', amp: 5, mt: 90, g: [0x5c7f34, 0x7a8f45], soil: 0x4a3020, wall: [0xf2e6cc, 0xe8d0a8, 0xf4f0e6, 0xd8e2d0], roof: [0xa0452c, 0x8a3a26, 0x6a4a3a], tr: ['list', 'list', 'topol'], mix: { m: 3, f: 6, w: 2, v: 1 }, crops: [0, 1, 2, 3, 4, 5, 6, 7] },
    { k: 'podhorie', n: 'Podhorie', amp: 15, mt: 760, g: [0x4c7434, 0x6c8a44], soil: 0x4c3626, wall: [0x7a5230, 0xf0e8d8, 0x8a6038], roof: [0x5a3c2a, 0x7c3a28, 0x4a4a4c], tr: ['smrek', 'smrek', 'list'], mix: { m: 4, f: 4, w: 4, v: 1 }, crops: [0, 4, 6, 7, 3] },
    { k: 'toskansko', n: 'Slnečné pahorky', amp: 13, mt: 260, g: [0x818844, 0xa0924e], soil: 0x7a4c2c, wall: [0xe0b47c, 0xd89c68, 0xeccca0], roof: [0xb4603a, 0xa0522e], tr: ['cyprus', 'cyprus', 'oliva'], mix: { m: 3, f: 6, w: 1, v: 1 }, crops: [0, 2, 8, 5, 1] },
    { k: 'sever', n: 'Severský kraj', amp: 9, mt: 520, g: [0x4c7040, 0x68844a], soil: 0x3c2e28, wall: [0xa8281e, 0xb03020, 0xe8c040, 0x2c5a80], roof: [0x34363c, 0x44404a], tr: ['smrek', 'breza', 'breza'], mix: { m: 3, f: 4, w: 4, v: 1, l: 1 }, crops: [0, 3, 4, 6, 7] },
    { k: 'preria', n: 'Veľká préria', amp: 3, mt: 40, g: [0x808a46, 0x989050], soil: 0x3e2a1c, wall: [0xf4f4f0, 0xa82c20, 0xe0e4e8], roof: [0x5a5e66, 0x7c2e24], tr: ['list', 'topol'], mix: { m: 2, f: 9, w: .5, v: .8 }, crops: [0, 1, 2, 5, 3] },
    { k: 'azia', n: 'Ryžový kraj', amp: 7, mt: 620, g: [0x447c38, 0x5c9040], soil: 0x4a3a2c, wall: [0xe8dcc4, 0x9a6a42], roof: [0x3c4a50, 0x6a3a2c, 0x2e5a52], tr: ['palma', 'bambus', 'list'], mix: { m: 2, f: 7, w: 2, v: 1, l: 1.5 }, crops: [9, 9, 6, 1, 7] },
    { k: 'savana', n: 'Africký kraj', amp: 6, mt: 200, g: [0xb09a48, 0xc0a452], soil: 0x8a4624, wall: [0xc8925a, 0xe0b080], roof: [0xa8884c, 0x8c7040], tr: ['akacia', 'akacia', 'palma'], mix: { m: 6, f: 4, w: 1, v: 1 }, crops: [1, 2, 5, 4] }
  ];
  var SEAS = [ // jar, leto, jeseň, zima: farba lístia, nádych trávy
    { leaf: [0x7fb83c, 0x92c04a], t: 0x7cb83c, k: .3 }, { leaf: [0x4c8a2c, 0x5e9634], t: 0x7c9a3a, k: .12 }, { leaf: [0xc8742a, 0xd8a030, 0xb0492a], t: 0xa89040, k: .45 }, { leaf: [0x8a8078, 0x9a9088], t: 0xc8ccc8, k: .5 }];

  /* ---------- matematika sveta: rovnaká v JS aj v grafickom programe ---------- */
  var U = W.U = { uWv: { value: [] }, uPad: { value: [] }, uPadD: { value: [] }, uWp: { value: new T.Vector4() }, uMt: { value: 100 }, uInfo: { value: null }, uFar: { value: null }, uState: { value: null }, uAct: { value: new T.Vector2(999, 999) }, uG1: { value: new T.Color() }, uG2: { value: new T.Color() }, uSoil: { value: new T.Color() }, uStub: { value: new T.Color() }, uCrop: { value: new T.Color() }, uSpec: { value: new T.Color() }, uSnow: { value: 0 }, uPave: { value: 0 }, uWet: { value: 0 }, uActT: { value: new T.Vector3(0, 1, 0) } };
  var i; for (i = 0; i < 5; i++) U.uWv.value.push(new T.Vector4()); for (i = 0; i < 6; i++) { U.uPad.value.push(new T.Vector4(1e6, 0, 1, 0)); U.uPadD.value.push(0); }
  var wv = U.uWv.value, wp = U.uWp.value, pads = U.uPad.value, padD = U.uPadD.value;
  function wX(x, z) { return 13 * S(z * .0085 + wp.x) + 6 * S(x * .006 + z * .011 + wp.y); }
  function wZ(x, z) { return 11 * S(x * .0075 + wp.z) + 5 * S(z * .007 - x * .009 + wp.w); }
  W.uv = function (x, z) { return [x + wX(x, z), z + wZ(x, z)]; };
  W.xz = function (u, v) { var x = u, z = v; for (var k = 0; k < 6; k++) { var nx = u - wX(x, z); z = v - wZ(x, z); x = nx; } return { x: x, z: z }; };
  W.H = function (x, z) {
    var s = 0, k, q; for (k = 0; k < 5; k++) { q = wv[k]; s += q.w * S(q.x * x + q.y * z + q.z); }
    for (k = 0; k < 6; k++) { q = pads[k]; var d = Math.hypot(x - q.x, z - q.y); if (d > q.z * 1.7 + 10) continue; s = P.lerp(q.w, s, sm(q.z, q.z * 1.7 + 10, d)); s -= padD[k] * (1 - sm(q.z * .35, q.z, d)); }
    return s;
  };
  W.loc = function (x, z) { var a = W.uv(x, z), i = Math.floor(a[0] / PU), j = Math.floor(a[1] / PV); return { i: i, j: j, u: a[0] - i * PU, v: a[1] - j * PV }; };
  W.at = function (i, j, u, v) { var p = W.xz(i * PU + u, j * PV + v); p.y = W.H(p.x, p.z); return p; };
  W.even = function (n) { return (n & 1) === 0; };
  W.roadD = function (x, z) { var a = W.uv(x, z), i = Math.round(a[0] / PU), j = Math.round(a[1] / PV); return Math.min(Math.abs(a[0] - i * PU) - (W.even(i) ? 3.6 : 2.4), Math.abs(a[1] - j * PV) - (W.even(j) ? 3.6 : 2.4)); };
  var GL = ['uniform vec4 uWv[5];uniform vec4 uPad[6];uniform float uPadD[6];uniform vec4 uWp;uniform float uMt;',
    'vec2 pU(vec2 p){return p+vec2(13.*sin(p.y*.0085+uWp.x)+6.*sin(p.x*.006+p.y*.011+uWp.y),11.*sin(p.x*.0075+uWp.z)+5.*sin(p.y*.007-p.x*.009+uWp.w));}',
    'float hF(vec2 p){float s=0.;for(int i=0;i<5;i++){vec4 q=uWv[i];s+=q.w*sin(q.x*p.x+q.y*p.y+q.z);}for(int i=0;i<6;i++){vec4 q=uPad[i];float d=distance(p,q.xy);s=mix(q.w,s,smoothstep(q.z,q.z*1.7+10.,d));s-=uPadD[i]*(1.-smoothstep(q.z*.35,q.z,d));}return s;}'].join('\n');

  /* ---------- zem ---------- */
  function groundMesh() {
    var R = 58, N = 128, p = [0, 0, 0], ix = [], k, a, r;
    for (k = 1; k <= R; k++) { r = k < 24 ? k * 5 : 120 * Math.pow(36, (k - 24) / (R - 24)); for (a = 0; a < N; a++) p.push(Math.cos(a / N * 6.28318) * r, 0, Math.sin(a / N * 6.28318) * r); }
    for (a = 0; a < N; a++) ix.push(0, 1 + (a + 1) % N, 1 + a);
    for (k = 1; k < R; k++) for (a = 0; a < N; a++) { var b = 1 + (k - 1) * N, q = (a + 1) % N; ix.push(b + a, b + q, b + N + a, b + q, b + N + q, b + N + a); }
    var g = new T.BufferGeometry(), nn = new Float32Array(p.length); for (k = 1; k < nn.length; k += 3) nn[k] = 1; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setIndex(ix);
    var m = new T.MeshLambertMaterial({ color: 0xffffff });
    m.onBeforeCompile = function (s) {
      for (var u in U) s.uniforms[u] = U[u]; s.uniforms.nz = P.U.noise; s.uniforms.tm = P.U.time; s.uniforms.shd = P.U.shade;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GL + '\nuniform sampler2D nz;varying vec2 vP;varying vec3 vW;float mF(vec2 p,float r){float k=smoothstep(750.,2100.,r);if(k<=0.)return 0.;float a=texture2D(nz,p*.00011).b;float b=1.-abs(texture2D(nz,p*.00034).b*2.-1.);return k*uMt*(a*a*1.5+b*b*.55*a);}')
        .replace('#include <beginnormal_vertex>', 'vec2 wq=(modelMatrix*vec4(position,1.)).xz;float rr=length(position.xz);float ee=rr<700.?1.5:45.;float h0=hF(wq)+mF(wq,rr);float hx=hF(wq+vec2(ee,0.))+mF(wq+vec2(ee,0.),rr);float hz=hF(wq+vec2(0.,ee))+mF(wq+vec2(0.,ee),rr);vec3 objectNormal=normalize(vec3(h0-hx,ee,h0-hz));')
        .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x,h0,position.z);vP=pU(wq);vW=vec3(wq.x,h0,wq.y);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;varying vec3 vW;uniform sampler2D nz,uInfo,uFar,uState;uniform vec2 uAct;uniform vec3 uG1,uG2,uSoil,uStub,uCrop,uSpec;uniform float uSnow,uPave,uWet,tm,shd,uMt;')
        .replace('#include <color_fragment>', [
          'float dst=length(vViewPosition);vec2 PL=vec2(120.,90.);float nr=smoothstep(170.,20.,dst);',
          'vec4 a1=texture2D(nz,vW.xz*.0037);vec4 a2=texture2D(nz,vW.xz*.027);vec4 a3=texture2D(nz,vW.xz*.19);vec4 a4=texture2D(nz,vW.xz*.9);',
          'vec2 pid=floor(vP/PL);vec2 f=vP-pid*PL;vec2 e=min(f,PL-f);vec4 inf=texture2D(uInfo,(pid+32.5)/64.);vec4 fr_=texture2D(uFar,(pid+32.5)/64.);float kd=floor(inf.r*255.+.5);',
          'vec3 gr=mix(uG1,uG2,smoothstep(.3,.7,a1.b*.6+a2.b*.4));gr*=.72+.56*mix(.5,a3.b,.3+.7*nr);gr*=1.+(a4.b-.5)*.7*nr;vec3 col=gr;float snw=1.;vec2 bmp=vec2(0.);float ed=min(e.x,e.y);',
          'if(kd==1.){col=mix(gr*.55,uSoil*.8,.45*a2.b);}',
          'else if(kd==2.||kd==5.){float gv=smoothstep(kd==2.?7.:15.,kd==2.?10.:19.,ed+(a2.b-.5)*9.);vec3 gc=mix(vec3(.235,.20,.155),vec3(.33,.29,.235),a3.b)*(.8+.4*a4.b);col=mix(gr,gc,gv*(kd==2.?1.:.55));snw=1.-.45*gv;}',
          'else if(kd==3.){float m=smoothstep(0.,1.,ed-8.+(a3.b-.5)*1.4);vec3 fc=fr_.rgb*fr_.rgb*(.7+.6*a3.b);float w=f.y*1.;float rw=sin(w*6.2832*.8);fc*=1.+.22*rw*inf.a*smoothstep(260.,60.,dst);bmp.y+=cos(w*5.03)*.35*inf.a*m*nr;col=mix(gr,fc,m);snw=1.-.25*m;}',
          'if(uPave<.5&&pid==uAct||uPave>.5&&pid==uAct){vec4 st=texture2D(uState,(f-8.)/vec2(104.,74.));vec2 ins=step(vec2(8.),f)*step(f,PL-8.);float m=smoothstep(.35,.65,st.a+(a3.b-.5)*.25)*ins.x*ins.y;',
          ' if(uPave>.5){vec3 pv=vec3(.115,.118,.125)*(.75+.5*a4.b);vec2 pk=abs(fract(f/vec2(13.,3.4))-.5);pv=mix(pv,vec3(.62),step(.476,pk.y)*step(.12,pk.x)*.8);vec3 sn=vec3(.78,.83,.92)*(.82+.3*a3.b);float s1=smoothstep(.25,.6,st.r+(a4.b-.5)*.3);col=mix(gr,mix(pv,sn,s1),m);bmp+=(a4.xy-.5)*1.3*s1*nr;snw=1.-m;}',
          ' else{float r1=smoothstep(.2,.7,st.r+(a4.b-.5)*.35);float ln=f.y;vec3 sb=uStub*(.72+.56*a4.b)*(1.+.2*sin(ln*12.6)*nr);vec3 so=uSoil*(.62+.75*a4.b*a3.b+.2*a3.b);float fu=sin(ln*8.4+(a3.b-.5)*2.);so*=1.+.38*fu*nr;vec3 fc=mix(sb,so,r1);',
          '  bmp.y+=cos(ln*8.4)*.55*r1*nr;bmp+=(a4.xy-.5)*1.5*r1*nr;float gg=st.g;fc=mix(fc,uCrop*(.75+.5*a3.b),smoothstep(.05,.5,gg)*mix(.35,.85,smoothstep(40.,110.,dst)));fc=mix(fc,uSpec*(.6+.8*a4.b),smoothstep(.2,.7,st.b+(a4.b-.5)*.3)*.92);col=mix(gr,fc,m);snw=1.-.5*m;}}',
          // cesty
          'vec2 nl=floor(vP/PL+.5);vec2 dl=abs(vP-nl*PL);vec2 ev=1.-abs(mod(nl,2.));float aw=fwidth(vP.x)+fwidth(vP.y);',
          'vec2 as_=ev*(1.-smoothstep(3.5,3.6+aw,dl));vec2 dt_=(1.-ev)*(1.-smoothstep(1.7,2.7,dl+(a3.b-.5)*1.3));',
          'float dr=max(dt_.x,dt_.y);if(dr>0.){vec2 rt=smoothstep(.75,.35,abs(dl-1.15))*dt_;vec3 dc=mix(vec3(.34,.26,.16),uSoil*1.7,.35)*(.75+.5*a4.b);col=mix(col,mix(mix(gr,dc,.55),dc,max(rt.x,rt.y)),dr);bmp*=1.-dr;snw=min(snw,1.-.5*dr);}',
          'float ap=max(as_.x,as_.y);if(ap>0.){float lf=smoothstep(300.,110.,dst);vec3 ac=vec3(.105,.108,.115)*(.82+.36*a4.b)*(.9+.2*a2.b);float bx=min(ev.x,ev.y)*step(max(dl.x,dl.y),7.);float dx=step(fract(vP.y/9.),.5)*as_.x*(1.-smoothstep(.09,.1+aw,dl.x));float dy=step(fract(vP.x/9.),.5)*as_.y*(1.-smoothstep(.09,.1+aw,dl.y));float ex=as_.x*(1.-smoothstep(.07,.08+aw,abs(dl.x-3.15)));float ey=as_.y*(1.-smoothstep(.07,.08+aw,abs(dl.y-3.15)));float inx=as_.x*as_.y;ac=mix(ac,vec3(.6),max(max(dx,dy),max(ex*(1.-as_.y),ey*(1.-as_.x)))*(1.-inx)*.8*lf);col=mix(col,ac,ap);bmp*=1.-ap;snw=min(snw,1.-ap*.72);}',
          'float fm=smoothstep(uMt*.06,uMt*.22,vW.y)*step(700.,dst)*step(110.,uMt);col=mix(col,mix(uG1*.42,uG2*.75,smoothstep(.42,.6,a2.b*.5+a1.b*.5)),fm);float mth=smoothstep(uMt*.22,uMt*.6,vW.y+(a1.b-.5)*uMt*.3)*step(150.,uMt)*step(700.,dst);col=mix(col,mix(vec3(.2,.19,.18),vec3(.38,.36,.34),a2.b),mth*.9);col=mix(col,vec3(.8,.85,.93),smoothstep(uMt*.62,uMt*.8,vW.y+(a1.b-.5)*uMt*.35)*step(400.,uMt)*step(700.,dst));',
          'col=mix(col,vec3(.8,.85,.93)*(.86+.2*a3.b),clamp(uSnow*snw*1.15-(1.-a3.b)*.22*step(snw,.97),0.,1.));col*=1.-uWet*.32;',
          'diffuseColor.rgb*=col;float cs=texture2D(nz,vW.xz*.0011+tm*.0022).b;float cloudS=1.-shd*smoothstep(.5,.66,cs);'].join('\n'))
        .replace('#include <normal_fragment_maps>', 'bmp+=(a2.xy-.5)*.35+(a3.xy-.5)*.35*nr;normal=normalize(normal+(viewMatrix*vec4(-bmp.x,0.,-bmp.y,0.)).xyz);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=cloudS;');
    };
    m.extensions = { derivatives: true }; var o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = -2; return o;
  }

  /* ---------- atlas rastlín (nakreslený) ---------- */
  function atlas() {
    var c = document.createElement('canvas'), n = 16, q = 256; c.width = n * q; c.height = 256; var x = c.getContext('2d'), r = P.rng(12);
    /* nízke široké trsy sa kreslia viackrát vedľa seba, aby steblá neboli roztiahnuté */
    var SQ = { 0: 3, 3: 2, 4: 2, 7: 2, 8: 3, 9: 3, 10: 3, 11: 4, 12: 3, 13: 3, 15: 2 }; function cell(k, f) { var m = SQ[k] || 1; x.save(); x.beginPath(); x.rect(k * q + 3, 0, q - 6, 256); x.clip(); x.translate(k * q, 256); x.scale(2 / m, 1); for (var t = 0; t < m; t++) { f(); x.translate(128, 0); } x.restore(); }
    function bl(x0, h, bend, w, col, y0) { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, -(y0 || 0)); x.quadraticCurveTo(x0 + bend * .2, -h * .6, x0 + bend, -h); x.stroke(); return [x0 + bend, -h]; }
    function el(a, b, rx, ry, ro, col) { x.fillStyle = col; x.beginPath(); x.ellipse(a, b, rx, ry, ro, 0, 7); x.fill(); }
    function leaf(a, b, l, w, ro, col) { x.save(); x.translate(a, b); x.rotate(ro); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .4, -w, l, 0); x.quadraticCurveTo(l * .4, w, 0, 0); x.fill(); x.restore(); }
    function pk(a) { return a[r() * a.length | 0]; } var i, p, G = ['#4f8a2a', '#63a036', '#3f7424', '#74ac44'];
    function bush(h, w, cols, cnt) { for (var i = 0; i < cnt; i++) { var a = r() * 6.28, d = Math.sqrt(r()); el(64 + Math.cos(a) * d * w, -h * .5 + Math.sin(a) * d * h * .48, 9 + r() * 8, 6 + r() * 6, r() * 3, pk(cols)); } }
    cell(0, function () { for (i = 0; i < 34; i++) { p = bl(6 + r() * 116, 175 + r() * 55, (r() - .5) * 26, 3, pk(['#c9a040', '#b88a30', '#d8b458'])); x.save(); x.translate(p[0], p[1]); x.rotate((r() - .5) * .6); for (var k = 0; k < 6; k++) { el(-4, -k * 6, 4, 5, .5, '#e0b44c'); el(4, -k * 6 - 3, 4, 5, -.5, '#c8942e'); } x.strokeStyle = '#ecd088'; x.lineWidth = 1.2; for (k = 0; k < 5; k++) { x.beginPath(); x.moveTo(0, -k * 6); x.lineTo((k % 2 ? 9 : -9), -k * 6 - 22); x.stroke(); } x.restore(); } });
    cell(1, function () { [38, 90].forEach(function (a) { p = bl(a, 236, (r() - .5) * 10, 8, '#7c9a3a'); for (i = 0; i < 9; i++) leaf(a, -24 - i * 23, 56, 9, (i % 2 ? -.5 : -2.64) + (r() - .5) * .5, pk(['#6f9434', '#86a040', '#5c8430', '#a0a048'])); el(a + 9, -120, 8, 21, .25, '#e8b830'); leaf(a + 5, -98, 36, 9, -1.35, '#90a848'); for (i = 0; i < 6; i++) bl(p[0], 252, (i - 2.5) * 6, 2.5, '#cda858', 230); }); });
    cell(2, function () { [[40, 200, 27], [92, 226, 25]].forEach(function (s) { bl(s[0], s[1], 0, 7, '#5c8a30'); for (i = 0; i < 6; i++) leaf(s[0], -30 - i * 25, 44, 15, (i % 2 ? -.4 : -2.74) + (r() - .5) * .4, pk(G)); for (i = 0; i < 18; i++) leaf(s[0], -s[1], s[2] + 8, 6, i * .349, i % 2 ? '#ffc81e' : '#f4a814'); el(s[0], -s[1], 15, 15, 0, '#5a3412'); el(s[0], -s[1], 9, 9, 0, '#7c4a1a'); }); });
    cell(3, function () { for (i = 0; i < 16; i++) { p = bl(8 + r() * 112, 170 + r() * 50, (r() - .5) * 24, 3, '#6c9438'); for (var k = 0; k < 13; k++) el(p[0] + (r() - .5) * 26, p[1] + r() * 46 - 14, 5, 4.500, 0, pk(['#f8e030', '#ecca18', '#fff060'])); } });
    cell(4, function () { bush(190, 54, ['#3f7a2c', '#54903a', '#2f6424', '#66a044'], 70); for (i = 0; i < 9; i++) el(24 + r() * 80, -130 - r() * 70, 5, 5, 0, '#f4f0f8'); });
    cell(5, function () { bush(110, 58, ['#3f7a2c', '#54903a', '#2f6424'], 34);[[42, 58, 42], [94, 44, 33]].forEach(function (s) { for (i = -3; i <= 3; i++) el(s[0] + i * s[2] * .23, -s[1] - 8, s[2] * .36, s[2] * .95, 0, i % 2 ? '#e8781a' : '#f59a30'); bl(s[0], s[1] + s[2] + 24, 8, 8, '#5a7a2a', s[1] + s[2]); }); });
    cell(6, function () { for (i = 0; i < 16; i++) leaf(64, -70, 62, 30, Math.PI + i * .2, i % 2 ? '#7cb06a' : '#98c480'); el(64, -92, 42, 42, 0, '#a8d090'); el(56, -102, 28, 26, .4, '#c0e0a4'); x.strokeStyle = 'rgba(80,130,70,.7)'; x.lineWidth = 2; for (i = 0; i < 6; i++) { x.beginPath(); x.moveTo(64, -58); x.quadraticCurveTo(64 + (i - 2.5) * 20, -90, 64 + (i - 2.5) * 13, -126); x.stroke(); } });
    cell(7, function () { bush(170, 54, ['#3a7a2c', '#4c9038', '#2c6424'], 52); for (i = 0; i < 12; i++) { var a = 16 + r() * 96, b = -22 - r() * 110; el(a, b, 9, 11, 0, '#dc2418'); el(a - 3, b - 3, 3, 3, 0, '#ff7a60'); el(a, b - 10, 7, 3, 0, '#5ca03c'); } });
    cell(8, function () { for (i = 0; i < 26; i++) { p = bl(64 + (r() - .5) * 60, 165 + r() * 60, (r() - .5) * 60, 2.500, '#7c9474'); for (var k = 0; k < 8; k++) el(p[0] + (r() - .5) * 7 - (p[0] - 64) * .02 * k, p[1] + k * 7 - 10, 5, 5, 0, pk(['#8a6ad0', '#7450b8', '#a88ae4'])); } });
    cell(9, function () { for (i = 0; i < 30; i++) { p = bl(10 + r() * 108, 160 + r() * 60, (r() - .5) * 60, 3, pk(['#8aa840', '#a0a848', '#74a03c'])); for (var k = 0; k < 7; k++) el(p[0] + k * (p[0] > 64 ? 3 : -3), p[1] + k * 6, 3.500, 5, 0, '#d8bc50'); } });
    cell(10, function () { for (i = 0; i < 40; i++) bl(8 + r() * 112, 70 + r() * 150, (r() - .5) * 46, 3.500, pk(G)); });
    cell(11, function () { for (i = 0; i < 46; i++) { p = bl(4 + r() * 120, 120 + r() * 120, (r() - .5) * 50, 3, pk(['#6a9c3a', '#86aa48', '#a0b058', '#58882e'])); if (i % 4 === 0) el(p[0], p[1], 5, 9, 0, '#b4a868'); if (i % 9 === 0) el(p[0], p[1], 8, 8, 0, pk(['#f4f4f0', '#d870b0', '#f0d040'])); } });
    cell(12, function () { for (i = 0; i < 22; i++) bl(12 + r() * 104, 60 + r() * 90, (r() - .5) * 40, 3, pk(G)); for (i = 0; i < 9; i++) { p = bl(14 + r() * 100, 100 + r() * 110, (r() - .5) * 20, 2.500, '#5c9034'); var fc = pk(['#ffffff', '#f4d030', '#e84a3a', '#7a7ae8', '#f090c0']); for (var k = 0; k < 6; k++) el(p[0] + Math.cos(k * 1.05) * 7, p[1] + Math.sin(k * 1.05) * 7, 5, 5, 0, fc); el(p[0], p[1], 4, 4, 0, '#f4c020'); } });
    cell(13, function () { for (i = 0; i < 26; i++) { var a = 64 + (r() - .5) * 40; leaf(a, -r() * 10, 70 + r() * 100, 8, -1.57 + (r() - .5) * 1.5, pk(['#5ea03c', '#74b44a', '#4c8a30'])); } }); // mladé rastliny
    cell(14, function () { for (i = 0; i < 10; i++) { var a = 64 + (i - 4.500) * 9; bl(a, 130 + r() * 90, (i - 4.500) * 7, 6, '#4a7a50'); leaf(a, -40 - r() * 60, 40, 12, r() < .5 ? -.5 : -2.6, '#587a58'); } for (i = 0; i < 6; i++) { var b = 24 + r() * 80, d = -130 - r() * 70; el(b, d, 13, 12, 0, '#a04898'); el(b, d - 7, 9, 7, 0, '#d880d0'); } }); // bodliak
    cell(15, function () { for (i = 0; i < 70; i++) bl(r() * 128, 40 + r() * 55, (r() - .5) * 60, 4, pk(['#c8b468', '#b0a050', '#d8c880'])); }); // pokosené
    // farba do priehľadných bodov, aby okraje neboli čierne
    var im = x.getImageData(0, 0, c.width, 256), d = im.data, k, y, X, av; for (k = 0; k < n; k++) { av = [0, 0, 0, 0]; for (y = 0; y < 256; y += 2) for (X = k * q; X < k * q + q; X += 2) { var o = (y * c.width + X) * 4; if (d[o + 3] > 200) { av[0] += d[o]; av[1] += d[o + 1]; av[2] += d[o + 2]; av[3]++; } } for (y = 0; y < 256; y++) for (X = k * q; X < k * q + q; X++) { o = (y * c.width + X) * 4; if (d[o + 3] < 40) { d[o] = av[0] / av[3]; d[o + 1] = av[1] / av[3]; d[o + 2] = av[2] / av[3]; d[o + 3] = Math.max(d[o + 3], 1); } } }
    var tx = new T.DataTexture(new Uint8Array(d.buffer.slice(0)), c.width, 256, T.RGBAFormat); tx.flipY = true; tx.encoding = T.LinearEncoding; tx.generateMipmaps = true; tx.minFilter = T.LinearMipmapLinearFilter; tx.magFilter = T.LinearFilter; tx.anisotropy = 4; tx.needsUpdate = true; return tx;
  }
  function tuftMesh(n, s) {
    var g = new T.InstancedBufferGeometry(), p = [], u = [], ix = []; for (var k = 0; k < 2; k++) { var a = k * 1.57 + .4, c = Math.cos(a) * .5, d = Math.sin(a) * .5, b = k * 4; p.push(-c, 0, -d, c, 0, d, c, 1, d, -c, 1, -d); u.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); var o = new Float32Array(n * n * 4), r = P.rng(4), i, j, q = 0; for (i = 0; i < n; i++) for (j = 0; j < n; j++) { o[q++] = i * s; o[q++] = j * s; o[q++] = r(); o[q++] = r(); }
    g.setAttribute('ofs', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = n * n;
    var spc = CR.map(function (c) { return new T.Vector4(c.w, c.h, c.h > 1.8 ? .1 : .16, { zemiaky: .84, tekvice: .47, kapusta: .54, jahody: .7 }[c.k] || 1); }).concat([new T.Vector4(1.2, .42, .2, .9), new T.Vector4(1.6, .8, .25, 1), new T.Vector4(1.1, .55, .2, .9), new T.Vector4(.9, .4, .1, .7), new T.Vector4(1.3, 1.25, .1, 1), new T.Vector4(1.6, .3, .05, .4)]);
    var un = { tx: { value: W.atlas }, nz: P.U.noise, tm: P.U.time, uC: { value: new T.Vector2() }, uE: { value: new T.Vector3() }, uL: { value: n * s }, uS: { value: s }, sp: { value: spc }, sunC: { value: new T.Color() }, amb: { value: new T.Color() }, fogColor: P.U.fogC, fogDensity: { value: .0006 }, uTint: { value: new T.Color(1, 1, 1) }, hlP: { value: new T.Vector3() }, hlD: { value: new T.Vector3(0, 0, 1) }, hlI: { value: 0 } }; for (var z in U) un[z] = U[z];
    var m = new T.ShaderMaterial({ uniforms: un, side: T.DoubleSide, vertexShader: GL + ['attribute vec4 ofs;uniform vec2 uC,uAct;uniform vec3 uE,uActT;uniform float uL,uS,tm,uSnow,uPave;uniform vec4 sp[16];uniform sampler2D uInfo,uState,nz;varying vec2 vU;varying float vF,vD,vH;varying vec3 vQ,vT;',
      'void main(){vec2 c=ofs.xy+uL*floor((uC-ofs.xy)/uL+.5);vec2 jt=ofs.zw-.5;vec2 PL=vec2(120.,90.);vec2 pid=floor(c/PL);vec2 f=c-pid*PL;vec4 inf=texture2D(uInfo,(pid+32.5)/64.);float kd=floor(inf.r*255.+.5);float id=-1.,h=0.;vT=vec3(1.);',
      'vec2 e2=min(f,PL-f);float e=min(e2.x,e2.y);float jm=.8;float w=1.;',
      'bool inF=e>8.2;',
      'if(kd==3.&&inF&&pid!=uAct){id=floor(inf.g*255.+.5);h=inf.b;jm=id>3.5&&id<8.5||id==1.||id==2.?.25:.8;if(id>20.)id=-1.;}',
      'else if(pid==uAct&&inF){vec4 st=texture2D(uState,(f-8.)/vec2(104.,74.));if(st.a>.5&&uPave<.5){id=uActT.x;h=st.g*uActT.y;jm=.3;if(uActT.z>0.&&st.b>.4){id=uActT.z;h=max(.9,h);}}else if(uPave<.5){id=-2.;}}',
      'else id=-2.;',
      'if(id==-2.){id=-1.;if(kd!=2.&&kd!=5.&&e>4.8&&uSnow<.5||kd==5.&&e<14.&&e>4.8&&uSnow<.5){float q=texture2D(nz,c*.011).b;if(ofs.z<.42+q*.5){id=(q>.55&&ofs.w>.55&&kd!=1.)?12.:10.;h=.6+.7*ofs.w;if(kd==3.)h*=1.3;}}}',
      'if(id<0.||h<.03){gl_Position=vec4(2.,2.,2.,0.);return;}',
      'float yg=(id<9.5&&h<.34)?1.:0.;if(yg>.5){id=13.;h=h*3.2;}',
      'vec2 p=c+jt*jm*uS;vec2 q=p;for(int i=0;i<4;i++)q=p-(pU(q)-q);float y=hF(q);vec4 s=vec4(1.);for(int i=0;i<16;i++)if(float(i)==id)s=sp[i];',
      'float d=distance(q,uE.xz);float fd=1.-smoothstep(uL*.38,uL*.5,distance(c,uC));float ro=ofs.z*6.28;mat2 R=mat2(cos(ro),sin(ro),-sin(ro),cos(ro));vec3 v=position;v.xz=R*v.xz*s.x*max(1.,uS*.85);float sc=(.86+.3*ofs.w)*h*fd;v.y*=s.y*sc;',
      'float sw=sin(tm*1.7+q.x*.11+q.y*.07)*.6+sin(tm*3.1+q.x*.4+ofs.w*6.)*.4;v.x+=sw*s.z*position.y*position.y*h;vec3 wp=vec3(q.x+v.x,y+v.y,q.y+v.z);vec4 mv=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mv;vQ=wp;vD=length(mv.xyz);vU=vec2((id+uv.x*.96+.02)/16.,uv.y*s.w);vH=uv.y;vF=.86+.28*ofs.w;}'].join('\n'),
    fragmentShader: 'uniform sampler2D tx;uniform vec3 sunC,amb,fogColor,uTint,hlP,hlD;uniform float fogDensity,hlI,uSnow;varying vec2 vU;varying float vF,vD,vH;varying vec3 vQ,vT;void main(){vec4 t=texture2D(tx,vU);if(t.a<.42)discard;vec3 c=t.rgb*t.rgb*uTint*vF;c=mix(c,vec3(.8,.85,.93),uSnow*.5*vH);vec3 l=(sunC*.85+amb)*(.5+.6*vH);if(hlI>0.){vec3 d=vQ-hlP;float r=length(d);l+=vec3(1.,.93,.75)*hlI*smoothstep(.72,.93,dot(d/r,hlD))*(1.-smoothstep(10.,75.,r));}c*=l;float g=vD*fogDensity;c=mix(c,fogColor,1.-exp(-g*g*(.25+g)));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
    var o2 = new T.Mesh(g, m); o2.frustumCulled = false; o2.u = un; return o2;
  }

  /* ---------- stromy ---------- */
  var UV = null, FAR = 0; // počas stavby stromu: súradnice do textúry lístia
  function blob(b, cols, x, y, z, r, det, r2, snow) {
    var g = new T.IcosahedronGeometry(1, FAR ? 1 : det + 1), p = g.attributes.position, v = new T.Vector3(), n = P.makeNoise(x * 31 + y * 7 + 3 | 0), i, k, t, f, c = c_(cols[r2() * cols.length | 0]), s = b.p.length; for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); k = 1 + .3 * n(v.x * 2.3 + 9, v.z * 2.3 + v.y * 2 + 4); p.setXYZ(i, v.x * k, v.y * k * .86, v.z * k); } g.computeVertexNormals(); P.smoothN(g); b.add(g, c, x, y, z, 0, r2() * 6, 0, r * (det ? .9 : 1));
    if (det && !FAR) for (i = 0; i < 16; i++) { var a = i * 2.4, q = 1 - (i + .5) / 8, w = Math.sqrt(1 - q * q), nx = Math.cos(a) * w, ny = q, nz = Math.sin(a) * w, h = r * (.62 + r2() * .22), e = r2() * 6.28, bs = b.v, ux = -nz, uz = nx, l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; var vx = -ny * uz, vy = nz * ux * -1 + nx * uz, vz = ny * ux; vy = Math.sqrt(1 - ny * ny); vx = -nx * ny / (vy || 1); vz = -nz * ny / (vy || 1); var co = Math.cos(e) * h, si = Math.sin(e) * h;
      [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(function (m) { var A = m[0] * co - m[1] * si, B = m[0] * si + m[1] * co, cx = x + nx * r * .84, cy = y + ny * r * .74, cz = z + nz * r * .84; b.p.push(cx + ux * A + vx * B + nx * .1 * A, cy + vy * B, cz + uz * A + vz * B + nz * .1 * A); b.n.push(nx, ny, nz); b.c.push(c.r * 1.12, c.g * 1.12, c.b * 1.12); UV[b.p.length / 3 - 1] = [m[2] * .96 + .02, m[3] * .72 + .02]; }); b.i.push(bs, bs + 1, bs + 2, bs, bs + 2, bs + 3); b.v += 4; }
    for (i = s; i < b.p.length; i += 3) { t = C((b.p[i + 1] - y) / r * .5 + .5, 0, 1); f = .42 + .72 * t; if (snow && t > .55) { b.c[i] = .8; b.c[i + 1] = .84; b.c[i + 2] = .92; } else { b.c[i] *= f; b.c[i + 1] *= f; b.c[i + 2] *= f; } }
  }
  P.leafTex = function () { var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), r = P.rng(6), i; x.clearRect(0, 0, 256, 256); for (i = 0; i < 210; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * 92, l = 150 + r() * 105 | 0; x.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'; x.save(); x.translate(128 + Math.cos(a) * d * 1.15, 162 + Math.sin(a) * d * .82); x.rotate(r() * 6.28); x.beginPath(); x.ellipse(0, 0, 13, 6.5, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 60); var im = x.getImageData(0, 0, 256, 256), q = im.data, o = new Uint8Array(256 * 256 * 4); for (i = 0; i < q.length; i += 4) { var A = q[i + 3]; o[i] = o[i + 1] = o[i + 2] = A > 20 ? q[i] : 190; o[i + 3] = A; } var t = new T.DataTexture(o, 256, 256, T.RGBAFormat); t.flipY = true; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
  W.treeGeo = treeGeo;
  function treeGeo(k, sea, far) {
    UV = {}; FAR = far; var b = new P.Builder(), r = P.rng(P.hash(k.length * 7 + k.charCodeAt(0), 5)), G = P.G, L = SEAS[sea].leaf, tk = 0x5a4430, d = far ? 0 : 1, i, a, sn = sea === 3;
    if (k === 'smrek') { b.add(G.cyl6, tk, 0, 1, 0, 0, 0, 0, .28, 2.4, .28); for (i = 0; i < (far ? 3 : 5); i++) { var q = far ? i * 1.7 : i; b.add(new T.ConeGeometry(1, 1, far ? 6 : 9), i % 2 ? 0x2c5a30 : 0x356638, 0, 2.6 + q * 1.75, 0, 0, i, 0, 2.7 - q * .47, 3.1, 2.7 - q * .47, 0); } if (sn) for (i = 1; i < b.c.length; i += 3) { var yy = b.n[i]; if (yy > .25 && r() < .75) { b.c[i - 1] = .75; b.c[i] = .8; b.c[i + 1] = .88; } } }
    else if (k === 'cyprus') { b.add(G.cyl6, tk, 0, .5, 0, 0, 0, 0, .2, 1.4, .2); blob(b, [0x2f5a30, 0x3a6636], 0, 5.2, 0, 1.15, d + 1, r); for (i = 1; i < b.p.length; i += 3) if (b.p[i] > 1.3) b.p[i] = 1 + (b.p[i] - 3.8) * 3.2 + .5; }
    else if (k === 'topol') { b.add(G.cyl6, tk, 0, 1.5, 0, 0, 0, 0, .28, 3.4, .28); if (!sn) for (i = 0; i < 4; i += far ? 2 : 1) blob(b, L, (r() - .5) * .8, 4 + i * 2.4, (r() - .5) * .8, 1.9 - i * .27, d, r); else for (i = 0; i < 9; i++) b.add(G.cyl6, 0x7a6a5a, 0, 3 + i, 0, .35, i * 2.1, .3, .07, 3, .07); }
    else if (k === 'palma') { for (i = 0; i < 5; i++) b.add(G.cyl6, i % 2 ? 0x8a6a44 : 0x7a5c3a, i * i * .06, .8 + i * 1.5, 0, 0, 0, -.05 * i, .24 - i * .02, 1.6, .24 - i * .02); for (i = 0; i < 9; i += far ? 2 : 1) { a = i * .7; for (var j = 0; j < 3; j++) b.add(G.box, j % 2 ? 0x4c8a34 : 0x3f7a2c, 1 + Math.cos(a) * (.8 + j * 1.1), 7.5 - j * j * .4 + .2, Math.sin(a) * (.8 + j * 1.1), 0, -a, -.25 - j * .32, 1.3, .06, .62 - j * .14); } }
    else if (k === 'bambus') { for (i = 0; i < (far ? 5 : 12); i++) { a = r() * 6.28; var x0 = Math.cos(a) * r() * 1.5, z0 = Math.sin(a) * r() * 1.5; b.add(G.cyl6, 0x7aa04a, x0, 3.2, z0, (r() - .5) * .3, 0, (r() - .5) * .3, .09, 7, .09); if (i % 2 && !far || i < 4) blob(b, [0x64a03c, 0x7cb44c], x0 * 1.6, 5 + r() * 2.4, z0 * 1.6, .9, 0, r); } }
    else if (k === 'akacia') { b.add(G.cyl6, 0x6a5038, 0, 1.6, 0, 0, 0, .08, .3, 3.4, .3);[[1.6, .6], [-1.5, -.5], [.2, -1.5]].forEach(function (q) { b.add(G.cyl6, 0x6a5038, q[0] * .5, 3.9, q[1] * .5, q[1] * .5, 0, -q[0] * .5, .15, 2, .15); }); for (i = 0; i < (far ? 3 : 5); i++) { var s0 = b.p.length; blob(b, [0x7c8a34, 0x6a7c2e], Math.cos(i * 1.3) * 1.8, 5.1 + r() * .4, Math.sin(i * 1.3) * 1.8, 1.9, d, r); for (var w = s0 + 1; w < b.p.length; w += 3) b.p[w] = 5.2 + (b.p[w] - 5.2) * .4; } }
    else if (k === 'oliva') { b.add(G.cyl6, 0x6a5a48, 0, .8, 0, .1, 0, .15, .34, 2, .34); for (i = 0; i < (far ? 2 : 4); i++) blob(b, [0x7a8a60, 0x68805a], Math.cos(i * 1.6) * 1.1, 2.6 + r() * .7, Math.sin(i * 1.6) * 1.1, 1.3, d, r); }
    else if (k === 'ker') { if (sn) { for (i = 0; i < 7; i++) b.add(G.cyl6, 0x7a6a5a, 0, .6, 0, (r() - .5) * 1.4, 0, (r() - .5) * 1.4, .05, 1.6, .05); } else for (i = 0; i < (far ? 1 : 3); i++) blob(b, L, (r() - .5) * 1.3, .6, (r() - .5) * 1.3, .9 + r() * .3, 0, r); }
    else { // listnatý, breza, ovocný
      var bz = k === 'breza', ov = k === 'ovocny'; b.add(G.cyl6, bz ? 0xe4e2dc : tk, 0, ov ? .9 : 1.7, 0, 0, 0, 0, bz ? .17 : .32, ov ? 2 : 3.6, bz ? .17 : .32);
      if (sn) { for (i = 0; i < 9; i++) { a = i * 2.4; b.add(G.cyl6, bz ? 0xc8c0b8 : 0x6a5a4c, Math.cos(a) * .7, (ov ? 2 : 3.6) + i * .3, Math.sin(a) * .7, Math.sin(a) * .7, 0, -Math.cos(a) * .7, .09, 2.6, .09); if (!far) b.add(G.cyl6, 0x7a6a5c, Math.cos(a + .6) * 1.3, (ov ? 2.7 : 4.6) + i * .28, Math.sin(a + .6) * 1.3, Math.sin(a) * .4, 0, -Math.cos(a) * .4, .05, 1.8, .05); } }
      else { var cl = ov && sea === 0 ? [0xf4d4e0, 0xffe8ee] : bz && sea === 2 ? [0xe0b02c, 0xeac23c] : L; for (i = 0; i < (far ? 2 : 6); i++) { a = i * 2.4; var R = i ? 1.3 : 0; blob(b, cl, Math.cos(a) * R * (ov ? .75 : bz ? .7 : 1.15), (ov ? 2.7 : 4.7) + (i ? r() * 1.7 - .5 : 1), Math.sin(a) * R * (ov ? .75 : bz ? .7 : 1.15), (ov ? 1.15 : bz ? 1.35 : 1.95) * (far ? 1.4 : 1), i < 3 ? d : 0, r); } if (ov && sea > 0 && !far) for (i = 0; i < 16; i++) { a = r() * 6.28; var ph = r() * 2 - .8; b.add(G.ico0, 0xd82a1c, Math.cos(a) * 1.95 * Math.cos(ph * .8), 3.1 + ph * 1.1, Math.sin(a) * 1.95 * Math.cos(ph * .8), 0, 0, 0, .17); } }
    }
    var out = b.build(), uv = new Float32Array(b.v * 2); for (i = 0; i < b.v; i++) { uv[i * 2] = UV[i] ? UV[i][0] : .5; uv[i * 2 + 1] = UV[i] ? UV[i][1] : .9; } out.setAttribute('uv', new T.BufferAttribute(uv, 2)); return out;
  }

  /* ---------- pozemky ---------- */
  var info = new Uint8Array(IN * IN * 4), far = new Uint8Array(IN * IN * 4), cache = {}, meshes = {}, ctx = null, KN = { m: 0, w: 1, y: 2, f: 3, l: 4, v: 5 };
  W.ctx = function () { return ctx; };
  /* stav poľa st: 0 strnisko, 1 poorané, 2 zasiate, 3 zrelé */
  function gen(i, j) {
    var o = ctx.set[i + ',' + j]; if (o) return o; var r = P.rng(P.hash(i * 911 + ctx.seed, j * 677 + ctx.seed * 3)), B = BIO[ctx.bio], k = r.weighted(B.mix); if (k === 'l' && Math.abs(i) + Math.abs(j) < 2) k = 'm'; if (k === 'l' && ctx.ponds >= 3) k = 'm'; if (k === 'l') ctx.ponds++;
    if (k === 'f') { var se = ctx.sea, st = se === 3 ? r.int(0, 1) : se === 0 ? r.pick([1, 2, 2]) : se === 1 ? r.pick([3, 3, 2, 0]) : r.pick([0, 1, 1, 3]); return { k: 'f', c: r.pick(B.crops), st: st, g: st === 2 ? r.range(.15, .8) : st === 3 ? 1 : 0 }; } return { k: k };
  }
  W.plot = function (i, j) { var k = i + ',' + j; return cache[k] || (cache[k] = gen(i, j)); };
  function wr(i, j) {
    if (i < -32 || j < -32 || i > 31 || j > 31) return; var p = W.plot(i, j), o = ((j + 32) * IN + i + 32) * 4, B = BIO[ctx.bio], cr = CR[p.c || 0], co; info[o] = KN[p.k] === undefined ? 2 : KN[p.k]; info[o + 1] = 255; info[o + 2] = 0; info[o + 3] = 0;
    if (p.k === 'f') { co = new T.Color(p.st === 0 ? 0xb89a58 : p.st === 1 ? B.soil : 0); if (p.st >= 2) { var g = new T.Color(cr.yg), y = new T.Color(cr.far), s = new T.Color(B.soil); co.copy(s).lerp(g, C(p.g * 1.4, 0, 1)); if (p.st === 3) co.copy(y); info[o + 1] = p.c; info[o + 2] = C(p.g, 0, 1) * 255; } info[o + 3] = p.st === 1 ? 255 : p.st === 2 ? 200 - p.g * 120 : 90; far[o] = co.r * 255; far[o + 1] = co.g * 255; far[o + 2] = co.b * 255; }
  }
  W.setPlot = function (i, j, o) { ctx.set[i + ',' + j] = cache[i + ',' + j] = o; wr(i, j); U.uInfo.value.needsUpdate = U.uFar.value.needsUpdate = true; };
  W.redo = function (i, j) { drop(i + ',' + j); W.lastK = ''; };
  function drop(k) { var m = meshes[k]; if (m) { W.root.remove(m.o); m.o.traverse(function (q) { if (q.geometry && !q.geometry.keep) q.geometry.dispose(); }); delete meshes[k]; } }

  /* ctx: { seed, bio, sea, set, home } */
  W.reset = function (c) {
    for (var k in meshes) drop(k); cache = {}; ctx = W.cx = c; W.extra = []; c.set = c.set || {}; c.ponds = 0; var B = BIO[c.bio], r = P.rng(c.seed * 7 + 1), se = SEAS[c.sea], i, j;
    [[900, 1], [430, .5], [260, .3], [165, .15], [88, .05]].forEach(function (q, n) { var a = r() * 6.28, w = 6.28 / q[0]; wv[n].set(Math.cos(a) * w, Math.sin(a) * w, r() * 6.28, q[1] * B.amp); }); wp.set(r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28);
    for (i = 0; i < 6; i++) { pads[i].set(1e6, 0, 1, 0); padD[i] = 0; } W.np = 0; W.pad(0, 0, 60, 45, 62, 0);
    U.uMt.value = B.mt; var gt = c_(se.t), dry = c.bio === 6 || c.bio === 2 ? .4 : 1; U.uG1.value.copy(c_(B.g[0])).lerp(gt, se.k * dry); U.uG2.value.copy(c_(B.g[1])).lerp(gt, se.k * dry); U.uSoil.value.copy(c_(B.soil)); U.uSnow.value = c.snow ? 1 : 0; U.uAct.value.set(999, 999); W.act = null;
    for (k in c.set) { var q = k.split(','); if (c.set[k].pad) W.pad(+q[0], +q[1], 60, 45, c.set[k].pad, c.set[k].dep || 0); }
    for (i = -32; i < 32; i++) for (j = -32; j < 32; j++) { wr(i, j); if (cache[i + ',' + j].k === 'l' && !c.set[i + ',' + j] && W.np < 6 && Math.abs(i) < 5 && Math.abs(j) < 6) W.pad(i, j, 60, 45, 30, 2.6); }
    U.uInfo.value.needsUpdate = U.uFar.value.needsUpdate = true; W.water.forEach(function (w) { w.visible = false; }); var n = 0; for (i = 0; i < 6; i++) if (padD[i] > 0) { var wm = W.water[n++]; wm.visible = true; wm.position.set(pads[i].x, pads[i].w - .75, pads[i].y); wm.scale.setScalar(pads[i].z * .95); }
    setTrees(B, c.sea); W.lastK = ''; if (P.PA) { P.PA.clear(); P.PG.clear(); }
  };
  W.pad = function (i, j, u, v, r, dep) { if (W.np >= 6) return; var p = W.xz(i * PU + u, j * PV + v), h = W.H(p.x, p.z); pads[W.np].set(p.x, p.z, r, i === 0 && j === 0 ? 0 : h); padD[W.np++] = dep || 0; };
  var trs = {}, TN = 520;
  function setTrees(B, sea) {
    var need = B.tr.concat(['ker', 'ovocny']), k; for (k in trs) { ['a', 'b'].forEach(function (q) { W.scene.remove(trs[k][q]); trs[k][q].geometry.dispose(); trs[k][q].dispose(); }); } trs = {};
    need.forEach(function (n) { if (trs[n]) return; var a = new T.InstancedMesh(treeGeo(n, sea, 0), P.mat.tree, TN), b = new T.InstancedMesh(treeGeo(n, sea, 1), P.mat.tree, 900); a.castShadow = true; a.receiveShadow = false; a.frustumCulled = b.frustumCulled = false; a.count = b.count = 0; trs[n] = { a: a, b: b }; W.scene.add(a, b); });
  }
  function treesOf(i, j) {
    var p = W.plot(i, j); if (p.tr) return p.tr; var L = p.tr = [], r = P.rng(P.hash(i * 31 + ctx.seed * 5, j * 57 + 9)), B = BIO[ctx.bio], n, k, q; function put(t, u, v, s) { q = W.at(i, j, u, v); if (W.roadD(q.x, q.z) < 2) return; L.push({ t: t, x: q.x, y: q.y - .1, z: q.z, s: s, r: r() * 6.28 }); }
    if (p.k === 'w') { n = W.quality ? 46 : 30; for (k = 0; k < n; k++) put(r.pick(B.tr), 9 + r() * 102, 9 + r() * 72, .8 + r() * .6); for (k = 0; k < 8; k++) put('ker', 7 + r() * 106, 7 + r() * 76, .8 + r() * .5); }
    else if (p.k === 'm') { n = r.int(1, 7); for (k = 0; k < n; k++) put(r.pick(B.tr), 10 + r() * 100, 10 + r() * 70, .8 + r() * .7); for (k = 0; k < 4; k++) put('ker', 8 + r() * 104, 8 + r() * 74, .7 + r() * .6); }
    else if (p.k === 'l') { for (k = 0; k < 14; k++) { var a = r() * 6.28; put(r() < .5 ? 'ker' : r.pick(B.tr), 60 + Math.cos(a) * (37 + r() * 12), 45 + Math.sin(a) * (32 + r() * 6), .7 + r() * .6); } }
    else if (p.k === 'f' || p.k === 'v') { if (r() < .55) for (k = 0; k < 7; k++) if (r() < .75) put(r() < .4 ? 'ker' : r.pick(B.tr), 6, 14 + k * 10 + r() * 4, .7 + r() * .5); if (r() < .4) for (k = 0; k < 9; k++) if (r() < .7) put(r() < .5 ? 'ker' : r.pick(B.tr), 16 + k * 10.5 + r() * 4, 84, .7 + r() * .5); }
    if (p.k === 'y') { put(B.tr[0], 9, 46, 1.1); put(B.tr[0], 10, 72, 1); put(B.tr[0], 111, 74, 1.1); put('ker', 34, 10, 1); put('ker', 40, 10, .9); }
    if (p.trees) p.trees.forEach(function (t) { put(t[0], t[1], t[2], t[3]); }); return L;
  }
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3(), _y = new T.Vector3(0, 1, 0);
  /* volá sa pri pohybe: stromy a stavby okolo hráča */
  W.stream = function (x, z, force) {
    var a = W.loc(x, z), k = a.i + ',' + a.j, Q = W.quality, ri = Q ? 5 : 3, rj = Q ? 6 : 4, i, j, n; var kk = k + Math.floor(x / 40) + '|' + Math.floor(z / 40); if (kk === W.lastK && !force) return; W.lastK = kk;
    var cn = {}; for (n in trs) cn[n] = [0, 0]; W.solids.length = 0;
    for (i = a.i - ri; i <= a.i + ri; i++) for (j = a.j - rj; j <= a.j + rj; j++) { var L = treesOf(i, j); for (n = 0; n < L.length; n++) { var t = L[n], d = Math.hypot(t.x - x, t.z - z); if (t.gone) continue; var o = trs[t.t], w = d < (Q ? 150 : 80) ? 0 : 1, c = cn[t.t]; if (!o || c[w] >= (w ? 900 : TN)) continue; _m.compose(_p.set(t.x, t.y, t.z), _q.setFromAxisAngle(_y, t.r), _s.setScalar(t.s)); (w ? o.b : o.a).setMatrixAt(c[w]++, _m); if (d < 130 && t.t !== 'ker') W.solids.push({ x: t.x, z: t.z, r: .55 * t.s, t: t }); } }
    for (n in trs) { trs[n].a.count = cn[n][0]; trs[n].b.count = cn[n][1]; trs[n].a.instanceMatrix.needsUpdate = trs[n].b.instanceMatrix.needsUpdate = true; }
    var keep = {}; for (i = a.i - 4; i <= a.i + 4; i++) for (j = a.j - 5; j <= a.j + 5; j++) { var p = W.plot(i, j); if (!P.B.has(p)) continue; var key = i + ',' + j; keep[key] = 1; if (!meshes[key]) { var m = P.B.plot(i, j, p, BIO[ctx.bio], P.rng(P.hash(i * 77 + ctx.seed, j * 41 + 2)), ctx); W.root.add(m.o); meshes[key] = m; if (!force) break; } }
    for (k in meshes) if (!keep[k]) drop(k); else if (Math.abs(meshes[k].x - x) < 200 && Math.abs(meshes[k].z - z) < 200) meshes[k].sol.forEach(function (s) { W.solids.push(s); });
    W.extra.forEach(function (s) { W.solids.push(s); });
  };
  W.mesh = function (i, j) { return meshes[i + ',' + j]; };

  /* ---------- pracovné pole: mriežka 1 m, kanály R pôda, G rastlina, B špeciál, A maska ---------- */
  /* opt: i,j,area,shape,holes:[{u,v,r}],crop,plant(0..1),soil,spec,base */
  W.field = function (o) {
    var n = FW * FH, d = new Uint8Array(n * 4), r = P.rng(o.seed || 1), cnt = 0, u, v, k, s = Math.min(1, Math.sqrt((o.area || 9999) / (FW * FH * .97))), a = 52 * s, b = 37 * s, sh = o.shape || 0, cu = 52, cv = 37, N = P.makeNoise((o.seed || 1) + 5);
    for (v = 0; v < FH; v++) for (u = 0; u < FW; u++) {
      var x = (u + .5 - cu) / a, y = (v + .5 - cv) / b, inn = Math.abs(x) <= 1 && Math.abs(y) <= 1; if (sh === 1) inn = x * x + y * y < 1.12 && inn; else if (sh === 2) inn = inn && !(x > .1 && y > .1); else if (sh === 3) inn = inn && Math.abs(x) < 1 - .45 * (y * .5 + .5); else if (sh === 4) inn = inn && y > -1 + .7 * Math.abs(x) - .2; else if (sh === 5) inn = Math.hypot(x, y) < .82 + .25 * N(Math.atan2(y, x) * 1.6 + 9, 3);
      if (inn && o.holes) for (k = 0; k < o.holes.length; k++) if (Math.hypot(u + .5 - o.holes[k].u, v + .5 - o.holes[k].v) < o.holes[k].r) inn = false;
      k = (v * FW + u) * 4; if (inn) { cnt++; d[k + 3] = 255; d[k] = (o.soil || 0) * 255; d[k + 1] = (o.plant || 0) * (225 + 30 * r()); d[k + 2] = 0; }
    }
    var tx = new T.DataTexture(d, FW, FH, T.RGBAFormat); tx.minFilter = tx.magFilter = T.LinearFilter; tx.generateMipmaps = false; tx.needsUpdate = true; if (U.uState.value) U.uState.value.dispose(); U.uState.value = tx; U.uAct.value.set(o.i, o.j); U.uPave.value = o.pave ? 1 : 0;
    var F = W.act = { i: o.i, j: o.j, d: d, tx: tx, n: cnt, o: o, cu: cu, cv: cv, a: a, b: b, dirty: false }; W.crop(o.crop === undefined ? 0 : o.crop, o.hs); U.uStub.value.copy(c_(o.stub || 0xb0945a)); U.uSpec.value.copy(c_(o.spec || 0x14100c)); return F;
  };
  W.crop = function (c, hs, weed) { U.uActT.value.set(c, hs || 1, weed || 0); U.uCrop.value.copy(c_(c < 10 ? CR[c].far : 0x7ca040)); if (W.act) W.act.crop = c; };
  W.f2w = function (F, u, v) { return W.at(F.i, F.j, MG + u, MG + v); };
  W.w2f = function (F, x, z) { var a = W.uv(x, z); return [a[0] - F.i * PU - MG, a[1] - F.j * PV - MG]; };
  /* prejdenie nástroja: obdĺžnik šírky w medzi predošlou a novou polohou; fn(k,d) → true ak sa bunka zmenila */
  W.swath = function (F, x0, z0, x1, z1, w, ang, fn) {
    var c = Math.cos(ang), s = -Math.sin(ang), L = Math.max(1, Math.hypot(x1 - x0, z1 - z0)), n = Math.ceil(L / .7), m = Math.ceil(w / .7), ch = 0, d = F.d; for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; for (var j = 0; j <= m; j++) { var o = (j / m - .5) * (w + .3), p = W.w2f(F, x + c * o, z + s * o), u = Math.floor(p[0]), v = Math.floor(p[1]); if (u < 0 || v < 0 || u >= FW || v >= FH) continue; var k = (v * FW + u) * 4; if (d[k + 3] > 100 && fn(k, d)) ch++; } } if (ch) F.dirty = true; return ch;
  };
  W.cellAt = function (F, x, z) { var p = W.w2f(F, x, z), u = Math.floor(p[0]), v = Math.floor(p[1]); return u < 0 || v < 0 || u >= FW || v >= FH ? -1 : (v * FW + u) * 4; };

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
    var t = W.tuft.u; t.sunC.value.copy(W.sun.color).multiplyScalar(W.sun.intensity * .5); t.amb.value.copy(W.hemi.color).multiplyScalar(W.hemi.intensity * .62); W.spot.intensity = W.dark * 5; t.hlI.value = W.dark * 1.3;
  };
  function mkRain() { var n = 700, p = new Float32Array(n * 6), r = P.rng(2); for (var i = 0; i < n; i++) { p[i * 6] = p[i * 6 + 3] = (r() - .5) * 60; p[i * 6 + 1] = (r() - .5) * 40; p[i * 6 + 4] = p[i * 6 + 1] + 1; p[i * 6 + 2] = p[i * 6 + 5] = (r() - .5) * 60; } var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); var o = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xdfe8f4, transparent: true, opacity: .35, fog: false, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 7; return o; }
  var bolt = null, flash = 0;
  W.bolt = function (x, y, z) {
    var p = [], r = Math.random, bx = x, bz = z, g = 0, n = 12, L1 = [[x, y, z]]; for (var i = 1; i <= n; i++) { bx += (r() - .5) * 40; bz += (r() - .5) * 40; L1.push([bx, y + (g - y) * i / n, bz]); }
    for (i = 0; i < n; i++) for (var k = -1; k <= 1; k++) p.push(L1[i][0] + k * 1.2, L1[i][1], L1[i][2], L1[i + 1][0] + k * 1.2, L1[i + 1][1], L1[i + 1][2]);
    if (bolt) { W.scene.remove(bolt); bolt.geometry.dispose(); } var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(p, 3)); bolt = new T.LineSegments(ge, new T.LineBasicMaterial({ color: 0xf2f0ff, fog: false, transparent: true })); bolt.frustumCulled = false; bolt.t = .35; W.scene.add(bolt); flash = 1;
    var d = Math.hypot(x - P.cam.position.x, z - P.cam.position.z); setTimeout(function () { P.A.thunder(C(1.1 - d / 2200, .2, .9)); }, Math.min(1800, d));
  };

  W.setQuality = function () { if (W.tuft) { W.scene.remove(W.tuft); W.tuft.geometry.dispose(); } W.tuft = W.quality ? tuftMesh(118, 1) : tuftMesh(62, 1.45); W.scene.add(W.tuft); if (W.tod) W.env(W.tod, W.wx); if (ctx) { for (var k in cache) delete cache[k].tr; } W.lastK = ''; };
  W.init = function (scene) {
    W.scene = scene; W.root = new T.Group(); scene.add(W.root); scene.fog = new T.FogExp2(0xffffff, .0003); W.atlas = atlas(); P.mat.tree.map = P.leafTex(); P.mat.tree.alphaTest = .4; P.mat.tree.side = T.DoubleSide; P.mat.tree.needsUpdate = true; P.mat.tree.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nfloat nd=length(vViewPosition);if(nd<7.&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.98,78.2)))*437.)>(nd-3.)/4.)discard;'); };
    ['uInfo', 'uFar'].forEach(function (n, k) { var t = new T.DataTexture(k ? far : info, IN, IN, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; U[n].value = t; });
    W.sky = P.makeSky(); scene.add(W.sky); W.ground = groundMesh(); scene.add(W.ground); W.water = []; var cg = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2); for (var i = 0; i < 5; i++) { var w = new T.Mesh(cg, P.mat.water); w.visible = false; scene.add(w); W.water.push(w); }
    W.sun = new T.DirectionalLight(0xffffff, 2); scene.add(W.sun, W.sun.target); W.hemi = new T.HemisphereLight(0xffffff, 0x888888, .7); scene.add(W.hemi); W.spot = new T.SpotLight(0xffeec8, 0, 90, .62, .7, .6); scene.add(W.spot, W.spot.target);
    var c = W.sun.shadow.camera; c.left = c.bottom = -52; c.right = c.top = 52; c.near = 10; c.far = 420; W.sun.shadow.mapSize.set(2048, 2048); W.sun.shadow.bias = -.0006; W.sun.shadow.normalBias = .12;
    P.PA = new P.Parts(460, false); P.PG = new P.Parts(200, true); scene.add(P.PA.o, P.PG.o); W.rain = mkRain(); scene.add(W.rain); W.setQuality();
  };
  W.update = function (dt, cam, focus, fw) { // fw = smer jazdy {x,z}
    P.U.time.value += dt; var p = cam.position, t = P.U.time.value; P.U.cam.value.copy(p); W.sky.position.copy(p); W.ground.position.set(Math.round(p.x / 5) * 5, 0, Math.round(p.z / 5) * 5);
    var q = 1.500; W.sun.target.position.set(Math.round(focus.x / q) * q, focus.y, Math.round(focus.z / q) * q); W.sun.position.copy(W.sun.target.position).addScaledVector(P.U.sunDir.value, 200); P.PA.update(dt); P.PG.update(dt);
    var u = W.tuft.u, vx = focus.x - p.x, vz = focus.z - p.z, l = Math.hypot(vx, vz) || 1, R = u.uL.value * .36, a = W.uv(p.x + vx / l * R, p.z + vz / l * R); u.uC.value.set(a[0], a[1]); u.uE.value.copy(p);
    if (W.act && W.act.dirty) { W.act.dirty = false; W.act.tx.needsUpdate = true; }
    if (W.rainOn) { var ar = W.rain.geometry.attributes.position.array, v = W.rainOn === 2 ? 5 : 30, ln = W.rainOn === 2 ? .12 : 1.5; W.rain.position.copy(p); var rx = -fw.x + (W.rainOn === 2 ? 2 : 4), ry = -v, rz = -fw.z; for (var i = 0; i < ar.length; i += 6) { var x = ar[i] + rx * dt, y = ar[i + 1] + ry * dt, z = ar[i + 2] + rz * dt; x = ((x + 30) % 60 + 60) % 60 - 30; y = ((y + 20) % 40 + 40) % 40 - 20; z = ((z + 30) % 60 + 60) % 60 - 30; ar[i] = x; ar[i + 1] = y; ar[i + 2] = z; ar[i + 3] = x - rx * .022 * ln; ar[i + 4] = y - ry * .022 * ln + (W.rainOn === 2 ? .08 : 0); ar[i + 5] = z - rz * .022 * ln; } W.rain.geometry.attributes.position.needsUpdate = true; }
    if (W.wx === 'burka' && (W.boltT -= dt) < 0) { W.boltT = 3 + Math.random() * 6; var A = Math.random() * 6.28, D = 500 + Math.random() * 1200; W.bolt(p.x + Math.cos(A) * D, 380, p.z + Math.sin(A) * D); }
    if (flash > 0) flash = Math.max(0, flash - dt * 3.2); W.hemi.intensity = W.hemi0 * (1 + flash * 2.2); if (bolt) { bolt.t -= dt; bolt.material.opacity = Math.random() < .3 ? .4 : 1; if (bolt.t < 0) { W.scene.remove(bolt); bolt.geometry.dispose(); bolt = null; } }
    for (var k in meshes) { var m = meshes[k]; if (m.spin) m.spin.forEach(function (s) { s[0].rotation[s[1]] += s[2] * dt; }); if (m.smoke && Math.random() < dt * 3 && Math.abs(m.x - p.x) < 260 && Math.abs(m.z - p.z) < 260) { var s0 = m.smoke[Math.random() * m.smoke.length | 0]; P.PA.add(s0.x, s0.y, s0.z, .8, 1.6, 0, 5, .6, 3.4, .75, .75, .78, .35); } }
  };
})();
