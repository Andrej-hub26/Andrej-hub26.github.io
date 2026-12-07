'use strict';
/* ===== Zlatý pohár – základ: pomocné funkcie, hlas, zvuky, ukladanie, tímy, erby ===== */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const hyp=Math.hypot;
const TOUCH=('ontouchstart' in window)||navigator.maxTouchPoints>0;
let T=0;// globálny čas v sekundách

/* ---------- ukladanie ---------- */
const SKEY='zlatyPohar.v1';
let SAVE={snd:true,matko:{team:0,cupWins:[0,0,0],cupRound:[0,0,0],goals:0,wins:0,pens:0},adamko:{team:5,cups:0,goals:0,pens:0}};
try{const s=JSON.parse(localStorage.getItem(SKEY));if(s&&s.matko){SAVE=Object.assign(SAVE,s);SAVE.matko=Object.assign({team:0,cupWins:[0,0,0],cupRound:[0,0,0],goals:0,wins:0,pens:0},s.matko);SAVE.adamko=Object.assign({team:5,cups:0,goals:0,pens:0},s.adamko||{})}}catch(e){}
function store(){try{localStorage.setItem(SKEY,JSON.stringify(SAVE))}catch(e){}}
let WHO='matko';// 'matko' | 'adamko'
const ME=()=>SAVE[WHO];
const KID=()=>WHO==='adamko';

/* ---------- hlas (slovenský komentátor) ---------- */
let skV=null,sayTok=0,lastSayAt=-9,sayPrio=0;
function pickV(){try{const vs=speechSynthesis.getVoices();skV=vs.find(v=>/^sk/i.test(v.lang))||vs.find(v=>/^cs/i.test(v.lang))||null}catch(e){}}
try{pickV();speechSynthesis.onvoiceschanged=pickV}catch(e){}
function speaking(){try{return speechSynthesis.speaking}catch(e){return false}}
function say(t,prio){prio=prio||1;
  if(speaking()&&prio<sayPrio&&T-lastSayAt<2.5)return;
  sayTok++;lastSayAt=T;sayPrio=prio;
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='sk-SK';if(skV)u.voice=skV;u.rate=1.04;u.pitch=1.05;speechSynthesis.speak(u)}catch(e){}}
function sayQ(t){if(!speaking()&&T-lastSayAt>1.6)say(t,0)}
function hush(){sayTok++;try{speechSynthesis.cancel()}catch(e){}}
let primed=false;function prime(){ac();if(primed)return;primed=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
const PRAISE=['Super!','Výborne!','Bravó!','Paráda!','Jupí!','Skvelé!','Si šikovný!','Úžasné!'];
const NUMW=['nula','jedna','dva','tri','štyri','päť','šesť','sedem','osem','deväť','desať','jedenásť','dvanásť'];
const numw=n=>n<NUMW.length?NUMW[n]:String(n);

/* ---------- zvuky (Web Audio) ---------- */
let AC=null,OUT=null,NB=null,CRWD=null;
function ac(){if(!AC){try{try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(_){}AC=new(window.AudioContext||window.webkitAudioContext)();OUT=AC.createGain();OUT.gain.value=.9;OUT.connect(AC.destination)}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function ok(){return AC&&AC.state==='running'&&SAVE.snd}
function tone(f,d,type,vol,f2,delay){if(!ok())return;const a=AC,t=a.currentTime+(delay||0);const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol||.2,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(OUT);o.start(t);o.stop(t+d+.05)}
function nbuf(){if(!NB){NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const ch=NB.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1}return NB}
function noise(d,f,q,vol,f2,delay,type,att){if(!ok())return;try{const a=AC,t=a.currentTime+(delay||0),s=a.createBufferSource();s.buffer=nbuf();s.loop=true;const fl=a.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);fl.Q.value=q||1;
  const g=a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(att||.02));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(g);g.connect(OUT);s.start(t,Math.random());s.stop(t+d+.05)}catch(e){}}
function crowdOn(on){if(!AC)return;try{
  if(on&&!CRWD&&SAVE.snd){const a=AC,s=a.createBufferSource();s.buffer=nbuf();s.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.6;const g=a.createGain();g.gain.value=.0001;g.gain.exponentialRampToValueAtTime(.05,a.currentTime+1.5);s.connect(f);f.connect(g);g.connect(OUT);s.start();CRWD={s,g,f}}
  if(!on&&CRWD){const c=CRWD;CRWD=null;c.g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.6);setTimeout(()=>{try{c.s.stop()}catch(e){}},800)}}catch(e){}}
function crowdLevel(v){if(CRWD){try{CRWD.g.gain.setTargetAtTime(.05+v*.12,AC.currentTime,.3)}catch(e){}}}
const SFX={
  tap(){tone(660,.09,'sine',.18,880)},
  kick(p){p=p||.5;noise(.09,900,1,.35+p*.3,200,0,'lowpass');tone(150,.12,'sine',.35*p+.1,60)},
  pass(){noise(.07,1200,1,.3,300,0,'lowpass');tone(190,.08,'sine',.2,90)},
  post(){tone(1250,.6,'triangle',.25,1180);tone(1870,.5,'sine',.12,1800);noise(.08,1500,2,.3)},
  bounce(){tone(110,.07,'sine',.12,70)},
  catch(){noise(.12,500,1,.35,200,0,'lowpass');tone(220,.08,'sine',.15,120)},
  tackle(){noise(.25,400,.8,.35,120)},
  whistle(n){n=n||1;if(!ok())return;for(let i=0;i<n;i++){const t=AC.currentTime+i*.42,len=n===3&&i===2?.9:.3;
    const o=AC.createOscillator(),o2=AC.createOscillator(),lfo=AC.createOscillator(),lg=AC.createGain(),g=AC.createGain();o.type='sine';o.frequency.value=2900;o2.type='sine';o2.frequency.value=3080;lfo.frequency.value=34;lg.gain.value=180;lfo.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.setValueAtTime(.12,t+len-.05);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);o2.connect(g);g.connect(OUT);[o,o2,lfo].forEach(x=>{x.start(t);x.stop(t+len+.05)})}},
  cheer(){noise(3.2,900,.5,.5,1400,0,'bandpass',.5);noise(2.6,2200,.8,.25,2600,.2,'bandpass',.4);[0,.45,.9].forEach(d=>tone(233,.38,'sawtooth',.06,233,d))},
  ooh(){noise(1.4,500,1,.32,300,0,'bandpass',.25)},
  star(){[784,988,1175,1568].forEach((f,i)=>tone(f,.18,'triangle',.16,0,i*.08))},
  fanfare(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,i===5?.7:.2,'square',.07,0,i*.16));[523,659,784,1047,784,1047].forEach((f,i)=>tone(f/2,i===5?.7:.2,'triangle',.12,0,i*.16))},
  lose(){[392,349,311,262].forEach((f,i)=>tone(f,.3,'triangle',.14,0,i*.22))}
};

/* ---------- tímy (vymyslené) ---------- */
const TEAMS=[
 {n:'Orly',e:'🦅',c1:'#c62828',c2:'#ffffff',sh:'#ffffff'},
 {n:'Medvede',e:'🐻',c1:'#6d4c2f',c2:'#f2c14e',sh:'#2b1d12'},
 {n:'Vlci',e:'🐺',c1:'#56677d',c2:'#e8eef5',sh:'#1f2833'},
 {n:'Líšky',e:'🦊',c1:'#ef7d18',c2:'#1d1d1d',sh:'#1d1d1d'},
 {n:'Jelene',e:'🦌',c1:'#2d6a4f',c2:'#f1faee',sh:'#f1faee'},
 {n:'Včely',e:'🐝',c1:'#ffd21f',c2:'#141414',sh:'#141414'},
 {n:'Sovy',e:'🦉',c1:'#5a189a',c2:'#ffd166',sh:'#24083f'},
 {n:'Žraloky',e:'🦈',c1:'#1565c0',c2:'#d6f0ff',sh:'#ffffff'},
 {n:'Levy',e:'🦁',c1:'#e9c46a',c2:'#7f4f24',sh:'#7f4f24'},
 {n:'Draci',e:'🐉',c1:'#9d0208',c2:'#ffba08',sh:'#1a0000'},
 {n:'Delfíny',e:'🐬',c1:'#13b5cf',c2:'#ffffff',sh:'#0a4a5a'},
 {n:'Kozorožce',e:'🐐',c1:'#f5f1e6',c2:'#2f3e46',sh:'#2f3e46'}
];
function hexRGB(h){const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]}
function cdist(a,b){const x=hexRGB(a),y=hexRGB(b);return hyp(x[0]-y[0],x[1]-y[1],x[2]-y[2])}
function shade(h,f){const c=hexRGB(h);const m=v=>clamp(Math.round(f<0?v*(1+f):v+(255-v)*f),0,255);return'rgb('+m(c[0])+','+m(c[1])+','+m(c[2])+')'}
// výstroj tímu (domáci / hosťujúci dres)
function kitFor(ti,vsTi){const t=TEAMS[ti];let shirt=t.c1,trim=t.c2,shorts=t.sh;
  if(vsTi!=null&&cdist(t.c1,TEAMS[vsTi].c1)<150){shirt=t.c2;trim=t.c1;shorts=t.c1}
  return{shirt,trim,shorts}}

/* ---------- kreslenie erbov, pohárov, avatarov (do obrázkov) ---------- */
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function shieldPath(g,s){g.beginPath();g.moveTo(s*.5,s*.03);g.quadraticCurveTo(s*.72,s*.12,s*.94,s*.1);g.lineTo(s*.94,s*.52);g.quadraticCurveTo(s*.9,s*.86,s*.5,s*1.07);g.quadraticCurveTo(s*.1,s*.86,s*.06,s*.52);g.lineTo(s*.06,s*.1);g.quadraticCurveTo(s*.28,s*.12,s*.5,s*.03);g.closePath()}
const CREST={};
function crestCanvas(ti,s){s=s||256;const k=ti+'_'+s;if(CREST[k])return CREST[k];const t=TEAMS[ti];const c=mkCanvas(s,Math.round(s*1.12)),g=c.getContext('2d');
  g.save();shieldPath(g,s);g.fillStyle=shade(t.c1,-.45);g.fill();g.restore();
  g.save();g.translate(s*.05,s*.05);g.scale(.9,.9);shieldPath(g,s);g.clip();
  const gr=g.createLinearGradient(0,0,s,s);gr.addColorStop(0,shade(t.c1,.25));gr.addColorStop(1,shade(t.c1,-.25));g.fillStyle=gr;g.fillRect(0,0,s,s*1.2);
  g.fillStyle=t.c2;g.globalAlpha=.9;for(let i=-2;i<6;i+=2){g.beginPath();g.moveTo(i*s*.18,0);g.lineTo(i*s*.18+s*.18,0);g.lineTo(i*s*.18+s*.18+s*.5,s*1.2);g.lineTo(i*s*.18+s*.5,s*1.2);g.closePath();g.globalAlpha=.22;g.fill()}
  g.globalAlpha=1;g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.ellipse(s*.35,s*.2,s*.45,s*.2,-.3,0,7);g.fill();
  g.restore();
  g.lineWidth=s*.035;g.strokeStyle=t.c2;shieldPath(g,s);g.save();g.translate(s*.03,s*.03);g.scale(.94,.94);shieldPath(g,s);g.stroke();g.restore();
  g.font=Math.round(s*.5)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=s*.04;g.shadowOffsetY=s*.02;g.fillText(t.e,s*.5,s*.55);
  CREST[k]=c;return c}
const crestURL=(ti)=>crestCanvas(ti,256).toDataURL();

// pohár: druh 0 strieborný tatranský, 1 bronzovo-zlatý dunajský, 2 zlatý veľký, 3 Adamkov
function cupCanvas(kind,s,dim){s=s||256;const c=mkCanvas(s,s),g=c.getContext('2d');
  const cols=[['#f4f7fb','#aab4c3','#6c7a8c'],['#ffe3b0','#d99a4e','#8a5420'],['#fff6c9','#ffcd3c','#a8700a'],['#e6fffa','#5ee0c9','#1c8a78']][kind];
  const gr=g.createLinearGradient(s*.2,0,s*.8,0);gr.addColorStop(0,cols[2]);gr.addColorStop(.35,cols[0]);gr.addColorStop(.6,cols[1]);gr.addColorStop(1,cols[2]);
  g.fillStyle=dim?'#3a3f46':'#4b2e16';rr(g,s*.28,s*.8,s*.44,s*.14,s*.02);g.fill();
  g.fillStyle=dim?'#555':'#d7b35a';g.fillRect(s*.33,s*.84,s*.34,s*.04);
  g.fillStyle=dim?'#666':gr;
  g.beginPath();g.moveTo(s*.42,s*.8);g.lineTo(s*.45,s*.62);g.lineTo(s*.55,s*.62);g.lineTo(s*.58,s*.8);g.closePath();g.fill();
  g.beginPath();g.ellipse(s*.5,s*.62,s*.12,s*.03,0,0,7);g.fill();
  g.beginPath();if(kind===2){g.moveTo(s*.2,s*.12);g.lineTo(s*.8,s*.12);g.bezierCurveTo(s*.82,s*.45,s*.66,s*.6,s*.5,s*.62);g.bezierCurveTo(s*.34,s*.6,s*.18,s*.45,s*.2,s*.12)}
  else{g.moveTo(s*.24,s*.16);g.lineTo(s*.76,s*.16);g.bezierCurveTo(s*.76,s*.45,s*.64,s*.58,s*.5,s*.6);g.bezierCurveTo(s*.36,s*.58,s*.24,s*.45,s*.24,s*.16)}g.closePath();g.fill();
  g.lineWidth=s*.045;g.strokeStyle=dim?'#666':gr;
  g.beginPath();g.arc(s*.2,s*.3,s*.1,Math.PI*.5,Math.PI*1.5);g.stroke();g.beginPath();g.arc(s*.8,s*.3,s*.1,-Math.PI*.5,Math.PI*.5);g.stroke();
  g.fillStyle=dim?'#777':cols[0];g.beginPath();g.ellipse(s*.5,kind===2?s*.12:s*.16,kind===2?s*.3:s*.26,s*.035,0,0,7);g.fill();
  if(!dim){g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(s*.36,s*.32,s*.035,s*.12,.1,0,7);g.fill();
    g.font=Math.round(s*.16)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=cols[2];g.fillText(['⛰','🌊','★','⚽'][kind],s*.5,s*.36)}
  else{g.font=Math.round(s*.3)+'px "Apple Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('🔒',s*.5,s*.4)}
  return c}

// avatar dieťaťa v drese
function avatarCanvas(num,col,hair,s){s=s||300;const c=mkCanvas(s,s),g=c.getContext('2d');
  const bg=g.createRadialGradient(s*.5,s*.4,s*.05,s*.5,s*.5,s*.6);bg.addColorStop(0,'#3d7a3a');bg.addColorStop(1,'#163318');g.fillStyle=bg;g.beginPath();g.arc(s*.5,s*.5,s*.48,0,7);g.fill();
  g.save();g.beginPath();g.arc(s*.5,s*.5,s*.48,0,7);g.clip();
  // telo / dres
  const sg=g.createLinearGradient(0,s*.6,0,s);sg.addColorStop(0,shade(col,.2));sg.addColorStop(1,shade(col,-.3));g.fillStyle=sg;
  g.beginPath();g.moveTo(s*.14,s);g.quadraticCurveTo(s*.16,s*.68,s*.36,s*.64);g.lineTo(s*.64,s*.64);g.quadraticCurveTo(s*.84,s*.68,s*.86,s);g.closePath();g.fill();
  g.fillStyle='#fff';g.font='900 '+Math.round(s*.2)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(num,s*.5,s*.84);
  g.fillStyle='#f1c7a1';g.fillRect(s*.44,s*.56,s*.12,s*.1);
  g.fillStyle='rgba(0,0,0,.15)';g.fillRect(s*.44,s*.6,s*.12,s*.04);
  g.fillStyle='#f6d0ad';g.beginPath();g.ellipse(s*.5,s*.42,s*.17,s*.19,0,0,7);g.fill();
  g.beginPath();g.ellipse(s*.33,s*.44,s*.04,s*.05,0,0,7);g.ellipse(s*.67,s*.44,s*.04,s*.05,0,0,7);g.fill();
  g.fillStyle=hair;g.beginPath();g.ellipse(s*.5,s*.3,s*.19,s*.12,0,Math.PI,0);g.quadraticCurveTo(s*.66,s*.3,s*.6,s*.28);g.quadraticCurveTo(s*.45,s*.34,s*.32,s*.32);g.closePath();g.fill();
  g.fillStyle='#2b1a10';g.beginPath();g.arc(s*.43,s*.43,s*.022,0,7);g.arc(s*.57,s*.43,s*.022,0,7);g.fill();
  g.strokeStyle='#a0523d';g.lineWidth=s*.014;g.beginPath();g.arc(s*.5,s*.48,s*.06,.2,Math.PI-.2);g.stroke();
  g.fillStyle='rgba(255,120,120,.25)';g.beginPath();g.arc(s*.39,s*.49,s*.03,0,7);g.arc(s*.61,s*.49,s*.03,0,7);g.fill();
  g.restore();
  // lopta
  drawBallIcon(g,s*.8,s*.8,s*.13,0);
  return c}
function drawBallIcon(g,x,y,r,rot){g.save();g.translate(x,y);
  const gr=g.createRadialGradient(-r*.35,-r*.35,r*.1,0,0,r);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#c9ccd3');g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,7);g.fill();
  g.clip();g.rotate(rot||0);g.fillStyle='#1c1f26';
  const pent=(cx,cy,rr)=>{g.beginPath();for(let i=0;i<5;i++){const a=i*1.2566-1.5708;g.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}g.closePath();g.fill()};
  pent(0,0,r*.36);for(let i=0;i<5;i++){const a=i*1.2566-1.5708;pent(Math.cos(a)*r*.95,Math.sin(a)*r*.95,r*.3)}
  g.restore();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=Math.max(1,r*.06);g.beginPath();g.arc(x,y,r,0,7);g.stroke()}

// ikonky menu
function iconCanvas(kind,s){s=s||256;const c=mkCanvas(s,s),g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  const emo=(t,x,y,sz)=>{g.font=Math.round(sz)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.fillText(t,x,y)};
  if(kind==='match'){// dva dresy + lopta
    shirt(g,s*.3,s*.42,s*.36,'#c62828');shirt(g,s*.7,s*.42,s*.36,'#1565c0');drawBallIcon(g,s*.5,s*.76,s*.15,.4)}
  else if(kind==='pens'){// bránka a lopta
    g.strokeStyle='#fff';g.lineWidth=s*.04;g.lineJoin='round';g.beginPath();g.moveTo(s*.1,s*.66);g.lineTo(s*.1,s*.2);g.lineTo(s*.9,s*.2);g.lineTo(s*.9,s*.66);g.stroke();
    g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=s*.01;for(let i=1;i<10;i++){g.beginPath();g.moveTo(s*.1+i*s*.08,s*.2);g.lineTo(s*.1+i*s*.08,s*.66);g.stroke()}for(let i=1;i<6;i++){g.beginPath();g.moveTo(s*.1,s*.2+i*s*.08);g.lineTo(s*.9,s*.2+i*s*.08);g.stroke()}
    g.fillStyle='#fff';g.fillRect(s*.05,s*.66,s*.9,s*.015);drawBallIcon(g,s*.5,s*.8,s*.12,.2)}
  else if(kind==='cup'){g.drawImage(cupCanvas(2,s),0,0)}
  else if(kind==='cab'){g.drawImage(cupCanvas(0,s*.6),s*.0,s*.3);g.drawImage(cupCanvas(1,s*.6),s*.4,s*.3);g.drawImage(cupCanvas(2,s*.7),s*.15,s*.08)}
  else if(kind==='adPlay'){shirt(g,s*.5,s*.42,s*.5,'#ffd21f');drawBallIcon(g,s*.5,s*.8,s*.15,.4)}
  return c}
function shirt(g,x,y,w,col){g.save();g.translate(x,y);const h=w*.95;const gr=g.createLinearGradient(0,-h/2,0,h/2);gr.addColorStop(0,shade(col,.25));gr.addColorStop(1,shade(col,-.25));g.fillStyle=gr;
  g.beginPath();g.moveTo(-w*.2,-h*.5);g.quadraticCurveTo(0,-h*.38,w*.2,-h*.5);g.lineTo(w*.5,-h*.32);g.lineTo(w*.38,-h*.08);g.lineTo(w*.28,-h*.14);g.lineTo(w*.28,h*.5);g.lineTo(-w*.28,h*.5);g.lineTo(-w*.28,-h*.14);g.lineTo(-w*.38,-h*.08);g.lineTo(-w*.5,-h*.32);g.closePath();g.fill();
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=w*.025;g.stroke();g.fillStyle='rgba(255,255,255,.9)';g.font='900 '+Math.round(w*.36)+'px -apple-system,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(col==='#ffd21f'?'3':'7',0,h*.1);g.restore()}

/* ---------- hodnosti (Maťko) ---------- */
const RANKS=[[0,'Nováčik'],[8,'Hráč'],[20,'Strelec'],[40,'Kanonier'],[70,'Kapitán'],[110,'Hviezda'],[170,'Legenda']];
function rankOf(goals){let r=0;for(let i=0;i<RANKS.length;i++)if(goals>=RANKS[i][0])r=i;return r}
const CUPN=['Pohár Tatier','Pohár Dunaja','Zlatý pohár'];
const ROUNDN=['štvrťfinále','semifinále','finále'];
