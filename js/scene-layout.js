/* The Hollow Estate · js/scene-layout.js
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
let L={efloor:0,msgY:0,top:52,dock:150,dockRef:150,sprite:300,walk:300,fight:300,spacing:150,gap:230,rankDy:16,name:14,
 doorFloor:560,objFloor:560,stageTop:52,stageBot:570,centerX:640};
const RANK_SCALE=[1,.99,.98,.97];
 // ≤3% — a depth whisper, feet stay level
/* How far a room's object slides (per px of camera) when the party steps up to it. In the estate every other layer follows from
   that slide through the perspective model (intPan, scene-interior.js). */
const PARALLAX={far:.30};
let _layoutKey='',_layoutWH='';
function setLayout(w,h){
 if(replayMini()){ w=MINI.w; h=MINI.h; }
 // transient zero/huge sizes during a fullscreen or rotate transition
 // must never collapse the staging: keep the last good layout until a
 // sane size settles
 if(!(w>=120&&h>=120&&w<=12000&&h<=12000))return;
 const portrait=w<h*1.02,short=!portrait&&h<=540;
 const tb=$('#topbar'),dk=$('#dock');
 const mini=replayMini(),top=mini?MINI.top:tb?tb.offsetHeight:(portrait?86:short?38:52);
 const dock=mini?MINI.dock:dk?dk.offsetHeight:(portrait?160:short?122:150);
 // called every frame: bail out when nothing changed, so we never write
 // CSS vars or force layout mid-frame (a flicker/jank source on phones)
 const combat=!!(EXP&&EXP.combat),shell=$('.game-shell');
 const key=[w+'x'+h,top,combat,!!shell&&shell.classList.contains('in-combat'),(G&&G.settings&&G.settings.text)||1].join('|');
 if(key===_layoutKey){ if(dock!==L.dock)layoutDock(dock); return; } // the stage does not follow the dock
 // a phone's address bar that comes or goes never re-stages mid-animation: it waits for the next turn (text size and dock changes
 // do apply). A phone turned, or a window made wider, does at once: until then half the screen would be black (combatTurned)
 if(_layoutKey&&EXP&&EXP.combat&&EXP.combat.phase==='anim'&&_layoutWH!==w+'x'+h&&w===VW)return;
 const turned=!!_layoutKey&&w!==VW&&!mini; _layoutKey=key; _layoutWH=w+'x'+h;
 const wasPortrait=PORTRAIT,oldW=VW;
 VW=w;VH=h;PORTRAIT=portrait;SHORT=short;
 L.top=top; L.dock=dock; barSizes();
 // an upright phone walks on the very lines it fights on: a fight begins and the scene stays where it is
 const fighting=combat&&!!shell&&shell.classList.contains('in-combat'),bars=PORTRAIT&&!fighting?fightBars(shell,tb,dk):null;
 L.dockRef=mini?MINI.dock:bars?bars.ref:dockReference(shell,dk);
 L.stageTop=bars?bars.top:L.top; L.stageBot=h-L.dockRef; L.centerX=w/2;
 layoutStage(w); if(shell)shell.style.setProperty('--msg-y',L.msgY+'px');
 if(fighting)Object.assign(FIGHT_BARS,{key:barsKey(),top,ref:L.dockRef});
 layoutCamera(w,wasPortrait,oldW,turned);
 msgPlace(true);
}
/** Room kept for the dock below the stage. */
function dockReference(shell,dk){
 /* Combat staging anchors to the REFERENCE dock (--dock-ref: the
    player-turn dock height for this orientation, plus the safe-area
    padding the live dock carries), never to the dock's live height.
    The dock itself is content-sized — one compact status row on enemy
    turns — and the painted foreground fills the space it gives back,
    while the ground line stays exactly where the player turn put it. */
 let dockRef=PORTRAIT?150:SHORT?112:150;
 if(shell&&dk){ const cs=getComputedStyle(shell);
  const ref=parseFloat(cs.getPropertyValue('--dock-ref')),scaled=parseFloat(cs.getPropertyValue('--dock-text'))||0;
  const text=(G&&G.settings&&G.settings.text)||1;
  const pad=parseFloat(getComputedStyle(dk).paddingBottom)||0;
  if(ref>0)dockRef=ref+scaled*(text-1)+pad; }
 return dockRef; }
const FIGHT_BARS={key:'',top:0,ref:0}; // the top bar and the dock's room in a fight, for this window and text size
const barsKey=()=>[VW,VH,!!fsElement(),(G&&G.settings&&G.settings.text)||1].join();
/** The same two outside a fight: measured once per window with the shell dressed for a fight, never shown. */
function fightBars(shell,tb,dk){ if(!shell||!tb||!dk)return null;
 if(FIGHT_BARS.key!==barsKey()){ shell.classList.add('in-combat');
  Object.assign(FIGHT_BARS,{key:barsKey(),top:tb.offsetHeight,ref:dockReference(shell,dk)}); shell.classList.remove('in-combat'); }
 return FIGHT_BARS; }
/** Only the dock grew or shrank (it slides at every turn, a frame at a time): the message above it moves along, nothing else. */
function layoutDock(dock){ L.dock=dock; barSizes(); msgPlace(true); }
/** The heights of the two bars, told to the two panels that stand on them; on the shell every element of the HUD would be restyled. */
function barSizes(){ for(const id of ['#msg','#minimap']){ const e=$(id); if(!e)continue; e.style.setProperty('--top-h',L.top+'px');
 e.style.setProperty('--dock-h',L.dock+'px'); } }
/* Ground baselines, spacing, sprite height and label scale. */
function layoutStage(w){
 const staging=L.stageBot-L.stageTop;
 L.spacing=PORTRAIT?clamp((w-112)/3.55,64,118):clamp((w-180)/8,62,160);
 L.name=clamp(L.spacing*.155,11.5,14.5)*clamp((G&&G.settings&&G.settings.text)||1,.9,1.3);
 if(replayMini()){ FLOOR=EFLOOR=L.stageBot-35; Object.assign(L,{spacing:MINI.spacing,gap:MINI.gap,sprite:MINI.sprite,walk:MINI.sprite}); }
 else if(!PORTRAIT){
  FLOOR=EFLOOR=L.stageBot-35;
  L.gap=L.spacing*2; // a clear no-man's-land between the lines (was 1.55)
  L.sprite=L.walk=L.fight=clamp(Math.min(FLOOR-L.stageTop-56,L.spacing*1.74),SHORT?72:104,330);
 }else{
  layoutPortraitRows(staging);
  // Walking, the upper row has no plates, so the figures stand taller; short stages shrink them rather than stack plates over one another.
  const plateRoom=124+60*Math.max(0,((G&&G.settings&&G.settings.text)||1)-1),fight=EXP&&EXP.combat;
  L.walk=clamp(Math.min(L.efloor-L.stageTop-48,(FLOOR-L.efloor)-plateRoom,L.spacing*2.12),44,240);
  L.fight=L.sprite; if(!fight)L.sprite=L.walk;
  // with buttons below (msgPlace) the message panel ends just above the party's plates and grows upwards: they are never covered
  const head=fight?combatPlateHeight('hero')+(compactCombatRanks()?8:9):84;
  L.msgY=Math.round(FLOOR-L.sprite-head-4);
 }
 L.rankDy=0; // ranks share one ground line — no height ramp
 L.doorFloor=PORTRAIT?EFLOOR+34:FLOOR;
 L.objFloor=PORTRAIT?EFLOOR+38:FLOOR;
}
/* Both ground lines, of a fight and of the walk alike, and the figures of a fight. Budget both complete rows: plate + head
   clearance + figure + rank badge, then the central gap the message panel is read in: wide enough for an event on a normal
   phone, for a quiet line on a very short one. The enemy row gets an even share with the party. */
function layoutPortraitRows(staging){
 const compact=compactCombatRanks(),headGap=compact?8:9;
 const heroHead=combatPlateHeight('hero')+headGap,enemyHead=combatPlateHeight('enemy')+headGap;
 const gap=clamp(staging*.1,40,60),badge=compact?10:BADGE_DY+12,bottom=compact?14:BADGE_DY+14;
 const room=(staging-3-bottom-heroHead-enemyHead-badge-gap)/2;
 FLOOR=L.stageBot-bottom;
 EFLOOR=L.efloor=L.stageTop+3+enemyHead+Math.max(24,room);
 L.sprite=clamp(Math.min(room,L.spacing*2.12),24,240);
 L.gap=FLOOR-EFLOOR;
}
const BADGE_DY=20; // a rank badge's centre below the feet
/* On very short stages badges sit beside the feet, not in two extra strips beneath them. */
function compactCombatRanks(){ return PORTRAIT&&L.stageBot-L.stageTop<412; }
function combatBadgeY(u){ return compactCombatRanks()?u.homeY-4:Math.min(L.stageBot-11,u.homeY+BADGE_DY); }
/* Keep camera centred across orientation or initial resize. */
function layoutCamera(w,wasPortrait,oldW,turned){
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
 if(EXP&&EXP.combat){ if(turned)combatTurned(sc); else layoutCombat();
  if(wasPortrait!==PORTRAIT&&typeof updateHUD==='function')updateHUD(); }
}
/** The phone was turned in a fight: everybody stands in the new place at once, with the numbers over them. A blow that is under way
 *  was aimed at the old places, so it is hurried to its end, as with a tap. */
function combatTurned(s){ const C=EXP.combat,all=[...C.heroes,...C.enemies],was=all.map(u=>[u.homeX,u.homeY]); layoutCombat();
 for(const f of s.floaters){ let k=0,near=Infinity; was.forEach(([x,y],i)=>{ const d=Math.hypot(f.x-x,f.y-y); if(d<near){ near=d; k=i; } });
  f.x+=all[k].homeX-was[k][0]; f.y+=all[k].homeY-was[k][1]; }
 for(const u of all){ u.plateX=u.homeX; u.scale=u.homeScale; if(!u.lunging){ u.x=u.homeX; u.y=u.homeY; } }
 if(C.phase==='anim'){ s.skip=true; setTimeout(()=>{ s.skip=false; },420); } } // check-ok: the same hurry as a tap (onCanvasTap)
/* One level ground line per side: every rank's feet and shadow sit on the
   same baseline; only horizontal position (and ≤3% scale) separates ranks. */
/** The path out of doors (the road, the summit's trail, on an upright screen also the foes' row): how far it reaches behind the line
 *  the figures stand on, and before it. A figure's near sole is on that line, the far one about .04 of its height behind: so every
 *  foot lands on the middle of the path, never on its edge. */
const pathUp=()=>PORTRAIT?16:SHORT?14:21,pathDn=()=>PORTRAIT?11:SHORT?9:13;
/** Ground line of what stands by the path (signposts, finds, camps): on its far edge, upright on that of the upper row's path. */
const vergeY=()=>EFLOOR-pathUp()+4;
/** Ground line of a room's or clearing's object: out of doors by the path, inside on the floor before the back wall. */
const objY=()=>isExterior()||summitOn()?vergeY():L.objFloor;
/** ...and of the hero who goes up to it: upright he has the upper path to himself and stands in the middle of it. */
const objFeetY=y=>PORTRAIT&&(isExterior()||summitOn())?EFLOOR:y;
function heroPos(i){ if(PORTRAIT)return{x:L.centerX+(1.5-i)*L.spacing, // rank 1 stands rightmost, as in landscape (reads 4·3·2·1)
   y:FLOOR,scale:RANK_SCALE[i]};
 return{x:L.centerX-L.gap/2-i*L.spacing,y:FLOOR,scale:RANK_SCALE[i]}; }
function enemyPos(i){ if(PORTRAIT)return{x:L.centerX+(i-1.5)*L.spacing,
   y:L.efloor||EFLOOR,scale:RANK_SCALE[i]};
 return{x:L.centerX+L.gap/2+i*L.spacing,y:FLOOR,scale:RANK_SCALE[i]}; }
function partyPos(i){ const s=scene();
 const rx=(s.transit&&s.transit.partyX||0)+(s.reform&&s.reform[i]||0); // the walk across an estate room, back to their places
 if(PORTRAIT){const p=heroPos(i);
  return{x:p.x+s.partyOff*.22+rx,y:FLOOR,scale:p.scale};}
 return{x:VW*.445-i*(L.spacing*.94+(s.rankGap||0))+s.partyOff+rx,
  y:FLOOR,scale:RANK_SCALE[i]}; }
function objectX(){ const s=scene();
 if(isExterior()){ const roadObj=!!s.extRoadObj;
  return (PORTRAIT?VW*(roadObj?.50:.78):VW*(roadObj?.74:.87))+s.doorOff; }
 return (EXP&&EXP.block?blockX():roomObjX(EXP?EXP.map.rooms[EXP.room].type:'curio'))+s.doorOff; }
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
 const eg=i=>PORTRAIT?ws[i]/.86/2:ws[i]/2; // at the edge of a phone the whole picture counts: snout and tail stay on the screen
 const d=[]; for(let i=0;i<n-1;i++){ const a=ws[i],b=ws[i+1];
  d.push(Math.max(L.spacing,(a+b)/2-.08*Math.min(a,b))); }
 const m=6,tot=d.reduce((a,b)=>a+b,0);
 const mid=PORTRAIT?L.centerX:(base[0]+base[n-1])/2; let x0=PORTRAIT?mid-tot/2:base[0];
 if(!PORTRAIT){ // a wide front enemy (the Hound) must not reach into the front hero: keep a visible gap between their edges
  const C=EXP&&EXP.combat,hf=C&&C.heroes[0];
  if(hf){ const im=IMG[hf.img],asp=im&&im.naturalWidth&&im.naturalHeight?im.naturalWidth/im.naturalHeight:.7;
   const hw=UH(hf)*asp*.95,front=heroPos(0).x+hw/2+16+ws[0]/2; if(front>x0)x0=front; } }
 if(PORTRAIT){ const room=VW-2*m-eg(0)-eg(n-1),tw=tot;
  if(tw>room&&room>0){ const k=room/tw; for(let i=0;i<d.length;i++)d[i]=Math.max(d[i]*k,L.spacing*.6); }
  const t2=d.reduce((a,b)=>a+b,0); x0=clamp(mid-t2/2,m+eg(0),Math.max(m+eg(0),VW-m-eg(n-1)-t2)); }
 else{ let right=x0+tot+ws[n-1]/2;
  if(right>VW-m){ const sh=Math.min(right-(VW-m),L.gap*.22); x0-=sh; right-=sh;
   if(right>VW-m){ const k=Math.max(.55,(VW-m-ws[n-1]/2-x0)/tot); for(let i=0;i<d.length;i++)d[i]=Math.max(d[i]*k,L.spacing*.7); } } }
 const out=[x0]; for(let i=0;i<d.length;i++)out.push(out[i]+d[i]);
 return out; }
function UH(u){ const own=(u.scale||1)*(u.sup?TUNE.superior.size:1);
 const base=L.sprite*(u.side==='enemy'&&ENEMIES[u.key].tall?ENEMIES[u.key].tall:u.big?1.16:u.small?.74:1)*own;
 // reserve real headroom above the sprite for the whole stat plate, so the
 // plate sits clear of the body instead of stacking down over head and torso
 const refY=u.homeY!=null?u.homeY:(u.y!=null?u.y:FLOOR);
 let cap=refY-L.stageTop-(u.side==='hero'?82:72);
 if(PORTRAIT&&EXP&&EXP.combat)cap=refY-L.stageTop-combatPlateHeight(u.side)-(compactCombatRanks()?11:13);
 // enemies: keep the drawn width (height x aspect) under maxW sprite-heights (data-enemies.js, default .7), so wide art is shrunk
 const en=u.side==='enemy'?ENEMIES[u.key]:null,iw=en?IMG[u.img]:null;
 if(en&&iw&&iw.naturalWidth)cap=Math.min(cap,(en.maxW||.7)*L.sprite*own*iw.naturalHeight/iw.naturalWidth);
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
function objTopY(off=26){ return objY()-L.sprite*1.02-off; }
