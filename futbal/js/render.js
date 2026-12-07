'use strict';
/* ===== Zlatý pohár – kreslenie štadióna, hráčov a lopty ===== */
const cv=$('c'),g=cv.getContext('2d');
let W=800,H=600,DPR=1;
function resize(){DPR=Math.min(window.devicePixelRatio||1,TOUCH?1.5:2);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);g.setTransform(DPR,0,0,DPR,0,0);camSetup()}
window.addEventListener('resize',()=>setTimeout(resize,60));

// rozmery ihriska (metre)
const L=80,PW=50,GW=7.5,GH=2.5,GD=1.8,BRD=1.6;// dĺžka, šírka, bránka šírka/výška/hĺbka, odstup mantinelov
const HX=L/2,HY=PW/2;

/* ---------- kamera (perspektíva z hlavnej tribúny) ---------- */
const CAM={x:0,y:0,D:72,h:33,F:800,hor:0,vw:44,zoom:1};
function camSetup(){const land=W/H>1.15;CAM.vw=(land?44:28)*CAM.zoom;CAM.F=W*CAM.D/CAM.vw;camHor()}
function camHor(){CAM.hor=H*.54-CAM.h*CAM.F/(CAM.D+CAM.y)}
function camFollow(tx,ty,dt,snap){const k=snap?1:Math.min(1,dt*2.6);CAM.x+=(tx-CAM.x)*k;CAM.y+=(ty-CAM.y)*Math.min(1,dt*1.8*(snap?99:1));
  const lim=Math.max(0,HX+6-CAM.vw*.5);CAM.x=clamp(CAM.x,-lim,lim);CAM.y=clamp(CAM.y,-HY*.45,HY*.25);camHor()}
function P(x,y,z){const d=CAM.D+y,p=CAM.F/d;return{x:W/2+(x-CAM.x)*p,y:CAM.hor+(CAM.h-(z||0))*p,p}}
function unP(sx,sy){const d=CAM.h*CAM.F/Math.max(1,sy-CAM.hor);return{x:CAM.x+(sx-W/2)*d/CAM.F,y:d-CAM.D}}

/* ---------- prostredie / počasie ---------- */
// 0 deň leto, 1 západ slnka jeseň, 2 noc zima (sneh)
const ATM=[
 {sky:['#5fa8e8','#b9dcf5'],g1:'#3f9a3c',g2:'#4aa646',out:'#2f6e31',stand:'#596270',light:0,shadow:'rgba(0,0,0,.28)',tint:null,fx:null},
 {sky:['#3a2a5c','#f08a4b'],g1:'#4e8f33',g2:'#5a9c3a',out:'#3d6a2a',stand:'#4e4352',light:0,shadow:'rgba(30,0,0,.3)',tint:'rgba(255,120,40,.10)',fx:'leaves'},
 {sky:['#05070f','#16213a'],g1:'#2f7f3a',g2:'#378a42',out:'#1d3b24',stand:'#22262f',light:1,shadow:'rgba(0,0,0,.35)',tint:'rgba(10,20,60,.18)',fx:'snow'}
];
let atm=ATM[0],atmI=0;
function setAtm(i){atmI=i;atm=ATM[i];buildCrowd()}

// textúra trávy
const grassTex=(()=>{const c=mkCanvas(128,128),q=c.getContext('2d');for(let i=0;i<2200;i++){const v=Math.random();q.fillStyle=v<.5?'rgba(0,0,0,.25)':'rgba(255,255,255,.18)';q.fillRect(Math.random()*128,Math.random()*128,1,1+Math.random()*2)}return c})();
let grassPat=null;

// divákov
let CROWD=[];
const SEATC=['#e53935','#1e88e5','#fdd835','#ffffff','#43a047','#fb8c00','#8e24aa','#212121','#f48fb1','#90a4ae'];
function buildCrowd(){CROWD=[];for(let r=0;r<16;r++){const y=HY+BRD+3+r*1.05,z=1.2+r*.75;for(let x=-HX-14;x<HX+14;x+=.75+Math.random()*.4){
  if(Math.random()<.1)continue;CROWD.push({x:x+Math.random()*.3,y,z,c:pick(SEATC),s:Math.random()*6.28,hx:Math.random()<.3})}}}
let crowdJump=0;// 0..1 ako veľmi diváci skáču

// reklamné tabule (vymyslené)
const ADS=[['ZLATÝ POHÁR','#0d47a1','#ffd54f'],['MAŤKO ⚽','#b71c1c','#ffffff'],['ADAMKO ⚽','#1b5e20','#ffffff'],['GÓÓÓL!','#4a148c','#ffeb3b'],['TATRY','#263238','#80deea'],['FUTBAL','#e65100','#ffffff']];

function poly(pts,fill){g.beginPath();for(let i=0;i<pts.length;i++){const q=pts[i];if(i)g.lineTo(q.x,q.y);else g.moveTo(q.x,q.y)}g.closePath();if(fill){g.fillStyle=fill;g.fill()}}
function lineW(a,b,w,col){const p=P(a[0],a[1],a[2]||0),q=P(b[0],b[1],b[2]||0);g.strokeStyle=col;g.lineWidth=Math.max(1,w*(p.p+q.p)/2);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke()}

function drawStadium(){
  // obloha
  const sk=g.createLinearGradient(0,0,0,H*.5);sk.addColorStop(0,atm.sky[0]);sk.addColorStop(1,atm.sky[1]);g.fillStyle=sk;g.fillRect(0,0,W,H);
  if(atmI===2){g.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<40;i++){const x=(i*137.5)%W,y=(i*61.7)%(H*.25);g.fillRect(x,y,1.5,1.5)}}
  // strecha a tribúna (vzadu)
  const yb=HY+BRD;
  const t0=P(-HX-30,yb+1,0),t1=P(HX+30,yb+1,0),t2=P(HX+30,yb+19,14),t3=P(-HX-30,yb+19,14);
  poly([t0,t1,t2,t3],atm.stand);
  const r0=P(-HX-30,yb+19,17.5),r1=P(HX+30,yb+19,17.5),r2=P(HX+30,yb+8,17),r3=P(-HX-30,yb+8,17);
  poly([r3,r2,r1,r0],atmI===2?'#0d0f14':'#2b2f36');
  g.fillStyle=atmI===2?'rgba(255,255,230,.9)':'rgba(255,255,255,.25)';for(let x=-HX-24;x<=HX+24;x+=8){const a=P(x,yb+8,16.8);g.fillRect(a.x-6,a.y-1,12,3)}
  // diváci
  const D=CAM.D,F=CAM.F,cxw=CAM.x,hor=CAM.hor,hh=CAM.h,w2=W/2;
  for(let i=0;i<CROWD.length;i++){const c=CROWD[i];const d=D+c.y,p=F/d;const sx=w2+(c.x-cxw)*p;if(sx<-10||sx>W+10)continue;
    const bob=crowdJump>0?Math.max(0,Math.sin(T*9+c.s))*crowdJump*.5:Math.sin(T*1.5+c.s)*.03;
    const sy=hor+(hh-c.z-bob)*p;const s=p*.42;g.fillStyle=c.c;g.fillRect(sx-s*.5,sy-s*1.1,s,s*1.1);g.fillStyle='#e9c3a0';g.fillRect(sx-s*.3,sy-s*1.6,s*.6,s*.5);
    if(c.hx&&crowdJump>.3){g.fillStyle='#e9c3a0';g.fillRect(sx-s*.6,sy-s*2,s*.15,s*.8);g.fillRect(sx+s*.45,sy-s*2,s*.15,s*.8)}}
  // okolie
  const o0=P(-HX-40,yb,0),o1=P(HX+40,yb,0),o2=P(HX+40,-HY-14,0),o3=P(-HX-40,-HY-14,0);poly([o0,o1,o2,o3],atm.out);
  // tráva so pruhmi
  const gx0=-HX-BRD,gx1=HX+BRD,gy0=-HY-BRD,gy1=HY+BRD;
  for(let i=0,x=gx0;x<gx1;x+=5,i++){const x2=Math.min(gx1,x+5);poly([P(x,gy0,0),P(x2,gy0,0),P(x2,gy1,0),P(x,gy1,0)],i%2?atm.g1:atm.g2)}
  if(!grassPat)grassPat=g.createPattern(grassTex,'repeat');
  g.save();g.globalAlpha=.5;poly([P(gx0,gy0,0),P(gx1,gy0,0),P(gx1,gy1,0),P(gx0,gy1,0)],grassPat);g.restore();
  if(atmI===2){// sneh na okrajoch
    g.save();g.globalAlpha=.55;poly([P(gx0,gy1-1.2,0),P(gx1,gy1-1.2,0),P(gx1,gy1,0),P(gx0,gy1,0)],'#eef4ff');poly([P(gx0,gy0,0),P(gx1,gy0,0),P(gx1,gy0+1,0),P(gx0,gy0+1,0)],'#eef4ff');g.restore()}
  // čiary
  const lc='rgba(255,255,255,.88)',lw=.12;
  g.lineCap='round';
  const rect=[[-HX,-HY],[HX,-HY],[HX,HY],[-HX,HY],[-HX,-HY]];for(let i=0;i<4;i++)lineW(rect[i],rect[i+1],lw,lc);
  lineW([0,-HY],[0,HY],lw,lc);
  circ(0,0,7,lc,lw);dot(0,0,.25,lc);
  for(const s of[-1,1]){const gx=s*HX;
    lineW([gx,-13],[gx-s*13,-13],lw,lc);lineW([gx-s*13,-13],[gx-s*13,13],lw,lc);lineW([gx-s*13,13],[gx,13],lw,lc);
    lineW([gx,-6.5],[gx-s*4.5,-6.5],lw,lc);lineW([gx-s*4.5,-6.5],[gx-s*4.5,6.5],lw,lc);lineW([gx-s*4.5,6.5],[gx,6.5],lw,lc);
    dot(gx-s*9,0,.22,lc);
    arcW(gx-s*9,0,7,s>0?Math.PI*.7:-Math.PI*.3,s>0?Math.PI*1.3:Math.PI*.3,lc,lw,s)}
  g.lineCap='butt';
  // mantinely (zadný a bočné)
  board(-HX-BRD,yb,HX+BRD,yb,0);
  board(-HX-BRD,-HY-BRD,-HX-BRD,-GW/2-.3,1);board(-HX-BRD,GW/2+.3,-HX-BRD,yb,1);
  board(HX+BRD,-HY-BRD,HX+BRD,-GW/2-.3,1);board(HX+BRD,GW/2+.3,HX+BRD,yb,1);
  // reflektory
  if(atm.light){for(const s of[-1,1]){const b=P(s*(HX+8),yb+10,0),t=P(s*(HX+8),yb+10,26);g.strokeStyle='#444a55';g.lineWidth=Math.max(2,.5*t.p);g.beginPath();g.moveTo(b.x,b.y);g.lineTo(t.x,t.y);g.stroke();
    const gl=g.createRadialGradient(t.x,t.y,0,t.x,t.y,t.p*9);gl.addColorStop(0,'rgba(255,255,240,.95)');gl.addColorStop(.15,'rgba(255,255,220,.5)');gl.addColorStop(1,'rgba(255,255,200,0)');g.fillStyle=gl;g.fillRect(t.x-t.p*9,t.y-t.p*9,t.p*18,t.p*18);
    g.fillStyle='#fffbe6';g.fillRect(t.x-t.p*1.6,t.y-t.p*.8,t.p*3.2,t.p*1.4)}}
}
function circ(x,y,r,col,w){g.strokeStyle=col;g.beginPath();for(let i=0;i<=48;i++){const a=i/48*6.2832,q=P(x+Math.cos(a)*r,y+Math.sin(a)*r,0);if(i)g.lineTo(q.x,q.y);else{g.moveTo(q.x,q.y);g.lineWidth=Math.max(1,w*q.p)}}g.stroke()}
function arcW(x,y,r,a0,a1,col,w,s){g.strokeStyle=col;g.beginPath();let first=true;for(let i=0;i<=24;i++){const a=a0+(a1-a0)*i/24,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if((px-x)*s<= 0)continue;
  // len časť mimo pokutového územia
  if(Math.abs(px)>HX-13&&Math.abs(px)<=HX)continue;const q=P(px,py,0);if(first){g.moveTo(q.x,q.y);g.lineWidth=Math.max(1,w*q.p);first=false}else g.lineTo(q.x,q.y)}g.stroke()}
function dot(x,y,r,col){const q=P(x,y,0);g.fillStyle=col;g.beginPath();g.ellipse(q.x,q.y,r*q.p,r*q.p*.45,0,0,7);g.fill()}
function board(x0,y0,x1,y1,side){const hgt=.95,len=hyp(x1-x0,y1-y0),n=Math.max(1,Math.round(len/12));
  for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;const ax=lerp(x0,x1,a),ay=lerp(y0,y1,a),bx=lerp(x0,x1,b),by=lerp(y0,y1,b);
    const ad=ADS[(i+(side?3:0)+Math.round(x0))%ADS.length&7]||ADS[0];
    const p0=P(ax,ay,0),p1=P(bx,by,0),p2=P(bx,by,hgt),p3=P(ax,ay,hgt);poly([p0,p1,p2,p3],ad[1]);
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.stroke();
    if(!side){const mx=(p0.x+p1.x)/2,my=(p0.y+p3.y)/2,fs=(p0.y-p3.y)*.62;if(fs>5){g.fillStyle=ad[2];g.font='900 '+fs.toFixed(1)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ad[0],mx,my+fs*.05)}}}}

/* ---------- bránka ---------- */
function drawGoal(s,front){const gx=s*HX,bx=s*(HX+GD),y0=-GW/2,y1=GW/2,col='#f7f7f7';
  if(!front){// sieť
    g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;
    for(let i=0;i<=10;i++){const y=lerp(y0,y1,i/10);const a=P(bx,y,0),b=P(bx,y,GH*.8),c=P(gx,y,GH);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(c.x,c.y);g.stroke()}
    for(let j=0;j<=5;j++){const z=GH*.8*j/5;const a=P(bx,y0,z),b=P(bx,y1,z);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
    for(const y of[y0,y1])for(let i=0;i<=4;i++){const x=lerp(gx,bx,i/4),zt=lerp(GH,GH*.8,i/4);const a=P(x,y,0),b=P(x,y,zt);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
    for(let i=0;i<=4;i++){const x=lerp(gx,bx,i/4),zt=lerp(GH,GH*.8,i/4);const a=P(x,y0,zt),b=P(x,y1,zt);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
    // zadné tyče
    lineW([bx,y1,0],[bx,y1,GH*.8],.06,'#d0d0d0');lineW([gx,y1,GH],[bx,y1,GH*.8],.06,'#d0d0d0');
    // zadná žrď
    lineW([gx,y1,0],[gx,y1,GH],.13,col)
  }else{
    lineW([bx,y0,0],[bx,y0,GH*.8],.06,'#d0d0d0');lineW([gx,y0,GH],[bx,y0,GH*.8],.06,'#d0d0d0');
    lineW([gx,y0,0],[gx,y0,GH],.13,col);lineW([gx,y0,GH],[gx,y1,GH],.13,col)}}

/* ---------- hráč ---------- */
function drawPlayer(pl){const q=P(pl.x,pl.y,0),u=q.p;if(q.x<-u*3||q.x>W+u*3)return;
  const kit=pl.kit;
  // tieň
  g.fillStyle=atm.shadow;g.beginPath();g.ellipse(q.x+u*.18,q.y,u*.5,u*.17,0,0,7);g.fill();
  if(pl.ring){g.strokeStyle='rgba(255,224,80,.95)';g.lineWidth=Math.max(2,u*.08);g.beginPath();g.ellipse(q.x,q.y,u*.75,u*.3,0,0,7);g.stroke();
    g.strokeStyle='rgba(255,224,80,.35)';g.lineWidth=Math.max(3,u*.2);g.stroke()}
  g.save();g.translate(q.x,q.y);
  const dir=pl.fx>=0?1:-1;
  let rot=0,ox=0,oy=0;
  if(pl.dive>0){const k=Math.min(1,pl.dive);rot=pl.diveDir*1.35*k;ox=pl.diveDir*u*.4*k;oy=-u*.5*Math.sin(k*Math.PI)*.8}
  if(pl.fall>0){rot=dir*-1.4*Math.min(1,pl.fall*3);}
  if(pl.slide>0){rot=dir*-1.0}
  g.translate(ox,oy);if(rot){g.translate(0,-u*.5);g.rotate(rot);g.translate(0,u*.5)}
  const run=Math.min(1,pl.spd/6),ph=pl.ph;
  const sw=Math.sin(ph)*run,sw2=Math.sin(ph+Math.PI)*run;
  const hipY=-u*.92,shY=-u*1.45;
  const skin=pl.skin;
  const leg=(sx,s,kick)=>{const hx=sx*u*.09;let fx=hx+s*u*.38*dir,fy=-Math.max(0,Math.cos(ph+(s>0?0:Math.PI)))*u*.1*run;
    if(kick){fx=hx+dir*u*.55;fy=-u*.32}
    const kx=(hx+fx)/2+dir*u*.06,ky=hipY*.5+fy*.3;
    g.strokeStyle=skin;g.lineWidth=u*.15;g.lineCap='round';g.beginPath();g.moveTo(hx,hipY);g.lineTo(kx,ky);g.lineTo(fx,fy-u*.06);g.stroke();
    g.strokeStyle=kit.sock||kit.trim;g.lineWidth=u*.16;g.beginPath();g.moveTo(lerp(kx,fx,.25),lerp(ky,fy,.25));g.lineTo(fx,fy-u*.08);g.stroke();
    g.fillStyle='#16181d';g.beginPath();g.ellipse(fx+dir*u*.07,fy-u*.03,u*.14,u*.07,0,0,7);g.fill()};
  const kick=pl.kickT>0;
  leg(-1,sw2,false);leg(1,sw,kick);
  // trenírky
  g.fillStyle=kit.shorts;rr(g,-u*.25,hipY-u*.08,u*.5,u*.3,u*.06);g.fill();
  g.fillStyle='rgba(0,0,0,.18)';g.fillRect(-u*.02,hipY+u*.05,u*.04,u*.17);
  // ruky (zadná)
  const arm=(sx,s,up)=>{const ax=sx*u*.25,ay=shY+u*.06;let hx=ax+(-s)*u*.3*dir,hy=ay+u*.5;if(up){hx=ax+sx*u*.2;hy=ay-u*.5}
    if(pl.gk&&pl.dive>0){hx=ax+dir*u*.1;hy=ay-u*.55}
    g.strokeStyle=skin;g.lineWidth=u*.12;g.lineCap='round';g.beginPath();g.moveTo(ax,ay);g.lineTo(hx,hy);g.stroke();
    g.strokeStyle=kit.shirt;g.lineWidth=u*.16;g.beginPath();g.moveTo(ax,ay);g.lineTo(lerp(ax,hx,.38),lerp(ay,hy,.38));g.stroke();
    if(pl.gk){g.fillStyle=kit.trim;g.beginPath();g.arc(hx,hy,u*.09,0,7);g.fill()}};
  const up=pl.cheer>0;
  arm(-1,sw,up);
  // trup
  const sg=g.createLinearGradient(0,shY,0,hipY);sg.addColorStop(0,shade(kit.shirt,.18));sg.addColorStop(1,shade(kit.shirt,-.22));g.fillStyle=sg;
  g.beginPath();g.moveTo(-u*.27,shY);g.lineTo(u*.27,shY);g.lineTo(u*.23,hipY);g.lineTo(-u*.23,hipY);g.closePath();g.fill();
  g.fillStyle=kit.trim;g.fillRect(-u*.27,shY,u*.54,u*.05);g.fillRect(-u*.25,shY+u*.05,u*.04,u*.48);g.fillRect(u*.21,shY+u*.05,u*.04,u*.48);
  if(u>9){g.fillStyle=kit.trim;g.font='800 '+(u*.26).toFixed(1)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(pl.num,0,shY+u*.27)}
  arm(1,sw2,up);
  // hlava
  const hy=shY-u*.2;
  g.fillStyle=skin;g.fillRect(-u*.05,shY-u*.1,u*.1,u*.12);
  g.beginPath();g.arc(0,hy,u*.15,0,7);g.fill();
  g.fillStyle=pl.hair;g.beginPath();g.arc(0,hy-u*.02,u*.155,Math.PI*1.05,Math.PI*1.95+(pl.fy>.5?Math.PI*.9:0));g.closePath();g.fill();
  if(pl.fy<=.5&&u>8){g.fillStyle='#22140c';g.beginPath();g.arc(dir*u*.05,hy,u*.022,0,7);g.arc(dir*u*.05-u*.06,hy,u*.022,0,7);g.fill()}
  g.restore();
  if(pl.arrow){const a=P(pl.x,pl.y,2.35+Math.sin(T*6)*.12);g.fillStyle='#ffe050';g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=1.5;g.beginPath();g.moveTo(a.x,a.y+u*.22);g.lineTo(a.x-u*.2,a.y-u*.08);g.lineTo(a.x+u*.2,a.y-u*.08);g.closePath();g.fill();g.stroke();
    if(pl.tag){g.font='800 '+Math.max(11,u*.32).toFixed(0)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='bottom';g.lineWidth=3;g.strokeText(pl.tag,a.x,a.y-u*.12);g.fillText(pl.tag,a.x,a.y-u*.12)}}
}

/* ---------- lopta ---------- */
function drawBall(b,scale){scale=scale||1;const s=P(b.x,b.y,0),u=s.p;g.fillStyle=atm.shadow;g.beginPath();g.ellipse(s.x+b.z*u*.15,s.y,u*.3*scale,u*.11*scale,0,0,7);g.fill();
  const q=P(b.x,b.y,b.z+.24*scale);drawBallIcon(g,q.x,q.y,Math.max(3,u*.25*scale),b.rot);
  if(b.trail>0){g.strokeStyle='rgba(255,255,255,'+(b.trail*.5).toFixed(2)+')';g.lineWidth=u*.18;g.lineCap='round';const t=P(b.x-b.vx*.06,b.y-b.vy*.06,b.z-b.vz*.06+.24);g.beginPath();g.moveTo(t.x,t.y);g.lineTo(q.x,q.y);g.stroke();g.lineCap='butt'}}

/* ---------- častice a počasie ---------- */
let PARTS=[];
function confetti(n){for(let i=0;i<n;i++)PARTS.push({x:Math.random()*W,y:-20-Math.random()*H*.4,vx:rnd(-40,40),vy:rnd(80,220),r:rnd(0,6.28),vr:rnd(-8,8),c:pick(['#ffd54f','#ef5350','#42a5f5','#66bb6a','#ffffff','#ab47bc']),s:rnd(5,10),life:4})}
function burst(x,y,n,col){for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(60,260);PARTS.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,r:0,vr:rnd(-5,5),c:col||pick(['#ffd54f','#fff','#ffecb3']),s:rnd(3,7),life:1.2,star:1})}}
let WX=[];
function weather(dt){if(atm.fx==='snow'){while(WX.length<110)WX.push({x:Math.random()*W,y:Math.random()*H,v:rnd(30,70),s:rnd(1.5,3.5),w:rnd(0,6)});g.fillStyle='rgba(255,255,255,.85)';for(const f of WX){f.y+=f.v*dt;f.x+=Math.sin(T+f.w)*15*dt;if(f.y>H){f.y=-5;f.x=Math.random()*W}g.fillRect(f.x,f.y,f.s,f.s)}}
  else if(atm.fx==='leaves'){while(WX.length<26)WX.push({x:Math.random()*W,y:Math.random()*H,v:rnd(25,55),s:rnd(4,8),w:rnd(0,6),c:pick(['#e07b24','#c1440e','#e6b422','#8d5524'])});for(const f of WX){f.y+=f.v*dt;f.x+=(Math.sin(T*1.3+f.w)*30+20)*dt;if(f.y>H||f.x>W){f.y=-5;f.x=Math.random()*W}g.save();g.translate(f.x,f.y);g.rotate(T*2+f.w);g.fillStyle=f.c;g.beginPath();g.ellipse(0,0,f.s,f.s*.45,0,0,7);g.fill();g.restore()}}
  else WX.length=0}
function drawParts(dt){for(let i=PARTS.length-1;i>=0;i--){const p=PARTS[i];p.life-=dt;if(p.life<=0){PARTS.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.star?260:20)*dt;p.r+=p.vr*dt;
  g.save();g.globalAlpha=Math.min(1,p.life*1.5);g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;if(p.star){g.beginPath();g.arc(0,0,p.s*.5,0,7);g.fill()}else g.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);g.restore()}}
function tintOverlay(){if(atm.tint){g.fillStyle=atm.tint;g.fillRect(0,0,W,H)}
  if(atm.light){const c=P(CAM.x,0,0);const gr=g.createRadialGradient(c.x,c.y,W*.1,c.x,c.y,W*.8);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,20,.35)');g.fillStyle=gr;g.fillRect(0,0,W,H)}}

/* ---------- veľký nápis ---------- */
function bigText(t,y,size,col,alpha){g.save();g.globalAlpha=alpha==null?1:alpha;g.font='900 '+size+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*.14;g.strokeStyle='rgba(0,0,0,.6)';g.strokeText(t,W/2,y);
  const gr=g.createLinearGradient(0,y-size/2,0,y+size/2);gr.addColorStop(0,'#fffbe0');gr.addColorStop(.5,col||'#ffd54f');gr.addColorStop(1,'#d18b00');g.fillStyle=gr;g.fillText(t,W/2,y);g.restore()}
