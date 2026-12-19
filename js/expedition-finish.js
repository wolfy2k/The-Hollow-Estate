/* The Hollow Estate — Ještěd · js/expedition-finish.js
   Expedition end: retreat, finish and summary, campaign recap, return to village.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const FREED_LINE='The wardens fall. A chain slides to the cellar floor, and someone who owes this house nothing walks out beside you.';
function retreat(){ if(EXP.over||scene().busy||EXP.combat||extAtCamp())return; // at a camp the carriage is the way home
 if(isExterior()){
  EXP.extractedBy='retreat';
  EXP.gold=Math.round(EXP.gold*TUNE.exterior.retreatGoldKeep);
 }
 partyHeroes().forEach(h=>addStress(h,TUNE.expedition.retreatStress,'retreat'));
 finishExpedition(false,true); }
/** A trip with no battle (won, lost or fled) and nothing brought home does not count, however far it walked: turning
    back from it passes no week, so a one-step march cannot farm the coach, the shop and the relief beds. */
function tripWasIdle(){ return !EXP.fought&&!EXP.combat&&!EXP.gold&&!EXP.crests&&!EXP.busts&&!EXP.loot.length; }
/** Turned back before setting out: the pack goes back to the storehouse and the campaign is untouched (no week passes,
    resting heroes stay resting, no return heal or quirk rolls, no new coach or shop stock). Stops ride-home rerolls. */
function finishIdleTrip(){ EXP.over=true;
 if(EXP.departed&&EXP.keptMap){ G.path.depart=G.path.depart||{}; G.path.depart[EXP.startCamp||0]=EXP.keptMap; }
 const s=scene(); s.ended=true; s.busy=false; hint(''); EXP.combatState=null; EXP.roadLeg=null;
 const backHome=returnPack(),from=isExterior()?(EXP.startCamp>0?'Camp '+EXP.startCamp:'the village edge'):'the manor gate';
 save(); SFX.click();
 const sum=$('#summary'); if(!sum)return;
 sum.hidden=false;
 sum.innerHTML=`<div class="sum-box"><h2>TURNED BACK</h2>
  <p class="narrator" style="margin:14px 0">“The party found neither a fight nor a farthing beyond ${from}. The village barely noticed they were gone.”</p>
  <p class="small">No week passes: resting heroes still rest, and the coach and shop keep their stock.</p>
  ${backHome?`<p class="small" style="margin-top:4px">${backHome}</p>`:''}
  <div class="row sum-actions" style="justify-content:center;margin-top:18px">
  ${uiBtn({label:'Return to the Village',act:'returnToVillage',tone:'primary'})}</div></div>`;
 updateHUD(); }
function finishExpedition(success,retreated=false){ if(EXP.over)return;
 if((retreated||EXP.extractedBy==='milestone')&&tripWasIdle())return finishIdleTrip(); EXP.over=true;
 const s=scene(),m=mission(),survivors=partyHeroes(),ext=isExterior(); s.ended=true; s.busy=false; hint('');
 const lostLine=!success&&!retreated?forfeitSpoils():''; // a wipe (road or manor) leaves every carried spoil behind
 const backHome=lostLine?'':returnPack(); // otherwise the unused pack goes back on the storehouse shelves
 const {reward,posted,first}=finishRewards(m,ext,success);
 const totalGold=EXP.gold+reward;
 G.gold+=totalGold; G.crests+=EXP.crests; G.busts+=EXP.busts;
 G.stats=G.stats||{expeditions:0,goldEarned:0,retreats:0,wipes:0};
 G.stats.expeditions++; G.stats.goldEarned+=totalGold;
 if(retreated)G.stats.retreats++; if(!success&&!retreated)G.stats.wipes++;
 EXP.combatState=null; EXP.roadLeg=null; const newTrinkets=[];
 EXP.loot.forEach(name=>{ const t=TRINKETS.find(x=>x.n===name);
  if(t&&!G.trinkets.includes(t.id)){G.trinkets.push(t.id);newTrinkets.push(t.n);} });
 const {notes,heroRows}=finishHeroRows(survivors,success);
 G.roster.forEach(h=>{ h.resting=false; h.tavernUsed=false; });
 G.reliefUsed={tavern:0,abbey:0,sanitarium:0}; G.week++; refreshCoach(); G.shopStock=rollShopStock(G.trinkets);
 const wasBoss=m.objective==='boss'&&success,dead=G.graveyard.length; save();
 const sum=$('#summary');
 const title=wasBoss?'THE STEWARD IS DISMISSED':m.objective==='captive'&&success?'THE PRISONER IS FREE'
  :ext&&EXP.extractedBy==='flare'?'SIGNAL FLARE EXTRACTION'
  :ext&&EXP.extractedBy==='milestone'?'SAFE RETURN FROM CAMP'
  :ext&&retreated?'EMERGENCY RETREAT'
  :success?'EXPEDITION COMPLETE':retreated?'A PRUDENT RETREAT':'THE PARTY IS LOST';
 const line=m.objective==='captive'&&success?FREED_LINE
  :wasBoss?'The keys fall silent, one by one, like a household finally allowed to sleep. Above the ridge, Ještěd’s light burns on — and for the first time in thirty winters, the manor’s windows answer with honest darkness.'
  :ext&&EXP.extractedBy==='flare'?pickNarr('extFlareHome')
  :ext&&EXP.extractedBy==='milestone'?pickNarr('extCampHome')
  :ext&&retreated?pickNarr('extRetreat')
  :success?pickNarr('victory'):retreated?pickNarr('retreat')
  :'No lantern returns '+(ext?'down from the road':'from the manor')+' tonight. The village lights another,'
   +' and the stagecoach — punctual as grief — brings fresh hopefuls. The campaign endures.';
 if(success)SFX.bell(); else SFX.stress();
 if(sum){ sum.hidden=false;
  const goldSub=summaryGoldSub(ext,reward,retreated,lostLine);
  const metaLine=ext
   ?`${campSummaryLine()}Furthest crossroads ${EXP.maxDepth||0} · ${EXP.explored} explored · light ${Math.round(EXP.torch)}/100 on return`
   :`${EXP.explored} room${EXP.explored===1?'':'s'} explored · ${EXP.turns} corridor${EXP.turns===1?'':'s'} walked · light ${Math.round(EXP.torch)}/100 on return`;
  sum.innerHTML=`<div class="sum-box">${wasBoss?`<img class="ending-art" src="assets/title.webp"
   alt="The manor beneath Ještěd, its windows dark at last">`:''}<h2>${title}</h2>
   <p class="narrator" style="margin:14px 0">“${line}”</p>
   ${wasBoss?campaignRecapHTML():''}
   <p><span class="gold">+${totalGold} gold</span> <span class="small">${goldSub}</span> · ◆ +${EXP.crests} crests · ♟ +${EXP.busts} busts${EXP.relics?' · ✦ '+EXP.relics+' relics':''}</p>
   <p class="small" style="margin-top:4px">${metaLine}</p>
   ${backHome?`<p class="small" style="margin-top:4px">${backHome}</p>`:''}
   <div class="sum-heroes">${heroRows.join('')}</div>
   ${questNotesHTML(posted,first)}
   ${newTrinkets.length?`<p style="margin-top:6px">✦ Trinket: ${newTrinkets.join(', ')}</p>`:''}
   ${dead?`<p class="small" style="margin-top:8px">Graves in the churchyard: ${dead}</p>`:''}
   ${notes.length?`<p class="small" style="margin-top:8px">${notes.join('<br>')}</p>`:''}
   <div class="row sum-actions" style="justify-content:center;margin-top:18px">
   <button class="primary" style="font-size:16px;padding:13px 30px"
    data-act="returnToVillage">${wasBoss?'Rule the Quiet Estate':'Return to the Village'}</button>
   ${wasBoss?`<button style="font-size:15px;padding:13px 24px" data-act="confirmNewCampaign">Begin a New Campaign</button>`:''}
   </div>
   ${wasBoss?'<p class="small" style="margin-top:10px">The estate is yours to keep ruling — or to inherit all over again, with fresh hopefuls and the same old house.</p>':''}
   </div>`; }
 updateHUD(); }
/** Summary lines for the quests: the first-clear heirlooms paid, and the notices newly pinned. */
function questNotesHTML(posted,first){
 return (first?`<p class="gold" style="margin-top:6px">${first.repeat?'Repeat bonus':'First clear'}: ${firstClearText(first)}</p>`:'')
  +(posted.length?`<p class="gold quest-posted" style="margin-top:8px">New quest posted: ${posted.join(', ')}</p>`:''); }
/** Summary note under the gold total: kept + road bonus, the retreat's drop, or what a wipe lost. */
function summaryGoldSub(ext,reward,retreated,lostLine){
 return ext
   ?(lostLine?`(${lostLine})`:`(${EXP.gold} kept${reward?' + '+reward+' road bonus':''}`
    +`${retreated?` · ${Math.round((1-TUNE.exterior.retreatGoldKeep)*100)}% gold dropped in snow`:''})`)
   :lostLine?`(${lostLine})`:`(${EXP.gold} found${reward?' + '+reward+' objective reward':''})`;
}
/** A wipe (on the road or in the manor): carried gold, crests, busts, named finds and the pack are all lost. Returns the summary note. */
function forfeitSpoils(){
 const p=[]; if(EXP.gold)p.push(EXP.gold+'g'); if(EXP.crests)p.push(EXP.crests+' crests'); if(EXP.busts)p.push(EXP.busts+' busts');
 if(EXP.loot.length)p.push(EXP.loot.length+' find'+(EXP.loot.length===1?'':'s'));
 if(Object.values(EXP.prov).some(v=>v>0))p.push('the pack');
 EXP.gold=0; EXP.crests=0; EXP.busts=0; EXP.loot=[]; for(const k in EXP.prov)EXP.prov[k]=0;
 return p.length?'lost with the party: '+p.join(', '):'nothing was carried';
}
/** The unused pack goes back to the storehouse (never above its limit). Returns the summary note ('' = nothing came back). */
function returnPack(){ const p=[];
 for(const k in PROVISIONS){ const n=Math.max(0,Math.floor(+EXP.prov[k]||0)); if(!n)continue;
  G.store[k]=Math.min(storeCap(k),(G.store[k]||0)+n); EXP.prov[k]=0; p.push(n+' '+PROVISIONS[k].n); }
 return p.length?'Returned to the storehouse: '+p.join(', '):''; }
/* Apply victory rewards, exterior depth bonuses and quest progression. */
function finishRewards(m,ext,success){
 let reward=0,bonusCrests=0,bonusBusts=0,posted=[],first=null;
 if(success){
  if(ext){
   const b=exteriorDepthBonus(extStepsWalked());
   reward=roadBonus(EXP.extractedBy==='flare'?'flare':'camp'); // a flare pays part, the carriage all of it
   bonusCrests=b.crests; bonusBusts=b.busts;
   EXP.crests+=bonusCrests; EXP.busts+=bonusBusts;
   if(b.trinketChance>0&&Math.random()<b.trinketChance){
    const unowned=commonTrinkets().filter(x2=>!G.trinkets.includes(x2.id)&&!EXP.loot.includes(x2.n));
    if(unowned.length)EXP.loot.push(pick(unowned).n);
   }
   if(extStepsWalked()>=1){ G.missionsDone++; posted=questExpeditionDone(false,!!EXP.foundHere); }
  }else{
   reward=missionReward(m,EXP.locScale||null); first=claimFirstClear(m); G.missionsDone++; posted=questExpeditionDone(true);
   if(m.objective==='boss')G.campaignWon=true;
  }
 }
 return {reward,posted,first};
}
/** XP each survivor earns: a camp, objective or boss pays in full; a flare or a retreat pays only for battles won. */
function expeditionXp(success){ const T=TUNE.expedition,wins=EXP.wins||0;
 if(success&&EXP.extractedBy!=='flare'&&(!isExterior()||extStepsWalked()>=1))return T.xpWin;
 return Math.min(success?T.xpFlare:T.xpLoss,wins); }
/** The summary row's level strip: the bar fills from the XP the hero left with (`xp0`) to now; full = a level is ready. */
function sumXpHTML(h,xp0){ const p=xpProgress(h),ready=levelReady(h),pct=p?Math.round(p.have/p.need*100):100;
 const from=p?Math.round(clamp(xp0-xpForLevel(h.level),0,p.need)/p.need*100):100;
 const next=`Level ${h.level+2}`;
 const aria=`Level ${shownLevel(h)}, ${!p?'max level':ready?`ready for ${next}`:`${p.have} of ${p.need} XP to ${next}`}`;
 return `<div class="sh-xp${ready?' ready':''}"><span class="sh-lbl">★ Level ${shownLevel(h)}</span><div class="bar xpbar" role="img"
  aria-label="${aria}"><i style="--from:${from}%;width:${pct}%"></i></div>
  <span class="sh-delta${ready?' gold':''}">${!p?'MAX':ready?'Level up ↑':`${p.have}/${p.need} XP`}</span></div>`; }
/* Update surviving heroes and build summary rows. */
function finishHeroRows(survivors,success){
 const notes=[]; const heroRows=[],xpGain=expeditionXp(success);
 survivors.forEach(h=>{ const st0=(EXP.start&&EXP.start[h.id])||{stress:Math.round(h.stress),xp:h.xp,level:h.level};
  const wasMax=h.level>=TUNE.expedition.xpLevels.length-1;
  const gained=[]; // quirks earned on this return, shown as chips on the hero's row
  const cu=success?catchUpXp(mission(),st0.level):0; h.xp+=xpGain+cu;
  const up=levelReady(h)&&!(levelForXp(st0.xp)>h.level); // newly ready: the player raises the level in the Roster
  if(up)notes.push(`${esc(h.name)} is ready for Level ${h.level+2}: raise it on their page in the Roster.`);
  h.hp=maxHp(h);
  if(Math.random()<TUNE.expedition.returnQuirkChance){ const q=Math.random()<TUNE.expedition.returnPosQuirkChance?pick(QUIRKS_POS):pick(QUIRKS_NEG);
   if(!h.quirks.includes(q.n)){h.quirks.push(q.n);gained.push(q.n);} }
  if(h.stress<TUNE.stress.resolve&&h.affliction&&Math.random()<TUNE.expedition.returnAfflictShakeChance){notes.push(`${esc(h.name)} shakes off ${h.affliction}.`);h.affliction=null;}
  h.virtue=null;
  // summary row: bust, level XP track, labeled stress bar with coloured delta, new quirks as chips
  const s1=Math.round(h.stress),d=s1-st0.stress,dc=d<0?'down':d>=50?'up hi':d>0?'up':'';
  const xpLine=wasMax?'':xpGain?` · +${xpGain+cu} XP${cu?' (catch-up)':''}`:' · No XP: no battle won';
  heroRows.push(`<div class="sum-hero">${portraitHTML(h.cls)}
   <div class="sh-main"><div class="sh-top"><b class="hname">${esc(h.name)}</b><span class="small">${CLASSES[h.cls].name}${xpLine}${up?` · <b class="gold">Level ${h.level+2} ready!</b>`:''}</span></div>
    <div class="sh-stress"><span class="sh-lbl">↯ Stress</span><div class="bar stressbar${s1>=100?' hot':''}" role="img" aria-label="Stress ${s1} of 200"><i style="width:${clamp(s1/2,0,100)}%"></i></div>
     <span class="sh-delta ${dc}">${st0.stress} → ${s1} (${d>0?'+':''}${d})</span></div>
    ${sumXpHTML(h,st0.xp)}
    <div>${h.affliction?`<span class="tag aff">${h.affliction}</span>`:''}${gained.map(n=>{const pos=QUIRKS_POS.some(x=>x.n===n);return `<span class="tag ${pos?'pos':'neg'}" title="${(quirkObj(n)||{}).d||''}">${pos?'+':'−'} ${n}</span>`;}).join('')}</div></div></div>`); });
 return {notes,heroRows};
}
/* Campaign-complete recap: presentation of data the campaign already keeps. */
function campaignRecapHTML(){ const st=G.stats||{expeditions:0,goldEarned:0,retreats:0,wipes:0};
 const fallen=G.graveyard;
 return `<h3 class="cz" style="color:var(--gold2);margin-top:6px">The Estate Ledger, Closed</h3>
  <div class="stat-grid">
   <div class="stat"><b>${G.missionsDone}</b><span>expeditions completed</span></div>
   <div class="stat"><b>${Math.max(st.expeditions||0,G.missionsDone)}</b><span>expeditions undertaken</span></div>
   <div class="stat"><b>${G.week-1}</b><span>weeks of winter</span></div>
   ${st.goldEarned?`<div class="stat"><b>${st.goldEarned.toLocaleString('en-GB')}</b><span>gold wrested from the manor</span></div>`:''}
   <div class="stat"><b>${fallen.length}</b><span>heroes lost</span></div>
   <div class="stat"><b>${G.roster.length}</b><span>heroes standing</span></div>
  </div>
  ${fallen.length?`<p class="small" style="margin-top:12px">Remembered in the churchyard:</p>
   <div class="fallen-list">${fallen.map(d=>`<div class="row"><span>† <b style="color:#fff">${esc(d.name)}</b> <span class="small">${CLASSES[d.cls].name}</span></span><span class="small">week ${d.week}</span></div>`).join('')}</div>`
   :'<p class="small" style="margin-top:12px">Not one grave dug. The sexton is furious, and quietly proud.</p>'}`; }
function confirmNewCampaign(){ confirmModal('Begin a new campaign? This estate, its heroes and its graves will be forgotten — the manor, however, will remember everything.',()=>{
 localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup');
 G=null; EXP=null; closeModal(); newGame(); }); }
function returnToVillage(){ UI.vReturn=EXP?partyHeroes().map(h=>h.id):null; EXP=null; const s=scene();
 s.errand=null; s.ended=false;s.busy=false;s.dark=0;s.zoomT=1;s.focusXT=VW/2;s.partyOff=0;s.partyOffT=0;s.doorOff=0;s.approachCam=0;s.walking=0; s.transit=null; s.corridorA=0;s.bgDip=0;
 stopWind(); setDroneIntensity(false); save(); UI.screen='hub'; render(); window.scrollTo(0,0); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({confirmNewCampaign, finishExpedition, returnToVillage});
