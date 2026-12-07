'use strict';
/* ===== Hasiči na pomoc! – jadro: plátno, vstup, zvuk, hlas, ukladanie ===== */
const D=document,CV=D.getElementById('c'),X=CV.getContext('2d');
const TOUCH=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
const VH=720,GY=640,PI=Math.PI,TAU=PI*2;
let W=0,H=0,DPR=1,VW=1280,SC=1,OX=0,OY=0,T=0,S=null,SN='',FADE=1,FADEDIR=-1,NEXT=null;
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(a+Math.random()*(b-a+1)),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,pick=a=>a[Math.floor(Math.random()*a.length)],dist=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);
function srand(seed){let s=seed>>>0;return function(){s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}

let CACHE={};
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(window.devicePixelRatio||1,TOUCH?1.5:2);
  VW=H>W?1280:clamp(VH*W/H,960,1700);SC=Math.min(W/VW,H/VH);OX=(W-VW*SC)/2;OY=(H-VH*SC)/2;
  CV.width=Math.round(W*DPR);CV.height=Math.round(H*DPR);CV.style.width=W+'px';CV.style.height=H+'px';
  CACHE={};if(S&&S.resize)S.resize()}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,350));
/* vrstva = predkreslený obrázok vo virtuálnych súradniciach */
function layer(key,draw,w,h){const k=key+'|'+VW+'|'+SC;if(CACHE[k])return CACHE[k];w=w||VW;h=h||VH;const f=SC*DPR;
  const cv=D.createElement('canvas');cv.width=Math.max(1,Math.ceil(w*f));cv.height=Math.max(1,Math.ceil(h*f));const c=cv.getContext('2d');c.setTransform(f,0,0,f,0,0);draw(c,w,h);cv.vw=w;cv.vh=h;CACHE[k]=cv;return cv}
function blit(cv,x,y){X.drawImage(cv,x||0,y||0,cv.vw,cv.vh)}
function rr(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()}
function circ(c,x,y,r){c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU)}
function lg(c,x0,y0,x1,y1,stops){const g=c.createLinearGradient(x0,y0,x1,y1);for(let i=0;i<stops.length;i+=2)g.addColorStop(stops[i],stops[i+1]);return g}
function rg(c,x,y,r0,r1,stops){const g=c.createRadialGradient(x,y,r0,x,y,r1);for(let i=0;i<stops.length;i+=2)g.addColorStop(stops[i],stops[i+1]);return g}

/* ---------- ukladanie ---------- */
const SKEY='hasiciNaPomoc.v1';
function blank(){return{snd:1,matko:{st:[],rank:0},adamko:{st:[],rank:0}}}
let SAVE=blank();
try{const s=JSON.parse(localStorage.getItem(SKEY));if(s&&s.matko&&s.adamko)SAVE=s}catch(e){}
function store(){try{localStorage.setItem(SKEY,JSON.stringify(SAVE))}catch(e){}}
let WHO='matko';
const NAME={matko:'Maťko',adamko:'Adamko'};
const HELM={matko:'#d62b20',adamko:'#f2c215'};
const isA=()=>WHO==='adamko';

/* ---------- hlas ---------- */
let skV=null,sayTok=0,lastSayAt=-9;
function pickV(){try{const vs=speechSynthesis.getVoices();skV=vs.find(v=>/^sk/i.test(v.lang))||vs.find(v=>/^cs/i.test(v.lang))||null}catch(e){}}
try{pickV();speechSynthesis.onvoiceschanged=pickV}catch(e){}
function say(t,cb){const tok=++sayTok;let done=false;lastSayAt=T;const fin=()=>{if(done||tok!==sayTok)return;done=true;if(cb)cb()};
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='sk-SK';if(skV)u.voice=skV;u.rate=1;u.pitch=1.05;u.onend=()=>setTimeout(fin,200);speechSynthesis.speak(u)}catch(e){}
  if(cb)setTimeout(fin,1600+t.length*85)}
function speaking(){try{return speechSynthesis.speaking}catch(e){return false}}
function sayQ(t,gap){if(!speaking()&&T-lastSayAt>(gap||1.5))say(t)}
function hush(){sayTok++;try{speechSynthesis.cancel()}catch(e){}}
let primed=false;function prime(){if(primed)return;primed=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
const PRAISE=['Super!','Výborne!','Bravó!','Paráda!','Skvelé!','Si šikovný hasič!','Tak sa to robí!'];

/* ---------- zvuk ---------- */
let AC=null,OUT=null,NB=null;const LOOPS={};
function ac(){if(!AC){try{try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(_){}AC=new(window.AudioContext||window.webkitAudioContext)();OUT=AC.createGain();OUT.gain.value=SAVE.snd?.8:0;OUT.connect(AC.destination)}catch(e){}}
  if(AC&&AC.state==='suspended')AC.resume();return AC}
function setSnd(on){SAVE.snd=on?1:0;store();if(OUT)OUT.gain.value=on?.8:0}
function okA(){return AC&&AC.state==='running'}
function tone(f,d,type,vol,f2,delay){if(!okA())return;const a=AC,t=a.currentTime+(delay||0);const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol||.2,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(OUT);o.start(t);o.stop(t+d+.05)}
function nbuf(){if(!NB){NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const ch=NB.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1}return NB}
function noise(d,f,q,vol,f2,delay,type){if(!okA())return;try{const a=AC,t=a.currentTime+(delay||0),s=a.createBufferSource();s.buffer=nbuf();const fl=a.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);fl.Q.value=q||1;
  const g=a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(g);g.connect(OUT);s.start(t,Math.random());s.stop(t+d+.05)}catch(e){}}
/* trvalé slučky (voda, motor, siréna, vrtuľa, oheň) */
function loop(name,kind,f,q){if(LOOPS[name])return LOOPS[name];if(!okA())return null;const a=AC;let src,fl,g=a.createGain();g.gain.value=0;
  try{if(kind==='noise'){src=a.createBufferSource();src.buffer=nbuf();src.loop=true;fl=a.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q||1;src.connect(fl);fl.connect(g)}
    else{src=a.createOscillator();src.type=kind;src.frequency.value=f;fl=a.createBiquadFilter();fl.type='lowpass';fl.frequency.value=q||2000;src.connect(fl);fl.connect(g)}
    g.connect(OUT);src.start()}catch(e){return null}
  const L={src,fl,g,v:0,set(v){if(Math.abs(v-this.v)<.004)return;this.v=v;try{g.gain.setTargetAtTime(v,a.currentTime,.06)}catch(e){}},
    freq(fr){try{(kind==='noise'?fl.frequency:src.frequency).setTargetAtTime(fr,a.currentTime,.03)}catch(e){}},filt(fr){try{fl.frequency.setTargetAtTime(fr,a.currentTime,.05)}catch(e){}}};
  LOOPS[name]=L;return L}
function lset(name,v,fr,kind,f,q){const L=loop(name,kind,f,q);if(!L)return;L.set(v);if(fr)L.freq(fr)}
function quiet(){for(const k in LOOPS)LOOPS[k].set(0)}
const SFX={
  tap(){tone(760,.07,'sine',.15,980)},
  horn(){tone(330,.45,'square',.07);tone(415,.45,'square',.07);tone(165,.45,'sawtooth',.05)},
  bump(){noise(.3,260,1,.5,90);tone(110,.25,'sine',.3,50)},
  screech(){noise(.6,2600,6,.18,1800)},
  sizzle(){noise(.8,3500,.8,.3,900);noise(.4,1200,1,.15,400,.2)},
  whoosh(){noise(.7,500,.7,.45,1600);tone(90,.6,'sawtooth',.08,180)},
  splash(){noise(.35,1500,.8,.25,500)},
  meow(){tone(620,.5,'sawtooth',.06,980);tone(640,.55,'sine',.12,1050);tone(980,.3,'sine',.07,560,.35)},
  happyMeow(){tone(800,.25,'sine',.12,1200);tone(1200,.3,'sine',.1,900,.22)},
  zap(){noise(.25,4000,2,.35,6000);tone(1800,.12,'square',.06,600);tone(2400,.12,'square',.05,900,.08)},
  crunch(){noise(.18,700,1.5,.35,300);tone(140,.12,'square',.05,90)},
  clank(){tone(240,.6,'triangle',.18,200);noise(.3,1800,3,.2,900)},
  pop(){tone(500,.12,'sine',.18,1100)},
  star(){[1047,1319,1568,2093].forEach((f,i)=>tone(f,.25,'triangle',.13,0,i*.07))},
  wrong(){tone(220,.3,'triangle',.18,160);tone(180,.35,'triangle',.14,120,.15)},
  ok(){tone(660,.15,'triangle',.16,0);tone(990,.25,'triangle',.16,0,.12)},
  fanfare(){[523,659,784,1047,784,1047].forEach((f,i)=>{tone(f,.28,'triangle',.14,0,i*.13);tone(f/2,.28,'sine',.08,0,i*.13)})},
  cheer(){for(let i=0;i<6;i++)noise(.5,1200+i*300,2,.12,1600+i*200,i*.06);[880,1100,1320].forEach((f,i)=>tone(f,.2,'sine',.06,f*1.2,.2+i*.1))},
  bell(){for(let i=0;i<8;i++)tone(1250,.09,'square',.07,1150,i*.11)},
  fill(){noise(.6,600,1,.3,250)},
  drop(){noise(1,900,.6,.45,250)},
  door(){noise(.5,180,1,.4,90);tone(70,.5,'square',.06,40)},
  rank(){[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,.35,'triangle',.14,0,i*.1))}
};

/* ---------- vstup ---------- */
let BTN=[],HOLD={};const PTRS={};
function toV(e){return{x:(e.clientX-OX)/SC,y:(e.clientY-OY)/SC}}
CV.addEventListener('pointerdown',e=>{e.preventDefault();ac();prime();const p=toV(e);
  try{CV.setPointerCapture(e.pointerId)}catch(_){}
  for(let i=BTN.length-1;i>=0;i--){const b=BTN[i];if(dist(p.x,p.y,b.x,b.y)<b.r+12){PTRS[e.pointerId]={b};if(b.hold)HOLD[b.hold]=true;else SFX.tap();if(b.cb)b.cb();return}}
  PTRS[e.pointerId]={s:1};if(S&&S.down&&!FADEDIR)S.down(p,e.pointerId)},{passive:false});
CV.addEventListener('pointermove',e=>{const q=PTRS[e.pointerId];if(q&&q.s&&S&&S.move)S.move(toV(e),e.pointerId)});
function pend(e){const q=PTRS[e.pointerId];if(!q)return;delete PTRS[e.pointerId];if(q.b){if(q.b.hold)HOLD[q.b.hold]=false}else if(S&&S.up)S.up(toV(e),e.pointerId)}
CV.addEventListener('pointerup',pend);CV.addEventListener('pointercancel',pend);
D.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
D.addEventListener('gesturestart',e=>e.preventDefault());
D.addEventListener('visibilitychange',()=>{if(D.hidden){quiet();hush()}});
function btn(x,y,r,icon,cb,o){o=o||{};BTN.push({x,y,r,cb,hold:o.hold});drawBtn(X,x,y,r,icon,o)}

/* ---------- scény ---------- */
const SCN={};
function go(name,arg){if(FADEDIR===1)return;NEXT=[name,arg];FADEDIR=1}
function enter(name,arg){quiet();for(const k in HOLD)HOLD[k]=false;for(const k in PTRS)delete PTRS[k];CACHE={};S=SCN[name];SN=name;if(S.enter)S.enter(arg)}

let last=0;
function frame(ts){requestAnimationFrame(frame);let dt=(ts-last)/1000;last=ts;if(!(dt>0))dt=.016;dt=Math.min(dt,.05);T+=dt;
  try{
    if(FADEDIR===1){FADE+=dt*3.2;if(FADE>=1){FADE=1;FADEDIR=-1;const n=NEXT;NEXT=null;enter(n[0],n[1])}}
    else if(FADEDIR===-1){FADE-=dt*2.6;if(FADE<=0){FADE=0;FADEDIR=0}}
    if(S&&S.update)S.update(dt);
    X.setTransform(1,0,0,1,0,0);X.fillStyle='#0d1118';X.fillRect(0,0,CV.width,CV.height);
    const k=SC*DPR;X.setTransform(k,0,0,k,OX*DPR,OY*DPR);
    X.save();X.beginPath();X.rect(0,0,VW,VH);X.clip();
    BTN=[];X.globalAlpha=1;X.globalCompositeOperation='source-over';
    if(S&&S.draw)S.draw();
    if(FADE>0){X.globalAlpha=1;X.globalCompositeOperation='source-over';X.fillStyle='rgba(10,12,18,'+FADE+')';X.fillRect(0,0,VW,VH)}
    X.restore();
  }catch(err){if(!frame.err){frame.err=1;console.error(err)}X.restore&&X.restore()}
}
