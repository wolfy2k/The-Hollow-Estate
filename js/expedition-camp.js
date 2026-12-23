/* The Hollow Estate · js/expedition-camp.js
   Endless Path camps: numbering, per-stretch fight budget, signpost boards (no duplicates, quiet tracks), camp arrival and steps walked.
   A camp is the old "Village Milestone" (internal room type string 'milestone' kept for save compatibility).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Gap (crossroads) between camp k-1 and camp k on this run's road. A run rolls its own layout (map.campSeed): every gap
    is campGap[0]..campGap[1], pure per seed so drawing never consumes randomness. Old saves (no seed) keep campInterval. */
function campGap(map,k){
 const T=TUNE.exterior; if(!map||!map.campSeed)return T.campInterval;
 const h=Math.imul((map.campSeed^Math.imul(k,0x9e3779b1))>>>0,0x85ebca6b)>>>0,span=T.campGap[1]-T.campGap[0]+1;
 return T.campGap[0]+((h^(h>>>13))>>>0)%span;
}
/** Depth of camp k on this run's road (camp 0 = village edge, depth 0). */
function campDepthOf(k,map=EXP&&EXP.map){
 if(!map)return k*TUNE.exterior.campInterval;
 const c=map.campDepths=map.campDepths||[0];
 while(c.length<=k)c.push(c[c.length-1]+campGap(map,c.length));
 return c[k];
}
/** Stretch (camp level) a depth lies on: the last camp at or before it (0 = village edge to Camp 1). */
function stretchOf(depth,map=EXP&&EXP.map){ let k=0; while(campDepthOf(k+1,map)<=depth)k++; return k; }
/** Camp number of a depth (0 when the depth is not a camp junction). */
function campAtDepth(depth,map=EXP&&EXP.map){ const k=stretchOf(depth,map); return depth>0&&campDepthOf(k,map)===depth?k:0; }
/** Steps walked this run (depth gained since the run's starting camp) — basis of the road bonus. */
function extStepsWalked(){ return Math.max(0,(EXP.maxDepth||EXP.depth||0)-campDepthOf(EXP.startCamp||0)); }
/** Fight depths of one stretch: 1 guaranteed, fightSecondChance a 2nd, and on a long stretch fightLongChance a 3rd;
    never adjacent, never at the junction right before the camp. */
function planStretchFights(stretch,map=EXP&&EXP.map,roll=Math.random){
 const T=TUNE.exterior,base=campDepthOf(stretch,map),end=campDepthOf(stretch+1,map);
 const slots=[]; for(let d=base+1;d<=end-2;d++)slots.push(d);   // end-1 is the junction before the camp
 const last=slots[slots.length-1];
 if(slots.length>=5&&roll()<T.fightLongChance)return [slots[0],slots[1+Math.floor(roll()*(slots.length-4))+1],last];
 if(slots.length>=3&&roll()<T.fightSecondChance)return [slots[0],last];
 return [slots[Math.floor(roll()*slots.length)%slots.length]];
}
/** Is the junction at this depth a scheduled fight? Each run plans its own stretches lazily (kept on the saved map). */
function isFightDepth(map,depth){
 if(depth<=0||campAtDepth(depth,map))return false;
 map.fights=map.fights||{};
 const st=stretchOf(depth,map);
 if(!map.fights[st])map.fights[st]=planStretchFights(st,map);
 return map.fights[st].includes(depth);
}
/** Is the road leg that ARRIVES at this depth the stretch's one roadside ambush? Planned lazily per stretch and saved on the map.
    Eligible legs: not into a camp, not into a scheduled-fight crossroads, not leaving one (no back-to-back fights). */
function isAmbushLeg(map,depth){
 if(depth<=0||campAtDepth(depth,map))return false;
 const st=stretchOf(depth,map);
 map.ambush=map.ambush||{};
 if(map.ambush[st]===undefined)planAmbush(map,st,campDepthOf(st,map)+1);
 return map.ambush[st]===depth;
}
/** Roll the stretch's ambush (0 = none) over the eligible legs arriving at depth >= fromDepth, with ambushChance. */
function planAmbush(map,st,fromDepth){
 const base=campDepthOf(st,map),end=campDepthOf(st+1,map),ok=[];
 for(let d=Math.max(fromDepth,base+1);d<end;d++)if(!isFightDepth(map,d)&&!isFightDepth(map,d-1))ok.push(d);
 map.ambush[st]=ok.length&&Math.random()<TUNE.exterior.ambushChance?ok[Math.floor(Math.random()*ok.length)]:0;
}
/** After fleeing a roadside ambush: it was a random event, not a board promise, so it is rolled anew from this leg on
    (it can strike again, at the normal odds). Foes on a signpost board are never re-rolled: they keep their crossroads. */
function rerollAmbush(map,depth){
 if(depth<=0||campAtDepth(depth,map))return;
 map.ambush=map.ambush||{}; planAmbush(map,stretchOf(depth,map),depth);
}
/** Where the party is on the stretch to the next camp: steps taken, and the stretch's length once its camp is in sight
    (the junction before it shows the camp board), else null — the camp lies somewhere campGap ahead. */
function stretchPos(d=EXP.depth||0){
 const st=stretchOf(d),base=campDepthOf(st),end=campDepthOf(st+1);
 return {st,k:d-base,len:d>=end-1?end-base:null};
}
/** Give the sibling fight rooms of one junction different difficulties (1 Weak, 2 Foes, 3 Hard), so the choice means something. */
function assignThreats(rooms){
 const f=rooms.filter(r=>r.type==='battle'); if(!f.length)return;
 const lv=f.length===1?[RI(1,3)]:[[1,2],[2,3],[1,3]][Math.floor(Math.random()*3)]; // two foes boards, two distinct levels
 const sh=lv.slice().sort(()=>Math.random()-.5);
 f.forEach((r,i)=>{ r.threat=sh[i%sh.length]; });
}
/** Enemy HP multiplier for a room's fight difficulty (1 when not an exterior fight). */
/** A road foes group's weight for Fit: its threat and mean group size (TUNE.locations.fit.road). */
function roadBoardWeight(r){ const row=extCompRow(extLevel(r.depth||0)),size=(row.size[0]+row.size[1])/2;
 return TUNE.locations.fit.road[(r.threat||2)-1]*size/4; }
/** Fit of the party now (wounds and stress count) against a road foes board. */
function roadBoardFit(r){ return EXP&&EXP.party?fitNow(extScale(r.depth||0),EXP.party,roadBoardWeight(r)):null; }
/** Loot roll + bonus purses of a won road fight before any multiplier, [low, high]. */
function boardPurse(threat){ const bl=TUNE.exterior.threat.bonusLoot[threat-1]; return [55+25*bl,115+60*bl]; }
/** Gold for winning a road foes board, [low, high]: its purse x fightPay. */
function roadBoardGold(r){ const k=extScale(r.depth||0).loot*TUNE.exterior.fightGoldMult*fightPay(r);
 return boardPurse(r.threat||2).map(v=>v*k); }
/** What a normal won fight on the road beyond camp c pays heroes ids on average, to 10g: it grows with every camp. */
function roadWinGold(ids,c){ const [lo,hi]=boardPurse(2);
 return Math.max(10,Math.round((lo+hi)/2*extScaleAt(c).loot*TUNE.exterior.fightGoldMult*roadPayAtCamp(ids,c)/10)*10); }
/** "~480g a fight". */
function roadWinText(ids,c){ return Tx('~{gold} a fight',{gold:gFmt(roadWinGold(ids,c))}); }
function threatHpMul(room){ return isExterior()&&room&&room.threat?TUNE.exterior.threat.hp[room.threat-1]:1; }
/** Camp level of a depth: the stretch being walked (0 = village edge to Camp 1). Enemy strength steps up once per camp. */
function extLevel(depth){ return stretchOf(Math.max(0,depth||0)); }
/** Endless enemy/loot scaling by camp level (numbers: TUNE.exterior.scale). hp and dmg are multipliers, loot scales find gold. */
function extScaleAt(c){ const S=TUNE.exterior.scale,e=c<=S.knee?c:S.knee+(c-S.knee)*S.kneeRate;
 return {hp:S.hpBase+S.hpPerCamp*e,dmg:S.dmgBase+S.dmgPerCamp*e,loot:1+S.lootPerCamp*e}; }
/** Effective camp of a location mission: its unlock camp or a share of the best camp reached, plus the mission's offset. */
function locationCampFor(loc,mid){ const T=TUNE.locations,best=Math.max(0,Math.floor((G.path&&G.path.best)||0));
 const share=loc.share!=null?loc.share:T.share,off=(loc.offset||T.offset)[mid]||0;
 return Math.max(locationCamp(loc),Math.round(best*share))+off; }
/** Foe/loot scale of a location mission ({camp,hp,dmg,loot}), or null for anything else (the Endless Path keeps its own).
    `loot` is relative to the unlock camp (the authored rewards hold on the first visit and grow with progress); a boss
    takes only TUNE.locations.bossShare of that growth, like its HP, so a repeatable rematch cannot out-earn the missions. */
function missionScale(m){ const loc=missionLocation(m); if(!loc)return null;
 const camp=locationCampFor(loc,m.id),s=extScaleAt(camp),base=extScaleAt(TUNE.exterior.estateCamp).loot; // one pay scale for every location
 const loot=s.loot/base; return {camp,...s,loot:m.objective==='boss'?1+(loot-1)*TUNE.locations.bossShare:loot}; }
/** Gold reward of a mission: the authored amount x the location scale's loot factor (`sc` = the run's fixed scale, null = none). */
function missionReward(m,sc=missionScale(m)){ return Math.round(m.reward*(sc?sc.loot:1)); }
/** Scaling at a depth of this run's road. */
function extScale(depth){ return extScaleAt(extLevel(depth)); }
/** Scale of the fight being fought now (EXP.foeDepth: the fight's crossroads, or for an ambush the leg's start). */
function extFoeScale(){ return extScale(EXP.foeDepth!=null?EXP.foeDepth:EXP.depth); }
/** The stretch at `depth` in words: how hard it is for the party as it stands now and what a fight pays, "Hard · ~480g a fight". */
function extDangerText(depth){ const c=extLevel(depth),f=roadFitAt(EXP.party,c,true);
 return `${f?f.label+' · ':''}${roadWinText(EXP.party,c)}`; }
/** Row of TUNE.exterior.comp for a camp level. */
function extCompRow(level){ const C=TUNE.exterior.comp; return C.filter(r=>r.camp<=level).pop()||C[0]; }
/** Enemy names that first join the road at this camp level ([] when the pool does not change here). */
function extNewFoes(level){ if(level<=0)return [];
 const row=extCompRow(level),prev=extCompRow(level-1); if(row===prev)return [];
 const had=new Set(prev.pool); return [...new Set(row.pool)].filter(k=>!had.has(k)&&ENEMIES[k]).map(k=>ENEMIES[k].name); }
/** Banner line for a camp: what the stretch beyond it holds (wide screens; a phone's banner is two lines, see campArrivalFx). */
function campDangerLine(c){ const nf=extNewFoes(c),g=roadWinGold(EXP.party,c),was=c>0?roadWinGold(EXP.party,c-1):g;
 return [g>was?Tx('Beyond: harder foes, ~{gold} a fight (so far ~{was})',{gold:gFmt(g),was:gFmt(was)}):Tx('Beyond: harder foes'),
  nf.length?Tx('new: {x}',{x:nf.slice(0,3).join(', ')+(nf.length>3?'…':'')}):''].filter(Boolean).join(' · '); }
/** Record arrival at a camp: bump the run's camp and, if beyond the best, the persistent best. Returns true for a new best. */
function campRecordArrival(room){
 const c=room.camp||campAtDepth(room.depth||0); if(c<=0)return false;
 EXP.camp=Math.max(EXP.camp||0,c);
 G.path=G.path||{best:0};
 const isBest=c>G.path.best;
 if(isBest){ G.path.best=c; EXP.newBest=true; EXP.crests+=TUNE.exterior.newBestCrests; }
 const found=discoverAtCamp(c); if(found)room.loc=found.id; // the fanfare (campArrivalFx) clears the mark
 save();
 return isBest;
}
/** Camps reached this run beyond the starting camp: the Ride Home streak. */
function campStreak(){ return Math.max(0,(EXP.camp||0)-(EXP.startCamp||0)); }
/** Road bonus multiplier after n camps reached this run: each camp makes every step walked worth more. */
function roadBonusMul(n){ const T=TUNE.exterior; return 1+Math.min(T.campBonusCap,Math.max(0,n)*T.campBonus); }
/** The one Road bonus: gold for steps walked this run, grown by camps reached this run.
    how 'camp' = Ride Home (all of it), 'flare' = a Signal Flare (flareBonusShare of it). */
function roadBonus(how='camp',steps=extStepsWalked(),n=campStreak()){
 const T=TUNE.exterior,share=how==='flare'?T.flareBonusShare:1;
 return Math.round(paidSteps(steps)*T.depthBonusGold*roadBonusMul(n)*share);
}
/** Steps walked from this run's start, each worth the party's road pay at its depth (a stretch below the party pays less). */
function paidSteps(steps){ const d0=campDepthOf(EXP.startCamp||0); let s=0;
 for(let k=1;k<=steps;k++)s+=fightPay({threat:2,depth:d0+k});
 return s; }
/** Road bonus a Ride Home would pay on reaching camp c at the earliest (steps and camps counted from this run's start). */
function roadBonusAtCamp(c){ // the shortest road there: camps lie campGap apart, so the true bonus is this or more
 const n=Math.max(0,c-(EXP.startCamp||0)),ahead=Math.max(0,c-(EXP.camp||0))*TUNE.exterior.campGap[0];
 return roadBonus('camp',extStepsWalked()+ahead,n); }
/** One line weighing the camp's choice: what riding home banks safely, what pressing on risks and what Camp c+1 would pay.
    Leaving by a signpost board never asks, so this (banner + hint) is where the player learns what is at stake. */
function campStakesLine(c){
 const k=campStakes(),next=k.newBest?` ${Tx('and a new-best')} ◆`:'';
 if(campEmptyHanded(k))return `${Tx('Nothing gathered yet')} · ${
   Tx('Camp {x}: +{roadBonusAtCamp}g road bonus or more{next}',{x:c+1,roadBonusAtCamp:roadBonusAtCamp(c+1),next})}`;
 const more=Math.max(0,roadBonusAtCamp(c+1)-k.bonus);
 return `${Tx('Ride home: +{total}g safe',{total:k.total})} · ${
   Tx('Press on: risk {campStakeText} for +{more}g more bonus at Camp {x}{next}',{campStakeText:campStakeText(k),more,x:c+1,next})}`;
}
/** Camp arrival feedback: bell, banner, narration, hint. */
function campArrivalFx(room,isBest){
 const found=room.loc&&locationById(room.loc); delete room.loc;
 SFX.bell(); if(isBest)SFX.sparkle();
 const lead=isBest?`${Tx('A new furthest camp')} · ${Tx('+{newBestCrests} ◆ crest',{newBestCrests:TUNE.exterior.newBestCrests})}`:
   Tx('Safe return with full spoils — or push deeper.');
 if(PORTRAIT){ // two lines: the foes multiplier is already on the top bar's camp track, so the banner only says what is new
  const nf=extNewFoes(room.camp||0).length;
  showBanner(Tx('CAMP {camp}',{camp:room.camp}),(isBest?`${Tx('New best camp')} · +${TUNE.exterior.newBestCrests} ◆`:
    Tx('Ride home +{total}g, or press on and risk it',{total:campStakes().total}))+(nf?` · ${Tx('new foes ahead')}`:''),false,6500,true); }
 else showBanner(Tx('CAMP {camp}',{camp:room.camp}),`${lead}<span class="b-stakes">${esc(campStakesLine(room.camp||0))}</span>`
  +`<span class="b-danger">${esc(campDangerLine(room.camp||0))}</span>`,false,6500,true);
 if(found)discoveryFx(found);
 scene().levelPulse=true; updateHUD(); // the top bar's camp track flashes its new level once
 if(!found)narrate(roomFlavor(room),4800);
 const worn=partyHeroes().filter(h=>h.stress>=100||h.hp<=maxHp(h)*.35).length,low=EXP.torch<TUNE.torch.bright;
 hint(boardHint(room)?boardHint(room)
  :worn?Txn(worn,'{n} hero is badly worn — rest by the fire{x}, or ride home before the next stretch','{n} heroes are badly worn — '
    +'rest by the fire{x}, or ride home before the next stretch',{x:low?` ${Tx('(it relights the lantern too)')}`:''})
  :low?Tx('The lantern is low — rest by the fire to relight it, or burn oil. Or ride home before the next stretch')
  :Tx('{x}Ride the carriage home with +{total}g, or press on and risk {campStakeText} for Camp {x2}',{x:room.rested?'':`${
    Tx('Rest by the fire first.')} `,total:campStakes().total,campStakeText:campStakeText(campStakes()),x2:(room.camp||0)+1}));
 tut('camp',Tx('A camp. Rest by the Fire, once per camp: it heals, calms and relights the lantern. Food works here too.'));
}
/** Summary-screen prefix: "Camp N reached (new best!)" — best camp of the whole campaign as context. */
function campSummaryLine(){
 const c=EXP.camp||0,best=(G.path&&G.path.best)||0,from=EXP.startCamp||0;
 if(c>0&&c===from&&!EXP.newBest)return `${Tx('<b>Started at Camp {from}</b>',{from})} · ${Tx('no further camp reached')} · ${
   Tx('best camp {best}',{best})}<br>`;
 if(c<=0)return `${Tx('<b>No camp reached</b>')} · ${Tx('best camp {best}',{best})}<br>`;
 return `<b>${Tx('Camp {c} reached',{c})}</b>${EXP.newBest?` · <b class="gold">${Tx('new best!')}</b>`:` · ${
   Tx('best camp {best}',{best})}`}<br>`;
}
/** "in 3 steps" once the camp is in sight, else "in 2–5 steps" (camps lie campGap apart). */
function campLeftText(P=stretchPos()){
 const G2=TUNE.exterior.campGap,lo=P.len?P.len-P.k:Math.max(1,G2[0]-P.k),hi=P.len?lo:G2[1]-P.k;
 return Txn(hi,'in {x} step','in {x} steps',{x:lo===hi?lo:lo+'–'+hi});
}
/** HUD objective line on the road: crossroads, danger, camp progress and the persistent best camp. */
function campHudText(room){
 const d=EXP.depth||0,best=(G.path&&G.path.best)||0,P=stretchPos(d);
 const where=campHere(room)?`${Tx('Camp {x}',{x:room.camp||''})} · ${Tx('HERE')}`:
   Tx('Next camp {x} {campLeftText}',{x:P.st+1,campLeftText:campLeftText(P)});
 return `${Tx('Crossroads {d}',{d})} · ${extDangerText(d)} · ${where} · ${Tx('Best camp {best}',{best})}`;
}
/** Top-bar camp track: the camp behind, the road to the next camp (one pip per crossroads, above them what a fight on
 *  this road pays, coloured by how hard it is for the party now, like a signpost), the camp ahead (★ when it would be a new best).
 *  Until the camp is in sight the last pips are faint "maybe" ones: a camp lies somewhere campGap ahead. */
function campTrackHTML(){
 const d=EXP.depth||0,P=stretchPos(d),c=P.st,k=P.k,best=(G.path&&G.path.best)||0,G2=TUNE.exterior.campGap;
 const nb=c+1>best,f=roadFitAt(EXP.party,c,true);
 const count=(P.len||G2[1])-1,sure=P.len?count:G2[0]-1;
 const pips=Array.from({length:count},(_,i)=>`<i class="pp${i<k?' on':''}${i+1===k?' me':''}${i>=sure&&i>=k?' maybe':''}"></i>`).join('');
 const star='<span class="nb-star" aria-hidden="true">★</span>';
 const lbl=(x,cls)=>`<b class="cp ${cls}"><span class="cl">${Tx('Camp')} </span>${x}${nb&&cls!=="from"?star:""}</b>`;
 const tip=`${Tx('This road: {road}',{road:extDangerText(d)})} · ${
   Tx('beyond Camp {x}: {gold}',{x:c+1,gold:roadWinText(EXP.party,c+1)})} · ${
   Tx('next camp {campLeftText}',{campLeftText:campLeftText(P)})}`;
 return `<span class="trk">${c>0?lbl(c,"from"):`<b class="cp from"><span class="cl">${Tx('Village')} </span>${Tx('Edge')}</b>`}`
  +`<span class="seg" title="${tip}"><b class="seg-dz"${f?` style="color:${FIT_COL[FIT_LABELS.indexOf(f.label)]}"`:''}>${
   Tx('⚔ ~{gold}',{gold:gFmt(roadWinGold(EXP.party,c))})}</b><span class="pips">${pips}</span></span>`
  +`${lbl(c+1,"to"+(nb?" nb":""))}</span>`;
}
/** Progress along the stretch for the progress bar (0..1; an unseen camp counts against the longest gap). */
function campStretchProgress(){ const P=stretchPos(); return P.k/(P.len||TUNE.exterior.campGap[1]); }
/** Screen-reader sentence for the camp progress bar. */
function campProgressLabel(room){
 const P=stretchPos();
 return campHere(room)?Tx('At Camp {x}',{x:room.camp||''}):
   Tx('Road to Camp {x}: step {k}, camp {campLeftText}',{x:P.st+1,k:P.k,campLeftText:campLeftText(P)});
}
/** Is the party standing in this camp (not already on the road leg that leaves it)? */
function campHere(room){ return room.type==='milestone'&&!EXP.roadLeg; }
/** Are we standing at a camp, free to use its fire (no road event, no fight)? */
function extAtCamp(){
 if(!isExterior()||EXP.combat||EXP.roadLeg)return false;
 const r=EXP.map.rooms[EXP.room]; return !!(r&&r.type==='milestone');
}
/** Oil and food are camp-only on the road. Returns true (and says why) when the action must be refused. */
function campOnlyBlock(kind){
 if(!isExterior()||extAtCamp()||(kind==='oil'&&TUNE.torch.oilOnRoad))return false;
 hint(TUNE.torch.oilOnRoad?Tx('Food can only be eaten at a camp.'):Tx('Oil and food can only be used at a camp.')); return true;
}
/** One rest per camp visit: the usual rest heal, taken by the fire. */
async function restAtCamp(){
 const s=scene();
 if(!extAtCamp()||s.busy||EXP.over||s.ended)return;
 const room=EXP.map.rooms[EXP.room]; if(room.rested)return;
 room.rested=true; await restRoom();
 if(EXP&&!EXP.over)tut('campNext',
   Tx('Now ride the carriage home with your spoils, or press on: each camp on one run makes every step worth {pct}% more. But if the '
     +'party falls, everything carried is lost.',{pct:Math.round(TUNE.exterior.campBonus*100)}));
}
/** Room type for a labelled board: camp at camp depths, a scheduled fight, otherwise a quiet track, a curio or a stash.
    `used` holds the board labels already on this signpost: a non-fight board never repeats one of them. */
function pickExteriorType(depth,used,wantFoes,map=EXP&&EXP.map){
 if(campAtDepth(depth,map))return 'milestone';
 if(wantFoes)return 'battle';
 const rolled=Math.random()<TUNE.exterior.quietShare?'empty' // labelled Quiet Track: a known, safe, empty stretch
  :Math.random()<TUNE.exterior.stashShare?'treasure':'curio';
 if(!used.has(rolled))return rolled;
 const free=['empty','curio','treasure'].filter(t=>!used.has(t));
 return free.length?pick(free):rolled;
}
/** What an Uncharted board hides: a quiet track (nothing), a curio or a stash. Never two quiet tracks in a row. */
function pickUnchartedType(afterQuiet){
 const m=TUNE.exterior.unchartedMix,r=Math.random();
 if(r<m.empty&&!afterQuiet)return 'empty';
 return r<m.empty+m.curio?'curio':r<m.empty+m.curio+m.stash?'treasure':'curio';
}
/** A Quiet Track (labelled, or an Uncharted board that hid nothing): the long, calm way round. */
function isQuietTrack(r){ return !!r&&r.type==='empty'; }
/** Road length multiplier of the leg into this crossroads: a quiet track is a longer road at the same pace. */
function extLegLen(r){ return isQuietTrack(r)?TUNE.exterior.quiet.lenMul:1; }
/** Arriving at a quiet track for the first time: the long calm road eases every hero's stress, and the cold of the long way
    round takes quiet.hpCost (share of max HP, never the last point) from each. */
function quietTrackCalm(to){
 if(!isQuietTrack(to)||to.cleared)return;
 to.cleared=true; const Q=TUNE.exterior.quiet;
 partyHeroes().forEach((h,i)=>{
  const before=h.stress; h.stress=Math.max(0,h.stress-RI(...Q.calm));
  const pp=partyPos(i),eased=before-h.stress,y=pp.y-L.sprite*pp.scale*.3;
  if(eased>0)floater(pp.x,y,Tx('−{eased} stress',{eased}),'#bcd8ff',24);
  const cold=Q.hpCost[1]>0?Math.min(h.hp-1,Math.round(maxHp(h)*R(Q.hpCost[0],Q.hpCost[1]))):0;
  if(cold>0){ h.hp-=cold; floater(pp.x,y+26,Tx('−{cold} HP (the cold)',{cold}),'#ff9a8a',22); }
 });
 narrate(Tx('A long, quiet road. Nothing stirs between the spruce; the lantern barely burns and nerves unclench.'),3800);
}
/** What riding home now brings, and what pressing on to the next camp offers and risks. */
function campStakes(){
 const carried=EXP.gold||0,bonus=roadBonus(),c=EXP.camp||0,best=(G.path&&G.path.best)||0,o=[];
 if(EXP.crests)o.push(Txn(EXP.crests,'{n} ◆ crest','{n} ◆ crests')); if(EXP.busts)o.push(Txn(EXP.busts,'{n} ♟ bust','{n} ♟ busts'));
 if(EXP.loot.length)o.push(Txn(EXP.loot.length,'{n} named find','{n} named finds'));
 const worn=partyHeroes().filter(h=>h.stress>=100||h.hp<=maxHp(h)*.35).length;
 return {c,carried,bonus,total:carried+bonus,next:roadBonusAtCamp(c+1),newBest:c+1>best,worn,other:o.join(' · ')};
}
/** Nothing carried, no bonus earned and no finds: a fresh start (e.g. continuing from a camp), so nothing to bank or risk. */
function campEmptyHanded(k){ return k.total<=0&&!k.other; }
/** What a Ride Home banks or a wipe would lose, in words: only the parts that exist ("500g carried + 360g road bonus"). */
function campSumParts(k){ const p=[]; if(k.carried)p.push(Tx('{gFmt} carried',{gFmt:gFmt(k.carried)})); if(k.bonus)p.push(
  Tx('{gFmt} road bonus',{gFmt:gFmt(k.bonus)}));
 return p.join(' + '); }
/** "860g and all finds", "860g", "your finds". */
function campStakeText(k){ return k.total>0?gFmt(k.total)+(k.other?` ${Tx('and all finds')}`:''):Tx('your finds'); }
/** Gold as "1,085g". */
function gFmt(v){ return v.toLocaleString('en-US')+'g'; }
/** "Next camp in 5–8 steps · +585g or more there · a new best ◆" */
function campNextLine(k,inside=false){
 return `${inside?Tx('the next camp {x}',{x:campLeftText()}):Tx('Next camp {x}',{x:campLeftText()})} · ${
   Tx('+{gFmt} road bonus there or more{x}',{gFmt:gFmt(k.next),x:k.newBest?` · ${Tx('a new best')} ◆`:''})}`;
}
/** Ride Home / the carriage: what you bank now, with what pressing on would offer underneath. Staying is the main button:
    the panel nudges the player to keep risking, so it asks before leaving, never before walking on. */
function campRideHomeHTML(){
 const k=campStakes();
 if(campEmptyHanded(k))return `<h2>${Tx('Camp {c}',{c:k.c})} · ${Tx('Ride home?')}</h2><div class="cc-side cc-safe">
  <p class="cc-sum">${Tx('You carry nothing and have walked no road from this camp yet: riding home now ends the expedition '
    +'empty-handed.')}</p></div>
  <p class="cc-alt">${campNextLine(k)}.</p>
  <div class="row cc-btns">${uiBtn({label:Tx('Stay at camp'),act:'closeModal',tone:'primary'})}
  ${uiBtn({label:Tx('Ride home anyway'),act:'campRideHome'})}</div>`;
 return `<h2>${Tx('Camp {c}',{c:k.c})} · ${Tx('Ride home?')}</h2><div class="cc-side cc-safe">
  <div class="cc-total">+${gFmt(k.total)}</div>
  <p class="cc-sum">${campSumParts(k)}${k.other?(k.total?'<br>':'')+k.other:''}</p>
  <p class="cc-note">${Tx('Safe. Everything comes home.')}</p></div>
  <p class="cc-alt">${Tx('Press on instead and risk {campStakeText} for more: {campNextLine}.',{campStakeText:campStakeText(k),campNextLine:campNextLine(k,true)})}</p>
  <p class="cc-alt">${Tx('What a won fight pays; the colour is how hard it is for the party as it stands:')}</p>
  ${climbHTML({from:Math.max(0,k.c-1),to:k.c+1,cur:k.c,ids:EXP.party,now:true,name:c=>Tx('to Camp {x}',{x:c+1})})}
  <div class="row cc-btns">${uiBtn({label:Tx('Stay at camp'),act:'closeModal',tone:'primary'})}
  ${uiBtn({label:`${Tx('Ride Home')} · +${gFmt(k.total)}`,act:'campRideHome'})}</div>`;
}
/** Ride Home button and the carriage: ask with what riding home banks. */
function showRideHome(){ if(!extAtCamp()||EXP.over||scene().busy)return; SFX.click(); modal(campRideHomeHTML()); }
function campRideHome(){ closeModal(); extractAtMilestone(); }
registerFns({restAtCamp,campRideHome});
