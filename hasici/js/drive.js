'use strict';
/* ===== Jazda k zásahu ===== */
const LANE=[560,640],YOFF=[-46,46],CARCOL=['#3f7fd0','#e2e2e2','#2f8f4e','#f2c215','#7a3fb0','#1f2a3a','#d0782a','#9aa3ad'];
SCN.drive={
  enter(){const d=M.drive,A=isA();this.len=d.len;this.x=0;this.v=0;this.lane=1;this.ly=LANE[1];this.siren=0;this.tm=0;this.end=0;this.gone=0;this.hint={};this.cool=0;this.shk=0;
    this.cars=[];const n=d.cars;for(let i=0;i<n;i++){const ln=Math.random()<.5?0:1;this.cars.push({x:650+i*(this.len-1300)/n+rnd(-80,80),lane:ln,off:0,v:rnd(130,200),v0:0,col:pick(CARCOL),yld:A||Math.random()<(d.yld==null?1:d.yld),ys:0,hn:0})}
    this.cars.forEach(c=>c.v0=c.v);
    this.obs=[];for(let i=0;i<(A?0:d.cones||0);i++){this.obs.push({x:1400+(i+.5)*(this.len-2200)/(d.cones)+rnd(-150,150),lane:ri(0,1),w:300})}
    this.obs.forEach(o=>{this.cars.forEach(c=>{if(c.lane===o.lane&&Math.abs(c.x-o.x)<600)c.lane=1-o.lane})});
    this.zeb=[];for(let i=0;i<(A?0:d.zebra||0);i++){this.zeb.push({x:2000+(i+.5)*(this.len-2600)/d.zebra,peds:[],st:0,ok:0})}
    this.zeb.forEach(z=>{this.obs.forEach(o=>{if(Math.abs(o.x-z.x)<500)o.x=z.x+600})});
    this.smoke=[];this.SE=M.se;
    setTimeout(()=>{if(SN==='drive')say(A?'Ťukni na modré svetlo, zapneme sirénu!':'Zapni majáky a sirénu! Autá ti potom uhnú.')},300)},
  update(dt){const A=isA();this.tm+=dt;this.cool-=dt;this.shk=Math.max(0,this.shk-dt*3);
    if(A&&!this.siren&&this.tm>5)this.toggleSiren();
    const cruise=this.end?0:A?330:370;
    if(HOLD.brake){this.v=Math.max(0,this.v-900*dt)}else if(this.v<cruise)this.v=Math.min(cruise,this.v+260*dt);else this.v=Math.max(cruise,this.v-500*dt);
    // Adamko: auto pruh
    if(A){const ah=this.cars.find(c=>c.lane===this.lane&&!c.off&&c.x>this.x&&c.x-this.x<420);if(ah){const o=1-this.lane;if(!this.cars.some(c=>c.lane===o&&Math.abs(c.x-this.x)<260))this.lane=o}}
    const ty=LANE[this.lane];this.ly+=clamp(ty-this.ly,-260*dt,260*dt);
    let nx=this.x+this.v*dt;const front=nx+97;
    // chodci
    for(const z of this.zeb){if(!z.st&&this.x>z.x-1100){z.st=1;const k=ri(1,2);for(let i=0;i<k;i++)z.peds.push({p:-i*.12,dir:Math.random()<.5?1:-1,sh:pick(['#e0463a','#4f8fd6','#f2c215','#3ea43a','#b05fd0']),kid:Math.random()<.4,hair:pick(['#5a3a22','#2a1e16','#d9b26a'])})}
      let busy=false;z.peds.forEach(p=>{p.p+=dt/4.2;if(p.p>0&&p.p<1)busy=true});
      if(busy&&front>z.x-70&&this.x-97<z.x+40){nx=Math.min(nx,z.x-70-97);
        if(this.v>70&&!z.pen){z.pen=1;RES.bumps++;SFX.screech();this.shk=1;say('Pozor, chodec na priechode! Pred priechodom treba zabrzdiť.')}this.v=0}
      else if(busy&&front>z.x-320&&front<z.x-60&&this.v<20&&!z.ok&&!z.pen){z.ok=1;say('Výborne, počkal si na chodca!')}
      if(busy&&front>z.x-600&&front<z.x-60&&!z.hint&&!A){z.hint=1;sayQ('Pozor, chodci! Zabrzdi!',.5)}}
    this.x=nx;
    // autá
    for(const c of this.cars){const ahead=c.x-this.x;
      if(c.yld&&(this.siren&&ahead>-120&&ahead<520||c.hn>0)&&ahead>-200){c.ys=1}
      if(c.ys&&ahead<-260){c.ys=0}
      c.hn-=dt;
      const to=c.ys?YOFF[c.lane]:0;c.off+=clamp(to-c.off,-90*dt,90*dt);
      let tv=c.ys?40:c.v0;const lead=this.cars.find(o=>o!==c&&o.lane===c.lane&&o.x>c.x&&o.x-c.x<190&&Math.abs(o.off-c.off)<20);if(lead)tv=Math.min(tv,lead.v-10);
      this.obs.forEach(o=>{if(o.lane===c.lane&&o.x-c.x<260&&o.x-c.x>0&&!c.ys)tv=0});
      c.v+=clamp(tv-c.v,-300*dt,200*dt);c.x+=Math.max(0,c.v)*dt;
      const cy=LANE[c.lane]+c.off;
      if(ahead<150&&Math.abs(cy-this.ly)<30&&ahead>0&&this.cool<=0){this.hit(c.x-152);if(!A){if(!this.siren)this.say1('s','Zapni sirénu, autá ti potom uhnú!');else if(!c.yld)this.say1('y','Tento vodič sirénu nepočuje. Prejdi do druhého pruhu!');}c.hn=0}
      if(!A&&!c.yld&&ahead>150&&ahead<420&&Math.abs(cy-this.ly)<30&&!c.hinted){c.hinted=1;sayQ('Pozor, auto pred tebou! Prejdi do druhého pruhu.',.6)}}
    for(const o of this.obs){if(Math.abs(LANE[o.lane]-this.ly)<38&&this.x+97>o.x-10&&this.x-97<o.x+o.w&&this.cool<=0){this.hit(o.x-110);this.say1('c'+o.x,'Rozkopaná cesta! Prejdi do druhého pruhu.')}
      if(!A&&!o.h&&o.x-this.x<700&&o.x-this.x>200&&Math.abs(LANE[o.lane]-this.ly)<38){o.h=1;sayQ('Pozor, zátarasa! Zmeň pruh.',.6)}}
    // koniec
    if(this.x>=this.len&&!this.end){this.end=1;SFX.screech();say(pick(['Sme na mieste!','Sme tu! Rýchlo von!','Prišli sme!']))}
    if(this.end){this.end+=dt;if(this.end>1.6&&!this.gone){this.gone=1;go('site')}}
    // zvuky
    lset('eng',.05+this.v/370*.05,38+this.v*.12,'sawtooth',40,380);
    if(this.siren){const f=(Math.floor(this.tm/.62)%2)?587:440;lset('sir',.06,f,'square',440,1400)}else lset('sir',0);
    if(this.smoke.length<70&&(M.t==='fire'||M.t==='car'||M.fires))this.smoke.push({x:this.len+500+rnd(-30,30),y:430,r:20,vx:rnd(-6,6),vy:-rnd(30,50),a:0});
    this.smoke.forEach(s=>{s.a+=dt;s.x+=s.vx*dt+12*dt;s.y+=s.vy*dt;s.r+=dt*12});this.smoke=this.smoke.filter(s=>s.a<8)},
  hit(nx){this.x=Math.min(this.x,nx);this.v=0;this.cool=1.2;RES.bumps++;this.shk=1;SFX.bump();setTimeout(()=>SFX.horn(),200)},
  say1(k,t){if(this.hint[k])return;this.hint[k]=1;say(t)},
  toggleSiren(){this.siren=!this.siren;if(this.siren){if(!this.sOn){this.sOn=1;say(isA()?'Ťuu ťuu! Uhnite, hasiči idú!':'Výborne! Autá uhýbajú a nechajú nám uličku.')}}},
  draw(){const cam=this.x-260+(this.shk?Math.sin(T*70)*6*this.shk:0),se=this.SE,night=M.night;
    blit(layer('dsky',(c,w,h)=>{sky(c,w,h,se,night);if(!night){cloud(c,w*.2,100,1.1);cloud(c,w*.7,70,.8)}}));
    const far=layer('dfar',(c,w,h)=>{cityFar(c,w,470,night?'#26304e':SEAS[se].far,3,night)},1600,VH);
    let ox=-((cam*.15)%1600);for(let x=ox;x<VW;x+=1600)blit(far,x,0);
    // dym cieľa
    X.save();this.smoke.forEach(s=>{const sx=(s.x-cam)*.45+260*.55;X.globalAlpha=Math.min(1,s.a)*(1-s.a/8);spr(X,'smoke',sx,s.y,s.r*2.4)});X.restore();
    const near=layer('dnear',(c,w,h)=>{const r=srand(21);let x=0;while(x<w-60){const bw=150+r()*120,bh=140+r()*170;const col=pick(['#e8d8bc','#d9c3a0','#c9b8a8','#e2c9b0','#bcc6cf','#d8b6a0']);
        c.fillStyle=col;c.fillRect(x,470-bh,bw,bh);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(x+bw-8,470-bh,8,bh);c.fillStyle=shade(col,-.35);c.fillRect(x-4,470-bh-10,bw+8,12);
        for(let yy=470-bh+24;yy<430;yy+=46)for(let xx=x+16;xx<x+bw-30;xx+=40){c.fillStyle=night?(r()<.5?'#ffd27a':'#26324a'):'#5d7d97';c.fillRect(xx,yy,22,28);c.fillStyle='#f4f1ea';c.fillRect(xx-2,yy+28,26,3)}
        if(r()<.5){c.fillStyle=pick(['#c0392b','#2f7f5e','#2a5fa0']);c.beginPath();c.moveTo(x+10,420);c.lineTo(x+bw-10,420);c.lineTo(x+bw-20,440);c.lineTo(x+20,440);c.fill()}
        c.fillStyle='#4b3b30';c.fillRect(x+bw/2-14,430,28,40);x+=bw+r()*20}},2400,VH);
    ox=-((cam*.6)%2400);for(let x=ox;x<VW;x+=2400)blit(near,x,0);
    // chodník a cesta
    X.fillStyle=se==='win'?'#e9eef3':'#b9b4a8';X.fillRect(0,470,VW,36);X.fillStyle=se==='win'?'#d2dae2':'#a29d92';for(let x=-((cam)%60);x<VW;x+=60)X.fillRect(x,470,2,36);
    X.fillStyle='#8a8f96';X.fillRect(0,500,VW,8);
    X.fillStyle=lg(X,0,505,0,700,[0,'#5a5e65',1,'#43464c']);X.fillRect(0,505,VW,190);
    X.fillStyle='#f2f2f2';for(let x=-((cam)%120);x<VW;x+=120)X.fillRect(x,598,64,6);
    X.fillStyle='#8a8f96';X.fillRect(0,692,VW,6);X.fillStyle=se==='win'?'#e9eef3':'#b9b4a8';X.fillRect(0,698,VW,22);
    if(se==='win'){X.fillStyle='rgba(255,255,255,.55)';X.fillRect(0,505,VW,10);X.fillRect(0,682,VW,10)}
    // lampy a stromy na chodníku
    for(let wx=Math.floor(cam/420)*420;wx<cam+VW+420;wx+=420){const sx=wx-cam;X.fillStyle='#4a4e55';X.fillRect(sx-3,330,6,150);X.fillRect(sx-3,330,40,5);X.fillStyle=night?'#fff3c4':'#d9dde2';X.fillRect(sx+28,333,16,6)}
    // zebry
    this.zeb.forEach(z=>{const sx=z.x-cam;if(sx<-200||sx>VW+200)return;X.fillStyle='#f4f4f4';for(let y=512;y<690;y+=22)X.fillRect(sx-36,y,72,12);
      X.fillStyle='#2a5fa0';X.fillRect(sx-50,400,8,100);X.fillStyle='#fff';X.fillRect(sx-66,390,40,30);X.fillStyle='#2a5fa0';X.fillRect(sx-62,394,32,22)});
    // objekty podľa hĺbky
    const L=[];
    this.cars.forEach(c=>{const sx=c.x-cam;if(sx>-200&&sx<VW+200)L.push([LANE[c.lane]+c.off,()=>{car(X,sx,LANE[c.lane]+c.off,.55,c.col,{wrot:c.x/10});if(c.ys&&this.siren){X.fillStyle='#ffb020';if(Math.sin(T*12)>0)circ(X,sx+(c.lane?-56:56)*.55*0+(-56),LANE[c.lane]+c.off-20,4),X.fill()}}])});
    this.obs.forEach(o=>{const sx=o.x-cam;if(sx>-400&&sx<VW+100)L.push([LANE[o.lane]-2,()=>{const y=LANE[o.lane];X.fillStyle='#e8e2d8';X.fillRect(sx,y-40,o.w,10);for(let x=0;x<o.w;x+=40){X.fillStyle=(x/40)%2?'#d72c20':'#fff';X.fillRect(sx+x,y-40,20,10)}
      for(let x=10;x<o.w;x+=60){X.fillStyle='#f26a1e';X.beginPath();X.moveTo(sx+x-10,y);X.lineTo(sx+x,y-34);X.lineTo(sx+x+10,y);X.fill();X.fillStyle='#fff';X.fillRect(sx+x-5,y-20,10,5)}
      X.fillStyle='#f2c215';X.fillRect(sx+o.w*.4,y-70,80,40);X.fillStyle='#333';X.fillRect(sx+o.w*.4+50,y-90,8,24);X.fillStyle=Math.sin(T*8)>0?'#ffb020':'#7a5010';circ(X,sx+o.w*.4+54,y-94,6);X.fill()}])});
    this.zeb.forEach(z=>{const sx=z.x-cam;z.peds.forEach(p=>{if(p.p<=0||p.p>=1)return;const y=p.dir>0?lerp(700,505,p.p):lerp(505,700,p.p);L.push([y,()=>person(X,sx,y,.42,{walk:1,t:T,shirt:p.sh,kid:p.kid,hair:p.hair})])})});
    const tsx=260+(this.shk?Math.sin(T*70)*6*this.shk:0)*0;L.push([this.ly,()=>truck(X,tsx-(cam-(this.x-260)),this.ly,.5,M.veh,{lights:this.siren,t:T,wrot:this.x/15,driver:HELM[WHO]})]);
    L.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
    if(night){X.save();X.globalCompositeOperation='multiply';X.fillStyle='#4a5684';X.fillRect(0,0,VW,VH);X.globalCompositeOperation='lighter';
      for(let wx=Math.floor(cam/420)*420;wx<cam+VW+420;wx+=420)spr(X,'light',wx-cam+36,360,120);spr(X,'light',260+140,this.ly-30,140);X.restore();
      truck(X,260,this.ly,.5,M.veh,{lights:this.siren,t:T,wrot:this.x/15,driver:HELM[WHO]})}
    // priebeh
    const pw=Math.min(520,VW-360),px=VW/2-pw/2;X.fillStyle='rgba(0,0,0,.4)';rr(X,px-20,24,pw+40,40,20);X.fill();X.fillStyle='#ccc';X.fillRect(px,42,pw,5);X.fillStyle='#ffcf2a';X.fillRect(px,42,pw*clamp(this.x/this.len,0,1),5);
    X.save();X.translate(px+pw*clamp(this.x/this.len,0,1),44);ico(X,'truck',16,{icol:'#333'});X.restore();X.fillStyle='#fff';circ(X,px+pw+8,44,22);X.fill();missionIcon(X,M.t,px+pw+8,44,.4);
    // ovládanie
    const A=isA();
    btn(80,VH-96,62,'siren',()=>this.toggleSiren(),{col:'blue',on:this.siren,pulse:!this.siren});
    btn(80,VH-232,46,'horn',()=>{SFX.horn();this.cars.forEach(c=>{if(c.x>this.x&&c.x-this.x<450)c.hn=1.5})},{col:'yellow'});
    if(!A){btn(VW-90,VH-96,62,'brake',null,{hold:'brake',col:'red',on:HOLD.brake});
      btn(VW-90,VH-240,48,'up',()=>{this.lane=0},{col:'gray',on:this.lane===0});btn(VW-200,VH-170,48,'down',()=>{this.lane=1},{col:'gray',on:this.lane===1})}
    btn(48,44,30,'home',()=>{quiet();hush();go('map')},{col:'dark'})},
  down(p){if(isA())return;if(p.y<LANE[0]+20&&p.y>380)this.lane=0;else if(p.y>LANE[1]-30)this.lane=1}};
