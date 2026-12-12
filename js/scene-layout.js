/* The Hollow Estate — Ještěd · js/scene-layout.js
   Expedition canvas scene: layout engine, camera/planes, settings, tween/timing helpers.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== EXPEDITION — CANVAS GAME ============================== */
/* ---- layout engine -------------------------------------------------
   The stage is the real screen, in CSS pixels. The top bar and the
   bottom dock are measured from the DOM and reserved; combat and
   exploration are staged only in the band between them, so HUD can
   never cover a character. Every combatant on a side stands on one
   common horizontal ground line — feet and shadows level, ranks told
   apart by horizontal position and a whisper of scale, never by
   height (a height ramp reads as a hillside, not depth). Portrait:
   enemies on an upper line, heroes on a lower one, open ground
   between. Landscape: heroes left, enemies right, same floor. */
let VW=1280,VH=720,FLOOR=560,EFLOOR=560,PORTRAIT=false,SHORT=false;
let L={top:52,dock:150,dockRef:150,sprite:300,spacing:150,gap:230,rankDy:16,name:14,
 doorFloor:560,objFloor:560,stageTop:52,stageBot:570,centerX:640};
const RANK_SCALE=[1,.99,.98,.97]; // ≤3% — a depth whisper, feet stay level
/* Parallax planes, as fractions of ground travel (camX). Things in the
   same physical plane share one speed, exactly: the far hall (fog,
   light shafts) is slowest; the WALL plane — corridor wall painting
   and its dressing (portraits, banners; the painting itself carries
   pilasters, sconces, panelling, wainscot) — moves as one; floor
   seams at the party's feet move at full travel so strides never
   slide; near foreground wisps/debris are fastest.
   Doors, plaques and room furniture are part of their room's wall,
   never of the party and never of the corridor: on departure the
   whole origin room — painting, props, doors, object — scrolls away
   opposite the travel direction at wall-plane velocity while the
   party leaves it behind, fading as the corridor takes over; the
   corridor itself shows no doors at all (pure travel, nothing to do
   there); on arrival the destination room scrolls in from ahead at
   the same wall velocity, its doors approaching with its painting
   and coming to rest at staging exactly as the party stops. Door
   velocity therefore equals room-painting and corridor-wall velocity
   at every frame of both beats — no door motion relative to its
   painting, and none glued to the party. Standing in a room the
   painting rests at the far-plane pan (camX*far) and doors rest at
   doorOff; the transit anchors below start and end exactly on those
   resting values, so neither beat pops. */
const PARALLAX={far:.30,wall:.72,floor:1,fore:1.15};
/* World-anchored room offset during corridor travel: departure doors
   recede from their staging position, arrival doors approach it from
   ahead; both move at -dir*wall per pixel travelled, monotonically,
   and arrival lands on exactly 0. */
function transitOff(s){ const tr=s.transit; if(!tr)return s.doorOff;
 const travelled=tr.travelled||0;
 return tr.p<.5?(tr.door0||0)-tr.dir*travelled*PARALLAX.wall
               :tr.dir*(tr.dist-travelled)*PARALLAX.wall; }
/* Room-painting pan, anchored so the painting shares the doors' wall
   velocity through both transition beats and rests at camX*far when
   standing (drawCover places the painting at base-pan, so its screen
   velocity is -d(pan) = the doors' velocity, exactly). */
function roomPan(s){ const tr=s.transit;
 if(!tr)return s.camX*PARALLAX.far;
 const travelled=tr.travelled||0;
 return tr.p<.5?tr.cam0*PARALLAX.far+tr.dir*travelled*PARALLAX.wall
               :(tr.cam0+tr.dir*tr.dist)*PARALLAX.far
                -tr.dir*(tr.dist-travelled)*PARALLAX.wall; }
let _layoutKey='';
function setLayout(w,h){
 // transient zero/huge sizes during a fullscreen or rotate transition
 // must never collapse the staging: keep the last good layout until a
 // sane size settles
 if(!(w>=120&&h>=120&&w<=12000&&h<=12000))return;
 const portrait=w<h*1.02,short=!portrait&&h<=540;
 const tb=$('#topbar'),dk=$('#dock');
 const top=tb?tb.offsetHeight:(portrait?86:short?38:52);
 const dock=dk?dk.offsetHeight:(portrait?160:short?122:150);
 // called every frame: bail out when nothing changed, so we never write
 // CSS vars or force layout mid-frame (a flicker/jank source on phones)
 const key=w+'x'+h+'|'+top+'|'+dock+'|'+(document.body.classList.contains('maximized')?1:0)+'|'+((G&&G.settings&&G.settings.text)||1);
 if(key===_layoutKey)return; _layoutKey=key;
 const wasPortrait=PORTRAIT,oldW=VW;
 VW=w;VH=h;PORTRAIT=portrait;SHORT=short;
 L.top=top; L.dock=dock;
 const shell=$('.game-shell');
 if(shell){shell.style.setProperty('--top-h',L.top+'px');
  shell.style.setProperty('--dock-h',L.dock+'px');}
 /* The staging band anchors to the REFERENCE dock (--dock-ref: the
    player-turn dock height for this orientation, plus the safe-area
    padding the live dock carries), never to the dock's live height.
    The dock itself is content-sized — one compact status row on enemy
    turns — and the painted foreground fills the space it gives back,
    while the ground line stays exactly where the player turn put it. */
 let dockRef=portrait?150:short?112:150;
 if(shell&&dk){ const cs=getComputedStyle(shell);
  const ref=parseFloat(cs.getPropertyValue('--dock-ref'));
  const pad=parseFloat(getComputedStyle(dk).paddingBottom)||0;
  if(ref>0)dockRef=ref+pad; }
 L.dockRef=dockRef;
 L.stageTop=L.top; L.stageBot=h-dockRef; L.centerX=w/2;
 const staging=L.stageBot-L.stageTop;
 if(!PORTRAIT){
  FLOOR=EFLOOR=L.stageBot-28;
  L.spacing=clamp((w-180)/8,62,160);
  L.gap=L.spacing*2; // a clear no-man's-land between the lines (was 1.55)
  L.sprite=clamp(Math.min(FLOOR-L.stageTop-56,L.spacing*1.74),SHORT?72:104,330);
 }else{
  EFLOOR=L.stageTop+staging*.40;
  FLOOR=L.stageBot-26;
  // narrow enough that all four sprites AND their plates fit the width
  // with margin (412px phone: spacing ~84, edge plates end ~40px inside)
  L.spacing=clamp((w-112)/3.55,64,118);
  L.gap=FLOOR-EFLOOR;
  L.sprite=clamp(Math.min(EFLOOR-L.stageTop-52,(FLOOR-EFLOOR)-88,L.spacing*2.12),104,252);
 }
 L.rankDy=0; // ranks share one ground line — no height ramp
 L.doorFloor=PORTRAIT?EFLOOR+34:FLOOR;
 L.objFloor=PORTRAIT?EFLOOR+38:FLOOR;
 L.name=clamp(L.spacing*.155,11.5,14.5)*clamp((G&&G.settings&&G.settings.text)||1,.9,1.25);
 const sc=scene();
 // a centred camera stays centred across first layout/resize (the scene
 // is born at a default 1280 wide; without this desktop staging sat
 // shifted right with the right-hand door clipped)
 if(wasPortrait!==PORTRAIT||sc.focusXT==null||Math.abs(sc.focusXT-oldW/2)<.5){
  sc.focusX=sc.focusXT=w/2;
  sc.focusY=sc.focusYT=(L.stageTop+L.stageBot)/2;}
 // HUD bands change height between exploration and combat; in portrait the
 // camera always centres on the current staging band so nothing drifts
 // under the top bar or dock
 if(PORTRAIT)sc.focusYT=(L.stageTop+L.stageBot)/2;
 if(EXP&&EXP.combat)layoutCombat();
}
/* One level ground line per side: every rank's feet and shadow sit on the
   same baseline; only horizontal position (and ≤3% scale) separates ranks. */
function heroPos(i){ if(PORTRAIT)return{x:L.centerX+(i-1.5)*L.spacing,
   y:FLOOR,scale:RANK_SCALE[i]};
 return{x:L.centerX-L.gap/2-i*L.spacing,y:FLOOR,scale:RANK_SCALE[i]}; }
function enemyPos(i){ if(PORTRAIT)return{x:L.centerX+(i-1.5)*L.spacing,
   y:EFLOOR,scale:RANK_SCALE[i]};
 return{x:L.centerX+L.gap/2+i*L.spacing,y:FLOOR,scale:RANK_SCALE[i]}; }
function partyPos(i){ const s=scene();
 if(PORTRAIT){const p=heroPos(i);
  return{x:p.x+s.partyOff*.22,y:FLOOR,scale:p.scale};}
 return{x:VW*.445-i*L.spacing*.94+s.partyOff,
  y:FLOOR,scale:RANK_SCALE[i]}; }
function objectX(){ return (PORTRAIT?VW*.5:VW*.765)+scene().doorOff; }
/* Enemy ranks spread by each figure's drawn width: adjacent figures overlap
   at most ~15% of the narrower one. Landscape: the front enemy stays at the
   centre gap and the row grows outward; if it would leave the screen it
   first slides toward the centre gap (a little), then compresses. Portrait:
   the row is centred and compressed to fit. Never below the plain rank
   spacing, never off-screen. Pure layout — no rules, no RNG. */
function enemyXs(list){ const n=list.length,base=list.map((u,i)=>enemyPos(i).x);
 if(n<2)return base;
 const ws=list.map(u=>{ const im=IMG[u.img],asp=im&&im.naturalWidth&&im.naturalHeight?im.naturalWidth/im.naturalHeight:.7;
  return UH(u)*asp*.86; });
 const d=[]; for(let i=0;i<n-1;i++){ const a=ws[i],b=ws[i+1];
  d.push(Math.max(L.spacing,(a+b)/2-.15*Math.min(a,b))); }
 const m=6,tot=d.reduce((a,b)=>a+b,0);
 const mid=(base[0]+base[n-1])/2; let x0=PORTRAIT?mid-tot/2:base[0];
 if(!PORTRAIT){ // a wide front enemy (the Hound) must not reach into the front hero: keep a visible gap between their edges
  const C=EXP&&EXP.combat,hf=C&&C.heroes[0];
  if(hf){ const im=IMG[hf.img],asp=im&&im.naturalWidth&&im.naturalHeight?im.naturalWidth/im.naturalHeight:.7;
   const hw=UH(hf)*asp*.95,front=heroPos(0).x+hw/2+16+ws[0]/2; if(front>x0)x0=front; } }
 if(PORTRAIT){ const room=VW-2*m-ws[0]/2-ws[n-1]/2,tw=tot;
  if(tw>room&&room>0){ const k=room/tw; for(let i=0;i<d.length;i++)d[i]=Math.max(d[i]*k,L.spacing*.6); }
  const t2=d.reduce((a,b)=>a+b,0); x0=clamp(mid-t2/2,m+ws[0]/2,Math.max(m+ws[0]/2,VW-m-ws[n-1]/2-t2)); }
 else{ let right=x0+tot+ws[n-1]/2;
  if(right>VW-m){ const sh=Math.min(right-(VW-m),L.gap*.22); x0-=sh; right-=sh;
   if(right>VW-m){ const k=Math.max(.55,(VW-m-ws[n-1]/2-x0)/tot); for(let i=0;i<d.length;i++)d[i]=Math.max(d[i]*k,L.spacing*.7); } } }
 const out=[x0]; for(let i=0;i<d.length;i++)out.push(out[i]+d[i]);
 return out; }
function UH(u){ const base=L.sprite*(u.key==='steward'?1.36:u.big?1.16:u.small?.74:1)*(u.scale||1);
 // reserve real headroom above the sprite for the whole stat plate, so the
 // plate sits clear of the body instead of stacking down over head and torso
 const refY=u.homeY!=null?u.homeY:(u.y!=null?u.y:FLOOR);
 let cap=refY-L.stageTop-(u.side==='hero'?82:72);
 // wide sprites (the Hound) must not clip at the portrait edge ranks
 if(PORTRAIT){ const im=IMG[u.img];
  if(im&&im.naturalWidth&&im.naturalHeight)
   cap=Math.min(cap,L.spacing*2.15*im.naturalHeight/im.naturalWidth); }
 /* the floor is low on purpose: in very short landscape (browser chrome
    present) the sprite must shrink to the headroom cap, not overflow
    upward and push its plate under the toolbar */
 return Math.max(44,Math.min(base,cap)); }
function fy(u,off=30){
 /* short landscape has no headroom above the plates, so floaters live
    over the torso — clear of the plate row — instead of being clamped
    up into it (skill names and +HP used to sit on the plates) */
 if(SHORT){ const h=UH(u); return u.y-h+clamp(h*.62,44,70)-clamp((off-40)*.1,0,6); }
 return Math.max(L.stageTop+38,u.y-UH(u)-off-30); }
function cy(u){ return u.y-UH(u)*.6; }
function objTopY(off=26){ return L.objFloor-L.sprite*1.02-off; }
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
function applySettings(){ const st=settings(); document.documentElement.style.setProperty('--ts',st.text||1); document.body.classList.toggle('reduce-motion',!!st.motion); }
/** @type {Scene} */ let SC=null;
const IMG={};
['assets/hall.webp','assets/corridor.webp','assets/boss-hall.webp','assets/deep-hall.webp','assets/deep-winter.webp','assets/title.webp','assets/village.webp','assets/village-scene.webp',
 'assets/place-coach.webp','assets/place-tavern.webp','assets/place-abbey.webp','assets/place-sanitarium.webp',
 'assets/place-smith.webp','assets/place-guild.webp','assets/place-shop.webp','assets/place-graveyard.webp','assets/place-gate.webp',
 ...Object.values(CLASSES).map(c=>c.img),...Object.values(ENEMIES).map(e=>e.img)]
 .forEach(src=>{const im=new Image();im.onerror=()=>{im._bad=true;console.warn('Hollow Estate: missing asset',src);};im.src=src;IMG[src]=im;
 if(im.decode)im.decode().catch(()=>{});});
/** @returns {Scene} */
function scene(){ if(!SC)SC=/** @type {Scene} */({camX:0,zoom:1,zoomT:1,focusX:VW/2,focusXT:VW/2,shake:0,shakeAmp:0,shakeT:9,shakeDX:1,shakeDY:.32,flash:0,flashCol:'255,60,40',
 particles:[],floaters:[],projectiles:[],busy:false,skip:false,speed:DEV_SPEED,partyOff:0,partyOffT:0,doorOff:0,approachCam:0,facing:1,focusY:null,focusYT:null,
 walking:0,walkPhase:0,doors:[],objectRect:null,hoverUid:null,hoverDoor:null,selTargetUid:null,
 mapOpen:false,retreatArm:false,curioChoice:false,suppressAuto:-1,enterT:1,dark:0,corridorA:0,bgDip:0,wallScroll:0,transit:null,heartT:0,stepAlt:false,
 heroAnim:{},raf:0,lastT:0,ended:false,summary:null,lootPop:false,trapT:0,trapX:0,recoilHero:null,recoilT:0,
 resolveZoom:0,celebrate:0,bgBlur:0,hitStop:0});
 return SC; }
window.HOLLOW_DEV={setSpeed:v=>{scene().speed=clamp(+v||1,.25,4);return scene().speed;},
 get speed(){return scene().speed;},
 /* read-only transit readout for testing: door offset, painting pan
    and corridor-wall scroll must share one velocity through a walk */
 idlePose:(t,ph,kind,st)=>idlePose(t,ph,kind,st||{}),reduced:()=>reducedMotion(),
 camera:()=>{const s=scene();return{zoom:s._camZoom,x:s._camX,y:s._camY,
  stageShift:s.stageShift||0,shake:s.shake,
  combat:!!(EXP&&EXP.combat),phase:EXP&&EXP.combat?EXP.combat.phase:null};},
 transit:()=>{const s=scene(),tr=s.transit;
  return tr?{p:tr.p,dir:tr.dir,dist:tr.dist,travelled:tr.travelled||0,
   doorOff:s.doorOff,roomPan:roomPan(s),wallScroll:s.wallScroll,
   corridorA:s.corridorA}:null;}};
function gsleep(ms){ const s=scene(); return new Promise(r=>{
 const t0=performance.now();
 (function chk(){ const eff=ms/s.speed*(s.skip?.12:1);
   if(performance.now()-t0>=eff)r(); else setTimeout(chk,16); })(); }); }
function tween(dur,fn){ const s=scene(); return new Promise(r=>{ const t0=performance.now();
 (function step(now){ let p=(now-t0)/(dur/s.speed*(s.skip?.15:1)); if(p>1)p=1;
   fn(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2,p);
   if(p<1)requestAnimationFrame(step); else r(); })(t0); }); }
function burst(x,y,n,col,spd=160,life=.7,size=3,grav=260){ const s=scene();
 if((s.frameMs||16)>30)n=Math.ceil(n/2); if(s.particles.length>460)n=Math.min(n,14);
 for(let i=0;i<n;i++){const a=R(0,6.283),v=R(spd*.25,spd);
  s.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-spd*.35,life:R(life*.5,life),max:life,col,size:R(size*.5,size*1.4),grav});} }
function motes(x,y,n,col){ const s=scene();
 for(let i=0;i<n;i++)s.particles.push({x:x+R(-46,46),y:y+R(-8,14),vx:R(-14,14),vy:R(-95,-45),
  life:R(.7,1.3),max:1.3,col,size:R(2,4.6),grav:-30}); }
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
 const s=scene();
 const near=s.floaters.filter(f=>Math.abs(f.x-x)<90&&f.t<.7&&(bark||!f.quiet));
 const lane=Math.min(4,near.length);
 const sz=Math.round(size*k*(bark?.86:1));
 // step each lane by the height of what is already there, so big numbers never overprint small tags
 const gap=near.reduce((a,f)=>a+f.size*.95+4,0);
 let floorOff=0,torso=false;
 if(SHORT)y+=27*lane;
 else{ const up=Math.min(gap,150);
  /* plate-aware: a floater whose spawn box lands in its owner's plate band
     (or follows one that did) goes on the torso, and later tags stack
     DOWN from it — damage first, status tags below, never over HP/stress */
  const pu=plateUnitAt(x,y),P=pu&&pu._plate;
  if(P&&(near.some(f=>f.torso)||(y-sz<P.bot&&y>P.top-2))){ torso=true;
   const hy=pu.homeY!=null?pu.homeY:pu.y,ty=hy-UH(pu)*.55+sz*.4;
   y=Math.min(ty+up,hy-8); floorOff=up; }
  // no headroom (tall heroes, plates at the top): stack downward over the torso instead
  // (a floater also rises ~56px while it lives, hence the allowance)
  else if(y-up-56<L.stageTop+96){ y+=up; floorOff=up; } else y-=up; }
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
 s.shakeDX=dx!=null?dx:(Math.random()<.5?-1:1);
 s.shakeDY=dy!=null?dy:.32; }
function flash(col,a=.35){ const s=scene(); s.flashCol=col; s.flash=Math.max(s.flash,a); }
/* red edge vignette for a hero taking a hit (decays in the render loop) */
function vignette(a){ const s=scene(); s.vig=Math.max(s.vig||0,a); }
let _bannerT=0; // pending hide-timer of the banner
function showBanner(main,sub='',danger=false,dur=1700){ const el=$('#banner'); if(!el)return;
 el.className='show'+(danger?' danger':'');
 el.innerHTML=`<div class="b-main">${main}</div>${sub?`<div class="b-sub">${sub}</div>`:''}`;
 clearTimeout(_bannerT); _bannerT=setTimeout(()=>{el.className='';},dur/scene().speed); }
let narrTimer=null;
let curHint='';
function narrate(text,dur=4600){ const el=$('#narrator'); if(!el)return;
 el.innerHTML=`<div class="n-text">“${text}”</div>`; el.classList.add('show');
 clearTimeout(narrTimer); narrTimer=setTimeout(()=>{el.classList.remove('show');
  el.innerHTML=curHint&&!dockQuiet()?`<div class="n-hint">${curHint}</div>`:''; guidePump();},dur); }
/* during combat animations the dock's status row carries the last log
   line itself, so the hint strip and narrator hint stay quiet then */
function hint(text){ curHint=text||'';
 const el=$('#hintbar'); if(el)el.textContent=curHint;
 const nar=$('#narrator');
 if(nar&&!nar.classList.contains('show'))
  nar.innerHTML=curHint&&!dockQuiet()?`<div class="n-hint">${curHint}</div>`:'';
 syncMid(); }
function syncMid(){ const pv=$('#preview'),ab=$('#action-bar'),hb=$('#hintbar'); if(!pv)return;
 const show=pv.innerHTML?'preview':ab.innerHTML?'action':hb.textContent&&!dockQuiet()?'hint':'';
 pv.classList.toggle('on',show==='preview');
 ab.classList.toggle('on',show==='action');
 hb.classList.toggle('on',show==='hint');
 // the hint lives in exactly one strip: when the midstrip shows it, the
 // narrator strip stays clear instead of repeating the same line
 const nar=$('#narrator');
 if(nar&&!nar.classList.contains('show'))
  nar.innerHTML=(show!=='hint'&&curHint&&!dockQuiet())?`<div class="n-hint">${curHint}</div>`:''; }
