/* The Hollow Estate — Ještěd · js/embark.js
   Expedition preparation screen: objective, party of four, provisions.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== EMBARK ============================== */
function lastPartyValid(){ if(!G.last||!Array.isArray(G.last.party))return false;
 const ids=G.last.party.filter(id=>{const h=heroById(id);return h&&!h.resting;});
 return ids.length===4; }
function gotoEmbark(){ SFX.click(); if(G.roster.length+G.coach.length<4){refreshCoach();save();} UI.screen='embark'; window.scrollTo(0,0);
 if(lastPartyValid()){ UI.party=[...G.last.party];
  UI.prov={...UI.prov,...G.last.prov};
  if(G.last.mission!=='boss'||G.bossUnlocked)UI.mission=G.last.mission; }
 else UI.party=G.roster.filter(h=>!h.resting).slice(0,4).map(h=>h.id);
 if(G.bossUnlocked&&!G.campaignWon&&!lastPartyValid())UI.mission='boss';
 render(); }
function embarkAgain(){ gotoEmbark(); startExpedition(); }
function suggestedProv(m){ const long=m.rooms>=11,med=m.rooms>=9;
 return {food:long?16:med?12:8,oil:long?8:med?6:4,bandage:long?4:3,antivenom:long?4:3,
  key:med?2:1,shovel:med?2:1}; }
function applySuggestedProv(){ UI.prov=suggestedProv(MISSIONS.find(x=>x.id===UI.mission));
 const trimOrder=['shovel','key','antivenom','bandage','oil','food'];
 while(provCost()>G.gold){ const k=trimOrder.find(k=>UI.prov[k]>0); if(!k)break; UI.prov[k]--; }
 SFX.click(); render(); }
function provWarnings(m){ const sug=suggestedProv(m),w=[];
 if(UI.prov.oil<sug.oil)w.push('light on lantern oil — darkness is crueller and richer');
 if(UI.prov.food<sug.food)w.push('light on food — hunger will find you');
 if(UI.prov.bandage<2||UI.prov.antivenom<2)w.push('few cures for bleed/blight');
 return w; }
function provCost(){ return Object.entries(UI.prov).reduce((s,[k,v])=>s+PROVISIONS[k].price*v,0); }
/* Count how many of a hero's skills can be used from 1-based rank r (1..4). */
function rankFit(h,rank){ const sks=CLASSES[h.cls].skills;
 const usable=sks.filter(sk=>sk.from.includes(rank)).length,total=sks.length;
 return {usable,total,tone:usable>=3?'good':usable>=2?'warn':'bad'}; }
function renderEmbark(){ const m=MISSIONS.find(x=>x.id===UI.mission);
 const avail=G.roster.filter(h=>!h.resting),free=avail.filter(h=>!UI.party.includes(h.id));
 const cost=provCost(),short=G.gold<cost;
 const strained=UI.party.map(id=>heroById(id)).filter(h=>h&&(h.stress>=70||h.affliction));
 $('#app').innerHTML=`<div class="screen">${topbar()}<div class="content">
  <div class="row"><h2 class="screen-title">Expedition — The Frozen Manor</h2><span class="spacer"></span>
  <button class="ghost" data-act="backToVillage">Back to Village</button></div>
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">1 · Choose the Objective</h3>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(215px,1fr))">
  ${MISSIONS.map(mm=>{const locked=mm.id==='boss'&&!G.bossUnlocked;
   return `<div class="panel mission-card ${UI.mission===mm.id?'picked':''}" ${locked?'style="opacity:.55"':`tabindex="0" role="button" aria-pressed="${UI.mission===mm.id}" data-act="pickMission" data-a1="${mm.id}"`}>
   <h3>${mm.n}</h3><p class="small">${mm.d}</p>
   <p style="margin-top:8px"><span class="gold">Reward ${mm.reward} gold</span> · <span class="small">${mm.rooms} rooms</span></p>
   <p class="small" style="margin-top:2px">Danger <span style="color:${mm.tier===1?'#9fe8b0':mm.tier===2?'#ffd76a':'#ff8a7a'}">${levelPips(mm.tier,3,'Danger')}</span> ${mm.tier===1?'gentle':mm.tier===2?'serious':'severe'} · ${mm.rooms<=8?'short':mm.rooms<=10?'medium':'long'} expedition</p>
   ${locked?'<p class="red small">Locked — complete 3 expeditions first.</p>':''}
   ${mm.id==='boss'&&G.campaignWon?'<p class="tealc small">The Steward is dismissed. Rematch, if you insist.</p>':''}</div>`;}).join('')}</div>
  <h3 class="cz" style="color:var(--gold2);margin:20px 0 8px">2 · Choose Four Heroes <span class="small">(tap a hero to add, tap a rank to remove; back on left → front on right, matching combat)</span></h3>
  <div class="party-slots">${[3,2,1,0].map(i=>{const h=heroById(UI.party[i]),fit=h?rankFit(h,i+1):null;
   return `<div class="panel slot ${h?'filled':''} ${i===0?'front-slot':''}"><span class="rank-label">RANK ${i+1}${i===0?' · FRONT ⚔':i===3?' · BACK':''}</span>
   ${h?`<button class="slot-main" data-act="toggleParty" data-a1="${h.id}" aria-label="Remove ${esc(h.name)} from rank ${i+1}">${portraitHTML(h.cls)}<b style="color:#fff">${esc(h.name)}</b>
    <span class="small">${CLASSES[h.cls].name} · HP ${h.hp}/${maxHp(h)} · Str ${Math.round(h.stress)}</span>
    <span class="rank-fit ${fit.tone}" title="Usable skills from Rank ${i+1}">${fit.usable}/${fit.total} skills usable${fit.tone==='bad'?' ⚠':''}</span>
    <span class="slot-x">tap to remove</span></button>
    <div class="row"><button class="ghost" data-act="moveParty" data-a1="${i}" data-a2="1" aria-label="Move ${esc(h.name)} toward the back" ${i>=UI.party.length-1?'disabled':''}>◀</button>
    <button class="ghost" data-act="moveParty" data-a1="${i}" data-a2="-1" aria-label="Move ${esc(h.name)} toward the front" ${i===0?'disabled':''}>▶</button></div>`
   :'<span class="small">Empty — pick a hero below</span>'}</div>`;}).join('')}</div>
  <div class="grid roster-grid tile-grid" style="margin-top:12px">
  ${free.map(h=>heroCard(h,{cls:'compact',act:'toggleParty',arg:h.id,label:'Add '+h.name+' to the party'})).join('')
    ||`<p class="panel">${avail.length?'Everyone who can march is already in the party.':'No heroes available — recruit at the stagecoach, or wait for resting heroes.'}</p>`}</div>
  ${G.roster.some(h=>h.resting)?`<p class="small" style="margin-top:8px">Resting (unavailable): ${G.roster.filter(h=>h.resting).map(h=>esc(h.name)).join(', ')}</p>`:''}
  <div class="row" style="margin:20px 0 8px"><h3 class="cz" style="color:var(--gold2)">3 · Provisions</h3>
   <button class="ghost" data-act="applySuggestedProv" title="A sensible load-out for this expedition's length">Suggested load-out</button>
   ${provWarnings(m).length?`<span class="small" style="color:#ffd76a">⚠ ${provWarnings(m).join(' · ')}</span>`:''}</div>
  <div class="grid prov-grid">${Object.entries(PROVISIONS).map(([k,p])=>`<div class="panel prov">
   <svg viewBox="0 0 24 24"><path d="${p.p}"/></svg>
   <div class="cz" style="color:#fff">${p.n}</div><p class="small">${p.d}</p>
   <p class="small">${p.price} gold each</p>
   <div class="row" style="justify-content:center;margin-top:6px">
    <button class="ghost" data-act="adjProv" data-a1="${k}" data-a2="-1">−</button><span class="cnt">${UI.prov[k]}</span>
    <button class="ghost" data-act="adjProv" data-a1="${k}" data-a2="1">+</button></div></div>`).join('')}</div>
  <div class="panel embark-bar">
   ${strained.length||short?`<div class="eb-warn">
    ${strained.length?`<p>⚠ ${strained.map(h=>`${esc(h.name.split(' ')[0])} ${Math.round(h.stress)} stress${h.affliction?' ('+h.affliction+')':''}`).join(', ')} — resolve will be tested early. The tavern and abbey exist for a reason.</p>`:''}
    ${short?'<p class="red">⚠ Not enough gold for these provisions. The manor accepts no credit.</p>':''}</div>`:''}
   <div class="row eb-main">
   <span class="eb-sum"><span class="eb-long">Provisions: <b class="gold">${cost}g</b> · <span class="${short?'red':''}">${G.gold}g → ${G.gold-cost}g</span> · Party: <b style="color:#fff">${UI.party.length}/4</b> · <b style="color:#fff">${m.n}</b></span>
   <span class="eb-short"><b class="gold">${cost}g</b> · <span class="${short?'red':''}">${G.gold}g → ${G.gold-cost}g</span> · Party <b style="color:#fff">${UI.party.length}/4</b></span></span>
   <span class="spacer"></span>
   <div class="act"><button class="primary big" ${UI.party.length!==4||short?'disabled':''} data-act="startExpedition">Enter the Manor</button>
   ${needText(UI.party.length!==4?`Choose ${4-UI.party.length} more hero${4-UI.party.length===1?'':'es'}`:'')}</div></div>
  </div>
 </div></div>`; }
function toggleParty(id){ const i=UI.party.indexOf(id);
 if(i>=0)UI.party.splice(i,1); else if(UI.party.length<4)UI.party.push(id);
 else{ toast('The party is full — tap a hero in a rank to send them back.'); return; }
 SFX.click(); render(); }
function moveParty(i,dir){ const j=i+dir; if(j<0||j>=UI.party.length)return;
 [UI.party[i],UI.party[j]]=[UI.party[j],UI.party[i]]; SFX.click(); render(); }
function adjProv(k,d){ UI.prov[k]=clamp(UI.prov[k]+d,0,24); SFX.click(); render(); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({adjProv, applySuggestedProv, embarkAgain, gotoEmbark, moveParty, toggleParty});
