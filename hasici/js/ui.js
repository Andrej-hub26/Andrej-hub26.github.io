'use strict';
/* ===== Úlohy, úvod, výber hráča, mapa, stanica, výsledok ===== */
const MIS={
  matko:[
    {t:'fire',veh:'cas',bld:'shed',fires:2,se:'sum',par:35,drive:{len:4200,cars:4,cones:0,zebra:0,yld:1}},
    {t:'cat',veh:'reb',spots:[0],se:'spr',par:40,drive:{len:4600,cars:5,cones:1,zebra:0,yld:.85}},
    {t:'fire',veh:'cas',bld:'house',fires:3,se:'aut',par:50,drive:{len:5400,cars:7,cones:1,zebra:1,yld:.8}},
    {t:'car',veh:'tech',trap:0,se:'sum',par:45,drive:{len:5600,cars:8,cones:1,zebra:1,yld:.75}},
    {t:'cat',veh:'reb',spots:[1,2],wires:1,jump:1,se:'aut',par:70,drive:{len:6000,cars:8,cones:2,zebra:1,yld:.7}},
    {t:'people',veh:'reb',bld:'block',floors:4,people:3,fires:0,se:'spr',par:80,drive:{len:6200,cars:9,cones:1,zebra:2,yld:.7}},
    {t:'fire',veh:'cas',bld:'house',fires:4,spread:1,tank:1,night:1,se:'win',par:75,drive:{len:6400,cars:9,cones:2,zebra:1,yld:.65}},
    {t:'car',veh:'tech',trap:1,se:'win',par:75,drive:{len:6600,cars:10,cones:2,zebra:2,yld:.65}},
    {t:'heli',fires:4,spread:1,wind:0,se:'sum',par:70},
    {t:'people',veh:'reb',bld:'block',floors:5,people:3,fires:2,night:1,se:'aut',par:110,drive:{len:7000,cars:11,cones:2,zebra:2,yld:.6}},
    {t:'heli',fires:6,spread:1,wind:1,se:'aut',par:100},
    {t:'people',veh:'reb',bld:'block',floors:5,people:4,fires:4,tank:1,wind:1,spread:1,se:'win',par:160,drive:{len:7600,cars:12,cones:3,zebra:2,yld:.55}}
  ],
  adamko:[
    {t:'fire',veh:'cas',bld:'shed',fires:2,se:'sum',drive:{len:3200,cars:4}},
    {t:'cat',veh:'reb',spots:[0],se:'spr',drive:{len:3200,cars:4}},
    {t:'fire',veh:'cas',bld:'house',fires:3,se:'aut',drive:{len:3400,cars:5}},
    {t:'car',veh:'tech',trap:1,se:'sum',drive:{len:3400,cars:5}},
    {t:'heli',fires:3,se:'sum'},
    {t:'people',veh:'reb',bld:'block',floors:4,people:2,fires:0,se:'spr',drive:{len:3600,cars:5}},
    {t:'fire',veh:'cas',bld:'house',fires:3,night:1,se:'win',drive:{len:3600,cars:6}},
    {t:'people',veh:'reb',bld:'block',floors:4,people:2,fires:2,se:'aut',drive:{len:3800,cars:6}}
  ]};
const MDESC={fire:m=>m.bld==='shed'?'Horí záhradná kôlňa!':'Horí rodinný dom!',cat:()=>'Mačička uviazla vysoko na strome!',car:m=>m.trap?'Na ceste bola nehoda. Auto horí a vodič je zakliesnený!':'Na ceste horí auto po nehode!',
  heli:()=>'Horí les na kopci!',people:m=>m.fires?'V bytovke horí a ľudia čakajú v oknách!':'Ľudia nemôžu vyjsť z bytovky. Čakajú v oknách!'};
const VEH=[{k:'cas',say:'Toto je cisterna s veľkou nádržou vody.'},{k:'reb',say:'Toto je auto s dlhým rebríkom.'},{k:'tech',say:'Toto je záchranárske auto s penou a nožnicami.'},{k:'heli',say:'Toto je hasičský vrtuľník.'}];
const VHINT={fire:'Na požiar domu treba veľa vody.',cat:'Mačička je vysoko. Treba dlhý rebrík.',people:'Ľudia sú vysoko. Treba dlhý rebrík.',car:'Pri nehode treba penu a záchranárske nožnice.',heli:'K lesu na kopci auto nedôjde. Treba lietať.'};
let M=null,MI=0,RES=null;
const P=()=>SAVE[WHO];
function totalStars(w){return(SAVE[w||WHO].st||[]).reduce((a,b)=>a+(b||0),0)}
function rankOf(w){const R=(w||WHO)==='adamko'?RANKS_A:RANKS;const s=totalStars(w);let r=0;for(let i=0;i<R.length;i++)if(s>=R[i][0])r=i;return r}
function rankName(w,i){const R=(w||WHO)==='adamko'?RANKS_A:RANKS;return R[i==null?rankOf(w):i][1]}

/* ---------- budova stanice ---------- */
function station(c,x,y,w,se,night){const h=300;c.save();c.translate(x,y);
  c.fillStyle=lg(c,0,-h,0,0,[0,'#b5523e',1,'#8a3a2a']);c.fillRect(0,-h,w,h);
  c.fillStyle='rgba(60,20,10,.18)';for(let yy=-h+8;yy<0;yy+=12)for(let xx=((yy/12)&1)*14;xx<w;xx+=28)c.fillRect(xx,yy,26,1.5);
  c.fillStyle='#e9e1d0';c.fillRect(-10,-h-16,w+20,18);c.fillRect(0,-110,w,10);
  const tw=90;c.fillStyle=lg(c,0,-h-160,0,-h,[0,'#c25e48',1,'#9a4532']);c.fillRect(w-tw-20,-h-150,tw,150);c.fillStyle='#5a2c22';c.beginPath();c.moveTo(w-tw-34,-h-150);c.lineTo(w-tw/2-20,-h-205);c.lineTo(w-6,-h-150);c.fill();
  c.fillStyle='#f2efe6';circ(c,w-tw/2-20,-h-100,22);c.fill();c.strokeStyle='#333';c.lineWidth=3;c.beginPath();c.moveTo(w-tw/2-20,-h-100);c.lineTo(w-tw/2-20,-h-116);c.moveTo(w-tw/2-20,-h-100);c.lineTo(w-tw/2-8,-h-96);c.stroke();
  const n=3,dw=(w-60)/n;for(let i=0;i<n;i++){const dx=20+i*(dw+10);c.fillStyle='#e9e1d0';c.fillRect(dx-6,-232,dw+2,232);c.fillStyle=lg(c,0,-226,0,0,[0,'#d7dbe0',1,'#9aa2ab']);c.fillRect(dx,-226,dw-10,226);
    c.fillStyle='rgba(70,80,92,.35)';for(let yy=-220;yy<0;yy+=16)c.fillRect(dx,yy,dw-10,2);c.fillStyle=night?'#ffd98a':'#7fa8c4';for(let k=0;k<4;k++)c.fillRect(dx+8+k*(dw-26)/4,-190,(dw-26)/4-8,24)}
  c.fillStyle='#fff';c.font='bold 30px -apple-system,Helvetica,Arial';c.textAlign='center';c.fillText('HASIČSKÁ STANICA',w/2-50,-h+40);
  c.restore()}

/* ---------- úvod ---------- */
SCN.title={enter(){this.t=0;this.tx=-300},
  update(dt){this.t+=dt;this.tx+=dt*170;if(this.tx>VW+300)this.tx=-300},
  draw(){const bg=layer('title',(c,w,h)=>{sky(c,w,h,'sum');cloud(c,w*.15,110,1.2);cloud(c,w*.6,70,.9);cloud(c,w*.82,150,.7,.7);cityFar(c,w,520,'#9db3c6',5);hills(c,w,560,'#7aa148',30,9,40);
      c.fillStyle=lg(c,0,560,0,720,[0,'#6f9f3a',1,'#4d7a27']);c.fillRect(0,560,w,160);c.fillStyle='#5d6168';c.fillRect(0,600,w,90);c.fillStyle='#f2f2f2';for(let x=0;x<w;x+=80)c.fillRect(x,642,44,6);c.fillStyle='#b7b2a6';c.fillRect(0,590,w,12);
      station(c,w*.5-260,590,520,'sum');tree(c,w*.12,590,1,'sum',4);tree(c,w*.88,595,.9,'sum',8);bush(c,w*.25,592,1,'sum',3);bush(c,w*.76,592,1,'sum',5)});
    blit(bg);truck(X,this.tx,672,.62,'cas',{lights:1,t:T,wrot:this.tx/18});
    X.save();X.textAlign='center';X.font='900 84px -apple-system,Helvetica,Arial';X.lineJoin='round';X.lineWidth=16;X.strokeStyle='#5a0f0a';X.strokeText('HASIČI NA POMOC!',VW/2,140);
    X.fillStyle=lg(X,0,80,0,150,[0,'#fff1a8',.5,'#ffc531',1,'#f07a12']);X.fillText('HASIČI NA POMOC!',VW/2,140);X.restore();
    btn(VW/2,250,70,'play',()=>{go('select')},{pulse:1,col:'red'});
    btn(VW-56,56,34,SAVE.snd?'snd':'mute',()=>setSnd(!SAVE.snd),{col:'dark'})}};

/* ---------- výber hráča ---------- */
SCN.select={enter(){say('Kto ide hasiť? Maťko má červenú prilbu, Adamko žltú.')},
  draw(){const bg=layer('sel',(c,w,h)=>{c.fillStyle=lg(c,0,0,0,h,[0,'#3a1612',1,'#160806']);c.fillRect(0,0,w,h);
      c.fillStyle='rgba(255,255,255,.04)';for(let yy=0;yy<h;yy+=24)for(let xx=((yy/24)&1)*30;xx<w;xx+=60)c.fillRect(xx,yy,56,20)});
    blit(bg);
    const cards=[['matko',VW/2-230],['adamko',VW/2+230]];
    cards.forEach(([w,cx])=>{const cy=380;X.save();X.translate(cx,cy);
      X.fillStyle='rgba(0,0,0,.35)';rr(X,-180,-230,360,460,30);X.fill();X.fillStyle=lg(X,0,-230,0,230,[0,w==='matko'?'#5d1a14':'#5a4708',1,'#21110c']);rr(X,-186,-238,360,460,30);X.fill();
      X.strokeStyle=HELM[w];X.lineWidth=5;X.stroke();
      helmetIcon(X,-6,-40+Math.sin(T*2+cx)*4,w==='matko'?1.75:1.35,HELM[w]);
      X.fillStyle='#fff';X.font='bold 44px -apple-system,Helvetica,Arial';X.textAlign='center';X.fillText(NAME[w],-6,90);
      rankBadge(X,-70,165,.8,rankOf(w));const s=totalStars(w);goldStar(X,10,160,22,true);X.font='bold 34px -apple-system,Helvetica,Arial';X.textAlign='left';X.fillText(s,38,172);X.restore();
      BTN.push({x:cx-6,y:cy-8,r:190,cb:()=>{WHO=w;say(NAME[w]+'!');go('map')}})});
    btn(56,56,34,'back',()=>go('title'),{col:'dark'})}};

/* ---------- mapa úloh ---------- */
function nodePos(i,n){const per=Math.ceil(n/2),row=i<per?0:1,k=row?i-per:i,m=110,sx=(VW-2*m-60)/(per-1);const x=m+60+(row?(per-1-k):k)*sx;return[x,row?560:330+((k&1)?-24:24)]}
SCN.map={enter(){const L=MIS[WHO],st=P().st;this.cur=Math.min(st.length,L.length-1);for(let i=0;i<L.length;i++)if(!st[i]){this.cur=i;break}
    if(!P().introMap){P().introMap=1;store();say(isA()?'Ťukni na blikajúci krúžok a ideme na pomoc!':'Toto je naše mesto. Ťukni na blikajúcu úlohu. Za každú úlohu môžeš získať tri hviezdy.')}
    else say(pick(['Kam ideme dnes?','Ktorá úloha je na rade?','Hasiči, pripravte sa!']))},
  draw(){const L=MIS[WHO],st=P().st,n=L.length;
    const bg=layer('map'+n,(c,w,h)=>{c.fillStyle=lg(c,0,0,0,h,[0,'#8fbf5a',1,'#5f8f36']);c.fillRect(0,0,w,h);const r=srand(11);
      c.fillStyle='#6aa7d8';c.beginPath();c.moveTo(w*.55,0);c.bezierCurveTo(w*.5,150,w*.7,260,w*.62,h*.62);c.bezierCurveTo(w*.56,h*.8,w*.72,h*.9,w*.7,h);c.lineTo(w*.76,h);c.bezierCurveTo(w*.78,h*.9,w*.62,h*.8,w*.68,h*.62);c.bezierCurveTo(w*.76,260,w*.56,150,w*.61,0);c.fill();
      for(let i=0;i<90;i++){const x=r()*w,y=150+r()*(h-150);if(Math.abs(x-w*.62)<70)continue;const k=r();if(k<.55){c.fillStyle=pick(['#3f7a2e','#2f6b28','#4f8a36']);circ(c,x,y,10+r()*10);c.fill()}else{c.fillStyle='rgba(0,0,0,.2)';c.fillRect(x+3,y+3,26,20);c.fillStyle=pick(['#e9dcc4','#f0e8d8','#d9c4a8']);c.fillRect(x,y,26,20);c.fillStyle=pick(['#b2453a','#8a4a3a','#6b5a52']);c.fillRect(x-2,y-4,30,9)}}
      c.strokeStyle='rgba(60,60,64,.9)';c.lineWidth=34;c.lineCap='round';c.lineJoin='round';c.beginPath();for(let i=0;i<n;i++){const p=nodePos(i,n);if(!i){c.moveTo(p[0]-140,p[1]);}c.lineTo(p[0],p[1])}c.stroke();
      c.strokeStyle='#f2f2f2';c.lineWidth=3;c.setLineDash([16,14]);c.stroke();c.setLineDash([]);
      const p0=nodePos(0,n);c.save();c.translate(p0[0]-140,p0[1]+16);c.scale(.28,.28);station(c,-260,0,520,'sum');c.restore();
      c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,0,w,96)});
    blit(bg);
    for(let i=0;i<n;i++){const p=nodePos(i,n),m=L[i],done=st[i]>0,open=i<=st.length&&(i===0||st[i-1]>0||done),cur=i===this.cur;
      X.save();X.translate(p[0],p[1]);const pr=cur?1+Math.sin(T*5)*.06:1;X.scale(pr,pr);
      if(cur){X.save();X.globalCompositeOperation='lighter';spr(X,'glow',0,0,110);X.restore()}
      X.fillStyle='rgba(0,0,0,.35)';circ(X,0,5,52);X.fill();X.fillStyle=open?rg(X,-14,-18,4,64,[0,'#fff',1,'#dfe6ee']):'#7c858f';circ(X,0,0,52);X.fill();X.strokeStyle=done?'#3ea43a':cur?'#ffcf2a':'#fff';X.lineWidth=6;X.stroke();
      missionIcon(X,m.t,0,0,1);if(m.night){X.fillStyle='rgba(20,30,80,.35)';circ(X,0,0,49);X.fill();X.fillStyle='#fff6c8';circ(X,26,-28,9);X.fill();X.fillStyle=open?'#2b3a6e':'#555';circ(X,30,-31,8);X.fill()}
      if(!open){X.fillStyle='rgba(40,46,54,.55)';circ(X,0,0,52);X.fill();X.fillStyle='#f0f0f0';rr(X,-14,-6,28,22,4);X.fill();X.strokeStyle='#f0f0f0';X.lineWidth=5;X.beginPath();X.arc(0,-8,9,PI,TAU);X.stroke()}
      X.restore();
      if(done)for(let k=0;k<3;k++)goldStar(X,p[0]-34+k*34,p[1]+70,15,k<st[i]);
      if(open)BTN.push({x:p[0],y:p[1],r:56,cb:()=>{MI=i;M=L[i];go('station')}})}
    // hlavička
    helmetIcon(X,150,66,.5,HELM[WHO]);X.fillStyle='#fff';X.font='bold 30px -apple-system,Helvetica,Arial';X.textAlign='left';X.fillText(NAME[WHO],196,60);
    rankBadge(X,VW/2-80,50,.55,rankOf());X.font='bold 26px -apple-system,Helvetica,Arial';X.fillText(rankName(),VW/2-55,60);
    goldStar(X,VW-180,48,20,true);X.font='bold 30px -apple-system,Helvetica,Arial';X.fillText(totalStars(),VW-152,60);
    btn(56,48,34,'back',()=>go('select'),{col:'dark'});btn(VW-56,48,34,SAVE.snd?'snd':'mute',()=>setSnd(!SAVE.snd),{col:'dark'})}};

/* ---------- stanica: poplach a výber auta ---------- */
SCN.station={enter(){this.t=0;this.pick=null;this.left=0;this.wrong=0;this.shake={};SFX.bell();setTimeout(()=>SFX.bell(),1000);
    say('Poplach! '+MDESC[M.t](M)+(isA()?' Ťukni na blikajúce auto!':' Ktoré auto pošleme?'))},
  update(dt){this.t+=dt;for(const k in this.shake)this.shake[k]=Math.max(0,this.shake[k]-dt*2);
    if(this.pick){this.pt+=dt;if(this.pt>1.8&&!this.left){this.left=1;go(M.t==='heli'?'heli':'drive')}}},
  bay(i){const bw=Math.min(300,(VW-80)/4);return[VW/2+(i-1.5)*(bw+12),bw]},
  draw(){const night=M.night;const bg=layer('stat',(c,w,h)=>{c.fillStyle=lg(c,0,0,0,h,[0,'#3b3f47',1,'#24272d']);c.fillRect(0,0,w,h);
      c.fillStyle='rgba(255,255,255,.03)';for(let yy=0;yy<h;yy+=22)for(let xx=((yy/22)&1)*24;xx<w;xx+=48)c.fillRect(xx,yy,46,20);
      c.fillStyle=lg(c,0,560,0,720,[0,'#6d7178',1,'#4a4d53']);c.fillRect(0,600,w,120);c.fillStyle='#f2c215';for(let x=0;x<w;x+=60){c.save();c.translate(x,604);c.transform(1,0,-.6,1,0,0);c.fillRect(0,0,28,10);c.restore()}});
    blit(bg);
    // maják
    const on=Math.sin(this.t*10)>0&&!this.pick;X.save();X.globalCompositeOperation='lighter';if(on){spr(X,'red',90,70,150);spr(X,'red',VW-90,70,150)}X.restore();
    X.fillStyle=on?'#ff5a4a':'#8a1a12';X.beginPath();X.arc(90,82,26,PI,TAU);X.fill();X.beginPath();X.arc(VW-90,82,26,PI,TAU);X.fill();X.fillStyle='#333';X.fillRect(56,82,68,10);X.fillRect(VW-124,82,68,10);
    // bublina s úlohou
    X.save();X.translate(VW/2,95);X.fillStyle='rgba(0,0,0,.3)';rr(X,-104,-70,220,150,26);X.fill();X.fillStyle='#fff';rr(X,-110,-76,220,150,26);X.fill();X.beginPath();X.moveTo(-14,72);X.lineTo(0,100);X.lineTo(18,72);X.fill();missionIcon(X,M.t,0,0,1.5);X.restore();
    for(let i=0;i<4;i++){const[bx,bw]=this.bay(i),v=VEH[i].k,ok=v===(M.veh||'heli'),y0=230,bh=370;X.save();
      X.fillStyle='#1b1d21';X.fillRect(bx-bw/2,y0,bw,bh);X.fillStyle=lg(X,0,y0,0,y0+40,[0,'#9aa2ab',1,'#6c747c']);X.fillRect(bx-bw/2,y0,bw,36);
      X.fillStyle='rgba(255,240,200,.08)';X.beginPath();X.moveTo(bx-30,y0+36);X.lineTo(bx+30,y0+36);X.lineTo(bx+bw/2,y0+bh);X.lineTo(bx-bw/2,y0+bh);X.fill();
      const sk=this.shake[v]?Math.sin(this.t*60)*6*this.shake[v]:0,sel=this.pick===v,dx=sel?Math.min(1,this.pt/1.4)*(VW):0,s=bw/430;
      X.translate(sk+dx,0);
      if(v==='heli')heli(X,bx,y0+bh-110,s*1.35,{t:sel?T:0,pilot:sel});else truck(X,bx,y0+bh-6,s,v,{lights:sel,t:T,wrot:dx/20,driver:sel?HELM[WHO]:null});
      X.restore();
      if(isA()&&ok&&!this.pick){X.save();X.globalCompositeOperation='lighter';spr(X,'glow',bx,y0+bh-80,bw*.7+Math.sin(T*6)*20);X.restore()}
      if(isA()&&!ok){X.fillStyle='rgba(0,0,0,.45)';X.fillRect(bx-bw/2,y0,bw,bh)}
      if(!this.pick)BTN.push({x:bx,y:y0+bh-100,r:bw/2,cb:()=>this.choose(v,ok)})}
    btn(56,48,34,'home',()=>{hush();go('map')},{col:'dark'})},
  choose(v,ok){if(this.pick)return;
    if(isA()&&!ok){say('Poďme týmto autom!');this.choose(M.veh||'heli',true);return}
    if(ok){this.pick=v;this.pt=0;RES={veh:this.wrong?0:1,bumps:0,time:0};SFX.ok();say(this.wrong?'Áno, to je ono! Vyrážame!':'Správne! Vyrážame!');if(v!=='heli')SFX.horn()}
    else{this.wrong++;this.shake[v]=1;SFX.wrong();const d=VEH.find(q=>q.k===v);say(d.say+' '+VHINT[M.t])}}};

/* ---------- výsledok ---------- */
function snapshot(){const cv=D.createElement('canvas');cv.width=CV.width;cv.height=CV.height;cv.getContext('2d').drawImage(CV,0,0);return cv}
SCN.result={enter(){this.t=0;this.shown=0;const r=RES;let stars=3,crit=[1,1,1];
    if(!isA()){crit=[r.veh,r.bumps<=1?1:0,r.time<=M.par?1:0];stars=Math.max(1,crit[0]+crit[1]+crit[2])}
    this.crit=crit;this.stars=stars;const p=P(),old=rankOf();const was=p.st[MI]||0;if(stars>was)p.st[MI]=stars;store();
    const nr=rankOf();this.rankUp=nr>old?nr:0;if(nr>(p.rank||0)){p.rank=nr;store()}else this.rankUp=0;
    this.last=MI>=MIS[WHO].length-1;
    SFX.fanfare();say(pick(PRAISE)+(stars===3?' Tri hviezdy!':stars===2?' Dve hviezdy!':' Úloha splnená!'),()=>{if(this.rankUp){SFX.rank();say('Povýšenie! Teraz si '+rankName(WHO,this.rankUp)+'!')}
      else if(!isA()&&stars<3){const why=!crit[0]?'Nabudúce vyber hneď správne auto.':!crit[1]?'Nabudúce opatrnejšie jazdi a zapni sirénu.':'Nabudúce to skús rýchlejšie.';say(why)}})},
  update(dt){this.t+=dt;const k=Math.floor((this.t-.5)/.45);if(k>=0&&k<this.stars&&k>=this.shown){this.shown=k+1;SFX.star()}},
  draw(){if(this.bg)X.drawImage(this.bg,-OX/SC,-OY/SC,W/SC,H/SC);X.fillStyle='rgba(10,12,20,.55)';X.fillRect(0,0,VW,VH);
    X.save();X.translate(VW/2,330);const a=Math.min(1,this.t*3);X.scale(a,a);
    X.fillStyle='rgba(0,0,0,.4)';rr(X,-300,-230,600,420,36);X.fill();X.fillStyle=lg(X,0,-240,0,180,[0,'#fdf6e8',1,'#e9dcc4']);rr(X,-306,-238,600,420,36);X.fill();X.strokeStyle='#d72c20';X.lineWidth=8;X.stroke();
    helmetIcon(X,0,-120,.9,HELM[WHO]);
    for(let k=0;k<3;k++){const on=k<this.shown,sc=on?1+Math.max(0,.4-(this.t-.5-k*.45))*1.5:1;X.save();X.translate(-130+k*130,10);X.scale(sc,sc);goldStar(X,0,0,52,on);X.restore()}
    if(!isA()){const ic=[['truck',0],['road',1],['clock',2]];ic.forEach(([n,k])=>{X.save();X.translate(-130+k*130,110);X.fillStyle=this.crit[k]?'#3ea43a':'#b9c0c8';circ(X,0,0,28);X.fill();ico(X,n,17,{icol:this.crit[k]?'#3ea43a':'#b9c0c8'});X.restore()})}
    X.restore();
    if(this.rankUp&&this.t>2){X.save();X.translate(VW/2,612);X.fillStyle='rgba(0,0,0,.5)';rr(X,-230,-40,460,80,20);X.fill();rankBadge(X,-180,0,.7,this.rankUp);X.fillStyle='#ffd23a';X.font='bold 30px -apple-system,Helvetica,Arial';X.textAlign='left';X.fillText(rankName(WHO,this.rankUp),-130,10);X.restore()}
    if(this.t>1.2){btn(VW/2-110,600,52,'home',()=>{hush();go('map')},{col:'dark'});
      if(!this.last)btn(VW/2+110,600,52,'next',()=>{hush();MI++;M=MIS[WHO][MI];go('station')},{col:'green',pulse:1});else btn(VW/2+110,600,52,'retry',()=>{hush();go('station')},{col:'green'})}}};
function finish(){RES.time=SCN[SN].tm||0;SCN.result.bg=snapshot();quiet();go('result')}
