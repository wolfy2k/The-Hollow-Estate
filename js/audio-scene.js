/* The Hollow Estate · js/audio-scene.js
   What is heard where: for every place its music, its bed of sound (wind, fire, a room, the rock), what is heard now and then, its
   reverb and its ground (AIR). soundTick looks around a few times a second and lets the engine follow, so no screen has to say
   "now play this". Also the Sound settings. Guide: docs/SOUND.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- Beds: long loops, rendered once ---- */
const BED_SEC=16; // shorter, and the ear learns the loop
/** Noise that comes and goes on one side: f = [low, high] Hz of the filter, v = [low, high] loudness, every = seconds a gust. */
function bedGust(B,pan,f,v,every,q){ const g=B.gain(0,B.side(pan)),n=B.filt('bandpass',f[0],q,g),d=BED_SEC+.05;
 B.drift(n.frequency,d,f[0],f[1],every);
 B.drift(g.gain,d,v[0],v[1],every); B.hiss(0,d,40,{type:'highpass',q:.3,v:1,a:.01,hold:d,out:n}); }
const bedLow=(B,f,v)=>{ for(const x of [-.6,.6])B.hiss(0,BED_SEC+.05,f,{type:'lowpass',q:.4,v,a:.01,hold:BED_SEC,out:B.side(x)}); };
const BEDS=/** @type {Record<string,(B:any)=>void>} */({
 wind:B=>{ for(const x of [-.7,.7]){ bedGust(B,x,[190,520],[.15,.6],1.7,.7); bedGust(B,x*.6,[600,1300],[.01,.14],1.2,1.6); } },
 storm:B=>{ for(const x of [-.8,.8]){ bedGust(B,x,[260,900],[.3,.9],.9,.6);
  bedGust(B,x*.5,[700,1500],[0,.4],1.3,9); bedGust(B,-x,[2200,4200],[.02,.14],.8,.8); } },
 fire:B=>{ bedGust(B,-.2,[110,260],[.3,.7],.22,.8); bedGust(B,.25,[600,1500],[.02,.09],.3,.7);
  for(let i=0;i<170;i++){ const t=FR(.05,BED_SEC),v=Math.pow(fxRandom(),3);
   B.hiss(t,FR(.004,.02),FR(1300,4800),{q:1.8,v:.12+.9*v,a:.0008,out:B.side(FR(-.5,.5))}); } },
 room:B=>{ bedLow(B,95,.9); bedGust(B,-.6,[240,420],[.01,.05],2.4,1.5); bedGust(B,.6,[300,560],[.01,.05],2.1,1.5); },
 rock:B=>{ bedLow(B,75,1); bedGust(B,.4,[130,240],[.05,.2],2.6,1.2);
  for(let i=0;i<34;i++)
   B.ton(FR(0,BED_SEC-.1),FR(700,2300),FR(.02,.06),{to:FR(1200,3200),v:FR(.004,.022),a:.004,out:B.side(FR(.1,.8))}); }});
const bedBake=name=>bake('bed|'+name,e=>{ e.loop=[1.2,BED_SEC];
 return offline(BED_SEC+.05,2,24000,BEDS[name]).then(b=>levelled(b&&loopSeam(b,1.2,BED_SEC,1.2),.16)); },1);
/** The beds that sound: name -> {s, g, v}. @type {Record<string,any>} */ const _beds={};
/** Lay these beds ({name: loudness}); the others fade away. */
function bedsLay(want){ const t=AC.currentTime;
 for(const k in want){ if(_beds[k])continue; const e=bedBake(k); if(!e.buf)continue;
  const s=AC.createBufferSource(),g=AC.createGain(); s.buffer=e.buf;
  s.loop=true; s.loopStart=e.loop[0]; s.loopEnd=e.loop[1]; g.gain.value=0; s.connect(g).connect(MIX.amb.dry);
  s.start(t,FR(0,9)); _beds[k]={s,g,v:0}; }
 for(const k in _beds){ const b=_beds[k],v=want[k]||0; if(b.v!==v){ b.v=v; b.g.gain.setTargetAtTime(v,t,.8); }
  if(!v){ delete _beds[k]; b.s.stop(t+5); } } }

/* ---- The places ---- */
/** beds, space (reverb, SPACES), ground (footsteps), every = seconds between two sounds of `spots` [effect, weight, loudness]. */
const AIR=/** @type {Record<string,any>} */({
 title:{beds:{wind:.4},space:'vale',every:[14,30],spots:[['howl',1,.4]]},
 village:{beds:{wind:.3},space:'vale',every:[20,42],spots:[['bell',2,.35],['crow',2,.5],['twig',1,.4]]},
 road:{beds:{wind:.6},space:'open',every:[8,20],spots:[['owl',2,.9],['crow',2,.8],['twig',3,.8],['howl',1,.45]]},
 pass:{beds:{wind:.4,storm:.35},space:'open',every:[8,18],spots:[['howl',2,.6],['twig',2,.8],['rock',1,.5],['crack',1,.5]]},
 camp:{beds:{wind:.25,fire:.75},space:'open',every:[10,24],spots:[['owl',3,.6],['twig',1,.5],['howl',1,.3]]},
 estate:{beds:{room:.6},space:'hall',ground:'board',every:[7,17],
  spots:[['creak',4,.55],['tick',2,1],['whisper',2,1],['chime',1,.7],['door',1,.25]]},
 mine:{beds:{rock:.65},space:'cave',ground:'stone',every:[2.5,7],spots:[['drip',8,1],['pick',2,.6],['rock',1,.7],['creak',1,.5]]},
 prison:{beds:{room:.45},space:'cave',ground:'stone',every:[4,11],spots:[['door',4,.4],['drip',3,.8],['whisper',2,1],['creak',2,.5]]},
 summit:{beds:{storm:.6,wind:.3},space:'open',every:[9,20],spots:[['crack',3,.8],['rock',1,.6],['howl',1,.5]]}});
/** The theme of a place, by its air: the strings struck in the dark of the mine suit the cells too. */
const airTheme=air=>air==='prison'?'mine':air;
/** Where the player is, for the ear: {air: a key of AIR, music: a key of THEMES or ''}. */
function soundWhere(){ const scr=UI.screen; if(scr==='hub')return {air:'village',music:'village'};
 if(scr!=='expedition'||!EXP)return {air:'title',music:'title'};
 const ext=isExterior(),in_=/** @type {Record<string,string>} */({mine:'mine',summit:'summit',prison:'prison'})[place().narr]||'estate';
 const air=ext?(extAtCamp()?'camp':extBand(EXP.depth)?'pass':'road'):in_,C=EXP.combat;
 if(EXP.over){ const m=villageMood(); return {air,music:m.grief&&!m.joy?'elegy':'camp'}; }
 if(C)return {air,music:C.ending?'':isBossFight()?'boss':'battle'};
 return {air,music:airTheme(air)}; }
/** What the music should know (THEMES: when). */
function soundMood(){ const m=MUS.mood,C=UI.screen==='expedition'&&EXP&&EXP.combat,set=(k,on)=>{ if(on)m.add(k); else m.delete(k); };
 set('dark',UI.screen==='expedition'&&!!EXP&&torchBand()<=1); set('danger',!!C&&C.heroes.some(u=>!u.dead&&(u.dd||u.hp<u.maxHp*.3)));
 set('press1',!!C&&C.round>=3); set('press2',!!C&&(C.round>=5||m.has('danger')&&C.round>=3));
 set('calm',UI.screen!=='hub'||!villageMood().grief); }

/* ---- Looking around ---- */
let _tickT=0,_spotAt=0,_airWas='',_musOff=true;
/** Everything that follows from where the player is. */
function soundTick(){ if(!audible()||AC.state!=='running'){ soundGapsNew(); return; } soundGaps();
 const w=soundWhere(),A=AIR[w.air],off=!soundLevel('music'),
  back=_musOff&&!off; if(MUS.force)w.music=MUS.force; if(off)w.music=''; _musOff=off; // music switched off is not made either
 const fight=UI.screen==='expedition'&&!!EXP&&!!EXP.combat,t=AC.currentTime;
 soundMood(); soundSpace(A.space); sndGround=A.ground||'snow';
 bedsLay(Object.fromEntries(Object.entries(A.beds).map(([k,v])=>[k,fight?v*.45:v])));
 if(_airWas!==w.air){ _airWas=w.air; _spotAt=t+FR(4,10); }
 if(t>_spotAt){ _spotAt=t+FR(A.every[0],A.every[1]); if(!fight&&!(UI.screen==='expedition'&&EXP.over))soundSpot(A); }
 const was=MUS.want,out=was==='battle'||was==='boss';
 if(w.music!==was){ const go=w.music==='battle'||w.music==='boss'; // a fight cuts in, after it the world comes back slowly
  musicTo(w.music,{fade:go?.6:out?1.2:2.2,gap:go||back?.2:out||!was?4.5:.8,fresh:go||w.music==='elegy',
   next:UI.screen==='expedition'&&!go&&!off?'battle':''});
  if(UI.screen==='expedition'&&!go&&!off){ musicWarm('battle'); musicWarm('win'); musicWarm('warn'); if(!isExterior())musicWarm('boss'); } }
 if(fight)musicCool(EXP.combat.phase==='player'?0:.45); // it waits with you, and moves when they do
 musicTick(); }
/** One of the sounds of the place, somewhere around. */
function soundSpot(A){ let r=fxRandom()*A.spots.reduce((n,s)=>n+s[1],0); const s=A.spots.find(x=>(r-=x[1])<0)||A.spots[0];
 sfxPlay(s[0],{v:s[2]*FR(.6,1),pan:FR(-.8,.8)}); }
/** The first tap or key: from now on there may be sound. Each later one wakes a context the system put to sleep. */
function soundStart(){ if(!audio()||_tickT)return; _tickT=window.setInterval(soundTick,400); sfxWarm(); soundTick(); }
for(const ev of ['pointerdown','pointerup','keydown'])window.addEventListener(ev,soundStart,{capture:true,passive:true});

/* ---- Moments of the game that are music ---- */
/** From the flow of the game: a fault in the sound must never stop a fight (2026-12-27: foes that never came). */
function soundNow(){ try{ soundTick(); }catch(e){ console.warn('Hollow Estate: sound',e); } }
Object.assign(SFX,{
 /** A fight begins: the theme cuts in under it. */ fight:boss=>{ if(boss)musicSting('warn',0); else SFX.omen(.3); soundNow(); },
 /** A fight is won. */ win:()=>{ soundNow(); musicSting('win'); }});
