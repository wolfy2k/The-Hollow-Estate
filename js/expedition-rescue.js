/* The Hollow Estate · js/expedition-rescue.js
   The summary of a rescue: the freed hero in front of the cell, the pay in columns, the party in two, the small print folded away.
   Every other expedition ends with the summary of js/expedition-finish.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Its two pictures, fetched while the scene still plays. */
function rescueArtAhead(cls){ for(const src of [CLASSES[cls].img,`assets/${place().endArt}.webp`])new Image().src=src; }
/** The whole window. t: what finishExpedition has reckoned.
 *  @param {{title:string,line:string,joined:Hero,gold:number,reward:number,heroRows:string[],posted:string[],finds:string[],notes:string[],
 *   pack:{back:string,lost:string},dead:number}} t */
function rescueSummaryHTML(t){ return `<div class="sum-box sum-rescue">${uiHead(t.title,{x:''})}<div class="sum-two">${freedHTML(t.joined)}
  <div class="sum-told"><p class="narrator">“${t.line}”</p>${rescuePayHTML(t.gold)}
   <div class="sum-mates">${t.heroRows.join('')}</div>
   ${t.finds.length?`<p>✦ ${Tx('Trinket: {x}',{x:t.finds.join(', ')})}</p>`:''}${questNotesHTML(t.posted,null)}
   ${t.notes.length?`<p class="small">${t.notes.join('<br>')}</p>`:''}${t.pack.lost?`<p class="small gold">${t.pack.lost}</p>`:''}
   ${rescueDetailsHTML(t)}</div></div>
  ${uiFoot([{label:Tx('Return to the Village'),act:'returnToVillage',tone:'primary'}])}</div>`; }
/** The hero a rescue has freed, in front of the open cell: who it is and what they do best. */
function freedHTML(h){ const c=CLASSES[h.cls]; return `<div class="sum-freed">
  <img class="ending-art" src="assets/${place().endArt}.webp" alt=""><img class="fr-fig" src="${c.img}" alt="${c.name}">
  <div class="fr-who"><b class="gold">${Tx('Joins your heroes')}</b><b class="hname">${esc(h.name)}</b>
   <span>${c.name} · ${Tx('Level {level}',{level:shownLevel(h)})}</span><p>${c.special.say}</p></div></div>`; }
/** What it paid, one column a kind. */
function rescuePayHTML(gold){ const one=(cls,n,word)=>n?`<div><b class="${cls}">${n}</b><span>${word}</span></div>`:'';
 return `<div class="sum-pay">${one('gold','+'+gold,Tx('gold'))}${
  one('crest',EXP.crests&&'◆ +'+EXP.crests,Txn(EXP.crests,'crest','crests'))}${
  one('bust',EXP.busts&&'♟ +'+EXP.busts,Txn(EXP.busts,'bust','busts'))}${
  one('',EXP.relics&&'✦ +'+EXP.relics,Txn(EXP.relics,'relic','relics'))}</div>`; }
/** The small print, folded: where the gold is from, the way walked, what went back on the shelves, the graves so far. */
function rescueDetailsHTML(t){ const rows=[Tx('{gold} gold found, {reward} gold for the quest',{gold:EXP.gold,reward:t.reward}),
  summaryMetaLine(false),t.pack.back,t.dead?Tx('Heroes lost since the campaign began: {dead}',{dead:t.dead}):''].filter(Boolean);
 return `${uiBtn({size:'sm',tone:'quiet',cls:'sum-more',act:'sumDetails',label:`${Tx('Details')} ${barIcon('unfold')}`,
  attrs:'aria-expanded="false"'})}<div class="sum-details" hidden>${rows.map(r=>`<p class="small">${r}</p>`).join('')}</div>`; }
/** Opens or folds the small print where it stands, and brings it into view. */
function sumDetails(){ const b=$('#summary .sum-more'),d=/** @type {HTMLElement} */($('#summary .sum-details')); if(!b||!d)return;
 SFX.click(); d.hidden=!d.hidden; b.setAttribute('aria-expanded',String(!d.hidden)); if(!d.hidden)d.scrollIntoView({block:'nearest'}); }
/** One of the party, half a row wide: the way to the next level and the stress, new quirks and a mood below. */
function rescueMateHTML({h,st0,xp,wasMax,gained}){ const s1=Math.round(h.stress),d=s1-st0.stress,ready=levelReady(h);
 const left=wasMax?Tx('Max level'):ready?`<span class="gold">${Tx('Level up')} ↑</span>`:xp?Tx('+{x} XP',{x:xp}):Tx('No XP');
 return `<div class="sum-mate">${portraitHTML(h.cls)}<div class="sh-main"><b class="hname">${esc(h.name.split(' ')[0])}</b>
  <div class="sh-xp${ready?' ready':''}">${sumXpBar(h,st0.xp)}</div>
  <div class="sm-line"><span>${left}</span><span class="sh-delta ${stressTone(d,s1)}">${Tx('Stress {n}',{n:s1})}${
   d?` (${d>0?'+':'−'}${Math.abs(d)})`:''}</span></div>
  ${h.affliction?`<span class="tag aff">${moodName(h.affliction)}</span>`:''}${gained.map(newQuirkHTML).join('')}</div></div>`; }
registerFns({sumDetails});
