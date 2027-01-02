/* The Hollow Estate · js/expedition-camp.js
   Endless Path camps: numbering, scaling, what a camp pays, camp arrival, the camp track and ladder, Ride Home.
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
/** Where a hero falls now, for the cross on the village map: on the road in camps from the gate (3.4 = past Camp 3),
 *  else the id of the place. */
function fellAt(){ if(!isExterior()){ const l=missionLocation(mission()); return l?l.id:undefined; }
 const p=stretchPos(EXP.depth||0); return +(p.st+(p.len?Math.min(.99,p.k/p.len):0)).toFixed(2); }
/** Steps walked this run (depth gained since the run's starting camp): what the heirloom trickle counts. */
function extStepsWalked(){ return Math.max(0,(EXP.maxDepth||EXP.depth||0)-campDepthOf(EXP.startCamp||0)); }
/** Where the party is on the stretch to the next camp: how far along it (k) of its whole length (len, the calm way). */
function stretchPos(d=EXP.depth||0){ const st=stretchOf(d),base=campDepthOf(st); return {st,k:d-base,len:campDepthOf(st+1)-base}; }
/** Enemy HP multiplier for a room's fight difficulty (1 when not an exterior fight). */
/** A road foes group's weight for Fit: its threat and mean group size (TUNE.locations.fit.road). */
function roadBoardWeight(r){ const row=extCompRow(extLevel(r.depth||0)),size=(row.size[0]+row.size[1])/2;
 return TUNE.locations.fit.road[(r.threat||2)-1]*size/4; }
/** Fit of the party now (wounds, stress, a soldier gone ahead) against a road foes board; `alone` = as if there were no soldier. */
function roadBoardFit(r,alone=false){ if(!EXP||!EXP.party)return null;
 const s=extScale(r.depth||0),w=roadBoardWeight(r),f=fitNow(s,EXP.party,w),k=!f||alone?1:foesEase(r,f.ratio);
 return k===1?f:fitNow({hp:s.hp*k,dmg:s.dmg*k},EXP.party,w); }
/** What a soldier gone ahead leaves of the foes' HP and damage at a board (1 = all): the Fit word one step easier than `ratio` says,
    always; Comfortable foes are weakened too. Settled when the fight starts (Room.eased), so a party that fled finds them as weak. */
function foesEase(r,ratio){ if(r.eased)return r.eased; if(!EXP.vanguard)return 1;
 const F=TUNE.locations.fit,i=F.bands.findIndex(b=>ratio<b),under=i?F.bands[i<0?F.bands.length-1:i-1]*.98:Infinity;
 return Math.pow(Math.min(ratio*TUNE.people.soldier.ease,under)/ratio,1/(2*F.exp)); }
/** Loot roll + bonus purses of a won road fight before any multiplier, [low, high]. */
function boardPurse(threat){ const bl=TUNE.exterior.threat.bonusLoot[threat-1]; return [55+25*bl,115+60*bl]; }
/** Gold for winning a road foes board, [low, high]. */
function roadBoardGold(r){ const k=extScale(r.depth||0).loot;
 return boardPurse(r.threat||2).map(v=>v*k); }
/** HP of a board's or room's foes against others of their camp: Weak, Foes or Hard on the road; in a place more, but for the boss's. */
function threatHpMul(room){ if(!room||room.type!=='battle')return 1;
 return isExterior()?TUNE.exterior.threat.hp[(room.threat||2)-1]:TUNE.expedition.foeHp; }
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
    pays only TUNE.locations.bossShare of that growth, so a repeatable rematch cannot out-earn the missions. */
function missionScale(m){ const loc=missionLocation(m); if(!loc)return null;
 const camp=locationCampFor(loc,m.id),s=extScaleAt(camp),base=extScaleAt(TUNE.exterior.estateCamp).loot; // one pay scale for every location
 const loot=s.loot/base; const k=m.asleep&&TUNE.expedition.asleep.strong[m.id]||1;
 return {camp,...s,hp:s.hp*k,dmg:s.dmg*k,loot:m.objective==='boss'?1+(loot-1)*TUNE.locations.bossShare:loot}; }
/** Gold reward of a mission: the authored amount x the location scale's loot factor (`sc` = the run's fixed scale, null = none). */
function missionReward(m,sc=missionScale(m)){ return Math.round(m.reward*(sc?sc.loot:1)); }
/** A foe scale with the answer to the heroes' later skills (TUNE.combat.foeSkill) at a camp level: what a fight
    really has. Fit (the difficulty words) reckons with the plain scale: the party's new skills make up for the difference. */
function foeSkilled(s,camp){ const F=TUNE.combat.foeSkill,n=clamp(camp-F.from,0,F.cap);
 return {hp:s.hp*(1+F.hp*n),dmg:s.dmg*(1+F.dmg*n)}; }
/** Scaling at a depth of this run's road. */
function extScale(depth){ return extScaleAt(extLevel(depth)); }
/** Scale of the fight being fought now (EXP.foeDepth: the fight's crossroads, or for an ambush the leg's start). */
function extFoeScale(){ return extScale(EXP.foeDepth!=null?EXP.foeDepth:EXP.depth); }
/** Row of TUNE.exterior.comp for a camp level. */
function extCompRow(level){ const C=TUNE.exterior.comp; return C.filter(r=>r.camp<=level).pop()||C[0]; }
/** The region of the road at a camp level (TUNE.exterior.regions), null near the village. */
function extRegion(level){ return TUNE.exterior.regions.filter(r=>r.from<=level).pop()||null; }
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
 routeNote('camp',{c}); room.wagerDone=wagerArrive(c); room.escorted=escortArrive()||null; // told by campArrivalFx, like a discovery
 const found=discoverAtCamp(c); if(found)room.loc=found.id; // the fanfare (campArrivalFx) clears the mark
 save();
 return isBest;
}
/** Camp arrival: bell and one event with its pay and what no button or bar says: how far the next camp is, after a word about a worn
    party. Who waits beyond is never said (owner 2026-12-24: new foes come unannounced). What the next camp pays is in the top bar,
    what a ride home banks on its button. */
function campArrivalFx(room,isBest){
 const found=room.loc&&locationById(room.loc); delete room.loc;
 SFX.bell(); if(isBest)SFX.sparkle();
 const c=room.camp||0,last=atLastCamp();
 const worn=last?0:partyHeroes().filter(h=>h.stress>=100||h.hp<=maxHp(h)*.35).length;
 const first=worn?Txn(worn,'{n} hero is badly worn.','{n} heroes are badly worn.')+' ':'';
 SFX.coin(); burst(objectX(),objY()-L.sprite*.5,30,'255,215,106',200,.8,3.4); gainAdd('gold',campPay(c));
 if(isBest)gainAdd('crest',TUNE.exterior.newBestCrests);
 const e=room.escorted; delete room.escorted; if(e){ gainAdd('gold',e.gold); gainAdd('crest',1); }
 showEvent(isBest?Tx('Camp {camp} · new best',{camp:c}):Tx('Camp {camp}',{camp:c}),
  last?Tx('Last camp of this expedition. Next time start here.')
   :first+(e?Tx('The old messenger is home, and pays.')+' ':'')+Tx('Next camp: {x} crossroads.',{x:campGapText()}),
  {icon:'tent',ms:6500,chips:gainTake()});
 wagerShow(room.wagerDone); delete room.wagerDone;
 if(found)discoveryFx(found);
 scene().levelPulse=true; updateHUD(); // the top bar's camp track flashes its new level once
 hint(found?'':boardHint(room)||(EXP.torch<TUNE.torch.bright&&!last
  ?Tx('The lantern is low — rest by the fire for a little light, or burn oil. Or ride home before the next crossroads'):''));
 tut('camp',Tx('A camp. Rest by the fire, once per camp: it closes most wounds, calms, and gives back a little light. '
  +'Food works here too.'),true);
}
/** Headline of the summary: "Camp N reached (new best!)" — best camp of the whole campaign as context. */
function campSummaryLine(){
 const c=EXP.camp||0,best=(G.path&&G.path.best)||0,from=EXP.startCamp||0;
 if(c>0&&c===from&&!EXP.newBest)return `${Tx('<b>Started at Camp {from}</b>',{from})} · ${Tx('no further camp reached')} · ${
   Tx('best camp {best}',{best})}`;
 if(c<=0)return `${Tx('<b>No camp reached</b>')} · ${Tx('best camp {best}',{best})}`;
 return `<b>${Tx('Camp {c} reached',{c})}</b>${EXP.newBest?` · <b class="gold">${Tx('new best!')}</b>`:` · ${
   Tx('best camp {best}',{best})}`}`;
}
/** "in 3–6 crossroads": by the shortest and by the longest way. */
function campLeftText(){ return Tx('in {x} crossroads',{x:campGapText()}); }
/** The same as "3–6". */
function campGapText(){ const [lo,hi]=legsToCamp(EXP.room); return lo===hi?String(lo):lo+'–'+hi; }
/** How far up the road the party stands, in words. */
const crossroadsText=()=>EXP.depth?Tx('Crossroads {d}',{d:EXP.depth}):Tx('At the start of the road');
/** Where the party is on the road, for the pause menu: crossroads, the next camp and its pay, the persistent best camp. */
function campHudText(room){
 const d=EXP.depth||0,best=(G.path&&G.path.best)||0,P=stretchPos(d);
 const where=campHere(room)?Tx('Camp {x}',{x:room.camp||''}):
   Tx('Camp {x} {campLeftText}, pays {pay}',{x:P.st+1,campLeftText:campLeftText(),pay:gFmt(campPay(P.st+1))});
 return `${crossroadsText()} · ${where} · ${Tx('Best camp {best}',{best})}`;
}
/** Top-bar camp track: the camp behind, the road to the next camp (a pip per crossroads of the calm way; the short way skips some), the camp
 *  ahead with what it pays (★ when it would be a new best). At the run's last camp there is no road on. */
function campTrackHTML(){
 const d=EXP.depth||0,P=stretchPos(d),c=P.st,k=P.k,best=(G.path&&G.path.best)||0,nb=c+1>best;
 const lbl=(x,cls,more='')=>`<b class="cp ${cls}">${cls==='from'?'':barIcon('tent')}<span class="cl">${Tx('Camp')} </span>${x}${more}</b>`;
 if(atLastCamp())return `<span class="trk">${lbl(c,'end')}<span class="trk-end">${Tx('Last camp')}</span></span>`;
 const pips=Array.from({length:P.len-1},(_,i)=>`<i class="pp${i<k?' on':''}${i+1===k?' me':''}"></i>`).join('');
 const pay=`${nb?'<span class="nb-star" aria-hidden="true">★</span>':''}<span class="cg">${gFmt(campPay(c+1))}</span>`;
 const tip=[Tx('Camp {x} pays {pay}',{x:c+1,pay:gFmt(campPay(c+1))}),Tx('next camp {campLeftText}',{campLeftText:campLeftText()}),
   Tx('this expedition ends at Camp {last}',{last:runLastCamp()})].join(' · ');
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
   :Tx('Camp {x} pays {pay}',{x:c,pay:gFmt(campPay(c))})+
    (done?` · ${Tx('reached')}`:c>best?` · ${Tx('a new best camp')}: +${TUNE.exterior.newBestCrests} ◆`:'');
  const nb=!done&&c>best&&c>start?`<small class="ld-b">+${TUNE.exterior.newBestCrests} ${gems('◆')}</small>`:'';
  return `<span class="ld-c${done||c===start?' ok':''}${cls}" title="${say}" style="--k:${n>1?((c-start-1)/(n-1)).toFixed(2):1}">
   <span class="ld-g">${c===start?`<small>${Tx('start')}</small>`:gFmt(campPay(c))}</span>
   <i class="ld-d">${done?'✓':''}</i><b class="ld-n">${c?`${barIcon('tent')}${c}`:Tx('Edge')}</b>${nb}</span>`; };
 return `<div class="ladder${campPay(last)>=1000?' wide':''}">${Array.from({length:n+1},(_,i)=>node(start+i)).join('')}</div>`; }
/** Progress along the stretch for the progress bar (0..1). */
function campStretchProgress(){ const P=stretchPos(); return P.k/P.len; }
/** Screen-reader sentence for the camp progress bar. */
function campProgressLabel(room){
 const P=stretchPos();
 return campHere(room)?Tx('At Camp {x}',{x:room.camp||''}):
   Tx('Road to Camp {x}, which pays {pay}: crossroads {k}, camp {campLeftText}',
    {x:P.st+1,pay:gFmt(campPay(P.st+1)),k:P.k,campLeftText:campLeftText()});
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
 SFX.deny();
 msgNote(TUNE.torch.oilOnRoad?Tx('Food can only be eaten at a camp.'):Tx('Oil and food can only be used at a camp.')); return true;
}
/** One rest per camp visit: the usual rest heal, taken by the fire. */
async function restAtCamp(){
 const s=scene();
 if(!extAtCamp()||s.busy||EXP.over||s.ended)return;
 const room=EXP.map.rooms[EXP.room]; if(room.rested)return;
 room.rested=true; await restRoom(TUNE.exterior.restHeal);
 if(EXP&&!EXP.over){ updateHUD(); save(); }
 if(EXP&&!EXP.over&&!atLastCamp())tut('campNext',
   Tx('Now ride the carriage home with your spoils, or press on: every camp pays more than the last. But if the party falls, everything '
     +'carried is lost.'),true);
}
/** A Quiet Track: a stop with nothing on it. */
function isQuietTrack(r){ return !!r&&r.type==='empty'; }
/** Arriving at a quiet track for the first time: the calm road eases every hero's stress. */
function quietTrackCalm(to){
 if(!isQuietTrack(to)||to.cleared)return;
 to.cleared=true; SFX.calm();
 partyHeroes().forEach((h,i)=>{
  const before=h.stress; h.stress=Math.max(0,h.stress-RI(...TUNE.exterior.quietCalm));
  const pp=partyPos(i),eased=before-h.stress,y=pp.y-L.sprite*pp.scale*.3;
  if(eased>0)floater(pp.x,y,Tx('−{eased} stress',{eased}),'#bcd8ff',24);
 });
}
/** The crests and busts carried, in words; only what there is. */
function relicsHeld(){ const o=[];
 if(EXP.crests)o.push(Txn(EXP.crests,'{n} ◆ crest','{n} ◆ crests')); if(EXP.busts)o.push(Txn(EXP.busts,'{n} ♟ bust','{n} ♟ busts')); return o; }
/** What riding home now banks, and what the next camp pays (`last`: the run ends here, there is no next one). */
function campStakes(){
 const c=EXP.camp||0,best=(G.path&&G.path.best)||0,o=[],last=atLastCamp();
 o.push(...relicsHeld());
 if(EXP.loot.length)o.push(Txn(EXP.loot.length,'{n} trinket','{n} trinkets'));
 return {c,total:EXP.gold||0,next:last?0:campPay(c+1),last,newBest:!last&&c+1>best,other:gems(o.join(' · '))};
}
/** Nothing carried and no finds: a fresh start (setting out from a camp), so nothing to bank or risk. */
function campEmptyHanded(k){ return k.total<=0&&!k.other; }
/** Ride Home / the carriage: the run's ladder, then the two ways on side by side. Staying is the main button while a road leads on:
    the panel nudges the player to keep risking, so it asks before leaving, never before walking on. */
function campRideHomeHTML(){
 const k=campStakes(),none=campEmptyHanded(k);
 const on=k.last?'':`<div class="cc-side"><h3>${Tx('Press on')}</h3><div class="cc-total">+${gFmt(k.next)}</div>
  <p class="cc-sum">${Tx('at Camp {x}, {left}, plus the spoils on the way',{x:k.c+1,left:campLeftText()})}${
    k.newBest?` · ${Tx('a new best camp')} +${TUNE.exterior.newBestCrests} ${gems('◆')}`:''}</p>
  ${none?'':`<p class="cc-note">${Tx('If the party falls, everything carried is lost.')}</p>`}</div>`;
 const banked=none?Tx('Nothing yet'):k.total>0?gFmt(k.total):k.other;
 const home=`<div class="cc-side cc-safe"><h3>${Tx('Ride home')}</h3><div class="cc-total">${banked}</div>
  <p class="cc-sum">${none?Tx('You carry nothing and have walked no road from this camp yet: riding home now ends the expedition '
    +'empty-handed.'):`${k.total>0&&k.other?k.other+'<br>':''}${Tx('Safe. Everything comes home.')}`}</p></div>`;
 return `${uiHead(`${Tx('Camp {c}',{c:k.c})} · ${k.last?Tx('The last camp of this expedition'):Tx('Ride home?')}`)}
  ${ladderHTML(EXP.startCamp||0,k.c)}
  ${k.last?`<p class="cc-alt">${Tx('The carriage goes no further. Next time the party can set out from here.')}</p>`:''}
  <div class="cc-two">${on}${home}</div>
  ${uiFoot([{label:Tx('Stay at camp'),act:'closeModal',tone:k.last?'':'primary'},
   {label:none?Tx('Ride home anyway'):Tx('Ride home'),act:'campRideHome',tone:k.last?'primary':''}])}`;
}
/** Ride Home button and the carriage: ask with what riding home banks. */
function showRideHome(){ if(!extAtCamp()||EXP.over||scene().busy)return; SFX.click(); modal(campRideHomeHTML()); }
function campRideHome(){ closeModal(); extractAtMilestone(); }
registerFns({restAtCamp,campRideHome});
