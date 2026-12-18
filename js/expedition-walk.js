/* The Hollow Estate — Ještěd · js/expedition-walk.js
   Expedition movement: provisions use, walking between rooms, corridor events.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function useOil(){ if(EXP.prov.oil<=0||scene().busy||campOnlyBlock())return; EXP.prov.oil--;
 EXP.torch=clamp(EXP.torch+TUNE.torch.oilGain,0,100); SFX.sparkle();
 const fp=partyPos(0),la=scene().lanternAt||{x:fp.x+40,y:fp.y-L.sprite*.5}; // burst on the lantern itself
 motes(la.x,la.y,26,'255,190,90');
 scene().floaters=scene().floaters.filter(f=>!/ light$/.test(f.text)); // a quick re-press replaces the old text
 floater(la.x,la.y-10,`+${TUNE.torch.oilGain} light`,'#ffd278',26);
 narrate('Oil feeds the lantern. Shadows retreat to a respectful distance.',3000);
 save(); updateHUD(); }
function eatFood(){ if(EXP.prov.food<1||scene().busy||campOnlyBlock())return; EXP.prov.food--;
 partyHeroes().forEach((h,i)=>{ const before=h.hp; h.hp=Math.min(maxHp(h),h.hp+RI(3,6));h.stress=Math.max(0,h.stress-5);
  const pp=partyPos(i),gain=h.hp-before; // light green motes rise from each hero: no dark pill, no stacked text
  motes(pp.x,pp.y-L.sprite*pp.scale*.45,10,'150,255,170');
  if(gain>0)floater(pp.x,pp.y-L.sprite*pp.scale*.3,'+'+gain,'#9dffb0',26);});
 SFX.heal(); narrate('A cold meal, eaten quickly. It helps more than it should.',3000);
 save(); updateHUD(); }
/* ---- traversal motion model -------------------------------------------
   One coherent forward journey: the party holds its staging position
   (screen x never moves backward) and the world streams past against
   the travel direction in physical planes (see PARALLAX): far hall
   slowest, then the wall plane — corridor painting and dressing
   together at one identical velocity — then floor seams at full
   travel, foreground wisps fastest. Every layer monotonic, no layer
   changes speed mid-transition, and the stride phase is locked to
   ground distance so feet never slide against the floor. Doors and
   room objects are part of their room's wall plane: the origin room
   (painting, props, doors, object) scrolls away behind the party at
   wall velocity on departure, the corridor between the beats is
   doorless pure travel, and the destination room scrolls in from
   ahead at the same wall velocity on arrival, its doors settling at
   staging as the party stops (see transitOff/roomPan). Doors never
   stick to the party and never move against their painting.
   Room->corridor->room crossfades are driven by TRAVELLED DISTANCE,
   not time: each runs over 20% of the leg's ground starting 7% in
   (and ending 7% before arrival), ~1.1 s at cruise. The corridor leg
   is TUNE.expedition.walkSteps of the heroes' own steps, so it takes
   the same ~4.9 s on a phone and a desktop. The old time-based
   fade (first/last 16% of the clock) ran while the ease-in/out had
   the party barely moving — both paintings ghosted through each
   other almost stationary, the single weirdest part of the old
   transition. At full stride, with the background-only lantern dip
   peaking mid-fade, the blend reads as passing through shadow.
   No camera lean that later eases back, no mid-corridor stop: the
   corridor event fires while the party keeps walking. */
/* Gait: every walk is measured in the heroes' own steps (TUNE.expedition.stepLen of the sprite height per footfall,
   matched to the walk frames), so the drawn feet stay planted on the floor that scrolls under them. A walk speeds
   up over walkRamp ms, holds a human cadence, and settles over walkRamp ms: never the old ease-in-out that crept
   off, sprinted at twice the average mid-leg and crept in again. */
/** Pixels of ground per step at the current layout. */
function gaitStepPx(){ return Math.max(8,TUNE.expedition.stepLen*L.sprite); }
/** Gait phase (radians, one footfall per pi) for px of ground walked. */
function gaitPhase(px){ return px*Math.PI/gaitStepPx(); }
/** Cruise walking speed, px per second. */
function gaitSpeed(){ return gaitStepPx()*TUNE.expedition.cadence; }
/** Duration (ms) of a walk over px of ground: cruise time plus one ramp (the two half-speed ramps add up to one). */
function gaitDur(px){ return TUNE.expedition.walkRamp+Math.abs(px)/gaitSpeed()*1000; }
/** Time share p (0..1) of a walk lasting dur ms -> share of its ground covered: ramp up, cruise, settle. */
function gaitEase(p,dur){ const a=Math.min(.45,TUNE.expedition.walkRamp/Math.max(1,dur)),v=1/(1-a);
 if(p<a)return v*p*p/(2*a);
 if(p<1-a)return v*(p-a/2);
 return 1-v*(1-p)*(1-p)/(2*a); }
/** Tween a walk over px of ground: fn(share covered, time share). Reduced motion walks it in .55 of the time. */
function gaitTween(px,fn,dur=gaitDur(px)){ const s=scene(),D=Math.abs(px);
 return tween(dur*(reducedMotion()?.55:1),(_e,p)=>{ const e=gaitEase(p,dur); s.gait={d:D*e,D}; fn(e,p); }) // walk frames
  .then(()=>{ s.gait=null; }); }
function stepTick(s,last){ const si=Math.floor(s.walkPhase/Math.PI);
 if(si!==last.v){last.v=si;s.stepAlt=!s.stepAlt;SFX.step(s.stepAlt);} }
async function walkTravel(dir,dist,onMid,transit){
 const s=scene(),cam0=s.camX,ph0=s.walkPhase,door0=s.doorOff,wall0=s.wallScroll;
 s.walking=dir; s.facing=dir;
 s.transit=transit?{...transit,dir,dist,p:0,travelled:0,cam0,door0}:null;
 const ss=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const last={v:Math.floor(ph0/Math.PI)}; let mid=false;
 await gaitTween(dist,(e,p)=>{
  const travelled=dist*e; // gait-eased distance: short ramps, steady cadence, never reverse
  s.camX=cam0+dir*travelled;
  if(s.transit){ s.transit.p=p; s.transit.travelled=travelled; }
  // wall plane: corridor painting, dressing, room painting and doors
  // all share this one velocity — doors recede with the origin room,
  // approach with the destination room, absent in between. doorOff
  // always means "where the doors are", landing on exactly 0.
  s.doorOff=s.transit?transitOff(s):door0-dir*travelled*PARALLAX.wall;
  s.wallScroll=wall0+dir*travelled*PARALLAX.wall;
  s.walkPhase=ph0+gaitPhase(travelled);
  // departure fade over the first 7..27% of the ground, arrival over the
  // mirrored stretch (~1.1 s each at corridor pace, at any sprite size);
  // the dip peaks at each fade's midpoint (background only, applied
  // in drawBG — the party's light never flickers)
  const fadeIn=(travelled-dist*.07)/(dist*.2),fadeOut=(dist-travelled-dist*.07)/(dist*.2);
  s.corridorA=Math.min(ss(fadeIn),ss(fadeOut));
  s.bgDip=.26*Math.max(Math.sin(Math.PI*clamp(fadeIn,0,1)),
                       Math.sin(Math.PI*clamp(fadeOut,0,1)));
  stepTick(s,last);
  if(!mid&&p>=.5){mid=true; if(onMid)onMid();}
 });
 s.walking=0; s.corridorA=0;s.bgDip=0; }
/* Walk back to staging after investigating an object: a deliberate leg
   facing the way they walk, world streaming the other way — never a
   silent slide backward. */
async function returnWalk(){ const s=scene();
 if(s.partyOff===0&&s.doorOff===0)return;
 const off0=s.partyOff,door0=s.doorOff,cam0=s.camX,camDelta=s.approachCam||0,wall0=s.wallScroll;
 const ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)};
 const dist=Math.abs(off0)*(PORTRAIT?.22:1)+Math.abs(camDelta)+gaitStepPx()*.5; // the ground walked, plus the turn
 s.walking=-1; s.facing=-1;
 await gaitTween(dist,e=>{
  s.partyOff=off0*(1-e); s.partyOffT=s.partyOff;
  s.doorOff=door0*(1-e);
  s.wallScroll=wall0-(s.doorOff-door0); // wall plane stays in lockstep
  s.camX=cam0-camDelta*e;
  s.walkPhase=ph0+gaitPhase(dist*e);
  stepTick(s,last);
 });
 s.partyOff=0; s.partyOffT=0; s.doorOff=0; s.approachCam=0; s.walking=0; }
/* Enter staging from off to the left (after a fight): walk in facing
   forward, plates hidden until they stand still. */
async function walkIn(){ const s=scene(),off0=s.partyOff;
 if(!off0)return;
 const ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)};
 const dist=Math.abs(off0)*(PORTRAIT?.22:1);
 s.walking=1; s.facing=1;
 await gaitTween(dist,e=>{
  s.partyOff=off0*(1-e); s.partyOffT=s.partyOff;
  s.walkPhase=ph0+gaitPhase(dist*e);
  stepTick(s,last);
 });
 s.partyOff=0; s.partyOffT=0; s.walking=0; }
async function corridorEvent(id,wasVisited){ const s=scene();
 EXP.torch=clamp(EXP.torch-RI(...TUNE.torch.walkStep),0,100);
 if(EXP.torch<TUNE.torch.bright)tut('torch','The lantern is fading: its glass shows the light left. In Dim light every fight round frays nerves; below a quarter, horrors hit harder — and loot is richer. Burn Oil from Supplies (or in combat, free once per turn) to push the light back up.');
 if(EXP.torch<=0)partyHeroes().forEach(h=>addStress(h,TUNE.torch.walkDarkStress,'the dark'));
 const roll=Math.random();
 if(!wasVisited&&roll<TUNE.expedition.trapChance){ // trap — telegraphed a breath before it springs
  const heroes=partyHeroes(),idx=RI(0,heroes.length-1),h=heroes[idx],dmg=RI(3,7);
  const wp=partyPos(idx);
  floater(wp.x,wp.y-L.sprite-30,'⚠ something glints in the frost…','#ffd76a',21);
  SFX.creak(); await gsleep(620);
  const tp=partyPos(idx); s.trapX=tp.x; s.trapY=tp.y; s.trapOnErrand=false; s.trapT=.9; s.recoilHero=h.id; s.recoilT=.7;
  SFX.trap(); flash('255,60,40',.3); shake(3.6);
  h.hp=Math.max(1,h.hp-dmg); addStress(h,6,'a trap');
  floater(s.trapX,s.trapY-L.sprite-42,'TRAP! −'+dmg+' HP','#ff8a7a',30);
  burst(s.trapX,s.trapY-22,26,'255,120,90',220,.6,3.4);
  narrate(`A frost-rimed snare snaps shut on ${h.name}. The corridor settles back into silence.`,3600);
  expLog(`Trap: ${esc(h.name)} takes ${dmg}.`);
 } else if(roll<TUNE.expedition.hungerMax){ // hunger
  if(EXP.prov.food>=1){ EXP.prov.food--;
   narrate('Hunger. The party eats in silence, listening to the house listen back.',3400);
   partyHeroes().forEach((h,i)=>{const pp=partyPos(i);motes(pp.x,pp.y-L.sprite*.55,8,'255,220,160');});
  } else { partyHeroes().forEach(h=>{h.hp=Math.max(1,h.hp-3);addStress(h,8,'hunger');});
   SFX.stress(); flash('120,90,200',.22);
   narrate('Hunger gnaws. No food remains. Everyone suffers.',3600); }
 } else if(!wasVisited&&roll<TUNE.expedition.scoutMax){ // scout
  EXP.map.adj[id].forEach(n=>EXP.map.rooms[n].scouted=true);
  SFX.sparkle(); narrate('Scouted! The way ahead is briefly, mercifully clear.',3200);
 }
 updateHUD(); }
async function moveToRoom(id){ const s=scene();
 if(typeof id==='string'&&id.startsWith('loc:'))return discoverLocation(id.slice(4));
 if(isExterior())return moveExteriorTo(id);
 if(s.busy||EXP.combat||EXP.over||s.ended)return;
 if(!EXP.map.adj[EXP.room].includes(id))return;
 s.busy=true; s.curioChoice=false; s.retreatConfirm=false; hint('Walking the corridor… tap to hurry'); narrRelease();
 // if they were up at a curio, they first walk back to staging facing
 // that way — the forward leg then starts clean, never drifting back
 if(s.partyOff!==0||s.doorOff!==0)await returnWalk();
 const from=EXP.map.rooms[EXP.room],to=EXP.map.rooms[id];
 const dir=to.x<from.x-.35?-1:1;
 const wasVisited=to.visited;
 s.zoomT=1; s.focusXT=VW/2; // camera holds still; the world does the moving
 SFX.creak(); updateHUD();
 // corridor leg: walkSteps steps at a human cadence (~4.9 s at any screen size); torch/event cost is per
 // transition (corridorEvent, mid-walk), so the walk's length changes no balance
 await walkTravel(dir,TUNE.expedition.walkSteps*gaitStepPx(),()=>{ corridorEvent(id,wasVisited); },
  {from:EXP.room,to:id});
 // arrive: destination doors/object have scrolled in from ahead with
 // the room painting and settled at staging (doorOff exactly 0, pan
 // exactly camX*far), so switching the room here (and making those
 // doors interactive) is invisible — no pop, no residual motion
 EXP.prevRoom=EXP.room; EXP.room=id; EXP.turns++;
 s.transit=null; s.corridorA=0;s.bgDip=0;
 s.doorOff=0; s.partyOff=0; s.partyOffT=0; s.approachCam=0;
 s.dark=0; s.enterT=1; s.zoomT=1; s.focusXT=VW/2;
 if(!wasVisited){ to.visited=true; EXP.explored++;
  EXP.map.adj[id].forEach(n=>{ if(Math.random()<TUNE.expedition.roomScoutChance)EXP.map.rooms[n].scouted=true; }); }
 s.busy=false; save(); updateHUD(); checkObjective();
 if(to.type==='boss'&&!to.cleared){ narrate(roomFlavor(to),4200); await gsleep(900); enterRoomCombat(); }
 else if(to.type==='battle'&&!to.cleared){ await gsleep(420); enterRoomCombat(); }
 else { narrate(roomFlavor(to),3800);
  if((to.type==='curio'||to.type==='treasure'||to.type==='rest')&&!to.cleared)
   hint('Tap the glowing object to investigate');
  else hint('Tap a door to walk on'); } }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({eatFood, useOil});
