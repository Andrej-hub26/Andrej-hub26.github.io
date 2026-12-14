'use strict';
/* ===== Zlatý pohár – penalty (pohľad spoza lopty) ===== */
let PN=null;
const PV={ball:6,goal:15,ch:1.2,F:800,hor:300};
function pvSetup(){PV.F=Math.min(W*1.15,H*2.0);PV.hor=H*.4}
function PP(u,v,z){const p=PV.F/v;return{x:W/2+u*p,y:PV.hor+(PV.ch-z)*p,p}}
function unPP(sx,sy,v){const p=PV.F/v;return{u:(sx-W/2)/p,z:PV.ch-(sy-PV.hor)/p}}

function newPens(o){pvSetup();
  const kA=kitFor(o.a,null),kB=kitFor(o.b,o.a);kA.sock=kA.trim;kB.sock=kB.trim;
  PN={kid:!!o.kid,a:o.a,b:o.b,lvl:o.lvl||0,kits:[kA,kB],gks:[{shirt:'#2e7d32',trim:'#c6ff00',shorts:'#1b1b1b',sock:'#2e7d32'},{shirt:'#ff8f00',trim:'#212121',shorts:'#212121',sock:'#ff8f00'}],
    res:[[],[]],turn:0,phase:'ready',t:0,onEnd:o.onEnd||null,endless:!!o.endless,kidGoals:0,
    ball:{u:0,v:PV.ball,z:0,rot:0},tgt:null,aim:null,power:0,holding:false,kp:{u:0,z:0,du:0,dz:0,dive:0,dir:0,go:false,t:0},
    shooter:{u:-1.5,v:4.4,run:0,ph:0},msg:'',msgT:0,skin:[pick(SKINS),pick(SKINS)],hair:[pick(HAIRS),pick(HAIRS)],keepTap:null,flyDur:.6,outcome:null};
  if(cdist(kA.shirt,PN.gks[0].shirt)<120)PN.gks[0].shirt='#6a1b9a';if(cdist(kB.shirt,PN.gks[1].shirt)<120)PN.gks[1].shirt='#00acc1';
  setAtm(o.atm||0);
  startKick();return PN}
function shootingTeam(){return PN.kid?0:PN.turn%2}
function startKick(){const P2=PN;P2.phase='ready';P2.t=0;P2.ball={u:0,v:PV.ball,z:0,rot:0};P2.kp={u:0,z:0,du:0,dz:0,dive:0,dir:0,go:false,t:0};P2.shooter={u:-1.5,v:4.4,run:0,ph:0};P2.aim=null;P2.power=0;P2.holding=false;P2.keepTap=null;P2.outcome=null;
  const st=shootingTeam();
  if(P2.kid){if(P2.kidGoals===0&&!P2.saidHi){P2.saidHi=true;say('Ťukni do bránky, kam má ísť lopta!',2)}}
  else if(st===0){if(P2.res[0].length===0)say('Penalty! Podrž prst na bránke, kam chceš kopnúť, a pusť, keď je sila v zelenom.',2);else sayQ(pick(['Tvoj kop!','Teraz kopeš ty!','Ideš kopať!']))}
  else{if(P2.res[1].length===0)say('Teraz si brankár! Ťukni tam, kam skočíš!',2);else sayQ(pick(['Teraz chytáš!','Pozor, ide súper!','Chyť to!']))}}

function pensTouchStart(x,y){const P2=PN;if(!P2)return;
  const st=shootingTeam();
  if(P2.phase==='ready'||P2.phase==='aim'){
    if(st===0&&P2.phase==='ready'){const w=unPP(x,y,PV.goal);P2.aim={u:clamp(w.u,-GW/2-1,GW/2+1),z:clamp(w.z,0,GH+1)};
      if(P2.kid){P2.aim.u=clamp(P2.aim.u,-GW/2+.4,GW/2-.4);P2.aim.z=clamp(P2.aim.z,.2,GH-.35);P2.power=.6;P2.phase='run';P2.t=0;return}
      P2.phase='aim';P2.holding=true;P2.t=0}
  }
  if(st===1&&(P2.phase==='ready'||P2.phase==='run'||P2.phase==='fly')&&!P2.keepTap){const w=unPP(x,y,PV.goal);P2.keepTap={u:clamp(w.u,-GW/2,GW/2),z:clamp(w.z,.3,GH)};if(P2.phase==='fly')diveTo(P2.keepTap)}}
function pensTouchMove(x,y){const P2=PN;if(P2&&P2.phase==='aim'&&P2.holding){const w=unPP(x,y,PV.goal);P2.aim={u:clamp(w.u,-GW/2-1,GW/2+1),z:clamp(w.z,0,GH+1)}}}
function pensTouchEnd(){const P2=PN;if(P2&&P2.phase==='aim'&&P2.holding){P2.holding=false;P2.phase='run';P2.t=0}}
function diveTo(pt){const k=PN.kp;if(k.go)return;k.go=true;k.t=0;k.du=pt.u;k.dz=pt.z;k.dir=Math.sign(pt.u)||0}

function pensUpdate(dt){const P2=PN;if(!P2)return;P2.t+=dt;P2.msgT-=dt;const st=shootingTeam(),k=P2.kp,b=P2.ball;
  if(P2.phase==='aim'){P2.power=.5-.5*Math.cos(P2.t*2.4)}
  if(P2.phase==='ready'&&st===1&&P2.t>1.4){// súper sa rozbehne
    P2.phase='run';P2.t=0;const sk=skillOf(P2.lvl);
    let u=pick([-1,1])*rnd(1.2,GW/2-.35),z=rnd(.2,1.9);if(Math.random()<.35){u=rnd(-1,1);z=rnd(.3,1.6)}
    if(Math.random()<.14-.02*P2.lvl){u=Math.sign(u||1)*rnd(GW/2+.3,GW/2+1.2)}
    else if(Math.random()<.06){z=GH+rnd(.3,1)}
    P2.aim={u,z};P2.power=.75;P2.flyDur=clamp(.78-.05*P2.lvl,.55,.8)}
  if(P2.phase==='run'){const s=P2.shooter;s.run=Math.min(1,P2.t/.75);s.u=lerp(-1.6,-.75,s.run);s.v=lerp(4.4,5.5,s.run);s.ph+=dt*12;
    if(P2.t>=.75){kick()}}
  if(P2.phase==='fly'){const f=Math.min(1,P2.t/P2.flyDur),tg=P2.tgt;b.u=lerp(0,tg.u,f);b.v=lerp(PV.ball,PV.goal,f);b.z=lerp(.12,tg.z,f)+Math.sin(f*Math.PI)*.35*(tg.z<1?1:.4);b.rot+=dt*18;
    if(f>=1)resolveKick()}
  if(P2.phase==='after'){// dobeh lopty
    const a=P2.after;b.u+=a.vu*dt;b.v+=a.vv*dt;b.z+=a.vz*dt;a.vz-=GRAV*dt;if(b.z<.12){b.z=.12;a.vz=Math.abs(a.vz)*.35;a.vu*=.7;a.vv*=.7}
    if(P2.outcome==='goal'&&b.v>PV.goal+1.6){b.v=PV.goal+1.6;a.vv=0;a.vu*=.5}
    b.rot+=dt*6;if(P2.t>(P2.kid?1.6:2.2))nextKick()}
  // brankár
  if(k.go){k.t+=dt;const f=Math.min(1,k.t/.28);k.dive=f;k.u=lerp(0,k.du,f);k.z=lerp(0,Math.max(0,k.dz-1),f)}
  crowdJump=Math.max(0,crowdJump-dt*.3)}
function kick(){const P2=PN,st=shootingTeam();P2.phase='fly';P2.t=0;SFX.kick(P2.power);
  let tu=P2.aim.u,tz=P2.aim.z,p=P2.power;
  if(st===0&&!P2.kid){const err=.12+Math.abs(p-.65)*1.3;tu+=rnd(-err,err);tz+=rnd(-err,err)*.7;if(p>.9)tz+=rnd(.5,1.4);if(p<.3)tz=Math.min(tz,.4)}
  tz=Math.max(.12,tz);P2.tgt={u:tu,z:tz};
  P2.flyDur=st===0?clamp(.75-p*.35,.38,.75):P2.flyDur;
  const k=P2.kp;
  if(st===0){// súperov brankár háda
    if(P2.kid){diveTo({u:-Math.sign(tu||1)*rnd(1.5,3),z:rnd(.5,1.5)})}
    else{const sk=skillOf(P2.lvl);let gu,gz=rnd(.4,1.6);
      if(p<.3){gu=tu;gz=tz}else if(Math.random()<.28+sk.gk*.4){gu=tu+rnd(-.8,.8)}else gu=pick([-1,0,1])*rnd(1.6,3.2);
      setTimeout(()=>{if(PN===P2)diveTo({u:clamp(gu,-GW/2,GW/2),z:gz})},90)}}
  else{if(P2.keepTap&&!k.go)diveTo(P2.keepTap)}}
function resolveKick(){const P2=PN,st=shootingTeam(),tg=P2.tgt,k=P2.kp;
  let out;const inGoal=Math.abs(tg.u)<GW/2-.1&&tg.z<GH-.1;
  const post=!inGoal&&Math.abs(tg.u)<GW/2+.25&&tg.z<GH+.25;
  if(!inGoal)out=post?'post':'miss';
  else{// dosah brankára
    const reachU=k.go&&k.dive>.8?k.du:k.u;let save=false;
    const du=Math.abs(tg.u-reachU),dzz=Math.abs(tg.z-(k.go?k.dz:1));
    if(k.go&&k.dive>.6&&du<1.25&&dzz<1.5)save=true;
    if(!k.go&&Math.abs(tg.u)<.9&&tg.z<2)save=true;
    if(st===0&&Math.abs(tg.u)>GW/2-.55&&tg.z>GH-.75)save=false;// šibenica
    if(P2.kid)save=false;
    out=save?'save':'goal'}
  P2.outcome=out;P2.phase='after';P2.t=0;const b=P2.ball;
  if(out==='goal')P2.after={vu:tg.u*.2,vv:6,vz:0};
  else if(out==='save'){P2.after={vu:Math.sign(tg.u||1)*rnd(2,5),vv:-rnd(3,6),vz:rnd(1,3)};SFX.catch()}
  else if(out==='post'){P2.after={vu:-Math.sign(tg.u)*2,vv:-5,vz:2};SFX.post()}
  else P2.after={vu:tg.u*.6,vv:9,vz:tg.z>GH?2:0};
  const scored=out==='goal';
  if(P2.kid){if(scored){P2.kidGoals++;SAVE.adamko.pens++;ME().goals++;store();confetti(120);SFX.cheer();SFX.fanfare();crowdJump=1;say(pick(['Góóól! Super, Adamko!','Góóól! Bravó!','Góóól! Si šampión!','Jupí, gól!']),3)}
    if(P2.kidGoals>0&&P2.kidGoals%5===0&&scored){SAVE.adamko.cups++;store();setTimeout(()=>{SFX.star();say('Adamko vyhral pohár! Hurá!',3)},2000)}
    P2.msg=scored?'GÓÓÓL!':'';P2.msgT=2;return}
  P2.res[st].push(scored);
  if(st===0){if(scored){SFX.cheer();confetti(70);crowdJump=1;say(pick(['Góóól! Premenil!','Góóól! Výborný kop!','Gól! Brankár bez šance!']),3)}else{SFX.ooh();say(out==='save'?pick(['Chytil to! Nevadí.','Brankár to vytiahol.']):out==='post'?'Žrď! Tesne!':pick(['Vedľa! Škoda.','Nad bránu!']),3)}}
  else{if(!scored){SFX.cheer();confetti(out==='save'?70:0);crowdJump=out==='save'?1:0;say(out==='save'?pick(['Chytil si to! Výborne!','Skvelý zákrok! Super brankár!','Chytil! Bravó!']):pick(['Súper netrafil!','Vedľa! Máš šťastie!']),3)}else{say(pick(['Gól. Nevadí, ďalší chytíš!','Súper dal gól.']),3)}}
  P2.msg=st===0?(scored?'GÓÓÓL!':out==='save'?'🧤':'✖'):(scored?'':(out==='save'?'CHYTIL SI!':'VEDĽA!'));P2.msgT=2}
function nextKick(){const P2=PN;if(P2.kid){startKick();return}
  const a=P2.res[0],b=P2.res[1],ga=a.filter(x=>x).length,gb=b.filter(x=>x).length;
  P2.turn++;
  const na=a.length,nb=b.length;let done=false;
  if(na<=5&&nb<=5){const remA=5-na,remB=5-nb;if(ga>gb+remB||gb>ga+remA)done=true;if(na===5&&nb===5&&ga!==gb)done=true}
  else if(na===nb&&ga!==gb)done=true;
  if(done){P2.phase='done';const win=ga>gb?0:1;if(P2.onEnd)setTimeout(()=>P2.onEnd(win,ga,gb),1200);return}
  startKick()}

/* ---------- kreslenie penált ---------- */
function pensRender(dt){const P2=PN;pvSetup();
  const sk=g.createLinearGradient(0,0,0,PV.hor);sk.addColorStop(0,atm.sky[0]);sk.addColorStop(1,atm.sky[1]);g.fillStyle=sk;g.fillRect(0,0,W,H);
  // tribúna za bránkou
  const t0=PP(-60,40,0),t1=PP(60,40,0),t2=PP(60,48,16),t3=PP(-60,48,16);poly([t0,t1,t2,t3],atm.stand);
  for(let r=0;r<14;r++){const v=40+r*.6,z=1+r*1.1,p=PV.F/v;for(let i=-70;i<70;i++){const u=i*.62+(r%2)*.3;const sx=W/2+u*p;if(sx<-5||sx>W+5)continue;const s=(i*7919+r*104729)%10;
    const bob=crowdJump>0?Math.max(0,Math.sin(T*9+i+r))*crowdJump*.5:0;const sy=PV.hor+(PV.ch-z-bob)*p;g.fillStyle=SEATC[(s+10)%10];g.fillRect(sx-p*.22,sy-p*.5,p*.44,p*.5);g.fillStyle='#e9c3a0';g.fillRect(sx-p*.13,sy-p*.78,p*.26,p*.26)}}
  // tráva
  const gx0=-60;for(let i=0,v=1.2;v<40;i++){const v2=Math.min(40,v+(v<12?1.5:4));poly([PP(gx0,v,0),PP(-gx0,v,0),PP(-gx0,v2,0),PP(gx0,v2,0)],i%2?atm.g1:atm.g2);v=v2}
  if(!grassPat)grassPat=g.createPattern(grassTex,'repeat');g.save();g.globalAlpha=.45;g.fillStyle=grassPat;g.fillRect(0,PP(0,40,0).y,W,H);g.restore();
  // reklamy
  const ab0=PP(-40,20,0),ab1=PP(40,20,.9);poly([PP(-40,20,0),PP(40,20,0),PP(40,20,.9),PP(-40,20,.9)],'#0d47a1');
  g.fillStyle='#ffd54f';const fs=(ab0.y-ab1.y)*.62;g.font='900 '+fs.toFixed(0)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';for(let i=-3;i<=3;i++){g.fillText(i%2?'ZLATÝ POHÁR':'⚽ GÓÓÓL',W/2+i*fs*7,(ab0.y+ab1.y)/2)}
  // čiary
  const lc='rgba(255,255,255,.9)',L1=(a,b)=>{const p=PP(a[0],a[1],0),q=PP(b[0],b[1],0);g.strokeStyle=lc;g.lineWidth=Math.max(1,.12*(p.p+q.p)/2);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke()};
  L1([-30,PV.goal],[30,PV.goal]);L1([-6.5,PV.goal],[-6.5,PV.goal-4.5]);L1([6.5,PV.goal],[6.5,PV.goal-4.5]);L1([-6.5,PV.goal-4.5],[6.5,PV.goal-4.5]);
  L1([-13,PV.goal],[-13,1.3]);L1([13,PV.goal],[13,1.3]);
  const sp=PP(0,PV.ball,0);g.fillStyle=lc;g.beginPath();g.ellipse(sp.x,sp.y,sp.p*.11,sp.p*.045,0,0,7);g.fill();
  // bránka – sieť
  const gv=PV.goal,bv=gv+GD;g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1;
  for(let i=0;i<=16;i++){const u=lerp(-GW/2,GW/2,i/16);const a=PP(u,bv,0),c=PP(u,bv,GH*.85),d=PP(u,gv,GH);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.lineTo(d.x,d.y);g.stroke()}
  for(let j=0;j<=7;j++){const z=GH*.85*j/7;const a=PP(-GW/2,bv,z),c=PP(GW/2,bv,z);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke()}
  for(const u of[-GW/2,GW/2])for(let i=0;i<=4;i++){const v=lerp(gv,bv,i/4);const a=PP(u,v,0),c=PP(u,v,lerp(GH,GH*.85,i/4));g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke()}
  const ballBehind=P2.ball.v>gv;
  if(ballBehind)pensBall();
  // brankár
  const keepTeam=1-shootingTeam();pensKeeper(P2.kp,P2.gks[keepTeam],keepTeam);
  // rám bránky
  const pl=PP(-GW/2,gv,0),pr=PP(GW/2,gv,0),tl=PP(-GW/2,gv,GH),tr=PP(GW/2,gv,GH);g.strokeStyle='#fafafa';g.lineWidth=Math.max(3,.13*pl.p);g.lineJoin='round';g.beginPath();g.moveTo(pl.x,pl.y);g.lineTo(tl.x,tl.y);g.lineTo(tr.x,tr.y);g.lineTo(pr.x,pr.y);g.stroke();
  // strelec (zozadu)
  pensShooter();
  if(!ballBehind)pensBall();
  weather(dt);tintOverlay();drawParts(dt);
  // mierenie
  if(P2.aim&&(P2.phase==='aim'||P2.phase==='run')&&shootingTeam()===0){const a=PP(P2.aim.u,gv,P2.aim.z);g.strokeStyle='#ffe050';g.lineWidth=4;const r=a.p*.45;g.beginPath();g.arc(a.x,a.y,r,0,7);g.moveTo(a.x-r*1.4,a.y);g.lineTo(a.x+r*1.4,a.y);g.moveTo(a.x,a.y-r*1.4);g.lineTo(a.x,a.y+r*1.4);g.stroke()}
  if(P2.keepTap&&shootingTeam()===1){const a=PP(P2.keepTap.u,gv,P2.keepTap.z);g.strokeStyle='rgba(120,255,140,.9)';g.lineWidth=4;g.beginPath();g.arc(a.x,a.y,a.p*.5,0,7);g.stroke()}
  // sila
  if(!P2.kid&&shootingTeam()===0&&(P2.phase==='aim'||P2.phase==='ready')){const bh=H*.5,bw=Math.max(26,W*.03),bx=W-bw-Math.max(24,W*.04),by=H*.25;
    g.fillStyle='rgba(0,0,0,.45)';rr(g,bx-6,by-6,bw+12,bh+12,10);g.fill();
    const zone=(a,b2,c)=>{g.fillStyle=c;g.fillRect(bx,by+bh*(1-b2),bw,bh*(b2-a))};zone(0,.3,'#ef5350');zone(.3,.45,'#ffca28');zone(.45,.85,'#66bb6a');zone(.85,.9,'#ffca28');zone(.9,1,'#ef5350');
    const py=by+bh*(1-P2.power);g.fillStyle='#fff';g.fillRect(bx-10,py-4,bw+20,8);
    g.font=(bw*.9).toFixed(0)+'px "Apple Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('💪',bx+bw/2,by+bh+bw*.9)}
  if(P2.phase==='ready'&&shootingTeam()===0){const a=PP(0,gv,GH*.5);g.save();g.globalAlpha=.6+Math.sin(T*5)*.3;g.font=(a.p*1.4).toFixed(0)+'px "Apple Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('👆',a.x+a.p*1.6,a.y+a.p*.9+Math.sin(T*5)*8);g.restore()}
  if(P2.phase==='ready'&&shootingTeam()===1&&!P2.keepTap){g.save();g.globalAlpha=.5+Math.sin(T*5)*.3;g.font=(PV.F/PV.goal*1.1).toFixed(0)+'px "Apple Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';const a=PP(-2.6,gv,1),c=PP(2.6,gv,1);g.fillText('🧤',a.x,a.y);g.fillText('🧤',c.x,c.y);g.restore()}
  pensHud();
  if(P2.msgT>0&&P2.msg){const a=Math.min(1,P2.msgT*2);bigText(P2.msg,H*.22,Math.min(W,H)*.15,'#ffd54f',a)}
  // pauza / späť
  const G=btnGeo();g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(G.pause.x,G.pause.y,G.pause.r,0,7);g.fill();g.fillStyle='#fff';g.fillRect(G.pause.x-8,G.pause.y-9,5,18);g.fillRect(G.pause.x+3,G.pause.y-9,5,18)}
function pensBall(){const b=PN.ball,q=PP(b.u,b.v,0);g.fillStyle=atm.shadow;g.beginPath();g.ellipse(q.x,q.y,q.p*.24,q.p*.07,0,0,7);g.fill();const a=PP(b.u,b.v,b.z+.11);drawBallIcon(g,a.x,a.y,Math.max(4,a.p*.17),b.rot)}
function pensKeeper(k,kit,team){const v=PV.goal-.4,base=PP(k.u,v,k.z),u=base.p;g.save();g.translate(base.x,base.y);
  g.fillStyle=atm.shadow;g.beginPath();g.ellipse(0,u*k.z,u*.5,u*.12,0,0,7);g.fill();
  const rot=k.dir*1.25*k.dive;if(rot){g.translate(0,-u*.9);g.rotate(rot);g.translate(0,u*.9)}
  const skin=PN.skin[team];
  // nohy
  g.strokeStyle=skin;g.lineWidth=u*.15;g.lineCap='round';const spread=k.go?.05:.22+Math.sin(T*6)*.03;
  for(const s of[-1,1]){g.beginPath();g.moveTo(s*u*.1,-u*.9);g.lineTo(s*u*spread*1.3,-u*.45);g.lineTo(s*u*spread*1.2,-u*.08);g.stroke();g.strokeStyle=kit.sock;g.lineWidth=u*.16;g.beginPath();g.moveTo(s*u*spread*1.3,-u*.42);g.lineTo(s*u*spread*1.2,-u*.1);g.stroke();g.strokeStyle=skin;g.lineWidth=u*.15;
    g.fillStyle='#111';g.beginPath();g.ellipse(s*u*spread*1.2,-u*.04,u*.1,u*.06,0,0,7);g.fill()}
  g.fillStyle=kit.shorts;rr(g,-u*.26,-u*1.02,u*.52,u*.28,u*.05);g.fill();
  // ruky
  const arms=k.go?[[-.25,-1.45,-.35,-2.05],[.25,-1.45,.35,-2.05]]:[[-.27,-1.42,-.62,-1.25+Math.sin(T*6)*.04],[.27,-1.42,.62,-1.25+Math.sin(T*6)*.04]];
  for(const a of arms){g.strokeStyle=kit.shirt;g.lineWidth=u*.15;g.beginPath();g.moveTo(a[0]*u,a[1]*u);g.lineTo(a[2]*u,a[3]*u);g.stroke();g.fillStyle=kit.trim;g.beginPath();g.arc(a[2]*u,a[3]*u,u*.1,0,7);g.fill()}
  const sg=g.createLinearGradient(0,-u*1.5,0,-u*.9);sg.addColorStop(0,shade(kit.shirt,.2));sg.addColorStop(1,shade(kit.shirt,-.2));g.fillStyle=sg;g.beginPath();g.moveTo(-u*.3,-u*1.5);g.lineTo(u*.3,-u*1.5);g.lineTo(u*.25,-u*.94);g.lineTo(-u*.25,-u*.94);g.closePath();g.fill();
  g.fillStyle=kit.trim;g.fillRect(-u*.3,-u*1.5,u*.6,u*.05);g.font='800 '+(u*.25).toFixed(0)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('1',0,-u*1.22);
  g.fillStyle=skin;g.beginPath();g.arc(0,-u*1.68,u*.16,0,7);g.fill();g.fillStyle=PN.hair[team];g.beginPath();g.arc(0,-u*1.71,u*.165,Math.PI*1.05,Math.PI*1.95);g.closePath();g.fill();
  g.fillStyle='#22140c';g.beginPath();g.arc(-u*.055,-u*1.68,u*.022,0,7);g.arc(u*.055,-u*1.68,u*.022,0,7);g.fill();
  g.restore()}
function pensShooter(){const P2=PN,s=P2.shooter,st=shootingTeam(),kit=P2.kits[st],q=PP(s.u,s.v,0),u=q.p;
  g.save();if(P2.phase==='fly'||P2.phase==='after'||P2.phase==='done')g.globalAlpha=.3;g.translate(q.x,q.y);g.fillStyle=atm.shadow;g.beginPath();g.ellipse(0,0,u*.45,u*.1,0,0,7);g.fill();
  const run=P2.phase==='run'?1:0,sw=Math.sin(s.ph)*run;const skin=P2.skin[st];
  for(const k of[-1,1]){const ph=k*sw;g.strokeStyle=skin;g.lineWidth=u*.15;g.lineCap='round';g.beginPath();g.moveTo(k*u*.1,-u*.9);g.lineTo(k*u*.13,-u*.45-ph*u*.1);g.lineTo(k*u*.12,-u*.06-Math.max(0,ph)*u*.2);g.stroke();
    g.strokeStyle=kit.sock;g.lineWidth=u*.16;g.beginPath();g.moveTo(k*u*.13,-u*.42-ph*u*.1);g.lineTo(k*u*.12,-u*.08-Math.max(0,ph)*u*.2);g.stroke();g.fillStyle='#111';g.beginPath();g.ellipse(k*u*.12,-u*.04-Math.max(0,ph)*u*.2,u*.08,u*.06,0,0,7);g.fill()}
  g.fillStyle=kit.shorts;rr(g,-u*.26,-u*1.02,u*.52,u*.28,u*.05);g.fill();
  for(const k of[-1,1]){g.strokeStyle=skin;g.lineWidth=u*.12;g.beginPath();g.moveTo(k*u*.27,-u*1.42);g.lineTo(k*u*.36,-u*.95+k*sw*u*.08);g.stroke();g.strokeStyle=kit.shirt;g.lineWidth=u*.16;g.beginPath();g.moveTo(k*u*.27,-u*1.42);g.lineTo(k*u*.31,-u*1.22);g.stroke()}
  const sg=g.createLinearGradient(0,-u*1.5,0,-u*.9);sg.addColorStop(0,shade(kit.shirt,.2));sg.addColorStop(1,shade(kit.shirt,-.25));g.fillStyle=sg;g.beginPath();g.moveTo(-u*.3,-u*1.5);g.lineTo(u*.3,-u*1.5);g.lineTo(u*.25,-u*.94);g.lineTo(-u*.25,-u*.94);g.closePath();g.fill();
  g.fillStyle=kit.trim;g.font='900 '+(u*.32).toFixed(0)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(P2.kid?'3':(st===0?'7':'10'),0,-u*1.22);
  g.fillStyle=skin;g.fillRect(-u*.05,-u*1.6,u*.1,u*.12);g.beginPath();g.arc(0,-u*1.7,u*.16,0,7);g.fill();g.fillStyle=P2.hair[st];g.beginPath();g.arc(0,-u*1.72,u*.168,Math.PI*.9,Math.PI*2.1);g.closePath();g.fill();
  g.restore()}
function pensHud(){const P2=PN,sc=Math.min(W,H)/700,y=Math.max(12,H*.025);
  if(P2.kid){const n=5,r=20*sc+6,a=P2.kidGoals%5,cx=W/2;g.fillStyle='rgba(0,0,0,.4)';rr(g,cx-(n*r*2.4)/2-10,y-4,n*r*2.4+20,r*2+8,r+4);g.fill();
    for(let i=0;i<n;i++){const x=cx-(n-1)*r*1.2+i*r*2.4;if(i<a||(a===0&&P2.kidGoals>0&&P2.outcome==='goal'&&P2.phase==='after'))drawBallIcon(g,x,y+r,r*.9,T*.5+i);else{g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=3;g.beginPath();g.arc(x,y+r,r*.85,0,7);g.stroke()}}
    if(SAVE.adamko.cups>0){const cs=r*2.2;g.drawImage(cupCanvas(3,96),W/2+(n*r*1.2)+16,y-2,cs,cs);g.fillStyle='#fff';g.font='900 '+(r*1.1).toFixed(0)+'px -apple-system,sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText('×'+SAVE.adamko.cups,W/2+(n*r*1.2)+16+cs,y+r)}
    return}
  const rowH=34*sc+10,cr=rowH*.9,w=cr+7*rowH*.95+20,x0=W/2-w/2;
  g.fillStyle='rgba(8,14,24,.75)';rr(g,x0,y,w,rowH*2+12,12);g.fill();
  for(let t=0;t<2;t++){const yy=y+6+t*rowH;g.drawImage(crestCanvas(t?P2.b:P2.a,128),x0+8,yy+(rowH-cr*1.12)/2+cr*.06,cr*.9,cr*1.0);
    const res=P2.res[t],n=Math.max(5,res.length);for(let i=0;i<Math.min(n,7);i++){const idx=n>7?n-7+i:i;const cx=x0+cr+18+i*rowH*.95+rowH*.4,cy=yy+rowH/2,rr2=rowH*.32;
      if(idx<res.length){if(res[idx])drawBallIcon(g,cx,cy,rr2,0);else{g.strokeStyle='#ef5350';g.lineWidth=4;g.beginPath();g.moveTo(cx-rr2*.7,cy-rr2*.7);g.lineTo(cx+rr2*.7,cy+rr2*.7);g.moveTo(cx+rr2*.7,cy-rr2*.7);g.lineTo(cx-rr2*.7,cy+rr2*.7);g.stroke()}}
      else{g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.beginPath();g.arc(cx,cy,rr2,0,7);g.stroke()}}}}
