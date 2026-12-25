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
function gotoEmbark(){ SFX.click(); toastHide(); UI.pgIdle=null; UI.embSlot=null;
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
/** Card facts of a destination: name, art and blurb. */
function destInfo(dest){
 if(dest==='road')return {n:Tx('The Mountain Road'),cls:'dest-road',art:'v-camp',
  d:Tx('A winter road up the mountain, forward only. Danger grows with every camp.')};
 const l=locationById(dest); return {n:l.n,cls:'dest-loc',art:l.art,d:l.d}; }
/** One destination tab on the embark screen (click = select it). */
function destTabHTML(dest){ const i=destInfo(dest),sel=curDest()===dest,n=destMissions(dest).length;
 return `<div class="dest-tab ${i.cls}${sel?' picked':''}" tabindex="0" role="button" aria-pressed="${sel}"
  data-act="pickDest" data-a1="${dest}" aria-label="${Tx('Choose {i}',{i:i.n})}">
  <img class="dt-art" src="assets/${i.art}.webp" alt="">
  <span class="dt-txt"><b>${i.n}</b><small>${dest==='road'?
    pathBest()?Tx('Camp {pathBest} reached',{pathBest:pathBest()}):Tx('No camp reached yet'):
    Txn(n,'{n} quest','{n} quests')}</small></span></div>`; }
/** The destination strip (embark step 1): tabs (a veiled one for the next place), the chosen blurb, then the rumour. */
function destGridHTML(){ const i=destInfo(curDest()),l=nextUndiscovered(),road=curDest()==='road';
 return `<div class="dest-tabs">${destinations().map(destTabHTML).join('')}${l?`<div class="dest-tab dest-unknown" aria-disabled="true">
  <span class="dt-art">?</span><span class="dt-txt"><b>? ? ?</b><small>${Tx('Unknown')}</small></span></div>`:''}</div>
 <p class="small dest-desc">${i.d}${road?` ${Tx('From camp to camp lead a long calm way and a short one with foes.')}`:''}</p>
 ${l&&road?`<p class="small dest-rumour">${Tx('{rumour} Reach further camps on the road to learn more.',{rumour:l.rumour})}</p>`:''}`; }
function questGridHTML(dest){ const ids=partyIds(),c=mm=>missionCardHTML(mm,UI.mission===mm.id,'pickMission',ids);
 return `<div class="grid mission-grid">${destMissions(dest).map(c).join('')}</div>`; }
/** One quest card (embark, and the sign's chooser: act = what tapping calls with its id; ids = the party, for the fit badge). */
function missionCardHTML(mm,picked,act,ids){ const f=ids&&ids.length===4?partyFit(mm,ids):null,fi=f?FIT_LABELS.indexOf(f.label):-1;
 return `<div class="panel mission-card ${picked?'picked':''}" tabindex="0" role="button"
   aria-pressed="${picked}" data-act="${act}" data-a1="${mm.id}">
  <div class="mc-top"><h3>${mm.n}</h3><b class="gold" title="${Tx('Reward')}">${missionReward(mm)}g</b></div>
  <p class="small mc-desc">${mm.d}</p>
  <p class="small mc-meta"><span>${
    place(mm).narr==='summit'?Txn(mm.rooms,'{n} clearing','{n} clearings'):Txn(mm.rooms,'{n} room','{n} rooms')} · ${
    mm.rooms<=8?Tx('length::short'):mm.rooms<=10?Tx('length::medium'):Tx('length::long')}</span>${f?`<span class="mc-fit fit-${fi}" title="${Tx('How the foes match this party')}">${
    f.label}</span>`:''}${missionRecText(mm)}</p>
  ${questClearHTML(mm)}${mm.objective==='boss'&&bossWon(mm)?`<p class="tealc small">${place(mm).wonNote}</p>`:''}</div>`; }
/** Embark step 2 for the road: where to start and what the run's camps pay, plus the road's rule of thumb. */
function roadStepHTML(){ return startPickerHTML(); }
/** Furthest camp ever reached (G.path.best). */
function pathBest(){ return Math.max(0,Math.floor((G.path&&G.path.best)||0)); }
/** The camp the Endless Path run starts from: the picker's choice (default best), clamped to 0..best. */
function startCampChoice(){ return clamp(UI.startCamp==null?pathBest():UI.startCamp,0,pathBest()); }
function pickStart(n){ UI.startCamp=clamp(+n||0,0,pathBest()); SFX.click(); render(); }
function stepStart(d){ pickStart(startCampChoice()+(+d||0)); }
/** A line when the road beyond start camp c is far below or above heroes ids (the foot of the window names the fit). */
function startTip(c,ids){ const f=roadFitAt(ids,c); if(!f)return '';
 return c>0&&f.label===FIT_LABELS[3]?Tx('Far above this party: a lower camp or better gear first.')
  :c<pathBest()&&fitLesson(f)<.5?Tx('The first fights are easy for this party and teach it little (few XP).'):''; }
/** "Where to Start" (embark step 2): the start camp (one step at a time, or straight to the village edge / the best camp) and the
    ladder of the run from there: its camps and what each pays (ladderHTML). */
function startPickerHTML(){ const best=pathBest(),cur=startCampChoice(),ids=partyIds(),last=runLastCamp(cur),tip=startTip(cur,ids);
 const step=(d,ic,aria)=>uiBtn({label:ic,act:'stepStart',a1:d,size:'sm',aria,disabled:cur+d<0||cur+d>best});
 const jump=(n,label)=>({label,act:'pickStart',a1:n,size:'sm',pressed:cur===n});
 const name=`<b class="sp-cur">${cur?Tx('Start at Camp {x}',{x:cur}):Tx('Start at the village edge')}</b>`;
 const back=step(-1,'◀',Tx('Start from an earlier camp')),on=step(1,'▶',Tx('Start from a later camp'));
 const pick=best?`<span class="sp-pick">${back}${name}${on}</span>`:name;
 const jumps=best>1?uiPick([jump(0,Tx('Village edge')),jump(best,Tx('Best: Camp {best}',{best}))],
  Tx('Where to start'),'sp-jump'):'';
 const note=Tx('Every camp pays more: up to {sum} in all, plus the spoils of fights. You can ride home from any camp.',
  {sum:`<b class="gold">${gFmt(runPay(cur,last))}</b>`});
 return `<div class="panel start-picker"><div class="sp-row">${pick}${jumps}</div>
  ${ladderHTML(cur)}
  <p class="small sp-note">${note}${best?'':` ${
   Tx('A camp you reach becomes a place to start from. Food and rest work at camps, oil anywhere.')}`}${tip?`<br>${tip}`:''}</p></div>`; }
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
  // light the calm way of a stretch costs beyond what the camp fire gives back: the oil keeps the lantern Bright for about this many camps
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
 const warn=empty?[]:provWarnings(m),toShop=uiBtn({size:'sm',label:Tx('Go to Supplies'),act:'embarkToSupplies',tone:empty?'':'quiet'});
 const full=fullPack(),sug=fitProv(suggestedProv(m)),isFull=eqProv(UI.prov,full),isSug=eqProv(UI.prov,sug);
 const same=eqProv(full,sug),hasAny=keys.some(k=>(UI.prov[k]||0)>0);
 const pick=(label,act,pressed,title)=>({label,act,pressed,title,size:'sm'});
 const head=`<div class="store-head emb-sec" id="prov-step"><h3 class="cz">4 · ${Tx('Pack')}</h3><span class="spacer"></span>
  ${empty?'':uiPick([...(same?[]:[pick(Tx('Suggested'),'applySuggestedProv',isSug,
    Tx('A sensible pack, leaving spare stock at home'))]),
   pick(Tx('Full'),'packFull',isFull,Tx('Pack all available supplies up to the carry limit')),
   pick(Tx('None'),'clearProv',!hasAny,Tx('Unpack everything back to storehouse'))],Tx('Pack'),'pack-pick')}</div>`
  +`${warn.length?pgWhy('⚠ '+warn.join(' · ')):''}`;
 if(empty)return head+`<div class="panel"><p>${
   Tx('The storehouse is empty. Supplies are bought at the Supplies house; you may still march without a pack.')}</p><div class="row" style="margin-top:10px">${toShop}</div></div>`;
 const shown=Object.entries(PROVISIONS).filter(([k])=>k!=='flare'||extMode);
 return head+`<div class="store-list pack-list">${shown.map(([k,p])=>{
   const cnt=UI.prov[k]||0,cap=packCap(k),have=G.store[k]||0;
   return `<div class="store-row pack-row${k==='flare'?' sr-flare':''}${have?'':' sr-na'}">${provIcon(k)}
    <div class="sr-name"><b>${p.n}</b><span class="small sr-d">${p.d}</span>
     <span class="small">${Tx('{have} in store',{have})}</span></div>
    <div class="sr-btns pack-ctl">
     ${uiBtn({size:'sm',label:'−',act:'adjProv',a1:k,a2:'-1',disabled:cnt<=0,aria:Tx('Leave one {item} at home',{item:p.n})})}
     <span class="cnt" title="${Tx('carry limit {max}',{max:packMax(k)})}">${cnt}<small>/${packMax(k)}</small></span>
     ${uiBtn({size:'sm',label:'+',act:'adjProv',a1:k,a2:'1',disabled:cnt>=cap,aria:Tx('Pack one more {item}',{item:p.n})})}</div></div>`;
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
/** The rank a tap on a hero fills: the chosen place, else the first empty one, else the front. */
function embSlot(){ const p=normParty(),i=UI.embSlot; return i!=null&&i>=0&&i<4?i:Math.max(0,p.findIndex(x=>!x)); }
const fitText=f=>Tx('{usable}/{total} skills',{usable:f.usable,total:f.total});
/** One place of the line-up. */
function embarkSlotHTML(i){ const id=normParty()[i],h=id?heroById(id):null,sel=embSlot()===i,fit=h?rankFit(h,i+1):null;
 const rank=i===0?Tx('1 · Front'):i===3?Tx('4 · Back'):String(i+1),off=fit&&fit.tone!=='good'?fit.tone:'';
 return `<div class="slot${h?' filled':''}${sel?' picked':''}" data-rank="${i}"${h?` data-hero="${h.id}"`:''} tabindex="0" role="button"
  data-act="pickSlot" data-a1="${i}" aria-pressed="${sel}" aria-label="${Tx('Rank {x}',{x:i+1})}: ${h?esc(h.name):Tx('empty')}">
  ${h?portraitHTML(h.cls,'slot-pt'):`<span class="slot-pt slot-none">${barIcon('plus')}</span>`}
  <b>${h?esc(h.name.split(' ')[0]):Tx('Empty')}</b>${h?heroBarsHTML(h):''}
  <span class="slot-rk${off?` rank-fit ${off}`:''}">${rank}${off?' ⚠':''}</span>
  <span class="rank-fit slot-fit-prev" aria-hidden="true"></span></div>`; }
/** The chosen place in words: its hero, what works from there, and the only buttons of the line-up. */
function embarkSlotInfoHTML(){ const i=embSlot(),id=normParty()[i],h=id?heroById(id):null;
 if(!h)return `<div class="slot-info"><p class="small">${Tx('Rank {x} is empty',{x:i+1})}</p></div>`;
 const fit=rankFit(h,i+1),bt=(icon,act,a1,a2,tip,disabled)=>uiBtn({label:barIcon(icon),act,a1,a2,size:'sm',aria:tip,title:tip,disabled});
 return `<div class="slot-info"><div class="si-txt"><b>${esc(h.name)}</b><span class="small">${heroClassLine(h)}</span>
   <span class="small si-num">${Tx('HP <b>{x}</b>/{mh}',{x:Math.max(0,h.hp),mh:maxHp(h)})} · ${
   Tx('Stress <b>{s}</b>',{s:Math.round(h.stress)})}</span>
   <span class="si-fit"><span class="rank-fit ${fit.tone}">${fitText(fit)}</span><span class="small">${roleLine(h.cls,true)}</span>${
   heroTags(h)}</span></div>
  <div class="slot-acts">${bt('back','moveParty',i,1,Tx('Move back one rank'),i>=3)}${
   bt('fwd','moveParty',i,-1,Tx('Move forward one rank'),i===0)}${
   bt('close','toggleParty',h.id,null,Tx('Remove from party'),false)}</div></div>`; }
/** Step 3: the line-up as the party marches (rank 4 on the left, the front on the right, like in a fight), then the chosen place. */
function partyStepHTML(slots,cnt){ const opt=!cnt||bestPartyOrder(slots).map(x=>x||'').join()===slots.map(x=>x||'').join();
 return `<div class="store-head emb-sec"><h3 class="cz">3 · ${Tx('Party')} <span class="small">${cnt}/4</span></h3>
  <span class="spacer"></span>
  ${opt?'':uiBtn({label:Tx('Best ranks'),act:'bestRanks',size:'sm',title:Tx('Arrange placed heroes for maximum usable skills')})}
  ${cnt?uiBtn({label:Tx('Clear'),act:'clearParty',size:'sm',tone:'quiet'}):''}</div>
 <div class="emb-party"><div class="party-slots">${[3,2,1,0].map(embarkSlotHTML).join('')}</div>${embarkSlotInfoHTML()}</div>`; }
/** A hero who is not in the party: the whole row is the button; on the right what works from the chosen rank. */
function embarkRowHTML(h){ const off=!heroReady(h),i=embSlot(),fit=off?null:rankFit(h,i+1);
 const btn=off?'':` data-hero="${h.id}" tabindex="0" role="button" data-act="putHero" data-a1="${h.id}" aria-label="${
  Tx('Put {h} in Rank {x}',{...heroTF(h),x:i+1})}"`;
 return `<div class="ros-row emb-row${off?' pg-off':' emb-drag'}"${btn}>${
   portraitHTML(h.cls,'pg-pt',off?'filter:grayscale(1) brightness(.72)':'')}
  <div class="ros-txt"><b>${esc(h.name)}</b><span class="small">${heroClassLine(h)}</span>${heroBarsHTML(h)}${heroStateTag(h)}</div>
  ${fit?`<span class="emb-put"><span class="rank-fit ${fit.tone}">${fitText(fit)}</span>${
   barIcon(normParty()[i]?'swap':'plus')}</span>`:''}</div>`; }
/** Everybody else, under the line-up: ready heroes to tap, then those who are away as one line. */
function embarkRosterHTML(){ const slots=normParty(),used=new Set(slots.filter(Boolean)),i=embSlot(),at=heroById(slots[i]||'');
 const avail=G.roster.filter(heroReady),free=avail.filter(h=>!used.has(h.id)),rest=G.roster.filter(h=>!heroReady(h));
 const head=free.length?`<p class="small emb-hint">${at?Tx('Tap a hero to take the place of {h} in Rank {x}',{...heroTF(at),x:i+1})
  :Tx('Tap a hero for Rank {x}',{x:i+1})}</p>`:'';
 return embarkRecruitHTML(avail.length)+head+`<div class="emb-list">${free.map(embarkRowHTML).join('')}</div>`
  +(used.size?`<div class="emb-drop-empty small">${Tx('Drop a hero here to remove from party')}</div>`:'')
  +pgIdle('embark',Txn(rest.length,'{n} hero is resting or at work','{n} heroes are resting or at work'),rest.map(embarkRowHTML)); }
/** Fewer than four ready heroes (`n`): say so, with the way to more of them. */
function embarkRecruitHTML(n){ if(n>=4)return ''; const coach=!!villageHouses().coach,full=G.roster.length>=rosterCap();
 return `<div class="pg-full">${pgWhy(full?Tx('Too few heroes are ready. Those resting are back next week.')
   :n?Txn(n,'Only {n} hero is ready, and a party needs four. The Stagecoach brings more.',
    'Only {n} heroes are ready, and a party needs four. The Stagecoach brings more.')
   :Tx('Nobody is ready, and a party needs four. The Stagecoach brings more heroes.'))}${full?''
  :uiBtn(coach?{label:Tx('Open the Stagecoach'),act:'hubTab',a1:'coach'}:{label:Tx('Raise the Stagecoach'),act:'hubBuild'})}</div>`; }
/** Beside the go button, two short lines: who is missing or how the foes match, then the one thing to mind most (levels, a strained hero),
    else what is packed. The heroes' own rows above say the rest. */
function embarkInfoHTML(m,ids,strained,packed){ const pack=Txn(packed,'Pack: {n} item','Pack: {n} items'),cnt=ids.length;
 if(cnt!==4)return `<span class="warn">${Txn(4-cnt,'Choose {n} more hero','Choose {n} more heroes')}</span>`;
 const f=m.mode==='exterior'?roadFitAt(ids,startCampChoice()):partyFit(m,ids),lv=levelWarnText(m,ids),h=strained[0];
 const mind=lv?`<span class="warn" title="${lv.long}">⚠ ${lv.short}</span>`
  :h?`<span class="warn" title="${Tx('Near their breaking point: the tavern and abbey exist for a reason')}">⚠ ${
   Tx('{h} {x} stress',{...heroT(h),x:Math.round(h.stress)})}</span>`:`<span>${pack}</span>`;
 return (f?`<span class="fit-${FIT_LABELS.indexOf(f.label)}" title="${Tx('How the foes match this party')}">${
  Tx('{label} fight',{label:f.label})}</span>`:'')+mind; }
function embarkModal(){ villageShutBoard(); // it shows the same quests and needs the whole width, also on a computer
 ensureMission(); const m=MISSIONS.find(x=>x.id===UI.mission);
 const slots=normParty(),ids=partyIds(),cnt=ids.length; partyAhead(ids.map(heroById).filter(Boolean));
 if(m.mode==='exterior')departAhead(startCampChoice());
 const packed=Object.values(UI.prov).reduce((s,v)=>s+(+v||0),0);
 const strained=ids.map(id=>heroById(id)).filter(h=>h&&(h.stress>=TUNE.stress.near||h.affliction));
 const extMode=m.mode==='exterior';
 const camp=startCampChoice(),goLbl=!extMode?Tx('Embark')
  :Tx('Take the Road')+(camp>0?`<small>${Tx('from Camp {k}',{k:camp})}</small>`:'');
 modal(`<div class="vmodal vembark" data-vh="embark">
  ${uiHead(Tx('Road Gate'),{art:'v-gate'})}
  ${homeStripHTML()}
  <h3 class="cz emb-sec">1 · ${Tx('Destination')}</h3>
  ${destGridHTML()}
  <h3 class="cz emb-sec">2 · ${extMode?Tx('Start'):Tx('Quest')}</h3>
  ${extMode?roadStepHTML():questGridHTML(curDest())}
  ${partyStepHTML(slots,cnt)}
  <div class="emb-roster">${embarkRosterHTML()}</div>
  ${provStepHTML(m,extMode)}
  ${uiFoot([{label:goLbl,act:'startExpedition',tone:'primary',disabled:cnt!==4}],
   {cls:'embark-bar',info:embarkInfoHTML(m,ids,strained,packed)})}
 </div>`,'gotoEmbark'); destTabsCenter(); }
/** The chosen destination in the middle of its strip, sideways only: scrollIntoView would drag the whole window along. */
function destTabsCenter(){ const s=$('#modal-root .dest-tabs'),t=s&&s.querySelector('.dest-tab.picked'); if(!t)return;
 const a=s.getBoundingClientRect(),b=t.getBoundingClientRect(); s.scrollLeft+=(b.left+b.right-a.left-a.right)/2; }
function toggleParty(id){ const slots=normParty(),i=slots.indexOf(id);
 if(i>=0){ slots[i]=null; UI.embSlot=i; }
 else{ const e=slots.findIndex(x=>!x);
  if(e>=0)slots[e]=id; else{ toast(Tx('The party is full — remove or drag-replace a hero first.')); return; } }
 SFX.click(); render(); }
/** Choose a place of the line-up: the next tap on a hero below fills it. */
function pickSlot(i){ UI.embSlot=+i; SFX.click(); render(); }
/** Put a hero in the chosen rank (whoever stood there steps out), then go on to the next empty place. */
function putHero(id){ const i=embSlot(),slots=normParty(),h=heroById(id); if(!h||!heroReady(h)||slots.includes(id))return;
 slots[i]=id; const e=slots.findIndex(x=>!x); UI.embSlot=e>=0?e:i; SFX.click(); render(); }
function moveParty(i,dir){ const slots=normParty(),j=i+dir; if(i<0||i>3||j<0||j>3)return;
 [slots[i],slots[j]]=[slots[j],slots[i]]; UI.embSlot=j; SFX.click(); render(); }
function bestRanks(){ if(!partyIds().length)return; UI.party=bestPartyOrder(normParty()); SFX.click(); render(); }
function clearParty(){ if(!partyIds().length)return; UI.party=[null,null,null,null]; UI.embSlot=null; SFX.click(); render(); }
function adjProv(k,d){
 if(!PROVISIONS[k])return;
 UI.prov[k]=clamp((UI.prov[k]||0)+d,0,packCap(k)); SFX.click(); render(); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({adjProv, applySuggestedProv, bestRanks, clearParty, clearProv, embarkAgain, embarkQuest, embarkTo, embarkToSupplies,
 gotoEmbark, moveParty, packFull, pickDest, pickSlot, pickStart, putHero, stepStart, toggleParty});
