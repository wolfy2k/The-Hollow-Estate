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
let L={efloor:0,top:52,dock:150,dockRef:150,sprite:300,spacing:150,gap:230,rankDy:16,name:14,
 doorFloor:560,objFloor:560,stageTop:52,stageBot:570,centerX:640};
const RANK_SCALE=[1,.99,.98,.97];
 // ≤3% — a depth whisper, feet stay level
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
let _layoutKey='',_layoutWH='';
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
 const combat=!!(EXP&&EXP.combat);
 const key=w+'x'+h+'|'+top+'|'+dock+'|'+combat+'|'+((G&&G.settings&&G.settings.text)||1);
 if(key===_layoutKey)return;
 // a window resize or rotation never re-stages mid-animation: it waits for the next turn (text size and dock changes do apply)
 if(_layoutKey&&EXP&&EXP.combat&&EXP.combat.phase==='anim'&&_layoutWH!==w+'x'+h)return;
 _layoutKey=key; _layoutWH=w+'x'+h;
 const wasPortrait=PORTRAIT,oldW=VW;
 VW=w;VH=h;PORTRAIT=portrait;SHORT=short;
 L.top=top; L.dock=dock;
 const shell=$('.game-shell');
 if(shell){shell.style.setProperty('--top-h',L.top+'px');
  shell.style.setProperty('--dock-h',L.dock+'px');}
 /* Combat staging anchors to the REFERENCE dock (--dock-ref: the
    player-turn dock height for this orientation, plus the safe-area
    padding the live dock carries), never to the dock's live height.
    The dock itself is content-sized — one compact status row on enemy
    turns — and the painted foreground fills the space it gives back,
    while the ground line stays exactly where the player turn put it. */
 let dockRef=portrait?150:short?112:150;
 if(shell&&dk){ const cs=getComputedStyle(shell);
  /* Portrait exploration has no skill grid, so it has its own, smaller reference (--dock-ref-explore: the
     narration line + two button rows). Like combat it is FIXED: a shorter dock shows painted road under
     the feet, a taller one overlays the foreground, and the heroes never jump between dock states. */
  const ex=portrait&&!combat,v=n=>cs.getPropertyValue(n);
  const ref=parseFloat(v(ex?'--dock-ref-explore':'--dock-ref'));
  const scaled=parseFloat(v(ex?'--dock-text-explore':'--dock-text'))||0;
  const text=(G&&G.settings&&G.settings.text)||1;
  const pad=parseFloat(getComputedStyle(dk).paddingBottom)||0;
  if(ref>0)dockRef=ref+scaled*(text-1)+pad; }
 L.dockRef=dockRef;
 L.stageTop=L.top; L.stageBot=h-dockRef; L.centerX=w/2;
 layoutStage(w);
 layoutCamera(w,wasPortrait,oldW);
}
/* Ground baselines, spacing, sprite height and label scale. */
function layoutStage(w){
 const staging=L.stageBot-L.stageTop;
 L.spacing=PORTRAIT?clamp((w-112)/3.55,64,118):clamp((w-180)/8,62,160);
 L.name=clamp(L.spacing*.155,11.5,14.5)*clamp((G&&G.settings&&G.settings.text)||1,.9,1.3);
 if(!PORTRAIT){
  FLOOR=EFLOOR=L.stageBot-35;
  L.gap=L.spacing*2; // a clear no-man's-land between the lines (was 1.55)
  L.sprite=clamp(Math.min(FLOOR-L.stageTop-56,L.spacing*1.74),SHORT?72:104,330);
 }else{
  // the enemy row gets close to an even share with the party (each side: plate + figure), so
  // enemies are not squeezed to thumbnails under their plates on a phone-height stage
  EFLOOR=L.stageTop+staging*.385;
  FLOOR=L.stageBot-34;
  L.efloor=L.stageTop+Math.max(staging*.385,(staging-44)*.455);
  // narrow enough that all four sprites AND their plates fit the width
  // with margin (412px phone: spacing ~84, edge plates end ~40px inside)
  L.gap=FLOOR-EFLOOR;
  // Short portrait stages must shrink figures rather than stack both sides' plates over one another.
  const plateRoom=124+60*Math.max(0,((G&&G.settings&&G.settings.text)||1)-1);
  L.sprite=clamp(Math.min(L.efloor-L.stageTop-54,(FLOOR-L.efloor)-plateRoom,L.spacing*2.12),44,240);
  if(EXP&&EXP.combat)layoutPortraitCombat(staging);
  const sh=$('.game-shell');
  if(sh){ // the band: below the signpost/enemy feet, above the party plates (their top is the hard limit, never covered)
   const bTop=EFLOOR+28,plateTop=FLOOR-L.sprite-84,zone=plateTop-bTop;
   const bh=clamp(Math.round(zone+16),48,72); // up to 16px of foot/shadow zone may sit under the panel's top edge
   sh.style.setProperty('--banner-y',Math.round(plateTop-2-bh/2)+'px');
   sh.style.setProperty('--banner-h',bh+'px'); sh.style.setProperty('--banner-lines',bh>=60?'2':'1'); }
 }
 L.rankDy=0; // ranks share one ground line — no height ramp
 L.doorFloor=PORTRAIT?EFLOOR+34:FLOOR;
 L.objFloor=PORTRAIT?EFLOOR+38:FLOOR;
}
/* Budget both complete rows: plate + head clearance + figure + rank badge, then an empty central gap. */
function layoutPortraitCombat(staging){
 const headGap=compactCombatRanks()?8:13;
 const heroHead=combatPlateHeight('hero')+headGap,enemyHead=combatPlateHeight('enemy')+headGap;
 const gap=clamp(staging*.065,32,48),badge=compactCombatRanks()?10:38,bottom=compactCombatRanks()?14:42;
 const room=(staging-3-bottom-heroHead-enemyHead-badge-gap)/2;
 FLOOR=L.stageBot-bottom;
 EFLOOR=L.efloor=L.stageTop+3+enemyHead+Math.max(24,room);
 L.sprite=clamp(Math.min(room,L.spacing*2.12),24,240);
 L.gap=FLOOR-EFLOOR;
}
/* On very short stages badges sit beside the feet, not in two extra strips beneath them. */
function compactCombatRanks(){ return PORTRAIT&&!!(EXP&&EXP.combat)&&L.stageBot-L.stageTop<400; }
function combatBadgeY(u){ return compactCombatRanks()?u.homeY-4:Math.min(L.stageBot-11,u.homeY+24); }
/* Keep camera centred across orientation or initial resize. */
function layoutCamera(w,wasPortrait,oldW){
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
 if(EXP&&EXP.combat){ layoutCombat(); if(wasPortrait!==PORTRAIT&&typeof updateHUD==='function')updateHUD(); }
}
/* One level ground line per side: every rank's feet and shadow sit on the
   same baseline; only horizontal position (and ≤3% scale) separates ranks. */
function heroPos(i){ if(PORTRAIT)return{x:L.centerX+(1.5-i)*L.spacing, // rank 1 stands rightmost, as in landscape (reads 4·3·2·1)
   y:FLOOR,scale:RANK_SCALE[i]};
 return{x:L.centerX-L.gap/2-i*L.spacing,y:FLOOR,scale:RANK_SCALE[i]}; }
function enemyPos(i){ if(PORTRAIT)return{x:L.centerX+(i-1.5)*L.spacing,
   y:L.efloor||EFLOOR,scale:RANK_SCALE[i]};
 return{x:L.centerX+L.gap/2+i*L.spacing,y:FLOOR,scale:RANK_SCALE[i]}; }
function partyPos(i){ const s=scene();
 if(PORTRAIT){const p=heroPos(i);
  return{x:p.x+s.partyOff*.22,y:FLOOR,scale:p.scale};}
 return{x:VW*.445-i*L.spacing*.94+s.partyOff,
  y:FLOOR,scale:RANK_SCALE[i]}; }
function objectX(){ const s=scene();
 if(isExterior()){ const roadObj=!!s.extRoadObj;
  return (PORTRAIT?VW*(roadObj?.50:.78):VW*(roadObj?.74:.87))+s.doorOff; }
 return (PORTRAIT?VW*.5:VW*.765)+s.doorOff; }
/* Enemy ranks spread by each figure's drawn width: adjacent figures overlap
   at most ~15% of the narrower one. Landscape: the front enemy stays at the
   centre gap and the row grows outward; if it would leave the screen it
   first slides toward the centre gap (a little), then compresses. Portrait:
   the row is centred and compressed to fit. Never below the plain rank
   spacing, never off-screen. Pure layout — no rules, no RNG. */
function enemyXs(list){ const n=list.length,base=list.map((u,i)=>enemyPos(i).x);
 // portrait: a short line (1-3 foes, or after a kill) is centred on the screen, not left-packed in the 4-rank slots
 if(n<2)return PORTRAIT&&n?[L.centerX]:base;
 const ws=list.map(u=>{ const im=IMG[u.img],asp=im&&im.naturalWidth&&im.naturalHeight?im.naturalWidth/im.naturalHeight:.7;
  return UH(u)*asp*.86; });
 const d=[]; for(let i=0;i<n-1;i++){ const a=ws[i],b=ws[i+1];
  d.push(Math.max(L.spacing,(a+b)/2-.08*Math.min(a,b))); }
 const m=6,tot=d.reduce((a,b)=>a+b,0);
 const mid=PORTRAIT?L.centerX:(base[0]+base[n-1])/2; let x0=PORTRAIT?mid-tot/2:base[0];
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
 if(PORTRAIT&&EXP&&EXP.combat)cap=refY-L.stageTop-combatPlateHeight(u.side)-(compactCombatRanks()?11:16);
 // enemies: keep the drawn width (height x aspect) under maxW sprite-heights (data-enemies.js, default .7), so wide art is shrunk
 const en=u.side==='enemy'?ENEMIES[u.key]:null,iw=en?IMG[u.img]:null;
 if(en&&iw&&iw.naturalWidth)cap=Math.min(cap,(en.maxW||.7)*L.sprite*(u.scale||1)*iw.naturalHeight/iw.naturalWidth);
 // wide sprites (the Hound) must not clip at the portrait edge ranks
 if(PORTRAIT){ const im=IMG[u.img];
  if(im&&im.naturalWidth&&im.naturalHeight)
   cap=Math.min(cap,L.spacing*2.15*im.naturalHeight/im.naturalWidth); }
 /* the floor is low on purpose: in very short landscape (browser chrome
    present) the sprite must shrink to the headroom cap, not overflow
    upward and push its plate under the toolbar */
 return Math.max(PORTRAIT&&EXP&&EXP.combat?24:44,Math.min(base,cap)); }
function fy(u,off=30){
 /* short landscape has no headroom above the plates, so floaters live
    over the torso — clear of the plate row — instead of being clamped
    up into it (skill names and +HP used to sit on the plates) */
 if(SHORT){ const h=UH(u); return u.y-h+clamp(h*.62,44,70)-clamp((off-40)*.1,0,6); }
 return Math.max(L.stageTop+38,u.y-UH(u)-off-30); }
function cy(u){ return u.y-UH(u)*.6; }
function objTopY(off=26){ return L.objFloor-L.sprite*1.02-off; }
