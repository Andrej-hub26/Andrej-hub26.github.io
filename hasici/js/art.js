'use strict';
/* ===== Kreslenie: sprajty, postavy, autá, budovy, ikony ===== */
const SPR={};
function sprite(name,size,stops){if(SPR[name])return SPR[name];const cv=D.createElement('canvas');cv.width=cv.height=size;const c=cv.getContext('2d');const h=size/2;c.fillStyle=rg(c,h,h,0,h,stops);c.fillRect(0,0,size,size);SPR[name]=cv;return cv}
function spr(c,name,x,y,r){const s=SPRDEF[name]();c.drawImage(s,x-r,y-r,r*2,r*2)}
const SPRDEF={
  flame:()=>sprite('flame',64,[0,'rgba(255,236,160,.95)',.22,'rgba(255,190,60,.85)',.5,'rgba(250,105,18,.5)',1,'rgba(200,35,0,0)']),
  flame2:()=>sprite('flame2',64,[0,'rgba(255,150,40,.9)',.45,'rgba(225,60,12,.5)',1,'rgba(130,10,0,0)']),
  glow:()=>sprite('glow',128,[0,'rgba(255,160,50,.55)',.35,'rgba(255,100,25,.25)',1,'rgba(255,60,0,0)']),
  blue:()=>sprite('blue',64,[0,'rgba(200,230,255,1)',.2,'rgba(80,150,255,.7)',1,'rgba(30,80,255,0)']),
  red:()=>sprite('redg',64,[0,'rgba(255,220,200,1)',.2,'rgba(255,60,40,.7)',1,'rgba(255,0,0,0)']),
  smoke:()=>sprite('smoke',64,[0,'rgba(58,56,58,.6)',.55,'rgba(70,68,70,.32)',1,'rgba(80,80,82,0)']),
  steam:()=>sprite('steam',64,[0,'rgba(245,248,252,.7)',.55,'rgba(235,240,245,.35)',1,'rgba(230,235,240,0)']),
  drop:()=>sprite('drop',32,[0,'rgba(250,253,255,1)',.45,'rgba(160,210,255,.85)',1,'rgba(90,150,235,0)']),
  foam:()=>sprite('foam',32,[0,'rgba(255,255,255,1)',.6,'rgba(244,248,252,.92)',1,'rgba(225,235,245,0)']),
  spark:()=>sprite('spark',32,[0,'rgba(255,255,240,1)',.3,'rgba(255,230,120,.8)',1,'rgba(255,160,0,0)']),
  light:()=>sprite('light',128,[0,'rgba(255,240,200,.55)',.5,'rgba(255,220,160,.18)',1,'rgba(255,200,120,0)'])
};

/* ---------- paleta ročných období ---------- */
const SEAS={
  spr:{sky:['#7db7e2','#d9eef7'],grass:['#86b84c','#5d8f33'],leaf:['#7fbf4a','#5a9a32','#a9d86a'],blossom:'#f7d2e0',far:'#9fb7c4'},
  sum:{sky:['#5d9fd6','#cfe8f5'],grass:['#6f9f3a','#4d7a27'],leaf:['#4f8a2e','#3a6d22','#78ad44'],far:'#8eabbd'},
  aut:{sky:['#8fb1cc','#efe1c8'],grass:['#9a9a46','#6f7030'],leaf:['#d98a2b','#b85a1f','#e8b547'],far:'#a9b2b6'},
  win:{sky:['#a9bfd3','#e8eef4'],grass:['#eef3f8','#cfd9e4'],leaf:null,far:'#b8c6d2'}
};

/* ---------- obloha, oblaky, kopce ---------- */
function sky(c,w,h,se,night){const p=SEAS[se]||SEAS.sum;
  c.fillStyle=night?lg(c,0,0,0,h,[0,'#071026',.6,'#1b2a52',1,'#3a3f63']):lg(c,0,0,0,h,[0,p.sky[0],.75,p.sky[1],1,p.sky[1]]);c.fillRect(0,0,w,h);
  if(night){const r=srand(7);for(let i=0;i<120;i++){c.fillStyle='rgba(255,255,255,'+(.3+r()*.6)+')';circ(c,r()*w,r()*h*.55,r()*1.4+.3);c.fill()}
    c.fillStyle=rg(c,w*.82,90,0,60,[0,'rgba(255,250,225,1)',.45,'rgba(250,245,215,.95)',.6,'rgba(250,240,200,.12)',1,'rgba(250,240,200,0)']);circ(c,w*.82,90,60);c.fill()}
  else{c.fillStyle=rg(c,w*.86,80,0,180,[0,'rgba(255,253,235,.9)',.12,'rgba(255,248,215,.6)',1,'rgba(255,240,200,0)']);c.fillRect(0,0,w,h*.6)}}
function cloud(c,x,y,s,a){c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=a==null?.9:a;
  const g=lg(c,0,-40,0,30,[0,'#ffffff',1,'#d7e2ec']);c.fillStyle=g;c.beginPath();[[0,0,34],[38,-12,30],[72,2,26],[-34,6,24],[20,10,30],[54,12,24]].forEach(b=>{c.moveTo(b[0]+b[2],b[1]);c.arc(b[0],b[1],b[2],0,TAU)});c.fill();c.restore()}
function hills(c,w,y,col,amp,seed,step){const r=srand(seed);c.fillStyle=col;c.beginPath();c.moveTo(0,VH);let yy=y;for(let x=0;x<=w+step;x+=step){yy=y-amp*(.5+.5*Math.sin(x*.004+seed)+r()*.35);c.lineTo(x,yy)}c.lineTo(w,VH);c.closePath();c.fill()}
function cityFar(c,w,base,col,seed,night){const r=srand(seed);let x=-20;while(x<w){const bw=40+r()*70,bh=60+r()*150;c.fillStyle=col;c.fillRect(x,base-bh,bw,bh);
  if(r()<.3){c.fillRect(x+bw*.4,base-bh-18,6,18)}
  c.fillStyle=night?'rgba(255,215,120,.7)':'rgba(255,255,255,.18)';for(let yy=base-bh+10;yy<base-12;yy+=16)for(let xx=x+6;xx<x+bw-8;xx+=12)if(r()<(night?.35:.6))c.fillRect(xx,yy,5,8);x+=bw+r()*8}}

/* ---------- stromy ---------- */
function tree(c,x,y,s,se,seed,o){o=o||{};const r=srand(seed||1),p=SEAS[se]||SEAS.sum;c.save();c.translate(x,y);c.scale(s,s);
  c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.ellipse(0,0,70,10,0,0,TAU);c.fill();
  c.fillStyle=lg(c,-14,0,14,0,[0,'#5a3d26',.5,'#7a5636',1,'#4a301c']);c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(-9,-60,-8,-120);c.lineTo(8,-120);c.quadraticCurveTo(9,-60,16,0);c.closePath();c.fill();
  c.strokeStyle='#5d4029';c.lineCap='round';[[-6,-100,-50,-150,7],[6,-110,48,-165,7],[0,-120,-10,-190,6],[-30,-140,-60,-175,4],[30,-150,62,-185,4]].forEach(b=>{c.lineWidth=b[4];c.beginPath();c.moveTo(b[0],b[1]);c.lineTo(b[2],b[3]);c.stroke()});
  if(!p.leaf||o.bare){c.strokeStyle='#5d4029';c.lineWidth=2;for(let i=0;i<16;i++){const a=-PI/2+(r()-.5)*2.2,l=40+r()*40,bx=(r()-.5)*60,by=-150-r()*40;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+Math.cos(a)*l,by+Math.sin(a)*l);c.stroke()}
    if(se==='win'){c.fillStyle='#f6f9fc';[[-50,-152,22],[48,-168,20],[-10,-192,16],[0,-123,14]].forEach(b=>{c.beginPath();c.ellipse(b[0],b[1],b[2],5,0,PI,TAU);c.fill()})}
    c.restore();return}
  const blobs=[];for(let i=0;i<13;i++){const a=r()*TAU,d=r()*62;blobs.push([Math.cos(a)*d*1.15,-175+Math.sin(a)*d*.75,30+r()*22])}
  blobs.sort((a,b)=>a[1]-b[1]);
  c.fillStyle=p.leaf[1];blobs.forEach(b=>{circ(c,b[0],b[1]+6,b[2]);c.fill()});
  blobs.forEach(b=>{c.fillStyle=rg(c,b[0]-b[2]*.35,b[1]-b[2]*.4,2,b[2]*1.1,[0,p.leaf[2],.55,p.leaf[0],1,p.leaf[1]]);circ(c,b[0],b[1],b[2]);c.fill()});
  if(p.blossom){c.fillStyle=p.blossom;for(let i=0;i<40;i++){circ(c,(r()-.5)*150,-175+(r()-.5)*110,2+r()*2.5);c.fill()}}
  c.restore()}
function pine(c,x,y,s,se,seed,o){o=o||{};const r=srand(seed||3);c.save();c.translate(x,y);c.scale(s,s);
  c.fillStyle='#4b3320';c.fillRect(-6,-30,12,30);
  const burnt=o.burnt||0,base=se==='aut'?['#3f6a3a','#2c4f2c','#5b8a4b']:['#355f34','#244525','#4f8445'];
  for(let i=0;i<5;i++){const yy=-20-i*30,w=56-i*10;c.fillStyle=lg(c,-w,0,w,0,[0,base[1],.5,base[2],1,base[1]]);c.beginPath();c.moveTo(-w,yy);c.lineTo(0,yy-58);c.lineTo(w,yy);c.quadraticCurveTo(0,yy+10,-w,yy);c.fill();
    if(se==='win'){c.fillStyle='#f3f7fb';c.beginPath();c.moveTo(-w*.8,yy-6);c.lineTo(0,yy-50);c.lineTo(w*.5,yy-14);c.quadraticCurveTo(0,yy-12,-w*.8,yy-6);c.fill()}}
  if(burnt>0){c.globalAlpha=burnt*.85;c.fillStyle='#1d1612';for(let i=0;i<5;i++){const yy=-20-i*30,w=56-i*10;c.beginPath();c.moveTo(-w,yy);c.lineTo(0,yy-58);c.lineTo(w,yy);c.fill()}c.globalAlpha=1}
  c.restore()}
function bush(c,x,y,s,se,seed){const p=SEAS[se]||SEAS.sum,r=srand(seed);c.save();c.translate(x,y);c.scale(s,s);const L=p.leaf||['#8a8a7a','#6a6a5c','#a8a898'];
  for(let i=0;i<6;i++){const bx=(r()-.5)*60,by=-14-r()*14,br=14+r()*10;c.fillStyle=rg(c,bx-4,by-6,2,br,[0,L[2],.6,L[0],1,L[1]]);circ(c,bx,by,br);c.fill()}
  if(se==='win'){c.fillStyle='#f4f8fb';c.beginPath();c.ellipse(0,-30,34,8,0,PI,TAU);c.fill()}c.restore()}

/* ---------- auto hasičov ---------- */
function wheel(c,x,y,r,rot){c.fillStyle='#1c1c1f';circ(c,x,y,r);c.fill();c.fillStyle=lg(c,x,y-r,x,y+r,[0,'#d8dde2',1,'#7c838b']);circ(c,x,y,r*.55);c.fill();
  c.strokeStyle='#5c636b';c.lineWidth=r*.08;for(let i=0;i<6;i++){const a=rot+i*TAU/6;c.beginPath();c.moveTo(x+Math.cos(a)*r*.18,y+Math.sin(a)*r*.18);c.lineTo(x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.5);c.stroke()}
  c.fillStyle='#41464d';circ(c,x,y,r*.18);c.fill()}
function shutter(c,x,y,w,h){c.fillStyle=lg(c,x,0,x+w,0,[0,'#a9b0b8',.5,'#e4e8ec',1,'#a2a9b1']);c.fillRect(x,y,w,h);c.fillStyle='rgba(60,70,80,.28)';for(let yy=y+5;yy<y+h;yy+=6)c.fillRect(x,yy,w,1.2);c.fillStyle='#6d747c';c.fillRect(x+w*.3,y+h-9,w*.4,4)}
function truck(c,x,y,s,kind,o){o=o||{};const t=o.t||0;c.save();c.translate(x,y);c.scale(s*(o.flip?-1:1),s);
  c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(0,2,205,13,0,0,TAU);c.fill();
  const top=kind==='reb'?-128:kind==='tech'?-172:-160;
  c.fillStyle='#26282c';c.fillRect(-180,-66,366,24);
  const red=lg(c,0,top,0,-48,[0,'#f2503f',.4,'#d72c20',1,'#9a1711']);
  c.fillStyle=red;rr(c,-188,top,278,-48-top,6);c.fill();
  const n=3,cw=(268-16)/n;for(let i=0;i<n;i++)shutter(c,-180+i*(cw+4)+2,top+12,cw-4,-48-top-30);
  c.fillStyle='#8a120d';c.fillRect(-188,-60,278,4);
  // reflexný pás
  c.fillStyle='#f6d32f';c.fillRect(-188,-56,278,6);c.fillStyle='#fff';for(let xx=-184;xx<88;xx+=24)c.fillRect(xx,-56,10,6);
  // zadné šrafy
  for(let i=0;i<5;i++){c.fillStyle=i%2?'#f6d32f':'#d72c20';c.beginPath();c.moveTo(-188,top+20+i*14);c.lineTo(-180,top+12+i*14);c.lineTo(-180,top+26+i*14);c.lineTo(-188,top+34+i*14);c.fill()}
  // kabína
  c.fillStyle=lg(c,0,-170,0,-48,[0,'#f2503f',.45,'#d72c20',1,'#9a1711']);c.beginPath();c.moveTo(92,-48);c.lineTo(92,-166);c.lineTo(164,-166);c.quadraticCurveTo(186,-164,190,-146);c.lineTo(198,-96);c.lineTo(198,-48);c.closePath();c.fill();
  const glass=lg(c,0,-160,0,-104,[0,'#d8f0fb',.35,'#88b8d4',1,'#2f5a78']);c.fillStyle=glass;
  c.beginPath();c.moveTo(102,-156);c.lineTo(150,-156);c.lineTo(150,-106);c.lineTo(102,-106);c.closePath();c.fill();
  c.beginPath();c.moveTo(158,-156);c.lineTo(178,-156);c.quadraticCurveTo(184,-152,186,-142);c.lineTo(192,-106);c.lineTo(158,-106);c.closePath();c.fill();
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=3;c.beginPath();c.moveTo(110,-112);c.lineTo(128,-152);c.stroke();
  if(o.driver){c.fillStyle='#f0c49e';circ(c,128,-124,9);c.fill();c.fillStyle=o.driver;c.beginPath();c.arc(128,-128,11,PI,TAU);c.fill();c.fillRect(116,-129,24,4)}
  c.strokeStyle='#8a120d';c.lineWidth=2;c.beginPath();c.moveTo(154,-100);c.lineTo(154,-52);c.stroke();c.fillStyle='#e8e8e8';c.fillRect(138,-92,12,4);
  c.fillStyle='#f6d32f';c.fillRect(92,-56,106,6);c.fillStyle='#fff';for(let xx=96;xx<196;xx+=24)c.fillRect(xx,-56,10,6);
  c.fillStyle='#fff';c.font='bold 15px -apple-system,Helvetica,Arial';c.textAlign='center';c.fillText('HASIČI',122,-70);
  c.fillStyle='#2b2d31';c.fillRect(186,-66,16,18);c.fillStyle=lg(c,0,-66,0,-46,[0,'#f3f5f7',1,'#8f979f']);rr(c,182,-50,22,10,3);c.fill();
  c.fillStyle='#fff6c8';rr(c,192,-90,8,14,3);c.fill();c.fillStyle='#f39a22';c.fillRect(193,-74,6,5);
  c.fillStyle='#222';c.fillRect(196,-130,6,22);c.fillRect(194,-132,8,4);
  // druh auta
  if(kind==='cas'){c.fillStyle='#b9bfc6';c.fillRect(-172,top-9,240,4);c.fillRect(-172,top-3,240,3);c.fillStyle='#8e959c';for(let xx=-168;xx<64;xx+=14)c.fillRect(xx,top-9,3,9);
    c.fillStyle='#ccd1d6';c.fillRect(40,top-22,10,22);c.save();c.translate(45,top-24);c.rotate(-.35);c.fillStyle=lg(c,0,-5,0,5,[0,'#f3f4f5',1,'#8c939a']);rr(c,0,-5,40,10,4);c.fill();c.restore()}
  if(kind==='tech'){c.fillStyle='#e58a1e';c.save();c.translate(-120,top-6);rr(c,0,-12,190,14,4);c.fill();c.fillStyle='#c46c10';rr(c,20,-26,150,12,4);c.fill();c.fillStyle='#3a3d42';c.fillRect(-14,-20,24,22);c.fillStyle='#f2c215';c.fillRect(160,-30,12,32);c.restore();
    c.fillStyle='#4a4e55';c.fillRect(196,-64,10,12)}
  if(kind==='reb'){c.fillStyle='#3a3d42';rr(c,-80,top-22,76,22,6);c.fill();c.fillStyle='#55595f';c.fillRect(-60,top-30,36,10);
    if(!o.noLad){c.save();c.translate(-40,top-30);c.fillStyle='#e2b524';c.fillRect(-140,-8,370,4);c.fillRect(-140,3,370,4);c.fillStyle='#c9cdd2';for(let xx=-136;xx<226;xx+=13)c.fillRect(xx,-4,2.4,7);c.fillStyle='#41454b';circ(c,0,0,10);c.fill();c.restore()}
    const out=o.out||0;if(out>0){[-176,70].forEach(ox=>{c.fillStyle='#d8dce0';c.fillRect(ox,-50,14,50*out-4);c.fillStyle='#2b2d31';c.fillRect(ox-8,-50+50*out-6,30,6)})}}
  // svetlá
  const ph=o.lights?(Math.floor(t*6)%2):-1;
  c.fillStyle='#1a1c20';rr(c,100,-176,74,10,4);c.fill();
  [[108,-176,0],[166,-176,1],[-178,top-6,1]].forEach(L=>{c.fillStyle=ph===L[2]?'#e8f4ff':'#2d5fbf';c.beginPath();c.arc(L[0],L[1],7,PI,TAU);c.fill()});
  // kolesá
  c.fillStyle='#1b1b1e';[-128,-58,124].forEach(wx=>{c.beginPath();c.arc(wx,-30,38,PI,TAU);c.fill()});
  const wr=o.wrot||0;[-128,-58,124].forEach(wx=>wheel(c,wx,-30,30,wr));
  c.restore();
  if(ph>=0){c.save();c.globalCompositeOperation='lighter';const sc=s*(o.flip?-1:1);[[108,-176,0],[166,-176,1],[-178,top-6,1]].forEach(L=>{if(ph===L[2])spr(c,'blue',x+L[0]*sc,y+L[1]*s,52*s)});c.restore()}}
/* rebrík s košom; vracia polohu koša */
function ladder(c,px,py,ang,len,s){const dx=Math.cos(ang),dy=-Math.sin(ang);c.save();c.translate(px,py);c.rotate(-ang);
  const segs=Math.max(1,Math.ceil(len/150));
  for(let i=0;i<segs;i++){const w=(16-i*2)*s,x0=i*(len/segs)-(i?14:0),x1=Math.min(len,(i+1)*(len/segs)+10);
    c.fillStyle='rgba(0,0,0,.15)';c.fillRect(x0,-w/2+3,x1-x0,w);
    c.fillStyle=lg(c,0,-w/2,0,w/2,[0,'#f8e27a',.5,'#e2b524',1,'#9f7a12']);c.fillRect(x0,-w/2,x1-x0,3.5*s);c.fillRect(x0,w/2-3.5*s,x1-x0,3.5*s);
    c.fillStyle='#c9cdd2';for(let xx=x0+6;xx<x1-3;xx+=13*s)c.fillRect(xx,-w/2+3*s,2.4*s,w-6*s)}
  c.fillStyle='#41454b';circ(c,0,0,12*s);c.fill();c.fillStyle='#8a9097';circ(c,0,0,5*s);c.fill();
  c.restore();
  const bx=px+dx*len,by=py+dy*len;basket(c,bx,by,s);return[bx,by]}
function basket(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#d0d4d9';c.fillRect(-3,-4,6,14);
  c.fillStyle=lg(c,0,8,0,40,[0,'#f04a3a',1,'#a3170f']);rr(c,-34,8,68,30,4);c.fill();
  c.strokeStyle='#e5e8eb';c.lineWidth=3;c.strokeRect(-34,-10,68,18);c.beginPath();for(let xx=-22;xx<=22;xx+=11){c.moveTo(xx,-10);c.lineTo(xx,8)}c.stroke();
  c.fillStyle='#f6d32f';c.fillRect(-34,26,68,4);c.restore()}
/* ---------- hasič ---------- */
function ff(c,x,y,s,o){o=o||{};const helm=o.helm||'#d62b20',aim=o.aim==null?-.4:o.aim,t=o.t||0;c.save();c.translate(x,y);c.scale(s*(o.flip?-1:1),s);
  const walk=o.walk?Math.sin(t*10)*8:0;
  c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.ellipse(0,0,26,6,0,0,TAU);c.fill();
  const sx=2,sy=-98,nx=sx+Math.cos(aim)*40,ny=sy+Math.sin(aim)*40;
  if(o.hose){c.strokeStyle='#e9e1c9';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(nx-Math.cos(aim)*6,ny-Math.sin(aim)*6);c.bezierCurveTo(nx-30,ny+40,-40,-20,-60,-2);c.stroke();c.strokeStyle='rgba(0,0,0,.15)';c.lineWidth=2;c.stroke()}
  // nohy
  const leg=(lx,a)=>{c.save();c.translate(lx,-56);c.rotate(a);c.fillStyle='#232c40';rr(c,-8,0,16,50,6);c.fill();c.fillStyle='#f6d32f';c.fillRect(-8,30,16,4);c.fillStyle='#d9dde2';c.fillRect(-8,34,16,2);c.fillStyle='#16161a';rr(c,-9,46,22,12,4);c.fill();c.restore()};
  leg(-7,walk*.02);leg(8,-walk*.02);
  // trup
  c.fillStyle=lg(c,-20,0,20,0,[0,'#1f283b',.5,'#2c3954',1,'#1d2537']);rr(c,-19,-108,38,58,10);c.fill();
  c.fillStyle='#f6d32f';c.fillRect(-19,-74,38,5);c.fillRect(-19,-92,38,5);c.fillStyle='#e3e7eb';c.fillRect(-19,-69,38,2);c.fillRect(-19,-87,38,2);
  c.fillStyle='#16161a';c.fillRect(-19,-56,38,5);
  // ruky
  c.strokeStyle='#26324a';c.lineWidth=10;c.lineCap='round';
  if(o.hose||o.point){const ex=nx-Math.cos(aim)*10,ey=ny-Math.sin(aim)*10;c.beginPath();c.moveTo(-10,-100);c.quadraticCurveTo(-4,-80,ex-4,ey+4);c.stroke();c.beginPath();c.moveTo(12,-100);c.lineTo(ex+6,ey-2);c.stroke();
    if(o.hose){c.save();c.translate(nx,ny);c.rotate(aim);c.fillStyle=lg(c,0,-6,0,6,[0,'#f2f4f6',1,'#7f868d']);rr(c,-14,-6,34,12,4);c.fill();c.fillStyle='#2b2d31';c.fillRect(-18,-7,8,14);c.fillStyle='#d62b20';c.fillRect(2,-8,6,16);c.restore()}
    c.fillStyle='#2a1e16';circ(c,ex-4,ey+4,6);c.fill();circ(c,ex+6,ey-2,6);c.fill()}
  else if(o.wave){const wa=Math.sin(t*8)*.5;c.beginPath();c.moveTo(-12,-100);c.lineTo(-18,-60);c.stroke();c.beginPath();c.moveTo(12,-100);c.lineTo(12+Math.cos(-1.2+wa)*34,-100+Math.sin(-1.2+wa)*34);c.stroke();c.fillStyle='#2a1e16';circ(c,12+Math.cos(-1.2+wa)*36,-100+Math.sin(-1.2+wa)*36,6);c.fill()}
  else{c.beginPath();c.moveTo(-14,-100);c.lineTo(-18-walk*.3,-60);c.stroke();c.beginPath();c.moveTo(14,-100);c.lineTo(18+walk*.3,-60);c.stroke();c.fillStyle='#2a1e16';circ(c,-18-walk*.3,-58,6);c.fill();circ(c,18+walk*.3,-58,6);c.fill()}
  // hlava + prilba
  c.fillStyle='#f0c49e';circ(c,4,-120,12);c.fill();c.fillStyle='#d9a882';circ(c,14,-118,3.5);c.fill();
  c.fillStyle='#2a1e16';circ(c,9,-122,1.8);c.fill();c.strokeStyle='#a5674a';c.lineWidth=1.5;c.beginPath();c.arc(8,-115,4,.2,1.4);c.stroke();
  c.fillStyle=lg(c,0,-150,0,-120,[0,'#ffffff',.08,helm,1,shade(helm,-.35)]);c.beginPath();c.ellipse(1,-128,17,15,0,PI,TAU);c.fill();
  c.fillStyle=shade(helm,-.25);c.beginPath();c.ellipse(1,-127,22,4.5,0,0,TAU);c.fill();
  c.fillStyle='rgba(255,215,80,.45)';c.beginPath();c.moveTo(6,-130);c.quadraticCurveTo(20,-128,18,-114);c.lineTo(8,-114);c.closePath();c.fill();
  c.fillStyle='#f6d32f';c.fillRect(-10,-136,22,3);c.restore()}
function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;if(k<0){r*=1+k;g*=1+k;b*=1+k}else{r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k}return'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}

/* ---------- ľudia, mačka ---------- */
function person(c,x,y,s,o){o=o||{};const t=o.t||0,sk=o.skin||'#f0c49e';c.save();c.translate(x,y);c.scale(s*(o.flip?-1:1),s);
  const k=o.kid?.72:1;c.scale(k,k);const walk=o.walk?Math.sin(t*10)*9:0;
  if(!o.upper){c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(0,0,22,5,0,0,TAU);c.fill();
    c.strokeStyle=o.pants||'#3b4a6b';c.lineWidth=11;c.lineCap='round';c.beginPath();c.moveTo(-6,-52);c.lineTo(-6-walk*.4,-6);c.moveTo(6,-52);c.lineTo(6+walk*.4,-6);c.stroke();
    c.fillStyle='#2b2320';rr(c,-13-walk*.4,-8,15,8,3);c.fill();rr(c,0+walk*.4,-8,15,8,3);c.fill()}
  c.fillStyle=o.shirt||'#4f8fd6';rr(c,-16,-104,32,56,10);c.fill();c.fillStyle='rgba(0,0,0,.12)';c.fillRect(-16,-62,32,14);
  c.strokeStyle=o.shirt||'#4f8fd6';c.lineWidth=9;c.lineCap='round';
  if(o.wave){const a=Math.sin(t*9)*.5;c.beginPath();c.moveTo(12,-98);c.lineTo(12+Math.cos(-1.3+a)*32,-98+Math.sin(-1.3+a)*32);c.stroke();c.fillStyle=sk;circ(c,12+Math.cos(-1.3+a)*35,-98+Math.sin(-1.3+a)*35,5.5);c.fill();
    c.beginPath();c.moveTo(-12,-98);c.lineTo(-12-Math.cos(-1.3-a)*30,-98+Math.sin(-1.3-a)*30);c.stroke();c.fillStyle=sk;circ(c,-12-Math.cos(-1.3-a)*33,-98+Math.sin(-1.3-a)*33,5.5);c.fill()}
  else if(o.hold){c.beginPath();c.moveTo(-12,-96);c.lineTo(8,-70);c.moveTo(12,-96);c.lineTo(18,-72);c.stroke()}
  else{c.beginPath();c.moveTo(-13,-98);c.lineTo(-17-walk*.3,-58);c.moveTo(13,-98);c.lineTo(17+walk*.3,-58);c.stroke();c.fillStyle=sk;circ(c,-17-walk*.3,-56,5);c.fill();circ(c,17+walk*.3,-56,5);c.fill()}
  c.fillStyle=sk;c.fillRect(-4,-110,8,8);circ(c,0,-122,14);c.fill();
  c.fillStyle=o.hair||'#5a3a22';c.beginPath();c.arc(0,-125,14.5,PI*1.05,TAU*1.0);c.fill();if(o.long){c.fillRect(-15,-126,6,26);c.fillRect(9,-126,6,26)}
  c.fillStyle='#2a1e16';circ(c,-5,-122,1.9);c.fill();circ(c,5,-122,1.9);c.fill();
  c.strokeStyle='#9b4a3a';c.lineWidth=1.8;c.beginPath();if(o.sad)c.arc(0,-110,4,PI*1.15,PI*1.85);else c.arc(0,-117,5,.25*PI,.75*PI);c.stroke();
  if(o.cheek!==false){c.fillStyle='rgba(240,120,110,.3)';circ(c,-9,-117,3.5);c.fill();circ(c,9,-117,3.5);c.fill()}
  c.restore()}
function cat(c,x,y,s,o){o=o||{};const t=o.t||0;c.save();c.translate(x,y);c.scale(s*(o.flip?-1:1),s);
  const fur='#e48a2c',dk='#b45f17';
  c.strokeStyle=fur;c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(14,-6);c.bezierCurveTo(34,-4,38+Math.sin(t*3)*6,-26,28+Math.sin(t*3)*6,-36);c.stroke();
  c.fillStyle=lg(c,0,-40,0,0,[0,'#f2a54a',1,fur]);c.beginPath();c.ellipse(0,-17,17,18,0,0,TAU);c.fill();
  c.fillStyle='#fff4e6';c.beginPath();c.ellipse(-3,-12,8,11,0,0,TAU);c.fill();
  c.fillStyle=dk;for(let i=0;i<3;i++){c.fillRect(6+i*3,-28+i*7,7,2.5)}
  c.fillStyle=fur;circ(c,-6,-3,5);c.fill();circ(c,6,-3,5);c.fill();
  c.save();c.translate(-2,-42);c.fillStyle=fur;c.beginPath();c.moveTo(-14,-4);c.lineTo(-12,-22);c.lineTo(-3,-10);c.lineTo(5,-11);c.lineTo(13,-22);c.lineTo(14,-3);c.quadraticCurveTo(15,12,0,13);c.quadraticCurveTo(-15,12,-14,-4);c.fill();
  c.fillStyle='#f4a3a0';c.beginPath();c.moveTo(-11,-8);c.lineTo(-11,-17);c.lineTo(-6,-10);c.fill();c.beginPath();c.moveTo(11,-8);c.lineTo(11,-17);c.lineTo(6,-10);c.fill();
  c.fillStyle=dk;c.fillRect(-2,-10,4,7);
  const sc=o.scared;c.fillStyle='#fff';c.beginPath();c.ellipse(-6,0,sc?4.5:4,sc?5:4,0,0,TAU);c.ellipse(6,0,sc?4.5:4,sc?5:4,0,0,TAU);c.fill();
  c.fillStyle='#3b8a3a';circ(c,-6,0,2.8);c.fill();circ(c,6,0,2.8);c.fill();c.fillStyle='#111';c.fillRect(-6.8,-2.4,1.6,4.8);c.fillRect(5.2,-2.4,1.6,4.8);
  c.fillStyle='#e8706c';c.beginPath();c.moveTo(-2,5);c.lineTo(2,5);c.lineTo(0,7.5);c.fill();
  c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1;c.beginPath();c.moveTo(-4,7);c.lineTo(-16,5);c.moveTo(-4,8);c.lineTo(-16,10);c.moveTo(4,7);c.lineTo(16,5);c.moveTo(4,8);c.lineTo(16,10);c.stroke();
  c.restore();c.restore()}
/* ---------- osobné auto ---------- */
function car(c,x,y,s,col,o){o=o||{};c.save();c.translate(x,y);c.scale(s*(o.flip?-1:1),s);if(o.tilt)c.rotate(o.tilt);
  c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(0,1,104,9,0,0,TAU);c.fill();
  const body=lg(c,0,-80,0,-14,[0,shade(col,.35),.4,col,1,shade(col,-.35)]);
  c.fillStyle=body;c.beginPath();c.moveTo(-100,-22);c.lineTo(-102,-48);c.quadraticCurveTo(-98,-58,-80,-60);c.lineTo(-56,-62);c.quadraticCurveTo(-36,-92,-6,-92);c.lineTo(34,-92);c.quadraticCurveTo(52,-90,66,-64);
  if(o.crash){c.lineTo(82,-58);c.lineTo(76,-46);c.lineTo(90,-40);c.lineTo(80,-26);c.lineTo(84,-20)}else{c.quadraticCurveTo(98,-60,102,-46);c.lineTo(102,-22)}
  c.closePath();c.fill();
  c.fillStyle=lg(c,0,-88,0,-62,[0,'#cfe7f4',1,'#4b7290']);c.beginPath();c.moveTo(-48,-62);c.quadraticCurveTo(-32,-86,-8,-86);c.lineTo(-8,-62);c.closePath();c.fill();
  c.beginPath();c.moveTo(-2,-86);c.lineTo(32,-86);c.quadraticCurveTo(46,-84,58,-62);c.lineTo(-2,-62);c.closePath();c.fill();
  if(o.crash){c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1;c.beginPath();c.moveTo(40,-80);c.lineTo(30,-70);c.lineTo(46,-66);c.moveTo(40,-80);c.lineTo(52,-72);c.stroke()}
  if(o.person){c.fillStyle='#f0c49e';circ(c,18,-74,8);c.fill();c.fillStyle=o.person;c.beginPath();c.arc(18,-77,8.5,PI,TAU);c.fill()}
  c.strokeStyle=shade(col,-.45);c.lineWidth=1.6;c.beginPath();c.moveTo(-4,-60);c.lineTo(-4,-24);c.stroke();
  if(o.door!==false){c.beginPath();c.moveTo(58,-60);c.lineTo(58,-24);c.stroke();c.fillStyle='#ddd';c.fillRect(40,-54,10,3)}
  c.fillStyle='#2b2d31';c.fillRect(-104,-28,16,8);c.fillRect(86,-28,18,8);
  c.fillStyle=o.crash?'#6b5a3a':'#fff4c2';rr(c,94,-50,8,9,2);c.fill();c.fillStyle='#d23a2a';rr(c,-104,-52,6,10,2);c.fill();
  c.fillStyle='#1b1b1e';[-62,62].forEach(wx=>{c.beginPath();c.arc(wx,-18,25,PI,TAU);c.fill()});
  const wr=o.wrot||0;wheel(c,-62,-18,19,wr);wheel(c,o.crash?58:62,-18,19,wr);c.restore()}
function carDoor(c,x,y,s,col){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=lg(c,0,-62,0,0,[0,shade(col,.3),1,shade(col,-.35)]);c.beginPath();c.moveTo(-31,-62);c.lineTo(31,-62);c.lineTo(31,0);c.lineTo(-31,0);c.closePath();c.fill();
  c.fillStyle=lg(c,0,-60,0,-36,[0,'#cfe7f4',1,'#4b7290']);c.fillRect(-27,-58,54,22);c.fillStyle='#ddd';c.fillRect(-10,-30,10,3);c.restore()}
function ambulance(c,x,y,s,o){o=o||{};const t=o.t||0;c.save();c.translate(x,y);c.scale(s*(o.flip?-1:1),s);
  c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(0,1,130,10,0,0,TAU);c.fill();
  c.fillStyle=lg(c,0,-150,0,-20,[0,'#ffffff',1,'#cdd3d9']);c.beginPath();c.moveTo(-124,-24);c.lineTo(-124,-146);c.lineTo(60,-146);c.lineTo(88,-104);c.lineTo(124,-92);c.lineTo(126,-24);c.closePath();c.fill();
  for(let i=0;i<10;i++){c.fillStyle=i%2?'#2d6ad8':'#d8e636';c.fillRect(-124+i*24.8,-66,24.8,14);c.fillStyle=i%2?'#d8e636':'#2d6ad8';c.fillRect(-124+i*24.8,-52,24.8,12)}
  c.fillStyle=lg(c,0,-140,0,-100,[0,'#d8f0fb',1,'#3f6a88']);c.beginPath();c.moveTo(62,-138);c.lineTo(84,-104);c.lineTo(62,-104);c.closePath();c.fill();c.fillRect(-104,-130,40,26);
  c.fillStyle='#2d6ad8';c.save();c.translate(-10,-104);for(let i=0;i<3;i++){c.rotate(PI/3);c.fillRect(-4,-17,8,34)}c.restore();
  const ph=Math.floor(t*6)%2;c.fillStyle=ph?'#e8f4ff':'#2d5fbf';c.beginPath();c.arc(-110,-146,7,PI,TAU);c.fill();c.fillStyle=!ph?'#e8f4ff':'#2d5fbf';c.beginPath();c.arc(50,-146,7,PI,TAU);c.fill();
  c.fillStyle='#1b1b1e';[-80,84].forEach(wx=>{c.beginPath();c.arc(wx,-22,27,PI,TAU);c.fill()});[-80,84].forEach(wx=>wheel(c,wx,-22,21,0));
  c.restore();if(o.lights){c.save();c.globalCompositeOperation='lighter';spr(c,'blue',x+(ph?-110:50)*s*(o.flip?-1:1),y-146*s,44*s);c.restore()}}
/* ---------- vrtuľník ---------- */
function heli(c,x,y,s,o){o=o||{};const t=o.t||0;c.save();c.translate(x,y);c.scale(s*(o.flip?-1:1),s);c.rotate(o.tilt||0);
  c.fillStyle='#d72c20';c.beginPath();c.moveTo(-40,-14);c.lineTo(-150,-22);c.lineTo(-150,-8);c.lineTo(-40,8);c.closePath();c.fill();
  c.fillStyle='#b81e14';c.beginPath();c.moveTo(-142,-22);c.lineTo(-160,-56);c.lineTo(-148,-56);c.lineTo(-128,-20);c.fill();
  c.save();c.translate(-152,-30);c.fillStyle='rgba(60,60,70,.35)';circ(c,0,0,20);c.fill();c.strokeStyle='#333';c.lineWidth=3;c.rotate(t*40);c.beginPath();c.moveTo(-20,0);c.lineTo(20,0);c.stroke();c.restore();
  c.fillStyle=lg(c,0,-50,0,40,[0,'#f2503f',.5,'#d72c20',1,'#8f150f']);c.beginPath();c.moveTo(-60,-30);c.quadraticCurveTo(-20,-52,40,-46);c.quadraticCurveTo(86,-40,92,0);c.quadraticCurveTo(90,30,40,34);c.lineTo(-40,30);c.quadraticCurveTo(-66,10,-60,-30);c.fill();
  c.fillStyle='#fff';c.beginPath();c.moveTo(-56,4);c.lineTo(84,8);c.lineTo(82,16);c.lineTo(-52,12);c.fill();
  c.fillStyle=lg(c,0,-40,0,0,[0,'#d8f0fb',1,'#36607e']);c.beginPath();c.moveTo(42,-40);c.quadraticCurveTo(80,-34,86,-4);c.lineTo(46,-4);c.closePath();c.fill();c.fillRect(-10,-34,40,24);
  if(o.pilot){c.fillStyle='#f0c49e';circ(c,58,-20,8);c.fill();c.fillStyle='#f6f6f6';c.beginPath();c.arc(58,-23,9,PI,TAU);c.fill()}
  c.fillStyle='#4a4e55';c.fillRect(-6,-58,22,12);
  c.strokeStyle='#3a3d42';c.lineWidth=4;c.beginPath();c.moveTo(-40,32);c.lineTo(-46,50);c.moveTo(40,32);c.lineTo(46,50);c.moveTo(-70,50);c.lineTo(70,50);c.quadraticCurveTo(80,50,82,42);c.stroke();
  c.restore();
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(o.tilt||0);c.translate(5*(o.flip?-1:1),-58);
  c.fillStyle='rgba(40,40,45,.18)';c.beginPath();c.ellipse(0,0,175,7,0,0,TAU);c.fill();const b=Math.cos(t*35)*170;c.strokeStyle='rgba(30,30,35,.85)';c.lineWidth=5;c.beginPath();c.moveTo(-b,-1);c.lineTo(b,1);c.stroke();c.restore()}
function bucket(c,x,y,s,fill){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=lg(c,-22,0,22,0,[0,'#e26a1c',.5,'#f59a3a',1,'#b8510f']);c.beginPath();c.moveTo(-22,-18);c.lineTo(22,-18);c.lineTo(16,22);c.lineTo(-16,22);c.closePath();c.fill();
  c.fillStyle='#2b2d31';c.fillRect(-23,-20,46,5);if(fill>0){c.fillStyle='#7cc3f2';c.fillRect(-20,-15,40,3)}c.restore()}
/* ---------- drobnosti ---------- */
function hydrant(c,x,y,s,on){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(0,0,22,5,0,0,TAU);c.fill();
  c.fillStyle=lg(c,-14,0,14,0,[0,'#a3170f',.45,'#ee4a3a',1,'#8c120c']);rr(c,-12,-62,24,62,5);c.fill();c.beginPath();c.ellipse(0,-62,14,10,0,PI,TAU);c.fill();
  c.fillStyle='#c9cdd2';c.fillRect(-20,-44,40,10);c.fillRect(-4,-80,8,10);c.fillStyle='#8a9097';circ(c,-20,-39,6);c.fill();circ(c,20,-39,6);c.fill();
  if(on){c.fillStyle='#f6d32f';c.fillRect(-14,-6,28,4)}c.restore()}
function pole(c,x,y,h){c.fillStyle=lg(c,x-6,0,x+6,0,[0,'#5b3e28',.5,'#86603f',1,'#4a301c']);c.fillRect(x-6,y-h,12,h);c.fillStyle='#4a301c';c.fillRect(x-30,y-h+14,60,7);
  c.fillStyle='#e9eef2';[-24,0,24].forEach(d=>{circ(c,x+d,y-h+12,3.5);c.fill()})}
function star(c,x,y,r,fill,stroke){c.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,rr2=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rr2,y+Math.sin(a)*rr2)}c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=r*.12;c.stroke()}}
function goldStar(c,x,y,r,on){if(on){star(c,x,y+r*.08,r,'rgba(0,0,0,.25)');star(c,x,y,r,lg(c,x,y-r,x,y+r,[0,'#fff3a0',.45,'#ffd23a',1,'#e09a10']),'#9a5f0a')}else star(c,x,y,r,'rgba(255,255,255,.18)','rgba(255,255,255,.4)')}
function helmetIcon(c,x,y,s,col){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=lg(c,0,-60,0,20,[0,'#fff',.08,col,1,shade(col,-.4)]);c.beginPath();c.ellipse(0,0,58,52,0,PI,TAU);c.fill();
  c.fillStyle=shade(col,-.3);c.beginPath();c.ellipse(0,2,76,14,0,0,TAU);c.fill();c.fillStyle=shade(col,.2);c.beginPath();c.ellipse(0,-2,70,9,0,PI,TAU);c.fill();
  c.fillStyle='#f6d32f';c.fillRect(-46,-24,92,8);c.fillStyle='#d9dde2';c.fillRect(-46,-16,92,3);
  c.fillStyle=lg(c,0,-50,0,0,[0,'rgba(255,255,255,.6)',1,'rgba(255,255,255,0)']);c.beginPath();c.ellipse(-18,-34,20,10,-.4,0,TAU);c.fill();
  c.fillStyle='#e9eef2';c.beginPath();c.moveTo(-10,-48);c.lineTo(10,-48);c.lineTo(6,-30);c.lineTo(-6,-30);c.fill();c.restore()}
/* hodnosť: počet frčiek */
const RANKS=[[0,'Nováčik'],[4,'Hasič'],[9,'Starší hasič'],[15,'Veliteľ družstva'],[22,'Veliteľ čaty'],[30,'Veliteľ stanice']];
const RANKS_A=[[0,'Malý hasič'],[4,'Hasič'],[9,'Statočný hasič'],[15,'Super hasič'],[20,'Hlavný hasič']];
function rankBadge(c,x,y,s,n){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=lg(c,0,-40,0,40,[0,'#2f3d5c',1,'#18203a']);c.beginPath();c.moveTo(-30,-38);c.lineTo(30,-38);c.lineTo(30,14);c.quadraticCurveTo(30,34,0,44);c.quadraticCurveTo(-30,34,-30,14);c.closePath();c.fill();c.strokeStyle='#f2c94c';c.lineWidth=4;c.stroke();
  const k=Math.min(n,5);if(k===0){c.fillStyle='#f2c94c';c.fillRect(-16,-4,32,6)}
  for(let i=0;i<k;i++){const yy=-24+i*(k>3?13:16);c.strokeStyle='#f2c94c';c.lineWidth=5;c.beginPath();c.moveTo(-18,yy);c.lineTo(0,yy+8);c.lineTo(18,yy);c.stroke()}c.restore()}

/* ---------- tlačidlá a ikony ---------- */
const BCOL={red:['#ff6a55','#d72c20','#8f150f'],blue:['#5fb0ff','#2a74d6','#164a92'],green:['#7fdc6a','#3ea43a','#22681f'],gray:['#b9c0c8','#76808c','#4a525c'],yellow:['#ffe680','#f2c215','#a37d06'],white:['#ffffff','#e4e9ee','#9aa3ad'],dark:['#56627a','#2c3550','#151b2c']};
function drawBtn(c,x,y,r,icon,o){const col=BCOL[o.col||'red'];const pr=o.pulse?1+Math.sin(T*6)*.06:1;c.save();c.translate(x,y);c.scale(pr,pr);
  if(o.on){c.save();c.globalCompositeOperation='lighter';spr(c,o.col==='blue'?'blue':'glow',0,0,r*1.8);c.restore()}
  c.fillStyle='rgba(0,0,0,.3)';circ(c,0,r*.08,r);c.fill();
  c.fillStyle=rg(c,-r*.3,-r*.4,r*.1,r*1.2,[0,col[0],.55,col[1],1,col[2]]);circ(c,0,0,r);c.fill();
  c.strokeStyle=o.on?'#fff6b0':'rgba(255,255,255,.9)';c.lineWidth=Math.max(3,r*.08);c.stroke();
  ico(c,icon,r*.58,o);
  if(o.dim){c.fillStyle='rgba(20,24,30,.5)';circ(c,0,0,r+2);c.fill()}
  if(o.prog!=null){c.strokeStyle='#fff';c.lineWidth=r*.14;c.beginPath();c.arc(0,0,r*1.12,-PI/2,-PI/2+TAU*o.prog);c.stroke()}
  c.restore()}
function ico(c,n,s,o){c.save();c.scale(s,s);c.fillStyle='#fff';c.strokeStyle='#fff';c.lineCap='round';c.lineJoin='round';c.lineWidth=.16;
  switch(n){
  case'play':c.beginPath();c.moveTo(-.4,-.7);c.lineTo(.75,0);c.lineTo(-.4,.7);c.closePath();c.fill();break;
  case'next':c.lineWidth=.24;c.beginPath();c.moveTo(-.7,0);c.lineTo(.6,0);c.moveTo(.15,-.5);c.lineTo(.65,0);c.lineTo(.15,.5);c.stroke();break;
  case'back':c.lineWidth=.24;c.beginPath();c.moveTo(.7,0);c.lineTo(-.6,0);c.moveTo(-.15,-.5);c.lineTo(-.65,0);c.lineTo(-.15,.5);c.stroke();break;
  case'home':c.beginPath();c.moveTo(-.8,0);c.lineTo(0,-.75);c.lineTo(.8,0);c.lineTo(.55,0);c.lineTo(.55,.7);c.lineTo(.15,.7);c.lineTo(.15,.25);c.lineTo(-.15,.25);c.lineTo(-.15,.7);c.lineTo(-.55,.7);c.lineTo(-.55,0);c.closePath();c.fill();break;
  case'retry':c.lineWidth=.22;c.beginPath();c.arc(0,0,.6,-.3,PI*1.6);c.stroke();c.beginPath();c.moveTo(.75,-.65);c.lineTo(.62,-.05);c.lineTo(.08,-.3);c.closePath();c.fill();break;
  case'snd':case'mute':c.beginPath();c.moveTo(-.75,-.25);c.lineTo(-.35,-.25);c.lineTo(.1,-.65);c.lineTo(.1,.65);c.lineTo(-.35,.25);c.lineTo(-.75,.25);c.closePath();c.fill();c.lineWidth=.14;
    if(n==='snd'){c.beginPath();c.arc(.1,0,.4,-.8,.8);c.stroke();c.beginPath();c.arc(.1,0,.7,-.8,.8);c.stroke()}else{c.beginPath();c.moveTo(.35,-.35);c.lineTo(.8,.35);c.moveTo(.8,-.35);c.lineTo(.35,.35);c.stroke()}break;
  case'siren':c.fillStyle=o.on?'#dff1ff':'#9fd0ff';c.beginPath();c.arc(0,.15,.5,PI,TAU);c.fill();c.fillStyle='#fff';c.fillRect(-.65,.15,1.3,.25);c.lineWidth=.12;for(let i=0;i<5;i++){const a=-PI+i*PI/4;c.beginPath();c.moveTo(Math.cos(a)*.7,.1+Math.sin(a)*.7);c.lineTo(Math.cos(a)*.95,.1+Math.sin(a)*.95);c.stroke()}break;
  case'horn':c.beginPath();c.moveTo(-.75,-.2);c.lineTo(-.2,-.2);c.lineTo(.65,-.65);c.lineTo(.65,.65);c.lineTo(-.2,.2);c.lineTo(-.75,.2);c.closePath();c.fill();break;
  case'brake':c.beginPath();for(let i=0;i<8;i++){const a=PI/8+i*PI/4;c.lineTo(Math.cos(a)*.8,Math.sin(a)*.8)}c.closePath();c.fill();c.fillStyle=BCOL.red[1];c.fillRect(-.5,-.13,1,.26);break;
  case'up':c.lineWidth=.28;c.beginPath();c.moveTo(-.55,.3);c.lineTo(0,-.3);c.lineTo(.55,.3);c.stroke();break;
  case'down':c.lineWidth=.28;c.beginPath();c.moveTo(-.55,-.3);c.lineTo(0,.3);c.lineTo(.55,-.3);c.stroke();break;
  case'left':c.lineWidth=.28;c.beginPath();c.moveTo(.3,-.55);c.lineTo(-.3,0);c.lineTo(.3,.55);c.stroke();break;
  case'right':c.lineWidth=.28;c.beginPath();c.moveTo(-.3,-.55);c.lineTo(.3,0);c.lineTo(-.3,.55);c.stroke();break;
  case'water':c.beginPath();c.moveTo(0,-.8);c.bezierCurveTo(.35,-.3,.6,0,.6,.25);c.arc(0,.25,.6,0,PI);c.bezierCurveTo(-.6,0,-.35,-.3,0,-.8);c.fill();c.fillStyle='rgba(255,255,255,.5)';break;
  case'foam':[[-.3,.2,.38],[.3,.25,.34],[0,-.25,.4],[.45,-.3,.22],[-.5,-.3,.2]].forEach(b=>{circ(c,b[0],b[1],b[2]);c.fill()});c.fillStyle='rgba(120,170,220,.6)';circ(c,-.15,-.35,.1);c.fill();break;
  case'shears':c.lineWidth=.2;c.beginPath();c.moveTo(-.7,.6);c.lineTo(.6,-.4);c.moveTo(-.7,-.1);c.lineTo(.6,.7);c.stroke();c.beginPath();c.moveTo(.4,-.6);c.lineTo(.85,-.8);c.lineTo(.7,-.3);c.fill();break;
  case'ladder':c.lineWidth=.15;c.beginPath();c.moveTo(-.35,.85);c.lineTo(-.05,-.85);c.moveTo(.35,.85);c.lineTo(.6,-.85);for(let i=0;i<5;i++){const yy=.6-i*.35;c.moveTo(-.3+i*.06,yy);c.lineTo(.4+i*.05,yy)}c.stroke();break;
  case'bucket':c.beginPath();c.moveTo(-.6,-.45);c.lineTo(.6,-.45);c.lineTo(.42,.5);c.lineTo(-.42,.5);c.closePath();c.fill();c.lineWidth=.1;c.beginPath();c.arc(0,-.45,.6,PI,TAU);c.stroke();
    c.fillStyle='#bfe3ff';[[-.2,.75],[.15,.85],[0,.68]].forEach(d=>{circ(c,d[0],d[1],.09);c.fill()});break;
  case'truck':c.fillRect(-.85,-.35,1.1,.65);c.beginPath();c.moveTo(.3,-.35);c.lineTo(.65,-.35);c.lineTo(.85,0);c.lineTo(.85,.3);c.lineTo(.3,.3);c.fill();c.fillStyle=o.icol||'#999';circ(c,-.5,.4,.2);c.fill();circ(c,.5,.4,.2);c.fill();break;
  case'clock':c.lineWidth=.15;circ(c,0,0,.7);c.stroke();c.beginPath();c.moveTo(0,-.45);c.lineTo(0,0);c.lineTo(.35,.2);c.stroke();break;
  case'road':c.beginPath();c.moveTo(-.3,-.8);c.lineTo(.3,-.8);c.lineTo(.8,.8);c.lineTo(-.8,.8);c.fill();c.fillStyle=o.icol||'#999';c.fillRect(-.06,-.6,.12,.3);c.fillRect(-.08,-.1,.16,.35);c.fillRect(-.1,.45,.2,.3);break;
  case'hand':c.beginPath();c.ellipse(0,.2,.5,.55,0,0,TAU);c.fill();[[-.38,-.35],[-.13,-.55],[.13,-.55],[.38,-.35]].forEach(f=>{c.beginPath();c.ellipse(f[0],f[1],.11,.3,0,0,TAU);c.fill()});break;
  case'helm':c.beginPath();c.ellipse(0,.2,.7,.65,0,PI,TAU);c.fill();c.fillRect(-.9,.15,1.8,.18);break;
  }
  c.restore()}
/* ikonky úloh (bublina na stanici, mapa) */
function missionIcon(c,type,x,y,s){c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';
  const fl=(fx,fy,k)=>{c.fillStyle='#ff8a1e';c.beginPath();c.moveTo(fx-12*k,fy);c.quadraticCurveTo(fx-16*k,fy-22*k,fx-2*k,fy-38*k);c.quadraticCurveTo(fx,fy-22*k,fx+6*k,fy-26*k);c.quadraticCurveTo(fx+18*k,fy-14*k,fx+12*k,fy);c.closePath();c.fill();c.fillStyle='#ffe066';c.beginPath();c.moveTo(fx-6*k,fy);c.quadraticCurveTo(fx-8*k,fy-12*k,fx,fy-22*k);c.quadraticCurveTo(fx+10*k,fy-10*k,fx+6*k,fy);c.closePath();c.fill()};
  if(type==='fire'){c.fillStyle='#c8b89a';c.fillRect(-30,-10,60,40);c.fillStyle='#a3392c';c.beginPath();c.moveTo(-38,-8);c.lineTo(0,-38);c.lineTo(38,-8);c.fill();c.fillStyle='#5a3e2a';c.fillRect(-8,10,16,20);c.fillStyle='#ffb347';c.fillRect(-24,-2,12,12);c.fillRect(12,-2,12,12);fl(18,-12,1)}
  else if(type==='cat'){c.fillStyle='#6b4a2e';c.fillRect(-6,-6,12,38);c.fillStyle='#5a9a32';circ(c,0,-18,30);c.fill();circ(c,-22,-4,18);c.fill();circ(c,22,-4,18);c.fill();cat(c,8,-24,.55,{})}
  else if(type==='car'){car(c,0,26,.32,'#3f7fd0',{crash:1});fl(14,10,.9)}
  else if(type==='heli'){[-26,0,26].forEach((tx,i)=>{c.fillStyle='#2f6b34';c.beginPath();c.moveTo(tx-16,30);c.lineTo(tx,-16+i%2*8);c.lineTo(tx+16,30);c.fill()});fl(-4,12,1.1)}
  else if(type==='people'){c.fillStyle='#b9a58a';c.fillRect(-28,-36,56,68);c.fillStyle='#425a74';for(let i=0;i<3;i++)for(let j=0;j<2;j++)c.fillRect(-20+j*24,-28+i*20,16,13);c.fillStyle='#ffcf8a';c.fillRect(-20,-28,16,13);person(c,-12,-15,.13,{upper:1,wave:1,t:T,shirt:'#e0463a'})}
  c.restore()}
