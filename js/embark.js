/* The Hollow Estate — Ještěd · js/embark.js
   Expedition preparation screen: objective, party of four, provisions.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== EMBARK ============================== */
function lastPartyValid(){ if(!G.last||!Array.isArray(G.last.party))return false;
 const ids=G.last.party.filter(id=>{const h=heroById(id);return h&&!h.resting;});
 return ids.length===4; }
function gotoEmbark(){ SFX.click(); const te=$('#toast'); if(te)te.className='toast';
 if(G.roster.length+G.coach.length<4){refreshCoach();save();} UI.screen='embark'; markQuestsSeen(); window.scrollTo(0,0);
 if(lastPartyValid()){ UI.party=[...G.last.party];
  UI.prov=fitProv({food:8,oil:4,bandage:2,antivenom:2,key:1,shovel:1,flare:0,...G.last.prov});
  if(missionAvailable(MISSIONS.find(x=>x.id===G.last.mission))&&(G.last.mission!=='boss'||G.bossUnlocked))UI.mission=G.last.mission; }
 else UI.party=G.roster.filter(h=>!h.resting).slice(0,4).map(h=>h.id);
 UI.startCamp=pathBest(); // Endless Path: continue from the best camp unless the picker says otherwise
 if(G.bossUnlocked&&!G.campaignWon&&!lastPartyValid()&&questRevealed('boss'))UI.mission='boss';
 UI.prov=fitProv(UI.prov); ensureMission(); render(); }
/** Is the Supplies shed standing (no shed = nothing to buy, the party marches with an empty pack)? */
function hasSupplies(){ return !!villageHouses().shop; }
/** A pack clipped to each provision's max; all zero while the Supplies shed is not standing. */
function fitProv(p){ const out={},ok=hasSupplies();
 for(const k in PROVISIONS)out[k]=ok?clamp(Math.floor(+(p&&p[k])||0),0,PROVISIONS[k].max):0;
 return /** @type {Record<string,number>} */(out); }
/** Supply price multiplier: the road by the start camp, the manor by the mission tier (TUNE.supplyScale). */
function provMult(){ const m=MISSIONS.find(x=>x.id===UI.mission),S=TUNE.supplyScale; if(!m)return 1;
 return m.mode==='exterior'?1+S.perCamp*startCampChoice():S.tierMult[clamp(m.tier-1,0,S.tierMult.length-1)]; }
function provPrice(k){ return Math.round(PROVISIONS[k].price*provMult()); }
/* ---- destinations: the Endless Path (always) plus every discovered location ---- */
/** Destination of a mission: a location id, or 'road' for the Endless Path. */
function destOf(m){ const l=missionLocation(m); return l?l.id:'road'; }
function curDest(){ return destOf(MISSIONS.find(x=>x.id===UI.mission)); }
/** Destinations offered now, in order: the road, then discovered locations with at least one posted quest. */
function destinations(){ return ['road',...LOCATIONS.filter(l=>locationDiscovered(l.id)&&destMissions(l.id).length).map(l=>l.id)]; }
/** Missions offered at a destination (road = the Endless Path itself). */
function destMissions(dest){ return availableMissions().filter(m=>destOf(m)===dest); }
/** Select a destination without rendering: the road picks the Endless Path; a location keeps its quest,
    else the open boss fight, else its first posted quest. */
function selectDest(dest){
 if(curDest()===dest)return;
 const ms=destMissions(dest); if(!ms.length)return;
 const m=ms.find(x=>x.id==='boss'&&G.bossUnlocked&&!G.campaignWon)||ms.find(x=>x.id!=='boss')||ms[0];
 UI.mission=m.id; if(m.mode!=='exterior'&&UI.prov&&UI.prov.flare)UI.prov.flare=0;
}
/** Village Provisions shop: the embark screen, scrolled to step 4. */
function embarkProv(){ gotoEmbark(); const el=$('#prov-step'); if(el)el.scrollIntoView({block:'start',behavior:reducedMotion()?'auto':'smooth'}); }
function pickDest(dest){ selectDest(dest); SFX.click(); render(); }
/** Village: open the embark screen with this destination already chosen. */
function embarkTo(dest){ gotoEmbark(); selectDest(dest); render(); }
/** Card facts of a destination: name, tag, art, blurb and a stats line. */
function destInfo(dest){
 if(dest==='road')return {n:'The Ještěd Road',tag:'ENDLESS',cls:'dest-road',art:'',
  d:'A winter road beneath Ještěd, forward only. Danger grows with every camp.',
  stats:`⛺ Furthest camp reached: <b class="gold">${pathBest()}</b> · a camp every ${TUNE.exterior.campGap.join('–')} crossroads`};
 const l=locationById(dest),ms=destMissions(dest);
 return {n:l.n,tag:'DISCOVERED',cls:'dest-loc',art:l.art,d:l.d,
  stats:`📜 ${ms.length} quest${ms.length===1?'':'s'} posted`};
}
/** One destination card on the embark screen (click = select it). */
function destCardHTML(dest){ const i=destInfo(dest),sel=curDest()===dest;
 return `<div class="panel dest-card ${i.cls}${sel?' picked':''}" tabindex="0" role="button" aria-pressed="${sel}"
  data-act="pickDest" data-a1="${dest}" aria-label="Choose ${i.n}">
  ${i.art?`<img class="dest-art"
   src="assets/${i.art}.webp" alt="">`:''}${sel?'<span class="sel-mark">✓ Selected</span>':''}<span class="dest-tag">${i.tag}</span><h3>${i.n}</h3><p class="small">${i.d}</p><p class="dest-stats small">${i.stats}</p></div>`; }
/** Veiled card for the next undiscovered location: a rumour, no name, no spoilers. */
function destRumourHTML(){ const l=nextUndiscovered(); if(!l)return '';
 return `<div class="panel dest-card dest-unknown" aria-disabled="true"><span class="dest-tag">UNKNOWN</span><h3>? ? ?</h3>
  <p class="small">${l.rumour}</p><p class="dest-stats small">Reach further camps on the road to learn more.</p></div>`; }
/** The destination row (embark step 1). */
function destGridHTML(){ return `<div class="grid dest-grid">${destinations().map(d=>destCardHTML(d)).join('')}${destRumourHTML()}</div>`; }
/** Embark step 2 for a location: its posted quests (a locked boss shows as such). */
function questGridHTML(dest){
 return `<div class="grid mission-grid">${destMissions(dest).map(mm=>{const locked=mm.id==='boss'&&!G.bossUnlocked,tc=['#9fe8b0','#ffd76a','#ff8a7a'][mm.tier-1];
  return `<div class="panel mission-card ${UI.mission===mm.id?'picked':''}" ${locked?'style="opacity:.55"':`tabindex="0" role="button" aria-pressed="${UI.mission===mm.id}" data-act="pickMission" data-a1="${mm.id}"`}>
  ${UI.mission===mm.id?'<span class="sel-mark">✓ Selected</span>':''}<h3>${mm.n}</h3><p class="small">${mm.d}</p>
  <p style="margin-top:8px"><span class="gold">Reward ${mm.reward} gold</span> · <span class="small">${mm.rooms} rooms</span></p>
  <p class="small" style="margin-top:2px">Danger <span style="color:${tc}">${levelPips(mm.tier,3,'Danger')}</span> ${['gentle','serious','severe'][mm.tier-1]} · ${mm.rooms<=8?'short':mm.rooms<=10?'medium':'long'} expedition</p>
  ${locked?'<p class="red small">Locked.</p>':''}
  ${mm.id==='boss'&&G.campaignWon?'<p class="tealc small">The Steward is dismissed. Rematch, if you insist.</p>':''}</div>`;}).join('')}</div>`; }
/** Embark step 2 for the road: where to start, plus the road's rules of thumb. */
function roadStepHTML(){ const T=TUNE.exterior;
 return `${startPickerHTML()}<p class="small"
  style="margin-top:6px">Road bonus <span class="gold">+${T.depthBonusGold}g per step walked</span>,
  +${Math.round(T.campBonus*100)}% per camp reached ·
  oil, food and rest only work at camps: the fire relights the lantern, oil keeps it bright — pack for the stretch.</p>`; }
/** Furthest camp ever reached (G.path.best). */
function pathBest(){ return Math.max(0,Math.floor((G.path&&G.path.best)||0)); }
/** The camp the Endless Path run starts from: the picker's choice (default best), clamped to 0..best. */
function startCampChoice(){ return clamp(UI.startCamp==null?pathBest():UI.startCamp,0,pathBest()); }
function pickStart(n){ UI.startCamp=clamp(+n||0,0,pathBest()); SFX.click(); render(); }
function stepStart(d){ pickStart(startCampChoice()+(+d||0)); }
/** "Where to Start" picker of the road (embark step 2): Continue from best (primary), Scratch, or any lower camp via the stepper. */
function startPickerHTML(){ const best=pathBest(),cur=startCampChoice(),T=TUNE.exterior;
 if(best<=0)return `<div class="panel start-picker">
  <p class="small">The road begins at the village edge. Reach a camp and it becomes a place to continue from.</p></div>`;
 const sel=n=>cur===n?'primary':'ghost';
 const where=cur>0?`Camp ${cur}`:'the village edge';
 return `<div class="panel start-picker"><div class="row sp-row">
  <button class="${sel(best)} sp-continue" data-act="pickStart" data-a1="${best}" aria-pressed="${cur===best}">Continue from Camp ${best}</button>
  <button class="${sel(0)}" data-act="pickStart" data-a1="0" aria-pressed="${cur===0}">Scratch · village edge</button>
  ${best>=2?`<span class="sp-step"><button class="ghost" data-act="stepStart" data-a1="-1" aria-label="Start from an earlier camp"
   ${cur<=0?'disabled':''}>◀</button>
   <b class="sp-cur">${cur>0?'Camp '+cur:'Village edge'}</b>
   <button class="ghost" data-act="stepStart" data-a1="1" aria-label="Start from a later camp"
    ${cur>=best?'disabled':''}>▶</button></span>`:''}</div>
  <p class="small sp-note">Starting at ${where} · <span style="color:#7fd4c9">${extDangerAt(cur)}</span>${cur<best?' — gentler foes, a fine way to level new heroes':''}</p></div>`; }
function embarkAgain(){ gotoEmbark(); startExpedition(); }
function suggestedProv(m){
 if(m.mode==='exterior')return {food:10,oil:6,bandage:2,antivenom:2,key:1,shovel:2,flare:1};
 const long=m.rooms>=11,med=m.rooms>=9;
 return {food:long?16:med?12:8,oil:long?8:med?6:4,bandage:long?4:3,antivenom:long?4:3,
  key:med?2:1,shovel:med?2:1,flare:0}; }
function applySuggestedProv(){ UI.prov=fitProv(suggestedProv(MISSIONS.find(x=>x.id===UI.mission)));
 const trimOrder=['flare','shovel','key','antivenom','bandage','oil','food'];
 while(provCost()>G.gold){ const k=trimOrder.find(k=>UI.prov[k]>0); if(!k)break; UI.prov[k]--; }
 SFX.click(); render(); }
function provWarnings(m){ const sug=suggestedProv(m),w=[],ext=m.mode==='exterior';
 if(ext){ // on the road oil and food only work at camps: warn in camp terms
  const X=TUNE.exterior,g=TUNE.torch.oilGain,meals=Math.floor(UI.prov.food/4);
  // light a stretch costs beyond what the camp fire gives back: the oil keeps the lantern Bright for about this many camps
  const gap=(X.campGap[0]+X.campGap[1])/2;
  const net=Math.max(1,gap*(X.torchStep[0]+X.torchStep[1])/2-X.restTorchGain),camps=Math.floor(UI.prov.oil*g/net);
  if(UI.prov.oil<sug.oil)w.push(`${UI.prov.oil} oil keeps the lantern bright for ~${camps||'no'} camp${camps===1?'':'s'}; after that the camp fire only relights it to Dim`);
  if(UI.prov.food<sug.food)w.push(`${meals||'no'} camp meal${meals===1?'':'s'} (4 food each)`); }
 else{
  if(UI.prov.oil<sug.oil)w.push('light on lantern oil — darkness is crueller and richer');
  if(UI.prov.food<sug.food)w.push('light on food — hunger will find you'); }
 if(UI.prov.bandage<2||UI.prov.antivenom<2)w.push('few cures for bleed/blight');
 if(m.mode==='exterior'&&!(UI.prov.flare>0))w.push('no Signal Flare — rely on Camps to return safely');
 return w; }
function provCost(){ return Object.entries(UI.prov).reduce((s,[k,v])=>s+(PROVISIONS[k]?provPrice(k)*(v||0):0),0); }
/** Embark step 4: the provision grid, or (no Supplies shed yet) a note that the party marches without a pack. */
function provStepHTML(m,extMode){
 if(!hasSupplies())return `<div class="row" id="prov-step" style="margin:20px 0 8px"><h3 class="cz" style="color:var(--gold2)">4 · Supplies</h3></div>
  <div class="panel"><p>The Supplies shed is not raised yet — build it for free in Build mode. You may still march, without provisions.</p>
  <div class="row" style="margin-top:10px">${uiBtn({label:'Back to Village',act:'backToVillage'})}</div></div>`;
 const mult=provMult(),warn=provWarnings(m),sc=startCampChoice();
 const freight=mult>1?`<span class="small" style="color:#7fd4c9">${extMode?`Camp ${sc}`:`Tier ${m.tier}`} freight: ×${+mult.toFixed(2)} supply prices</span>`:'';
 return `<div class="row" id="prov-step" style="margin:20px 0 8px"><h3 class="cz" style="color:var(--gold2)">4 · Supplies</h3>
   <button class="ghost" data-act="applySuggestedProv" title="A sensible load-out for this expedition's length">Suggested load-out</button>
   ${freight}${warn.length?`<span class="small" style="color:#ffd76a">⚠ ${warn.join(' · ')}</span>`:''}</div>
  <div class="grid prov-grid">${Object.entries(PROVISIONS).map(([k,p])=>{const cnt=UI.prov[k]||0,cap=p.max,extOnly=k==='flare'&&!extMode;
   return `<div class="panel prov${k==='flare'?' prov-flare':''}${extOnly?' prov-na':''}">
   <svg viewBox="0 0 24 24"><path d="${p.p}"/></svg>
   <div class="cz" style="color:#fff">${p.n}</div><p class="small">${p.d}</p>
   <p class="small">${extOnly?'<span style="color:#7fd4c9">The Ještěd Road only</span>':`${provPrice(k)} gold each · max ${cap}`}</p>
   <div class="row prov-ctl">
    <button class="ghost" data-act="adjProv" data-a1="${k}" data-a2="-1"
     aria-label="Remove ${p.n}" ${cnt<=0||extOnly?'disabled':''}>−</button><span class="cnt">${cnt}</span>
    <button class="ghost" data-act="adjProv" data-a1="${k}" data-a2="1"
     aria-label="Add ${p.n}" ${cnt>=cap||extOnly?'disabled':''}>+</button></div></div>`;}).join('')}</div>`; }
/* Count how many of a hero's equipped skills can be used from 1-based rank r (1..4). */
function rankFit(h,rank){ const sks=heroSkills(h);
 const usable=sks.filter(sk=>sk.from.includes(rank)).length,total=sks.length;
 return {usable,total,tone:usable>=Math.min(3,total)?'good':usable>=2?'warn':'bad'}; }
function renderEmbark(){ ensureMission(); const m=MISSIONS.find(x=>x.id===UI.mission);
 const avail=G.roster.filter(h=>!h.resting),free=avail.filter(h=>!UI.party.includes(h.id));
 const cost=provCost(),short=G.gold<cost;
 const strained=UI.party.map(id=>heroById(id)).filter(h=>h&&(h.stress>=70||h.affliction));
 const extMode=m.mode==='exterior';
 $('#app').innerHTML=`<div class="screen">${topbar()}<div class="content">
  <div class="row"><h2 class="screen-title">Expedition — ${destInfo(curDest()).n}</h2><span class="spacer"></span>
  <button class="ghost" data-act="backToVillage">Back to Village</button></div>
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">1 · Choose the Destination</h3>
  ${destGridHTML()}
  <h3 class="cz" style="color:var(--gold2);margin:20px 0 8px">2 · ${extMode?'Where to Start':'Choose the Quest'}</h3>
  ${extMode?roadStepHTML():questGridHTML(curDest())}
  <h3 class="cz" style="color:var(--gold2);margin:20px 0 8px">3 · Choose Four Heroes <span class="small">(tap a hero to add, tap a rank to remove; back on left → front on right, matching combat)</span></h3>
  <div class="party-slots">${[3,2,1,0].map(i=>{const h=heroById(UI.party[i]),fit=h?rankFit(h,i+1):null;
   return `<div class="panel slot ${h?'filled':''} ${i===0?'front-slot':''}"><span class="rank-label">RANK ${i+1}${i===0?' · FRONT ⚔':i===3?' · BACK':''}</span>
   ${h?`<button class="slot-main" data-act="toggleParty"
    data-a1="${h.id}" aria-label="Remove ${esc(h.name)} from rank ${i+1}">${portraitHTML(h.cls)}<b style="color:#fff">${esc(h.name)}</b>
    <span class="small">${CLASSES[h.cls].name} · HP ${h.hp}/${maxHp(h)} · Str ${Math.round(h.stress)}</span>
    <span class="rank-fit ${fit.tone}" title="Usable skills from Rank ${i+1}">${fit.usable}/${fit.total} skills usable${fit.tone==='bad'?' ⚠':''}</span>
    <span class="slot-x">tap to remove</span></button>
    <div class="row"><button class="ghost" data-act="moveParty"
     data-a1="${i}" data-a2="1" aria-label="Move ${esc(h.name)} toward the back" ${i>=UI.party.length-1?'disabled':''}>◀</button>
    <button class="ghost" data-act="moveParty"
     data-a1="${i}" data-a2="-1" aria-label="Move ${esc(h.name)} toward the front" ${i===0?'disabled':''}>▶</button></div>`
   :'<span class="small">Empty — pick a hero below</span>'}</div>`;}).join('')}</div>
  <div class="grid roster-grid tile-grid" style="margin-top:12px">
  ${free.map(h=>heroCard(h,{cls:'compact',act:'toggleParty',arg:h.id,label:'Add '+h.name+' to the party'})).join('')
    ||`<p class="panel">${avail.length?'Everyone who can march is already in the party.':'No heroes available — recruit at the stagecoach, or wait for resting heroes.'}</p>`}</div>
  ${G.roster.some(h=>h.resting)?`<p class="small"
   style="margin-top:8px">Resting (unavailable): ${G.roster.filter(h=>h.resting).map(h=>esc(h.name)).join(', ')}</p>`:''}
  ${provStepHTML(m,extMode)}
  <div class="panel embark-bar">
   ${strained.length||short?`<div class="eb-warn">
    ${strained.length?`<p>⚠ ${strained.map(h=>`${esc(h.name.split(' ')[0])} ${Math.round(h.stress)} stress${h.affliction?' ('+h.affliction+')':''}`).join(', ')} — they will reach their breaking point early. The tavern and abbey exist for a reason.</p>`:''}
    ${short?'<p class="red">⚠ Not enough gold for these supplies. The manor accepts no credit.</p>':''}</div>`:''}
   <div class="row eb-main">
   <span class="eb-sum"><span class="eb-long">Supplies: <b class="gold">${cost}g</b> · <span class="${short?'red':''}">${G.gold}g → ${G.gold-cost}g</span> · Party: <b style="color:#fff">${UI.party.length}/4</b> · <b style="color:#fff">${m.n}</b></span>
   <span class="eb-short"><b class="gold">${cost}g</b> · <span class="${short?'red':''}">${G.gold}g → ${G.gold-cost}g</span> · Party <b style="color:#fff">${UI.party.length}/4</b></span></span>
   <span class="spacer"></span>
   <div class="act"><button class="primary big"
    ${UI.party.length!==4||short?'disabled':''} data-act="startExpedition">${extMode?(startCampChoice()>0?'Take the Road · Camp '+startCampChoice():'Take the Road'):'Enter the Manor'}</button>
   ${needText(UI.party.length!==4?`Choose ${4-UI.party.length} more hero${4-UI.party.length===1?'':'es'}`:'')}</div></div>
  </div>
 </div></div>`; }
function toggleParty(id){ const i=UI.party.indexOf(id);
 if(i>=0)UI.party.splice(i,1); else if(UI.party.length<4)UI.party.push(id);
 else{ toast('The party is full — tap a hero in a rank to send them back.'); return; }
 SFX.click(); render(); }
function moveParty(i,dir){ const j=i+dir; if(j<0||j>=UI.party.length)return;
 [UI.party[i],UI.party[j]]=[UI.party[j],UI.party[i]]; SFX.click(); render(); }
function adjProv(k,d){ const m=MISSIONS.find(x=>x.id===UI.mission);
 if(!PROVISIONS[k]||!hasSupplies()||(k==='flare'&&(!m||m.mode!=='exterior')))return;
 const cap=PROVISIONS[k].max; UI.prov[k]=clamp((UI.prov[k]||0)+d,0,cap); SFX.click(); render(); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({adjProv, applySuggestedProv, embarkAgain, embarkProv, embarkTo, gotoEmbark, moveParty, pickDest, pickStart, stepStart,
 toggleParty});
