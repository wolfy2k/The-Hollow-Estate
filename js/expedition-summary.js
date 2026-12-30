/* The Hollow Estate · js/expedition-summary.js
   The summary of an expedition, one window for every end: who came home (or whom they freed, or the beaten boss's place) as the
   picture, the pay in columns, the party in two, the small print folded away. js/expedition-finish.js reckons, this file shows.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The painting behind the party that came home from there. */
const SUM_ART={estate:'hall',mine:'loc-mine',
 toll:'loc-toll',bridewell:'loc-bridewell',keep:'loc-keep',summit:'loc-summit-end',road:'title'};
function sumArt(){ const l=missionLocation(mission());
 return `assets/${isExterior()?SUM_ART.road:SUM_ART[l?l.id:'']||SUM_ART.estate}.webp`; }
/** Pictures already asked for. */
const _sumArt=new Set();
/** The summary's pictures, fetched while the expedition still plays (freed: the class a rescue frees). */
function summaryArtAhead(freed){
 for(const src of [sumArt(),...partyHeroes().map(h=>CLASSES[h.cls].img),...(freed?[CLASSES[freed].img,`assets/${place().endArt}.webp`]:[])])
  if(!_sumArt.has(src)){ _sumArt.add(src); new Image().src=src; } }
/** The whole window. t: what finishExpedition has reckoned.
 *  @param {{title:string,line:string,joined:Hero|null,first:any,posted:string[],finds:string[],notes:string[],
 *   learned:string[],heroRows:string[],pack:{back:string,lost:string},dead:number,ext:boolean,retreated:boolean,lostLine:string,
 *   reward:number,gold:number,bonus:string,
 *   wasBoss:boolean,wonAll:boolean,party:Hero[]}} t */
function summaryHTML(t){ const dropped=t.ext&&t.retreated&&t.gold?Tx('{pct}% gold dropped in snow',
  {pct:Math.round((1-TUNE.exterior.retreatGoldKeep)*100)}):'';
 return `<div class="sum-box sum-full">${uiHead(t.title,{x:''})}<div class="sum-two">${t.joined?freedHTML(t.joined):sumPictureHTML(t)}
  <div class="sum-told">${t.joined?'':`<p class="sum-cap">${sumHeadline(t)}</p>`}<p class="narrator">“${t.line}”</p>${
   t.wonAll?campaignRecapHTML():''}${t.lostLine?`<p class="sum-lost">${t.lostLine}</p>`:sumPayHTML(t.gold)}
   ${dropped?`<p class="small">${dropped}</p>`:''}<div class="sum-mates">${t.heroRows.join('')}</div>
   ${t.finds.length?`<p>✦ ${Txn(t.finds.length,'Trinket: {x}','Trinkets: {x}',{x:t.finds.join(' · ')})}</p>`:''}
   ${t.posted.length?`<p class="gold quest-posted">${Tx('New quest posted: {x}',{x:t.posted.join(', ')})}</p>`:''}
   ${t.notes.length?`<p class="small">${t.notes.join('<br>')}</p>`:''}${t.pack.lost?`<p class="small gold">${t.pack.lost}</p>`:''}
   ${t.wonAll?`<p class="small">${
     Tx('The village is yours to keep — or to be elected to all over again, with fresh hopefuls and the same old road.')}</p>`:''}
   ${sumDetailsHTML(t)}</div></div>
  ${uiFoot([t.wonAll&&{label:Tx('Begin a new campaign'),act:'newGame'},
   {label:t.wonAll?Tx('Continue in the village'):Tx('Return to the village'),act:'returnToVillage',tone:UI.gateGo?'':'primary'},
   gateSumBtn()],{info:gateSumWarn()})}</div>`; }
/** The picture: a beaten boss's place, else everybody who came home, the front rank on the right as on the stage. A lost party
 *  leaves the place empty. */
function sumPictureHTML(t){ if(t.wasBoss)return `<div class="sum-party boss"><img
  decoding="sync" class="ending-art" src="assets/${place().endArt}.webp"
  alt="${place().endAlt}"></div>`;
 const n=t.party.length;
 return `<div class="sum-party${n?'':' none'}"><img
  decoding="sync" class="ending-art" src="${sumArt()}" alt="">${[...t.party].reverse().map((h,i)=>
  `<img decoding="sync" class="sp-fig" style="left:${Math.round(50+(i-(n-1)/2)*23)}%"
   src="${CLASSES[h.cls].img}" alt="${esc(h.name)}">`).join('')}</div>`; }
/** The line under the picture: what the trip was about. */
function sumHeadline(t){ if(t.wasBoss){ const n=sealsHeld(),all=sealBosses().length; return `✠ ${Tx('Seal {n} of {all}',{n,all})}${
   n<all?` · ${Tx('{x} still to win, further up the Mountain Road',{x:all-n})}`:` · ${Tx('every seal is yours')}`}`; }
 return t.ext?campSummaryLine():mission().n; }
/** The hero a rescue has freed, in front of the open cell: who it is and what they do best. */
function freedHTML(h){ const c=CLASSES[h.cls]; return `<div class="sum-freed">
  <img decoding="sync" class="ending-art" src="assets/${place().endArt}.webp" alt=""><img
   decoding="sync" class="fr-fig" src="${c.img}" alt="${c.name}">
  <div class="fr-who"><b class="gold">${Tx('Joins your heroes')}</b><b class="hname">${esc(h.name)}</b>
   <span>${c.name} · ${Tx('Level {level}',{level:shownLevel(h)})}</span><p>${c.special.say}</p></div></div>`; }
/** What it paid, one column a kind. */
function sumPayHTML(gold){ const one=(cls,n,word)=>n?`<div><b class="${cls}">${n}</b><span>${word}</span></div>`:'';
 return `<div class="sum-pay">${one('gold','+'+numT(gold),Tx('gold'))}${
  one('crest',EXP.crests&&gems('◆')+' +'+EXP.crests,Txn(EXP.crests,'crest','crests'))}${
  one('bust',EXP.busts&&gems('♟')+' +'+EXP.busts,Txn(EXP.busts,'bust','busts'))}${
  one('',EXP.relics&&'✦ +'+EXP.relics,Txn(EXP.relics,'relic','relics'))}</div>`; }
/** The small print, folded: where the pay is from, the way walked, what went back on the shelves, the graves so far. */
function sumDetailsHTML(t){ const f=t.first&&firstClearText({...t.first,hero:'',trinket:''});
 const rows=[t.lostLine?'':t.ext?(EXP.campGold?Tx('Camps paid {gold}',{gold:gFmt(EXP.campGold)}):'')
   :t.reward&&EXP.gold?Tx('{gold} gold found, {reward} gold for the quest',{gold:EXP.gold,reward:t.reward}):'',
  t.bonus,f?`${t.first.repeat?Tx('Repeat bonus'):Tx('First clear')}: ${f}`:'',
  t.learned.length?Tx('XP learned from others: {x}',{x:t.learned.join(', ')}):'',
  summaryMetaLine(t.ext),t.pack.back,
  t.dead?Tx('Heroes lost since the campaign began: {dead}',{dead:t.dead}):''].filter(Boolean);
 return `${uiBtn({size:'sm',tone:'quiet',cls:'sum-more',act:'sumDetails',label:`${Tx('Details')} ${barIcon('unfold')}`,
  attrs:'aria-expanded="false"'})}<div class="sum-details" hidden>${rows.map(r=>`<p class="small">${r}</p>`).join('')}</div>`; }
/** Opens or folds the small print where it stands, and brings it into view. */
function sumDetails(){ const b=$('#summary .sum-more'),d=/** @type {HTMLElement} */($('#summary .sum-details')); if(!b||!d)return;
 SFX.click(); d.hidden=!d.hidden; b.setAttribute('aria-expanded',String(!d.hidden)); if(!d.hidden)d.scrollIntoView({block:'nearest'}); }
/** Summary line: how far and how much was walked, and the light left. */
function summaryMetaLine(ext){
 return ext
   ?`${Tx('Furthest crossroads {x}',{x:EXP.maxDepth||0})} · ${
     Tx('{explored} explored',{explored:EXP.explored})} · ${Tx('light {x}/100 on return',{x:Math.round(EXP.torch)})}`
   :`${place().narr==='summit'?Txn(EXP.explored,'{n} clearing explored','{n} clearings explored')
    :`${Txn(EXP.explored,'{n} room explored','{n} rooms explored')} · ${
     Txn(EXP.turns,'{n} corridor walked','{n} corridors walked')}`} · ${
     Tx('light {x}/100 on return',{x:Math.round(EXP.torch)})}`; }
/** One of the party, half a row wide: the way to the next level and the stress, new quirks and a mood below. */
function sumMateHTML({h,st0,xp,wasMax,gained}){ const s1=Math.round(h.stress),d=s1-st0.stress,ready=levelReady(h);
 const left=wasMax?Tx('Max level'):ready?`<span class="gold">${Tx('Level up')} ↑</span>`:xp?Tx('+{x} XP',{x:xp}):Tx('No XP');
 return `<div class="sum-mate">${portraitHTML(h.cls)}<div class="sh-main"><b class="hname">${esc(h.name.split(' ')[0])}</b>
  <div class="sh-xp${ready?' ready':''}">${sumXpBar(h,st0.xp)}</div>
  <div class="sm-line"><span>${left}</span><span class="sh-delta ${stressTone(d,s1)}">${Tx('Stress {n}',{n:s1})}${
   d?` (${d>0?'+':'−'}${Math.abs(d)})`:''}</span></div>
  ${h.affliction?`<span class="tag aff">${moodName(h.affliction)}</span>`:''}${gained.map(newQuirkHTML).join('')}</div></div>`; }
/** The level bar of a summary row: it fills from the XP the hero left with (`xp0`) to now; full = a level is ready. */
function sumXpBar(h,xp0){ const p=xpProgress(h),ready=levelReady(h),pct=p?Math.round(p.have/p.need*100):100;
 const from=p?Math.round(clamp(xp0-xpForLevel(h.level),0,p.need)/p.need*100):100;
 const next=Tx('Level {x}',{x:h.level+2});
 const aria=Tx('Level {level}, {x}',{level:shownLevel(h),x:!p?Tx('max level'):ready?Tx('ready for {next}',{next}):
   Tx('{have} of {need} XP to {next}',{have:p.have,need:p.need,next})});
 return `<div class="bar xpbar" role="img" aria-label="${aria}"><i style="--from:${from}%;width:${pct}%"></i></div>`; }
/** The colour of a change of stress d that ended at s1. */
const stressTone=(d,s1)=>d<0?'down':d>=50?'up hi':d>0?'up':'';
/** The heroes who died on this expedition, by name, with how they fell (the week has not turned yet). */
function fallenRows(){ return G.graveyard.filter(d=>d.week===G.week).map(d=>`<div class="sum-hero sum-fell">
  <div class="sh-top"><span>† <b>${esc(d.name)}</b> <span class="small">${CLASSES[d.cls].name}</span></span>
  <span class="small">${esc(d.cause||Tx('Nobody saw how.'))}</span></div></div>`); }
/** One quirk gained on the way home: that it is new, its name and what it does. */
function newQuirkHTML(k){ const q=quirkObj(k),pos=!!byKey(QUIRKS_POS,k);
 return `<div class="sh-quirk"><span class="tag ${pos?'pos':'neg'}">${pos?Tx('New strength: {q}',{q:quirkName(k)})
  :Tx('New flaw: {q}',{q:quirkName(k)})}</span><span class="small">${(q||{}).d||''}</span></div>`; }
registerFns({sumDetails});
