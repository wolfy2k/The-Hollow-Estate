/* The Hollow Estate — Ještěd · js/hub-town.js
   Village buildings: upgrades, Tavern, Abbey, Sanitarium, Supplies (trinkets, heirlooms), graveyard.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const UPGRADES=[
 {id:'smith',img:'place-smith',n:'Blacksmith',d:'Raises weapon & armour upgrade limit (+1 per level).',cost:l=>({crests:3+l*3})},
 {id:'guild',img:'place-guild',n:'Guild Hall',d:'Raises skill training limit (+1 per level).',cost:l=>({busts:3+l*3})},
 {id:'tavern',img:'place-tavern',n:'Tavern',d:`+1 drinking slot per week, drinks −${TUNE.relief.tavern.discount}g.`,cost:l=>({crests:2+l*2})},
 {id:'abbey',img:'place-abbey',n:'Abbey',d:`+1 meditation slot per week, prayers −${TUNE.relief.abbey.discount}g.`,cost:l=>({busts:2+l*2})},
 {id:'coach',img:'place-coach',n:'Stagecoach Network',d:'+2 roster capacity, +1 recruit per week.',cost:l=>({crests:2+l*2,busts:1+l})},
 {id:'sanitarium',img:'place-sanitarium',n:'Sanitarium',
  d:`+1 bed per week, cures −${TUNE.relief.sanitarium.affDiscount}g, flaws −${TUNE.relief.sanitarium.quirkDiscount}g.`,
  cost:l=>({crests:1+l,busts:1+l})}];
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
/** Upgrades of standing buildings that can be bought now (checklist, the "N ready" label on the Guild Hall). */
function upgradesReady(){ const h=villageHouses();
 return UPGRADES.filter(u=>h[u.id]&&G.upgrades[u.id]<3&&canAfford(u.cost(G.upgrades[u.id]))); }
/** Tavern/Abbey price: grows with the furthest camp reached (deeper runs pay more), cut by that building's upgrades. */
function reliefCost(kind){ const r=TUNE.relief[kind],best=(G.path&&G.path.best)||0;
 return Math.max(r.min,Math.round(r.base+r.perCamp*best-r.discount*G.upgrades[kind])); }
/** Sanitarium price for a hero: 'aff' (cure an affliction) or 'quirk' (remove one negative quirk). */
function sanCost(kind,h){ const S=TUNE.relief.sanitarium,u=G.upgrades.sanitarium||0;
 return kind==='aff'?Math.max(S.affMin,S.affBase+S.affPerLevel*h.level-S.affDiscount*u)
  :Math.max(S.quirkMin,S.quirkBase+S.quirkPerLevel*h.level-S.quirkDiscount*u); }
/** Weekly slots (beds) of a relief building and how many are left. */
function reliefSlots(kind){ const n=(kind==='sanitarium'?1:2)+(G.upgrades[kind]||0);
 return {n,left:Math.max(0,n-(G.reliefUsed[kind]||0))}; }
/** Page head of a relief building: its painting, name, slots left and the house rules. */
function reliefHead(kind,title,rules){ const s=reliefSlots(kind);
 return `<div class="panel place-head" style="margin-bottom:14px"><img src="assets/place-${kind}.webp" alt="${title}">
  <div><h3>${title}</h3><p class="small">${kind==='sanitarium'?'Beds':'Slots'} this week: <b>${s.left}/${s.n}</b>.
  ${rules}</p></div></div>`; }
/** One hero row on a relief page; `acts` = its buttons (or a note). */
function reliefRow(h,acts){ return `<div class="panel hero-card">${portraitHTML(h.cls)}
  <div style="flex:1"><div class="hname">${esc(h.name)}</div><div class="hcls">${CLASSES[h.cls].name}</div>${bars(h)}
  <div>${heroTags(h)}</div><div class="row relief-btns" style="margin-top:8px;align-items:flex-start">${acts}</div></div></div>`; }
/** A button plus its visible reason when disabled (or a note when it is available). */
function reliefBtn(label,act,a1,a2,why,note){
 return `<div class="act">${uiBtn({label,act,a1,a2,disabled:!!why})}${needText(why||note||'',why?'':'note')}</div>`; }
const RESTING_NOTE='<span class="small">Resting — sits out the next expedition.</span>';
const byStress=()=>[...G.roster].sort((a,b)=>(a.resting?1:0)-(b.resting?1:0)||b.stress-a.stress);
/** Why a Tavern/Abbey visit is refused now ('' = allowed). */
function reliefWhy(kind,h){ const cost=reliefCost(kind);
 return h.resting?'Resting':h.stress<15?'Stress too low (<15)':kind==='tavern'&&h.tavernUsed?'Already drank this week'
  :!reliefSlots(kind).left?'No slots this week':G.gold<cost?`Need ${cost}g`:''; }
function hubTavern(){ const R=TUNE.relief.tavern,cost=reliefCost('tavern');
 const row=h=>reliefRow(h,h.resting?RESTING_NOTE
  :reliefBtn(`Drink −${R.heal} stress · ${cost}g`,'relief',h.id,'tavern',reliefWhy('tavern',h),'stays ready to march'));
 return reliefHead('tavern','The Tavern',`A quick −${R.heal} stress; the hero stays ready to march. One visit per hero a week.`)
  +`<div class="grid roster-grid">${byStress().map(row).join('')||'<p class="panel">No heroes.</p>'}</div>`; }
function hubAbbey(){ const R=TUNE.relief.abbey,cost=reliefCost('abbey');
 const row=h=>reliefRow(h,h.resting?RESTING_NOTE
  :reliefBtn(`Meditate −${R.heal} stress · ${cost}g`,'relief',h.id,'abbey',reliefWhy('abbey',h),'sits out next expedition'));
 return reliefHead('abbey','The Abbey',`Deep calm: −${R.heal} stress, but the hero sits out the next expedition.`)
  +`<div class="grid roster-grid">${byStress().map(row).join('')||'<p class="panel">No heroes.</p>'}</div>`; }
/** Sanitarium: one button per affliction and per negative quirk; every treatment takes a bed and a week of rest. */
function hubSanitarium(){ const beds=reliefSlots('sanitarium').left,cap=TUNE.relief.sanitarium.affStressCap;
 const why=(c,h)=>h.resting?'Resting':!beds?'No beds this week':G.gold<c?`Need ${c}g`:'';
 const neg=h=>h.quirks.filter(n=>QUIRKS_NEG.some(q=>q.n===n));
 const row=h=>{ const a=sanCost('aff',h),q=sanCost('quirk',h);
  return reliefRow(h,(h.affliction?reliefBtn(`Cure ${h.affliction} · ${a}g`,'treatAffliction',h.id,null,why(a,h),
   `stress down to ${cap} · sits out`):'')
   +neg(h).map(n=>reliefBtn(`Remove ${n} · ${q}g`,'treatQuirk',h.id,n,why(q,h),'sits out')).join('')); };
 const ill=byStress().filter(h=>h.affliction||neg(h).length);
 return reliefHead('sanitarium','The Sanitarium',`Cures afflictions (stress kept up to ${cap}) and removes the flaw you choose.
   Every treatment takes a bed and the hero sits out the next expedition.`)
  +`<div class="grid roster-grid">${ill.map(row).join('')||'<p class="panel">Nobody needs the doctors this week.</p>'}</div>`; }
function relief(id,kind){ const h=heroById(id); if(!h||(kind!=='tavern'&&kind!=='abbey')||reliefWhy(kind,h))return;
 const cost=reliefCost(kind),was=Math.round(h.stress); G.gold-=cost; G.reliefUsed[kind]++;
 h.stress=Math.max(0,h.stress-TUNE.relief[kind].heal);
 if(kind==='tavern')h.tavernUsed=true; else h.resting=true;
 SFX.heal(); save(); popRes('gold'); render();
 const at=kind==='tavern'?'Tavern':'Abbey';
 toast(`−${cost}g · ${h.name.split(' ')[0]} eases at the ${at} (stress ${was} → ${Math.round(h.stress)})`); }
/** Pay for a Sanitarium bed; false if the hero cannot be treated now. */
function sanPay(h,cost){ if(!h||h.resting||!reliefSlots('sanitarium').left||G.gold<cost)return false;
 G.gold-=cost; G.reliefUsed.sanitarium++; h.resting=true; return true; }
function treatAffliction(id){ const h=heroById(id); if(!h||!h.affliction)return; const cost=sanCost('aff',h);
 if(!sanPay(h,cost))return; const aff=h.affliction;
 h.affliction=null; h.stress=Math.min(h.stress,TUNE.relief.sanitarium.affStressCap); SFX.bell(); save(); popRes('gold'); render();
 toast(`−${cost}g · ${h.name.split(' ')[0]} is cured of ${aff}`); }
function treatQuirk(id,quirk){ const h=heroById(id);
 if(!h||!h.quirks.includes(quirk)||!QUIRKS_NEG.some(q=>q.n===quirk))return; const cost=sanCost('quirk',h);
 if(!sanPay(h,cost))return;
 h.quirks=h.quirks.filter(n=>n!==quirk); SFX.heal(); save(); popRes('gold'); render();
 toast(`−${cost}g · ${h.name.split(' ')[0]} is rid of ${quirk}`); }
/** Trinkets on sale this week that are still not owned (one found on the road drops out). */
function shopOffer(){ return (G.shopStock||[]).filter(id=>!G.trinkets.includes(id)&&TRINKETS.some(t=>t.id===id)); }
/* ---- Storehouse: provisions are bought here and packed from G.store on the embark screen ---- */
/** Supply price multiplier: the further the road is known, the dearer the village (TUNE.supplyScale), never above its cap. */
function provMult(){ const S=TUNE.supplyScale; return Math.min(S.cap,1+S.perCamp*((G.path&&G.path.best)||0)); }
function provPrice(k){ return Math.round(PROVISIONS[k].price*provMult()); }
/** How many of a provision can be bought now, up to n: limited by storehouse room and gold. */
function provBuyable(k,n){ const room=storeCap(k)-(G.store[k]||0);
 return Math.max(0,Math.min(n,room,Math.floor(G.gold/provPrice(k)))); }
/** What "Restock" would buy: the usual road pack (TUNE.shop.restock) topped up in order, essentials first, while gold lasts. */
function restockPlan(){ let gold=G.gold; const plan={},want=Object.entries(TUNE.shop.restock);
 for(const [k,w] of want){ const p=provPrice(k),c=Math.max(0,Math.min(w-(G.store[k]||0),Math.floor(gold/p)));
  if(c){ plan[k]=c; gold-=c*p; } }
 return {plan,cost:G.gold-gold,full:want.every(([k,w])=>(G.store[k]||0)>=w)}; }
function buyProv(k,n){ if(!PROVISIONS[k]||!villageHouses().shop)return; const c=provBuyable(k,n==='fill'?Infinity:+n||1);
 if(!c)return; const cost=c*provPrice(k); G.gold-=cost; G.store[k]=(G.store[k]||0)+c;
 SFX.coin(); save(); popRes('gold'); render(); toast(`−${cost}g · +${c} ${PROVISIONS[k].n} in the storehouse`); }
function restockProv(){ if(!villageHouses().shop)return; const r=restockPlan(); if(!r.cost)return;
 Object.entries(r.plan).forEach(([k,c])=>{ G.store[k]=(G.store[k]||0)+c; }); G.gold-=r.cost;
 SFX.coin(); save(); popRes('gold'); render(); toast(`−${r.cost}g · the storehouse is stocked for the road`); }
/** Storehouse block of the Supplies page: restock, freight note and one card per provision. */
function storehouseHTML(){ const mult=provMult(),r=restockPlan(),best=(G.path&&G.path.best)||0;
 const why=r.full?'Already holds the usual road pack':!r.cost?'Not enough gold':'';
 const card=([k,p])=>{ const have=G.store[k]||0,cap=storeCap(k),pr=provPrice(k),fill=provBuyable(k,Infinity);
  const note=have>=cap?'Storehouse full':G.gold<pr?`Need ${pr}g`:fill>1?`Fill: ${fill} for ${fill*pr}g`:'';
  return `<div class="panel prov${k==='flare'?' prov-flare':''}"><svg viewBox="0 0 24 24"><path d="${p.p}"/></svg>
   <div class="cz" style="color:#fff">${p.n}</div><p class="small">${p.d}</p>
   <p class="small"><span class="cnt">${have}</span> / ${cap} in store · ${pr}g each</p>
   <div class="act prov-ctl"><div class="row" style="justify-content:center;flex-wrap:nowrap">
    ${uiBtn({label:'+1',act:'buyProv',a1:k,a2:'1',disabled:!fill,aria:`Buy one ${p.n}, ${pr} gold`})}
    ${uiBtn({label:'Fill',act:'buyProv',a1:k,a2:'fill',disabled:fill<2,aria:`Buy ${fill} ${p.n} for ${fill*pr} gold`})}</div>
    ${needText(note,have<cap&&G.gold>=pr?'note':'')}</div></div>`; };
 return `<div class="row" style="margin:12px 0 8px"><h3 class="cz" style="color:var(--gold2)">Storehouse</h3>
   <div class="act">${uiBtn({label:r.cost&&!r.full?`Restock for the road · ${r.cost}g`:'Restock for the road',
    act:'restockProv',tone:'primary',disabled:!!why})}${needText(why)}</div>
   ${mult>1?`<span class="small" style="color:#7fd4c9">Road freight from camp ${best}: ×${+mult.toFixed(2)} prices</span>`:''}</div>
  <p class="small" style="margin-bottom:8px">Bought here, packed at the Road Gate. What the party brings home comes back to
   the shelves; a party that falls loses its pack.</p>
  <div class="grid prov-grid">${Object.entries(PROVISIONS).map(card).join('')}</div>`; }
/** Supplies page: the storehouse (provisions), this week's trinkets, and gold → heirloom exchange. */
function hubShop(){ const S=TUNE.shop,offer=shopOffer(),poor=c=>G.gold<c?`Need ${c}g`:'';
 const card=id=>{ const t=TRINKETS.find(x=>x.id===id);
  return `<div class="panel"><b style="color:#fff">${t.n}</b><p class="small">${t.d}</p><div class="act block" style="margin-top:8px">
   ${uiBtn({label:`Buy · ${S.trinketPrice}g`,act:'buyShopTrinket',a1:id,disabled:G.gold<S.trinketPrice})}${needText(poor(S.trinketPrice))}
   </div></div>`; };
 const ex=(k,n)=>`<div class="act">${uiBtn({label:`${S.heirloomPrice}g → +1 ${n}`,act:'buyHeirloom',a1:k,
  disabled:G.gold<S.heirloomPrice})}${needText(poor(S.heirloomPrice))}</div>`;
 return `<p class="narrator">“Lamp oil, rope and tinned meat. Whatever the road needs, we have counted it twice.”</p>
  ${storehouseHTML()}
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">Curios under the counter</h3>
  ${offer.length?`<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${offer.map(card).join('')}</div>`
   :`<p class="small">${G.trinkets.length>=TRINKETS.length?'Nothing new — you own every trinket already.'
    :'Nothing new this week. New stock comes after the next expedition.'}</p>`}
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">Heirloom broker</h3>
  <p class="small">Spare gold buys back the family’s heirlooms, the currency of building upgrades.</p>
  <div class="row" style="margin-top:8px">${ex('crests','◆ crest')}${ex('busts','♟ bust')}</div>`; }
function buyShopTrinket(id){ const price=TUNE.shop.trinketPrice,t=TRINKETS.find(x=>x.id===id);
 if(!t||!shopOffer().includes(id)||G.gold<price)return;
 G.gold-=price; G.trinkets.push(id); G.shopStock=(G.shopStock||[]).filter(x=>x!==id);
 SFX.sparkle(); save(); popRes('gold'); render(); toast(`−${price}g · ${t.n} joins the strongbox`); }
function buyHeirloom(kind){ const price=TUNE.shop.heirloomPrice; if((kind!=='crests'&&kind!=='busts')||G.gold<price)return;
 G.gold-=price; G[kind]++; SFX.coin(); save(); popRes('gold',kind); render();
 toast(`−${price}g · +1 ${kind==='crests'?'◆ crest':'♟ bust'}`); }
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
registerFns({buyHeirloom, buyProv, buyShopTrinket, buyUpgrade, relief, restockProv, treatAffliction, treatQuirk});
