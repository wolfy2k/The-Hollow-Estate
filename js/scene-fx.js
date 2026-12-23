/* The Hollow Estate · js/scene-fx.js
   Scene state, settings, image loading, tween/floater/shake/banner/narration/hint helpers.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* One settings object, one source of truth. This used to be split:
   the title screen (G null) read/wrote 'hollow-estate-settings',
   while the game read G.settings from the campaign save — so
   turning Reduced motion Off on the title screen showed Off, yet
   Continue loaded the save's motion:true and idle animation stayed
   dead. Now window._set is the only store; G.settings mirrors the
   same object so the save carries a copy, never a rival.
   The default is motion OFF (full animation): seeding it from the
   OS prefers-reduced-motion silently froze every character on PCs
   with Windows animation effects turned off, with nothing on
   screen explaining why. Reduced motion remains one toggle away
   in Settings, and only an explicit toggle (motionSet) keeps it. */
function settings(){ if(!window._set){ try{window._set=JSON.parse(localStorage.getItem('hollow-estate-settings')||'null')}catch(e){}
   if(!window._set&&G&&G.settings)window._set=G.settings;
   if(!window._set)window._set={text:1,motion:false};
   /* legacy repair: a motion:true with no motionSet was auto-seeded
      from the OS by an older build, never chosen by the player */
   if(window._set.motion&&!window._set.motionSet)window._set.motion=false; }
 if(G)G.settings=window._set; return window._set; }
function reducedMotion(){ return !!settings().motion; }
function applySettings(){ const st=settings(); document.documentElement.style.setProperty('--ts',st.text||1);
 document.body.classList.toggle('reduce-motion',!!st.motion);
 document.documentElement.classList.toggle('ts-big',(st.text||1)>1.15); } // large text: the phone top bar gets a third row
/** @type {Scene} */ let SC=null;
const IMG={};
['assets/hall.webp','assets/title.webp',
 // the map village's houses, gate, camps and locations: unloaded, they popped in late on the first visit
 ...[...VBUILD.map(b=>b.img),...Object.entries(VLEVEL_ART).flatMap(([id,ls])=>ls.map(n=>`v-${id}-${n}`)),
  ...Object.values(VLOC_ART),...Object.values(WORKSITES).map(w=>w.img),
  'v-gate','v-gate-port','v-camp','v-rumour'].map(n=>`assets/${n}.webp`),
 'assets/place-coach.webp','assets/place-tavern.webp','assets/place-abbey.webp','assets/place-sanitarium.webp',
 'assets/place-smith.webp','assets/place-guild.webp','assets/place-graveyard.webp',
 ...Object.values(CLASSES).map(c=>c.img),...Object.values(ENEMIES).map(e=>e.img),
 ...Object.keys(WALK_ANIM).flatMap(k=>{ const A=WALK_ANIM[k]; return [...Array(A.start+A.loop.length+A.stop)]
  .map((_,i)=>`assets/h-${k}-w${i}.webp`); })] // walk animations
 .filter(src=>!PAINTERS[src]).forEach(src=>{const im=new Image();im.onerror=()=>{im._bad=true;
  console.warn('Hollow Estate: missing asset',src);};im.src=src;IMG[src]=im;
 if(im.decode)im.decode().catch(()=>{});});
pkInstall(IMG); // runtime-drawn figures (scene-paint.js) answer for their old asset keys
/** @returns {Scene} */
function scene(){ if(!SC)SC=/** @type {Scene} */({camX:0,zoom:1,zoomT:1,focusX:VW/2,focusXT:VW/2,shake:0,shakeAmp:0,shakeT:9,shakeDX:1,
 shakeDY:.32,flash:0,flashCol:'255,60,40',
 particles:[],floaters:[],projectiles:[],busy:false,skip:false,speed:DEV_SPEED,partyOff:0,partyOffT:0,doorOff:0,approachCam:0,facing:1,
  focusY:null,focusYT:null,
 walking:0,walkPhase:0,doors:[],objectRect:null,hoverUid:null,hoverDoor:null,selTargetUid:null,
 mapOpen:false,lightOpen:false,lootOpen:false,retreatArm:false,curioChoice:false,suppressAuto:-1,enterT:1,dark:0,transit:null,heartT:0,
  stepAlt:false,
 heroAnim:{},raf:0,lastT:0,ended:false,summary:null,lootPop:false,trapT:0,trapX:0,recoilHero:null,recoilT:0,
 resolveZoom:0,celebrate:0,bgBlur:0,hitStop:0});
 return SC; }
window.HOLLOW_DEV={setSpeed:v=>{scene().speed=clamp(+v||1,.25,4);return scene().speed;},
 get speed(){return scene().speed;},
 /* read-only readouts for testing */
 idlePose:(t,ph,kind,st)=>idlePose(t,ph,kind,st||{}),reduced:()=>reducedMotion(),
 camera:()=>{const s=scene();return{zoom:s._camZoom,x:s._camX,y:s._camY,
  stageShift:s.stageShift||0,shake:s.shake,
  combat:!!(EXP&&EXP.combat),phase:EXP&&EXP.combat?EXP.combat.phase:null};},
 transit:()=>{const s=scene(),tr=s.transit;
  return tr?{p:tr.p,dir:tr.dir,dist:tr.dist,travelled:tr.travelled||0,
   doorOff:s.doorOff,pan:tr.pan||0}:null;}};
function gsleep(ms){ const s=scene(); return new Promise(r=>{
 let t=performance.now(),p=0; // progress is integrated, so a hurry tap changes the rate, never jumps the position
 (function chk(){ const n=performance.now(); p+=(n-t)*s.speed/(s.skip?.12:1)/ms; t=n;
   if(p>=1)r(); else setTimeout(chk,16); })(); }); }
/* Running tweens. The render loop steps them just BEFORE it draws: stepped by their own frame callbacks they ran after the
   draw, so the world on screen was a frame old and scrolled unevenly whenever frame times varied (a phone). The pump's
   own callback keeps them going while no loop runs; whichever comes first in a frame steps them, once. */
/** @type {((now:number)=>void)[]} */ let TWEENS=[];
let tweenAt=-1,tweenRaf=0;
function tweenPump(now){ if(now===tweenAt)return; tweenAt=now;
 const run=TWEENS; TWEENS=[]; // each step puts itself back while unfinished
 for(const f of run)try{ f(now); }catch(e){ console.error(e); } }
function tweenTick(now){ tweenRaf=0; tweenPump(now); if(TWEENS.length&&!tweenRaf)tweenRaf=requestAnimationFrame(tweenTick); }
/** runRate: given for a WALK only, the share of the time it takes while the party runs (s.run). A walk is never
    fast-forwarded: a tap that skipped what came before it (s.skip) must not make the party race home. */
function tween(dur,fn,runRate=0){ const s=scene(); return new Promise(r=>{ let t=performance.now(),p=0;
 (function step(now){ p=Math.min(1,p+Math.max(0,now-t)*s.speed/(runRate?(s.run?runRate:1):s.skip?.15:1)/dur); t=now;
   fn(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2,p);
   if(p<1){ TWEENS.push(step); if(!tweenRaf)tweenRaf=requestAnimationFrame(tweenTick); } else r(); })(t); }); }
/** Particles thrown out from a point; k: their look (FXP, scene-fx-draw.js). */
function burst(x,y,n,col,spd=160,life=.7,size=3,grav=260,k='spark'){ const s=scene();
 if((s.frameMs||16)>30)n=Math.ceil(n/2); if(s.particles.length>460)n=Math.min(n,14);
 for(let i=0;i<n;i++){const a=FR(0,6.283),v=FR(spd*.25,spd);
  s.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-spd*.35,life:FR(life*.5,life),max:life,col,
   size:FR(size*.5,size*1.4)*(k==='spark'?.72:1),grav,k,rot:FR(0,6.28),vr:FR(-8,8)});} }
function motes(x,y,n,col){ const s=scene();
 for(let i=0;i<n;i++)s.particles.push({k:'mote',x:x+FR(-46,46),y:y+FR(-8,14),vx:FR(-14,14),vy:FR(-95,-45),
  life:FR(.7,1.3),max:1.3,col,size:FR(2,4.6),grav:-30}); }
/* the combatant whose cached plate rect sits at (x,y) — floaters use it to
   keep clear of the HP/stress numbers */
function plateUnitAt(x,y){ const C=EXP&&EXP.combat; if(!C)return null; let best=null,bd=1e9;
 for(const u of C.heroes.concat(C.enemies)){ const P=u._plate; if(!P||u.dead)continue;
  if(Math.abs(x-u.x)>Math.max(40,L.spacing*.55)&&Math.abs(x-P.x)>Math.max(40,L.spacing*.55))continue;
  const dd=Math.abs(y-P.top); if(dd<bd){bd=dd;best=u;} }
 return best; }
function dockQuiet(){ const C=EXP&&EXP.combat; return !!(C&&C.phase==='anim'); }
function floater(x,y,text,col='#fff',size=30,bark){ const k=clamp(L.sprite/262,.7,1.12);
 /* short landscape: every floater starts below the plate row (plate
    bottom + cap height + rise), whatever height its caller asked for */
 if(SHORT)y=clamp(y,L.stageTop+118,Math.max(L.stageTop+118,L.stageBot-8));
 /* lane queue: effects landing together on one combatant stack in
    offset lanes with a slight delay instead of printing over each
    other (damage + bleed + stress used to collide into mush) */
 const s=scene(),rise=SHORT?18:56;
 const near=s.floaters.filter(f=>Math.abs(f.x-x)<96&&f.t<(f.life||1.35)*.84&&(bark||!f.quiet));
 const lane=Math.min(4,near.length);
 const sz=Math.round(size*k*(bark?.86:1));
 const gap=near.reduce((a,f)=>a+f.size*.95+5,0);
 let floorOff=0,torso=false;
 if(SHORT)y+=27*lane;
 else{ const up=Math.min(gap,150);
  const pu=plateUnitAt(x,y),P=pu&&pu._plate;
  if(P&&(near.some(f=>f.torso)||(y-sz<P.bot&&y>P.top-2))){ torso=true;
   const hy=pu.homeY!=null?pu.homeY:pu.y,ty=hy-UH(pu)*.55+sz*.4;
   y=Math.min(ty+up,hy-8); floorOff=up; }
  else if(y-up-56<L.stageTop+96){ y+=up; floorOff=up; } else y-=up;
  for(const f of near){
   const fy2=f.y-clamp(f.t/(f.life||1.35),0,1)*rise,minG=(sz+f.size)*.54+7;
   if(Math.abs(y-fy2)<minG)y=torso||fy2<L.stageTop+150?fy2+minG:fy2-minG;
  }
 }
 s.floaters.push({x,y,text,col,size:sz,t:-lane*.13,floorOff,torso,quiet:!!bark,life:bark?.95:1.35}); }
/* Minimal impact shake: a few px, damped out in ~200ms, only on
   meaningful impacts (crits, heavy/lethal blows, death's door, boss
   slams, traps) — never on ordinary hits, targeting or idle. The
   combat camera itself stays locked: no zoom, no pan, ever. Callers
   pass the blow's direction so the jolt reads as recoil, not jitter.
   Reduced motion disables it entirely. */
function shake(m,dx,dy){ if(reducedMotion())return; const s=scene();
 const cap=(EXP&&EXP.combat)?3.6:4.5, amp=Math.min(m,cap);
 const env=(s.shakeAmp||0)*Math.exp(-(s.shakeT||9)*11);
 if(amp<=env*.9)return; // a fresh jolt never stacks on a live one
 s.shakeAmp=amp; s.shakeT=0;
 s.shakeDX=dx!=null?dx:(fxRandom()<.5?-1:1);
 s.shakeDY=dy!=null?dy:.32; }
/** A flash of colour col, strength a. at: the place it comes from (a landed crit: light falling off around it); without it the
    screen's edges flare and the middle stays readable. */
function flash(col,a=.35,at=null){ const s=scene(); s.flashCol=col; s.flash=Math.max(s.flash,a); s.flashAt=at; }
/* red edge vignette for a hero taking a hit (decays in the render loop) */
function vignette(a){ const s=scene(); s.vig=Math.max(s.vig||0,a); }
let _bannerT=0;
 // pending hide-timer of the banner
/** Announce a line to screen readers (polite live region in the expedition shell). */
let _srT=0;
/* Announcements are queued, never overwritten: each line is read for a moment before the next replaces it. */
const _srQ=[]; let _srBusy=false;
function srSay(text){ const el=$('#sr-live'); if(!el||!text)return; const t=String(text).replace(/<[^>]*>/g,'');
 if(_srQ[_srQ.length-1]===t)return; _srQ.push(t); if(_srQ.length>4)_srQ.shift(); if(!_srBusy)srPump(); }
function srPump(){ const el=$('#sr-live'); const t=_srQ.shift(); if(!el||t==null){ _srBusy=false; return; }
 _srBusy=true; el.textContent=''; clearTimeout(_srT);
 _srT=setTimeout(()=>{ el.textContent=t; setTimeout(srPump,Math.min(3500,900+t.length*35)); },60); }
/** Tap on a banner dismisses it. */
function dismissBanner(){ const el=$('#banner'); if(!el)return; clearTimeout(_bannerT); el.className=''; }
/** A big centred banner. dur is game time (shortened by game speed) unless real: text that must be read keeps real time. */
/** How long a banner stays, in real time. Round and turn announcements in a fight are routine and keep their short, game-speed
 *  scaled time. Everything else has to be read: time grows with the text (about 55 ms a character), longer on the road, where
 *  a message can mean something. The passed duration is the floor. Tapping the banner dismisses it. */
function bannerMs(main,sub,dur,real){ const inFight=!!(EXP&&EXP.combat);
 if(inFight&&/^ROUND |’S TURN$/.test(main))return real?dur:dur/scene().speed;
 const n=(main+' '+sub).replace(/<[^>]*>/g,'').length;
 const read=inFight?clamp(1800+n*50,3000,6000):clamp(2200+n*60,4000,9000);
 return Math.max(dur,read); }
function showBanner(main,sub='',danger=false,dur=1700,real=false){ const el=$('#banner'); if(!el)return; srSay(main+(sub?'. '+sub:''));
 el.className='show'+(danger?' danger':'');
 el.innerHTML=`<div class="b-main">${main}</div>${sub?`<div class="b-sub">${sub}</div>`:''}`;
 clearTimeout(_bannerT); _bannerT=setTimeout(()=>{el.className='';},bannerMs(main,sub,dur,real)); }
let narrTimer=null;
let curHint='';
/* On a phone, outside a fight, a line stays until the party moves on (narrRelease): it is not read in 4s, and its strip
   keeps its height, so the stage never jumps when it hides. Wider screens and fights keep the timed line. */
function narrate(text,dur=4600){ const el=$('#narrator'); if(!el)return; srSay(text);
 if(settings().narration===false){ narrRelease(); return; } // switched off in Settings: the hint line still shows
 el.innerHTML=`<div class="n-text">“${text}”</div>`; el.classList.add('show'); syncMid();
 clearTimeout(narrTimer); if(PORTRAIT&&EXP&&!EXP.combat)return;
 narrTimer=setTimeout(narrRelease,dur); }
function narrRelease(){ const el=$('#narrator'); if(!el)return; clearTimeout(narrTimer); el.classList.remove('show');
 syncMid(); guidePump(); } // syncMid keeps the hint in one strip only (never hintbar AND narrator)
/** Dock text is only replaced when it changes, so its rise-in (CSS dockIn) plays once per new line, not on every HUD update. */
function setDockHTML(el,html){ if(el.innerHTML!==html)el.innerHTML=html; }
/* during combat animations the dock's status row carries the last log
   line itself, so the hint strip and narrator hint stay quiet then */
function hint(text){ curHint=text||'';
 const el=$('#hintbar');
 if(el&&el.textContent!==curHint){ el.textContent=curHint; // a new hint in a visible strip rises in like the buttons
  if(el.classList.contains('on')&&curHint&&!reducedMotion())el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,
   transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.7,.2,1)'}); }
 const nar=$('#narrator');
 if(nar&&!nar.classList.contains('show'))
  setDockHTML(nar,curHint&&!dockQuiet()?`<div class="n-hint">${curHint}</div>`:'');
 syncMid(); }
function syncMid(){ const pv=$('#preview'),ab=$('#action-bar'),hb=$('#hintbar'); if(!pv)return;
 const nt=$('#narrator'),told=!!(nt&&nt.classList.contains('show')&&EXP&&!EXP.combat); // walking: one line of text at a time
 const show=pv.innerHTML?'preview':ab.innerHTML?'action':hb.textContent&&!dockQuiet()&&!told?'hint':'';
 pv.classList.toggle('on',show==='preview');
 ab.classList.toggle('on',show==='action');
 hb.classList.toggle('on',show==='hint');
 // the hint lives in exactly one strip: when the midstrip shows it, the
 // narrator strip stays clear instead of repeating the same line
 const nar=$('#narrator');
 if(nar&&!nar.classList.contains('show'))
  setDockHTML(nar,(show!=='hint'&&curHint&&!dockQuiet())?`<div class="n-hint">${curHint}</div>`:''); }

registerFns({dismissBanner});
