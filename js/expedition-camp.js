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
/** Steps walked this run (depth gained since the run's starting camp): what the heirloom trickle counts. */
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
/** Gold for winning a road foes board, [low, high]. */
function roadBoardGold(r){ const k=extScale(r.depth||0).loot;
 return boardPurse(r.threat||2).map(v=>v*k); }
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
/** Row of TUNE.exterior.comp for a camp level. */
function extCompRow(level){ const C=TUNE.exterior.comp; return C.filter(r=>r.camp<=level).pop()||C[0]; }
/** Enemy names that first join the road at this camp level ([] when the pool does not change here). */
function extNewFoes(level){ if(level<=0)return [];
 const row=extCompRow(level),prev=extCompRow(level-1); if(row===prev)return [];
 const had=new Set(prev.pool); return [...new Set(row.pool)].filter(k=>!had.has(k)&&ENEMIES[k]).map(k=>ENEMIES[k].name); }
/** Gold for arriving at camp c: the same for every party, more with every camp. */
function campPay(c){ const T=TUNE.exterior; return T.campPay+T.campPayStep*c; }
/** What the camps after camp `at` still pay on a run that ends at camp `last`. */
function runPay(at,last){ let g=0; for(let c=at+1;c<=last;c++)g+=campPay(c); return g; }
/** The last camp a run can reach: there the carriage turns home (start = the camp it set out from). */
function runLastCamp(start=EXP.startCamp||0){ return start+TUNE.exterior.runCamps; }
/** Does the party stand at the run's last camp (no road leads on)? */
function atLastCamp(){ return extAtCamp()&&!(EXP.map.adj[EXP.room]||[]).length; }
/** Record arrival at a camp: its pay goes into the pack, the run's camp and, if beyond the best, the persistent best go up.
    Returns true for a new best. */
function campRecordArrival(room){
 const c=room.camp||campAtDepth(room.depth||0); if(c<=0)return false;
 if(c>Math.max(EXP.camp||0,EXP.startCamp||0)){ EXP.gold+=campPay(c); EXP.campGold=(EXP.campGold||0)+campPay(c); }
 EXP.camp=Math.max(EXP.camp||0,c);
 G.path=G.path||{best:0};
 const isBest=c>G.path.best;
 if(isBest){ G.path.best=c; EXP.newBest=true; EXP.crests+=TUNE.exterior.newBestCrests; }
 const found=discoverAtCamp(c); if(found)room.loc=found.id; // the fanfare (campArrivalFx) clears the mark
 save();
 return isBest;
}
/** One line weighing the camp's choice: what riding home banks and what the next camp pays. Leaving by a signpost board never
    asks, so this (banner + hint) is where the player learns what is at stake. */
function campStakesLine(){
 const k=campStakes(),pay=gFmt(k.next),nb=k.newBest?` ${Tx('and a new best')} ◆`:'';
 if(k.last)return Tx('The last camp of this run: ride home with {total}',{total:campStakeText(k)});
 if(campEmptyHanded(k))return Tx('Camp {x} ahead pays {pay}{nb}',{x:k.c+1,pay,nb});
 return Tx('Ride home with {total}, or risk it: Camp {x} pays {pay}{nb}',{total:campStakeText(k),x:k.c+1,pay,nb});
}
/** Camp arrival feedback: its pay, bell, banner, narration, hint. */
function campArrivalFx(room,isBest){
 const found=room.loc&&locationById(room.loc),c=room.camp||0; delete room.loc;
 SFX.bell(); if(isBest)SFX.sparkle();
 const x=objectX(),nf=atLastCamp()?[]:extNewFoes(c); // the camp's pay lands like any other gold
 SFX.coin(); floater(x,objTopY(8),Tx('+{g} gold',{g:campPay(c)}),'#ffd76a',32); burst(x,L.objFloor-L.sprite*.5,30,'255,215,106',200,.8,3.4);
 const lead=`<b class="b-pay">+${gFmt(campPay(c))}</b>${isBest?` · ${Tx('a new best camp')} · +${TUNE.exterior.newBestCrests} ◆`:''}`;
 showBanner(Tx('CAMP {camp}',{camp:c}),PORTRAIT||SHORT?lead // a phone's banner is two lines: the hint strip below says the rest
  :`${lead}<span class="b-stakes">${esc(campStakesLine())}</span>${nf.length?`<span class="b-danger">${
   Tx('New foes ahead: {x}',{x:esc(nf.slice(0,3).join(', '))+(nf.length>3?'…':'')})}</span>`:''}`,false,6500,true);
 if(found)discoveryFx(found);
 scene().levelPulse=true; updateHUD(); // the top bar's camp track flashes its new level once
 if(!found)narrate(roomFlavor(room),4800);
 const worn=partyHeroes().filter(h=>h.stress>=100||h.hp<=maxHp(h)*.35).length,low=EXP.torch<TUNE.torch.bright;
 hint(boardHint(room)?boardHint(room)
  :atLastCamp()?campStakesLine()
  :worn?Txn(worn,'{n} hero is badly worn — rest by the fire{x}, or ride home before the next stretch','{n} heroes are badly worn — '
    +'rest by the fire{x}, or ride home before the next stretch',{x:low?` ${Tx('(it relights the lantern too)')}`:''})
  :low?Tx('The lantern is low — rest by the fire to relight it, or burn oil. Or ride home before the next stretch')
  :`${room.rested?'':`${Tx('Rest by the fire first.')} `}${campStakesLine()}`);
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
/** Where the party is on the road, for the pause menu: crossroads, the next camp and its pay, the persistent best camp. */
function campHudText(room){
 const d=EXP.depth||0,best=(G.path&&G.path.best)||0,P=stretchPos(d);
 const where=campHere(room)?`${Tx('Camp {x}',{x:room.camp||''})} · ${Tx('HERE')}`:
   Tx('Next camp {x} {campLeftText}, pays {pay}',{x:P.st+1,campLeftText:campLeftText(P),pay:gFmt(campPay(P.st+1))});
 return `${Tx('Crossroads {d}',{d})} · ${where} · ${Tx('Best camp {best}',{best})}`;
}
/** Top-bar camp track: the camp behind, the road to the next camp (one pip per crossroads), the camp ahead with what it pays
 *  (★ when it would be a new best). At the run's last camp there is no road on.
 *  Until the camp is in sight the last pips are faint "maybe" ones: a camp lies somewhere campGap ahead. */
function campTrackHTML(){
 const d=EXP.depth||0,P=stretchPos(d),c=P.st,k=P.k,best=(G.path&&G.path.best)||0,G2=TUNE.exterior.campGap,nb=c+1>best;
 const lbl=(x,cls,more='')=>`<b class="cp ${cls}"><span class="cl">${Tx('Camp')} </span>${x}${more}</b>`;
 if(atLastCamp())return `<span class="trk">${lbl(c,'end')}<span class="trk-end">${Tx('Last camp')}</span></span>`;
 const count=(P.len||G2[1])-1,sure=P.len?count:G2[0]-1;
 const pips=Array.from({length:count},(_,i)=>`<i class="pp${i<k?' on':''}${i+1===k?' me':''}${i>=sure&&i>=k?' maybe':''}"></i>`).join('');
 const pay=`${nb?'<span class="nb-star" aria-hidden="true">★</span>':''}<span class="cg">${gFmt(campPay(c+1))}</span>`;
 const tip=[Tx('Camp {x} pays {pay}',{x:c+1,pay:gFmt(campPay(c+1))}),Tx('next camp {campLeftText}',{campLeftText:campLeftText(P)}),
   Tx('this run ends at Camp {last}',{last:runLastCamp()})].join(' · ');
 const from=c>0?lbl(c,'from'):`<b class="cp from"><span class="cl">${Tx('Village')} </span>${Tx('Edge')}</b>`;
 return `<span class="trk" title="${tip}">${from}`
  +`<span class="seg"><span class="pips">${pips}</span></span>${lbl(c+1,'to'+(nb?' nb':''),pay)}</span>`;
}
/** A run as a ladder: where it starts and its camps up to the last one, each with its pay. The one picture of "how far and for how
    much", the same on embark (at = null), on the road map and in Ride home? (at = the last camp reached: ✓ done, the next one glows). */
function ladderHTML(start,at=null){
 const last=Math.max(runLastCamp(start),at||0),best=(G.path&&G.path.best)||0,n=last-start;
 const node=c=>{ const done=at!=null&&c<=at,cls=(c===(at==null?start:at)?' me':done?' ok':'')+(at!=null&&c===at+1?' nx':'');
  const say=c===start?Tx('Start: {place}',{place:c?Tx('Camp {x}',{x:c}):Tx('village edge')})
   :Tx('Camp {x} pays {pay}',{x:c,pay:gFmt(campPay(c))})+(done?` · ${Tx('reached')}`:c>best?` · ${Tx('a new best camp')}: +1 ◆`:'');
  const nb=!done&&c>best&&c>start?`<small class="ld-b">+${TUNE.exterior.newBestCrests} ◆</small>`:'';
  return `<span class="ld-c${done||c===start?' ok':''}${cls}" title="${say}" style="--k:${n>1?((c-start-1)/(n-1)).toFixed(2):1}">
   <span class="ld-g">${c===start?`<small>${Tx('start')}</small>`:gFmt(campPay(c))}</span>
   <i class="ld-d">${done?'✓':''}</i><b class="ld-n">${c?`⛺ ${c}`:Tx('Edge')}</b>${nb}</span>`; };
 return `<div class="ladder${campPay(last)>=1000?' wide':''}">${Array.from({length:n+1},(_,i)=>node(start+i)).join('')}</div>`; }
/** Progress along the stretch for the progress bar (0..1; an unseen camp counts against the longest gap). */
function campStretchProgress(){ const P=stretchPos(); return P.k/(P.len||TUNE.exterior.campGap[1]); }
/** Screen-reader sentence for the camp progress bar. */
function campProgressLabel(room){
 const P=stretchPos();
 return campHere(room)?Tx('At Camp {x}',{x:room.camp||''}):
   Tx('Road to Camp {x}, which pays {pay}: step {k}, camp {campLeftText}',
    {x:P.st+1,pay:gFmt(campPay(P.st+1)),k:P.k,campLeftText:campLeftText(P)});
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
 if(EXP&&!EXP.over&&!atLastCamp())tut('campNext',
   Tx('Now ride the carriage home with your spoils, or press on: every camp pays more than the last. But if the party falls, everything '
     +'carried is lost.'));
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
/** What riding home now banks, and what the next camp pays (`last`: the run ends here, there is no next one). */
function campStakes(){
 const c=EXP.camp||0,best=(G.path&&G.path.best)||0,o=[],last=atLastCamp();
 if(EXP.crests)o.push(Txn(EXP.crests,'{n} ◆ crest','{n} ◆ crests')); if(EXP.busts)o.push(Txn(EXP.busts,'{n} ♟ bust','{n} ♟ busts'));
 if(EXP.loot.length)o.push(Txn(EXP.loot.length,'{n} named find','{n} named finds'));
 return {c,total:EXP.gold||0,next:last?0:campPay(c+1),last,newBest:!last&&c+1>best,other:o.join(' · ')};
}
/** Nothing carried and no finds: a fresh start (setting out from a camp), so nothing to bank or risk. */
function campEmptyHanded(k){ return k.total<=0&&!k.other; }
/** "860g and all finds", "860g", "your finds", "nothing". */
function campStakeText(k){ return k.total>0?gFmt(k.total)+(k.other?` ${Tx('and all finds')}`:''):k.other?Tx('your finds'):Tx('nothing'); }
/** Gold as "1,085g". */
function gFmt(v){ return v.toLocaleString('en-US')+'g'; }
/** Ride Home / the carriage: the run's ladder, then the two ways on side by side. Staying is the main button while a road leads on:
    the panel nudges the player to keep risking, so it asks before leaving, never before walking on. */
function campRideHomeHTML(){
 const k=campStakes(),none=campEmptyHanded(k);
 const on=k.last?'':`<div class="cc-side"><h3>${Tx('Press on')}</h3><div class="cc-total">+${gFmt(k.next)}</div>
  <p class="cc-sum">${Tx('at Camp {x}, {left}, plus the spoils on the way',{x:k.c+1,left:campLeftText()})}${
    k.newBest?` · ${Tx('a new best camp')} +${TUNE.exterior.newBestCrests} ◆`:''}</p>
  ${none?'':`<p class="cc-note">${Tx('If the party falls, everything carried is lost.')}</p>`}</div>`;
 const banked=none?Tx('Nothing yet'):k.total>0?gFmt(k.total):k.other;
 const home=`<div class="cc-side cc-safe"><h3>${Tx('Ride home')}</h3><div class="cc-total">${banked}</div>
  <p class="cc-sum">${none?Tx('You carry nothing and have walked no road from this camp yet: riding home now ends the expedition '
    +'empty-handed.'):`${k.total>0&&k.other?k.other+'<br>':''}${Tx('Safe. Everything comes home.')}`}</p></div>`;
 return `<h2>${Tx('Camp {c}',{c:k.c})} · ${k.last?Tx('The last camp of this run'):Tx('Ride home?')}</h2>
  ${ladderHTML(EXP.startCamp||0,k.c)}
  ${k.last?`<p class="cc-alt">${Tx('The carriage goes no further. Next time the party can set out from here.')}</p>`:''}
  <div class="cc-two">${on}${home}</div>
  <div class="row cc-btns">${uiBtn({label:Tx('Stay at camp'),act:'closeModal',tone:k.last?'':'primary'})}
  ${uiBtn({label:none?Tx('Ride home anyway'):Tx('Ride Home'),act:'campRideHome',tone:k.last?'primary':''})}</div>`;
}
/** Ride Home button and the carriage: ask with what riding home banks. */
function showRideHome(){ if(!extAtCamp()||EXP.over||scene().busy)return; SFX.click(); modal(campRideHomeHTML()); }
function campRideHome(){ closeModal(); extractAtMilestone(); }
registerFns({restAtCamp,campRideHome});
