/* The Hollow Estate · js/embark.js
   Expedition preparation screen: objective and provisions; the party of four is js/embark-party.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== EMBARK ============================== */
function gotoEmbark(){ SFX.click(); toastHide(); UI.pgIdle=null; embDone();
 UI.screen='hub'; markQuestsSeen();
 UI.party=openingParty(); normParty();
 // the quest played last, whoever of that party is away now: a loss must not put the boss in its place
 const last=G.last&&MISSIONS.find(x=>x.id===G.last.mission); if(last&&missionAvailable(last))UI.mission=last.id;
 UI.startCamp=pathBest(); // Endless Path: continue from the best camp unless the picker says otherwise
 ensureMission(); UI.prov=openingPack(); embarkModal(); render(); }
/** Most of a provision the party may pack now: its pack limit (packMax), what the storehouse holds, no flare off the road. */
function packCap(k){ const m=MISSIONS.find(x=>x.id===UI.mission);
 return k==='flare'&&(!m||m.mode!=='exterior')?0:Math.min(packMax(k),(G.store&&G.store[k])||0); }
/** A pack clipped to what may be packed now (packCap) and to the space of the pack: what is over goes in the order the pack would be
    filled last (TUNE.shop.packFill). */
function fitProv(p){ const out=/** @type {Record<string,number>} */({});
 for(const k in PROVISIONS)out[k]=clamp(Math.floor(+(p&&p[k])||0),0,packCap(k));
 for(const k of [...TUNE.shop.packFill].reverse())out[k]=Math.max(0,out[k]-Math.max(0,goodsCount(out)-packSpace()));
 return out; }
/** What is good to take on this expedition (TUNE.shop.packs). */
function suggestedProv(m){ return /** @type {Record<string,number>} */({...TUNE.shop.packs[packKind(m)]}); }
/** The kind of expedition a pack is for: a key of TUNE.shop.packs, also of the player's own packs (G.packs). */
function packKind(m){ return m.mode==='exterior'?'road':m.rooms>=TUNE.shop.longRooms?'long':'quest'; }
/** The default pack: the suggested one as far as the storehouse has it, the space left filled with what else is there. */
function suggestedPack(){ const out=fitProv(suggestedProv(MISSIONS.find(x=>x.id===UI.mission)));
 for(const k of TUNE.shop.packFill)out[k]+=Math.min(packRoom(out,k),packCap(k)-out[k]);
 return out; }
/** What the player packed for themselves the last time on an expedition of this kind; null = they took the suggestion. */
function lastProv(){ return (G.packs||{})[packKind(MISSIONS.find(x=>x.id===UI.mission))]||null; }
/** The pack the Road Gate opens with: the player's own last one as far as the storehouse has it, else the suggested one. */
function openingPack(){ const p=lastProv(); return p?fitProv(p):suggestedPack(); }
/** Setting out: a pack of the player's own is remembered for its kind of expedition, the suggested one clears it. The last one taken
    unchanged stays as it was, or a poor week in the storehouse would make it smaller for good. */
function keepPack(){ const was=lastProv(),k=packKind(MISSIONS.find(x=>x.id===UI.mission)); if(was&&eqProv(UI.prov,fitProv(was)))return;
 G.packs={...G.packs,[k]:eqProv(UI.prov,suggestedPack())?null:{...UI.prov}}; }
/** Another expedition: the pack it opens with, unless this one was changed by hand (then only the flare follows the road). */
function chooseMission(id){ const own=UI.prov&&!eqProv(UI.prov,openingPack()); UI.mission=id;
 if(!own){ UI.prov=openingPack(); return; }
 UI.prov=fitProv(UI.prov); if(!UI.prov.flare&&goodsCount(UI.prov))UI.prov.flare=Math.min(packRoom(UI.prov,'flare'),packCap('flare')); }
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
 chooseMission(m.id);
}
function pickDest(dest){ selectDest(dest); SFX.click(); render(); }
/** Village: open the embark modal with this destination already chosen. */
function embarkTo(dest){ gotoEmbark(); selectDest(dest); embarkModal(); }
/** Notice Board: open the embark modal with this quest already chosen (if it can be entered now). */
function embarkQuest(id){ const m=MISSIONS.find(x=>x.id===id); UI.vBoardOpen=false; gotoEmbark();
 if(missionAvailable(m))chooseMission(id); render(); }
/** Card facts of a destination: name, art and blurb. */
function destInfo(dest){
 if(dest==='road')return {n:Tx('The Mountain Road'),cls:'dest-road',art:'v-camp',
  d:Tx('A winter road up the mountain, forward only. Danger grows with every camp.')};
 const l=locationById(dest); return {n:l.n,cls:'dest-loc',art:l.art,d:l.d}; }
/** One destination tab on the embark screen (click = select it). */
function destTabHTML(dest){ const i=destInfo(dest),sel=curDest()===dest,n=destMissions(dest).length;
 return `<div class="dest-tab ${i.cls}${sel?' picked':''}" tabindex="0" role="button" aria-pressed="${sel}"
  data-act="pickDest" data-a1="${dest}" aria-label="${Tx('Choose {i}',{i:i.n})}">
  <img decoding="sync" class="dt-art" src="assets/${i.art}.webp" alt="">
  <span class="dt-txt"><b>${i.n}</b><small>${dest==='road'?
    pathBest()?Tx('Camp {pathBest} reached',{pathBest:pathBest()}):Tx('No camp reached yet'):
    Txn(n,'{n} quest','{n} quests')}</small></span></div>`; }
/** The destination strip (embark step 1): tabs (a veiled one for the next place), the chosen blurb, then the rumour. */
function destGridHTML(){ const i=destInfo(curDest()),l=nextUndiscovered(),road=curDest()==='road';
 return `<div class="dest-tabs">${destinations().map(destTabHTML).join('')}${l?`<div class="dest-tab dest-unknown" aria-disabled="true">
  <span class="dt-art">?</span><span class="dt-txt"><b>? ? ?</b><small>${Tx('Unknown')}</small></span></div>`:''}</div>
 <p class="small dest-desc">${i.d}${road?` ${
  Tx('The ways part between the camps: the long one is calmer, the short ones have foes.')}`:''}</p>
 ${l&&road?`<p class="small dest-rumour">${Tx('{rumour} Reach further camps on the road to learn more.',{rumour:l.rumour})}</p>`:''}`; }
function questGridHTML(dest){ const ids=partyIds(),c=mm=>missionCardHTML(mm,UI.mission===mm.id,'pickMission',ids);
 return `<div class="grid mission-grid">${destMissions(dest).map(c).join('')}</div>`; }
/** One quest card (embark, and the sign's chooser: act = what tapping calls with its id; ids = the party, for the fit badge). */
function missionCardHTML(mm,picked,act,ids){ const f=ids&&ids.length===4?partyFit(mm,ids):null,fi=f?FIT_LABELS.indexOf(f.label):-1;
 return `<div class="panel mission-card ${picked?'picked':''}" tabindex="0" role="button"
   aria-pressed="${picked}" data-act="${act}" data-a1="${mm.id}">
  <div class="mc-top"><h3>${mm.n}</h3><b class="gold" title="${Tx('Reward')}">${gFmt(missionReward(mm))}</b></div>
  <p class="small mc-desc">${mm.d}</p>
  <p class="small mc-meta"><span>${
    place(mm).narr==='summit'?Txn(mm.rooms,'{n} clearing in all','{n} clearings in all')
     :Txn(mm.rooms,'{n} room in all','{n} rooms in all')} · ${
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
/** A line when the road beyond start camp c is far below heroes ids (startWarnHTML: when it is above them). */
function startTip(c,ids){ const f=roadFitAt(ids,c); if(!f)return '';
 return c<pathBest()&&fitLesson(f)<.5?Tx('The first fights are easy for this party and teach it little (few XP).'):''; }
/** The furthest camp stays the default start (owner), so beyond the recommended one a line says what to expect, with a button to it. */
function startWarnHTML(c,ids){ const f=ids.length===4&&roadFitAt(ids,c),i=f?FIT_LABELS.indexOf(f.label):0,at=advisedStart(ids,c);
 if(!f||(at>=c&&i<2))return '';
 const say=[Tx('The first fights from here suit this party, but a whole expedition may wear it out.'),
   Tx('From here this party will lose many of its fights.'),Tx('From here the fights are Hard for this party.'),
   Tx('From here the fights are Brutal for this party.')][i];
 return `<div class="sp-warn"><span class="fit-${i}">${i?'⚠ ':''}${say} ${at>=c?Tx('Better gear or higher levels would help.')
  :at?Tx('Recommended: Camp {x}.',{x:at}):Tx('Recommended: the village edge.')}</span>${at>=c?'':uiBtn({size:'sm',act:'pickStart',a1:at,
   label:at?Tx('Start at Camp {x}',{x:at}):Tx('Start at the village edge')})}</div>`; }
/** "Where to Start" (embark step 2): the start camp (one step at a time, or straight to the village edge / the best camp) and the
    ladder of the run from there: its camps and what each pays (ladderHTML). */
function startPickerHTML(){ const best=pathBest(),cur=startCampChoice(),ids=partyIds(),last=runLastCamp(cur),tip=startTip(cur,ids);
 const step=(d,ic,aria)=>uiBtn({label:ic,act:'stepStart',a1:d,size:'sm',aria,disabled:cur+d<0||cur+d>best});
 const jump=(n,label)=>({label,act:'pickStart',a1:n,size:'sm',pressed:cur===n});
 const name=`<b class="sp-cur">${cur?Tx('Start at Camp {x}',{x:cur}):Tx('Start at the village edge')}</b>`;
 const back=step(-1,'◀',Tx('Start from an earlier camp')),on=step(1,'▶',Tx('Start from a later camp'));
 const pick=best?`<span class="sp-pick">${back}${name}${on}</span>`:name;
 const at=ids.length===4?advisedStart(ids,best):0;
 const jumps=best>1?uiPick([jump(0,Tx('Village edge')),...(at>0&&at<best?[jump(at,Tx('Recommended: Camp {x}',{x:at}))]:[]),
   jump(best,Tx('Best: Camp {best}',{best}))],
  Tx('Where to start'),'sp-jump'):'';
 const note=Tx('Every camp pays more: up to {sum} in all, plus the spoils of fights. You can ride home from any camp.',
  {sum:`<b class="gold">${gFmt(runPay(cur,last))}</b>`});
 return `<div class="panel start-picker"><div class="sp-row">${pick}${jumps}</div>
  ${startWarnHTML(cur,ids)}${ladderHTML(cur)}
  <p class="small sp-note">${note}${best?'':` ${
   Tx('A camp you reach becomes a place to start from. You can eat and rest at camps, and burn oil anywhere.')
    }`}${tip?`<br>${tip}`:''}</p></div>`; }
function embarkAgain(){ gotoEmbark(); startExpedition(); }
function applySuggestedProv(){ UI.prov=suggestedPack(); SFX.click(); render(); }
function applyLastProv(){ const p=lastProv(); if(!p)return; UI.prov=fitProv(p); SFX.click(); render(); }
function clearProv(){ UI.prov=fitProv({}); SFX.click(); render(); }
function eqProv(a,b){ return Object.keys(PROVISIONS).every(k=>(a[k]||0)===(b[k]||0)); }
function provWarnings(m){ const sug=suggestedProv(m),w=[],ext=m.mode==='exterior';
 if(ext){ // on the road rations only work at camps: warn in camp terms
  const X=TUNE.exterior,g=TUNE.torch.oilGain,meals=UI.prov.food;
  // light the calm way of a stretch costs beyond what the camp fire gives back: the oil keeps the lantern Bright for about this many camps
  const gap=(X.campGap[0]+X.campGap[1])/2;
  const net=Math.max(1,gap*(X.torchStep[0]+X.torchStep[1])/2-X.restTorchGain),camps=Math.floor(UI.prov.oil*g/net);
  if(UI.prov.oil<sug.oil)w.push(!camps?Tx('too little oil to keep the lantern bright as far as the next camp')
   :Txn(camps,'{oil} oil keeps the lantern bright for ~{x} camp; after that the camp fire only relights '
    +'it to Dim','{oil} oil keeps the lantern bright for ~{x} camps; after that the camp fire only relights it to Dim',{oil:UI.prov.oil,x:camps}));
  if(UI.prov.food<sug.food)w.push(!meals?Tx('no rations: no meal at any camp')
   :Txn(meals,'{x} camp meal (1 ration each)','{x} camp meals (1 ration each)',{x:meals})); }
 else{
  if(UI.prov.oil<sug.oil)w.push(Tx('light on lantern oil — the dark hides the ways on and what foes are up to'));
  if(UI.prov.food<sug.food)w.push(Tx('light on rations — hunger between rooms costs one, or HP and stress')); }
 if(UI.prov.bandage<2||UI.prov.antivenom<2)w.push(Tx('few cures for bleed/blight'));
 if(m.mode==='exterior'&&!(UI.prov.flare>0))w.push(Tx('no Signal Flare — rely on Camps to return safely'));
 return w; }
/** Embark step 4: pack from the storehouse (bought at Supplies), or a way there when it is empty. */
function provStepHTML(m,extMode){ const keys=Object.keys(PROVISIONS),empty=!keys.some(k=>(G.store[k]||0)>0);
 const own=lastProv(),usual=own||suggestedProv(m),sug=eqProv(UI.prov,suggestedPack());
 const short=keys.filter(k=>(G.store[k]||0)<(usual[k]||0)).map(k=>PROVISIONS[k].n); // less than this trip usually needs
 const warn=empty?[]:provWarnings(m),toShop=uiBtn({size:'sm',label:Tx('Go to Supplies'),act:'embarkToSupplies'});
 const used=goodsCount(UI.prov),max=packSpace();
 const pick=(label,act,pressed,title)=>({label,act,pressed,title,size:'sm'});
 const head=`<div class="store-head emb-sec" id="prov-step"><h3 class="cz">4 · ${Tx('Pack')}</h3><span class="spacer"></span>
  ${empty?'':`<span class="small pack-space" ${tellAttrs(Tx('Everything you take fills one space, whatever it is'))}>${
   Tx('{used} of {max} spaces',{used:`<b>${used}</b>`,max})}</span>`
   +uiPick([{...pick(Tx('Last'),'applyLastProv',!!own&&!sug&&used>0&&eqProv(UI.prov,fitProv(own)),
    own?Tx('What you packed yourself the last time on an expedition like this')
     :Tx('Pack for yourself once, and the next expedition like this offers it here')),disabled:!own},
   pick(Tx('Suggested'),'applySuggestedProv',sug,
    Tx('What this expedition is likely to need')),
   pick(Tx('None'),'clearProv',!used,Tx('Leave all supplies at home'))],Tx('Pack'),'pack-pick')}</div>`
  +`${warn.length?pgWhy('⚠ '+warn.join(' · ')):''}`;
 if(empty)return head+`<div class="panel"><p>${
   Tx('You have no supplies. Buy them at the Supplies house; you may still march without a pack.')}</p><div class="row" style="margin-top:10px">${toShop}</div></div>`;
 const shown=Object.entries(PROVISIONS).filter(([k])=>k!=='flare'||extMode);
 return head+`<div class="store-list pack-list">${shown.map(([k,p])=>{
   const cnt=UI.prov[k]||0,cap=Math.min(packCap(k),cnt+packRoom(UI.prov,k)),have=G.store[k]||0;
   return `<div class="store-row pack-row${k==='flare'?' sr-flare':''}${have?'':' sr-na'}">${provIcon(k)}
    <div class="sr-name"><b class="tell" ${tellAttrs(p.d,p.n)}>${p.n}</b><span class="small sr-d">${p.d}</span>
     <span class="small">${Tx('{have} in stock',{have})}</span></div>
    <div class="sr-btns pack-ctl">
     ${uiBtn({size:'sm',label:'−',act:'adjProv',a1:k,a2:'-1',disabled:cnt<=0,aria:Tx('Leave one {item} at home',{item:p.n})})}
     <span class="cnt" title="${Tx('carry limit {max}',{max:packMax(k)})}">${cnt}<small>/${packMax(k)}</small></span>
     ${uiBtn({size:'sm',label:'+',act:'adjProv',a1:k,a2:'1',disabled:cnt>=cap,aria:Tx('Pack one more {item}',{item:p.n})})}</div></div>`;
  }).join('')}</div>
  ${short.length?`<div class="row store-note"><span class="small">${
    Tx('The Supplies house has less than this expedition usually needs: {x}.',{x:short.join(', ')})}</span>${toShop}</div>`:''}`; }
/** Beside the go button, two short lines: who is missing or how the foes match, then the one thing to mind most (levels, a strained hero),
    else what is packed. The heroes' own rows above say the rest. A ⚠ explains itself on a tap. */
function embarkInfoHTML(m,ids,strained,packed){ const pack=Txn(packed,'Pack: {n} item','Pack: {n} items'),cnt=ids.length;
 if(cnt!==4)return `<span class="warn">${Txn(4-cnt,'Choose {n} more hero','Choose {n} more heroes')}</span>`;
 const f=m.mode==='exterior'?roadFitAt(ids,startCampChoice()):partyFit(m,ids),lv=levelWarnText(m,ids),h=strained[0];
 const mind=f&&!f.front?`<span class="warn" ${tellAttrs(
   Tx('No hero here has two skills that work from rank 1. Every fight will be harder.'))}>⚠ ${
   Tx('Nobody for the front rank')}</span>`
  :lv?`<span class="warn" ${tellAttrs(lv.long)}>⚠ ${lv.short}</span>`
  :h?`<span class="warn" ${tellAttrs(Tx('At {resolve} stress a hero breaks and may stop obeying. The Tavern and the Abbey calm them',
   {resolve:TUNE.stress.resolve}))}>⚠ ${
   Tx('{h} {x} stress',{...heroT(h),x:Math.round(h.stress)})}</span>`:`<span>${pack}</span>`;
 return (f?`<span class="fit-${FIT_LABELS.indexOf(f.label)}" title="${Tx('How the foes match this party')}">${
  m.mode==='exterior'?Tx('{label} fight',{label:f.label}):Tx('{label} quest',{label:f.label})}</span>`:'')+mind; }
function embarkModal(){ villageShutBoard(); // it shows the same quests and needs the whole width, also on a computer
 ensureMission(); const m=MISSIONS.find(x=>x.id===UI.mission);
 const slots=normParty(),ids=partyIds(),cnt=ids.length; partyAhead(ids.map(heroById).filter(Boolean));
 if(m.mode==='exterior')departAhead(startCampChoice()); else placeAhead(m);
 const packed=Object.values(UI.prov).reduce((s,v)=>s+(+v||0),0);
 const strained=ids.map(id=>heroById(id)).filter(h=>h&&(h.stress>=TUNE.stress.near||h.affliction));
 const extMode=m.mode==='exterior';
 const camp=startCampChoice(),goLbl=!extMode?`${Tx('Embark')}<small>${m.n}</small>`
  :Tx('Take the road')+(camp>0?`<small>${Tx('from Camp {k}',{k:camp})}</small>`:'');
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
 </div>`,'gotoEmbark'); }
function adjProv(k,d){
 if(!PROVISIONS[k])return;
 UI.prov[k]=clamp((UI.prov[k]||0)+Math.min(d,packRoom(UI.prov,k)),0,packCap(k)); SFX.click(); render(); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({adjProv, applyLastProv, applySuggestedProv, clearProv, embarkAgain, embarkQuest, embarkTo, embarkToSupplies,
 gotoEmbark, pickDest, pickStart, stepStart});
