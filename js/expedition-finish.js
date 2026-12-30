/* The Hollow Estate · js/expedition-finish.js
   Expedition end: retreat, finish and summary, campaign recap, return to village.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function retreat(){ if(EXP.over||scene().busy||EXP.combat||extAtCamp())return; // at a camp the carriage is the way home
 if(isExterior()){
  EXP.extractedBy='retreat';
  EXP.gold=Math.round(EXP.gold*TUNE.exterior.retreatGoldKeep);
 }
 partyHeroes().forEach(h=>addStress(h,TUNE.expedition.retreatStress,'retreat'));
 finishExpedition(false,true); }
/** A trip with no battle (won, lost or fled) and nothing brought home does not count, however far it walked: turning
    back from it passes no week, so a one-step march cannot farm the coach, the shop and the relief beds. */
function tripWasIdle(){ return !EXP.fought&&!EXP.combat&&!EXP.gold&&!EXP.crests&&!EXP.busts&&!EXP.loot.length&&!EXP.winXp; }
/** Turned back before setting out: the pack goes back to the storehouse and the campaign is untouched (no week passes,
    resting heroes stay resting, no return heal or quirk rolls, no new coach or shop stock). Stops ride-home rerolls. */
function finishIdleTrip(quiet=false){ EXP.over=true;
 if(EXP.departed&&EXP.keptMap){ G.path.depart=G.path.depart||{}; G.path.depart[EXP.startCamp||0]=EXP.keptMap; }
 const s=scene(); s.ended=true; s.busy=false; hint(''); EXP.combatState=null; EXP.roadLeg=null;
 const backHome=packText(returnPack()),from=isExterior()?(EXP.startCamp>0?Tx('Camp {startCamp}',{startCamp:EXP.startCamp}):
   Tx('the village edge')):place().gate;
 partyHeroes().forEach(h=>keepWounds(h,()=>{ h.virtue=null; })); // a mood does not outlast the way home
 save(); if(quiet)return; SFX.click();
 const sum=$('#summary'); if(!sum)return;
 sum.hidden=false;
 sum.innerHTML=`<div class="sum-box">${uiHead(Tx('TURNED BACK'),{x:''})}
  <p class="narrator" style="margin:14px 0">${
    Tx('“The party found neither a fight nor a farthing beyond {from}. The village barely noticed they were gone.”',{from})}</p>
  <p class="small">${Tx('No week passes: resting heroes still rest, and the Stagecoach and Supplies keep what they have.')}</p>
  ${backHome?`<p class="small" style="margin-top:4px">${backHome}</p>`:''}
  ${uiFoot([{label:Tx('Return to the Village'),act:'returnToVillage',tone:'primary'}])}</div>`;
 updateHUD(); villageAhead(); }
/** A Signal Flare fired at the first crossroads with nothing gained: turned back too. */
function flareIsIdle(){ return tripWasIdle()&&extStepsWalked()<=1; }
/** The campaign's own count of its expeditions. */
function countTrip(success,retreated,gold){ const st=G.stats=G.stats||{expeditions:0,goldEarned:0,retreats:0,wipes:0};
 st.expeditions++; st.goldEarned+=gold; if(retreated)st.retreats++; if(!success&&!retreated)st.wipes++; }
function finishExpedition(success,retreated=false){ if(EXP.over)return;
 if((retreated||EXP.extractedBy==='milestone')&&tripWasIdle()||EXP.extractedBy==='flare'&&flareIsIdle())return finishIdleTrip();
 EXP.over=true;
 const s=scene(),m=mission(),survivors=partyHeroes(),ext=isExterior(); s.ended=true; s.busy=false; hint('');
 const bet=wagerLeave(),lostLine=!success&&!retreated?forfeitSpoils():''; // a wipe (road or estate) leaves every carried spoil behind
 const pack=lostLine?{back:'',lost:''}:returnPack(); // otherwise the unused pack goes back on the storehouse shelves
 const {reward,posted,first,bonus}=finishRewards(m,ext,success);
 const totalGold=EXP.gold+reward;
 G.gold+=totalGold; G.crests+=EXP.crests; G.busts+=EXP.busts;
 countTrip(success,retreated,totalGold);
 EXP.combatState=null; EXP.roadLeg=null; const newTrinkets=[],newFinds=[];
 EXP.loot.forEach(k=>{ const t=byKey(TRINKETS,k);
  if(t&&!G.trinkets.includes(t.id)){G.trinkets.push(t.id);newTrinkets.push(t.n);newFinds.push(k);} });
 const {notes,learned,heroRows}=finishHeroRows(survivors,success,m.objective==='boss'&&!!first&&!first.repeat);
 bookTrip(m,success,retreated,first,newFinds,totalGold);
 passWeek(); const built=villageDoneText(); if(built)notes.unshift(built); if(bet&&!lostLine)notes.push(bet);
 const wasBoss=m.objective==='boss'&&success,freed=m.objective==='captive'&&success,wonAll=false, // wonAll: the final boss will set it
  dead=G.graveyard.length; const H=G.homecoming;
 G.homecoming={week:G.week,won:success,boss:wasBoss,ash:!!H&&H.boss&&H.week===G.week-1}; save(); // how the village receives them
 const sum=$('#summary');
 const title=gateSumTitle()||(wasBoss?place().endTitle:freed?place().freedTitle
  :ext&&EXP.extractedBy==='flare'?Tx('SIGNAL FLARE EXTRACTION')
  :ext&&EXP.extractedBy==='milestone'?Tx('SAFE RETURN FROM CAMP'):ext&&retreated?Tx('EMERGENCY RETREAT')
  :success?Tx('EXPEDITION COMPLETE'):retreated?Tx('A PRUDENT RETREAT'):Tx('THE PARTY IS LOST'));
 const line=gateSumLine()||(freed?m.freed||place().freed
  :wasBoss?place().endLine
  :ext&&EXP.extractedBy==='flare'?pickNarr('extFlareHome')
  :ext&&EXP.extractedBy==='milestone'?pickNarr('extCampHome')
  :ext&&retreated?pickNarr('extRetreat')
  :success?pickNarr('done'):retreated?pickNarr('retreat')
  :Tx('No lantern returns {x} tonight. The village lights another, and the stagecoach — punctual as grief — brings fresh hopefuls. '
    +'The campaign endures.',{x:(ext?Tx('down from the road'):place().from)}));
 if(success)SFX.fanfare(); else if(retreated)SFX.bell(); else SFX.toll();
 if(sum){ sum.hidden=false;
  sum.innerHTML=summaryHTML({title,line,joined:(first&&first.joined)||null,first,posted,finds:newTrinkets,notes,learned,heroRows,pack,dead,ext,
   retreated,lostLine,reward,gold:totalGold,bonus,wasBoss,wonAll,party:survivors}); }
 updateHUD(); villageAhead(); }
/** A wipe (on the road or in the estate): carried gold, crests, busts, named finds and the pack are all lost. Returns the summary note. */
function forfeitSpoils(){
 const p=[]; if(EXP.gold)p.push(EXP.gold+'g'); if(EXP.crests)p.push(Txn(EXP.crests,'{n} crest','{n} crests')); if(EXP.busts)p.push(
   Txn(EXP.busts,'{n} bust','{n} busts'));
 if(EXP.loot.length)p.push(Txn(EXP.loot.length,'{n} trinket','{n} trinkets'));
 if(Object.values(EXP.prov).some(v=>v>0))p.push(Tx('the pack'));
 EXP.gold=0; EXP.crests=0; EXP.busts=0; EXP.loot=[]; for(const k in EXP.prov)EXP.prov[k]=0;
 return p.length?Tx('lost with the party: {x}',{x:p.join(', ')}):Tx('nothing was carried');
}
/** The unused pack goes back to the storehouse. Returns the notes for the summary: what came back, and what a full storehouse had no
    room for. */
function returnPack(){ const back=[],lost=[];
 for(const k in PROVISIONS){ const n=Math.max(0,Math.floor(+EXP.prov[k]||0)); if(!n)continue;
  const had=G.store[k]||0,now=Math.max(had,Math.min(storeCap(k),had+n)),put=now-had; G.store[k]=now; EXP.prov[k]=0;
  if(put)back.push(provCount(k,put)); if(n>put)lost.push(provCount(k,n-put)); }
 return {back:back.length?Tx('Returned to the Supplies house: {x}',{x:back.join(', ')}):'',
  lost:lost.length?Tx('No room left for: {x}',{x:lost.join(', ')}):''}; }
const packText=p=>[p.back,p.lost].filter(Boolean).join('<br>');
/* Apply victory rewards, exterior depth bonuses (`bonus` = their line on the summary) and quest progression. */
function finishRewards(m,ext,success){
 let reward=0,bonus='',posted=[],first=null;
 if(success){
  if(ext){
   const n=extStepsWalked(),b=exteriorDepthBonus(n);
   const x=[b.crests?`+${b.crests} ◆`:'',b.busts?`+${b.busts} ♟`:''].filter(Boolean).join(' ');
   EXP.crests+=b.crests; EXP.busts+=b.busts;
   if(x)bonus=Tx('Found on the long walk, {n} crossroads up the road: {x}',{n,x});
   if(extStepsWalked()>=1){ G.missionsDone++; posted=questExpeditionDone(false,!!EXP.foundHere); }
  }else{
   reward=missionReward(m,EXP.locScale||null); first=claimFirstClear(m); G.missionsDone++; posted=questExpeditionDone(missionLocation(m).id);
  }
 }
 return {reward,posted,first,bonus};
}
/** XP each survivor earns: the battles won this run (EXP.winXp, by fight pay), plus xpWin for a camp, objective or boss, and
    xpBoss for a location boss beaten for the first time (`seal`; a rematch pays like any quest). */
function expeditionXp(success,seal=false){ const T=TUNE.expedition,won=Math.round(EXP.winXp||0);
 return (success&&EXP.extractedBy!=='flare'&&(!isExterior()||extStepsWalked()>=1)?T.xpWin:0)+won+(success&&seal?T.xpBoss:0); }
/* Update surviving heroes and build summary rows . */
function finishHeroRows(survivors,success,seal=false){
 const notes=[],ups=[],learned=[]; // learned: XP beyond the others', from fighting beside the more experienced
 const heroRows=[],xpGain=expeditionXp(success,seal);
 survivors.forEach(h=>{ const st0=(EXP.start&&EXP.start[h.id])||{stress:Math.round(h.stress),xp:h.xp,level:h.level};
  const wasMax=h.level>=TUNE.expedition.xpLevels.length-1;
  const gained=[]; // quirks earned on this return, shown as chips on the hero's row
  const cu=catchUpXp(mission(),earnedLevel(st0),success,xpGain); h.xp+=xpGain+cu; if(cu)learned.push(`${esc(h.name.split(' ')[0])} +${cu}`);
  const up=levelReady(h)&&!(levelForXp(st0.xp)>h.level); // newly ready: the player raises the level in the Roster
  if(up)ups.push(esc(h.name.split(' ')[0]));
  if(Math.random()<TUNE.expedition.returnQuirkChance){ const q=Math.random()<TUNE.expedition.returnPosQuirkChance?pick(QUIRKS_POS):pick(QUIRKS_NEG);
   if(addQuirk(h,q))gained.push(q.key); }
  if(h.stress<TUNE.stress.resolve&&h.affliction&&Math.random()<TUNE.expedition.returnAfflictShakeChance){notes.push(
    Tx('{h} shakes off {moodName}.',{...heroTF(h),moodName:moodName(h.affliction)}));h.affliction=null;}
  h.virtue=null; h.hp=maxHp(h); // after the new quirk: it may change the most HP they can have
  heroRows.push(sumMateHTML({h,st0,xp:xpGain?xpGain+cu:0,wasMax,gained})); });
 if(survivors.length&&!xpGain)notes.unshift(isExterior()?Tx('No XP: heroes learn from battles won, and from riding home from a camp.')
  :Tx('No XP: heroes learn from battles won, and from a quest completed.'));
 if(ups.length)notes.push(Tx('Ready for a new level: {x}. Raise it on the hero’s page in the Roster.',{x:ups.join(', ')}));
 return {notes,learned,heroRows:[...heroRows,...fallenRows()]};
}
/* Campaign-complete recap: presentation of data the campaign already keeps. */
function campaignRecapHTML(){ const st=G.stats||{expeditions:0,goldEarned:0,retreats:0,wipes:0};
 const fallen=G.graveyard;
 return `<h3 class="cz" style="color:var(--gold2);margin-top:6px">${Tx('The Reeve’s Ledger, Closed')}</h3>
  <div class="stat-grid">
   <div class="stat"><b>${G.missionsDone}</b><span>${Tx('expeditions completed')}</span></div>
   <div class="stat"><b>${Math.max(st.expeditions||0,G.missionsDone)}</b><span>${Tx('expeditions undertaken')}</span></div>
   <div class="stat"><b>${G.week-1}</b><span>${Tx('weeks of winter')}</span></div>
   ${st.goldEarned?`<div class="stat"><b>${st.goldEarned.toLocaleString('en-GB')}</b><span>${Tx('gold brought home')}</span></div>`:''}
   <div class="stat"><b>${fallen.length}</b><span>${Tx('heroes lost')}</span></div>
   <div class="stat"><b>${G.roster.length}</b><span>${Tx('heroes standing')}</span></div>
  </div>
  ${fallen.length?`<p class="small" style="margin-top:12px">${Tx('Remembered in the churchyard:')}</p>
   <div class="fallen-list">${fallen.map(d=>`<div class="row"><span>† <b style="color:#fff">${esc(d.name)}</b> <span class="small">${CLASSES[d.cls].name}</span></span><span class="small">${Tx('week {week}',{week:d.week})}</span></div>`).join('')}</div>`
   :`<p class="small" style="margin-top:12px">${Tx('Not one grave dug. The sexton is furious, and quietly proud.')}</p>`}`; }
function confirmNewCampaign(){ confirmModal(
  Tx('Begin a new campaign? This village, its heroes and its graves will be forgotten — the mountain, however, will remember '
    +'everything.'),()=>{
 localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup');
 G=null; EXP=null; closeModal(); newGame(); },Tx('Begin a new campaign')); }
function returnToVillage(){ if(EXP&&EXP.over)G.sealsSeen=sealsHeld(); // the summary told of it: the village does not say it again
 UI.vReturn=EXP?[...partyHeroes(),EXP.freed].filter(Boolean).map(h=>h.id):null; // a freed hero comes home with them
 UI.gateGo=null; EXP=null; resetSceneAfterRun();
 save(); UI.screen='hub'; render(); window.scrollTo(0,0); }
/** The scene as no run left it. */
function resetSceneAfterRun(){ const s=scene();
 s.errand=null; s.freed=null; s.ended=false;s.busy=false;s.dark=0;s.zoomT=1;s.focusXT=VW/2;s.partyOff=0;s.partyOffT=0;s.doorOff=0;s.approachCam=0;s.walking=0; s.transit=null;
 s.flight=0; s.winded=false; s.celebrate=0; s.lidU=0; s.rankGap=0; s.gait=null; s.sizing=null; s.run=false; s.skip=false; s.curioChoice=false; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({confirmNewCampaign, finishExpedition, returnToVillage});
