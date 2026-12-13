/* The Hollow Estate — Ještěd · js/expedition-camp.js
   Endless Path camps: numbering, per-stretch fight budget, camp arrival (best progress) and steps walked.
   A camp is the old "Village Milestone" (internal room type string 'milestone' kept for save compatibility).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Camp number of a depth (0 when the depth is not a camp junction). Camp 1 = depth campInterval. */
function campAtDepth(depth){ const n=TUNE.exterior.campInterval;
 return depth>0&&depth%n===0?depth/n:0; }
/** Steps walked this run (depth gained since the run's starting camp) — basis of the payout bonus. */
function extStepsWalked(){ return Math.max(0,(EXP.maxDepth||EXP.depth||0)-(EXP.startCamp||0)*TUNE.exterior.campInterval); }
/** Fight depths of one stretch (camp k..k+1): 1 guaranteed, 50% a 2nd; never adjacent, never right before the camp. */
function planStretchFights(stretch,roll=Math.random){
 const n=TUNE.exterior.campInterval,base=stretch*n;
 const slots=[]; for(let d=base+1;d<=base+n-2;d++)slots.push(d);   // base+n-1 is the junction before the camp
 if(slots.length>=3&&roll()<TUNE.exterior.fightSecondChance)return [slots[0],slots[slots.length-1]];
 const first=slots[Math.floor(roll()*slots.length)%slots.length];
 return [first];
}
/** Is the junction at this depth a scheduled fight? Plans each stretch lazily and keeps it on the map (saved). */
function isFightDepth(map,depth){
 const n=TUNE.exterior.campInterval;
 if(depth<=0||depth%n===0)return false;
 map.fights=map.fights||{};
 const st=Math.floor(depth/n);
 if(!map.fights[st])map.fights[st]=planStretchFights(st);
 return map.fights[st].includes(depth);
}
/** Give the sibling fight rooms of one junction different difficulties (1 Light, 2 Fight, 3 Hard), so the choice means something. */
function assignThreats(rooms){
 const f=rooms.filter(r=>r.type==='battle'); if(!f.length)return;
 const lv=f.length===1?[RI(1,3)]:[[1,2],[2,3],[1,3]][Math.floor(Math.random()*3)]; // two foes boards, two distinct levels
 const sh=lv.slice().sort(()=>Math.random()-.5);
 f.forEach((r,i)=>{ r.threat=sh[i%sh.length]; });
}
/** Enemy HP multiplier for a room's fight difficulty (1 when not an exterior fight). */
function threatHpMul(room){ return isExterior()&&room&&room.threat?TUNE.exterior.threat.hp[room.threat-1]:1; }
/** Endless enemy/loot scaling by absolute depth (numbers: TUNE.exterior.scale). hp and dmg are multipliers, loot scales find gold. */
function extScale(depth){ const S=TUNE.exterior.scale,d=Math.max(0,depth||0),e=d<=S.knee?d:S.knee+(d-S.knee)*S.kneeRate;
 return {hp:S.hpBase+S.hpPerDepth*e,dmg:S.dmgBase+S.dmgPerDepth*e,loot:1+S.lootPerDepth*d}; }
/** Scale of the fight being fought now (road ambushes use the depth ahead, see EXP.foeDepth). */
function extFoeScale(){ return extScale(EXP.foeDepth!=null?EXP.foeDepth:EXP.depth); }
/** Short danger text for HUD/map/summary, e.g. "Foes ×1.6". */
function extDangerText(depth){ return 'Foes ×'+extScale(depth).hp.toFixed(1); }
/** Record arrival at a camp: bump the run's camp and, if beyond the best, the persistent best. Returns true for a new best. */
function campRecordArrival(room){
 const c=room.camp||campAtDepth(room.depth||0); if(c<=0)return false;
 EXP.camp=Math.max(EXP.camp||0,c);
 G.path=G.path||{best:0};
 const isBest=c>G.path.best;
 if(isBest){ G.path.best=c; EXP.newBest=true; EXP.crests+=TUNE.exterior.newBestCrests; offerLocationAtCamp(room,c); }
 save();
 return isBest;
}
/** Camp arrival feedback: bell, banner, narration, hint. */
function campArrivalFx(room,isBest){
 SFX.bell(); if(isBest)SFX.sparkle();
 showBanner('CAMP '+room.camp,isBest?`A new furthest camp · +${TUNE.exterior.newBestCrests} ◆ crest`:'Safe return with full spoils — or push deeper.',false,2300);
 narrate(roomFlavor(room),4800);
 const worn=partyHeroes().filter(h=>h.stress>=100||h.hp<=maxHp(h)*.35).length;
 hint(locationBoardOf(room)?'A strange new board hangs on the signpost — tap it to see where it leads'
  :worn?`${worn} hero${worn===1?' is':'es are'} badly worn — rest by the fire, or ride home before the next stretch`
  :'Tap the waiting carriage to ride home safely, or follow the signpost onward');
}
/** Summary-screen prefix: "Camp N reached (new best!)" — best camp of the whole campaign as context. */
function campSummaryLine(){
 const c=EXP.camp||0,best=(G.path&&G.path.best)||0,from=EXP.startCamp||0;
 if(c>0&&c===from&&!EXP.newBest)return `<b>Started at Camp ${from}</b> · no further camp reached · best camp ${best}<br>`;
 if(c<=0)return `<b>No camp reached</b> · best camp ${best}<br>`;
 return `<b>Camp ${c} reached</b>${EXP.newBest?' · <b class="gold">new best!</b>':` · best camp ${best}`}<br>`;
}
/** HUD objective line on the road: depth, danger, camp progress and the persistent best. */
function campHudText(room){
 const n=TUNE.exterior.campInterval,d=EXP.depth||0,best=(G.path&&G.path.best)||0;
 const next=Math.floor(d/n)+1,left=next*n-d;
 const where=room.type==='milestone'?`Camp ${room.camp||''} · HERE`:`Next camp ${next} in ${left} step${left===1?'':'s'}`;
 return `Depth ${d} · ${extDangerText(d)} · ${where} · Best ${best}`;
}
/** Are we standing at a camp, free to use its fire (no road event, no fight)? */
function extAtCamp(){
 if(!isExterior()||EXP.combat||EXP.roadLeg)return false;
 const r=EXP.map.rooms[EXP.room]; return !!(r&&r.type==='milestone');
}
/** Oil and food are camp-only on the road. Returns true (and says why) when the action must be refused. */
function campOnlyBlock(){
 if(!isExterior()||extAtCamp())return false;
 hint('Oil and food can only be used at a camp.'); return true;
}
/** One rest per camp visit: the usual rest heal, taken by the fire. */
async function restAtCamp(){
 const s=scene();
 if(!extAtCamp()||s.busy||EXP.over||s.ended)return;
 const room=EXP.map.rooms[EXP.room]; if(room.rested)return;
 room.rested=true; await restRoom();
}
registerFns({restAtCamp});
