'use strict';
/* ===== Zlatý pohár – zápas: fyzika lopty, hráči, umelá inteligencia, ovládanie ===== */
const DEC=6.2,GRAV=9.8;
let M=null;
const SKINS=['#f6d0ad','#eac09a','#d9a77c','#c58c5c','#8d5a3b','#f3c9a5'];
const HAIRS=['#2b1a10','#4a2c17','#8a5a2b','#d9b26b','#151515','#6b3b1f','#c9a15a'];
// rozostavenie (súradnice v smere útoku tímu: x dopredu)
const FORM=[{x:-HX+1,y:0},{x:-22,y:0},{x:-9,y:-13},{x:-9,y:13},{x:3,y:0}];
// úroveň súpera 0..4
function skillOf(l){return{spd:.8+.06*l,tackle:.55+.45*l,gk:.22+.15*l,acc:.5+.11*l,shoot:.35+.1*l,think:1.35-.12*l,pass:.5+.08*l}}

function mkPlayer(team,role,kit,num){return{team,role,gk:role===0,x:0,y:0,vx:0,vy:0,dvx:0,dvy:0,fx:team===0?1:-1,fy:0,spd:0,ph:Math.random()*6,kickT:0,dive:0,diveDir:1,fall:0,slide:0,cheer:0,
  num,skin:pick(SKINS),hair:pick(HAIRS),kit,maxV:7,think:Math.random(),holdT:0,cd:0,plan:null,human:false,ring:false,arrow:false,tag:'',passive:false,want:1}}

function newMatch(o){
  const kid=!!o.kid;
  const tA=o.a,tB=o.b;
  const kA=kitFor(tA,null),kB=kitFor(tB,tA);kA.sock=kA.trim;kB.sock=kB.trim;
  const gkA={shirt:'#2e7d32',trim:'#c6ff00',shorts:'#1b1b1b',sock:'#2e7d32'},gkB={shirt:'#ff8f00',trim:'#212121',shorts:'#212121',sock:'#ff8f00'};
  if(cdist(kA.shirt,gkA.shirt)<120)gkA.shirt='#6a1b9a';if(cdist(kB.shirt,gkB.shirt)<120)gkB.shirt='#00acc1';
  M={kid,demo:!!o.demo,a:tA,b:tB,lvl:o.lvl||0,dur:o.dur||180,t:0,state:'intro',stT:0,kickTeam:0,
    teams:[{ti:tA,side:1,score:0,sk:skillOf(kid?0:Math.max(1.5,o.lvl||0))},{ti:tB,side:-1,score:0,sk:skillOf(o.lvl||0)}],
    pl:[],ctrl:null,recv:null,chaser:[null,null],joyIdle:0,charge:0,lastMin:false,onEnd:o.onEnd||null,cup:o.cup,round:o.round,endT:0,said:{},goalsLog:[]};
  if(o.demo){M.teams[0].sk=skillOf(1.5);M.teams[1].sk=skillOf(1.5)}
  const nums=[1,4,7,11,9];
  if(kid){
    const ad=mkPlayer(0,4,kA,3);ad.human=true;ad.maxV=6.2;ad.tag='';M.pl.push(ad);M.ctrl=ad;
    const g=mkPlayer(1,0,gkB,1);M.pl.push(g);
    for(let i=0;i<2;i++){const p=mkPlayer(1,2+i,kB,5+i);p.passive=true;p.maxV=2.2;M.pl.push(p)}
  }else{
    for(let t=0;t<2;t++)for(let r=0;r<5;r++){const p=mkPlayer(t,r,r===0?(t?gkB:gkA):(t?kB:kA),nums[r]);p.maxV=r===0?6.5:7*(t===1?M.teams[1].sk.spd:(o.demo?.9:.92));M.pl.push(p)}
    if(!o.demo){M.ctrl=M.pl[4];M.ctrl.human=true;M.ctrl.maxV=7.4}
  }
  M.B={x:0,y:0,z:0,vx:0,vy:0,vz:0,owner:null,rot:0,trail:0,last:null,shot:null};
  CAM.zoom=o.demo?1:kid?.62:.86;camSetup();
  kickoff(0);camFollow(0,0,1,true);
  return M}

function teamOf(pl){return M.teams[pl.team]}
function setPos(p,x,y){p.x=x;p.y=y;p.vx=p.vy=0;p.dvx=p.dvy=0;p.plan=null;p.dive=0;p.fall=0;p.slide=0;p.cheer=0;p.kickT=0;p.holdT=0}
function kickoff(team){M.state='intro';M.stT=0;M.kickTeam=team;const B=M.B;B.x=B.y=B.z=0;B.vx=B.vy=B.vz=0;B.owner=null;B.shot=null;M.recv=null;
  for(const p of M.pl){const s=M.teams[p.team].side,f=FORM[p.role];let x=f.x,y=f.y;
    if(M.kid){if(p.human){x=-1.2;y=0}else if(p.gk){x=-HX+1}else{x=12+p.role*4;y=(p.role===2?-8:8)}}
    else{x=Math.min(x,-1.5);if(p.role===4&&p.team===team){x=-.7;y=0}}
    setPos(p,x*s,y);p.fx=s;p.fy=0}
  const k=M.pl.find(p=>p.team===team&&p.role===4);if(k){B.owner=k;k.cd=0}
  if(M.ctrl&&!M.kid){M.ctrl.human=false;M.ctrl=M.pl.find(p=>p.team===0&&p.role===4);M.ctrl.human=true}
}

/* ---------- ovládanie ---------- */
const IN={joy:{id:null,on:false,bx:0,by:0,x:0,y:0,vx:0,vy:0},tgt:{id:null,on:false,x:0,y:0},btn:{pass:{id:null,down:false,hit:false},shoot:{id:null,down:false,hit:false,up:false},pause:{hit:false}},keys:{}};
function btnGeo(){const r=Math.min(W,H)*(KID()?.12:.105);return{shoot:{x:W-r*1.35,y:H-r*1.45,r:r*1.1},pass:{x:W-r*3.65,y:H-r*.95,r:r*.86},pause:{x:Math.max(34,W*.04),y:Math.max(34,H*.06),r:24}}}
function inBtn(b,x,y){return hyp(x-b.x,y-b.y)<b.r*1.25}
function tStart(id,x,y){const G=btnGeo();
  if(inBtn(G.pause,x,y)){IN.btn.pause.hit=true;return}
  if(inBtn(G.shoot,x,y)){const b=IN.btn.shoot;b.id=id;b.down=true;b.hit=true;return}
  if(!M.kid&&inBtn(G.pass,x,y)){const b=IN.btn.pass;b.id=id;b.down=true;b.hit=true;return}
  if(M.kid){IN.tgt={id,on:true,x,y};return}
  if(!IN.joy.on&&x<W*.6){const j=IN.joy;j.id=id;j.on=true;j.bx=x;j.by=y;j.x=x;j.y=y;j.vx=j.vy=0}}
function tMove(id,x,y){const j=IN.joy;if(j.on&&j.id===id){const R=Math.min(W,H)*.11;let dx=x-j.bx,dy=y-j.by;const d=hyp(dx,dy);if(d>R){j.bx+=dx*(1-R/d);j.by+=dy*(1-R/d);dx=x-j.bx;dy=y-j.by}j.x=x;j.y=y;j.vx=dx/R;j.vy=-dy/R}
  if(IN.tgt.on&&IN.tgt.id===id){IN.tgt.x=x;IN.tgt.y=y}}
function tEnd(id){const j=IN.joy;if(j.on&&j.id===id){j.on=false;j.vx=j.vy=0;j.id=null}
  if(IN.tgt.id===id)IN.tgt.on=false;
  for(const k of['pass','shoot']){const b=IN.btn[k];if(b.id===id){b.down=false;b.id=null;if(k==='shoot')b.up=true}}}
function joyVec(){let x=IN.joy.vx,y=IN.joy.vy;const k=IN.keys;if(k.ArrowLeft||k.a)x=-1;if(k.ArrowRight||k.d)x=1;if(k.ArrowUp||k.w)y=1;if(k.ArrowDown||k.s)y=-1;const d=hyp(x,y);if(d>1){x/=d;y/=d}return{x,y,m:Math.min(1,d)}}
function resetInput(){IN.joy.on=false;IN.joy.vx=IN.joy.vy=0;IN.tgt.on=false;for(const k of['pass','shoot']){const b=IN.btn[k];b.down=b.hit=false;b.id=null}IN.btn.shoot.up=false;IN.btn.pause.hit=false}

/* ---------- akcie ---------- */
function dist(a,b){return hyp(a.x-b.x,a.y-b.y)}
function release(pl){const B=M.B;B.owner=null;pl.cd=.32;pl.kickT=.28;pl.holdT=0;B.last=pl}
function doPass(pl,t){const B=M.B;if(!t)return;
  const lx=t.x+t.vx*.45,ly=t.y+t.vy*.45;const dx=lx-B.x,dy=ly-B.y,d=Math.max(.5,hyp(dx,dy));
  const v=clamp(Math.sqrt(16+2*DEC*d),8,25);release(pl);B.vx=dx/d*v;B.vy=dy/d*v;B.vz=d>16?2.2:.4;B.shot=null;M.recv=t;
  if(!M.demo)SFX.pass();
  if(pl.team===0&&!M.demo&&!t.gk)switchCtrl(t)}
function bestMate(pl,dx,dy){let best=null,bs=-1e9;const d0=hyp(dx,dy)||1;dx/=d0;dy/=d0;const s=teamOf(pl).side;
  for(const t of M.pl){if(t===pl||t.team!==pl.team||t.passive)continue;const ex=t.x-pl.x,ey=t.y-pl.y,e=hyp(ex,ey)||1;
    let sc=(ex*dx+ey*dy)/e*1.6-e/40;if(t.gk)sc-=1.5;
    // voľný priestor
    let press=99;for(const o of M.pl)if(o.team!==pl.team)press=Math.min(press,hyp(o.x-t.x,o.y-t.y));sc+=Math.min(press,6)*.08;
    // súper v ceste
    for(const o of M.pl){if(o.team===pl.team)continue;const ox=o.x-pl.x,oy=o.y-pl.y,along=(ox*ex+oy*ey)/e;if(along>0&&along<e){const perp=Math.abs(ox*ey-oy*ex)/e;if(perp<1.2)sc-=.7}}
    if(e<3)sc-=1;sc+=(t.x-pl.x)*s*.01;
    if(sc>bs){bs=sc;best=t}}return best}
function doShoot(pl,power,aimY,human){const B=M.B,s=teamOf(pl).side,gx=s*HX,opp=M.teams[1-pl.team];
  const gk=M.pl.find(p=>p.team!==pl.team&&p.gk);
  let ty=aimY;if(ty==null){ty=gk?(gk.y>0?-1:1)*(GW/2-.8):rnd(-2,2)}
  ty=clamp(ty,-GW/2+.45,GW/2-.45);
  const sk=teamOf(pl).sk;
  let err=human?(.03+.07*power)*(rnd(-1,1)):(1-sk.acc)*rnd(-.3,.3);
  if(M.kid)err=0;
  const dx=gx-B.x,dy=ty-B.y,d=hyp(dx,dy);let ang=Math.atan2(dy,dx)+err;
  const v=M.kid?17:13+15*power;const t=d/v;let h=M.kid?.5:.35+power*1.15;if(!M.kid&&power>.96&&Math.random()<.5)h+=1.8;
  release(pl);B.vx=Math.cos(ang)*v;B.vy=Math.sin(ang)*v;B.vz=clamp((h+4.9*t*t)/t,0,14);B.trail=1;
  B.shot={team:pl.team,t:T};
  if(!M.demo){SFX.kick(power);if(!M.kid&&Math.random()<.6)say(pick(['Strela!','Vystrelil!','Na bránu!','Pozor, strela!']),1)}
  if(gk)planSave(gk,pl)}
function planSave(gk,shooter){const B=M.B,s=teamOf(shooter).side,gx=s*HX;
  const tg=(gx-B.x)/B.vx;if(!(tg>0))return;const yHit=B.y+B.vy*tg,zHit=B.z+B.vz*tg-4.9*tg*tg;
  const onT=Math.abs(yHit)<GW/2+.05&&zHit<GH+.1;const sk=teamOf(gk).sk;
  const react=M.kid?.5:clamp(.32-.04*(M.teams[gk.team].sk.gk*6),.12,.32);
  const need=Math.abs(yHit-gk.y),reach=.9+Math.max(0,tg-react)*6;
  let save=false;if(onT&&need<=reach&&zHit<GH+.2)save=Math.random()<sk.gk*(1-clamp((need-1.2)/6,0,.45));
  if(M.kid){save=false}
  gk.plan={t:react,y:onT?(save?yHit:yHit-Math.sign(yHit-gk.y||1)*(.9+Math.random())):gk.y,z:zHit,save,on:onT,life:tg+.6};
  if(!save)gk.cd=tg+.35}
function switchCtrl(p){if(!p||p===M.ctrl||p.gk||M.demo||M.kid)return;if(M.ctrl)M.ctrl.human=false;M.ctrl=p;p.human=true}
function nearestMate(pl,toBall){let b=null,bd=1e9;for(const p of M.pl){if(p.team!==pl.team||p.gk||p===pl)continue;const d=hyp(p.x-M.B.x,p.y-M.B.y);if(d<bd){bd=d;b=p}}return b}

/* ---------- aktualizácia ---------- */
function matchUpdate(dt){if(!M)return;const B=M.B;M.stT+=dt;
  if(M.state==='intro'){if(M.stT>1.3){M.state='play';M.stT=0;if(!M.demo){SFX.whistle(1)}}}
  else if(M.state==='play'){if(!M.kid){M.t+=dt;
      if(!M.demo&&!M.lastMin&&M.t>M.dur-30){M.lastMin=true;say('Posledná minúta!',2)}
      if(M.t>=M.dur){M.state='end';M.stT=0;if(!M.demo){SFX.whistle(3);endSpeech()}}}}
  else if(M.state==='goal'){if(M.stT>3.2){kickoff(M.kickTeam)}}
  else if(M.state==='end'){if(M.stT>3&&!M.endDone){M.endDone=true;if(M.demo){restartDemo()}else if(M.onEnd)M.onEnd(M)}}
  const live=M.state==='play'||M.state==='goal'||M.state==='end';
  for(const p of M.pl){p.kickT-=dt;p.cd-=dt;p.cheer-=dt;if(p.dive>0&&!p.plan)p.dive=Math.max(0,p.dive-dt*.8);if(p.fall>0)p.fall-=dt;if(p.slide>0)p.slide-=dt}
  if(M.state==='play'){
    chasers();
    for(const p of M.pl){if(p.human){if(M.kid)kidInput(p,dt);else humanInput(p,dt)}else if(p.gk)aiGK(p,dt);else if(p.passive)aiPassive(p,dt);else aiField(p,dt)}
  }else if(M.state==='goal'||M.state==='end'){for(const p of M.pl){if(p.cheer>0){p.dvx=p.fx*2;p.dvy=0}else{p.dvx*=.9;p.dvy*=.9}}}
  else{for(const p of M.pl){p.dvx=p.dvy=0}}
  if(M.state!=='intro')movePlayers(dt);
  if(M.state!=='intro')ballUpdate(dt);
  if(M.state==='play')contact(dt);
  IN.btn.pass.hit=false;IN.btn.shoot.hit=false;IN.btn.shoot.up=false;
  // kamera
  let cx=B.x+B.vx*.25,cy=B.y*.55;if(M.state==='intro')cx=0;camFollow(cx,cy,dt);
  crowdJump=Math.max(0,crowdJump-dt*.25);
  if(CRWD&&!M.demo){const near=Math.max(0,1-(HX-Math.abs(B.x))/20);crowdLevel(near*.6)}
}
function endSpeech(){const a=M.teams[0].score,b=M.teams[1].score,na=TEAMS[M.a].n,nb=TEAMS[M.b].n;
  if(a>b)say('Koniec zápasu! Vyhrali '+na+', '+numw(a)+' ku '+numw(b)+'! Gratulujem!',3);else if(b>a)say('Koniec zápasu. Tentoraz vyhrali '+nb+'. Nevadí, nabudúce to dáš!',3);else say('Koniec zápasu. Remíza, '+numw(a)+' ku '+numw(b)+'.',3)}

function chasers(){const B=M.B;for(let t=0;t<2;t++){let best=null,bd=1e9;const tx=B.x+B.vx*.35,ty=B.y+B.vy*.35;
  for(const p of M.pl){if(p.team!==t||p.gk||p.passive||p.fall>0)continue;const d=hyp(p.x-tx,p.y-ty);if(d<bd){bd=d;best=p}}M.chaser[t]=best}}

function humanInput(p,dt){const B=M.B,j=joyVec();p.dvx=j.x*p.maxV;p.dvy=j.y*p.maxV;
  if(j.m>.2)M.joyIdle=0;else M.joyIdle+=dt;
  const bs=IN.btn.shoot,bp=IN.btn.pass;
  if(B.owner===p){
    if(bp.hit){const dx=j.m>.3?j.x:p.fx,dy=j.m>.3?j.y:p.fy;doPass(p,bestMate(p,dx,dy));return}
    if(bs.down||IN.keys.c){M.charge=Math.min(1,M.charge+dt/.85)}
    if((bs.up||(M.kcUp))&&M.charge>0){const aim=Math.abs(j.y)>.35?Math.sign(j.y)*(GW/2-.7):null;doShoot(p,Math.max(.35,M.charge),aim,true);M.charge=0;M.kcUp=false}
  }else{
    if(!bs.down)M.charge=0;
    if(bp.hit){const n=nearestMate(p);if(n){switchCtrl(n);return}}
    if(bs.hit&&p.slide<=0&&p.fall<=0){p.slide=.42;const d=hyp(p.dvx,p.dvy)||1;const fx=j.m>.2?j.x:p.fx,fy=j.m>.2?j.y:p.fy,fd=hyp(fx,fy)||1;p.vx=fx/fd*10;p.vy=fy/fd*10;SFX.tackle()}
    // automatické prepnutie na hráča bližšie k lopte
    const opp=B.owner&&B.owner.team===1,free=!B.owner;
    if((opp||(free&&M.recv==null))&&p.slide<=0){const n=nearestMate(p);if(n){const dn=dist(n,B),dp=dist(p,B);if(dn+4<dp&&(M.joyIdle>.35||dp>16))switchCtrl(n)}}
  }}
function kidInput(p,dt){const B=M.B;let tx=null,ty=null;
  if(IN.tgt.on){const w=unP(IN.tgt.x,IN.tgt.y);tx=w.x;ty=w.y}
  if(B.owner===p){if(tx==null){tx=HX;ty=0}
    if(IN.btn.shoot.hit||(B.x>HX-11&&Math.abs(B.y)<12)){doShoot(p,.7,rnd(-2.5,2.5),true);say(pick(['Strela!','Kop!','Ide to!']),1)}}
  else if(tx==null){tx=B.x;ty=B.y}
  const dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy);const v=d<.4?0:Math.min(p.maxV,d*2.5);p.dvx=d?dx/d*v:0;p.dvy=d?dy/d*v:0}
function aiPassive(p,dt){p.think-=dt;if(p.think<=0){p.think=rnd(1.5,3);p.tx=rnd(-10,HX-14);p.ty=rnd(-HY+5,HY-5)}seek(p,p.tx,p.ty,1)}
function seek(p,tx,ty,f){const dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy);const v=d<.3?0:Math.min(p.maxV*f,d*2.2);p.dvx=d?dx/d*v:0;p.dvy=d?dy/d*v:0}

function aiField(p,dt){const B=M.B,tm=teamOf(p),s=tm.side,sk=tm.sk;
  if(B.owner===p){carrier(p,dt);return}
  const att=B.owner&&B.owner.team===p.team;
  const f=FORM[p.role];const bxs=B.x*s;
  let fx=f.x+bxs*.55+(att?9:-2),fy=f.y*.9+B.y*.3;
  if(att&&p.role===4)fx=Math.max(fx,bxs+4);
  if(!att&&p.role===1)fx=Math.min(fx,bxs-6);
  fx=clamp(fx,-HX+5,HX-5);fy=clamp(fy,-HY+2,HY-2);
  let tx=fx*s,ty=fy,f2=att?.8:.85;
  const ch=M.chaser[p.team];
  if(!att&&ch===p){if(B.owner){tx=B.owner.x+B.owner.vx*.25-s*.4;ty=B.owner.y+B.owner.vy*.25}else{tx=B.x+B.vx*.3;ty=B.y+B.vy*.3}f2=1;
    // ľudský tím: ak hráč ovláda najbližšieho, AI spoluhráč nenaháňa
    if(p.team===0&&M.ctrl&&dist(M.ctrl,B)<dist(p,B)+2){tx=fx*s;ty=fy;f2=.85}}
  if(M.recv===p&&!B.owner){tx=B.x+B.vx*.25;ty=B.y+B.vy*.25;f2=1}
  if(!att&&B.owner&&ch!==p&&p.role===1){// krytie medzi loptou a bránkou
    const gx=-s*HX;tx=lerp(B.x,gx,.45);ty=B.y*.5;f2=.9}
  seek(p,tx,ty,f2)}
function carrier(p,dt){const B=M.B,tm=teamOf(p),s=tm.side,sk=tm.sk,gx=s*HX;
  let tx=gx-s*3,ty=p.y*.55;
  let press=99;
  for(const o of M.pl){if(o.team===p.team)continue;const ox=o.x-p.x,oy=o.y-p.y,d=hyp(ox,oy);press=Math.min(press,d);
    if(d<7&&ox*s>-1){ty+=(oy>0?-1:1)*(7-d)*1.4}}
  ty=clamp(ty,-HY+2,HY-2);seek(p,tx,ty,.9);
  p.holdT+=dt;p.think-=dt;
  if(p.think<=0){p.think=rnd(.22,.45)*sk.think;
    const dg=hyp(gx-p.x,p.y);
    if((dg<21&&Math.abs(p.y)<15&&Math.random()<sk.shoot)||dg<9){const gk=M.pl.find(q=>q.team!==p.team&&q.gk);doShoot(p,rnd(.55,.95),gk?(gk.y>0?-1:1)*rnd(1.5,GW/2-.5):null,false);return}
    if((press<2.4&&Math.random()<sk.pass)||p.holdT>3.8){const m=bestMate(p,s,0);if(m&&!m.gk){doPass(p,m);return}}
  }}
function aiGK(p,dt){const B=M.B,tm=teamOf(p),s=tm.side,hx=-s*(HX-.8);
  if(B.owner===p){p.dvx=p.dvy=0;p.holdT+=dt;if(p.holdT>(M.kid?.8:1.1)){
      if(M.kid){release(p);B.vx=-s*-14;B.vx=s*14;B.vy=rnd(-6,6);B.vz=5;p.holdT=0;return}
      const m=bestMate(p,s,0);if(m)doPass(p,m)}return}
  if(p.plan){const pl=p.plan;pl.t-=dt;pl.life-=dt;
    if(pl.t<=0&&pl.on){if(p.dive<=0)p.diveDir=(pl.y>p.y?1:-1)*s;p.dive=Math.min(1,p.dive+dt*4);seek(p,hx,pl.y,1.6);p.maxV=9}
    else{seek(p,hx,p.y,1)}
    if(pl.save&&B.owner==null&&Math.abs(B.x-p.x)<1.6&&Math.abs(B.y-p.y)<1.6&&B.z<GH+.3){
      p.plan=null;p.maxV=6.5;const sp=hyp(B.vx,B.vy);
      if(sp<20&&Math.random()<.55){B.owner=p;B.vx=B.vy=B.vz=0;B.z=0;B.shot=null;p.holdT=0;SFX.catch()}
      else{B.vx=-B.vx*.3+s*3;B.vy=(B.y>p.y?1:-1)*rnd(5,9);B.vz=rnd(1,3);B.shot=null;p.cd=.4;SFX.catch()}
      if(!M.demo){SFX.ooh();say(pick(['Výborný zákrok!','Chytil to!','Skvelý brankár!','Zachránil to!']),2)}
      return}
    if(pl.life<=0){p.plan=null;p.maxV=6.5}
    return}
  // postavenie
  let ty=clamp(B.y*.35,-GW/2+.6,GW/2-.6),tx=hx;
  const bd=hyp(B.x-hx,B.y);if(bd<22)tx=hx+s*Math.min(2.2,(22-bd)*.12);
  // vyběhnúť na voľnú loptu v území
  if(!B.owner&&!M.kid&&Math.abs(B.x-hx)<11&&Math.abs(B.y)<11&&B.z<1.5){let mine=true;for(const o of M.pl){if(o.team!==p.team&&dist(o,B)<dist(p,B)*.8)mine=false}if(mine){tx=B.x;ty=B.y}}
  seek(p,tx,ty,1)}

function movePlayers(dt){
  for(const p of M.pl){
    if(p.slide>0){p.vx*=Math.pow(.25,dt);p.vy*=Math.pow(.25,dt)}
    else if(p.fall>0){p.vx*=Math.pow(.05,dt);p.vy*=Math.pow(.05,dt)}
    else{const a=p.gk&&p.plan?40:26;const ex=p.dvx-p.vx,ey=p.dvy-p.vy,e=hyp(ex,ey),m=a*dt;if(e<=m){p.vx=p.dvx;p.vy=p.dvy}else{p.vx+=ex/e*m;p.vy+=ey/e*m}}
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    p.x=clamp(p.x,-HX-BRD+.4,HX+BRD-.4);p.y=clamp(p.y,-HY-BRD+.4,HY+BRD-.4);
    p.spd=hyp(p.vx,p.vy);p.ph+=p.spd*dt*2.3;
    if(p.spd>.6&&p.dive<=0){p.fx=p.vx/p.spd;p.fy=p.vy/p.spd}
    p.ring=p.human&&!M.demo;p.arrow=p.human&&!M.demo}
  // odstrčenie
  const n=M.pl.length;for(let i=0;i<n;i++)for(let k=i+1;k<n;k++){const a=M.pl[i],b=M.pl[k];const dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy);if(d<.75&&d>0){const o=(.75-d)/2;a.x-=dx/d*o;a.y-=dy/d*o;b.x+=dx/d*o;b.y+=dy/d*o}}}

function ballUpdate(dt){const B=M.B;B.trail=Math.max(0,B.trail-dt*1.5);
  if(B.owner){const p=B.owner;const sp=p.spd;const fx=sp>.5?p.vx/sp:p.fx,fy=sp>.5?p.vy/sp:p.fy;const off=.55+Math.sin(p.ph*.5)*.12*Math.min(1,sp/5);
    B.x=p.x+fx*off;B.y=p.y+fy*off*.9;B.z=0;B.vx=p.vx;B.vy=p.vy;B.vz=0;B.rot+=sp*dt*3;
    // aj s loptou pri bránke
    if(Math.abs(B.x)>HX&&!p.gk){B.x=clamp(B.x,-HX+.2,HX-.2)}
    return}
  const px=B.x;
  B.x+=B.vx*dt;B.y+=B.vy*dt;
  if(B.z>0||B.vz>0){B.vz-=GRAV*dt;B.z+=B.vz*dt;if(B.z<0){B.z=0;if(B.vz<-2){B.vz=-B.vz*.5;if(!M.demo&&B.vz>2)SFX.bounce()}else B.vz=0}}
  const sp=hyp(B.vx,B.vy);
  if(B.z<=.02){const ns=Math.max(0,sp-DEC*dt);if(sp>0){B.vx*=ns/sp;B.vy*=ns/sp}}else{B.vx*=1-.04*dt;B.vy*=1-.04*dt}
  B.rot+=sp*dt*2.5;
  // bočné mantinely
  const yl=HY+BRD-.3;if(B.y>yl){B.y=yl;B.vy=-Math.abs(B.vy)*.55}if(B.y<-yl){B.y=-yl;B.vy=Math.abs(B.vy)*.55}
  // bránkové čiary
  for(const s of[-1,1]){const gl=s*HX;
    if(M.state==='play'&&(px-gl)*s<0&&(B.x-gl)*s>=0){
      const ay=Math.abs(B.y);
      if(ay<GW/2-.12&&B.z<GH-.12){// GÓL
        const scorer=M.teams[0].side===s?0:1;goalFor(scorer);break}
      if(ay<GW/2+.28&&ay>=GW/2-.12&&B.z<GH+.1){B.x=gl-s*.05;B.vx=-B.vx*.55;B.vy+=Math.sign(B.y)*rnd(-3,1);postHit();continue}
      if(ay<GW/2&&B.z>=GH-.12&&B.z<GH+.3){B.x=gl-s*.05;B.vx=-B.vx*.5;B.vz=Math.abs(B.vz)*.5+1;postHit();continue}
      if(!M.demo&&B.shot&&!M.kid){say(pick(['Tesne vedľa!','Vedľa!','Ooo, len o kúsok!','Nad bránu!']),1);SFX.ooh()}
      B.shot=null}
    // v sieti
    if(M.state!=='play'&&(B.x-gl)*s>0&&Math.abs(B.y)<GW/2){if((B.x-(gl+s*(GD-.3)))*s>0){B.x=gl+s*(GD-.3);B.vx=-B.vx*.1}B.y=clamp(B.y,-GW/2+.25,GW/2-.25);if(B.z>GH-.3){B.z=GH-.3;B.vz=0}}
    // zadný mantinel
    const el=s*(HX+BRD-.3);if((B.x-el)*s>0){B.x=el;B.vx=-B.vx*.55;B.shot=null}
  }}
function postHit(){SFX.post();if(!M.demo){say(pick(['Žrď!','Do žrde!','Tyčka! To bolo tesné!']),2);SFX.ooh()}M.B.shot=null}

function goalFor(ti){const B=M.B;M.state='goal';M.stT=0;M.teams[ti].score++;M.kickTeam=1-ti;M.recv=null;
  const sc=B.last&&B.last.team===ti?B.last:M.pl.find(p=>p.team===ti&&p.role===4);
  for(const p of M.pl)if(p.team===ti&&!p.gk){p.cheer=3}
  crowdJump=1;M.goalsLog.push(ti);
  if(M.demo)return;
  SFX.cheer();
  const a=M.teams[0].score,b=M.teams[1].score;
  if(ti===0){confetti(M.kid?160:90);SFX.fanfare();ME().goals++;store();
    if(M.kid){say(pick(['Góóól! Adamko, si šampión!','Góóól! Super, Adamko!','Góóól! Bravó!','Góóól! To bola krásna strela!']),3)}
    else{const r0=rankOf(ME().goals-1),r1=rankOf(ME().goals);
      say('Góóól! '+TEAMS[M.a].n+' '+numw(a)+', '+TEAMS[M.b].n+' '+numw(b)+'!',3);
      if(r1>r0)setTimeout(()=>{say('Nová hodnosť! '+RANKS[r1][1]+'!',3);SFX.star()},3000)}}
  else say('Gól dali '+TEAMS[M.b].n+'. Stav '+numw(a)+' ku '+numw(b)+'.',3);
  if(M.kid&&a>=5){setTimeout(()=>{if(M&&M.kid){M.state='end';M.stT=0;M.endDone=false;SFX.whistle(3)}},2600)}}

function contact(dt){const B=M.B;
  if(!B.owner&&B.z<1.25){let best=null,bd=1e9;
    for(const p of M.pl){if(p.cd>0||p.fall>0||p.passive)continue;let r=p.gk?1.15:.85;if(M.kid&&p.human)r=1.4;if(p.slide>0)r=1.2;const d=hyp(p.x-B.x,p.y-B.y);if(d<r&&d<bd){bd=d;best=p}}
    if(best){B.owner=best;best.holdT=0;B.shot=null;B.trail=0;if(M.recv&&M.recv.team!==best.team&&!M.demo&&Math.random()<.4)sayQ(pick(['Zachytil prihrávku!','Odobral!']));M.recv=null;
      if(best.team===0&&!best.gk&&!M.kid)switchCtrl(best);
      if(best.gk)best.plan=null}}
  else if(B.owner){const ow=B.owner;
    for(const p of M.pl){if(p.team===ow.team||p.passive||p.fall>0||p.cd>0)continue;const d=dist(p,B);if(d>1.1)continue;
      let rate;if(p.human)rate=p.slide>0?14:2.4;else rate=teamOf(p).sk.tackle*(ow.human?.6:1)*(p.gk?2:1);
      if(M.kid)rate=0;
      if(Math.random()<rate*dt){B.owner=p;p.holdT=0;ow.cd=.6;if(p.slide>0||Math.random()<.3)ow.fall=.7;SFX.tackle();
        if(p.team===0&&!p.gk)switchCtrl(p);
        if(!M.demo&&Math.random()<.5)sayQ(p.team===0?pick(['Výborne, máš loptu!','Odobral loptu!','Super zákrok!']):pick(['Prišiel o loptu.','Súper odobral loptu.']));break}}}}

/* ---------- kreslenie zápasu ---------- */
function matchRender(dt){drawStadium();
  const ents=[...M.pl,M.B];
  drawGoal(-1,false);drawGoal(1,false);
  ents.sort((a,b)=>b.y-a.y);
  for(const e of ents){if(e===M.B)drawBall(e,M.kid?1.5:1.15);else drawPlayer(e)}
  drawGoal(-1,true);drawGoal(1,true);
  board(-HX-BRD,-HY-BRD,HX+BRD,-HY-BRD,2);
  weather(dt);tintOverlay();drawParts(dt);
  if(M.demo)return;
  hud();controls();
  if(M.state==='intro'&&M.stT<1.3&&M.t<1)bigText('⚽',H*.42,Math.min(W,H)*.16,'#fff',1-M.stT/1.3);
  if(M.state==='goal'){const a=Math.min(1,M.stT*3),s=1+Math.sin(M.stT*8)*.04;bigText('GÓÓÓL!',H*.38,Math.min(W,H)*.2*s,'#ffd54f',a*(M.stT>2.7?Math.max(0,(3.2-M.stT)*2):1))}
}
function hud(){const sc=Math.min(W,H)/700,cxs=W/2,y=Math.max(14,H*.025);
  if(M.kid){// rad loptičiek
    const n=5,r=22*sc+6,a=M.teams[0].score;g.fillStyle='rgba(0,0,0,.4)';rr(g,cxs-(n*r*2.4)/2-10,y-4,n*r*2.4+20,r*2+8,r+4);g.fill();
    for(let i=0;i<n;i++){const x=cxs-(n-1)*r*1.2+i*r*2.4;if(i<a)drawBallIcon(g,x,y+r,r*.9,T*.5+i);else{g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=3;g.beginPath();g.arc(x,y+r,r*.85,0,7);g.stroke()}}return}
  const w=360*sc+90,h=56*sc+18;g.fillStyle='rgba(8,14,24,.78)';rr(g,cxs-w/2,y,w,h,h*.3);g.fill();g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=1.5;g.stroke();
  const cr=h*.82;g.drawImage(crestCanvas(M.a,128),cxs-w/2+h*.18,y+(h-cr*1.12)/2+2,cr,cr*1.12);g.drawImage(crestCanvas(M.b,128),cxs+w/2-h*.18-cr,y+(h-cr*1.12)/2+2,cr,cr*1.12);
  g.fillStyle='#fff';g.font='900 '+(h*.62).toFixed(0)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(M.teams[0].score+'  :  '+M.teams[1].score,cxs,y+h*.52);
  // čas – kruhový ukazovateľ
  const tr=h*.36,tx=cxs+w/2+tr+12,ty=y+h/2,fr=Math.min(1,M.t/M.dur);
  g.fillStyle='rgba(8,14,24,.78)';g.beginPath();g.arc(tx,ty,tr+5,0,7);g.fill();g.fillStyle=fr>.83?'#ff7043':'#ffd54f';g.beginPath();g.moveTo(tx,ty);g.arc(tx,ty,tr,-Math.PI/2,-Math.PI/2+fr*6.2832);g.closePath();g.fill();
  g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=2;g.beginPath();g.arc(tx,ty,tr,0,7);g.stroke();
  g.fillStyle='rgba(255,255,255,.85)';g.font='700 '+(h*.28).toFixed(0)+'px -apple-system,sans-serif';g.fillText(Math.min(90,Math.floor(fr*90))+'´',tx,ty+tr+h*.32)}
function controls(){const G=btnGeo();
  // pauza
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(G.pause.x,G.pause.y,G.pause.r,0,7);g.fill();g.fillStyle='#fff';g.fillRect(G.pause.x-8,G.pause.y-9,5,18);g.fillRect(G.pause.x+3,G.pause.y-9,5,18);
  if(M.state!=='play'&&M.state!=='intro')return;
  const own=M.B.owner===M.ctrl;
  const btn=(b,icon,down,ring)=>{g.save();g.globalAlpha=down?.95:.75;const gr=g.createRadialGradient(b.x-b.r*.3,b.y-b.r*.3,b.r*.1,b.x,b.y,b.r);gr.addColorStop(0,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,.12)');g.fillStyle=gr;g.beginPath();g.arc(b.x,b.y,b.r*(down?.94:1),0,7);g.fill();
    g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;g.stroke();
    if(ring>0){g.strokeStyle=ring>.9?'#ff5252':'#ffd54f';g.lineWidth=b.r*.16;g.beginPath();g.arc(b.x,b.y,b.r*1.08,-Math.PI/2,-Math.PI/2+ring*6.2832);g.stroke()}
    g.globalAlpha=1;g.font=(b.r*.95).toFixed(0)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(icon,b.x,b.y+b.r*.05);g.restore()};
  if(M.kid){btn(G.shoot,'⚽',IN.btn.shoot.down,0);
    if(IN.tgt.on){g.strokeStyle='rgba(255,224,80,.8)';g.lineWidth=4;g.beginPath();g.arc(IN.tgt.x,IN.tgt.y,26+Math.sin(T*8)*4,0,7);g.stroke()}return}
  btn(G.shoot,own?'⚽':'🦵',IN.btn.shoot.down,own?M.charge:0);
  btn(G.pass,own?'👟':'🔄',IN.btn.pass.down,0);
  if(own){// šípka prihrávky
    g.save();g.translate(G.pass.x+G.pass.r*.5,G.pass.y-G.pass.r*.55);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-8);g.lineTo(14,0);g.lineTo(0,8);g.closePath();g.fill();g.restore()}
  // joystick
  const j=IN.joy,R=Math.min(W,H)*.11;
  if(j.on){g.fillStyle='rgba(255,255,255,.14)';g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;g.beginPath();g.arc(j.bx,j.by,R,0,7);g.fill();g.stroke();
    g.fillStyle='rgba(255,255,255,.65)';g.beginPath();g.arc(j.bx+j.vx*R,j.by-j.vy*R,R*.45,0,7);g.fill()}
  else if(TOUCH){const x=Math.max(R*1.5,W*.1),y=H-R*1.6;g.globalAlpha=.35+Math.sin(T*3)*.1;g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(x,y,R,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(x,y,R*.42,0,7);g.fill();g.globalAlpha=1}}

/* ---------- ukážkový zápas v pozadí menu ---------- */
function restartDemo(){const a=Math.floor(Math.random()*TEAMS.length);let b=(a+1+Math.floor(Math.random()*(TEAMS.length-1)))%TEAMS.length;setAtm(Math.floor(Math.random()*3));newMatch({a,b,demo:true,lvl:2,dur:9999})}
