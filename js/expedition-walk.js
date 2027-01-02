/* The Hollow Estate · js/expedition-walk.js
   Expedition movement: provisions use, walking between rooms, corridor events.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Pour one oil into the lantern; returns the light really gained (a nearly full lantern takes less). */
function pourOil(){ const was=Math.round(EXP.torch); EXP.prov.oil--; EXP.torch=clamp(EXP.torch+TUNE.torch.oilGain,0,100);
 return Math.round(EXP.torch)-was; }
function useOil(){ if(EXP.prov.oil<=0||scene().busy||campOnlyBlock('oil'))return;
 const gain=pourOil(); SFX.flame(-.2);
 const fp=partyPos(0),la=scene().lanternAt||{x:fp.x+40,y:fp.y-L.sprite*.5}; // burst on the lantern itself
 motes(la.x,la.y,26,'255,190,90');
 scene().floaters=scene().floaters.filter(f=>f.tag!=='light'); // a quick re-press replaces the old text
 floater(la.x,la.y-10,Tx('+{gain} light',{gain}),'#ffd278',26); scene().floaters.at(-1).tag='light';
 srSay(Tx('+{gain} light',{gain}));
 save(); updateHUD(); }
function eatFood(){ if(EXP.prov.food<1||scene().busy||campOnlyBlock())return; EXP.prov.food--;
 partyHeroes().forEach((h,i,all)=>{ const before=h.hp; h.hp=Math.min(maxHp(h),h.hp+RI(3,6));h.stress=Math.max(0,h.stress-5);
  const pp=campHeroPos(i,all.length),gain=h.hp-before; // light green motes rise from each hero: no dark pill, no stacked text
  motes(pp.x,pp.y-L.sprite*pp.scale*.45,10,'150,255,170');
  if(gain>0)floater(pp.x,pp.y-L.sprite*pp.scale*.3,'+'+gain,'#9dffb0',26);});
 SFX.eat(-.2); srSay(Tx('The party eats. −1 ration'));
 save(); updateHUD(); }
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
/** Duration (ms) of a walk over px of ground: cruise time plus one ramp (the two half-speed ramps add up to one);
 *  settle, start: ms of the last and the first one. */
function gaitDur(px,settle=TUNE.expedition.walkRamp,start=TUNE.expedition.walkRamp){
 return (start+settle)/2+Math.abs(px)/gaitSpeed()*1000; }
/** Time share p (0..1) of a walk lasting dur ms -> share of its ground covered: ramp up, cruise, settle. */
function gaitEase(p,dur,settle=TUNE.expedition.walkRamp,start=TUNE.expedition.walkRamp){
 const a=Math.min(.45,start/Math.max(1,dur)),b=Math.min(.45,settle/Math.max(1,dur)),v=1/(1-(a+b)/2);
 if(p<a)return v*p*p/(2*a);
 if(p<1-b)return v*(p-a/2);
 return 1-v*(1-p)*(1-p)/(2*b); }
/** Tween a walk over px of ground: fn(share covered, time share). Reduced motion walks it in .55 of the time. */
function gaitTween(px,fn,settle=TUNE.expedition.walkRamp,start=TUNE.expedition.walkRamp){
 const s=scene(),D=Math.abs(px),dur=gaitDur(px,settle,start);
 return tween(dur*(reducedMotion()?.55:1),(_e,p)=>{ const e=gaitEase(p,dur,settle,start); s.gait={d:D*e,D,run:s.run}; fn(e,p); },
  TUNE.expedition.runHurry).then(()=>{ s.gait=null; }); } // s.gait: walk frames
/** True when some hero of the party has a run (scene-paint-run.js): then a hurry tap makes the party run (a hero without one
 *  walks his frames at the faster pace, until every hero has a run); else the walk is just fast-forwarded. */
function partyRuns(){ const can=h=>!!/** @type {any} */(WALK_ANIM[h.cls]||{}).run; return partyHeroes().some(can); }
/** A hurry tap during a walk: the party runs for the rest of the way, through every part of it (the walk back to staging,
 *  the errand hero's way home, the road), until it stands still (the render loop clears s.run once !s.busy). A tap while
 *  they stand (skipping a text) starts no run. */
function startRun(s){ if(s.walking||s.gait||(s.errand&&s.errand.gait))s.run=partyRuns(); }
function stepTick(s,last){ const si=Math.floor(s.walkPhase/Math.PI);
 if(si!==last.v){last.v=si;s.stepAlt=!s.stepAlt;SFX.step(s.stepAlt);} }
const TURN_STEP=.6; // steps: the last of a way back, set down backwards (homeStep)
/** The walk g of one hero as his legs go it, and whether he faces the way on. Who comes back to his place turns on his last step
 *  (g.turn px): he sets it backwards and stands there as he will stay. He never walks past his place to come up to it again. */
function homeStep(g){ const t=g&&g.turn?Math.min(g.turn,g.D):0; if(!t)return {legs:g,on:false}; const left=g.D-g.d;
 return left<=t?{legs:{...g,d:left,D:t,run:false},on:true}:{legs:{...g,D:g.D-t},on:false}; }
/* Walk back to staging after investigating an object: a deliberate leg
   facing the way they walk, world streaming the other way — never a
   silent slide backward. They turn on the last step (homeStep, as everywhere); onward: they walk on ahead right after, so that is
   where they turn. On a phone the single step back is all last step: taken facing on. */
async function returnWalk(onward=false){ const s=scene(),k=PORTRAIT?.22:1;
 if(s.partyOff===0&&s.doorOff===0)return;
 const off0=s.partyOff,door0=s.doorOff,cam0=s.camX,camDelta=s.approachCam||0;
 const ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)};
 const turn=PORTRAIT&&!s.flight?Infinity:onward?0:gaitStepPx()*TURN_STEP;
 const dist=Math.abs(off0)*k+Math.abs(camDelta); // the ground walked: the turn is the first step of it
 s.walking=-1; s.facing=-1;
 await gaitTween(dist,e=>{
  s.partyOff=off0*(1-e); s.partyOffT=s.partyOff; if(s.gait)s.gait.turn=turn;
  s.doorOff=door0*(1-e);
  s.camX=cam0-camDelta*e;
  s.walkPhase=ph0+gaitPhase(dist*e);
  stepTick(s,last);
 });
 s.partyOff=s.partyOffT=0; s.doorOff=0; s.approachCam=0; s.walking=0; if(turn)s.facing=1; }
/* Enter staging from off to the left (after a fight): walk in facing
   forward, plates hidden until they stand still. to: where they stop, px left (-) of their place. */
async function walkIn(to=0){ const s=scene(),off0=s.partyOff,gap0=s.rankGap||0; // gap0: px each rank stands further back (leaveFight)
 if(!off0)return; if(off0<0)to=Math.max(to,off0);
 const ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)};
 const dist=Math.max(1,Math.abs(off0-to))*(PORTRAIT?.22:1);
 s.walking=1; s.facing=1;
 await gaitTween(dist,e=>{
  s.partyOff=to+(off0-to)*(1-e); s.partyOffT=s.partyOff; s.rankGap=gap0*(1-e); if(s.gait)s.gait.gap=gap0;
  s.walkPhase=ph0+gaitPhase(dist*e);
  stepTick(s,last);
 });
 s.rankGap=0; s.partyOff=to; s.partyOffT=to; s.walking=0; }
/** Until the whole party is seen in the room it is coming into (at the latest until the walk ends): what befalls it on the way must
 *  not play out in a dark doorway. */
async function partyInSight(){ const s=scene(),seen=()=>partyHeroes().every((_h,i)=>{ const x=partyPos(i).x; return x>18&&x<VW-18; });
 while(s.transit&&s.transit.p<1&&(s.transit.dark>.3||!seen()))await gsleep(30); }
/** What the walk to another room brings, one thing at most, drawn as the party sets off and by the light it sets off in
 *  (TUNE.expedition.events): 'trap', 'hunger', 'scout', 'blocked' or ''. known: a room it has been in. */
function placeEvent(known){ const X=TUNE.expedition,b=torchBand(); let u=Math.random();
 if(known)return u<X.hungerBack?'hunger':'';
 const may=/** @type {[string,number][]} */([['trap',X.events.trap[b]],['hunger',X.hunger],
  ['scout',X.scout],['blocked',X.events.blocked[b]]]);
 for(const [k,p] of may)if((u-=p)<0)return k;
 return ''; }
/** A trap springs under the party as it walks, on the road and in a place alike: a warning a breath before, then every hero is hurt
 *  (never killed), and they walk on. */
async function springTrap(){ const s=scene(),exp=EXP,road=isExterior(),pct=Math.round(TUNE.expedition.trapHp*100);
 while(s.transit&&s.transit.p<.35)await gsleep(30);
 if(EXP!==exp)return; const mid=()=>(partyPos(0).x+partyPos(partyHeroes().length-1).x)/2,top=()=>partyPos(0).y-L.sprite;
 floater(mid(),top()-30,road?Tx('⚠ the snow gives underfoot…'):place().trapHint,'#ffd76a',21); const warn=s.floaters.at(-1);
 SFX.creak(); await gsleep(620); if(EXP!==exp)return;
 s.floaters=s.floaters.filter(x=>x!==warn); // the warning has come true: its words make way
 s.trapSpots=partyHeroes().map((_h,i)=>partyPos(i)); s.trapCam=landShift(s);
 s.trapOnErrand=false; s.trapT=.9; s.recoilHero='all'; s.recoilT=.7;
 SFX.trap(); flash('255,60,40',.3); shake(3.6);
 partyHeroes().forEach((h,i)=>{ const hp=hurtHero(h,Math.round(maxHp(h)*TUNE.expedition.trapHp)),p=partyPos(i);
  burst(p.x,p.y-22,12,'255,120,90',220,.6,3.4); if(hp>0)floater(p.x,p.y-L.sprite-12,Tx('−{hp} HP',{hp}),'#ff8a7a',26); });
 floater(mid(),top()-62,Tx('TRAP!'),'#ff8a7a',30);
 const say=road?Tx('Stakes under the snow, set for wolves. Every hero: −{pct}% HP.',{pct}):place().trap.replace('{pct}',pct);
 msgNote(say); expLog(say); updateHUD(); }
/** kind: what the walk brings (placeEvent; moveToRoom drew it as the party set off); a blocked way was that already. */
async function corridorEvent(id,wasVisited,kind=placeEvent(wasVisited)){ await partyInSight();
 EXP.torch=clamp(EXP.torch-RI(...TUNE.torch.walkStep),0,100);
 if(EXP.torch<TUNE.torch.bright)tut('torch',
   Tx('The lantern is fading. The darker it burns, the less you see ahead and the more stress the party gathers on the way. '
     +'Burn oil any time; in a fight it is free once per turn.'));
 summitStormStep();
 const st=TUNE.torch.walkStress[torchBand()]; if(st>0)partyHeroes().forEach(h=>addStress(h,st,'the dark')); // by light band
 if(kind==='trap')await springTrap();
 else if(kind==='hunger'){
  if(EXP.prov.food>=1){ EXP.prov.food--;
   msgNote(Tx('Hunger. The party eats one ration, just to go on.'));
   partyHeroes().forEach((h,i)=>{const pp=partyPos(i);motes(pp.x,pp.y-L.sprite*.55,8,'255,220,160');});
  } else { partyHeroes().forEach(h=>{hurtHero(h,3);addStress(h,8,'hunger');}); const n=stressRoad(8);
   SFX.stress(); flash('120,90,200',.22);
   msgNote(Tx('Hunger, and no rations left. Every hero: −3 HP and +{n} stress.',{n})); }
 } else if(kind==='scout'){
  let seen=0; EXP.map.adj[id].forEach(n=>{ const r=EXP.map.rooms[n]; // the dark hides even luck
   if(Math.random()<darkScout(1)){ if(!r.scouted&&!r.visited)seen++; r.scouted=true; } });
  if(seen){ SFX.sparkle(); narrate(Tx('Scouted! The way ahead is briefly, mercifully clear.'),3200); }
 }
 updateHUD(); }
/* The estate's walk: across the room to the chosen door, through the dark of the doorway, into the next room. One steady gait
   over the same ground as the old corridor; the room changes while it is dark. The camera follows a little (pan), so every
   layer slides by its own depth. Going back is the same walk the other way: they turn, leave by the door behind them, come in
   by the very door of the other room they once left it by, and turn on the last step (homeStep). */
async function walkRooms(id,back,onMid){ if(summitOn())return summitWalk(id,back,onMid);
 const s=scene(),D=TUNE.expedition.walkSteps*gaitStepPx(),outD=D*(back?.44:.56),inD=D-outD,dir=back?-1:1,turn=back?gaitStepPx()*TURN_STEP:0;
 const doorOf=(room,behind,to)=>intDoors(room,behind).find(d=>d.id===to)||{id:to,kind:'right'},panMax=Math.min(150,VW*(PORTRAIT?.16:.11));
 const door=doorOf(EXP.room,intBackId(EXP.room),id),came=doorOf(id,intBackAfter(id),EXP.room); // out by the one, in by the other
 const cam0=s.camX,ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)},ss=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); };
 s.facing=dir; s.walking=dir;
 const tr=s.transit={from:EXP.room,to:id,back,dir,door,came,arrived:false,p:0,travelled:0,dist:D,pan:0,partyX:0,dark:0,swing:0};
 await gaitTween(D,(e,p)=>{ const d=D*e; tr.p=p; tr.travelled=d; if(s.gait)s.gait.turn=turn;
  if(d>=outD&&!tr.arrived){ tr.arrived=true; tr.swing=1; if(onMid)onMid(); }
  if(!tr.arrived){ const u=d/outD; tr.pan=dir*panMax*ss(u); tr.partyX=dir*d-tr.pan; tr.swing=ss(u*2.4); tr.dark=ss((u-.6)/.38); }
  else{ const u=(d-outD)/inD; tr.pan=-dir*panMax*(1-ss(u)); tr.partyX=dir*(d-D)-tr.pan; tr.dark=1-ss((u-.04)/.5);
   if(back)tr.swing=1-ss((u-.6)/.4); } // the door they came by falls shut behind them
  s.camX=cam0+dir*d; s.walkPhase=ph0+gaitPhase(d); stepTick(s,last); });
 s.walking=0; s.facing=1; }
/** Up the summit the party walks like on the road: it stays where it stands while the land scrolls by; the old signpost
 *  slides out behind, the new one in ahead (scene-interior-summit-land.js). Going back they face back the whole way.
 *  halt: 1 only as far as the slide across the trail (summitToBlock), 2 on from there; the weather turns on the second part. */
async function summitWalk(id,back,onMid,halt=EXP.block?2:0){ const s=scene(),dir=back?-1:1,off0=s.partyOff;
 const D=halt?summitPart(EXP.room,id,halt):summitLeg(EXP.room,id,back),[p0,p1]=halt===1?[0,.2]:halt?[.2,1]:[0,1];
 const cam0=s.camX,ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)};
 s.facing=dir; s.walking=dir;
 const tr=s.transit={from:EXP.room,to:id,back,dir,halt,door:{id,kind:'right'},arrived:false,p:p0,travelled:0,dist:D,
  pan:0,partyX:0,dark:0,swing:0,cam0:back?cam0-D:cam0,bands:[summitBand(),summitBand(id,1)]};
 const turn=back?gaitStepPx()*TURN_STEP:0; // going back they turn on the last step (homeStep)
 await gaitTween(D,(e,p)=>{ const d=D*e; tr.p=p0+(p1-p0)*p; tr.travelled=d; if(s.gait)s.gait.turn=turn;
  if(d>=D*.5&&!tr.arrived&&halt!==1){ tr.arrived=true; if(onMid)onMid(); }
  s.partyOff=s.partyOffT=off0*(1-Math.min(1,e*3)); // from a heap they dug away (partyUp), as on the road
  s.camX=cam0+dir*d; s.walkPhase=ph0+gaitPhase(d); stepTick(s,last); });
 s.walking=0; s.facing=1; }
/** Does a fight begin as the party walks into room r? */
function foesWait(r){ return (r.type==='battle'||r.type==='boss')&&!r.cleared; }
/** The breath between stepping in and the fight. The scene stays busy: with a door open to a tap, the party could walk past any foe. */
async function foesStir(r){ if(asleepIn(r))return asleepAsk(); const s=scene(),exp=EXP; s.busy=true; s.run=false; foesStand(r.id);
 await gsleep(r.type==='boss'?900:420); if(EXP!==exp||exp.over)return;
 s.busy=false; enterRoomCombat(); }
async function moveToRoom(id){ const s=scene();
 if(typeof id==='string'&&id.startsWith('loc:'))return openLocationGate(id.slice(4));
 if(String(id)==='end')return askRideHome(); // the closed board of the run's last camp
 if(isExterior())return moveExteriorTo(id);
 if(s.busy||EXP.combat||EXP.over||s.ended||EXP.block||asleepHere())return; // a blocked way is cleared first (clearBlock)
 if(!EXP.map.adj[EXP.room].includes(id))return;
 id=strayTarget(id); // the summit in Pitch Black: a will-o'-wisp
 s.busy=true; s.curioChoice=false; s.retreatConfirm=false; lookWhole(); hint(howTo(Tx('Walking on… tap to hurry'))); narrRelease();
 // if they were up at a curio, they first walk back to staging facing
 // that way — the forward leg then starts clean, never drifting back
 if(s.partyOff!==0||s.doorOff!==0)await returnWalk(true);
 const to=EXP.map.rooms[id],kind=to.dug?'':placeEvent(to.visited);
 return kind==='blocked'?blockWay(id):walkToRoom(id,kind); }
/** The walk to the next room; kind: see corridorEvent. */
async function walkToRoom(id,kind){ const s=scene(),exp=EXP; s.busy=true;
 const to=EXP.map.rooms[id];
 const wasVisited=to.visited; stageAhead('',id); foesAwait(id); sleepersMake(to);
 s.zoomT=1; s.focusXT=VW/2; // camera holds still; the world does the moving
 SFX.leave(); updateHUD();
 // walkSteps steps at a human cadence (up the summit more: summitLeg); torch/event cost is per transition (corridorEvent, in the
 // dark of the doorway), so the walk's length changes no balance
 const behind=intBackAfter(id)??-1; // going back, the room they return to keeps the way back it had
 let met=Promise.resolve(); await walkRooms(id,id===intBackId(EXP.room),()=>{ met=corridorEvent(id,wasVisited,kind);
  if(!summitOn())s.partyOff=s.partyOffT=0; }); // they set off from the heap they dug away (partyUp): in the dark that is forgotten
 await met; // a trap has sprung before anybody meets them there
 to.parent=EXP.prevRoom=behind; EXP.room=id; EXP.turns++; EXP.block=null;
 s.transit=null; stageAhead();
 s.doorOff=0; s.partyOff=0; s.partyOffT=0; s.approachCam=0;
 s.dark=0; s.enterT=1; s.zoomT=1; s.focusXT=VW/2;
 if(!wasVisited){ to.visited=true;
  if((to.type==='battle'||to.type==='boss')&&!to.cleared)to.owed=true; else EXP.explored++; // foes: once beaten (combatVictory)
  EXP.map.adj[id].forEach(n=>{ if(Math.random()<darkScout(TUNE.expedition.roomScoutChance))EXP.map.rooms[n].scouted=true; }); }
 summitEnter(to);
 await settleBreaks(); if(EXP!==exp)return; routeStop();
 const foes=foesWait(to); s.busy=foes; save(); updateHUD(); checkObjective();
 if(foes){ if(to.type==='boss')narrate(roomFlavor(to),4200); await foesStir(to); }
 else { narrate(roomFlavor(to),3800);
  if((to.type==='curio'||to.type==='treasure'||to.type==='rest')&&!to.cleared)
   hint(howTo(Tx('Tap the glowing object to investigate')));
  else hint(walkOnHint()); } }
/** After a flight off the road: back in the room before it, whose own way back is again the one it had. */
function fallBackToRoom(id){ const s=scene(); EXP.room=id; EXP.prevRoom=EXP.map.rooms[id].parent??-1; routeStop();
 s.curioChoice=false; s.approachCam=0; }
/** What to tap to walk on: a signpost board on the road and up the summit, a door in a building. */
function walkOnHint(){ return howTo(atLastCamp()?Tx('The road ends here for this expedition. Tap the carriage to ride home')
 :isExterior()?Tx('Tap a signpost to march forward')
 :summitOn()?Tx('Tap a signpost to walk on'):Tx('Tap a door to walk on')); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({eatFood, useOil});
