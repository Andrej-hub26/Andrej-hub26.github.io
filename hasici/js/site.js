'use strict';
/* ===== Zásah na mieste: požiar, mačka, ľudia v bytovke, nehoda ===== */
const BY=GY-34,GRAV=1000;
function segX(a,b,c2,d){const r=(b[0]-a[0])*(d[1]-c2[1])-(b[1]-a[1])*(d[0]-c2[0]);if(Math.abs(r)<1e-9)return null;const u=((c2[0]-a[0])*(d[1]-c2[1])-(c2[1]-a[1])*(d[0]-c2[0]))/r,v=((c2[0]-a[0])*(b[1]-a[1])-(c2[1]-a[1])*(b[0]-a[0]))/r;return(u>=0&&u<=1&&v>=0&&v<=1)?[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])]:null}
function winDraw(c,w,o){const{x,y}=w,ww=w.w,hh=w.h;c.fillStyle='#f3efe6';c.fillRect(x-ww/2-6,y-hh/2-6,ww+12,hh+12);
  c.fillStyle=o.night?lg(c,0,y-hh/2,0,y+hh/2,[0,'#ffd88a',1,'#e8a64a']):lg(c,x-ww/2,y-hh/2,x+ww/2,y+hh/2,[0,'#a9cfe6',.5,'#4d7896',1,'#2c4c66']);c.fillRect(x-ww/2,y-hh/2,ww,hh);
  if(!o.night){c.fillStyle='rgba(255,255,255,.25)';c.beginPath();c.moveTo(x-ww/2,y+hh/2);c.lineTo(x-ww/2+ww*.4,y-hh/2);c.lineTo(x-ww/2+ww*.55,y-hh/2);c.lineTo(x-ww/2+ww*.15,y+hh/2);c.fill()}
  c.fillStyle=o.cur||'#e9e3d6';c.fillRect(x-ww/2,y-hh/2,ww*.18,hh);c.fillRect(x+ww/2-ww*.18,y-hh/2,ww*.18,hh);
  c.fillStyle='#f3efe6';c.fillRect(x-2,y-hh/2,4,hh);c.fillRect(x-ww/2,y-3,ww,4);c.fillStyle='#cfc8b8';c.fillRect(x-ww/2-10,y+hh/2+5,ww+20,6);
  if(o.shut){c.fillStyle=o.shut;c.fillRect(x-ww/2-24,y-hh/2-4,16,hh+8);c.fillRect(x+ww/2+8,y-hh/2-4,16,hh+8);c.fillStyle='rgba(0,0,0,.2)';for(let yy=y-hh/2;yy<y+hh/2;yy+=7){c.fillRect(x-ww/2-24,yy,16,2);c.fillRect(x+ww/2+8,yy,16,2)}}}
function mkWin(x,y,w,h,f){return{x,y,w,h,f}}

SCN.site={
  enter(){const m=M,A=isA();this.A=A;this.tm=0;this.won=0;this.wt=0;this.night=m.night;this.se=m.se;this.kind=m.t;
    this.wind=m.wind?(Math.random()<.5?-1:1)*rnd(.75,1):0;this.F=[];this.FP=[];this.SP=[];this.WP=[];this.PP=[];this.foam=[];this.said={};
    this.ts=.82;this.TX=240;this.tank=m.tank?.35:1;this.hyd=m.tank?{x:44,con:0}:null;this.ppl=[];this.cat=null;this.wires=[];this.cut=null;this.tree=null;this.poles=null;this.bld=null;this.lad=null;this.door=null;this.pers=null;this.girl=null;this.unl=0;this.fin=0;this.emit=0;this.wr=0;
    this.ffp={x:440,aim:-.5};this.aimP={x:VW*.7,y:400};this.ptr=null;this.autoF=null;this.auto=null;this.flareT=0;this.zapT=0;
    const r=srand(MI*31+7+(A?99:0));
    if(m.t==='fire'||m.t==='people'){this.bld=m.bld==='shed'?this.mkShed():m.bld==='block'?this.mkBlock(m.floors):this.mkHouse()}
    if(m.t==='fire'){const sp=this.bld.spots.slice().sort(()=>Math.random()-.5);for(let i=0;i<m.fires;i++)this.addFire(sp[i],.75+Math.random()*.25)}
    if(m.t==='people'){const wins=this.bld.wins.filter(w=>w.f>=1).sort(()=>Math.random()-.5);for(let i=0;i<m.people;i++){const w=wins[i];this.ppl.push({w,st:'win',x:w.x,y:w.y+w.h/2,shirt:pick(['#e0463a','#4f8fd6','#f2c215','#3ea43a','#b05fd0','#f08a3a']),hair:pick(['#5a3a22','#2a1e16','#d9b26a','#9a9a9a']),kid:Math.random()<.35,long:Math.random()<.5,t:0})}
      for(let i=0;i<(m.fires||0);i++){const w=wins[m.people+i];if(w)this.addFire({x:w.x,y:w.y,r:44,win:w},.8)}
      this.TX=Math.min(300,VW*.24)}
    if(m.t==='cat'){this.bld=this.mkHouse();const tx=VW*.7;this.tree={x:tx};const spots=[[tx-120,BY-245],[tx+80,BY-372],[tx-40,BY-455]];this.cspots=m.spots.map(i=>spots[i]);
      this.cat={x:this.cspots[0][0],y:this.cspots[0][1],st:'tree',si:0,jumped:!m.jump,t:0};this.girl={x:VW*.9};
      if(m.wires){const p1=VW*.43,y1=BY-180;this.poles=[p1,VW+20];this.wires=[[[p1,y1],[p1+(VW-p1)*.33,y1+16]],[[p1+(VW-p1)*.33,y1+16],[p1+(VW-p1)*.66,y1+16]],[[p1+(VW-p1)*.66,y1+16],[VW+20,y1]]];this.TX=VW*.43}
      else this.TX=Math.min(320,VW*.3)}
    if(m.t==='car'){this.CX=VW*.6;this.cs=1.1;const C=this.CX,s=this.cs;
      this.addFire({x:C+80*s,y:GY-52*s,r:46,fuel:1},.9);this.addFire({x:C-30*s,y:GY-8,r:52,fuel:1},.85);this.addFire({x:C+150*s,y:GY-6,r:40,fuel:1},.8);
      this.pers={st:m.trap?'in':'none',x:0,t:0};this.door={on:1};if(m.trap)this.cut={p:[0,0],act:-1,pts:[[C+58*s,GY-54*s],[C+58*s,GY-30*s]],on:0}}
    if(m.veh==='reb')this.lad={a:0,L:230,Lmin:230,Lmax:820,home:0,out:0,cargo:[],tgt:null};
    this.tools=m.t==='fire'?['hose']:m.t==='cat'?['ladder']:m.t==='people'?(this.F.length?['ladder','hose']:['ladder']):(A?['foam']:['water','foam']);
    this.tool=this.tools[0];if(m.t==='people'&&this.F.length)this.ffp.x=Math.min(VW*.42,this.TX+260);
    this.startF=this.F.length;
    let t;if(m.t==='fire')t=A?'Ťukni na oheň a hasič ho uhasí!':'Hasiť! Drž prst tam, kam má striekať voda.'+(m.tank?' Sleduj, koľko máš vody v nádrži.':'')+(this.wind?' Pozor, fúka vietor a voda letí bokom.':'');
    else if(m.t==='cat')t=A?'Ťukni na mačičku!':'Ťahaj prstom kôš rebríka až k mačičke.'+(m.wires?' Pozor na elektrické drôty!':'');
    else if(m.t==='people')t=A?'Ťukni na ľudí v oknách!':'Ťahaj kôš rebríka k oknám. Do koša sa zmestia dvaja ľudia.'+(this.F.length?' Oheň hasíš hadicou. Prepínaj tlačidlami dole.':'');
    else t=A?'Ťukni na oheň a hasič ho zasype penou!':'Pozor, horí benzín! Čím ho budeš hasiť? Vodou, alebo penou? Vyber tlačidlom.';
    say(t)},
  addFire(sp,hp){this.F.push({x:sp.x,y:sp.y,r:sp.r||46,hp:hp,win:sp.win||null,fuel:sp.fuel||0,s:rnd(0,5),out:0,soot:0,id:this.F.length})},
  /* ---------- budovy ---------- */
  mkHouse(){const w=430,x0=Math.max(470,VW-w-50),wins=[],spots=[];
    wins.push(mkWin(x0+72,BY-72,62,72,0),mkWin(x0+w-72,BY-72,62,72,0));[72,w/2,w-72].forEach(dx=>wins.push(mkWin(x0+dx,BY-118-64,62,72,1)));const dorm=mkWin(x0+w/2,BY-236-58,50,46,2);wins.push(dorm);
    wins.forEach(wn=>spots.push({x:wn.x,y:wn.y,r:46,win:wn}));spots.push({x:x0+110,y:BY-262,r:50},{x:x0+w-110,y:BY-262,r:50});
    return{type:'house',x0,w,wins,spots,col:pick(['#ecdcbc','#e7d3b4','#f0e4cc','#dfe3d6']),shut:pick(['#3d6b4a','#6b4a2e','#3a5a7a'])}},
  mkShed(){const w=300,x0=Math.max(500,VW-w-150),wins=[mkWin(x0+80,BY-96,56,48,0)];
    return{type:'shed',x0,w,wins,spots:[{x:x0+80,y:BY-96,r:44,win:wins[0]},{x:x0+205,y:BY-70,r:48},{x:x0+95,y:BY-188,r:48},{x:x0+225,y:BY-176,r:46},{x:x0+w+60,y:BY-34,r:44}]}},
  mkBlock(F){const w=Math.min(480,VW*.48),x0=VW-w-36,wins=[];for(let f=1;f<F;f++)for(let k=0;k<3;k++)wins.push(mkWin(x0+w*(.2+.3*k),BY-110-(f-1)*92-46,64,52,f));
    return{type:'block',x0,w,F,wins,spots:wins.map(wn=>({x:wn.x,y:wn.y,r:44,win:wn})),col:pick(['#e6dccb','#d8dfe3','#e8d6c2']),acc:pick(['#c9653a','#3a7fb0','#5aa04a','#d9a52a'])}},
  drawBld(c){const b=this.bld,n=this.night,se=this.se;if(!b)return;
    if(b.type==='house'){const{x0,w}=b;c.fillStyle='rgba(0,0,0,.2)';c.fillRect(x0+8,BY-236,w,236);
      c.fillStyle=lg(c,x0,0,x0+w,0,[0,shade(b.col,-.06),.5,b.col,1,shade(b.col,-.12)]);c.fillRect(x0,BY-236,w,236);
      c.fillStyle='rgba(0,0,0,.05)';for(let i=0;i<120;i++){c.fillRect(x0+Math.random()*w,BY-236+Math.random()*236,2,2)}
      c.fillStyle='#8f8a80';c.fillRect(x0-4,BY-30,w+8,30);c.fillStyle='rgba(0,0,0,.15)';for(let x=x0;x<x0+w;x+=34)c.fillRect(x,BY-30,2,30);
      c.fillStyle=shade(b.col,-.2);c.fillRect(x0-6,BY-124,w+12,8);
      c.fillStyle='#4a3a32';c.fillRect(x0+w-120,BY-236-170,34,90);c.fillStyle='#6a5a52';c.fillRect(x0+w-124,BY-236-176,42,10);
      c.fillStyle=lg(c,0,BY-380,0,BY-236,[0,'#a8402f',1,'#7a2a1e']);c.beginPath();c.moveTo(x0-26,BY-232);c.lineTo(x0+70,BY-372);c.lineTo(x0+w-70,BY-372);c.lineTo(x0+w+26,BY-232);c.closePath();c.fill();
      c.strokeStyle='rgba(50,15,10,.35)';c.lineWidth=2;for(let y=BY-360;y<BY-236;y+=14){const k=(y-(BY-372))/140;c.beginPath();c.moveTo(x0+70-96*k,y);c.lineTo(x0+w-70+96*k,y);c.stroke()}
      if(se==='win'){c.fillStyle='#f4f8fb';c.beginPath();c.moveTo(x0+64,BY-366);c.lineTo(x0+w-64,BY-366);c.lineTo(x0+w-40,BY-340);c.quadraticCurveTo(x0+w/2,BY-330,x0+40,BY-340);c.closePath();c.fill()}
      const d=b.wins[5];c.fillStyle='#7a2a1e';c.beginPath();c.moveTo(d.x-44,d.y+32);c.lineTo(d.x,d.y-44);c.lineTo(d.x+44,d.y+32);c.fill();c.fillStyle=b.col;c.fillRect(d.x-34,d.y-28,68,60);
      b.wins.forEach((wn,i)=>winDraw(c,wn,{night:n,shut:i<5?b.shut:null}));
      const dx=x0+w/2;c.fillStyle='#5a3c26';c.fillRect(dx-30,BY-104,60,104);c.fillStyle='#6d4a30';c.fillRect(dx-24,BY-98,22,40);c.fillRect(dx+2,BY-98,22,40);c.fillRect(dx-24,BY-52,22,46);c.fillRect(dx+2,BY-52,22,46);c.fillStyle='#d9b23a';circ(c,dx+18,BY-54,3);c.fill();
      c.fillStyle='#b9b3a8';c.fillRect(dx-44,BY-6,88,8);c.fillStyle='#f3efe6';c.fillRect(dx-38,BY-114,76,8)}
    else if(b.type==='shed'){const{x0,w}=b;c.fillStyle=lg(c,x0,0,x0+w,0,[0,'#8a5a32',1,'#6a4224']);c.fillRect(x0,BY-170,w,170);c.strokeStyle='rgba(40,20,10,.35)';c.lineWidth=2;for(let x=x0+18;x<x0+w;x+=18){c.beginPath();c.moveTo(x,BY-170);c.lineTo(x,BY);c.stroke()}
      c.fillStyle='#3b3632';c.beginPath();c.moveTo(x0-20,BY-160);c.lineTo(x0+w+20,BY-176);c.lineTo(x0+w+20,BY-196);c.lineTo(x0-20,BY-212);c.closePath();c.fill();c.fillStyle='rgba(255,255,255,.08)';for(let i=0;i<5;i++){c.fillRect(x0-20+i*70,BY-210+i*-3,2,40)}
      if(se==='win'){c.fillStyle='#f4f8fb';c.beginPath();c.moveTo(x0-20,BY-212);c.lineTo(x0+w+20,BY-196);c.lineTo(x0+w+20,BY-188);c.lineTo(x0-20,BY-204);c.fill()}
      winDraw(c,b.wins[0],{night:0});c.fillStyle='#5a3a20';c.fillRect(x0+170,BY-130,70,130);c.strokeStyle='#3a2414';c.lineWidth=4;c.beginPath();c.moveTo(x0+170,BY-130);c.lineTo(x0+240,BY);c.moveTo(x0+240,BY-130);c.lineTo(x0+170,BY);c.stroke();
      for(let i=0;i<4;i++)for(let j=0;j<5-i;j++){c.fillStyle='#8a5f3a';circ(c,x0+w+30+j*15+i*7,BY-8-i*14,8);c.fill();c.fillStyle='#d9b88a';circ(c,x0+w+30+j*15+i*7,BY-8-i*14,5);c.fill()}}
    else{const{x0,w,F}=b,top=BY-110-(F-1)*92;c.fillStyle='rgba(0,0,0,.2)';c.fillRect(x0+10,top,w,BY-top);
      c.fillStyle=lg(c,x0,0,x0+w,0,[0,shade(b.col,-.05),.5,b.col,1,shade(b.col,-.14)]);c.fillRect(x0,top,w,BY-top);
      c.fillStyle='rgba(0,0,0,.08)';for(let y=top+92;y<BY-100;y+=92)c.fillRect(x0,y,w,2);for(let x=x0+w/3;x<x0+w;x+=w/3)c.fillRect(x,top,2,BY-top-110);
      c.fillStyle=b.acc;c.fillRect(x0+w*.5-10,top,20,BY-top-110);c.fillStyle='#7d8288';c.fillRect(x0-8,top-12,w+16,14);c.fillStyle='#55595f';c.fillRect(x0+w*.2,top-40,4,30);c.fillRect(x0+w*.2-14,top-34,32,3);c.fillRect(x0+w*.75,top-28,30,18);
      if(se==='win'){c.fillStyle='#f4f8fb';c.fillRect(x0-8,top-18,w+16,8)}
      b.wins.forEach((wn,i)=>{winDraw(c,wn,{night:n&&(i%3!==1),cur:pick(['#e9e3d6','#d9c8e6','#cfe3d0','#f0d8c0'])});if(wn.f>=1&&(i%3)===1){c.fillStyle='rgba(60,60,64,.75)';c.fillRect(wn.x-46,wn.y+wn.h/2+10,92,4);for(let x=wn.x-46;x<=wn.x+46;x+=10)c.fillRect(x,wn.y+wn.h/2+10,2,26);c.fillRect(wn.x-46,wn.y+wn.h/2+34,92,4)}});
      c.fillStyle='#8f8a80';c.fillRect(x0,BY-110,w,110);c.fillStyle='#4a4e55';c.fillRect(x0+w/2-40,BY-90,80,90);c.fillStyle='#8fb7cf';c.fillRect(x0+w/2-34,BY-84,32,80);c.fillRect(x0+w/2+2,BY-84,32,80);c.fillStyle=b.acc;c.fillRect(x0+w/2-60,BY-104,120,12);
      [x0+60,x0+w-60].forEach(x=>winDraw(c,mkWin(x,BY-60,60,46,0),{night:0}))}},
  bg(c,w,h){const se=this.se,n=this.night;sky(c,w,h,se,n);if(!n){cloud(c,w*.12,90,1);cloud(c,w*.5,60,.7,.8)}
    hills(c,w,470,n?'#2a3650':SEAS[se].far,50,MI+3,40);
    if(this.kind!=='car'){cityFar(c,w*.45,470,n?'#2f3a58':shade(SEAS[se].far,-.12),MI+9,n)}
    c.fillStyle=lg(c,0,470,0,BY,[0,SEAS[se].grass[0],1,SEAS[se].grass[1]]);c.fillRect(0,465,w,BY-465+6);
    for(let i=0;i<5;i++)tree(c,40+i*w*.11,480,.55,se,i+MI*7);
    if(this.kind==='car'){for(let i=0;i<4;i++){const x=w*.08+i*w*.26;c.fillStyle=pick(['#e8d8bc','#d9c3a0','#c9b8a8']);c.fillRect(x,300,180,170);c.fillStyle='#8a4a3a';c.beginPath();c.moveTo(x-12,300);c.lineTo(x+90,230);c.lineTo(x+192,300);c.fill();c.fillStyle=n?'#ffd27a':'#5d7d97';c.fillRect(x+30,340,36,40);c.fillRect(x+110,340,36,40)}
      c.fillStyle=SEAS[se].grass[1];c.fillRect(0,470,w,BY-470)}
    this.drawBld(c);
    if(this.tree){const tx=this.tree.x;tree(c,tx,BY+4,1.95,se,MI+5,{bare:se==='win'});c.strokeStyle='#5d4029';c.lineCap='round';this.cspots.forEach(s=>{c.lineWidth=11;c.beginPath();c.moveTo(tx+(s[0]<tx?-8:8),s[1]+60);c.quadraticCurveTo((tx+s[0])/2,s[1]+30,s[0],s[1]+4);c.stroke()})}
    if(this.poles){pole(c,this.poles[0],BY+4,230);c.strokeStyle='#1b1b1e';c.lineWidth=2.5;this.wires.forEach(s=>{c.beginPath();c.moveTo(s[0][0],s[0][1]);c.lineTo(s[1][0],s[1][1]);c.stroke()});c.beginPath();c.moveTo(this.poles[0]-24,BY-218);c.lineTo(0,BY-200);c.stroke()}
    if(this.kind!=='car'){bush(c,this.bld?this.bld.x0-30:w*.55,BY,1,se,4);bush(c,w-30,BY,1.1,se,8)}
    c.fillStyle=se==='win'?'#e9eef3':'#bdb7ab';c.fillRect(0,BY,w,GY-BY-18);c.fillStyle='rgba(0,0,0,.1)';for(let x=0;x<w;x+=50)c.fillRect(x,BY,2,GY-BY-18);
    c.fillStyle='#8a8f96';c.fillRect(0,GY-20,w,6);c.fillStyle=lg(c,0,GY-14,0,h,[0,'#5a5e65',1,'#3f4248']);c.fillRect(0,GY-14,w,h-GY+14);
    c.fillStyle='rgba(255,255,255,.6)';for(let x=20;x<w;x+=110)c.fillRect(x,GY+48,60,5);
    if(se==='win'){c.fillStyle='rgba(255,255,255,.5)';c.fillRect(0,GY-14,w,8)}
    if(this.kind==='car'){const C=this.CX,s=this.cs;c.fillStyle='rgba(30,25,20,.55)';c.beginPath();c.ellipse(C+20,GY-2,180,16,0,0,TAU);c.fill();c.fillStyle='rgba(120,90,160,.25)';c.beginPath();c.ellipse(C-10,GY-4,90,7,0,0,TAU);c.fill();
      c.fillStyle='#4a4e55';c.fillRect(C+118*s,GY-260,10,250);c.fillRect(C+118*s,GY-260,-50,6);c.fillStyle='#d9dde2';c.fillRect(C+70*s,GY-258,22,6);
      c.strokeStyle='#888';c.lineWidth=3;c.beginPath();c.moveTo(C-260,GY-12);c.lineTo(C-200,GY-16);c.stroke();[[C-230,GY-8],[C+240,GY-4]].forEach(q=>{c.fillStyle='#f26a1e';c.beginPath();c.moveTo(q[0]-10,q[1]);c.lineTo(q[0],q[1]-30);c.lineTo(q[0]+10,q[1]);c.fill();c.fillStyle='#fff';c.fillRect(q[0]-5,q[1]-18,10,5)})}},
  /* ---------- pomocné ---------- */
  pivot(){return[this.TX-40*this.ts,GY-150*this.ts]},
  tip(a,L){const p=this.pivot();return[p[0]+Math.cos(a)*L,p[1]-Math.sin(a)*L]},
  bc(){const l=this.lad,t=this.tip(l.a,l.L);return[t[0],t[1]+24]},
  nozzle(){const f=this.ffp,s=.95,a=f.aim;return[f.x+(2+Math.cos(a)*54)*s,GY+(-98+Math.sin(a)*54)*s]},
  hasWater(){return!this.hyd||this.hyd.con>=1||this.tank>0},
  sprayOn(){if(this.won||this.tool==='shears')return false;if(this.A)return!!this.autoF;if(this.tool==='ladder')return false;return!!(this.ptr&&this.ptr.sp)},
  nearFire(p,R){let b=null,bd=R;this.F.forEach(f=>{if(f.out)return;const d=dist(p.x,p.y,f.x,f.y);if(d<bd){bd=d;b=f}});return b},
  /* ---------- vstup ---------- */
  down(p,id){if(this.won)return;
    if(this.hyd&&this.hyd.con===0&&dist(p.x,p.y,this.hyd.x,GY-40)<70){this.hyd.con=.01;SFX.clank();say('Hadica pripojená! Voda tečie.');return}
    if(this.cut&&this.cut.on){for(let i=0;i<2;i++)if(this.cut.p[i]<1&&dist(p.x,p.y,this.cut.pts[i][0],this.cut.pts[i][1])<55){this.cut.act=i;this.ptr={id};return}return}
    if(this.A){if(this.tool==='ladder'||this.kind==='people'){const tg=this.kind==='cat'?(this.cat.st==='tree'&&dist(p.x,p.y,this.cat.x,this.cat.y-20)<160?this.cat:null):this.ppl.find(q=>q.st==='win'&&dist(p.x,p.y,q.w.x,q.w.y)<90);
        const f0=this.nearFire(p,260);if(tg&&!(f0&&dist(p.x,p.y,f0.x,f0.y)<dist(p.x,p.y,tg.w?tg.w.x:tg.x,tg.w?tg.w.y:tg.y))){this.tool='ladder';this.auto=tg;SFX.pop();return}}
      const f=this.nearFire(p,260);if(f&&this.tools.some(t=>t!=='ladder')){this.tool=this.tools.find(t=>t!=='ladder');this.autoF=f}return}
    this.ptr={id,x:p.x,y:p.y,sp:this.tool!=='ladder'};if(this.tool==='ladder'&&this.lad)this.lad.tgt={x:p.x,y:p.y}},
  move(p,id){if(this.ptr&&this.ptr.id===id){this.ptr.x=p.x;this.ptr.y=p.y;if(this.tool==='ladder'&&this.lad)this.lad.tgt={x:p.x,y:p.y}}},
  up(p,id){if(this.ptr&&this.ptr.id===id){this.ptr=null;if(this.lad)this.lad.tgt=null}if(this.cut)this.cut.act=-1},
  /* ---------- aktualizácia ---------- */
  update(dt){const A=this.A;if(!this.won)this.tm+=dt;
    // auto ciele pre Adamka
    if(A&&this.autoF&&this.autoF.out){this.autoF=this.nearFire({x:this.autoF.x,y:this.autoF.y},300)}
    // mierenie
    const tgt=A?(this.autoF?{x:this.autoF.x,y:this.autoF.y}:null):(this.ptr&&this.ptr.sp?this.ptr:null);
    if(tgt){const k=A?1:Math.min(1,dt*6);this.aimP.x+=(tgt.x-this.aimP.x)*k;this.aimP.y+=(tgt.y-this.aimP.y)*k}
    {const f=this.ffp,sx=f.x+2,sy=GY-93,dx=this.aimP.x-sx,dy=this.aimP.y-sy,Tf=.3+Math.hypot(dx,dy)/1500,vx=dx/Tf,vy=dy/Tf-.5*GRAV*Tf;const want=Math.atan2(vy,vx);f.aim+=(clamp(want,-1.5,.3)-f.aim)*Math.min(1,dt*10)}
    // striekanie
    const sp=this.sprayOn();let flow=0;
    if(sp){if(this.hasWater()){flow=1;this.emit=(this.emit||0)+dt*(A?90:130);const n=this.nozzle(),k=this.tool==='water'||this.tool==='hose'?'w':'f';
        while(this.emit>=1){this.emit--;const tx=this.aimP.x+rnd(-10,10),ty=this.aimP.y+rnd(-10,10),Tf=(.3+dist(n[0],n[1],tx,ty)/1500)*rnd(.96,1.04);
          this.WP.push({x:n[0],y:n[1],vx:(tx-n[0])/Tf-this.wind*110*Tf,vy:(ty-n[1])/Tf-.5*GRAV*Tf,t:0,T:Tf,k})}
        if(this.hyd&&this.hyd.con<1){this.tank=Math.max(0,this.tank-dt*.06);if(this.tank<=0)this.say1('empty','Došla voda! Ťukni na hydrant a pripoj hadicu.')}}
      else if(Math.random()<dt*3)SFX.splash()}
    lset('hiss',flow?.12:0,0,'noise',this.tool==='foam'?900:2200,.7);
    if(this.hyd&&this.hyd.con>0&&this.hyd.con<1){this.hyd.con=Math.min(1,this.hyd.con+dt*1.2)}
    if(this.hyd&&this.hyd.con>=1)this.tank=Math.min(1,this.tank+dt*.25);
    // častice vody
    const wind=this.wind;
    for(const p of this.WP){p.vy+=GRAV*dt;p.vx+=wind*220*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.t+=dt;if(p.t>=p.T){p.dead=1;this.impact(p)}}
    this.WP=this.WP.filter(p=>!p.dead);
    // oheň
    let burning=0,fl=0;
    for(const f of this.F){if(f.out)continue;burning++;fl+=f.hp;
      if(!A)f.hp=Math.min(1,f.hp+dt*.012);
      if(M.spread&&!A&&f.hp>.9){f.s+=dt;if(f.s>13&&this.F.filter(q=>!q.out).length<this.startF+3){f.s=0;this.spread(f)}}
      if(f.hp<=0){f.out=1;f.hp=0;SFX.sizzle();for(let i=0;i<14;i++)this.SP.push({x:f.x+rnd(-20,20),y:f.y,vx:rnd(-20,20),vy:-rnd(40,90),r:rnd(16,30),a:0,L:rnd(1.5,2.6),st:1});
        const left=this.F.filter(q=>!q.out).length;if(left>0)sayQ(pick(PRAISE),.8);continue}
      f.soot=Math.min(1,f.soot+dt*.05);
      f.ef=(f.ef||0)+dt*36*(.35+f.hp);while(f.ef>=1){f.ef--;this.FP.push({x:f.x+rnd(-f.r*.55,f.r*.55),y:f.y+rnd(-f.r*.1,f.r*.35),vx:wind*40+rnd(-12,12),vy:-rnd(70,150),t:0,L:rnd(.45,.85),r:f.r*rnd(.45,.8)*(.55+f.hp*.55)})}
      f.es=(f.es||0)+dt*5*f.hp;while(f.es>=1){f.es--;this.SP.push({x:f.x+rnd(-15,15),y:f.y-f.r,vx:wind*50+rnd(-8,8),vy:-rnd(40,70),r:rnd(18,28),a:0,L:rnd(3,4.5)})}}
    lset('fire',burning?Math.min(.12,.03+fl*.03):0,0,'noise',420,.5);if(burning&&Math.random()<dt*fl*3)noise(.08,rnd(800,2500),3,.12);
    for(const p of this.FP){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx+=wind*60*dt}this.FP=this.FP.filter(p=>p.t<p.L);if(this.FP.length>420)this.FP.splice(0,this.FP.length-420);
    for(const p of this.SP){p.a+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx+=wind*25*dt;p.r+=dt*(p.st?18:14)}this.SP=this.SP.filter(p=>p.a<p.L);if(this.SP.length>160)this.SP.splice(0,this.SP.length-160);
    for(const p of this.PP){p.t+=dt;p.vy+=(p.g==null?600:p.g)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}this.PP=this.PP.filter(p=>p.t<p.L);
    this.foam.forEach(f=>f.a=Math.max(.35,f.a-dt*.01));
    // rebrík a nákladné úlohy
    if(this.lad)this.updLadder(dt);
    if(this.kind==='cat')this.updCat(dt);
    if(this.kind==='people')this.updPeople(dt);
    if(this.kind==='car')this.updCar(dt);
    // výhra
    if(!this.won){const fo=this.F.every(f=>f.out);let ok=fo;if(this.kind==='cat')ok=this.cat.st==='home';if(this.kind==='people')ok=fo&&this.ppl.every(q=>q.st==='gone');if(this.kind==='car')ok=fo&&(!M.trap||this.pers.st==='safe');
      if(ok){this.won=1;this.autoF=null;this.ptr=null;SFX.cheer();setTimeout(()=>{if(SN==='site')say(pick(['Hotovo! Zásah sa podaril!','Výborne, všetko je v poriadku!','Hurá! Zvládli sme to!']))},400)}}
    else{this.wt+=dt;if(this.wt>3.2&&!this.fin){this.fin=1;finish()}}
    const tl=HOLD.tl,tr=HOLD.tr;if(this.lad&&(tl||tr)){this.lad.home=1;if(this.lad.L<=this.lad.Lmin+3&&this.lad.a<.03&&this.lad.out<=.02){this.TX=clamp(this.TX+(tr?1:-1)*170*dt,170,VW*.55);this.wr=(this.wr||0)+(tr?1:-1)*dt*6;lset('eng',.08,60,'sawtooth',40,380)}}else{if(this.lad)this.lad.home=0;lset('eng',0)}},
  say1(k,t){if(this.said[k])return;this.said[k]=1;say(t)},
  impact(p){let hit=false;const A=this.A;
    for(const f of this.F){if(f.out)continue;if(dist(p.x,p.y,f.x,f.y)<f.r*(A?1.8:1.15)){hit=true;
        if(p.k==='w'&&f.fuel){f.hp=Math.min(1,f.hp+.006);if(T-this.flareT>.35){this.flareT=T;SFX.whoosh();for(let i=0;i<14;i++)this.FP.push({x:f.x+rnd(-30,30),y:f.y,vx:rnd(-60,60),vy:-rnd(160,300),t:0,L:rnd(.5,.9),r:f.r*rnd(.7,1.1)})}
          this.say1('fuel','Voda benzín nezhasí, oheň sa ešte viac rozhorí! Skús penu.')}
        else f.hp-=A?.03:.0055;break}}
    if(p.k==='f'){if(this.foam.length<160)this.foam.push({x:p.x+rnd(-6,6),y:Math.min(p.y,GY+4),r:rnd(9,17),a:1})}
    if(Math.random()<.35)this.PP.push({x:p.x,y:p.y,vx:rnd(-80,80),vy:-rnd(60,160),t:0,L:.35,r:rnd(3,6),c:p.k==='f'?'#fff':'#bfe3ff'})},
  spread(f){const c=this.bld?this.bld.spots.filter(s=>!this.F.some(q=>dist(q.x,q.y,s.x,s.y)<10)&&dist(s.x,s.y,f.x,f.y)<240&&!this.ppl.some(p=>p.w===s.win)):[];if(!c.length)return;const s=pick(c);this.addFire(s,.35);SFX.whoosh();sayQ('Pozor, oheň sa šíri!',1)},
  ladOk(a,L){const p=this.pivot(),t=this.tip(a,L);if(t[1]>GY-70||a<-.02||a>1.5)return 0;for(const w of this.wires){const x=segX(p,t,w[0],w[1]);if(x)return x}return 1},
  updLadder(dt){const l=this.lad,A=this.A,p=this.pivot();let ta=l.a,tL=l.L;
    let tg=l.tgt;if(A&&this.auto){const o=this.auto;tg=o===this.cat?{x:o.x,y:o.y-10}:o.st==='win'?{x:o.w.x,y:o.w.y+8}:null;if(!tg)this.auto=null}
    if(A&&!this.auto&&l.cargo.length){tg={x:this.TX+230,y:GY-110}}
    if(A&&!this.auto&&this.kind==='cat'&&this.cat.st==='bas')tg={x:this.TX+220,y:GY-110};
    if(l.home){ta=0;tL=l.Lmin}else if(tg){const tx=tg.x,ty=tg.y-24;ta=Math.atan2(p[1]-ty,tx-p[0]);tL=clamp(dist(p[0],p[1],tx,ty),l.Lmin,l.Lmax)}
    ta=clamp(ta,0,1.48);
    const need=!(l.a<.03&&l.L<l.Lmin+3)||(tg&&!l.home);l.out=clamp(l.out+(need?1:-1)*dt*2,0,1);
    if(l.out<1&&need)return;
    const sa=(A?1.3:.8)*dt,sL=(A?480:320)*dt;const da=clamp(ta-l.a,-sa,sa),dL=clamp(tL-l.L,-sL,sL);
    if(!da&&!dL)return;
    const tries=[[da,dL],[0,dL],[da,0]];for(const t of tries){if(!t[0]&&!t[1])continue;const r=this.ladOk(l.a+t[0],l.L+t[1]);if(r===1){
        // horúčava
        const nb=this.tip(l.a+t[0],l.L+t[1]),ob=this.tip(l.a,l.L);const hot=this.F.find(f=>!f.out&&f.hp>.2&&dist(nb[0],nb[1]+24,f.x,f.y)<75&&dist(nb[0],nb[1]+24,f.x,f.y)<dist(ob[0],ob[1]+24,f.x,f.y));
        if(hot&&!A){this.say1('hot','Tam je oheň! Najprv ho uhas hadicou.');continue}
        l.a+=t[0];l.L+=t[1];lset('lad',.05,90+l.L*.08,'sawtooth',90,500);setTimeout(()=>{if(LOOPS.lad)LOOPS.lad.set(0)},120);return}
      else if(r!==0&&T-this.zapT>.7){this.zapT=T;SFX.zap();for(let i=0;i<10;i++)this.PP.push({x:r[0],y:r[1],vx:rnd(-200,200),vy:rnd(-250,50),t:0,L:.4,r:rnd(2,4),c:'#fff6a0',g:500,sp:1});this.say1('wire','Pozor, elektrické drôty! Rebrík cez ne nesmie. Cúvni autom šípkou, aby rebrík išiel ponad drôty.')}}},
  updCat(dt){const c=this.cat,l=this.lad;c.t+=dt;const b=this.bc();
    if(c.st==='tree'){if(Math.random()<dt*.25)SFX.meow();
      const d=dist(b[0],b[1],c.x,c.y-15);
      if(!c.jumped&&d<170){c.jumped=1;c.st='hop';c.f=[c.x,c.y];c.si=1;c.to=this.cspots[1];c.ht=0;SFX.meow();this.auto=this.A?c:this.auto;say('Ojoj, mačička sa zľakla a vyskočila vyššie!')}
      else if(d<62){c.st='in';c.f=[c.x,c.y];c.ht=0;SFX.happyMeow()}}
    else if(c.st==='hop'){c.ht+=dt/.8;const k=Math.min(1,c.ht);c.x=lerp(c.f[0],c.to[0],k);c.y=lerp(c.f[1],c.to[1],k)-Math.sin(k*PI)*80;if(k>=1){c.st='tree'}}
    else if(c.st==='in'){c.ht+=dt/.5;const k=Math.min(1,c.ht);c.x=lerp(c.f[0],b[0],k);c.y=lerp(c.f[1],b[1]+12,k)-Math.sin(k*PI)*40;if(k>=1){c.st='bas';this.auto=null;say(this.A?'Mám ťa! Teraz dolu.':'Mačička je v koši! Teraz ju opatrne zvez dolu.')}}
    else if(c.st==='bas'){c.x=b[0];c.y=b[1]+12;if(b[1]>GY-175){c.st='out';c.f=[c.x,c.y];c.ht=0}}
    else if(c.st==='out'){c.ht+=dt/.9;const k=Math.min(1,c.ht);c.x=lerp(c.f[0],this.girl.x+24,k);c.y=lerp(c.f[1],GY-62,k)-Math.sin(k*PI)*90;if(k>=1){c.st='home';SFX.happyMeow();for(let i=0;i<8;i++)this.PP.push({x:c.x,y:c.y-30,vx:rnd(-60,60),vy:-rnd(80,160),t:0,L:1.2,r:8,heart:1,g:-20})}}},
  updPeople(dt){const l=this.lad,b=this.bc();
    for(const q of this.ppl){q.t+=dt;
      if(q.st==='win'){if(Math.random()<dt*.08&&!speaking())say('Pomoc!');if(l.cargo.length<2&&dist(b[0],b[1],q.w.x,q.w.y+10)<60){q.st='climb';q.ht=0;q.f=[q.w.x,q.w.y+q.w.h/2];SFX.pop()}
        else if(l.cargo.length>=2&&dist(b[0],b[1],q.w.x,q.w.y+10)<60)this.say1('full','Kôš je plný. Najprv ich zvez dolu.')}
      else if(q.st==='climb'){q.ht+=dt/.6;if(q.ht>=1){q.st='bas';l.cargo.push(q);if(this.auto===q)this.auto=null;sayQ(pick(['Ďakujem!','Vďaka, hasiči!','Juj, ďakujem!']),.2)}}
      else if(q.st==='walk'){q.x-=dt*120;if(q.x<-40){q.st='gone';if(this.ppl.every(z=>z.st==='gone'||z.st==='walk')){} else if(!l.cargo.length&&!this.A)sayQ(pick(PRAISE)+' Ďalší čakajú.',1)}}}
    if(l.cargo.length&&b[1]>GY-175){this.unl=(this.unl||0)+dt;if(this.unl>.5){this.unl=0;const q=l.cargo.shift();q.st='walk';q.x=b[0]-20;SFX.pop()}}},
  updCar(dt){const P2=this.pers,cut=this.cut,A=this.A;
    if(cut&&!cut.on&&this.F.every(f=>f.out)){cut.on=1;this.tool='shears';say(A?'Oheň je preč! Ťukni na žlté krúžky a otvoríme dvere.':'Oheň je uhasený! Vodič sa nevie dostať von. Podrž prst na žltých krúžkoch a nožnice prestrihnú pánty dverí.')}
    if(cut&&cut.on&&cut.act>=0&&cut.p[cut.act]<1){cut.p[cut.act]=Math.min(1,cut.p[cut.act]+dt/(A?.5:1.3));if(Math.random()<dt*10)SFX.crunch();const q=cut.pts[cut.act];for(let i=0;i<2;i++)this.PP.push({x:q[0],y:q[1],vx:rnd(-160,160),vy:-rnd(50,220),t:0,L:.4,r:rnd(2,3.5),c:'#fff2a0',sp:1});
      if(cut.p[cut.act]>=1){cut.act=-1;SFX.clank();if(cut.p[0]>=1&&cut.p[1]>=1){this.door={on:0,t:0};SFX.door();say('Dvere sú dole! Vodič môže vystúpiť.');P2.st='out';P2.t=0}}}
    if(this.door&&!this.door.on)this.door.t+=dt;
    if(P2.st==='out'){P2.t+=dt;if(P2.t>1){P2.st='walk';P2.x=this.CX+40}}
    else if(P2.st==='walk'){P2.x+=dt*110;if(P2.x>VW-150){P2.st='safe';SFX.cheer()}}},
  /* ---------- kreslenie ---------- */
  draw(){const A=this.A,n=this.night;blit(layer('site',(c,w,h)=>this.bg(c,w,h)));
    // okná v plameňoch, sadze
    this.F.forEach(f=>{if(!f.win)return;const w=f.win;if(f.soot>0){X.fillStyle='rgba(20,16,14,'+(f.soot*.7)+')';X.beginPath();X.ellipse(w.x,w.y-w.h/2-6,w.w*.55,w.h*.6*f.soot,0,PI,TAU);X.fill();X.fillRect(w.x-w.w/2,w.y-w.h/2,w.w,w.h*f.soot*.25)}
      if(!f.out){X.fillStyle='rgba(255,'+(110+f.hp*60|0)+',30,'+(.55+f.hp*.4)+')';X.fillRect(w.x-w.w/2,w.y-w.h/2,w.w,w.h)}else{X.fillStyle='rgba(25,22,22,.8)';X.fillRect(w.x-w.w/2,w.y-w.h/2,w.w,w.h)}});
    // ľudia v oknách
    this.ppl.forEach(q=>{if(q.st==='win'){X.save();X.beginPath();X.rect(q.w.x-q.w.w/2,q.w.y-q.w.h/2,q.w.w,q.w.h);X.clip();person(X,q.w.x,q.w.y+q.w.h/2+40,.55,{upper:1,wave:1,t:q.t,shirt:q.shirt,hair:q.hair,long:q.long,sad:1});X.restore()}
      else if(q.st==='climb'){const b=this.bc();person(X,lerp(q.w.x,b[0],q.ht),lerp(q.w.y+40,b[1]+30,q.ht)-Math.sin(q.ht*PI)*30,.5,{upper:1,shirt:q.shirt,hair:q.hair,long:q.long})}});
    // mačka na strome
    if(this.cat&&(this.cat.st==='tree'||this.cat.st==='hop'||this.cat.st==='in'))cat(X,this.cat.x,this.cat.y,1,{t:T,scared:this.cat.st!=='in'});
    // nehoda
    if(this.kind==='car'){const C=this.CX,s=this.cs,P2=this.pers;
      car(X,C,GY,s,'#3f7fd0',{crash:1,tilt:-.03,door:!!this.door.on,person:P2.st==='in'?'#5a3a22':null});
      if(!this.door.on){X.fillStyle='#22252b';X.fillRect(C-2*s,GY-60*s,58*s,36*s);if(P2.st==='out')person(X,C+30*s,GY-8,.6,{shirt:'#7a8a5a',t:T});
        const dt2=Math.min(1,this.door.t/.7);X.save();X.translate(C+27*s+dt2*90,GY-24*s+dt2*24*s);X.scale(1,1-dt2*.85);carDoor(X,0,0,s,'#3f7fd0');X.restore()}
      ambulance(X,VW-120,GY+6,.72,{flip:1,t:T,lights:1});
      if(P2.st==='walk')person(X,P2.x,GY+2,.6,{shirt:'#7a8a5a',walk:1,t:T})}
    // pena
    this.foam.forEach(f=>{X.globalAlpha=f.a;spr(X,'foam',f.x,f.y,f.r*1.4)});X.globalAlpha=1;
    // hydrant
    if(this.hyd){const h=this.hyd;if(h.con>0){X.strokeStyle='#e9e1c9';X.lineWidth=7;X.beginPath();X.moveTo(h.x+20,GY-40);X.quadraticCurveTo(h.x+40,GY+8,this.TX-190*this.ts,GY-60*this.ts);X.stroke()}
      hydrant(X,h.x,GY,1,h.con>0);if(!h.con&&this.tank<.25&&!A){X.save();X.globalCompositeOperation='lighter';spr(X,'glow',h.x,GY-40,70+Math.sin(T*8)*14);X.restore()}}
    // auto, rebrík
    const l=this.lad;truck(X,this.TX,GY,this.ts,M.veh,{lights:1,t:T,out:l?l.out:0,wrot:this.wr||0,noLad:1});
    if(l){const p=this.pivot();ladder(X,p[0],p[1],l.a,l.L,1);const b=this.bc();l.cargo.forEach((q,i)=>person(X,b[0]-14+i*26,b[1]+8,.42,{upper:1,shirt:q.shirt,hair:q.hair,long:q.long}));
      ff(X,b[0]+(l.cargo.length?-30:0)+(l.cargo.length?0:-6),b[1]+12,.38,{helm:HELM[WHO],point:0});const t=this.tip(l.a,l.L);basket(X,t[0],t[1],1)
      ;l.cargo.forEach((q,i)=>person(X,b[0]-12+i*26,b[1]+12,.4,{upper:1,shirt:q.shirt,hair:q.hair,long:q.long}))}
    if(this.cat&&this.cat.st==='bas'){const b=this.bc();cat(X,b[0]+10,b[1]+6,.9,{t:T})}
    // hasič s hadicou
    if(this.tools.some(t=>t!=='ladder')&&!(this.cut&&this.cut.on)){ff(X,this.ffp.x,GY,.95,{helm:HELM[WHO],hose:1,aim:this.ffp.aim,t:T})}
    if(this.cut&&this.cut.on&&this.door.on){ff(X,this.CX+108*this.cs,GY,.95,{helm:HELM[WHO],point:1,aim:PI*1.1,flip:0,t:T})}
    if(this.kind==='cat'){const g=this.girl;person(X,g.x,GY,.62,{kid:1,shirt:'#e86aa0',hair:'#c9853a',long:1,wave:this.cat.st!=='home',hold:this.cat.st==='home',t:T});if(this.cat.st==='out'||this.cat.st==='home')cat(X,this.cat.x,this.cat.y,.8,{t:T})}
    this.ppl.forEach(q=>{if(q.st==='walk')person(X,q.x,GY+4,.58,{walk:1,t:T,flip:1,shirt:q.shirt,hair:q.hair,long:q.long,kid:q.kid})});
    // voda
    this.WP.forEach(p=>spr(X,p.k==='f'?'foam':'drop',p.x,p.y,p.k==='f'?8:6.5));
    this.PP.forEach(p=>{if(p.heart){X.fillStyle='#ff5a7a';X.globalAlpha=1-p.t/p.L;X.beginPath();X.arc(p.x-4,p.y,5,PI,0);X.arc(p.x+4,p.y,5,PI,0);X.lineTo(p.x,p.y+10);X.closePath();X.fill();X.globalAlpha=1}else if(!p.sp){X.fillStyle=p.c;circ(X,p.x,p.y,p.r);X.fill()}});
    // dym
    this.SP.forEach(p=>{X.globalAlpha=Math.min(1,p.a*2)*(1-p.a/p.L);spr(X,p.st?'steam':'smoke',p.x,p.y,p.r*1.6)});X.globalAlpha=1;
    // noc
    X.save();if(n){X.globalCompositeOperation='multiply';X.fillStyle='#46507a';X.fillRect(0,0,VW,VH)}
    X.globalCompositeOperation='lighter';
    this.F.forEach(f=>{if(!f.out){X.globalAlpha=n?.9:.55;spr(X,'glow',f.x,f.y,f.r*(3.2+f.hp)+Math.sin(T*13+f.id)*6)}});X.globalAlpha=1;
    if(n){spr(X,'light',this.TX+170*this.ts,GY-80,150)}
    for(const p of this.FP){const k=p.t/p.L;X.globalAlpha=(1-k)*.85;spr(X,k<.45?'flame':'flame2',p.x,p.y,p.r*(1-k*.55))}
    X.globalAlpha=1;this.PP.forEach(p=>{if(p.sp)spr(X,'spark',p.x,p.y,p.r*3)});X.restore();
    if(n){truck(X,this.TX,GY,this.ts,M.veh,{lights:1,t:T,out:l?l.out:0,wrot:this.wr||0,noLad:1});if(l){const p=this.pivot();ladder(X,p[0],p[1],l.a,l.L,1)}}
    // ukazovatele
    if(this.cut&&this.cut.on)this.cut.pts.forEach((q,i)=>{if(this.cut.p[i]>=1)return;X.strokeStyle='#ffd23a';X.lineWidth=5;circ(X,q[0],q[1],20+Math.sin(T*6)*4);X.stroke();if(this.cut.p[i]>0){X.strokeStyle='#fff';X.lineWidth=6;X.beginPath();X.arc(q[0],q[1],30,-PI/2,-PI/2+TAU*this.cut.p[i]);X.stroke()}});
    if(A&&!this.won){if(this.kind==='cat'&&this.cat.st==='tree'&&!this.auto)this.hand(this.cat.x,this.cat.y-20);else if(this.kind==='people'&&!this.auto&&!this.lad.cargo.length){const q=this.ppl.find(z=>z.st==='win');if(q)this.hand(q.w.x,q.w.y);else{const f=this.F.find(z=>!z.out);if(f&&!this.autoF)this.hand(f.x,f.y)}}
      else if(!this.autoF&&this.kind!=='cat'&&!(this.cut&&this.cut.on)){const f=this.F.find(z=>!z.out);if(f)this.hand(f.x,f.y)}
      else if(this.cut&&this.cut.on){const i=this.cut.p[0]<1?0:1;if(this.cut.p[i]<1)this.hand(this.cut.pts[i][0],this.cut.pts[i][1])}}
    if(!A&&this.tool==='ladder'&&this.lad&&!this.lad.tgt&&this.tm<6){const b=this.bc();this.hand(b[0]+60,b[1]-40)}
    // vietor
    if(this.wind){X.save();X.translate(VW/2,40);X.fillStyle='rgba(0,0,0,.35)';rr(X,-70,-24,140,48,24);X.fill();X.strokeStyle='#fff';X.lineWidth=4;X.lineCap='round';for(let i=0;i<3;i++){const o=((T*60*Math.sign(this.wind)+i*30)%90+90)%90-45;X.beginPath();X.moveTo(o-14,-10+i*10);X.lineTo(o+14,-10+i*10);X.stroke()}
      X.fillStyle='#fff';X.beginPath();const d=Math.sign(this.wind);X.moveTo(d*56,0);X.lineTo(d*40,-10);X.lineTo(d*40,10);X.fill();X.restore()}
    // nádrž
    if(this.hyd&&!this.won){const x=48,y=110;X.fillStyle='rgba(0,0,0,.4)';rr(X,x-26,y-10,52,200,16);X.fill();const k=this.hyd.con>=1?Math.max(this.tank,.999*Math.min(1,this.tank)):this.tank;X.fillStyle=k<.25?'#ff6a55':'#4fa8f0';rr(X,x-16,y+150-140*k,32,140*k,8);X.fill();X.save();X.translate(x,y+170);X.scale(.7,.7);ico(X,'water',18,{});X.restore()}
    // tlačidlá
    if(!this.won){btn(48,44,30,'home',()=>{quiet();hush();go('map')},{col:'dark'});
      if(!A&&this.tools.length>1&&!(this.cut&&this.cut.on)){this.tools.forEach((t,i)=>{const ic=t==='hose'?'water':t;btn(VW-80-i*128,VH-80,52,ic,()=>{this.tool=t;this.ptr=null;if(this.lad)this.lad.tgt=null},{col:t==='foam'?'white':t==='ladder'?'yellow':'blue',on:this.tool===t,pulse:t==='foam'&&this.said.fuel&&this.tool!=='foam'})})}
      if(!A&&this.lad){btn(80,VH-80,46,'left',null,{hold:'tl',col:'gray',on:HOLD.tl,pulse:this.said.wire&&this.TX>VW*.3});btn(190,VH-80,46,'right',null,{hold:'tr',col:'gray',on:HOLD.tr})}}},
  hand(x,y){const b=Math.sin(T*5)*10;X.save();X.translate(x+30,y+40+b);X.rotate(-.5);X.globalAlpha=.9;X.fillStyle='rgba(0,0,0,.3)';X.scale(30,30);ico(X,'hand',1,{});X.restore()}};
