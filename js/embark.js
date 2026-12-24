/* The Hollow Estate · js/embark.js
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
/** Four ready heroes in their best ranks, the calm ones first (then roster order);
    the strained and afflicted only when nobody else is left. */
function suggestedParty(){ const S=TUNE.stress,load=h=>h.affliction||h.stress>=S.near?2:h.stress>=S.strained?1:0;
 return bestPartyOrder(G.roster.filter(heroReady).sort((a,b)=>load(a)-load(b)).slice(0,4).map(h=>h.id)); }
function gotoEmbark(){ SFX.click(); toastHide(); UI.pgIdle=null;
 UI.screen='hub'; markQuestsSeen();
 if(lastPartyValid()){ UI.party=[...G.last.party];
  if(missionAvailable(MISSIONS.find(x=>x.id===G.last.mission)))UI.mission=G.last.mission; }
 else UI.party=suggestedParty();
 normParty();
 UI.startCamp=pathBest(); // Endless Path: continue from the best camp unless the picker says otherwise
 if(openBoss()&&!lastPartyValid())UI.mission=openBoss().id;
 ensureMission(); UI.prov=fullPack(); embarkModal(); render(); }
/** Most of a provision the party may pack now: its pack limit (packMax), what the storehouse holds, no flare off the road. */
function packCap(k){ const m=MISSIONS.find(x=>x.id===UI.mission);
 return k==='flare'&&(!m||m.mode!=='exterior')?0:Math.min(packMax(k),(G.store&&G.store[k])||0); }
/** A pack clipped to what may be packed now (packCap). */
function fitProv(p){ const out={};
 for(const k in PROVISIONS)out[k]=clamp(Math.floor(+(p&&p[k])||0),0,packCap(k));
 return /** @type {Record<string,number>} */(out); }
/** The default pack: every provision up to its limit, from what the storehouse holds. */
function fullPack(){ return fitProv(Object.fromEntries(Object.keys(PROVISIONS).map(k=>[k,packMax(k)]))); }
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
 if(dest==='road')return {n:Tx('The Mountain Road'),tag:Tx('ENDLESS'),cls:'dest-road',art:'',
  d:Tx('A winter road up the mountain, forward only. Danger grows with every camp.'),
  stats:`⛺ ${Tx('Furthest camp reached: <b class="gold">{pathBest}</b>',{pathBest:pathBest()})} · ${
    Tx('a camp every {join} crossroads',{join:TUNE.exterior.campGap.join('–')})}`};
 const l=locationById(dest),ms=destMissions(dest);
 return {n:l.n,tag:Tx('DISCOVERED'),cls:'dest-loc',art:l.art,d:l.d,
  stats:`📜 ${Txn(ms.length,'{n} quest posted','{n} quests posted')}`};
}
/** One destination tab on the embark screen (click = select it). */
function destTabHTML(dest){ const i=destInfo(dest),sel=curDest()===dest,n=destMissions(dest).length;
 return `<div class="dest-tab ${i.cls}${sel?' picked':''}" tabindex="0" role="button" aria-pressed="${sel}"
  data-act="pickDest" data-a1="${dest}" aria-label="${Tx('Choose {i}',{i:i.n})}">${i.art?
    `<img class="dt-art" src="assets/${i.art}.webp" alt="">`:'<span class="dt-art dt-road">⛺</span>'}
  <span class="dt-txt"><b>${i.n}</b><small>${dest==='road'?
    pathBest()?Tx('Camp {pathBest} reached',{pathBest:pathBest()}):Tx('No camp reached yet'):
    Txn(n,'{n} quest','{n} quests')}</small></span></div>`; }
/** The destination strip (embark step 1): tabs (a veiled one for the next place), the chosen blurb, then the rumour. */
function destGridHTML(){ const i=destInfo(curDest()),l=nextUndiscovered(),road=curDest()==='road';
 return `<div class="dest-tabs">${destinations().map(destTabHTML).join('')}${l?`<div class="dest-tab dest-unknown" aria-disabled="true">
  <span class="dt-art dt-road">?</span><span class="dt-txt"><b>? ? ?</b><small>${Tx('Unknown')}</small></span></div>`:''}</div>
 <p class="small dest-desc">${i.d}${road?` ${Tx('A camp every {join} crossroads.',{join:TUNE.exterior.campGap.join('–')})}`:''}</p>
 ${l?`<p class="small dest-rumour">🗝 ${Tx('{rumour} Reach further camps on the road to learn more.',{rumour:l.rumour})}</p>`:''}`; }
function questGridHTML(dest){ const ids=partyIds(),c=mm=>missionCardHTML(mm,UI.mission===mm.id,'pickMission',ids);
 return `<div class="grid mission-grid">${destMissions(dest).map(c).join('')}</div>`; }
/** One quest card (embark, and the sign's chooser: act = what tapping calls with its id; ids = the party, for the fit badge). */
function missionCardHTML(mm,picked,act,ids){ const f=ids&&ids.length===4?partyFit(mm,ids):null,fi=f?FIT_LABELS.indexOf(f.label):-1;
 return `<div class="panel mission-card ${picked?'picked':''}" tabindex="0" role="button"
   aria-pressed="${picked}" data-act="${act}" data-a1="${mm.id}">${picked?`<span class="sel-mark">✓ ${
     Tx('Selected')}</span>`:''}<h3>${mm.n}</h3><p class="small mc-desc">${mm.d}</p>
  <p class="mc-pay"><span class="gold">${
    Tx('Reward {missionReward} gold',{missionReward:missionReward(mm)})}</span> · <span class="small">${
    place(mm).narr==='summit'?Txn(mm.rooms,'{n} clearing','{n} clearings'):Txn(mm.rooms,'{n} room','{n} rooms')} · ${
    mm.rooms<=8?Tx('length::short'):mm.rooms<=10?Tx('length::medium'):Tx('length::long')}</span></p>
  <p class="small mc-meta">${f?`<span class="mc-fit fit-${fi}" title="${Tx('How the foes match this party')}">${
    f.label}</span>`:''}${missionRecText(mm)}</p>
  ${questClearHTML(mm)}${mm.objective==='boss'&&bossWon(mm)?`<p class="tealc small">${place(mm).wonNote}</p>`:''}</div>`; }
/** Embark step 2 for the road: where to start and what the run's camps pay, plus the road's rule of thumb. */
function roadStepHTML(){ return `${startPickerHTML()}${pgChips([Tx('Food and rest work at camps, oil anywhere')])}`; }
/** Furthest camp ever reached (G.path.best). */
function pathBest(){ return Math.max(0,Math.floor((G.path&&G.path.best)||0)); }
/** The camp the Endless Path run starts from: the picker's choice (default best), clamped to 0..best. */
function startCampChoice(){ return clamp(UI.startCamp==null?pathBest():UI.startCamp,0,pathBest()); }
function pickStart(n){ UI.startCamp=clamp(+n||0,0,pathBest()); SFX.click(); render(); }
function stepStart(d){ pickStart(startCampChoice()+(+d||0)); }
/** How the road beyond start camp c matches heroes ids, in one word, and a line when it is far below or above them. */
function startFitHTML(c,ids){ const f=roadFitAt(ids,c);
 if(!f)return `<span class="sp-fit small">${Tx('Choose heroes below to see how hard it is')}</span>`;
 return `<span class="sp-fit fit-${FIT_LABELS.indexOf(f.label)}" title="${
  Tx('How the first foes match this party; every camp is harder')}">${f.label}</span>`; }
function startTip(c,ids){ const f=roadFitAt(ids,c); if(!f)return '';
 return c>0&&f.label===FIT_LABELS[3]?Tx('Far above this party: a lower camp or better gear first.')
  :c<pathBest()&&fitLesson(f)<.5?Tx('The first fights are easy for this party and teach it little (few XP).'):''; }
/** "Where to Start" (embark step 2): the start camp (one step at a time, or straight to the village edge / the best camp) and the
    ladder of the run from there: its camps and what each pays (ladderHTML). */
function startPickerHTML(){ const best=pathBest(),cur=startCampChoice(),ids=partyIds(),last=runLastCamp(cur),tip=startTip(cur,ids);
 const step=(d,ic,aria)=>uiBtn({label:ic,act:'stepStart',a1:d,tone:'quiet',size:'bar',aria,disabled:cur+d<0||cur+d>best});
 const jump=(n,label)=>uiBtn({label,act:'pickStart',a1:n,tone:'quiet',size:'bar',pressed:cur===n});
 const name=`<b class="sp-cur">${cur?Tx('Start at Camp {x}',{x:cur}):Tx('Start at the village edge')}</b>`;
 const back=step(-1,'◀',Tx('Start from an earlier camp')),on=step(1,'▶',Tx('Start from a later camp'));
 const pick=best?`<span class="sp-pick">${back}${name}${on}</span>`:name;
 const jumps=best>1?`<span class="sp-jump">${jump(0,Tx('Village edge'))}${jump(best,Tx('Best: Camp {best}',{best}))}</span>`:'';
 const note=Tx('Every camp pays more than the last: up to {sum} on this expedition, plus the spoils of fights. You can '
  +'ride home from any camp.',
  {sum:`<b class="gold">${gFmt(runPay(cur,last))}</b>`});
 return `<div class="panel start-picker"><div class="sp-row">${pick}${jumps}${startFitHTML(cur,ids)}</div>
  ${ladderHTML(cur)}
  <p class="small sp-note">${note}${best?'':` ${Tx('A camp you reach becomes a place to start from.')}`}${tip?`<br>${tip}`:''}</p></div>`; }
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
  if(UI.prov.oil<sug.oil)w.push(Txn(camps,'{oil} oil keeps the lantern bright for ~{x} camp; after that the camp fire only relights '
    +'it to Dim','{oil} oil keeps the lantern bright for ~{x} camps; after that the camp fire only relights it to Dim',{oil:UI.prov.oil,x:camps||'no'}));
  if(UI.prov.food<sug.food)w.push(Txn(meals,'{x} camp meal (1 ration each)','{x} camp meals (1 ration each)',{x:meals||'no'})); }
 else{
  if(UI.prov.oil<sug.oil)w.push(Tx('light on lantern oil — the dark hides doors and what foes are up to'));
  if(UI.prov.food<sug.food)w.push(Tx('light on rations — hunger will find you')); }
 if(UI.prov.bandage<2||UI.prov.antivenom<2)w.push(Tx('few cures for bleed/blight'));
 if(m.mode==='exterior'&&!(UI.prov.flare>0))w.push(Tx('no Signal Flare — rely on Camps to return safely'));
 return w; }
/** Embark step 4: pack from the storehouse (bought at Supplies), or a way there when it is empty. */
function provStepHTML(m,extMode){ const keys=Object.keys(PROVISIONS),empty=!keys.some(k=>(G.store[k]||0)>0);
 const short=keys.filter(k=>!(k==='flare'&&!extMode)&&(G.store[k]||0)<packMax(k)).map(k=>PROVISIONS[k].n);
 const warn=empty?[]:provWarnings(m),toShop=uiBtn({label:Tx('Go to Supplies'),act:'embarkToSupplies',tone:empty?'':'quiet'});
 const full=fullPack(),sug=fitProv(suggestedProv(m)),isFull=eqProv(UI.prov,full),isSug=eqProv(UI.prov,sug);
 const same=eqProv(full,sug),hasAny=keys.some(k=>(UI.prov[k]||0)>0);
 const sugTip=Tx('A sensible pack, leaving spare stock at home');
 const head=`<div class="store-head emb-sec" id="prov-step"><h3 class="cz">4 · ${Tx('Pack')}</h3><span class="spacer"></span>
  ${empty?'':`${uiBtn({label:isFull?`${Tx('Full pack')} ✓`:Tx('Full pack'),act:'packFull',tone:'quiet',size:'bar',disabled:isFull,
    title:same?Tx('Pack everything in the storehouse (it is all the suggested pack calls for)'):
      Tx('Pack all available supplies up to the carry limit')})}
  ${same?'':uiBtn({label:isSug?`${Tx('Suggested pack')} ✓`:Tx('Suggested pack'),act:'applySuggestedProv',tone:'quiet',size:'bar',
   disabled:isSug,title:sugTip})}
  ${uiBtn({label:Tx('Clear'),act:'clearProv',tone:'quiet',size:'bar',disabled:!hasAny,title:
    Tx('Unpack everything back to storehouse')})}`}</div>`
  +`${warn.length?pgWhy('⚠ '+warn.join(' · ')):''}`;
 if(empty)return head+`<div class="panel"><p>${
   Tx('The storehouse is empty. Supplies are bought at the Supplies house; you may still march without a pack.')}</p><div class="row" style="margin-top:10px">${toShop}</div></div>`;
 return head+`<div class="store-list">${Object.entries(PROVISIONS).map(([k,p])=>{
   const cnt=UI.prov[k]||0,cap=packCap(k),have=G.store[k]||0,extOnly=k==='flare'&&!extMode;
   const max=packMax(k),pct=max?Math.round(cnt/max*100):0;
   return `<div class="store-row pack-row${k==='flare'?' sr-flare':''}${extOnly||!have?' sr-na':''}">
    ${provIcon(k)}
    <div class="sr-name"><b>${p.n}</b><span class="small">${p.d}</span></div>
    <div class="sr-stock" title="${extOnly?Tx('The Mountain Road only'):`${Tx('{have} in storehouse',{have})} · ${
      Tx('carry limit {max}',{max})}`}">
     <span class="sr-bar"><i style="width:${pct}%"></i></span>
     <span class="small">${extOnly?`<span style="color:#7fd4c9">${Tx('Road only')}</span>`:`<b>${cnt}</b>/${max} <span class="sr-have">${
       Tx('({have} in store)',{have})}</span>`}</span></div>
    <div class="sr-btns pack-ctl">
     ${uiBtn({label:'−',act:'adjProv',a1:k,a2:'-1',disabled:cnt<=0,aria:Tx('Leave one {item} at home',{item:p.n})})}
     <span class="cnt">${cnt}</span>
     ${uiBtn({label:'+',act:'adjProv',a1:k,a2:'1',disabled:cnt>=cap,aria:Tx('Pack one more {item}',{item:p.n})})}</div></div>`;
  }).join('')}</div>
  ${short.length?`<div class="row store-note"><span class="small">${
    Tx('Not a full pack in the storehouse: {x}.',{x:short.join(', ')})}</span>${toShop}</div>`:''}`; }
/* Count how many of a hero's equipped skills can be used from 1-based rank r (1..4). */
function rankFit(h,rank){ const sks=heroSkills(h);
 const usable=sks.filter(sk=>sk.from.includes(rank)).length,total=sks.length;
 return {usable,total,tone:usable>=Math.min(3,total)?'good':usable>=2?'warn':'bad'}; }
function bestPartyOrder(slots){ const cur=[0,1,2,3].map(i=>slots[i]||null);
 if(!cur.some(Boolean))return cur;
 const score=arr=>arr.reduce((s,id,i)=>{ const h=id?heroById(id):null; return s+(h?rankFit(h,i+1).usable:0); },0);
 let best=cur,bestScore=score(cur);
 const perm=(arr,k)=>{ if(k===4){ const sc=score(arr); if(sc>bestScore){ bestScore=sc; best=[...arr]; } return; }
  for(let i=k;i<4;i++){ if(i!==k&&arr[i]===arr[k])continue;
   [arr[k],arr[i]]=[arr[i],arr[k]]; perm(arr,k+1); [arr[k],arr[i]]=[arr[i],arr[k]]; } };
 perm([...cur],0); return best; }
function embarkSlotHTML(i){ const id=normParty()[i],h=id?heroById(id):null,fit=h?rankFit(h,i+1):null;
 const side=i===0?`<span class="slot-side">${Tx('FRONT')}</span>`:i===3?`<span class="slot-side">${Tx('BACK')}</span>`:'';
 const grip=h?`<span class="drag-grip" aria-hidden="true" title="${Tx('Drag to reorder or remove')}">⋮⋮</span>`
  :'<span class="drag-grip drag-off" aria-hidden="true">⋮⋮</span>';
 const rank=`<div class="slot-rk">${grip}<div class="slot-rk-t"><span class="rank-label">${
   Tx('RANK {x}',{x:i+1})}</span>${side}</div></div>`;
 const prev='<span class="rank-fit slot-fit-prev" aria-hidden="true"></span>';
 if(!h)return `<div class="panel slot${i===0?' front-slot':''}" data-rank="${i}">${rank}`
  +`<span class="small slot-empty">${Tx('Empty — drag a hero into Rank {x}',{x:i+1})}</span>${prev}</div>`;
 const acts=`<div class="slot-acts">${uiBtn({label:'▲',act:'moveParty',a1:i,a2:-1,tone:'quiet',size:'bar',
   aria:Tx('Move {h} to rank {i}',{...heroTF(h),i}),title:Tx('Move forward one rank'),disabled:i===0})}
  ${uiBtn({label:'▼',act:'moveParty',a1:i,a2:1,tone:'quiet',size:'bar',
   aria:Tx('Move {h} to rank {x}',{...heroTF(h),x:i+2}),title:Tx('Move back one rank'),disabled:i>=3})}
  ${uiBtn({label:Tx('Remove'),act:'toggleParty',a1:h.id,tone:'quiet',size:'bar',cls:'slot-rm',
   aria:Tx('Remove {h} from rank {x}',{...heroTF(h),x:i+1}),title:Tx('Remove from party')})}</div>`;
 const mid=`<div class="emb-bars">${pgHp(h)}${pgStress(h)}</div><div class="emb-meta">`
  +`<span class="rank-fit ${fit.tone}" title="${Tx('Usable skills from Rank {x}',{x:i+1})}">${
    Tx('{usable}/{total} skills usable{x}',{usable:fit.usable,total:fit.total,x:fit.tone==='bad'?' ⚠':''})}</span>`
  +`<span class="small slot-role">${roleLine(h.cls,true)}</span>${heroTags(h)}</div>`;
 return `<div class="panel slot filled${i===0?' front-slot':''}" data-rank="${i}" data-hero="${h.id}">`
  +`${rank}${pgWho(h)}<div class="pg-mid">${mid}</div>${acts}${prev}</div>`; }
function embarkRosterHTML(){ const slots=normParty(),used=new Set(slots.filter(Boolean));
 const avail=G.roster.filter(heroReady),free=avail.filter(h=>!used.has(h.id));
 const rest=G.roster.filter(h=>!heroReady(h)),list=[...free,...rest];
 const openIdx=slots.findIndex(x=>!x),nextRank=openIdx>=0?openIdx+1:0;
 const hint=free.length&&nextRank?`<span class="small emb-next-hint">· ${
   Tx('+ Add fills Rank {nextRank}, or drag to any rank',{nextRank})}</span>`:'';
 const head=`<div class="emb-sub"><span class="cz">${Tx('Not in Party')}</span>`
  +`<span class="small">${Tx('{length} ready{x}',{length:free.length,x:rest.length?` · ${
    Tx('{length} away',{length:rest.length})}`:''})}</span>${hint}</div>`;
 if(!avail.length&&!rest.length)return head+embarkRecruitHTML(0);
 if(!list.length)return embarkRecruitHTML(avail.length)
  +`<div class="emb-drop-empty small">${Tx('Drop a hero here to remove from party')}</div>`;
 const row=h=>{ const off=!heroReady(h),tags=heroTags(h),nf=!off&&nextRank?rankFit(h,nextRank):null;
  const mid=`<div class="emb-bars">${pgHp(h)}${pgStress(h)}</div>`
   +`<div class="emb-meta"><span class="small">${roleLine(h.cls)}</span>`
   +`${nf?`<span class="rank-fit ${nf.tone}">${
     Tx('Rank {nextRank}: {usable}/{total}',{nextRank,usable:nf.usable,total:nf.total})}</span>`:''}${tags}</div>`;
  const act=off?pgOffBtn(Tx('+ Add'),h.work?Tx('At work'):Tx('Resting')):!nextRank?pgOffBtn(Tx('+ Add'),Tx('Party full'))
   :uiBtn({label:Tx('+ Add'),act:'toggleParty',a1:h.id,size:'bar',aria:Tx('Add {h} to Rank {nextRank}',{...heroTF(h),nextRank})});
  const grip=off?'<span class="drag-grip drag-off" aria-hidden="true">⋮⋮</span>'
   :`<span class="drag-grip" aria-hidden="true" title="${Tx('Drag into any rank')}">⋮⋮</span>`;
  return `<div class="pg-row emb-row${off?' pg-off':' emb-drag'}"${off?'':` data-hero="${h.id}"`}>`
   +`${grip}${pgWho(h,off)}<div class="pg-mid">${mid}</div><div class="pg-acts">${act}</div></div>`; };
 return head+embarkRecruitHTML(avail.length)+(free.length?pgList(free.map(row),''):'')
  +pgIdle('embark',Txn(rest.length,'{n} hero is resting or at work','{n} heroes are resting or at work'),rest.map(row)); }
/** Fewer than four ready heroes (`n`): say so, with the way to more of them. */
function embarkRecruitHTML(n){ if(n>=4)return ''; const coach=!!villageHouses().coach,full=G.roster.length>=rosterCap();
 return `<div class="pg-full">${pgWhy(full?Tx('Too few heroes are ready. Those resting are back next week.')
   :n?Txn(n,'Only {n} hero is ready, and a party needs four. The Stagecoach brings more.',
    'Only {n} heroes are ready, and a party needs four. The Stagecoach brings more.')
   :Tx('Nobody is ready, and a party needs four. The Stagecoach brings more heroes.'))}${full?''
  :uiBtn(coach?{label:Tx('Open the Stagecoach'),act:'hubTab',a1:'coach'}:{label:Tx('Raise the Stagecoach'),act:'hubBuild'})}</div>`; }
/** The footer's notes as chips: foe fit, level gap, strained heroes (detail in the tooltip). */
function embarkNotesHTML(m,ids,strained){ const road=m.mode==='exterior',cur=startCampChoice();
 const f=road?roadFitAt(ids,cur):partyFit(m,ids),lv=levelWarnText(m,ids),out=[];
 if(f)out.push(`<span class="eb-chip fit-${FIT_LABELS.indexOf(f.label)}" title="${Tx('How the foes match this party')}">${
   Tx('{label} for this party',{label:f.label})}</span>`);
 if(lv)out.push(`<span class="eb-chip warn" title="${lv.long}">⚠ ${lv.short}</span>`);
 strained.forEach(h=>out.push(`<span class="eb-chip warn" title="${
   Tx('Near their breaking point: the tavern and abbey exist for a reason')}">⚠ ${
   Tx('{h} {x} stress',{...heroT(h),x:Math.round(h.stress)})}${h.affliction?' ('+moodName(h.affliction)+')':''}</span>`));
 return out.length?`<div class="eb-notes">${out.join('')}</div>`:''; }
function embarkModal(){ ensureMission(); const m=MISSIONS.find(x=>x.id===UI.mission);
 const slots=normParty(),ids=partyIds(),cnt=ids.length;
 const packed=Object.values(UI.prov).reduce((s,v)=>s+(+v||0),0);
 const strained=ids.map(id=>heroById(id)).filter(h=>h&&(h.stress>=TUNE.stress.near||h.affliction));
 const extMode=m.mode==='exterior';
 const opt=!cnt||bestPartyOrder(slots).map(x=>x||'').join()===slots.map(x=>x||'').join();
 const goLbl=extMode?(startCampChoice()>0?`${Tx('Take the Road')} · ${Tx('Camp {startCampChoice}',{startCampChoice:startCampChoice()})}`:
   Tx('Take the Road')):Tx('Enter {place}',{place:(missionLocation(m)||{n:Tx('the Hollow Estate')}).n.replace(/^The /,'the ')});
 modal(`<div class="vmodal vembark" data-vh="embark">
  <div class="vm-head"><img class="vm-art" src="assets/v-gate.webp" alt=""><h2>${Tx('Road Gate — {n}',{n:destInfo(curDest()).n})}</h2></div>
  <h3 class="cz emb-sec" style="margin-top:4px">1 · ${Tx('Choose the Destination')}</h3>
  ${destGridHTML()}${homeStripHTML()}
  <h3 class="cz emb-sec">2 · ${extMode?Tx('Where to Start'):Tx('Choose the Quest')}</h3>
  ${extMode?roadStepHTML():questGridHTML(curDest())}
  <h3 class="cz emb-sec">3 · ${Tx('Choose Four Heroes')}</h3>
  <div class="emb-party">
   <div class="emb-sub"><span class="cz emb-in">${Tx('In Party')} · ${cnt}/4</span>
    <span class="small">${Tx('(drag to any rank: front at top → back at bottom)')}</span><span class="spacer"></span>
    ${uiBtn({label:opt&&cnt>=1?`${Tx('Best ranks')} ✓`:Tx('Best ranks'),act:'bestRanks',tone:'quiet',size:'bar',
     disabled:opt,title:Tx('Arrange placed heroes for maximum usable skills')})}
    ${uiBtn({label:Tx('Clear'),act:'clearParty',tone:'quiet',size:'bar',disabled:!cnt})}</div>
   <div class="party-slots">${[0,1,2,3].map(embarkSlotHTML).join('')}</div>
  </div>
  <div class="emb-roster">${embarkRosterHTML()}</div>
  ${provStepHTML(m,extMode)}
  <div class="panel embark-bar">
   ${embarkNotesHTML(m,ids,strained)}
   <div class="row eb-main">
   <span class="eb-sum"><span class="eb-long">${
     Txn(packed,'Pack: <b class="gold">{n} item</b>','Pack: <b class="gold">{n} items</b>')} · ${
     Tx('Party:')} <b style="color:#fff">${cnt}/4</b></span>
   <span class="eb-short">${Tx('Pack <b class="gold">{packed}</b>',{packed})} · ${
     Tx('Party')} <b style="color:#fff">${cnt}/4</b></span></span>
   <span class="spacer"></span>
   <div class="act"><button class="primary big" ${cnt!==4?'disabled':''} data-act="startExpedition">${goLbl}</button>
   ${needText(cnt!==4?Txn(4-cnt,'Choose {n} more hero','Choose {n} more heroes'):'')}</div></div>
  </div>
 </div>`); const t=document.querySelector('.dest-tab.picked'); if(t)t.scrollIntoView({inline:'center',block:'nearest'}); }
function toggleParty(id){ const slots=normParty(),i=slots.indexOf(id);
 if(i>=0)slots[i]=null;
 else{ const e=slots.findIndex(x=>!x);
  if(e>=0)slots[e]=id; else{ toast(Tx('The party is full — remove or drag-replace a hero first.')); return; } }
 SFX.click(); render(); }
function moveParty(i,dir){ const slots=normParty(),j=i+dir; if(i<0||i>3||j<0||j>3)return;
 [slots[i],slots[j]]=[slots[j],slots[i]]; SFX.click(); render(); }
function bestRanks(){ if(!partyIds().length)return; UI.party=bestPartyOrder(normParty()); SFX.click(); render(); }
function clearParty(){ if(!partyIds().length)return; UI.party=[null,null,null,null]; SFX.click(); render(); }
function adjProv(k,d){
 if(!PROVISIONS[k])return;
 UI.prov[k]=clamp((UI.prov[k]||0)+d,0,packCap(k)); SFX.click(); render(); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({adjProv, applySuggestedProv, bestRanks, clearParty, clearProv, embarkAgain, embarkQuest, embarkTo, embarkToSupplies,
 gotoEmbark, moveParty, packFull, pickDest, pickStart, stepStart, toggleParty});
