'use strict';
/* ===== Lesný požiar: vrtuľník s vedrom ===== */
SCN.heli={
  gy(x){const k=x/VW;return k<.27?600:600-Math.sin(clamp((k-.27)/.73,0,1)*PI*.85)*140-(k-.27)*30},
  enter(){const A=isA(),m=M;this.A=A;this.tm=0;this.won=0;this.wt=0;this.fin=0;this.se=m.se;this.wind=m.wind?(Math.random()<.5?-1:1)*rnd(.7,1):0;
    this.h={x:VW*.12,y:200,vx:0,vy:0};this.b={x:VW*.12,y:320,px:VW*.12,py:320};this.fill=A?1:0;this.ptr=null;this.drop=0;this.said={};
    this.FP=[];this.SP=[];this.WP=[];this.PP=[];this.trees=[];const r=srand(MI*17+3);
    for(let x=VW*.3;x<VW-20;x+=rnd(44,62)){const s=rnd(.85,1.15);const y=this.gy(x)+8;this.trees.push({x,y,s,seed:(r()*1e5)|0,hp:0,on:0,burnt:0,cy:y-95*s,r:46*s,es:0,ef:0,sp:rnd(0,6)})}
    const cand=this.trees.slice(2).sort(()=>Math.random()-.5);for(let i=0;i<m.fires;i++){cand[i].on=1;cand[i].hp=rnd(.75,1)}
    this.startF=m.fires;
    say(A?'Ťahaj vrtuľník prstom nad oheň. Voda sa vyleje sama!':'Ťahaj vrtuľník prstom. Najprv naber vodu z jazera, potom ju vylej nad ohňom tlačidlom s vedrom.'+(this.wind?' Pozor, fúka vietor!':''))},
  down(p,id){if(!this.won)this.ptr={id,x:p.x,y:p.y}},
  move(p,id){if(this.ptr&&this.ptr.id===id){this.ptr.x=p.x;this.ptr.y=p.y}},
  up(p,id){if(this.ptr&&this.ptr.id===id)this.ptr=null},
  doDrop(){if(this.fill<=.05||this.drop>0)return;this.drop=this.fill;SFX.drop()},
  update(dt){const A=this.A,h=this.h,b=this.b;if(!this.won)this.tm+=dt;
    let tx=h.x,ty=h.y;if(this.ptr){tx=this.ptr.x;ty=this.ptr.y-120}
    const ax=(tx-h.x)*3.2-h.vx*2.6,ay=(ty-h.y)*3.2-h.vy*2.6;h.vx=clamp(h.vx+ax*dt,-340,340);h.vy=clamp(h.vy+ay*dt,-260,260);h.x+=h.vx*dt;h.y+=h.vy*dt;
    const lake=h.x<VW*.26;const maxY=lake?452:this.gy(h.x)-310;h.x=clamp(h.x,70,VW-70);if(h.y>maxY){h.y=maxY;h.vy=Math.min(0,h.vy)}if(h.y<90){h.y=90;h.vy=Math.max(0,h.vy)}
    // vedro (kyvadlo)
    const hx=h.x,hy=h.y+40,ROPE=120;const nx=b.x+(b.x-b.px)*.985,ny=b.y+(b.y-b.py)*.985+900*dt*dt;b.px=b.x;b.py=b.y;b.x=nx+this.wind*20*dt*dt;b.y=ny;
    const d=dist(b.x,b.y,hx,hy)||1;b.x=hx+(b.x-hx)/d*ROPE;b.y=hy+(b.y-hy)/d*ROPE;if(b.y>612&&b.x<VW*.26){b.y=612}
    if(b.x<VW*.26&&b.y>=596&&!A){if(this.fill<1){this.fill=Math.min(1,this.fill+dt*.8);if(Math.random()<dt*4)SFX.fill();if(Math.random()<dt*20)this.PP.push({x:b.x+rnd(-20,20),y:600,vx:rnd(-60,60),vy:-rnd(60,160),t:0,L:.5,r:rnd(2,4),c:'#cfe8ff'});if(this.fill>=1)this.say1('full','Vedro je plné! Leť nad oheň.')}}
    if(!A&&this.fill<.05&&this.tm>2&&!this.drop)this.say1('fillit','Leť nízko nad jazero a ponor vedro do vody.');
    // Adamko: automatické vylievanie
    if(A&&!this.drop&&this.trees.some(t=>t.on&&Math.abs(t.x-b.x)<70)){this.fill=1;this.doDrop()}
    if(this.drop>0){const k=Math.min(this.drop,dt*1.4);this.drop-=k;if(!A)this.fill=Math.max(0,this.fill-k);this.emit=(this.emit||0)+k*130;
      while(this.emit>=1){this.emit--;this.WP.push({x:b.x+rnd(-14,14),y:b.y+18,vx:h.vx*.85+rnd(-30,30),vy:Math.max(0,h.vy)+rnd(20,80),t:0})}
      if(this.drop<=0.001){this.drop=0;if(A)this.fill=1}}
    for(const p of this.WP){p.vy+=900*dt;p.vx+=this.wind*120*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.t+=dt;
      for(const t of this.trees){if(t.on&&Math.abs(p.x-t.x)<t.r*(A?1.6:1.05)&&p.y>t.cy-t.r*.5&&p.y<t.cy+t.r){t.hp-=A?.05:.017;p.dead=1;if(Math.random()<.3)this.SP.push({x:p.x,y:p.y,vx:rnd(-10,10),vy:-rnd(30,60),r:12,a:0,L:1.5,st:1});break}}
      if(p.y>this.gy(p.x)+6){p.dead=1;if(Math.random()<.3)this.PP.push({x:p.x,y:p.y-4,vx:rnd(-60,60),vy:-rnd(40,120),t:0,L:.35,r:3,c:'#bfe3ff'})}}
    this.WP=this.WP.filter(p=>!p.dead);
    let burning=0;for(const t of this.trees){if(!t.on)continue;
      if(t.hp<=0){t.on=0;SFX.sizzle();for(let i=0;i<12;i++)this.SP.push({x:t.x+rnd(-20,20),y:t.cy,vx:rnd(-15,15),vy:-rnd(40,80),r:rnd(16,28),a:0,L:2.4,st:1});if(this.trees.some(q=>q.on))sayQ(pick(PRAISE),.8);continue}
      burning++;if(!A)t.hp=Math.min(1,t.hp+dt*.01);t.burnt=Math.min(1,t.burnt+dt*.04);
      if(M.spread&&!A&&t.hp>.85){t.sp+=dt;if(t.sp>12){t.sp=0;const live=this.trees.filter(q=>q.on).length;if(live<this.startF+3){const dir=this.wind?Math.sign(this.wind):(Math.random()<.5?-1:1);const nb=this.trees.filter(q=>!q.on&&q.burnt<.3&&Math.abs(q.x-t.x)<90).sort((a,c)=>(Math.sign(c.x-t.x)===dir)-(Math.sign(a.x-t.x)===dir))[0];if(nb){nb.on=1;nb.hp=.35;SFX.whoosh();sayQ('Oheň preskočil na ďalší strom!',1)}}}}
      t.ef+=dt*30*(.4+t.hp);while(t.ef>=1){t.ef--;this.FP.push({x:t.x+rnd(-t.r*.6,t.r*.6),y:t.cy+rnd(-t.r*.5,t.r*.6),vx:this.wind*40+rnd(-10,10),vy:-rnd(70,150),t:0,L:rnd(.45,.85),r:t.r*rnd(.5,.85)*(.6+t.hp*.5)})}
      t.es+=dt*4*t.hp;while(t.es>=1){t.es--;this.SP.push({x:t.x,y:t.cy-t.r,vx:this.wind*50+rnd(-8,8),vy:-rnd(40,70),r:22,a:0,L:rnd(3.5,5)})}}
    for(const p of this.FP){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}this.FP=this.FP.filter(p=>p.t<p.L);if(this.FP.length>420)this.FP.splice(0,this.FP.length-420);
    for(const p of this.SP){p.a+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx+=this.wind*25*dt;p.r+=dt*14}this.SP=this.SP.filter(p=>p.a<p.L);if(this.SP.length>160)this.SP.splice(0,this.SP.length-160);
    for(const p of this.PP){p.t+=dt;p.vy+=600*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}this.PP=this.PP.filter(p=>p.t<p.L);
    lset('rotor',.09,0,'noise',260,.6);if(LOOPS.rotor&&!this.lfo&&AC){try{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=13;g.gain.value=.06;o.connect(g);g.connect(LOOPS.rotor.g.gain);o.start();this.lfo=o}catch(e){}}
    lset('fire',burning?.06:0,0,'noise',420,.5);
    if(!this.won&&!burning){this.won=1;SFX.cheer();say(pick(['Les je zachránený!','Hurá! Všetky ohne sú uhasené!']))}
    if(this.won){this.wt+=dt;if(this.wt>3.2&&!this.fin){this.fin=1;try{this.lfo&&this.lfo.stop()}catch(e){}this.lfo=null;finish()}}},
  say1(k,t){if(this.said[k])return;this.said[k]=1;say(t)},
  draw(){const se=this.se,A=this.A;
    blit(layer('heli',(c,w,h)=>{sky(c,w,h,se);cloud(c,w*.3,90,1);cloud(c,w*.75,60,.8,.8);
      c.fillStyle=SEAS[se].far;c.beginPath();c.moveTo(0,420);[[.08,330],[.18,250],[.26,320],[.38,200],[.48,300],[.6,230],[.72,160],[.84,260],[.95,210],[1,280]].forEach(q=>c.lineTo(q[0]*w,q[1]));c.lineTo(w,460);c.lineTo(0,460);c.fill();
      c.fillStyle='rgba(255,255,255,.85)';[[.18,250],[.38,200],[.72,160],[.95,210]].forEach(q=>{c.beginPath();c.moveTo(q[0]*w-26,q[1]+30);c.lineTo(q[0]*w,q[1]);c.lineTo(q[0]*w+26,q[1]+30);c.lineTo(q[0]*w+8,q[1]+22);c.lineTo(q[0]*w-6,q[1]+32);c.fill()});
      hills(c,w,470,shade(SEAS[se].grass[1],-.15),40,5,30);
      for(let x=10;x<w;x+=26)pine(c,x,470+Math.sin(x*.05)*6,.45,se,x|0);
      c.fillStyle=lg(c,0,420,0,h,[0,SEAS[se].grass[0],1,SEAS[se].grass[1]]);c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=10)c.lineTo(x,this.gy(x));c.lineTo(w,h);c.fill();
      c.fillStyle=lg(c,0,596,0,h,[0,'#5aa0d0',1,'#2f6e9c']);c.beginPath();c.ellipse(w*.12,640,w*.15,46,0,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<6;i++)c.fillRect(w*.04+i*w*.03,618+i%3*12,30,2);
      this.trees.forEach(t=>pine(c,t.x,t.y,t.s,se,t.seed))}));
    this.trees.forEach(t=>{if(t.burnt>0)pine(X,t.x,t.y,t.s,se,t.seed,{burnt:t.burnt})});
    this.WP.forEach(p=>spr(X,'drop',p.x,p.y,7));
    this.PP.forEach(p=>{X.fillStyle=p.c;circ(X,p.x,p.y,p.r);X.fill()});
    this.SP.forEach(p=>{X.globalAlpha=Math.min(1,p.a*2)*(1-p.a/p.L);spr(X,p.st?'steam':'smoke',p.x,p.y,p.r*1.6)});X.globalAlpha=1;
    const h=this.h,b=this.b;X.strokeStyle='#2b2d31';X.lineWidth=2;X.beginPath();X.moveTo(h.x,h.y+40);X.lineTo(b.x,b.y-18);X.stroke();bucket(X,b.x,b.y,1,this.fill);
    heli(X,h.x,h.y,.62,{t:T,tilt:h.vx/340*.22,pilot:1});
    X.save();X.globalCompositeOperation='lighter';this.trees.forEach(t=>{if(t.on){X.globalAlpha=.5;spr(X,'glow',t.x,t.cy,t.r*3.4)}});X.globalAlpha=1;
    for(const p of this.FP){const k=p.t/p.L;X.globalAlpha=(1-k)*.95;spr(X,k<.45?'flame':'flame2',p.x,p.y,p.r*(1-k*.55))}X.restore();X.globalAlpha=1;
    if(!A&&!this.won){const x=VW-60,y=140;X.fillStyle='rgba(0,0,0,.4)';rr(X,x-26,y-10,52,200,16);X.fill();X.fillStyle='#4fa8f0';rr(X,x-16,y+180-170*this.fill,32,170*this.fill,8);X.fill();
      btn(VW-90,VH-90,62,'bucket',()=>this.doDrop(),{col:'blue',dim:this.fill<.05,pulse:this.fill>.9&&this.trees.some(t=>t.on&&Math.abs(t.x-b.x)<150)})}
    if(this.wind){X.save();X.translate(VW/2,40);X.fillStyle='rgba(0,0,0,.35)';rr(X,-70,-24,140,48,24);X.fill();X.strokeStyle='#fff';X.lineWidth=4;X.lineCap='round';for(let i=0;i<3;i++){const o=((T*60*Math.sign(this.wind)+i*30)%90+90)%90-45;X.beginPath();X.moveTo(o-14,-10+i*10);X.lineTo(o+14,-10+i*10);X.stroke()}X.restore()}
    if(!this.won)btn(48,44,30,'home',()=>{quiet();hush();try{this.lfo&&this.lfo.stop()}catch(e){}this.lfo=null;go('map')},{col:'dark'});
    if(A&&!this.ptr&&!this.won){const f=this.trees.find(t=>t.on);if(f)SCN.site.hand.call(this,f.x,f.cy-150)}}};
