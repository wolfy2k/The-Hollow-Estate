/* The Hollow Estate · js/hub-town.js
   Rules of the village houses: upgrades, Tavern / Abbey / Sanitarium relief, the Supplies storehouse, trinkets, heirlooms.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Price of level l+1 of an open-ended upgrade: the table, then the table's last step again and again (only without a gear cap). */
const openCost=(l,t)=>{ const n=t.length-1; return l<=n?t[l]:t[n]+(l-n)*(t[n]-t[n-1]); };
/** Highest level of a house upgrade: the others stop at 3; the Blacksmith and Guild Hall (`open`) go on until their limit
 *  (2 + level) reaches TUNE.shop.gearCap, or never end when no cap is set. */
const upMax=u=>u.open?(TUNE.shop.gearCap>0?Math.max(0,TUNE.shop.gearCap-2):Infinity):3;
// the last levels are dear on purpose (owner 2026-12-22): the village is finished in the last quarter of a campaign, docs/DESIGN-ECONOMY.md
// d = what every level gives; next(l) = what buying level l+1 gives, with its real number (shown instead of d)
const UPGRADES=[
 {id:'smith',img:'place-smith',n:Tx('Blacksmith'),d:
   Tx('Raises the weapon & armour limit by 1.'),next:l=>Tx('weapon & armour up to +{n}.',{n:l+3}),open:1,
  cost:l=>({crests:openCost(l,[4,8,13,26,43])})},
 {id:'guild',img:'place-guild',n:Tx('Guild Hall'),d:
   Tx('Raises the skill training limit by 1.'),next:l=>Tx('skill training up to +{n}.',{n:l+3}),open:1,
  cost:l=>({busts:openCost(l,[4,9,13,26,41])})},
 {id:'tavern',img:'place-tavern',n:Tx('Tavern'),d:
   Tx('+1 drinking slot per week, cheaper drinks.'),
  next:()=>Tx('+1 drinking slot per week, each drink {n}g cheaper.',{n:reliefCut(TUNE.relief.tavern.discount)}),cost:l=>({crests:[3,6,21][l]})},
 {id:'abbey',img:'place-abbey',n:Tx('Abbey'),d:
   Tx('+1 meditation slot per week, cheaper meditation.'),
  next:()=>Tx('+1 meditation slot per week, each meditation {n}g cheaper.',{n:reliefCut(TUNE.relief.abbey.discount)}),cost:l=>({busts:[3,6,22][l]})},
 {id:'coach',img:'place-coach',n:Tx('Stagecoach'),d:
   Tx('+2 roster capacity, +1 recruit per week, more seasoned recruits.'),
  next:l=>Tx('+2 roster capacity, +1 recruit per week, recruits up to Level {n} '
    +'(once your best hero is above it).',
   {n:TUNE.shop.recruitMaxLevel[l+1]+1}),cost:l=>({crests:[3,6,21][l],busts:[1,3,9][l]})},
 {id:'sanitarium',img:'place-sanitarium',n:Tx('Sanitarium'),
  d:Tx('+1 bed per week, cheaper treatments.'),
  next:()=>{ const S=TUNE.relief.sanitarium; return Tx('+1 bed per week, each cure {n}g cheaper, each quirk removed {m}g cheaper.',
   {n:reliefCut(S.affDiscount),m:reliefCut(S.quirkDiscount)}); },
  cost:l=>({crests:[1,3,22][l],busts:[1,3,22][l]})}];
/** House levels as players see them: a new house is level 1 (G.upgrades counts from 0). */
const shownHouseLevel=id=>(G.upgrades[id]||0)+1;
/** A price in words; with the `full` one beside a lower one, each part that has come down shows both. */
function costStr(c,full=c){ return Object.entries(c)
 .map(([k,v])=>k==='gold'?wasNow(gFmt(full[k]),gFmt(v)):wasNow(full[k],v)+' '
  +(k==='crests'?`◆ ${Txn(v,'crest','crests')}`:`♟ ${Txn(v,'bust','busts')}`)).join(' + '); }
function canAfford(c){ return Object.entries(c).every(([k,v])=>G[k]>=v); }
/** Price of a house's next level now (the master carpenter's advice counts, js/village-visit.js). */
function upCost(u,cut){ const c=u.cost(G.upgrades[u.id]),out=/** @type {Record<string,number>} */({});
 for(const k in c)out[k]=jobPrice(c[k],k==='gold',cut); return out; }
/** Pay for the next level of a standing house: the builders finish it when the week turns; until then the house serves as it is. */
function buyUpgrade(id){ const u=UPGRADES.find(x=>x.id===id),lvl=G.upgrades[id];
 if(lvl>=upMax(u)||!villageHouses()[id]||villageBusyWhy())return;
 const cost=upCost(u); if(!canAfford(cost))return;
 Object.entries(cost).forEach(([k,v])=>G[k]-=v); villageJobStart({id,up:true}); SFX.coin(); save();
 popRes(...Object.keys(cost)); const now=villageDoneNow(); closeModal(); render(); if(now)villageHouseView(id); else villageJobShow(id);
 toast(now||`−${costStr(cost).replace(' + ',', −')} · ${Tx('The builders start on the {house}: Level {x} next week',
  {house:vBuildOf(id).n,x:shownHouseLevel(id)+1})}`); }
/** Upgrades of standing buildings that can be bought now (Notice Board, the ◆ mark on each house label).
    None while the builders are busy. */
function upgradesReady(){ if(villageBusyWhy())return []; const h=villageHouses();
 return UPGRADES.filter(u=>h[u.id]&&G.upgrades[u.id]<upMax(u)&&canAfford(upCost(u))); }
/** Would sending `h` to rest leave too few ready heroes for a party of four, even with volunteers (seatVolunteer) in every free place? */
function restLeavesShort(h){ if(!heroReady(h))return false;
 const ready=G.roster.filter(heroReady).length-1,room=coachStands()?Math.max(0,rosterCap()-G.roster.length):0;
 return ready+room<4; }
const SHORT_WHY=Tx('Needs four ready heroes to march'),WORK_AWAY=Tx('At work: call them home first');
/** Where a resting hero is, in words, by h.restAt (old saves do not know: plain "Resting"). */
const REST_AT=/** @type {Record<string,string>} */({abbey:Tx('At the Abbey'),sanitarium:Tx('At the Sanitarium'),
 chase:Tx('Resting after the chase'),grave:Tx('Back from the dead, resting')});
const restWord=h=>REST_AT[h.restAt||'']||Tx('Resting');
/** The tag of a hero who is away resting, like workTag. */
const restTag=h=>`<span class="tag">☾ ${restWord(h)}</span>`;
/** Send a hero to rest until the week turns (passWeek); the place shows on its map label, its page and every hero list. */
function restStart(h,at){ h.resting=true; h.restAt=at; }
/** Who rests in this house now. */
const restingAt=house=>G.roster.filter(h=>h.resting&&h.restAt===house);
/** Heroes the Tavern or Abbey can serve right now (slot free, gold enough);
    the Abbey only counts the strained ones (TUNE.stress.strained). */
function reliefCan(kind){ return villageHouses()[kind]&&reliefSlots(kind).left
 ?G.roster.filter(h=>!reliefWhy(kind,h)&&(kind==='tavern'||h.stress>=TUNE.stress.strained)):[]; }
/** Heroes the Sanitarium can rid of a bad quirk right now (bed free, gold enough). */
function quirkCan(){ const neg=h=>h.quirks.some(k=>byKey(QUIRKS_NEG,k));
 return villageHouses().sanitarium&&reliefSlots('sanitarium').left
  ?G.roster.filter(h=>heroReady(h)&&neg(h)&&G.gold>=sanCost('quirk',h)&&!restLeavesShort(h)):[]; }
/** Hero upgrades sold by a house: the Blacksmith (weapon, armour) or the Guild Hall (skill). */
const FORGE_KEYS=/** @type {Record<string,string[]>} */({smith:['weapon','armor'],guild:['skill']});
/** Heroes who can buy a Blacksmith or Guild Hall upgrade right now. */
function forgeCan(b){ const keys=FORGE_KEYS[b]||[]; return G.roster.filter(h=>keys.some(k=>!heroUpWhy(h,k))); }
/** Heroes the Sanitarium can cure of an affliction right now (built, bed free, gold enough, not resting). */
function cureCan(){ return villageHouses().sanitarium&&reliefSlots('sanitarium').left
 ?G.roster.filter(h=>h.affliction&&heroReady(h)&&G.gold>=sanCost('aff',h)&&!restLeavesShort(h)):[]; }
/** Low provisions (TUNE.shop.low) that can be topped up now: Supplies standing, room and gold for at least one. */
function storeRestockable(){ return villageHouses().shop
 ?Object.entries(TUNE.shop.low).filter(([k,n])=>(G.store[k]||0)<n&&provBuyable(k,1)>0).map(([k])=>k):[]; }
/** Is the storehouse below its warning level (TUNE.shop.low)? */
function storeLow(){ return Object.entries(TUNE.shop.low).some(([k,n])=>(G.store[k]||0)<n); }
/** Tavern/Abbey price for a hero: grows with the hero's level (a fresh recruit is cheap, a veteran dear), cut by upgrades. */
function reliefCost(kind,h){ const r=TUNE.relief[kind];
 return Math.round(Math.max(r.min,r.base+r.perLevel*h.level-r.discount*G.upgrades[kind])*reliefMult()*visitCheap()); }
/** Relief price multiplier: like provMult, the further the road is known the dearer the village's care (TUNE.reliefScale). */
function reliefMult(){ const S=TUNE.reliefScale; return Math.min(S.cap,1+S.perCamp*((G.path&&G.path.best)||0)); }
/** What `discount` off a care price saves the player now, at today's prices. */
const reliefCut=discount=>Math.round(discount*reliefMult());
/** Sanitarium price for a hero: 'aff' (cure an affliction) or 'quirk' (remove one negative quirk). */
function sanCost(kind,h){ const S=TUNE.relief.sanitarium,u=G.upgrades.sanitarium||0;
 return Math.round((kind==='aff'?Math.max(S.affMin,S.affBase+S.affPerLevel*h.level-S.affDiscount*u)
  :Math.max(S.quirkMin,S.quirkBase+S.quirkPerLevel*h.level-S.quirkDiscount*u))*reliefMult()*visitCheap()); }
/** Weekly slots (beds) of a relief building and how many are left. */
function reliefSlots(kind){ const n=(kind==='sanitarium'?1:2)+(G.upgrades[kind]||0);
 return {n,left:Math.max(0,n-(G.reliefUsed[kind]||0))}; }
/** Why a Tavern/Abbey visit is refused now ('' = allowed). */
function reliefWhy(kind,h){ const cost=reliefCost(kind,h);
 return h.resting?restWord(h):kind==='abbey'&&h.work?WORK_AWAY:h.stress<15?Tx('Stress too low (<15)'):kind==='tavern'&&h.tavernUsed?
   Tx('Already drank this week')
  :!reliefSlots(kind).left?Tx('No slots this week'):kind==='abbey'&&restLeavesShort(h)?SHORT_WHY:goldShort(cost); }
function relief(id,kind){ const h=heroById(id); if(!h||(kind!=='tavern'&&kind!=='abbey')||reliefWhy(kind,h))return;
 const cost=reliefCost(kind,h),was=Math.round(h.stress); G.gold-=cost; G.reliefUsed[kind]++;
 h.stress=Math.max(0,h.stress-TUNE.relief[kind].heal);
 if(kind==='tavern')h.tavernUsed=true; else restStart(h,'abbey');
 SFX.heal(); save(); popRes('gold'); render();
 const at=kind==='tavern'?Tx('Tavern'):Tx('Abbey');
 toast(`−${gFmt(cost)} · ${Tx('{h} eases at the {at} (stress {was} → {x})',{...heroT(h),at,was,x:Math.round(h.stress)})}`); }
/** Pay for a Sanitarium bed; false if the hero cannot be treated now. */
function sanPay(h,cost){ if(!h||!heroReady(h)||!reliefSlots('sanitarium').left||G.gold<cost||restLeavesShort(h))return false;
 G.gold-=cost; G.reliefUsed.sanitarium++; restStart(h,'sanitarium'); return true; }
function treatAffliction(id){ const h=heroById(id); if(!h||!h.affliction)return; const cost=sanCost('aff',h);
 if(!sanPay(h,cost))return; const aff=h.affliction;
 h.affliction=null; h.stress=Math.min(h.stress,TUNE.relief.sanitarium.affStressCap); SFX.bell(); save(); popRes('gold'); render();
 toast(`−${gFmt(cost)} · ${Tx('{h} is cured of {moodName}',{...heroT(h),moodName:moodName(aff)})}`); }
function treatQuirk(id,quirk){ const h=heroById(id);
 if(!h||!h.quirks.includes(quirk)||!byKey(QUIRKS_NEG,quirk))return; const cost=sanCost('quirk',h);
 if(!sanPay(h,cost))return;
 keepWounds(h,()=>{ h.quirks=h.quirks.filter(n=>n!==quirk); }); SFX.heal(); save(); popRes('gold'); render();
 toast(`−${gFmt(cost)} · ${Tx('{h} is rid of {quirkName}',{...heroT(h),quirkName:quirkName(quirk)})}`); }
/** Trinkets on sale this week that are still not owned (one found on the road drops out). */
function shopOffer(){ return (G.shopStock||[]).filter(id=>!G.trinkets.includes(id)&&TRINKETS.some(t=>t.id===id)); }
/* ---- Storehouse: provisions are bought here and packed from G.store on the embark screen ---- */
/** Supply price multiplier: the further the road is known, the dearer the village (TUNE.supplyScale), never above its cap. */
function provMult(){ const S=TUNE.supplyScale; return Math.min(S.cap,1+S.perCamp*((G.path&&G.path.best)||0)); }
/** The name of a provision beside a number that stands apart from it ("2 | Skeleton Keys"). */
const provWord=(k,n)=>k==='food'?Txn(n,'Ration','Rations'):k==='bandage'?Txn(n,'Bandage','Bandages')
 :k==='key'?Txn(n,'Skeleton Key','Skeleton Keys'):k==='shovel'?Txn(n,'Shovel','Shovels')
 :k==='flare'?Txn(n,'Signal Flare','Signal Flares'):PROVISIONS[k].n;
/** So many of one kind of supplies, in words: "1 Bandage", "2 Shovels". */
function provCount(k,n){ return k==='food'?Txn(n,'{n} Ration','{n} Rations'):k==='bandage'?Txn(n,'{n} Bandage','{n} Bandages')
 :k==='key'?Txn(n,'{n} Skeleton Key','{n} Skeleton Keys'):k==='shovel'?Txn(n,'{n} Shovel','{n} Shovels')
 :k==='flare'?Txn(n,'{n} Signal Flare','{n} Signal Flares'):k==='antivenom'?Tx('{n} Antivenom',{n}):Tx('{n} Lantern Oil',{n}); }
function provPrice(k){ return Math.round(PROVISIONS[k].price*provMult()*visitCheap()); }
/** How many of a provision can be bought now, up to n: limited by storehouse room and gold. */
function provBuyable(k,n){ const room=storeCap(k)-(G.store[k]||0);
 return Math.max(0,Math.min(n,room,Math.floor(G.gold/provPrice(k)))); }
/** What the player's own packs (keepPack) need on the shelves: of each thing the most any one of them takes; null = none of their own. */
function ownStock(){ const packs=Object.values(G.packs||{}).filter(Boolean),out={}; if(!packs.length)return null;
 for(const k in TUNE.shop.restock)out[k]=0; // the same order: essentials first
 for(const p of packs)for(const k in PROVISIONS)out[k]=Math.max(out[k]||0,p[k]||0);
 return out; }
/** What "Restock" would buy: the usual pack (TUNE.shop.restock), or the player's own ones, topped up in order, essentials first, while gold
 *  lasts. */
function restockPlan(own=false){ let gold=G.gold; const plan={},goal=own&&ownStock()||TUNE.shop.restock,want=Object.entries(goal);
 for(const [k,w] of want){ const p=provPrice(k),c=Math.max(0,Math.min(w-(G.store[k]||0),Math.floor(gold/p)));
  if(c){ plan[k]=c; gold-=c*p; } }
 const has=(k,w)=>(G.store[k]||0)+(plan[k]||0)>=w; // the flare is a luxury: a pack that lacks only that still counts as stocked
 return {plan,cost:G.gold-gold,full:want.every(([k,w])=>(G.store[k]||0)>=w),
  enough:want.every(([k,w])=>k==='flare'||has(k,w)),
  flare:has('flare',goal.flare||0)}; }
function buyProv(k,n){ if(!PROVISIONS[k]||!villageHouses().shop)return; const c=provBuyable(k,n==='fill'?Infinity:+n||1);
 if(!c)return; const cost=c*provPrice(k); G.gold-=cost; G.store[k]=(G.store[k]||0)+c;
 SFX.coin(); save(); popRes('gold'); render(); toast(`−${gFmt(cost)} · ${Tx('+{x} in the Supplies house',{x:provCount(k,c)})}`); }
/** which: 'own' = for the player's own packs, else the usual one. */
function restockProv(which=''){ if(!villageHouses().shop)return; const own=which==='own',r=restockPlan(own); if(!r.cost)return;
 Object.entries(r.plan).forEach(([k,c])=>{ G.store[k]=(G.store[k]||0)+c; }); G.gold-=r.cost;
 SFX.coin(); save(); popRes('gold'); render(); 
 const got=Object.entries(r.plan).map(([k,c])=>provCount(k,c)).join(', ');
 toast(`−${gFmt(r.cost)} · ${!r.enough?own?Tx('Bought {x}: still less than your own packs need',{x:got})
   :Tx('Bought {x}: still less than the usual pack',{x:got})
  :r.flare?Tx('The Supplies house is stocked for the road'):Tx('Stocked for the road, but for a Signal Flare')}`); }
function buyShopTrinket(id){ const price=TUNE.shop.trinketPrice,t=TRINKETS.find(x=>x.id===id);
 if(!t||!shopOffer().includes(id)||G.gold<price)return;
 G.gold-=price; G.trinkets.push(id); G.shopStock=(G.shopStock||[]).filter(x=>x!==id);
 SFX.sparkle(); save(); popRes('gold'); render(); toast(`−${gFmt(price)} · ${Tx('{target} is yours; a hero can wear it',{target:t.n})}`); }
function buyHeirloom(kind){ const price=TUNE.shop.heirloomPrice; if((kind!=='crests'&&kind!=='busts')||G.gold<price)return;
 G.gold-=price; G[kind]++; SFX.coin(); save(); popRes('gold',kind); render();
 toast(`−${gFmt(price)} · +1 ${kind==='crests'?`◆ ${Tx('crest')}`:`♟ ${Tx('bust')}`}`); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({buyHeirloom, buyProv, buyShopTrinket, buyUpgrade, relief, restockProv, treatAffliction, treatQuirk});
