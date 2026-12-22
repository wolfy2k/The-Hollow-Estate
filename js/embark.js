/* The Hollow Estate — Ještěd · js/embark.js
   Expedition preparation screen: objective, party of four, provisions.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== EMBARK ============================== */
function normParty(){ const seen=new Set();
 UI.party=[0,1,2,3].map(i=>{ const id=UI.party&&UI.party[i],h=id?heroById(id):null;
  if(!h||!heroReady(h)||seen.has(id))return null; seen.add(id); return id; });
 return UI.party; }
function partyIds(){ return /** @type {string[]} */(normParty().filter(Boolean)); }
function lastPartyValid(){ if(!G.last||!Array.isArray(G.last.party))return false;
 const ids=G.last.party.filter(id=>{const h=heroById(id);return h&&heroReady(h);});
 return ids.length===4; }
function gotoEmbark(){ SFX.click(); const te=$('#toast'); if(te)te.className='toast';
 if(G.roster.length+G.coach.length<4){refreshCoach();save();} UI.screen='hub'; markQuestsSeen();
 if(lastPartyValid()){ UI.party=[...G.last.party];
  if(missionAvailable(MISSIONS.find(x=>x.id===G.last.mission)))UI.mission=G.last.mission; }
 else UI.party=G.roster.filter(heroReady).slice(0,4).map(h=>h.id);
 normParty();
 UI.startCamp=pathBest(); // Endless Path: continue from the best camp unless the picker says otherwise
 if(openBoss()&&!lastPartyValid())UI.mission=openBoss().id;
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
 const m=ms.find(x=>x.objective==='boss'&&!bossWon(x))||ms.find(x=>x.objective!=='boss')||ms[0];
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
/** One destination tab on the embark screen (click = select it). */
function destTabHTML(dest){ const i=destInfo(dest),sel=curDest()===dest,n=destMissions(dest).length;
 return `<div class="dest-tab ${i.cls}${sel?' picked':''}" tabindex="0" role="button" aria-pressed="${sel}"
  data-act="pickDest" data-a1="${dest}" aria-label="Choose ${i.n}">${i.art?`<img class="dt-art" src="assets/${i.art}.webp" alt="">`:'<span class="dt-art dt-road">⛺</span>'}
  <span class="dt-txt"><b>${i.n}</b><small>${dest==='road'?'Camp '+pathBest()+' reached':n+' quest'+(n===1?'':'s')}</small></span></div>`; }
/** The destination strip (embark step 1): tabs (a veiled one for the next place), the chosen blurb, then the rumour. */
function destGridHTML(){ const i=destInfo(curDest()),l=nextUndiscovered(),road=curDest()==='road';
 return `<div class="dest-tabs">${destinations().map(destTabHTML).join('')}${l?`<div class="dest-tab dest-unknown" aria-disabled="true">
  <span class="dt-art dt-road">?</span><span class="dt-txt"><b>? ? ?</b><small>Unknown</small></span></div>`:''}</div>
 <p class="small dest-desc">${i.d}${road?` A camp every ${TUNE.exterior.campGap.join('–')} crossroads.`:''}</p>
 ${l?`<p class="small dest-rumour">🗝 ${l.rumour} Reach further camps on the road to learn more.</p>`:''}`; }
function questGridHTML(dest){ const ids=partyIds(),c=mm=>missionCardHTML(mm,UI.mission===mm.id,'pickMission',ids);
 return `<div class="grid mission-grid">${destMissions(dest).map(c).join('')}</div>`; }
/** One quest card (embark, and the sign's chooser: act = what tapping calls with its id; ids = the party, for the fit badge). */
function missionCardHTML(mm,picked,act,ids){ const f=ids&&ids.length===4?partyFit(mm,ids):null,fi=f?FIT_LABELS.indexOf(f.label):-1;
 return `<div class="panel mission-card ${picked?'picked':''}" tabindex="0" role="button"
   aria-pressed="${picked}" data-act="${act}" data-a1="${mm.id}">${picked?'<span class="sel-mark">✓ Selected</span>':''}<h3>${mm.n}</h3><p class="small mc-desc">${mm.d}</p>
  <p class="mc-pay"><span class="gold">Reward ${missionReward(mm)} gold</span> · <span class="small">${mm.rooms} rooms · ${mm.rooms<=8?'short':mm.rooms<=10?'medium':'long'}</span>${f?`<span class="mc-fit fit-${fi}" title="How the foes match this party">${f.label} for this party</span>`:''}</p>
  <p class="small mc-meta"><span class="mc-danger t${mm.tier}">${levelPips(mm.tier,3,'Danger')} ${['gentle','serious','severe'][mm.tier-1]} for this place</span>`
  +`<span class="mc-foes">${missionFoeText(mm)}</span></p>
  ${questClearHTML(mm)}${mm.objective==='boss'&&bossWon(mm)?`<p class="tealc small">${place(mm).wonNote}</p>`:''}</div>`; }
/** Embark step 2 for the road: where to start, plus the road's rules of thumb. */
function roadStepHTML(){ const T=TUNE.exterior;
 return `${startPickerHTML()}${pgChips([`+${T.depthBonusGold}g per step walked`,
  `+${Math.round(T.campBonus*100)}% per camp reached`,'Food and rest work at camps, oil anywhere'])}`; }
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
  <p class="small sp-note">Starting at ${where} · <span style="color:#7fd4c9">${extDangerAt(cur)}</span>${cur<best?' — gentler foes, a fine way to level new heroes':''}</p>${startPayHTML(cur,partyIds())}</div>`; }
function embarkAgain(){ gotoEmbark(); startExpedition(); }
function suggestedProv(m){
 if(m.mode==='exterior')return {food:3,oil:6,bandage:2,antivenom:2,key:1,shovel:2,flare:1};
 const long=m.rooms>=11,med=m.rooms>=9;
 return {food:long?4:med?3:2,oil:long?8:med?6:4,bandage:long?4:3,antivenom:long?4:3,
  key:med?2:1,shovel:med?2:1,flare:0}; }
/** Pack the suggested amounts for this expedition (as far as the storehouse holds them). */
function applySuggestedProv(){ UI.prov=fitProv(suggestedProv(MISSIONS.find(x=>x.id===UI.mission))); SFX.click(); render(); }
function packFull(){ UI.prov=fullPack(); SFX.click(); render(); }
function clearProv(){ UI.prov=fitProv({}); SFX.click(); render(); }
function eqProv(a,b){ return Object.keys(PROVISIONS).every(k=>(a[k]||0)===(b[k]||0)); }
function provWarnings(m){ const sug=suggestedProv(m),w=[],ext=m.mode==='exterior';
 if(ext){ // on the road rations only work at camps: warn in camp terms
  const X=TUNE.exterior,g=TUNE.torch.oilGain,meals=UI.prov.food;
  // light a stretch costs beyond what the camp fire gives back: the oil keeps the lantern Bright for about this many camps
  const gap=(X.campGap[0]+X.campGap[1])/2;
  const net=Math.max(1,gap*(X.torchStep[0]+X.torchStep[1])/2-X.restTorchGain),camps=Math.floor(UI.prov.oil*g/net);
  if(UI.prov.oil<sug.oil)w.push(`${UI.prov.oil} oil keeps the lantern bright for ~${camps||'no'} camp${camps===1?'':'s'}; after that the camp fire only relights it to Dim`);
  if(UI.prov.food<sug.food)w.push(`${meals||'no'} camp meal${meals===1?'':'s'} (1 ration each)`); }
 else{
  if(UI.prov.oil<sug.oil)w.push('light on lantern oil — the dark hides doors and foes’ intents');
  if(UI.prov.food<sug.food)w.push('light on rations — hunger will find you'); }
 if(UI.prov.bandage<2||UI.prov.antivenom<2)w.push('few cures for bleed/blight');
 if(m.mode==='exterior'&&!(UI.prov.flare>0))w.push('no Signal Flare — rely on Camps to return safely');
 return w; }
/** Embark step 4: pack from the storehouse (bought at Supplies), or a way there when it is empty. */
function provStepHTML(m,extMode){ const keys=Object.keys(PROVISIONS),empty=!keys.some(k=>(G.store[k]||0)>0);
 const short=keys.filter(k=>!(k==='flare'&&!extMode)&&(G.store[k]||0)<PROVISIONS[k].max).map(k=>PROVISIONS[k].n);
 const warn=empty?[]:provWarnings(m),toShop=uiBtn({label:'Go to Supplies',act:'embarkToSupplies',tone:empty?'':'quiet'});
 const full=fullPack(),sug=fitProv(suggestedProv(m)),isFull=eqProv(UI.prov,full),isSug=eqProv(UI.prov,sug);
 const same=eqProv(full,sug),hasAny=keys.some(k=>(UI.prov[k]||0)>0);
 const sugTip='A sensible pack, leaving spare stock at home';
 const head=`<div class="store-head emb-sec" id="prov-step"><h3 class="cz">4 · Pack</h3><span class="spacer"></span>
  ${empty?'':`${uiBtn({label:isFull?'Full pack ✓':'Full pack',act:'packFull',tone:'quiet',size:'bar',disabled:isFull,
    title:same?'Pack everything in the storehouse (it is all the suggested pack calls for)':'Pack every available provision up to carry limit'})}
  ${same?'':uiBtn({label:isSug?'Suggested pack ✓':'Suggested pack',act:'applySuggestedProv',tone:'quiet',size:'bar',
   disabled:isSug,title:sugTip})}
  ${uiBtn({label:'Clear',act:'clearProv',tone:'quiet',size:'bar',disabled:!hasAny,title:'Unpack everything back to storehouse'})}`}</div>`
  +`${warn.length?pgWhy('⚠ '+warn.join(' · ')):''}`;
 if(empty)return head+`<div class="panel"><p>The storehouse is empty. Provisions are bought at the Supplies house;
  you may still march without a pack.</p><div class="row" style="margin-top:10px">${toShop}</div></div>`;
 return head+`<div class="store-list">${Object.entries(PROVISIONS).map(([k,p])=>{
   const cnt=UI.prov[k]||0,cap=packCap(k),have=G.store[k]||0,extOnly=k==='flare'&&!extMode;
   const pct=p.max?Math.round(cnt/p.max*100):0;
   return `<div class="store-row pack-row${k==='flare'?' sr-flare':''}${extOnly||!have?' sr-na':''}">
    ${provIcon(k)}
    <div class="sr-name"><b>${p.n}</b><span class="small">${p.d}</span></div>
    <div class="sr-stock" title="${extOnly?'The Ještěd Road only':`${have} in storehouse · carry limit ${p.max}`}">
     <span class="sr-bar"><i style="width:${pct}%"></i></span>
     <span class="small">${extOnly?'<span style="color:#7fd4c9">Road only</span>':`<b>${cnt}</b>/${p.max} <span class="sr-have">(${have} in store)</span>`}</span></div>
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
function shortRole(cls){ return roleLine(cls).replace(/^.*from /,'Best: '); }
function bestPartyOrder(slots){ const cur=[0,1,2,3].map(i=>slots[i]||null);
 if(!cur.some(Boolean))return cur;
 const score=arr=>arr.reduce((s,id,i)=>{ const h=id?heroById(id):null; return s+(h?rankFit(h,i+1).usable:0); },0);
 let best=cur,bestScore=score(cur);
 const perm=(arr,k)=>{ if(k===4){ const sc=score(arr); if(sc>bestScore){ bestScore=sc; best=[...arr]; } return; }
  for(let i=k;i<4;i++){ if(i!==k&&arr[i]===arr[k])continue;
   [arr[k],arr[i]]=[arr[i],arr[k]]; perm(arr,k+1); [arr[k],arr[i]]=[arr[i],arr[k]]; } };
 perm([...cur],0); return best; }
function embarkSlotHTML(i){ const id=normParty()[i],h=id?heroById(id):null,fit=h?rankFit(h,i+1):null;
 const side=i===0?'<span class="slot-side">FRONT</span>':i===3?'<span class="slot-side">BACK</span>':'';
 const grip=h?'<span class="drag-grip" aria-hidden="true" title="Drag to reorder or remove">⋮⋮</span>'
  :'<span class="drag-grip drag-off" aria-hidden="true">⋮⋮</span>';
 const rank=`<div class="slot-rk">${grip}<div class="slot-rk-t"><span class="rank-label">RANK ${i+1}</span>${side}</div></div>`;
 const prev='<span class="rank-fit slot-fit-prev" aria-hidden="true"></span>';
 if(!h)return `<div class="panel slot${i===0?' front-slot':''}" data-rank="${i}">${rank}`
  +`<span class="small slot-empty">Empty — drag a hero into Rank ${i+1}</span>${prev}</div>`;
 const acts=`<div class="slot-acts">${uiBtn({label:'▲',act:'moveParty',a1:i,a2:-1,tone:'quiet',size:'bar',
   aria:`Move ${esc(h.name)} to rank ${i}`,title:'Move forward one rank',disabled:i===0})}
  ${uiBtn({label:'▼',act:'moveParty',a1:i,a2:1,tone:'quiet',size:'bar',
   aria:`Move ${esc(h.name)} to rank ${i+2}`,title:'Move back one rank',disabled:i>=3})}
  ${uiBtn({label:'Remove',act:'toggleParty',a1:h.id,tone:'quiet',size:'bar',cls:'slot-rm',
   aria:`Remove ${esc(h.name)} from rank ${i+1}`,title:'Remove from party'})}</div>`;
 const mid=`<div class="emb-bars">${pgHp(h)}${pgStress(h)}</div><div class="emb-meta">`
  +`<span class="rank-fit ${fit.tone}" title="Usable skills from Rank ${i+1}">${fit.usable}/${fit.total} skills usable${fit.tone==='bad'?' ⚠':''}</span>`
  +`<span class="small slot-role">${shortRole(h.cls)}</span>${heroTags(h)}</div>`;
 return `<div class="panel slot filled${i===0?' front-slot':''}" data-rank="${i}" data-hero="${h.id}">`
  +`${rank}${pgWho(h)}<div class="pg-mid">${mid}</div>${acts}${prev}</div>`; }
function embarkRosterHTML(){ const slots=normParty(),used=new Set(slots.filter(Boolean));
 const avail=G.roster.filter(heroReady),free=avail.filter(h=>!used.has(h.id));
 const rest=G.roster.filter(h=>!heroReady(h)),list=[...free,...rest];
 const openIdx=slots.findIndex(x=>!x),nextRank=openIdx>=0?openIdx+1:0;
 const hint=free.length&&nextRank?`<span class="small emb-next-hint">· + Add fills Rank ${nextRank}, or drag to any rank</span>`:'';
 const head=`<div class="emb-sub"><span class="cz">Not in Party</span>`
  +`<span class="small">${free.length} ready${rest.length?` · ${rest.length} away`:''}</span>${hint}</div>`;
 if(!avail.length&&!rest.length)return head+'<p class="small pg-empty">No heroes available — recruit at the Stagecoach.</p>';
 if(!list.length)return '<div class="emb-drop-empty small">Drop a hero here to remove from party</div>';
 const rows=list.map(h=>{ const off=!heroReady(h),tags=heroTags(h),nf=!off&&nextRank?rankFit(h,nextRank):null;
  const mid=`<div class="emb-bars">${pgHp(h)}${pgStress(h)}</div>`
   +`<div class="emb-meta"><span class="small">${roleLine(h.cls)}</span>`
   +`${nf?`<span class="rank-fit ${nf.tone}">Rank ${nextRank}: ${nf.usable}/${nf.total}</span>`:''}${tags}</div>`;
  const act=off?pgOffBtn('+ Add',h.work?'At work':'Resting'):!nextRank?pgOffBtn('+ Add','Party full')
   :uiBtn({label:'+ Add',act:'toggleParty',a1:h.id,size:'bar',aria:`Add ${esc(h.name)} to Rank ${nextRank}`});
  const grip=off?'<span class="drag-grip drag-off" aria-hidden="true">⋮⋮</span>'
   :'<span class="drag-grip" aria-hidden="true" title="Drag into any rank">⋮⋮</span>';
  return `<div class="pg-row emb-row${off?' pg-off':' emb-drag'}"${off?'':` data-hero="${h.id}"`}>`
   +`${grip}${pgWho(h,off)}<div class="pg-mid">${mid}</div><div class="pg-acts">${act}</div></div>`; });
 return head+pgList(rows,''); }
/** The footer's notes as chips: foe fit, level gap, strained heroes (detail in the tooltip). */
function embarkNotesHTML(m,ids,strained){ const f=partyFit(m,ids),lv=levelWarnText(m,ids),out=[];
 if(f)out.push(`<span class="eb-chip fit-${FIT_LABELS.indexOf(f.label)}" title="Foes ×${f.hp.toFixed(1)} against this party">Foes ×${f.hp.toFixed(1)} · ${f.label}</span>`); const pc=missionPayChip(m,ids); if(pc)out.push(pc);
 if(lv)out.push(`<span class="eb-chip warn" title="${lv.replace(/^⚠ /,'')}">⚠ ${lv.match(/Party level [\d.]+ is below the advised Level \d+/)[0].replace(' is below the advised',' · advised')}</span>`);
 strained.forEach(h=>out.push(`<span class="eb-chip warn" title="Near their breaking point: the tavern and abbey exist for a reason">⚠ ${esc(h.name.split(' ')[0])} ${Math.round(h.stress)} stress${h.affliction?' ('+h.affliction+')':''}</span>`));
 return out.length?`<div class="eb-notes">${out.join('')}</div>`:''; }
function embarkModal(){ ensureMission(); const m=MISSIONS.find(x=>x.id===UI.mission);
 const slots=normParty(),ids=partyIds(),cnt=ids.length;
 const packed=Object.values(UI.prov).reduce((s,v)=>s+(+v||0),0);
 const strained=ids.map(id=>heroById(id)).filter(h=>h&&(h.stress>=70||h.affliction));
 const extMode=m.mode==='exterior';
 const opt=!cnt||bestPartyOrder(slots).map(x=>x||'').join()===slots.map(x=>x||'').join();
 const goLbl=extMode?(startCampChoice()>0?'Take the Road · Camp '+startCampChoice():'Take the Road'):'Enter '+(missionLocation(m)||{n:'the Hollow Estate'}).n.replace(/^The /,'the ');
 modal(`<div class="vmodal vembark" data-vh="embark">
  <div class="vm-head"><img class="vm-art" src="assets/v-gate.webp" alt=""><h2>Road Gate — ${destInfo(curDest()).n}</h2></div>
  <h3 class="cz emb-sec" style="margin-top:4px">1 · Choose the Destination</h3>
  ${destGridHTML()}
  <h3 class="cz emb-sec">2 · ${extMode?'Where to Start':'Choose the Quest'}</h3>
  ${extMode?roadStepHTML():questGridHTML(curDest())}
  <h3 class="cz emb-sec">3 · Choose Four Heroes</h3>
  <div class="emb-party">
   <div class="emb-sub"><span class="cz emb-in">In Party · ${cnt}/4</span>
    <span class="small">(drag to any rank · front at top → back at bottom)</span><span class="spacer"></span>
    ${uiBtn({label:opt&&cnt>=1?'Best ranks ✓':'Best ranks',act:'bestRanks',tone:'quiet',size:'bar',
     disabled:opt,title:'Arrange placed heroes for maximum usable skills'})}
    ${uiBtn({label:'Clear',act:'clearParty',tone:'quiet',size:'bar',disabled:!cnt})}</div>
   <div class="party-slots">${[0,1,2,3].map(embarkSlotHTML).join('')}</div>
  </div>
  <div class="emb-roster">${embarkRosterHTML()}</div>
  ${provStepHTML(m,extMode)}${homeStripHTML()}
  <div class="panel embark-bar">
   ${embarkNotesHTML(m,ids,strained)}
   <div class="row eb-main">
   <span class="eb-sum"><span class="eb-long">Pack: <b class="gold">${packed} item${packed===1?'':'s'}</b> · Party: <b style="color:#fff">${cnt}/4</b></span>
   <span class="eb-short">Pack <b class="gold">${packed}</b> · Party <b style="color:#fff">${cnt}/4</b></span></span>
   <span class="spacer"></span>
   <div class="act"><button class="primary big" ${cnt!==4?'disabled':''} data-act="startExpedition">${goLbl}</button>
   ${needText(cnt!==4?`Choose ${4-cnt} more hero${4-cnt===1?'':'es'}`:'')}</div></div>
  </div>
 </div>`); const t=document.querySelector('.dest-tab.picked'); if(t)t.scrollIntoView({inline:'center',block:'nearest'}); }
function toggleParty(id){ const slots=normParty(),i=slots.indexOf(id);
 if(i>=0)slots[i]=null;
 else{ const e=slots.findIndex(x=>!x);
  if(e>=0)slots[e]=id; else{ toast('The party is full — remove or drag-replace a hero first.'); return; } }
 SFX.click(); render(); }
function moveParty(i,dir){ const slots=normParty(),j=i+dir; if(i<0||i>3||j<0||j>3)return;
 [slots[i],slots[j]]=[slots[j],slots[i]]; SFX.click(); render(); }
function bestRanks(){ if(!partyIds().length)return; UI.party=bestPartyOrder(normParty()); SFX.click(); render(); }
function clearParty(){ if(!partyIds().length)return; UI.party=[null,null,null,null]; SFX.click(); render(); }
function adjProv(k,d){
 if(!PROVISIONS[k])return;
 UI.prov[k]=clamp((UI.prov[k]||0)+d,0,packCap(k)); SFX.click(); render(); }
/* ---- Drag and drop for party ranks and bench heroes ---- */
let _embDrag=null,_embSwallow=false,_embScrollRaf=0;
function embDragStop(){ if(_embScrollRaf){ cancelAnimationFrame(_embScrollRaf); _embScrollRaf=0; }
 if(!_embDrag)return null; const d=_embDrag; _embDrag=null;
 if(d.ghost)d.ghost.remove(); if(d.src)d.src.classList.remove('dragging');
 if(d.over)d.over.classList.remove('drop-over');
 const vm=$('#modal-root .vembark');
 if(vm){ vm.classList.remove('emb-dragging','emb-dragging-party');
  vm.querySelectorAll('.slot[data-drop-fit]').forEach(el=>{ delete (/** @type {HTMLElement} */(el)).dataset.dropFit; }); }
 return d; }
function embTargetAt(x,y){
 const hit=/** @type {HTMLElement|null} */(document.elementFromPoint(x,y));
 if(!hit||hit.closest('.vembark .vm-head,.vembark .embark-bar'))return null;
 const direct=/** @type {HTMLElement|null} */(hit.closest('.vembark .slot[data-rank]'));
 if(direct)return direct;
 if(hit.closest('.vembark .party-slots')){ let best=null,bd=32;
  $$('#modal-root .vembark .slot[data-rank]').forEach(el=>{
   const r=el.getBoundingClientRect(),d=Math.abs(y-(r.top+r.bottom)/2);
   if(d<bd){ bd=d; best=/** @type {HTMLElement} */(el); } });
  if(best)return best; }
 return _embDrag&&_embDrag.fromRank>=0?/** @type {HTMLElement|null} */(hit.closest('.vembark .emb-roster')):null; }
function embDropTarget(d,target){ if(!target)return; const slots=normParty();
 if(target.dataset.rank!=null){ const to=+target.dataset.rank;
  if(d.fromRank>=0){ if(to===d.fromRank)return; [slots[d.fromRank],slots[to]]=[slots[to],slots[d.fromRank]]; }
  else{ const prev=slots.indexOf(d.id); if(prev===to)return; if(prev>=0)slots[prev]=null; slots[to]=d.id; }
  SFX.click(); render(); return; }
 if(d.fromRank>=0&&target.classList.contains('emb-roster')){ slots[d.fromRank]=null; SFX.click(); render(); } }
function embUpdateOver(x,y){ const d=_embDrag; if(!d||!d.on)return;
 const t=embTargetAt(x,y);
 const next=t&&(d.fromRank<0||t.dataset.rank==null||+t.dataset.rank!==d.fromRank)?t:null;
 if(d.over!==next){ if(d.over)d.over.classList.remove('drop-over');
  d.over=next; if(next)next.classList.add('drop-over'); } }
function embAutoScroll(){ _embScrollRaf=0; const d=_embDrag; if(!d||!d.on)return;
 const m=$('#modal-root .modal'); if(!m)return;
 const mr=m.getBoundingClientRect(),hd=$('#modal-root .vm-head'),ft=$('#modal-root .embark-bar');
 const top=hd?hd.getBoundingClientRect().bottom:mr.top,bot=ft?ft.getBoundingClientRect().top:mr.bottom;
 const dy=d.cy<top+42?-Math.ceil(clamp((top+42-d.cy)/4,3,16)):d.cy>bot-42?Math.ceil(clamp((d.cy-(bot-42))/4,3,16)):0;
 if(dy){ const prev=m.scrollTop; m.scrollTop+=dy;
  if(m.scrollTop!==prev){ embUpdateOver(d.cx,d.cy); _embScrollRaf=requestAnimationFrame(embAutoScroll); } } }
function embDragStart(d,x,y){ const h=heroById(d.id); if(!h)return;
 d.on=true; d.src.classList.add('dragging');
 const vm=$('#modal-root .vembark');
 if(vm){ vm.classList.add('emb-dragging'); if(d.fromRank>=0)vm.classList.add('emb-dragging-party');
  vm.querySelectorAll('.slot[data-rank]').forEach(el=>{ const s=/** @type {HTMLElement} */(el),r=+s.dataset.rank;
   if(r===d.fromRank)return; const fit=rankFit(h,r+1),pv=s.querySelector('.slot-fit-prev');
   s.dataset.dropFit=fit.tone;
   if(pv){ pv.className=`rank-fit slot-fit-prev ${fit.tone}`;
    pv.textContent=`${fit.usable}/${fit.total} skills${fit.tone==='bad'?' ⚠':''}`; } }); }
 const g=document.createElement('div'); g.className='panel emb-drag-ghost'; g.innerHTML=pgWho(h);
 g.style.left=x+12+'px'; g.style.top=y-24+'px'; document.body.appendChild(g); d.ghost=g; }
function initEmbarkDrag(){
 document.addEventListener('dragstart',e=>{ const t=/** @type {HTMLElement|null} */(e.target);
  if(_embDrag||(t&&t.closest&&t.closest('.vembark')))e.preventDefault(); });
 document.addEventListener('pointerdown',e=>{ const t=/** @type {HTMLElement|null} */(e.target);
  const vm=t&&t.closest&&t.closest('.vembark');
  if(!vm||(e.pointerType==='mouse'&&e.button!==0)||t.closest('button,a,input'))return;
  const src=/** @type {HTMLElement|null} */(t.closest('.slot.filled[data-hero],.emb-roster .pg-row[data-hero]'));
  if(!src||(e.pointerType!=='mouse'&&!t.closest('.drag-grip')))return;
  if(e.pointerType!=='mouse'&&src.setPointerCapture)try{ src.setPointerCapture(e.pointerId); }catch(err){}
  _embDrag={id:src.dataset.hero,fromRank:src.dataset.rank!=null?+src.dataset.rank:-1,
   sx:e.clientX,sy:e.clientY,cx:e.clientX,cy:e.clientY,on:false,src,ghost:null,over:null}; });
 document.addEventListener('pointermove',e=>{ const d=_embDrag; if(!d)return;
  d.cx=e.clientX; d.cy=e.clientY;
  if(!d.on){ if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<=6)return; embDragStart(d,e.clientX,e.clientY); }
  if(d.ghost){ d.ghost.style.left=e.clientX+12+'px'; d.ghost.style.top=e.clientY-24+'px'; }
  embUpdateOver(e.clientX,e.clientY);
  if(!_embScrollRaf)_embScrollRaf=requestAnimationFrame(embAutoScroll); });
 document.addEventListener('pointerup',e=>{ const d=_embDrag; if(!d)return;
  if(d.on){ _embSwallow=true; requestAnimationFrame(()=>{ _embSwallow=false; });
   const target=embTargetAt(e.clientX,e.clientY); embDragStop(); embDropTarget(d,target); }
  else embDragStop(); });
 document.addEventListener('pointercancel',()=>{ embDragStop(); });
 document.addEventListener('click',e=>{ if(_embSwallow){ _embSwallow=false; e.stopPropagation(); e.preventDefault(); } },true); }
initEmbarkDrag();
/* controls reachable via data-act (see core.js registerFns) */
registerFns({adjProv, applySuggestedProv, bestRanks, clearParty, clearProv, embarkAgain, embarkQuest, embarkTo, embarkToSupplies,
 gotoEmbark, moveParty, packFull, pickDest, pickStart, stepStart, toggleParty});
