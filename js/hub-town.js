/* The Hollow Estate — Ještěd · js/hub-town.js
   Village buildings: upgrades, rest and treatment, graveyard.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const UPGRADES=[
 {id:'smith',img:'place-smith',n:'Blacksmith',d:'Raises weapon & armour upgrade limit (+1 per level).',cost:l=>({crests:3+l*3})},
 {id:'guild',img:'place-guild',n:'Guild Hall',d:'Raises skill training limit (+1 per level).',cost:l=>({busts:3+l*3})},
 {id:'tavern',img:'place-tavern',n:'Tavern',d:`+1 stress-relief slot per week, drinks −${TUNE.relief.tavern.discount}g.`,cost:l=>({crests:2+l*2})},
 {id:'abbey',img:'place-abbey',n:'Abbey',d:`+1 meditation slot per week, prayers −${TUNE.relief.abbey.discount}g.`,cost:l=>({busts:2+l*2})},
 {id:'coach',img:'place-coach',n:'Stagecoach Network',d:'+2 roster capacity, +1 recruit per week.',cost:l=>({crests:2+l*2,busts:1+l})}];
function costStr(c){ return Object.entries(c).map(([k,v])=>v+' '+(k==='crests'?'◆ crests':'♟ busts')).join(' + '); }
function canAfford(c){ return Object.entries(c).every(([k,v])=>G[k]>=v); }
/** One upgrade card (the classic Upgrades tab lists all; the map village shows the one its house owns). */
function upgradeCard(u){ const lvl=G.upgrades[u.id],cost=lvl>=3?null:u.cost(lvl);
 const miss=cost?Object.entries(cost).filter(([k,v])=>G[k]<v).map(([k,v])=>{const n=v-G[k];return `${n} more ${k==='crests'?'crest':'bust'}${n===1?'':'s'}`;}):[];
 return `<div class="panel" ${UI.place===u.n?'style="outline:2px solid var(--amber)"':''}><img class="place-banner" src="assets/${u.img}.webp" alt="${u.n}"><h3>${u.n} <span class="gold">${levelPips(lvl,3)}</span></h3>
  <p class="small">${u.d}</p><div class="act block" style="margin-top:10px">
  ${cost?`<button data-act="buyUpgrade" data-a1="${u.id}" ${canAfford(cost)?'':'disabled'}>Upgrade · ${costStr(cost)}</button>${needText(miss.length?'Need '+miss.join(' and '):'')}`
   :`<button disabled>Fully restored</button>${needText('Max level')}`}
  </div></div>`; }
function hubUpgrades(){ return `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">
 ${UPGRADES.map(upgradeCard).join('')}</div>
 <p class="small" style="margin-top:12px">Crests and busts are heirlooms recovered from the manor’s curios and strongboxes.</p>`; }
function buyUpgrade(id){ const u=UPGRADES.find(x=>x.id===id),lvl=G.upgrades[id]; if(lvl>=3)return;
 const cost=u.cost(lvl); if(!canAfford(cost))return;
 Object.entries(cost).forEach(([k,v])=>G[k]-=v); G.upgrades[id]++; SFX.coin(); save();
 popRes(...Object.keys(cost)); render(); toast(`−${costStr(cost)} · ${u.n} reaches level ${G.upgrades[id]}`); }
/** Tavern/Abbey price: grows with the furthest camp reached (deeper runs pay more), cut by that building's upgrades. */
function reliefCost(kind){ const r=TUNE.relief[kind],best=(G.path&&G.path.best)||0;
 return Math.max(20,Math.round(r.base+r.perCamp*best-r.discount*G.upgrades[kind])); }
function hubRelief(){ const tavSlots=2+G.upgrades.tavern, abbSlots=2+G.upgrades.abbey;
 const tavCost=reliefCost('tavern'), abbCost=reliefCost('abbey');
 const SITS='sits out next expedition';
 // one button + its visible reason (or the rest note when it is available)
 const btn=(label,act,h,a2,why)=>`<div class="act"><button class="${a2==='quirk'?'ghost':''}" data-act="${act}" data-a1="${h.id}"${a2&&a2!=='quirk'?` data-a2="${a2}"`:''} ${why?'disabled':''}>${label}</button>${needText(why||SITS,why?'':'note')}</div>`;
 const spend=(used,slots,cost,h)=>h.stress<15?'Stress too low (<15)':used>=slots?'No slots this week':G.gold<cost?`Need ${cost}g`:'';
 const row=h=>`<div class="panel hero-card">${portraitHTML(h.cls)}
  <div style="flex:1"><div class="hname">${esc(h.name)}</div><div class="hcls">${CLASSES[h.cls].name}</div>${bars(h)}
  <div>${heroTags(h)}</div><div class="row relief-btns" style="margin-top:8px;align-items:flex-start">
   ${h.resting?'<span class="small">Resting — sits out the next expedition.</span>':`
   ${btn(`Tavern −${TUNE.relief.tavern.heal} stress · ${tavCost}g`,'relief',h,'tavern',spend(G.reliefUsed.tavern,tavSlots,tavCost,h))}
   ${btn(`Abbey −${TUNE.relief.abbey.heal} stress · ${abbCost}g`,'relief',h,'abbey',spend(G.reliefUsed.abbey,abbSlots,abbCost,h))}
   ${h.affliction?btn(`Sanitarium: cure ${h.affliction} · 200g`,'treatAffliction',h,null,G.gold<200?'Need 200g':''):''}
   ${h.quirks.some(n=>QUIRKS_NEG.some(q=>q.n===n))?btn('Remove a flaw · 150g','treatQuirk',h,'quirk',G.gold<150?'Need 150g':''):''}`}
  </div></div></div>`;
 const sorted=[...G.roster].sort((a,b)=>(a.resting?1:0)-(b.resting?1:0)||b.stress-a.stress);
 return `<div class="panel" style="margin-bottom:14px"><div class="row" style="align-items:flex-start">
   <img src="assets/place-tavern.webp" alt="The tavern" style="width:92px;height:92px;object-fit:cover;border-radius:8px;border:1px solid var(--gold)">
   <img src="assets/place-abbey.webp" alt="The abbey" style="width:92px;height:92px;object-fit:cover;border-radius:8px;border:1px solid var(--gold)">
   <img src="assets/place-sanitarium.webp" alt="The sanitarium" style="width:92px;height:92px;object-fit:cover;border-radius:8px;border:1px solid var(--gold)">
   <div style="flex:1;min-width:220px"><h3>${UI.place?UI.place+' — ':''}Rest & Treatment</h3>
  <p class="small">Tavern slots this week: ${tavSlots-G.reliefUsed.tavern}/${tavSlots} · Abbey slots: ${abbSlots-G.reliefUsed.abbey}/${abbSlots}.
  Resting heroes sit out the next expedition. Wounds heal fully between expeditions; stress does not. Most stressed first.</p></div></div></div>
  <div class="grid roster-grid">${sorted.map(row).join('')||'<p class="panel">No heroes.</p>'}</div>`; }
function relief(id,kind){ const h=heroById(id);
 const cost=reliefCost(kind);
 if(G.gold<cost)return; const was=Math.round(h.stress); G.gold-=cost; G.reliefUsed[kind]++;
 h.stress=Math.max(0,h.stress-TUNE.relief[kind].heal); h.resting=true; SFX.heal(); save(); popRes('gold'); render();
 toast(`−${cost}g · ${h.name.split(' ')[0]} eases at the ${kind==='tavern'?'Tavern':'Abbey'} (stress ${was} → ${Math.round(h.stress)})`); }
function treatAffliction(id){ const h=heroById(id); if(G.gold<200)return; G.gold-=200; const aff=h.affliction;
 h.affliction=null; h.stress=Math.min(h.stress,40); h.resting=true; SFX.bell(); save(); popRes('gold'); render();
 toast(`−200g · ${h.name.split(' ')[0]} is cured of ${aff}`); }
function treatQuirk(id){ const h=heroById(id); if(G.gold<150)return;
 const neg=h.quirks.find(n=>QUIRKS_NEG.some(q=>q.n===n)); if(!neg)return;
 G.gold-=150; h.quirks=h.quirks.filter(n=>n!==neg); h.resting=true; SFX.heal(); save(); popRes('gold'); render();
 toast(`−150g · ${h.name.split(' ')[0]} is rid of ${neg}`); }
function hubGraveyard(){ if(!G.graveyard.length)return `<div class="panel" style="text-align:center;padding:26px">
  <img class="place-banner" style="height:210px" src="assets/place-graveyard.webp" alt="The churchyard">
  <h3>The Churchyard</h3><p class="narrator">“Empty graves, patiently waiting. The sexton has dug ahead.”</p></div>`;
 const epitaphs=['The lantern is lit for them still.','Snow covers all debts.','They held the line. The line remembers.','Gone to keep the house company.','No bell tolls louder than memory.'];
 return `<div class="panel grave-head"><img class="place-banner" style="height:170px" src="assets/place-graveyard.webp" alt="The churchyard">
  <h3>The Churchyard</h3><p class="narrator">“${G.graveyard.length} name${G.graveyard.length===1?'':'s'} in cold stone. Read them slowly; the manor does.”</p></div>
  <div class="grid roster-grid">${G.graveyard.map((d,i)=>`<div class="panel grave-card">
  <div class="cross">†</div>
  ${portraitHTML(d.cls,'grave','filter:grayscale(1) brightness(.72);margin:6px auto 0')}
  <div class="hname" style="margin-top:8px">${esc(d.name)}</div>
  <div class="hcls"><span class="class-ico">${CLASS_ICON[d.cls]||''}</span>${CLASSES[d.cls].name} · Resolve ${d.level}</div>
  <p class="small">Fell in week ${d.week}. ${esc(d.cause||'The manor keeps its own counsel.')}</p>
  <p class="epitaph">“${epitaphs[i%epitaphs.length]}”</p></div>`).join('')}</div>`; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({buyUpgrade, relief, treatAffliction, treatQuirk});
