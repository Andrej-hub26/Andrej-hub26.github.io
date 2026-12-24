'use strict';
/* ===== Biely štít – úlohy bez konca, vrcholy, dielňa, obrazovky, vstup a hlavná slučka ===== */
(function () {
  var T = THREE, W = Z.W, R = Z.R, F = Z.F, C = Z.C, A = Z.A, FX = Z.FX, $ = function (i) { return document.getElementById(i); };
  var renderer, scene, cam, cv = $('c'), mode = 'boot', paused = false, cur = null, last = 0;

  /* ---------- ikony ---------- */
  function S(b, vb) { return '<svg viewBox="' + (vb || '0 0 64 64') + '" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' + b + '</svg>'; }
  var fl = '<path d="M32 6v52M9 19l46 26M9 45l46-26M32 16l-7-6M32 16l7-6M32 48l-7 6M32 48l7 6M18 24l-9 1M18 24l-3-9M46 40l9-1M46 40l3 9M18 40l-9-1M18 40l-3 9M46 24l9 1M46 24l3-9"/>';
  var I = Z.IC = {
    flake: S(fl), l: S('<path d="M40 12L20 32l20 20"/>'), r: S('<path d="M24 12l20 20-20 20"/>'), jump: S('<path d="M32 50V14M16 28l16-16 16 16"/>'), back: S('<path d="M40 12L20 32l20 20"/>'), pause: S('<path d="M22 14v36M42 14v36" stroke-width="9"/>'), play: S('<path d="M20 12l32 20-32 20z" fill="currentColor"/>'), again: S('<path d="M50 32a18 18 0 1 1-6-13M46 8v12H34"/>'), home: S('<path d="M10 32L32 12l22 20M16 28v24h32V28"/>'),
    sane: S('<path d="M8 30h42M14 30v14M42 30v14M6 46h42c8 0 10-6 8-12"/>'), lyze: S('<path d="M8 54L46 10c3-3 8 0 6 4M20 56L56 16"/><circle cx="20" cy="18" r="6"/>'), preteky: S('<path d="M14 58V8M14 10h36v24H14M26 10v24M38 10v24M14 22h36"/>'), zachrana: S('<path d="M32 54C10 40 8 26 16 18c6-6 13-2 16 4 3-6 10-10 16-4 8 8 6 22-16 36z" fill="currentColor"/>'), darceky: S('<path d="M10 26h44v30H10zM6 16h52v10H6zM32 16v40M32 16c-14 0-16-12-8-12 6 0 8 12 8 12s2-12 8-12c8 0 6 12-8 12"/>'), slalom: S('<path d="M14 8v26M50 26v26" stroke="#ff5a4a"/><path d="M14 10h12v10H14M50 28H38v10h12" stroke="#ff5a4a"/><path d="M34 6c-26 14 24 26-4 52" stroke-dasharray="5 9"/>'), lavina: S('<path d="M4 54L26 14l10 16 6-8 18 32z"/><circle cx="20" cy="46" r="5" fill="currentColor"/><circle cx="34" cy="44" r="7" fill="currentColor"/><circle cx="47" cy="48" r="4" fill="currentColor"/>'), triky: S('<path d="M50 32a18 18 0 1 1-8-15"/><path d="M44 6v12H32"/><path d="M32 24l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="currentColor" stroke-width="2"/>'), bitka: S('<circle cx="24" cy="38" r="15" fill="currentColor"/><path d="M42 24l10-10M46 34h12M32 16V6"/>'), obrana: S('<path d="M8 56V26h10v8h8v-8h12v8h8v-8h10v30zM32 18V4l14 5-14 5"/>'), obor: S('<path d="M14 58V34c0-14 8-24 18-24s18 10 18 24v24M8 20l8 6M56 20l-8 6M22 46h20"/><circle cx="25" cy="30" r="3" fill="currentColor"/><circle cx="39" cy="30" r="3" fill="currentColor"/>'), nekonecno: S('<path d="M20 20c-16 0-16 24 0 24 12 0 12-24 24-24 16 0 16 24 0 24-12 0-12-24-24-24z"/>'), prezitie: S('<circle cx="32" cy="22" r="14" fill="currentColor"/><path d="M20 48c-10 0-10 12 0 12 7 0 17-12 24-12 10 0 10 12 0 12-7 0-17-12-24-12z" stroke-width="4"/>'),
    shop: S('<path d="M8 22l6-12h36l6 12M12 22v32h40V22M8 22h48M26 54V36h12v18"/>'), speed: S('<path d="M8 44a24 24 0 1 1 48 0M32 44l12-16"/>'), grip: S('<path d="M12 10c30 10-10 30 40 44M26 8c26 10-6 28 30 34"/>'), jumpU: S('<path d="M6 54c20 0 34-4 44-30M50 24l-12 2M50 24l4 12M12 34l8-8M20 42l8-8"/>'), snow: S('<circle cx="22" cy="42" r="11" fill="currentColor"/><circle cx="44" cy="44" r="9" fill="currentColor"/><circle cx="33" cy="24" r="9" fill="currentColor"/>'), jacket: S('<path d="M22 8l-14 10 6 12 6-3v29h24V27l6 3 6-12L42 8c-4 6-16 6-20 0z"/>'), lock: S('<path d="M14 30h36v26H14zM22 30V20a10 10 0 0 1 20 0v10"/>'), who: S('<circle cx="32" cy="20" r="11"/><path d="M10 56c2-16 12-20 22-20s20 4 22 20"/>'), tilt: S('<rect x="10" y="20" width="44" height="26" rx="5" transform="rotate(-14 32 32)"/><path d="M6 14c4-6 8-8 14-9M58 50c-4 6-8 8-14 9"/>'), music: S('<path d="M22 48V12l28-6v36"/><circle cx="15" cy="48" r="7" fill="currentColor"/><circle cx="43" cy="42" r="7" fill="currentColor"/>'), crown: S('<path d="M8 50h48l4-32-15 12L32 10 19 30 4 18z" fill="currentColor"/>'), medal: S('<circle cx="32" cy="40" r="17" fill="currentColor"/><path d="M22 24L14 4h12l6 14 6-14h12l-8 20"/>'), gula: S('<circle cx="32" cy="32" r="20" fill="currentColor"/>'), turbo: S('<path d="M36 4L14 36h16l-4 24 24-34H34z" fill="currentColor"/>'), stit: S('<path d="M32 6l22 8c0 22-6 36-22 44C16 50 10 36 10 14z" fill="currentColor"/>'), day: S('<path d="M10 14h44v42H10zM10 26h44M22 6v12M42 6v12"/><path d="M32 32l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="currentColor" stroke-width="1"/>'), speak: S('<path d="M8 24h10l14-12v40L18 40H8zM42 22c6 6 6 14 0 20M50 14c10 10 10 26 0 36"/>')
  };
  var LK = ['jacket', 'board', 'sled'], LI = { jacket: I.jacket, board: I.lyze, sled: I.sane };

  /* ---------- vrcholy bez konca ---------- */
  var ADJ = ['Biely', 'Vlčí', 'Ľadový', 'Strieborný', 'Orlí', 'Medvedí', 'Hromový', 'Tichý', 'Zlatý', 'Divoký', 'Snežný', 'Modrý', 'Rysí', 'Hviezdny', 'Mesačný', 'Kamenný', 'Búrkový', 'Kryštálový', 'Dračí', 'Zakliaty', 'Kráľovský', 'Polárny', 'Čierny', 'Víchrový'], NOU = ['štít', 'hrebeň', 'vrch', 'zub', 'roh', 'ľadovec', 'chrbát', 'strážca', 'obor', 'končiar'];
  Z.peak = function (n) {
    if (n === 1) return { n: 1, name: 'Biely štít', bio: 'les', tod: { den: 3, rano: 1 }, w: { jasno: 1 }, boss: 'preteky' };
    var r = Z.rng(Z.hash(n, 4242)), prev = Z.peakBio(n - 1), b; do { b = r.pick(W.BIOS); } while (b === prev); var t1 = r.pick(W.TODS), t = {}, w = { jasno: 3, sneh: 1.6 }; t[t1] = 3; t[r.pick(W.TODS)] = 1; if (n > 2) { w.hmla = .5 + r() * .6; w.fujavica = r() * 1.2; }
    return { n: n, name: ADJ[(n * 7 + r.int(0, 2)) % ADJ.length] + ' ' + NOU[r.int(0, NOU.length - 1)], bio: Z.peakBio(n), tod: t, w: w, boss: ['obor', 'lavina', 'preteky'][n % 3 === 2 ? 0 : n % 3 === 0 ? 1 : 2] };
  };
  Z.peakBio = function (n) { if (n <= 1) return 'les'; var o = W.BIOS, i = 0, k; for (k = 2; k <= n; k++) i = (i + 1 + Z.hash(k, 99) % (o.length - 1)) % o.length; return o[i]; };
  Z.NEED = 8;
  Z.hz = function (peak) { var h = 1 - Math.exp(-((peak - 1) * .17 + .1)); return Z.easy() ? h * .35 : h; };

  /* ---------- tvorba úloh ---------- */
  function build(type, seed, o) {
    var me = Z.me(), pk = o.pk || Z.peak(me.peak), r = Z.rng(seed), hz = Z.clamp(Z.hz(pk.n) + (o.hard || 0), 0, 1), ez = Z.easy(), m = { type: type, seed: seed, bio: pk.bio, tod: r.weighted(pk.tod), weather: r.weighted(pk.w), hz: hz, slope: .195 + .06 * hz + r() * .02, bend: .7 + .5 * hz + r() * .2, wave: .6 + r() * .6, goal: {}, boss: !!o.boss, daily: !!o.daily, peak: pk.n };
    if (r() < .2) { m.bio = r.pick(W.BIOS); } if (type === 'darceky') { m.bio = 'dedina'; }
    var base = Math.sqrt((m.slope * 10.5 - .3) / .0065), pace = base * (ez ? .62 : .97 + .2 * hz);
    m.kind = { preteky: 'sane', zachrana: 'sane', darceky: 'sane', slalom: 'lyze', lavina: 'lyze', triky: 'lyze', nekonecno: r() < .5 ? 'lyze' : 'sane' }[type] || 'guľa'; if (type === 'preteky' && r() < .3) m.kind = 'lyze'; if (o.kind) m.kind = o.kind;
    var km = ez ? 700 : 950 + Math.round(hz * 500 / 50) * 50;
    if (type === 'preteky') { m.L = km; m.goal = { rivals: ez ? 3 : Math.min(5, 3 + Math.round(hz * 3)), pace: pace }; if (m.boss) m.goal.rivals = Math.min(m.goal.rivals, 4); }
    if (type === 'zachrana') { m.L = km; m.goal = { n: ez ? 3 : 4 + Math.round(hz * 4) }; }
    if (type === 'darceky') { m.L = km; m.goal = { n: ez ? 7 : 13 + Math.round(hz * 8) }; }
    if (type === 'slalom') { m.slope -= .025; m.gateGap = ez ? 40 : 36 - 5 * hz; m.gateU = ez ? 3.5 : 4.6 + 2 * hz; m.gateW = ez ? 4 : 3.3 - .7 * hz; m.goal = { gates: ez ? 12 : 18 + Math.round(hz * 12) }; m.L = Math.round(90 + m.goal.gates * m.gateGap + 60); }
    if (type === 'lavina') { m.L = km; m.goal = { av: base * (ez ? .62 : .8 + .13 * hz) }; if (m.weather === 'fujavica') m.weather = 'sneh'; }
    if (type === 'triky') { m.L = km + 100; m.goal = { pts: ez ? 200 : Math.round((900 + 1700 * hz) / 50) * 50 }; }
    if (type === 'nekonecno') { m.L = 0; m.goal = { best: me.best }; m.hz = ez ? .05 : Math.min(.5, hz * .6); }
    if (type === 'bitka') m.goal = { waves: ez ? 3 : 3 + Math.round(hz * 2) }; if (type === 'obrana') m.goal = { waves: ez ? 2 : 3 + Math.round(hz * 2) }; if (type === 'obor') m.goal = { waves: 1, hp: ez ? 16 : 46 + hz * 50 }; if (type === 'prezitie') m.goal = { waves: 0 };
    m.fight = m.kind === 'guľa'; if (m.fight) m.hz = Math.min(.8, m.hz * .9); return m;
  }
  Z.build = build;
  Z.cards = function () {
    var me = Z.me(), b = Z.hash(me.n + 1, me.peak * 17 + (Z.easy() ? 5 : 0)), r = Z.rng(b), out = [build(r.weighted({ preteky: 1.3, zachrana: 1, darceky: 1 }), Z.hash(b, 1), {}), build(me.n === 0 ? 'slalom' : r.weighted({ slalom: 1, lavina: 1.2, triky: 1 }), Z.hash(b, 2), {}), build(me.n === 0 ? 'bitka' : r.weighted({ bitka: 1.2, obrana: 1, obor: me.peak > 1 ? .5 : 0 }), Z.hash(b, 3), {})];
    if (me.medals >= Z.NEED) { var pk = Z.peak(me.peak); out.unshift(build(pk.boss, Z.hash(me.peak, 31337), { boss: true, hard: .06 })); }
    if (me.daily !== today()) { var ds = Z.hash(+today().replace(/-/g, ''), 9), q = Z.rng(ds); out.push(build(q.pick(['preteky', 'lavina', 'triky', 'zachrana', 'obrana', 'bitka', 'obor', 'slalom'].filter(function (t) { return !out.some(function (c) { return c.type === t; }); })), ds, { daily: true, pk: { n: me.peak, bio: q.pick(W.BIOS), tod: { rano: 1, den: 1, zlate: 1, sumrak: 1, noc: 1 }, w: { jasno: 2, sneh: 1, hmla: .4, fujavica: .6 } } })); } return out;
  };
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var TX = {
    preteky: function (m) { return (m.boss ? 'Veľké finále! Predbehni kráľa hory. ' : 'Preteky! ') + 'Dojdi do cieľa prvý. Zbieraj balíčky a hádž gule do súperov.'; }, zachrana: function (m) { return 'Záchrana! Na svahu čaká ' + Z.num(m.goal.n, 'zvieratko', 'zvieratká', 'zvieratiek') + '. Prejdi popri nich a naložia sa na sane.'; }, darceky: function (m) { return 'Rozvoz darčekov! Hoď darček do ' + (m.goal.n) + ' domov. Keď vidíš žltú šípku, stlač tlačidlo s darčekom.'; }, slalom: function (m) { return 'Slalom! Prejdi pomedzi tyče. Je tu ' + Z.num(m.goal.gates, 'bránka', 'bránky', 'bránok') + '.'; }, lavina: function (m) { return (m.boss ? 'Obrovská lavína! ' : 'Lavína! ') + 'Utekaj dolu svahom a nespadni. V zrkadielku hore vidíš, ako je blízko.'; }, triky: function (m) { return 'Triky! Vo vzduchu sa otáčaj šípkami a drž skok na salto. Získaj ' + m.goal.pts + ' bodov.'; }, nekonecno: function () { return 'Nekonečná jazda! Ako ďaleko sa dostaneš? Máš tri srdiečka.'; }, prezitie: function () { return 'Nekonečná guľovačka! Koľko vĺn vydržíš?'; }, bitka: function (m) { return 'Guľovačka! Drž prst na súperovi, mieriš. Pusti a hodíš. Keď nemieriš, skryješ sa. Čaká ťa ' + Z.num(m.goal.waves, 'vlna', 'vlny', 'vĺn') + '.'; }, obrana: function () { return 'Snehuliaci ožili! Nepusť ich k pevnosti. Každého treba trafiť trikrát.'; }, obor: function () { return 'Ľadový obor! Triafaj svietiaci kameň a uhýbaj veľkým guliam.'; }
  };
  var NM = { preteky: 'Preteky', zachrana: 'Záchrana', darceky: 'Darčeky', slalom: 'Slalom', lavina: 'Lavína', triky: 'Triky', nekonecno: 'Nekonečná jazda', prezitie: 'Nekonečná bitka', bitka: 'Guľovačka', obrana: 'Obrana pevnosti', obor: 'Ľadový obor' };
  var TI = { rano: '🌅', den: '☀️', zlate: '🌇', sumrak: '🌆', noc: '🌌' }, WI = { jasno: '', sneh: '🌨️', hmla: '🌫️', fujavica: '🌬️' }, BI = { les: '🌲', dedina: '🏠', hrebene: '⛰️', ladovec: '🧊', kanon: '🪨' };

  /* ---------- herné ukazovatele ---------- */
  var U = Z.UI = {}, popT;
  function set(id, h) { var e = $(id); if (e._h !== h) { e._h = h; e.innerHTML = h; } }
  function show(id, v) { $(id).style.display = v ? '' : 'none'; }
  U.flakes = function (n) { set('fl', I.flake + '<b>' + n + '</b>'); };
  U.hearts = function (n) { var h = ''; for (var i = 0; i < (F.on ? 5 : 3); i++) h += '<i class="' + (i < n ? 'on' : '') + '">' + I.zachrana + '</i>'; set('hearts', h); };
  U.goal = function (a, b, miss) { var m = cur; if (!m) return; set('goal', '<span class="gi">' + I[m.type] + '</span><b>' + a + (b ? '<small> / ' + b + '</small>' : '') + '</b>' + (miss ? '<em>✖ ' + miss + '</em>' : '')); };
  U.place = function (p, n) { set('goal', '<b class="pl">' + p + '.<small> / ' + n + '</small></b>'); };
  U.count = function (n) { var e = $('count'); e.textContent = n ? n : 'ŠTART!'; e.className = ''; void e.offsetWidth; e.className = 'go'; };
  U.pop = function (t) { var e = $('pop'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'go'; };
  U.trick = function (n, p, c) { var e = $('trick'); e.innerHTML = '<b>' + n + '</b><span>+' + p + (c > 1 ? ' <em>×' + c + '</em>' : '') + '</span>'; e.className = ''; void e.offsetWidth; e.className = 'go'; };
  U.item = function (it, n) { var e = $('bAct'); show('bAct', !!it); if (it) e.innerHTML = I[it] + (n > 1 ? '<b>' + n + '</b>' : ''); };
  U.warn = function () { var e = $('warn'); e.className = ''; void e.offsetWidth; e.className = 'go'; };
  U.flash = function () { var e = $('flash'); e.className = ''; void e.offsetWidth; e.className = 'go'; };
  U.splat = function () { var e = $('splat'); e.className = ''; void e.offsetWidth; e.className = 'go'; };
  U.ammo = function (n, m) { var h = ''; for (var i = 0; i < m; i++) h += '<i class="' + (i < n ? 'on' : '') + '"></i>'; set('ammo', h); };
  U.mega = function (k) { var e = $('bAct'); show('bAct', true); e.innerHTML = I.snow + '<s style="height:' + Math.round((1 - Math.min(1, k)) * 100) + '%"></s>'; e.className = 'act' + (k >= 1 ? ' ready' : '') + (k === 2 ? ' armed' : ''); };
  U.boss = function (k) { show('boss', true); $('bossB').style.width = k * 100 + '%'; };
  U.aval = function (g) { $('avg').style.width = Z.clamp(100 - g, 3, 100) + '%'; $('aval').className = g < 26 ? 'hot' : ''; };
  U.prog = function (k, riv, av) { var h = '<u style="width:' + Z.clamp(k * 100, 0, 100).toFixed(1) + '%"></u>'; riv.forEach(function (x) { h += '<i style="left:' + Z.clamp(x * 100, 0, 100).toFixed(1) + '%"></i>'; }); if (av !== null) h += '<q style="width:' + Z.clamp(av * 100, 0, 100).toFixed(1) + '%"></q>'; h += '<i class="me" style="left:' + Z.clamp(k * 100, 0, 100).toFixed(1) + '%"></i>'; if (pT++ % 6 === 0) set('prog', h); }; var pT = 0;

  /* ---------- obrazovky ---------- */
  function screen(id) { ['sWho', 'sHome', 'sCard', 'sShop', 'sEnd', 'sPause'].forEach(function (s) { $(s).style.display = s === id ? 'flex' : 'none'; }); $('hud').style.display = id ? 'none' : 'block'; }
  function btn(el, f) { el.addEventListener('click', function (e) { e.preventDefault(); A.init(); Z.primeVoice(); A.tap(); f(e); }); }
  function menuScene(view) {
    var pk = Z.peak(Z.me().peak), r = Z.rng(pk.n * 7 + Z.me().n); mode = 'menu'; cur = null; F.clean();
    R.start({ type: 'demo', seed: Z.hash(pk.n, 555), bio: pk.bio, tod: r.weighted(pk.tod), weather: r.weighted(pk.w), kind: view === 'sled' ? 'sane' : 'lyze', s0: 140, hz: .1, L: 0, slope: .17, bend: .8, wave: .6, goal: {} });
    R.view = view ? closeView : homeView; A.music(pk.n, false); R.p.vs = 10;
  }
  function homeView(c, p, dt, st) { var t = R.t * .12, a = p.a * .6 + Math.sin(t) * .7 + 2.6, d = 5.4; st.vy = st.vy === undefined || !dt ? p.y : Z.damp(st.vy, p.y, 6, dt); var x = p.x + Math.sin(a) * -d, s = p.s - Math.cos(a) * d, y = Math.max(st.vy + 1.7, W.ground(x - W.cx(s), s) + .8); st.y = st.y && dt ? Z.damp(st.y, y, 5, dt) : y; c.up.set(0, 1, 0); c.position.set(x, st.y, -s); c.lookAt(p.x, st.vy + .45, -p.s); if (c.fov !== 55) { c.fov = 55; c.updateProjectionMatrix(); } }
  function closeView(c, p, dt, st) { var a = p.a + 2.55 + Math.sin(R.t * .4) * .5, d = 3.7; st.vy = st.vy === undefined || !dt ? p.y : Z.damp(st.vy, p.y, 9, dt); var x = p.x - Math.sin(a) * d, s = p.s - Math.cos(a) * d, rx = Math.cos(a), rs = -Math.sin(a); c.up.set(0, 1, 0); c.position.set(x, Math.max(st.vy + 1.35, W.ground(x - W.cx(s), s) + .5), -s); c.lookAt(p.x + rx * 1.05, st.vy + .95, -(p.s + rs * 1.05)); if (c.fov !== 50) { c.fov = 50; c.updateProjectionMatrix(); } }

  function goWho() { Z.who = 'matko'; menuScene(); screen('sWho'); }
  function goHome(quiet) {
    var me = Z.me(), pk = Z.peak(me.peak), h = '', cs = Z.homeCards = Z.cards(); if (mode !== 'menu') menuScene(); R.view = homeView; screen('sHome');
    $('pkN').innerHTML = '<small>' + pk.n + '</small>' + pk.name; var pips = ''; for (var i = 0; i < Z.NEED; i++) pips += '<i class="' + (i < me.medals ? 'on' : '') + '">' + I.medal + '</i>'; pips += '<i class="cr ' + (me.medals >= Z.NEED ? 'on' : '') + '">' + I.crown + '</i>'; $('pips').innerHTML = pips; $('hFl').innerHTML = I.flake + '<b>' + me.flakes + '</b>'; $('hWho').innerHTML = I.who + '<b>' + (Z.easy() ? 'Adamko' : 'Maťko') + '</b>';
    cs.forEach(function (m, i) { h += '<button class="card t-' + m.type + (m.boss ? ' bs' : '') + (m.daily ? ' dl' : '') + '" data-i="' + i + '">' + (m.boss ? '<span class="tag">' + I.crown + '</span>' : m.daily ? '<span class="tag">' + I.day + '</span>' : '') + '<span class="ci">' + I[m.type] + '</span><span class="cn">' + NM[m.type] + '</span><span class="ce">' + (m.fight ? '' : BI[m.bio]) + TI[m.tod] + WI[m.weather] + '</span></button>'; });
    $('cards').innerHTML = h; Array.prototype.forEach.call($('cards').children, function (b) { btn(b, function () { openCard(cs[+b.dataset.i]); }); }); $('eBest').textContent = me.best ? me.best + ' m' : ''; $('fBest').textContent = me.bestWave ? '⚑ ' + me.bestWave : ''; $('bTilt').className = 'ib' + (Z.SAVE.set.tilt ? ' sel' : ''); $('bMus').className = 'ib' + (Z.SAVE.set.music ? ' sel' : '');
    var cheap = ['speed', 'grip', 'jump', 'snow'].some(function (k) { return me.flakes >= cost(k); }); $('bShop').className = 'big' + (cheap ? ' pulse' : '');
    if (!quiet) Z.say(me.medals >= Z.NEED ? 'Máš dosť medailí! Čaká ťa vrcholová výzva s korunkou.' : me.n === 0 ? 'Vitaj na hore Biely štít! Vyber si úlohu.' : 'Vyber si úlohu.');
  }
  function openCard(m) { Z.selM = m; screen('sCard'); $('cIcon').innerHTML = I[m.type]; $('cIcon').className = 't-' + m.type; $('cName').textContent = NM[m.type]; $('cText').textContent = TX[m.type](m); $('cEnv').textContent = (m.fight ? '' : BI[m.bio] + ' ') + TI[m.tod] + ' ' + WI[m.weather]; Z.say(TX[m.type](m)); }
  function play(m) {
    Z.hush(); cur = m; paused = false; screen(null); ['boss', 'bAct', 'aval', 'prog', 'hearts', 'ammo', 'bJump', 'goal'].forEach(function (k) { show(k, false); }); show('goal', true); show('bL', true); show('bR', true); $('bAct').className = 'act'; R.view = null; Z.I.reset(); $('prog')._h = null; $('prog').innerHTML = ''; $('trick').className = $('pop').className = $('count').className = '';
    U.flakes(0); A.music(m.seed % 97, true);
    if (m.fight) { R.clean(); mode = 'fight'; F.start(m); show('hearts', !Z.easy()); show('ammo', true); U.mega(0); U.goal(1, m.goal.waves || 0); if (m.type === 'obor') { U.goal('', 0); } }
    else { F.clean(); mode = 'ride'; R.start(m); show('bJump', true); show('prog', !!m.L); show('aval', m.type === 'lavina'); show('hearts', m.type === 'nekonecno' && !Z.easy()); if (m.type === 'nekonecno') { U.hearts(3); U.goal(0, m.goal.best); } if (m.type === 'preteky') U.place(1, R.riv.length + 1); else if (m.type === 'slalom') U.goal(0, m.goal.gates); else if (m.type === 'triky') U.goal(0, m.goal.pts); else if (m.type === 'lavina') show('goal', false); else if (m.goal.n) U.goal(0, m.goal.n); if (m.type === 'darceky') { show('bAct', true); $('bAct').innerHTML = I.darceky; } U.count(3); A.beep(false); }
    var sk = 'seen' + m.type, me = Z.me(); if (!me[sk]) { me[sk] = 1; Z.store(); if (m.fight) { $('hand').style.display = 'block'; } $(m.type === 'darceky' ? 'bAct' : 'bJump').classList.add('pulse'); setTimeout(function () { $('bJump').classList.remove('pulse'); $('bAct').classList.remove('pulse'); $('hand').style.display = 'none'; }, 9000); }
  }
  Z.play = play;

  /* ---------- vyhodnotenie ---------- */
  function medalsOf(m, r, ok) {
    var g = m.goal, k = 0; if (m.type === 'preteky') k = Math.max(0, 4 - r.place); else if (m.type === 'slalom') { var q = r.gates / g.gates; k = q >= .95 ? 3 : q >= .8 ? 2 : q >= .55 ? 1 : 0; } else if (m.type === 'triky') k = r.points >= g.pts * 1.6 ? 3 : r.points >= g.pts * 1.25 ? 2 : r.points >= g.pts ? 1 : 0; else if (m.type === 'zachrana' || m.type === 'darceky') { q = r.got / g.n; k = q >= .99 ? 3 : q >= .74 ? 2 : q >= .45 ? 1 : 0; } else if (m.type === 'lavina') k = ok ? 1 + (r.crashes <= 1 ? 1 : 0) + (r.crashes === 0 ? 1 : 0) : 0; else if (m.type === 'nekonecno') k = r.dist > 3000 ? 3 : r.dist > 1800 ? 2 : r.dist > 900 ? 1 : 0; else if (m.type === 'prezitie') k = Math.min(3, Math.floor(r.wave / 3)); else k = ok ? 1 + (F.hearts >= 3 ? 1 : 0) + (F.hearts >= 5 ? 1 : 0) : 0;
    if (Z.easy()) k = Math.max(2, k); return k;
  }
  Z.rideEnd = function (m, r, ok) {
    if (mode !== 'ride' && mode !== 'fight') return; var me = Z.me(), k = medalsOf(m, r, ok), win = k > 0, rec = false, gain, up = false; mode += 'End'; Z.I.reset(); if (m.boss && m.type === 'preteky' && r.place > 1 && !Z.easy()) { win = false; } if (m.type === 'nekonecno') { var d = Math.floor(r.dist); if (d > me.best) { rec = me.best > 0; me.best = d; } } if (m.type === 'prezitie' && r.wave > (me.bestWave || 0)) { rec = !!me.bestWave; me.bestWave = r.wave; }
    gain = Math.round((r.flakes + k * 10 + Math.round((r.points || 0) / 90)) * (1 + me.peak * .05)) * (m.daily && win ? 3 : 1); me.flakes += gain; me.stars += k; if (win) { me.medals += k; } me.n++; if (m.daily && win) me.daily = today(); if (m.boss && win) { up = true; me.peak++; me.medals = 0; } Z.store();
    var h = ''; for (var i = 0; i < 3; i++) h += '<i class="' + (i < k ? 'on' : '') + '" style="animation-delay:' + (i * .25) + 's">' + I.medal + '</i>'; $('eMed').innerHTML = h; $('eFl').innerHTML = I.flake + '<b>+' + gain + '</b>' + (m.daily && win ? '<em>×3</em>' : ''); var s = ''; if (m.type === 'preteky') s = r.place + '. miesto'; else if (m.type === 'slalom') s = r.gates + ' / ' + m.goal.gates; else if (m.type === 'triky') s = r.points + ' ★'; else if (m.goal.n) s = r.got + ' / ' + m.goal.n; else if (m.type === 'nekonecno') s = Math.floor(r.dist) + ' m'; else if (m.type === 'prezitie') s = '⚑ ' + r.wave; else if (m.type === 'lavina') s = win ? '✔' : Math.floor(r.dist) + ' m'; else s = win ? '✔' : '⚑ ' + r.wave; $('eScore').textContent = s; $('eRec').style.display = rec ? '' : 'none'; $('ePeak').style.display = up ? '' : 'none'; if (up) { var np = Z.peak(me.peak); $('ePeak').innerHTML = I.crown + '<b>' + np.name + '</b>'; } screen('sEnd'); $('eAgain').style.display = up ? 'none' : '';
    Z.say(up ? 'Fantastické! Hora je zdolaná! Otvoril sa ti nový vrchol: ' + Z.peak(me.peak).name + '!' : rec ? 'Nový rekord!' : k === 3 ? 'Dokonalé! Tri medaily!' : k === 2 ? 'Skvelé! Dve medaily!' : k === 1 && win ? 'Dobrá práca! Máš medailu.' : m.type === 'lavina' ? 'Lavína ťa dobehla. Skús to znova, ideš na to!' : 'Tentoraz to nevyšlo. Skús to znova!'); if (win) A.fanfare(); A.music(me.peak, false);
  };

  /* ---------- dielňa ---------- */
  function cost(k) { var l = Z.me().up[k]; return Math.round((18 + 12 * l + l * l * 1.4) * (Z.easy() ? .5 : 1)); }
  Z.cost = cost; var tab = 'jacket', pv = null;
  function goShop(v) { if (v) tab = v; pv = null; menuScene(tab); screen('sShop'); drawShop(); }
  function drawShop() {
    var me = Z.me(), h = ''; $('sFl').innerHTML = I.flake + '<b>' + me.flakes + '</b>';
    [['speed', I.speed], ['grip', I.grip], ['jump', I.jumpU], ['snow', I.snow]].forEach(function (u) { var c = cost(u[0]); h += '<button class="up' + (me.flakes >= c ? ' ok' : '') + '" data-u="' + u[0] + '"><span>' + u[1] + '</span><b>' + me.up[u[0]] + '</b><em>' + I.flake + c + '</em></button>'; }); $('ups').innerHTML = h;
    h = ''; LK.forEach(function (k) { h += '<button class="ib' + (k === tab ? ' sel' : '') + '" data-t="' + k + '">' + LI[k] + '</button>'; }); $('tabs').innerHTML = h;
    var own = me.own.filter(function (o) { return o.k === tab; }).map(function (o) { return o.s; }).slice(-5), off = [], r = Z.rng(Z.hash(me.n + 3, LK.indexOf(tab) + me.own.length * 7)); own.unshift(tab === 'sled' ? 0 : baseLook()); for (var i = 0; i < 4; i++) off.push(12 + r.int(0, 90000)); h = '';
    function sw(s, o) { var d = C.design(s), x = function (q) { return '#' + ('00000' + q.toString(16)).slice(-6); }; var on = me.look[tab] === s; return '<button class="sw' + (o ? '' : ' nw') + (on ? ' on' : '') + (pv === s ? ' pv' : '') + '" data-s="' + s + '" data-o="' + (o ? 1 : 0) + '" style="background:linear-gradient(135deg,' + x(d.a) + ' 0 45%,' + x(d.c) + ' 45% 58%,' + x(d.b) + ' 58%)">' + (o ? '' : '<em>' + I.flake + lookCost() + '</em>') + '</button>'; }
    own.forEach(function (s) { h += sw(s, true); }); off.forEach(function (s) { h += sw(s, false); }); $('looks').innerHTML = h;
    each('ups', function (b) { var k = b.dataset.u, c = cost(k); if (me.flakes < c) { A.nope(); Z.say('Ešte treba nazbierať ' + Z.num(c - me.flakes, 'vločku', 'vločky', 'vločiek') + '.'); return; } me.flakes -= c; me.up[k]++; Z.store(); A.buy(); Z.say({ speed: 'Vyššia rýchlosť!', grip: 'Lepšie zatáčanie!', jump: 'Vyššie skoky!', snow: 'Viac snehových gúľ!' }[k]); drawShop(); });
    each('tabs', function (b) { goShop(b.dataset.t); });
    each('looks', function (b) { var s = +b.dataset.s; if (b.dataset.o === '1') { me.look[tab] = s; Z.store(); pv = null; rebuild(); drawShop(); return; } if (pv === s) { if (me.flakes < lookCost()) { A.nope(); Z.say('Ešte treba nazbierať vločky.'); return; } me.flakes -= lookCost(); me.own.push({ k: tab, s: s }); if (me.own.length > 40) me.own.shift(); me.look[tab] = s; pv = null; Z.store(); A.buy(); Z.say('Paráda, je to tvoje!'); rebuild(); drawShop(); } else { pv = s; var old = me.look[tab]; me.look[tab] = s; rebuild(); me.look[tab] = old; drawShop(); Z.say('Ťukni ešte raz a kúpiš.', true); } });
  }
  function baseLook() { return Z.easy() ? 1 : 0; } function lookCost() { return Z.easy() ? 20 : 45; }
  function rebuild() { R.buildHero(tab === 'sled' ? 'sane' : 'lyze'); R.step(0); }
  function each(id, f) { Array.prototype.forEach.call($(id).children, function (b) { btn(b, function () { f(b); }); }); }

  /* ---------- vstup ---------- */
  var In = Z.I = { steer: 0, jump: false, l: 0, r: 0, tl: 0, kj: false, bj: false };
  In.reset = function () { In.l = In.r = 0; In.bj = In.kj = false; pads = {}; aimId = null; if (F) F.aim = null; ['bL', 'bR', 'bJump'].forEach(function (k) { $(k).classList.remove('on'); }); };
  var pads = {}, aimId = null;
  function pad(id, dn, up) { var e = $(id); function off(ev) { if (pads[id] !== ev.pointerId) return; pads[id] = undefined; e.classList.remove('on'); up(); } e.addEventListener('pointerdown', function (ev) { ev.preventDefault(); ev.stopPropagation(); pads[id] = ev.pointerId; e.classList.add('on'); dn(); }); window.addEventListener('pointerup', off); window.addEventListener('pointercancel', off); }
  function inputs() {
    pad('bL', function () { In.l = 1; }, function () { In.l = 0; }); pad('bR', function () { In.r = 1; }, function () { In.r = 0; }); pad('bJump', function () { In.bj = true; }, function () { In.bj = false; }); pad('bAct', action, function () {});
    function ndc(e) { var b = cv.getBoundingClientRect(); return new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); A.init(); if (mode === 'fight' && !paused && aimId === null) { aimId = e.pointerId; F.aim = ndc(e); } }); window.addEventListener('pointermove', function (e) { if (e.pointerId === aimId && mode === 'fight' && F.aim) F.aim = ndc(e); }); window.addEventListener('pointerup', function (e) { if (e.pointerId === aimId) { aimId = null; if (mode === 'fight') { F.release(); $('hand').style.display = 'none'; } } }); window.addEventListener('pointercancel', function (e) { if (e.pointerId === aimId) { aimId = null; F.aim = null; } });
    window.addEventListener('keydown', function (e) { var k = e.code; if (k === 'ArrowLeft' || k === 'KeyA') In.l = 1; else if (k === 'ArrowRight' || k === 'KeyD') In.r = 1; else if (k === 'Space' || k === 'ArrowUp') { In.kj = true; e.preventDefault(); } else if ((k === 'KeyX' || k === 'Enter') && !e.repeat) action(); else if (k === 'Escape') pause(); }); window.addEventListener('keyup', function (e) { var k = e.code; if (k === 'ArrowLeft' || k === 'KeyA') In.l = 0; else if (k === 'ArrowRight' || k === 'KeyD') In.r = 0; else if (k === 'Space' || k === 'ArrowUp') In.kj = false; });
    document.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', function (e) { e.preventDefault(); }); document.addEventListener('contextmenu', function (e) { e.preventDefault(); }); document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  }
  function action() { if (paused) return; if (mode === 'ride') R.use(); else if (mode === 'fight') F.megaPress(); }
  function onTilt(e) { var o = window.orientation !== undefined ? window.orientation : (screen.orientation && screen.orientation.angle) || 0, v = o === 90 ? e.beta : o === -90 || o === 270 ? -e.beta : o === 180 ? -e.gamma : e.gamma; In.tl = Math.abs(v) < 2.5 ? 0 : Z.clamp((v - Math.sign(v) * 2.5) / 17, -1, 1); }
  function tilt(on) { window.removeEventListener('deviceorientation', onTilt); In.tl = 0; if (!on) return Promise.resolve(true); var D = window.DeviceOrientationEvent; if (!D) return Promise.resolve(false); return (D.requestPermission ? D.requestPermission().then(function (s) { return s === 'granted'; }) : Promise.resolve(true)).then(function (ok) { if (ok) window.addEventListener('deviceorientation', onTilt); return ok; }).catch(function () { return false; }); }
  function pause() { if (mode !== 'ride' && mode !== 'fight') return; if (paused) { paused = false; screen(null); return; } paused = true; In.reset(); A.quiet(); Z.hush(); screen('sPause'); }

  /* ---------- obraz ---------- */
  var tier = 1, auto = true, fT = 0, fN = 0, warm = 0;
  function guessTier() { var u = navigator.userAgent, m = /Version\/(\d+)/.exec(u); if (/Mac OS|iPhone|iPad/.test(u) && m && +m[1] <= 15 && 'ontouchend' in document) return 0; if (/Mobi|iPhone|iPad|Android/.test(u) || 'ontouchend' in document) return 1; return 2; }
  function setTier(t) { tier = t; W.quality(t); FX.U.fogF.value = scene.fog.far; resize(); }
  Z.setTier = setTier;
  function resize() { var w = window.innerWidth, h = window.innerHeight, d = window.devicePixelRatio || 1, pr = tier === 0 ? 1 : tier === 1 ? Math.min(d, 1.35) : Math.min(d, 1.8); renderer.setPixelRatio(pr); renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); W.sU.px.value = h * pr; }
  function render(dt) {
    var f = F.on ? F.focus() : R.focus(); W.frame(cam, f, dt); renderer.setScissorTest(false); var w = window.innerWidth, h = window.innerHeight; renderer.setViewport(0, 0, w, h); renderer.render(scene, cam);
    if (mode === 'ride' && R.av && !R.done && R.go <= 0) { // spätné zrkadielko
      var mw = Math.round(Math.min(w * .34, 380)), mh = Math.round(mw * .3), y = h - mh - Math.max(10, h * .015), p = R.p, a = W.dir(p.s - 10); mir.aspect = mw / mh; mir.updateProjectionMatrix(); mir.position.set(p.x, p.y + 3, -p.s - 1); mir.lookAt(p.x - Math.sin(a) * 20, W.height(0, p.s - 20) + 2, -(p.s - Math.cos(a) * 20)); W.frame(mir, f, 0); var au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(true); renderer.setViewport((w - mw) / 2, y, mw, mh); renderer.setScissor((w - mw) / 2, y, mw, mh); renderer.render(scene, mir); renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.shadowMap.autoUpdate = au; var mr = $('mir'); mr.style.display = 'block'; mr.style.width = mw + 'px'; mr.style.height = mh + 'px'; mr.style.top = (h - y - mh) + 'px';
    } else $('mir').style.display = 'none';
  }
  var mir;
  function update(dt) {
    Z.U.time.value += dt; In.steer = Z.clamp(In.r - In.l + (Z.SAVE.set.tilt && mode === 'ride' ? In.tl : 0), -1, 1); In.jump = In.bj || In.kj; var n = Math.max(1, Math.ceil(dt / .018)), i;
    if (R.on) { for (i = 0; i < n; i++) R.step(dt / n); R.camera(dt); W.update(R.p.s); } else if (F.on) { for (i = 0; i < n; i++) F.step(dt / n); F.camera(dt); }
    FX.update(dt); A.tick();
  }
  Z.update = update; Z.render = render;
  function loop(t) {
    requestAnimationFrame(loop); if (Z.hold) return; var dt = (t - last) / 1000; last = t; if (!(dt > 0)) return; var real = dt; dt = Math.min(dt, .05); if (paused || document.hidden) return;
    try { update(dt); render(dt); } catch (e) { if (!Z.err) { Z.err = e; console.error(e.stack || e); } }
    if (auto && real < .3) { warm += real; if (warm > 2.5) { fT += real; fN++; if (fT > 3) { var fps = fN / fT; fT = fN = 0; if (fps < 40 && tier > 0) { setTier(tier - 1); Z.SAVE.set.tier = tier; Z.store(); warm = 0; } } } }
  }

  function boot() {
    renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!Z.keep }); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.type = T.PCFSoftShadowMap; scene = new T.Scene(); cam = Z.cam = new T.PerspectiveCamera(60, 1, .25, 2600); mir = new T.PerspectiveCamera(50, 3, .5, 2600);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); try { sessionStorage.setItem('zimaWho', Z.who); } catch (x) {} setTimeout(function () { location.reload(); }, 300); });
    Z.initMats(); W.init(scene, renderer); FX.init(scene); R.init(scene); F.init(scene); tier = Z.SAVE.set.tier >= 0 ? Z.SAVE.set.tier : guessTier(); setTier(tier); Z.renderer = renderer; Z.scene = scene;
    $('bL').innerHTML = I.l; $('bR').innerHTML = I.r; $('bJump').innerHTML = I.jump; $('bPause').innerHTML = I.pause; $('sSpeak').innerHTML = I.speak; $('cPlay').innerHTML = I.play; $('cBack').innerHTML = I.back; $('shBack').innerHTML = I.back; $('eNext').innerHTML = I.play; $('eAgain').innerHTML = I.again; $('pGo').innerHTML = I.play; $('pHome').innerHTML = I.home; $('pAgain').innerHTML = I.again; $('bShop').innerHTML = I.shop; $('bEnd').firstChild.outerHTML = I.nekonecno; $('bSur').firstChild.outerHTML = I.prezitie; $('bTilt').innerHTML = I.tilt; $('bMus').innerHTML = I.music;
    btn($('wM'), function () { pick('matko'); }); btn($('wA'), function () { pick('adamko'); }); btn($('hWho'), function () { goWho(); Z.say('Kto ide hrať?'); }); btn($('bShop'), function () { goShop(); Z.say('Dielňa. Tu si vylepšíš výbavu.'); }); btn($('shBack'), function () { mode = 'x'; goHome(true); }); btn($('cBack'), function () { screen('sHome'); Z.hush(); }); btn($('cPlay'), function () { play(Z.selM); }); btn($('sSpeak'), function () { Z.say(TX[Z.selM.type](Z.selM)); });
    btn($('bEnd'), function () { openCard(build('nekonecno', Z.hash(Date.now() & 0xffffff, 3), {})); }); btn($('bSur'), function () { openCard(build('prezitie', Z.hash(Date.now() & 0xffffff, 4), {})); }); btn($('eNext'), function () { goHome(); }); btn($('eAgain'), function () { play(cur); }); btn($('pGo'), pause); btn($('pHome'), function () { paused = false; goHome(true); }); btn($('pAgain'), function () { paused = false; play(cur); }); btn($('bPause'), pause);
    btn($('bTilt'), function () { var v = !Z.SAVE.set.tilt; tilt(v).then(function (ok) { Z.SAVE.set.tilt = v && ok; Z.store(); $('bTilt').className = 'ib' + (Z.SAVE.set.tilt ? ' sel' : ''); Z.say(Z.SAVE.set.tilt ? 'Zatáčaš nakláňaním.' : v ? 'Nakláňanie sa nepodarilo zapnúť.' : 'Zatáčaš šípkami.'); }); }); btn($('bMus'), function () { Z.SAVE.set.music = !Z.SAVE.set.music; Z.store(); $('bMus').className = 'ib' + (Z.SAVE.set.music ? ' sel' : ''); });
    inputs(); window.addEventListener('resize', resize); window.addEventListener('orientationchange', function () { setTimeout(resize, 300); }); document.addEventListener('visibilitychange', function () { if (document.hidden && (mode === 'ride' || mode === 'fight') && !paused) pause(); });
    if (Z.SAVE.adamko.look.jacket === 0 && !Z.SAVE.adamko.n) { Z.SAVE.adamko.look.jacket = 1; Z.SAVE.adamko.look.board = 1; }
    var w = null; try { w = sessionStorage.getItem('zimaWho'); sessionStorage.removeItem('zimaWho'); } catch (e) {} if (w) { Z.who = w; goHome(true); } else goWho(); $('load').style.display = 'none'; requestAnimationFrame(loop);
  }
  function pick(w) { Z.who = w; mode = 'x'; if (Z.SAVE.set.tilt) tilt(true).then(function (ok) { if (!ok) Z.SAVE.set.tilt = false; }); Z.say(w === 'matko' ? 'Ahoj Maťko!' : 'Ahoj Adamko!'); goHome(true); setTimeout(function () { if ($('sHome').style.display === 'flex') goHome(); }, 1300); }
  Z.T = { mode: function () { return mode; }, home: goHome, shop: goShop, who: goWho, card: openCard, setPaused: function (v) { paused = v; }, screen: screen };
  setTimeout(boot, 30);
})();
