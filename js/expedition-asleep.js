/* The Hollow Estate · js/expedition-asleep.js
   Foes asleep (a quest with `asleep`: the staff of The Servants' Wing, the watch of The Cold Keep):
   the foes of a room sleep where they stand, captors never do. The party steps in, sees
   them and chooses: strike first, or sneak past. Sneaking gives no spoils and no fight, unless they wake: the brighter the lantern, the
   likelier. Those it got past sleep on for the rest of the trip. How they look, and the two cards: scene-asleep.js.
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
/** Do the foes of room r still sleep, undecided? Once struck, woken or fled from they are foes like any other. */
function asleepIn(r){ return !!r&&r.type==='battle'&&!r.cleared&&!r.awake&&!isExterior()&&!!mission().asleep; }
/** The party stands before sleepers and has to choose. */
function asleepHere(){ return !!EXP&&!EXP.over&&!EXP.combat&&asleepIn(EXP.map.rooms[EXP.room]); }
/** The chance (0..1) that sleepers wake as the party sneaks past, in light band `band`. */
function wakeChance(band=torchBand()){ return TUNE.expedition.asleep.wake[band]; }
/** The sleepers of a room as they stand on stage: made once, and noted in the room, so a saved game finds the very same.
 *  @type {WeakMap<Room,{enemies:any[],heroes:any[]}>} */
const _sleepers=new WeakMap();
function sleepersMake(r){ if(!r||_sleepers.has(r)||!asleepIn(r)&&!r.slept)return; const enemies=foesMade(r);
 if(!r.asleep)r.asleep=enemies.map(u=>({key:u.key,hp:9999,sup:!!u.sup})); _sleepers.set(r,{enemies,heroes:[]}); }
/** The choice: the two cards are open, no door is free. */
function asleepAsk(){ const s=scene(),r=EXP.map.rooms[EXP.room]; sleepersMake(r); s.sleepUp=0; s.busy=false; s.hoverObj=false;
 guideReset(); narrate(pickNarr('asleep'),Infinity); // a tip about doors is stale here: none is free
 hint(howTo(Tx('They are asleep. Choose what to do')));
 tut('asleep',Tx('The foes here are asleep. Strike first and they start the fight wounded. Or sneak past: no fight, but no spoils '
  +'either, and the brighter your lantern, the likelier they wake.'),true);
 save(); updateHUD(); }
/** They get up where they stand, in ms. */
async function sleepersRise(ms){ const s=scene(); await tween(ms,e=>{ s.sleepUp=e; }); }
/** Strike first: they begin the fight with a part of their HP. */
async function strikeAsleep(){ const s=scene(),exp=EXP,r=EXP.map.rooms[EXP.room]; if(s.busy||!asleepHere())return;
 s.busy=true; narrRelease(); hint(''); updateHUD(); sleepersMake(r); const A=_sleepers.get(r);
 A.enemies.forEach(u=>{ u.hp=u.dispHp=Math.max(1,Math.round(u.maxHp*TUNE.expedition.asleep.strike)); u.flash=1; });
 SFX.slash(); shake(2.4); await sleepersRise(260); if(EXP!==exp)return;
 r.awake=true; s.busy=false; await enterRoomCombat({opening:[Tx('You strike first'),Tx('They wake wounded: {foes}',
  {foes:foeNames(A.enemies)})]}); }
/** Sneak past. Whether they wake is settled by the light the party has now. */
async function sneakAsleep(){ const s=scene(),exp=EXP,r=EXP.map.rooms[EXP.room]; if(s.busy||!asleepHere())return;
 s.busy=true; narrRelease(); hint(''); updateHUD(); sleepersMake(r); const wake=Math.random()<wakeChance();
 if(wake)r.awake=true; else{ r.cleared=r.slept=true; if(r.owed){ r.owed=false; EXP.explored++; } }
 save(); // settled before it is seen: closing the game now rolls nothing again
 for(let i=0;i<4;i++){ SFX.step(i%2>0); await gsleep(330); if(EXP!==exp)return; }
 SFX.creak(); await gsleep(wake?420:700); if(EXP!==exp)return;
 if(wake){ shake(1.6); await sleepersRise(420); if(EXP!==exp)return; s.busy=false;
  return enterRoomCombat({opening:[Tx('They are awake'),Tx('The light fell on a face: {foes}',
   {foes:foeNames(_sleepers.get(r).enemies)})]}); }
 const say=Tx('You are past them. They sleep on.'); expLog(say); msgNote(say); SFX.calm();
 s.busy=false; save(); updateHUD(); checkObjective(); if(!EXP.objectiveDone)hint(walkOnHint()); }
registerFns({strikeAsleep,sneakAsleep});
