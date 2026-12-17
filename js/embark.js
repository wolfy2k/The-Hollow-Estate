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
 if(G.roster.length+G.coach.length<4){refreshCoach();save();} UI.screen='hub'; markQuestsSeen();
 if(lastPartyValid()){ UI.party=[...G.last.party];
  if(missionAvailable(MISSIONS.find(x=>x.id===G.last.mission))&&(G.last.mission!=='boss'||G.bossUnlocked))UI.mission=G.last.mission; }
 else UI.party=G.roster.filter(h=>!h.resting).slice(0,4).map(h=>h.id);
 UI.startCamp=pathBest(); // Endless Path: continue from the best camp unless the picker says otherwise
 if(G.bossUnlocked&&!G.campaignWon&&!lastPartyValid()&&questRevealed('boss'))UI.mission='boss';
 ensureMission(); UI.prov=fullPack(); embarkModal(); render(); }
/** Most of a provision the party may pack now: its pack limit, what the storehouse holds, no flare off the road. */
function packCap(k){ const m=MISSIONS.find(x=>x.id===UI.mission);
 return k==='flare'&&(!m||m.mode!=='exterior')?0:Math.min(PROVISIONS[k].max,(G.store&&G.store[k])||0); }
/** A pack clipped to what may be packed now (packCap). */
function fitProv(p){ const out={};
 for(const k in PROVISIONS)out[k]=clamp(Math.floor(+(p&&p[k])||0),0,packCap(k));
 return /** @type {Record<string,number>} */(out); }
/** The default pack: every provision up to its limit, from what the storehouse holds. */
function fullPack(){ return fitProv(Object.fromEntries(Object.entries(PROVISIONS).map(([k,p])=>[k,p.max]))); }
/** Embark → Supplies: switch to the Supplies modal (or close and toast if it is not built). */
function embarkToSupplies(){ if(!villageHouses().shop)closeModal(); villageTab('shop'); }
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
 UI.mission=m.id; if(UI.prov)UI.prov.flare=packCap('flare'); // the flare is a road item: packed on the road, left home elsewhere
}
function pickDest(dest){ selectDest(dest); SFX.click(); render(); }
/** Village: open the embark modal with this destination already chosen. */
function embarkTo(dest){ gotoEmbark(); selectDest(dest); embarkModal(); }
/** Notice Board: open the embark modal with this quest already chosen (if it can be entered now). */
function embarkQuest(id){ const m=MISSIONS.find(x=>x.id===id); UI.vBoardOpen=false; gotoEmbark();
 if(missionAvailable(m)){ UI.mission=id; if(UI.prov)UI.prov.flare=packCap('flare'); } render(); }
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
  ${locked?'<p class="red small">Locked — finish the posted manor quests.</p>':''}
  ${mm.id==='boss'&&G.campaignWon?'<p class="tealc small">The Steward is dismissed. Rematch, if you insist.</p>':''}</div>`;}).join('')}</div>`; }
/** Embark step 2 for the road: where to start, plus the road's rules of thumb. */
function roadStepHTML(){ const T=TUNE.exterior;
 return `${startPickerHTML()}${pgChips([`+${T.depthBonusGold}g per step walked`,
  `+${Math.round(T.campBonus*100)}% per camp reached`,'Oil, food and rest work at camps'])}`; }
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
 if(m.mode==='exterior')return {food:3,oil:6,bandage:2,antivenom:2,key:1,shovel:2,flare:1};
 const long=m.rooms>=11,med=m.rooms>=9;
 return {food:long?4:med?3:2,oil:long?8:med?6:4,bandage:long?4:3,antivenom:long?4:3,
  key:med?2:1,shovel:med?2:1,flare:0}; }
/** Pack the suggested amounts for this expedition (as far as the storehouse holds them). */
function applySuggestedProv(){ UI.prov=fitProv(suggestedProv(MISSIONS.find(x=>x.id===UI.mission))); SFX.click(); render(); }
function packFull(){ UI.prov=fullPack(); SFX.click(); render(); }
function provWarnings(m){ const sug=suggestedProv(m),w=[],ext=m.mode==='exterior';
 if(ext){ // on the road oil and rations only work at camps: warn in camp terms
  const X=TUNE.exterior,g=TUNE.torch.oilGain,meals=UI.prov.food;
  // light a stretch costs beyond what the camp fire gives back: the oil keeps the lantern Bright for about this many camps
  const gap=(X.campGap[0]+X.campGap[1])/2;
  const net=Math.max(1,gap*(X.torchStep[0]+X.torchStep[1])/2-X.restTorchGain),camps=Math.floor(UI.prov.oil*g/net);
  if(UI.prov.oil<sug.oil)w.push(`${UI.prov.oil} oil keeps the lantern bright for ~${camps||'no'} camp${camps===1?'':'s'}; after that the camp fire only relights it to Dim`);
  if(UI.prov.food<sug.food)w.push(`${meals||'no'} camp meal${meals===1?'':'s'} (1 ration each)`); }
 else{
  if(UI.prov.oil<sug.oil)w.push('light on lantern oil — darkness is crueller and richer');
  if(UI.prov.food<sug.food)w.push('light on rations — hunger will find you'); }
 if(UI.prov.bandage<2||UI.prov.antivenom<2)w.push('few cures for bleed/blight');
 if(m.mode==='exterior'&&!(UI.prov.flare>0))w.push('no Signal Flare — rely on Camps to return safely');
 return w; }
/** Embark step 4: pack from the storehouse (bought at Supplies), or a way there when it is empty. */
function provStepHTML(m,extMode){ const keys=Object.keys(PROVISIONS),empty=!keys.some(k=>(G.store[k]||0)>0);
 const short=keys.filter(k=>!(k==='flare'&&!extMode)&&(G.store[k]||0)<PROVISIONS[k].max).map(k=>PROVISIONS[k].n);
 const warn=empty?[]:provWarnings(m),toShop=uiBtn({label:'Go to Supplies',act:'embarkToSupplies',tone:empty?'':'quiet'});
 const head=`<div class="store-head emb-sec" id="prov-step"><h3 class="cz">4 · Pack</h3><span class="spacer"></span>
  ${empty?'':`${uiBtn({label:'Full pack',act:'packFull',tone:'quiet',size:'bar'})}
  ${uiBtn({label:'Suggested pack',act:'applySuggestedProv',tone:'quiet',size:'bar',
   title:'A sensible pack for the road ahead'})}`}</div>${warn.length?pgWhy('⚠ '+warn.join(' · ')):''}`;
 if(empty)return head+`<div class="panel"><p>The storehouse is empty. Provisions are bought at the Supplies house;
  you may still march without a pack.</p><div class="row" style="margin-top:10px">${toShop}</div></div>`;
 return head+`<div class="store-list">${Object.entries(PROVISIONS).map(([k,p])=>{
   const cnt=UI.prov[k]||0,cap=packCap(k),have=G.store[k]||0,extOnly=k==='flare'&&!extMode;
   const pct=cap?Math.round(cnt/cap*100):0;
   return `<div class="store-row pack-row${k==='flare'?' sr-flare':''}${extOnly||!have?' sr-na':''}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p.p}"/></svg>
    <div class="sr-name"><b>${p.n}</b><span class="small">${p.d}</span></div>
    <div class="sr-stock" title="${extOnly?'The Ještěd Road only':`${have} in store · pack up to ${p.max}`}">
     <span class="sr-bar"><i style="width:${pct}%"></i></span>
     <span class="small">${extOnly?'<span style="color:#7fd4c9">Road only</span>':`<b>${cnt}</b>/${cap} <span class="sr-have">(${have})</span>`}</span></div>
    <div class="sr-btns pack-ctl">
     ${uiBtn({label:'−',act:'adjProv',a1:k,a2:'-1',disabled:cnt<=0,aria:`Leave one ${p.n} at home`})}
     <span class="cnt">${cnt}</span>
     ${uiBtn({label:'+',act:'adjProv',a1:k,a2:'1',disabled:cnt>=cap,aria:`Pack one more ${p.n}`})}</div></div>`;
  }).join('')}</div>
  ${short.length?`<div class="row store-note"><span class="small">Not a full pack in the storehouse:
   ${short.join(', ')}.</span>${toShop}</div>`:''}`; }
/* Count how many of a hero's equipped skills can be used from 1-based rank r (1..4). */
function rankFit(h,rank){ const sks=heroSkills(h);
 const usable=sks.filter(sk=>sk.from.includes(rank)).length,total=sks.length;
 return {usable,total,tone:usable>=Math.min(3,total)?'good':usable>=2?'warn':'bad'}; }
function bestPartyOrder(ids){ const n=ids.length; if(n<2)return ids;
 let best=ids,bestScore=-1;
 const perm=(arr,k)=>{ if(k===n){
   const sc=arr.reduce((s,id,i)=>{ const h=heroById(id); return s+(h?rankFit(h,i+1).usable:0); },0);
   if(sc>bestScore){ bestScore=sc; best=[...arr]; } return; }
  for(let i=k;i<n;i++){ [arr[k],arr[i]]=[arr[i],arr[k]]; perm(arr,k+1); [arr[k],arr[i]]=[arr[i],arr[k]]; } };
 perm([...ids],0); return best; }
function embarkSlotHTML(i){ const h=heroById(UI.party[i]),fit=h?rankFit(h,i+1):null;
 const side=i===0?'<span class="slot-side">FRONT</span>':i===3?'<span class="slot-side">BACK</span>':'';
 const grip=h?'<span class="drag-grip" aria-hidden="true" title="Drag to reorder or remove">⋮⋮</span>':'';
 const rank=`<div class="slot-rk">${grip}<div class="slot-rk-t"><span class="rank-label">RANK ${i+1}</span>${side}</div></div>`;
 if(!h)return `<div class="panel slot${i===0?' front-slot':''}" data-rank="${i}">${rank}
  <span class="small slot-empty">Empty — drop a hero here</span></div>`;
 const acts=`<div class="slot-acts">${uiBtn({label:'▲',act:'moveParty',a1:i,a2:-1,tone:'quiet',size:'bar',
   aria:`Move ${esc(h.name)} toward the front`,disabled:i===0})}
  ${uiBtn({label:'▼',act:'moveParty',a1:i,a2:1,tone:'quiet',size:'bar',
   aria:`Move ${esc(h.name)} toward the back`,disabled:i>=UI.party.length-1})}
  ${uiBtn({label:'Remove',act:'toggleParty',a1:h.id,tone:'quiet',size:'bar',cls:'slot-rm',
   aria:`Remove ${esc(h.name)} from rank ${i+1}`,title:'Remove from party'})}</div>`;
 const mid=`<div class="emb-bars">${pgHp(h)}${pgStress(h)}</div>
  <span class="rank-fit ${fit.tone}" title="Usable skills from Rank ${i+1}">${fit.usable}/${fit.total} skills usable${fit.tone==='bad'?' ⚠':''}</span>`;
 return `<div class="panel slot filled${i===0?' front-slot':''}" data-rank="${i}" data-hero="${h.id}">
  ${rank}${pgWho(h)}<div class="pg-mid">${mid}</div>${acts}</div>`; }
function embarkRosterHTML(){ const avail=G.roster.filter(h=>!h.resting),free=avail.filter(h=>!UI.party.includes(h.id));
 const rest=G.roster.filter(h=>h.resting),list=[...free,...rest],nextRank=UI.party.length<4?UI.party.length+1:0;
 const head=`<div class="emb-sub"><span class="cz">Not in Party</span>
  <span class="small">${free.length} ready${rest.length?` · ${rest.length} resting`:''}</span></div>`;
 if(!avail.length&&!rest.length)return head+'<p class="small pg-empty">No heroes available — recruit at the Stagecoach.</p>';
 if(!list.length)return '<div class="emb-drop-empty small">Drop here to remove from party</div>';
 const rows=list.map(h=>{ const off=!!h.resting,tags=heroTags(h),nf=!off&&nextRank?rankFit(h,nextRank):null;
  const mid=`<div class="emb-bars">${pgHp(h)}${pgStress(h)}</div>
   <div class="emb-meta"><span class="small">${roleLine(h.cls)}</span>
    ${nf?`<span class="rank-fit ${nf.tone}">Rank ${nextRank}: ${nf.usable}/${nf.total}</span>`:''}${tags}</div>`;
  const act=off?pgOffBtn('+ Add','Resting'):UI.party.length>=4?pgOffBtn('+ Add','Party full')
   :uiBtn({label:'+ Add',act:'toggleParty',a1:h.id,size:'bar',aria:'Add '+esc(h.name)+' to the party'});
  if(off)return pgRow(h,mid,act,true);
  return `<div class="pg-row emb-drag" data-hero="${h.id}"><span class="drag-grip" aria-hidden="true" title="Drag into a rank">⋮⋮</span>
   ${pgWho(h)}<div class="pg-mid">${mid}</div><div class="pg-acts">${act}</div></div>`; });
 return head+pgList(rows,''); }
function embarkModal(){ ensureMission(); const m=MISSIONS.find(x=>x.id===UI.mission);
 UI.party=UI.party.filter(id=>{ const h=heroById(id); return h&&!h.resting; });
 const packed=Object.values(UI.prov).reduce((s,v)=>s+(+v||0),0);
 const strained=UI.party.map(id=>heroById(id)).filter(h=>h&&(h.stress>=70||h.affliction));
 const extMode=m.mode==='exterior',opt=UI.party.length<2||bestPartyOrder(UI.party).join()===UI.party.join();
 modal(`<div class="vmodal vembark" data-vh="embark">
  <div class="vm-head"><img class="vm-art" src="assets/v-gate.webp" alt=""><h2>Road Gate — ${destInfo(curDest()).n}</h2></div>
  <h3 class="cz emb-sec" style="margin-top:4px">1 · Choose the Destination</h3>
  ${destGridHTML()}
  <h3 class="cz emb-sec">2 · ${extMode?'Where to Start':'Choose the Quest'}</h3>
  ${extMode?roadStepHTML():questGridHTML(curDest())}
  <h3 class="cz emb-sec">3 · Choose Four Heroes</h3>
  <div class="emb-party">
   <div class="emb-sub"><span class="cz emb-in">In Party · ${UI.party.length}/4</span>
    <span class="small">(drag to arrange · front at top → back at bottom)</span><span class="spacer"></span>
    ${uiBtn({label:opt&&UI.party.length>=2?'Best ranks ✓':'Best ranks',act:'bestRanks',tone:'quiet',size:'bar',
     disabled:opt,title:'Arrange the current party for maximum usable skills'})}
    ${uiBtn({label:'Clear',act:'clearParty',tone:'quiet',size:'bar',disabled:!UI.party.length})}</div>
   <div class="party-slots">${[0,1,2,3].map(embarkSlotHTML).join('')}</div>
  </div>
  <div class="emb-roster">${embarkRosterHTML()}</div>
  ${provStepHTML(m,extMode)}
  <div class="panel embark-bar">
   ${strained.length?`<div class="eb-warn">
    <p>⚠ ${strained.map(h=>`${esc(h.name.split(' ')[0])} ${Math.round(h.stress)} stress${h.affliction?' ('+h.affliction+')':''}`).join(', ')} — they will reach their breaking point early. The tavern and abbey exist for a reason.</p>
    </div>`:''}
   <div class="row eb-main">
   <span class="eb-sum"><span class="eb-long">Pack: <b class="gold">${packed} item${packed===1?'':'s'}</b> · Party: <b style="color:#fff">${UI.party.length}/4</b> · <b style="color:#fff">${m.n}</b></span>
   <span class="eb-short">Pack <b class="gold">${packed}</b> · Party <b style="color:#fff">${UI.party.length}/4</b></span></span>
   <span class="spacer"></span>
   <div class="act"><button class="primary big"
    ${UI.party.length!==4?'disabled':''} data-act="startExpedition">${extMode?(startCampChoice()>0?'Take the Road · Camp '+startCampChoice():'Take the Road'):'Enter the Manor'}</button>
   ${needText(UI.party.length!==4?`Choose ${4-UI.party.length} more hero${4-UI.party.length===1?'':'es'}`:'')}</div></div>
  </div>
 </div>`); }
function toggleParty(id){ const i=UI.party.indexOf(id);
 if(i>=0)UI.party.splice(i,1); else if(UI.party.length<4)UI.party.push(id);
 else{ toast('The party is full — remove a hero from a rank first.'); return; }
 SFX.click(); render(); }
function moveParty(i,dir){ const j=i+dir; if(j<0||j>=UI.party.length)return;
 [UI.party[i],UI.party[j]]=[UI.party[j],UI.party[i]]; SFX.click(); render(); }
function bestRanks(){ if(UI.party.length<2)return; UI.party=bestPartyOrder(UI.party); SFX.click(); render(); }
function clearParty(){ if(!UI.party.length)return; UI.party=[]; SFX.click(); render(); }
function adjProv(k,d){
 if(!PROVISIONS[k])return;
 UI.prov[k]=clamp((UI.prov[k]||0)+d,0,packCap(k)); SFX.click(); render(); }
/* ---- Drag and drop for party ranks and bench heroes ---- */
let _embDrag=null,_embSwallow=false;
function embDragStop(){ if(!_embDrag)return null; const d=_embDrag; _embDrag=null;
 if(d.ghost)d.ghost.remove(); if(d.src)d.src.classList.remove('dragging');
 if(d.over)d.over.classList.remove('drop-over');
 const vm=$('#modal-root .vembark'); if(vm)vm.classList.remove('emb-dragging','emb-dragging-party');
 return d; }
function embDropOn(d,hit){ if(!hit)return;
 const slot=hit.closest('.vembark .slot[data-rank]');
 if(slot){ const to=+slot.dataset.rank;
  if(d.fromRank>=0){ if(to===d.fromRank)return;
   if(to<UI.party.length)[UI.party[d.fromRank],UI.party[to]]=[UI.party[to],UI.party[d.fromRank]];
   else{ UI.party.splice(d.fromRank,1); UI.party.push(d.id); } }
  else{ if(UI.party.includes(d.id))return;
   if(UI.party.length<4)UI.party.splice(Math.min(to,UI.party.length),0,d.id);
   else UI.party[to]=d.id; }
  SFX.click(); render(); return; }
 if(d.fromRank>=0&&hit.closest('.vembark .emb-roster')){ UI.party.splice(d.fromRank,1); SFX.click(); render(); } }
function embDragStart(d,x,y){ const h=heroById(d.id); if(!h)return;
 d.on=true; d.src.classList.add('dragging');
 const vm=$('#modal-root .vembark');
 if(vm){ vm.classList.add('emb-dragging'); if(d.fromRank>=0)vm.classList.add('emb-dragging-party'); }
 const g=document.createElement('div'); g.className='panel emb-drag-ghost'; g.innerHTML=pgWho(h);
 g.style.left=x+12+'px'; g.style.top=y-24+'px'; document.body.appendChild(g); d.ghost=g; }
document.addEventListener('pointerdown',e=>{ const vm=e.target.closest&&e.target.closest('.vembark');
 if(!vm||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest('button,a,input'))return;
 const src=e.target.closest('.slot.filled[data-hero],.emb-roster .pg-row[data-hero]'); if(!src)return;
 if(e.pointerType!=='mouse'&&!e.target.closest('.drag-grip'))return;
 _embDrag={id:src.dataset.hero,fromRank:src.dataset.rank!=null?+src.dataset.rank:-1,
  sx:e.clientX,sy:e.clientY,on:false,src,ghost:null,over:null}; });
document.addEventListener('pointermove',e=>{ if(!_embDrag)return;
 if(!_embDrag.on){ if(Math.hypot(e.clientX-_embDrag.sx,e.clientY-_embDrag.sy)<=6)return;
  embDragStart(_embDrag,e.clientX,e.clientY); }
 if(_embDrag.ghost){ _embDrag.ghost.style.left=e.clientX+12+'px'; _embDrag.ghost.style.top=e.clientY-24+'px'; }
 const m=$('#modal-root .modal');
 if(m){ const r=m.getBoundingClientRect();
  if(e.clientY<r.top+44)m.scrollTop-=14; else if(e.clientY>r.bottom-44)m.scrollTop+=14; }
 const hit=document.elementFromPoint(e.clientX,e.clientY);
 const t=hit&&(hit.closest('.vembark .slot[data-rank]')||(_embDrag.fromRank>=0?hit.closest('.vembark .emb-roster'):null));
 const next=t&&(_embDrag.fromRank<0||!t.dataset.rank||+t.dataset.rank!==_embDrag.fromRank)?t:null;
 if(_embDrag.over!==next){ if(_embDrag.over)_embDrag.over.classList.remove('drop-over');
  _embDrag.over=next; if(next)next.classList.add('drop-over'); } });
document.addEventListener('pointerup',e=>{ const d=_embDrag; if(!d)return;
 if(d.on){ _embSwallow=true; requestAnimationFrame(()=>{ _embSwallow=false; });
  const hit=document.elementFromPoint(e.clientX,e.clientY); embDragStop(); if(hit)embDropOn(d,hit); }
 else embDragStop(); });
document.addEventListener('pointercancel',()=>{ embDragStop(); });
document.addEventListener('click',e=>{ if(_embSwallow){ _embSwallow=false; e.stopPropagation(); e.preventDefault(); } },true);
/* controls reachable via data-act (see core.js registerFns) */
registerFns({adjProv, applySuggestedProv, bestRanks, clearParty, embarkAgain, embarkQuest, embarkTo, embarkToSupplies, gotoEmbark,
 moveParty, packFull, pickDest, pickStart, stepStart, toggleParty});
