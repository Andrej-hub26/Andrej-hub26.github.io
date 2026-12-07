'use strict';
/* ===== Zlatý pohár – obrazovky, priebeh hry, hlavná slučka ===== */
let SCN='demo',PAUSED=false,FLOW=null;// FLOW: {kind:'match'|'pens'|'cup', cup, opp, lvl}
const SCRS=['who','menu','teams','cups','vs','res','pause','cab'];
function show(id){for(const s of SCRS)$(s).classList.toggle('on',s===id);$('rot').classList.toggle('need',id==null&&(SCN==='match'||SCN==='pens'))}
function tap(el,fn){el.addEventListener('click',e=>{e.preventDefault();prime();SFX.tap();fn(e)})}

/* ---------- výber hráča ---------- */
$('avM').src=avatarCanvas('7','#c62828','#4a2c17',300).toDataURL();$('avA').src=avatarCanvas('3','#ffd21f','#d9b26b',300).toDataURL();
for(const im of[$('avM'),$('avA')]){im.style.width='86%';im.style.height='auto'}
tap($('pickM'),()=>{WHO='matko';say('Ahoj Maťko! Vyber si, čo budeme hrať.',2);openMenu()});
tap($('pickA'),()=>{WHO='adamko';say('Ahoj Adamko! Poďme hrať futbal!',2);openMenu()});
let hiSaid=false;$('who').addEventListener('touchstart',()=>{prime();if(!hiSaid){hiSaid=true;setTimeout(()=>{if($('who').classList.contains('on')&&!speaking())say('Kto ide hrať? Maťko, alebo Adamko?',1)},120)}},{passive:true});
document.querySelectorAll('[data-go]').forEach(b=>tap(b,()=>{const t=b.getAttribute('data-go');if(t==='who')show('who');else if(t==='menu')openMenu()}));

/* ---------- menu ---------- */
function tile(icon,label,fn,voice){const d=document.createElement('div');d.className='card tile';const im=document.createElement('img');im.src=iconCanvas(icon,256).toDataURL();d.appendChild(im);
  tap(d,()=>{if(voice)say(voice,1);fn()});return d}
function openMenu(){goDemo();const row=$('menuRow');row.innerHTML='';
  if(KID()){row.appendChild(tile('adPlay','',()=>openTeams('kidmatch'),'Hráme zápas!'));row.appendChild(tile('pens','',()=>openTeams('kidpens'),'Penalty!'));row.appendChild(tile('cab','',openCab,'Tvoje poháre!'));$('rank').style.display='none'}
  else{row.appendChild(tile('match','',()=>openTeams('match'),'Zápas!'));row.appendChild(tile('pens','',()=>openTeams('pens'),'Penalty!'));row.appendChild(tile('cup','',openCups,'Turnaj o pohár!'));row.appendChild(tile('cab','',openCab,'Vitrína s pohármi.'));
    const r=rankOf(SAVE.matko.goals);$('rank').style.display='block';$('rank').textContent='⭐'.repeat(r+1)}
  show('menu')}

/* ---------- výber tímu ---------- */
let teamNext=null;
function openTeams(next){teamNext=next;const row=$('teamRow');row.innerHTML='';const me=ME();
  TEAMS.forEach((t,i)=>{const d=document.createElement('div');d.className='card crest'+(me.team===i?' sel':'');const im=document.createElement('img');im.src=crestURL(i);d.appendChild(im);
    tap(d,()=>{me.team=i;store();row.querySelectorAll('.crest').forEach(c=>c.classList.remove('sel'));d.classList.add('sel');say(t.n+'!',1)});row.appendChild(d)});
  show('teams');say(KID()?'Vyber si zvieratko!':'Vyber si svoj tím!',1)}
tap($('teamOk'),()=>{const n=teamNext;const me=ME();
  if(n==='kidmatch'){startMatch({a:me.team,b:randOpp(me.team),kid:true,atm:Math.random()<.5?0:1})}
  else if(n==='kidpens'){startPens({a:me.team,b:randOpp(me.team),kid:true,atm:0})}
  else if(n==='match'){const lvl=Math.min(2.5,.6+SAVE.matko.cupWins.filter(x=>x>0).length*.8);FLOW={kind:'match',opp:randOpp(me.team),lvl,atm:Math.floor(Math.random()*(1+Math.min(2,SAVE.matko.cupWins.filter(x=>x>0).length)))};openVs()}
  else if(n==='pens'){FLOW={kind:'pens',opp:randOpp(me.team),lvl:Math.min(2,SAVE.matko.wins*.15),atm:0};openVs()}});
function randOpp(me){let b;do{b=Math.floor(Math.random()*TEAMS.length)}while(b===me);return b}

/* ---------- poháre ---------- */
function cupOpps(c){const me=SAVE.matko.team;const others=TEAMS.map((_,i)=>i).filter(i=>i!==me);let s=c*7+3+SAVE.matko.cupWins[c]*5;const out=[];for(let k=0;k<3;k++){s=(s*31+17)%others.length;let o=others[s];while(out.indexOf(o)>=0)o=others[(others.indexOf(o)+1)%others.length];out.push(o)}return out}
function cupUnlocked(c){return c===0||SAVE.matko.cupWins[c-1]>0}
function openCups(){const row=$('cupRow');row.innerHTML='';
  for(let c=0;c<3;c++){const d=document.createElement('div');d.className='card big';const un=cupUnlocked(c);const im=document.createElement('img');im.src=cupCanvas(c,256,!un).toDataURL();im.style.width='80%';d.appendChild(im);
    const dots=document.createElement('div');dots.className='dots';for(let r=0;r<3;r++){const i=document.createElement('i');if(r<SAVE.matko.cupRound[c])i.className='ok';dots.appendChild(i)}d.appendChild(dots);
    if(SAVE.matko.cupWins[c]>0){const w=document.createElement('div');w.className='lb';w.textContent='🏆×'+SAVE.matko.cupWins[c];d.appendChild(w)}
    d.style.background=['linear-gradient(160deg,rgba(120,190,255,.35),rgba(255,255,255,.05))','linear-gradient(160deg,rgba(255,150,80,.35),rgba(255,255,255,.05))','linear-gradient(160deg,rgba(60,70,140,.55),rgba(255,255,255,.05))'][c];
    tap(d,()=>{if(!un){say('Tento pohár sa odomkne, keď vyhráš '+CUPN[c-1]+'.',1);SFX.lose();return}
      const r=SAVE.matko.cupRound[c];const opps=cupOpps(c);FLOW={kind:'cup',cup:c,round:r,opp:opps[r],lvl:Math.min(4,c*1.1+r*.45+Math.min(1,SAVE.matko.cupWins[c]*.3)),atm:c};
      say(CUPN[c]+'. '+ROUNDN[r][0].toUpperCase()+ROUNDN[r].slice(1)+'!',2);openVs()});row.appendChild(d)}
  show('cups')}

/* ---------- pred zápasom ---------- */
function openVs(){const me=ME();$('vsA').src=crestURL(me.team);$('vsB').src=crestURL(FLOW.opp);
  const dots=$('vsDots');dots.innerHTML='';$('vsTitle').innerHTML='';
  if(FLOW.kind==='cup'){const im=document.createElement('img');im.src=cupCanvas(FLOW.cup,128).toDataURL();im.style.width='min(14vmin,90px)';$('vsTitle').appendChild(im);
    for(let r=0;r<3;r++){const i=document.createElement('i');if(r<FLOW.round)i.className='ok';if(r===FLOW.round)i.style.borderColor='#ffd75a';dots.appendChild(i)}}
  else if(FLOW.kind==='pens'){const im=document.createElement('img');im.src=iconCanvas('pens',128).toDataURL();im.style.width='min(14vmin,90px)';$('vsTitle').appendChild(im)}
  show('vs');setTimeout(()=>sayQ(TEAMS[me.team].n+' proti '+TEAMS[FLOW.opp].n+'!'),600)}
tap($('vsGo'),()=>{const me=ME();
  if(FLOW.kind==='pens')startPens({a:me.team,b:FLOW.opp,lvl:FLOW.lvl,atm:FLOW.atm,onEnd:pensDone});
  else startMatch({a:me.team,b:FLOW.opp,lvl:FLOW.lvl,atm:FLOW.atm,dur:FLOW.kind==='cup'&&FLOW.round===2?200:170})});

/* ---------- spustenie ---------- */
function startMatch(o){hush();resetInput();PARTS=[];setAtm(o.atm||0);o.onEnd=matchDone;newMatch(o);SCN='match';PAUSED=false;show(null);crowdOn(true);
  if(o.kid)say('Bež k lopte a daj gól! Ťukni, kam má Adamko bežať.',2);else say(TEAMS[o.a].n+' proti '+TEAMS[o.b].n+'. Začíname! Ľavou rukou behaj, vpravo je prihrávka a strela.',2)}
function startPens(o){hush();resetInput();PARTS=[];newPens(o);SCN='pens';PAUSED=false;show(null);crowdOn(true)}
function goDemo(){if(SCN!=='demo'){SCN='demo';PN=null;crowdOn(false);restartDemo()}else if(!M)restartDemo();show(null)}

/* ---------- koniec zápasu ---------- */
function matchDone(m){const a=m.teams[0].score,b=m.teams[1].score;crowdOn(false);
  if(m.kid){SAVE.adamko.cups++;store();showRes(a,b,'🏆',[['🔁',()=>startMatch({a:m.a,b:randOpp(m.a),kid:true,atm:Math.random()<.5?0:1})],['🏠',openMenu]]);confetti(200);SFX.fanfare();say('Adamko vyhral pohár! Si šampión!',3);return}
  if(FLOW&&FLOW.kind==='cup'&&a===b){say('Remíza! Rozhodnú penalty!',3);setTimeout(()=>startPens({a:m.a,b:m.b,lvl:FLOW.lvl,atm:FLOW.atm,onEnd:(w,ga,gb)=>cupResult(w===0,a+':'+b+'  ('+ga+':'+gb+')')}),1800);return}
  if(FLOW&&FLOW.kind==='cup'){cupResult(a>b,a+':'+b);return}
  if(a>b){SAVE.matko.wins++;store();confetti(150);SFX.fanfare()}else if(a<b)SFX.lose();
  showRes(a,b,a>b?'🏆':a<b?'💪':'🤝',[['🔁',()=>{FLOW.opp=randOpp(m.a);openVs()}],['🏠',openMenu]])}
function cupResult(won,scoreTxt){const c=FLOW.cup,me=SAVE.matko;
  if(won){me.wins++;me.cupRound[c]++;
    if(me.cupRound[c]>=3){me.cupRound[c]=0;me.cupWins[c]++;store();
      showRes(0,0,'',[['🏠',openMenu],['🏆',openCups]],scoreTxt,c);confetti(260);SFX.fanfare();setTimeout(SFX.cheer,600);
      say('Víťaz! Získal si '+CUPN[c]+'! Gratulujem, Maťko!'+(c<2&&me.cupWins[c]===1?' Odomkol sa '+CUPN[c+1]+'!':''),3);return}
    store();confetti(150);SFX.fanfare();say(pick(['Postupuješ! Ďalej ide '+ROUNDN[me.cupRound[c]]+'!','Výhra! Čaká nás '+ROUNDN[me.cupRound[c]]+'!']),3);
    showRes(0,0,'⭐',[['▶',()=>{const opps=cupOpps(c),r=me.cupRound[c];FLOW={kind:'cup',cup:c,round:r,opp:opps[r],lvl:Math.min(4,c*1.1+r*.45+Math.min(1,me.cupWins[c]*.3)),atm:c};openVs()}],['🏠',openMenu]],scoreTxt)}
  else{store();SFX.lose();say('Tentoraz to nevyšlo. Skús to znova, určite to dáš!',3);showRes(0,0,'💪',[['🔁',openVs],['🏠',openMenu]],scoreTxt)}}
function pensDone(w,ga,gb){crowdOn(false);if(w===0){SAVE.matko.wins++;SAVE.matko.pens++;store();confetti(150);SFX.fanfare();say('Vyhral si penalty! Bravó!',3)}else{SFX.lose();say('Súper vyhral penalty. Skús znova!',3)}
  showRes(ga,gb,w===0?'🏆':'💪',[['🔁',()=>{FLOW.opp=randOpp(ME().team);openVs()}],['🏠',openMenu]])}
function showRes(a,b,top,btns,scoreTxt,cup){SCN='demo';PN=null;M=null;restartDemo();
  $('resTop').innerHTML='';if(cup!=null){const im=document.createElement('img');im.src=cupCanvas(cup,256).toDataURL();im.style.width='min(34vmin,240px)';im.className='pulse';$('resTop').appendChild(im)}else $('resTop').textContent=top;
  $('resA').src=crestURL(ME().team);$('resB').src=crestURL(FLOW&&!KID()?FLOW.opp:randOpp(ME().team));$('resS').textContent=scoreTxt||(a+':'+b);$('resS').style.fontSize=(scoreTxt&&scoreTxt.length>5)?'min(9vmin,70px)':'';
  const row=$('resBtns');row.innerHTML='';for(const[ic,fn]of btns){const d=document.createElement('div');d.className='card tile';d.style.width=d.style.height='min(20vmin,150px)';d.innerHTML='<div style="font-size:min(11vmin,80px)">'+ic+'</div>';tap(d,fn);row.appendChild(d)}
  show('res')}

/* ---------- vitrína ---------- */
function openCab(){const sh=$('shelf');sh.innerHTML='';
  if(KID()){const n=SAVE.adamko.cups;if(!n){const im=document.createElement('img');im.src=cupCanvas(3,256,true).toDataURL();sh.appendChild(im)}for(let i=0;i<Math.min(n,30);i++){const im=document.createElement('img');im.src=cupCanvas(3,160).toDataURL();sh.appendChild(im)}
    const c=document.createElement('div');c.className='count';c.style.width='100%';c.style.textAlign='center';c.textContent='⚽ '+SAVE.adamko.goals;sh.appendChild(c);say(n?'Máš '+numw(n)+' '+(n===1?'pohár':n<5?'poháre':'pohárov')+'!':'Zatiaľ žiadny pohár. Poď hrať!',2)}
  else{const me=SAVE.matko;for(let c=0;c<3;c++){const d=document.createElement('div');d.style.textAlign='center';const im=document.createElement('img');im.src=cupCanvas(c,256,!me.cupWins[c]).toDataURL();im.style.width='min(26vmin,200px)';im.style.height='min(26vmin,200px)';d.appendChild(im);const t=document.createElement('div');t.className='count';t.textContent='×'+me.cupWins[c];d.appendChild(t);sh.appendChild(d)}
    const r=rankOf(me.goals);const c2=document.createElement('div');c2.className='count';c2.style.width='100%';c2.style.textAlign='center';c2.style.marginTop='2vmin';c2.textContent='⭐'.repeat(r+1)+'   ⚽ '+me.goals;sh.appendChild(c2);
    say('Tvoja hodnosť: '+RANKS[r][1]+'. Strelil si '+me.goals+' gólov.',2)}
  show('cab')}

/* ---------- pauza ---------- */
function doPause(){PAUSED=true;show('pause');hush()}
tap($('pCont'),()=>{PAUSED=false;resetInput();show(null)});
tap($('pQuit'),()=>{PAUSED=false;M=null;PN=null;crowdOn(false);hush();openMenu()});

/* ---------- dotyky na plátne ---------- */
function onStart(id,x,y){prime();if(SCN==='match'&&M&&!PAUSED){tStart(id,x,y);if(IN.btn.pause.hit){IN.btn.pause.hit=false;doPause()}}
  else if(SCN==='pens'&&PN&&!PAUSED){const G=btnGeo();if(hyp(x-G.pause.x,y-G.pause.y)<G.pause.r*1.4){doPause();return}pensTouchStart(x,y)}}
function onMove(id,x,y){if(SCN==='match')tMove(id,x,y);else if(SCN==='pens')pensTouchMove(x,y)}
function onEnd(id){if(SCN==='match')tEnd(id);else if(SCN==='pens')pensTouchEnd()}
cv.addEventListener('touchstart',e=>{e.preventDefault();for(const t of Array.from(e.changedTouches))onStart(t.identifier,t.clientX,t.clientY)},{passive:false});
cv.addEventListener('touchmove',e=>{e.preventDefault();for(const t of Array.from(e.changedTouches))onMove(t.identifier,t.clientX,t.clientY)},{passive:false});
cv.addEventListener('touchend',e=>{e.preventDefault();for(const t of Array.from(e.changedTouches))onEnd(t.identifier)},{passive:false});
cv.addEventListener('touchcancel',e=>{for(const t of Array.from(e.changedTouches))onEnd(t.identifier)});
let mDown=false;
cv.addEventListener('mousedown',e=>{mDown=true;onStart('m',e.clientX,e.clientY)});
window.addEventListener('mousemove',e=>{if(mDown)onMove('m',e.clientX,e.clientY)});
window.addEventListener('mouseup',()=>{if(mDown){mDown=false;onEnd('m')}});
window.addEventListener('keydown',e=>{IN.keys[e.key]=true;if(SCN!=='match'||!M)return;if(e.key==='x'&&!e.repeat)IN.btn.pass.hit=true;if(e.key==='c'&&!e.repeat){IN.btn.shoot.hit=true;IN.btn.shoot.down=true}});
window.addEventListener('keyup',e=>{IN.keys[e.key]=false;if(e.key==='c'){IN.btn.shoot.down=false;IN.btn.shoot.up=true}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();if((SCN==='match'||SCN==='pens')&&!PAUSED)doPause()}});
document.addEventListener('gesturestart',e=>e.preventDefault());

/* ---------- hlavná slučka ---------- */
let last=performance.now();
function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>.05)dt=.05;if(dt<=0)return;T+=dt;
  try{
    if(SCN==='pens'&&PN){if(!PAUSED)pensUpdate(dt);pensRender(PAUSED?0:dt)}
    else if(M){if(!PAUSED){// pevný krok fyziky
        let s=dt;while(s>0){const h=Math.min(s,1/60);matchUpdate(h);s-=h}}
      matchRender(PAUSED?0:dt)}
    else{g.fillStyle='#0c1a10';g.fillRect(0,0,W,H)}
  }catch(err){console.error(err)}}

/* ---------- štart ---------- */
function makeIcon(){const s=512;cv.width=cv.height=s;cv.style.width=cv.style.height=s+'px';g.setTransform(1,0,0,1,0,0);
  const bg=g.createLinearGradient(0,0,0,s);bg.addColorStop(0,'#1d5f2a');bg.addColorStop(1,'#0c2a13');g.fillStyle=bg;g.fillRect(0,0,s,s);
  for(let i=0;i<8;i++){g.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.06)';g.fillRect(i*64,0,64,s)}
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=6;g.beginPath();g.arc(s/2,s*1.02,s*.36,Math.PI,0);g.stroke();
  const gl=g.createRadialGradient(s/2,s*.4,10,s/2,s*.4,s*.45);gl.addColorStop(0,'rgba(255,230,120,.55)');gl.addColorStop(1,'rgba(255,230,120,0)');g.fillStyle=gl;g.fillRect(0,0,s,s);
  g.drawImage(cupCanvas(2,380),s*.13,s*.02);drawBallIcon(g,s*.72,s*.76,s*.15,.3);
  for(let i=0;i<14;i++){g.fillStyle=pick(['#ffd54f','#fff','#ef5350','#42a5f5']);g.save();g.translate(rnd(20,s-20),rnd(20,s*.45));g.rotate(rnd(0,3));g.fillRect(-6,-3,12,6);g.restore()}}
if(location.hash==='#icon'){makeIcon()}
else{resize();restartDemo();show('who');requestAnimationFrame(frame)}
// testovací háčik
window.__T={get M(){return M},get PN(){return PN},IN,startMatch,startPens,openMenu,show,SAVE,setWho:w=>{WHO=w},step:(n,dt)=>{for(let i=0;i<n;i++){T+=dt||1/60;if(SCN==='pens'&&PN)pensUpdate(dt||1/60);else if(M)matchUpdate(dt||1/60)}}};
