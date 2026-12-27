/* The Hollow Estate · js/village-pages.js
   The house pages opened from the map village: shared pieces (fact chips, hero rows, the upgrade bar) and one page per house.
   The rules they call (relief, treatments, hero upgrades, recruiting, the storehouse) stay in hub-town.js / hub-roster.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- shared pieces ---- */
/** A row of fact chips under the page header; a chip is a string or {t, warn}. */
function pgChips(list){ return !list.some(Boolean)?'':`<div class="pg-chips">${list.filter(Boolean).map(c=>typeof c==='string'
 ?`<span class="pg-chip">${c}</span>`
 :`<span class="pg-chip${c.warn?' warn':''}">${
  c.tip?`<span class="tell" ${tellAttrs(c.tip)}>${c.t}</span>`:c.t}</span>`).join('')}</div>`; }
/** One line that says, once for the whole page, why its buttons are off ('' = nothing). */
function pgWhy(text){ return text?`<p class="small pg-why">${text}</p>`:''; }
/** The page's list of rows, or a quiet line when it is empty. */
function pgList(rows,empty){ return rows.length?`<div class="pg-list">${rows.join('')}</div>`:`<p class="small pg-empty">${empty}</p>`; }
/** Who a row is about: small portrait, name, class and level. */
function pgWho(h,grey){ return `<div class="pg-who">${portraitHTML(h.cls,'pg-pt',grey?'filter:grayscale(1) brightness(.72)':'')}
 <div><b>${esc(h.name)}</b><span class="small">${CLASSES[h.cls].name} · ${Tx('Level {level}',{level:shownLevel(h)})}</span></div></div>`; }
/** One hero row: who | what matters here | the action(s). `off` dims a hero this house cannot help now. */
function pgRow(h,mid,acts,off){ return `<div class="pg-row${off?' pg-off':''}">${pgWho(h)}<div class="pg-mid">${mid}</div>
 <div class="pg-acts">${acts}</div></div>`; }
/** A disabled action with its one-word reason under it (a hero the house cannot help now). */
function pgOffBtn(label,why){ return `<div class="act">${uiBtn({size:'sm',label,disabled:true})}${needText(why)}</div>`; }
/** A small stress bar with the number, and where an action would take it (`deal`: a visitor's, in colour, see fromTo). */
function pgStress(h,after,deal=false,say=''){ const s=Math.round(h.stress);
 return `<div class="pg-stat"><span class="pg-bar stress${s>=100?' hot':''}"><i style="width:${clamp(s/2,0,100)}%"></i></span>
  <span class="small${say?' tell':''}"${say?' '+tellAttrs(say,Tx('Stress')):''}>${
   Tx('Stress {x}',{x:after!=null&&deal?fromTo(s,Math.round(after),after>s)
   :`<b>${s}</b>${after!=null?` → ${Math.round(after)}`:''}`})}</span></div>`; }
/** Where crests and busts come from, for a house that needs more of them. */
const HEIRLOOM_SAY=Tx('Crests and busts come from quests, curios, stashes, Hard foes and each new camp you reach on the road. '
 +'Supplies sells them too');
/** The house's own upgrade on one bar under the facts of its page, above the heroes (the ◆ on the map leads to it): its price, or while
 *  the builders are on it, what comes next week. */
function pgUpgrade(u){ const job=villageJobAt(u.id),lvl=G.upgrades[u.id],cost=lvl>=upMax(u)?null:upCost(u,job?!!job.cut:undefined);
 const busy=villageBusyWhy();
 const miss=cost?Object.entries(cost).filter(([k,v])=>G[k]<v).map(([k,v])=>{ const n=v-G[k];
  return k==='crests'?Txn(n,'{n} more crest','{n} more crests'):Txn(n,'{n} more bust','{n} more busts'); }):[];
 return `<div class="pg-up"><div class="pg-up-txt"><b>${u.n} ${levelBars(lvl+1,1+(isFinite(upMax(u))?upMax(u):Math.max(3,lvl+1)))}</b>
   <span class="small">${
    cost?`${job?Tx('The builders are at work. Next week:'):Tx('Next level:')} ${u.next?u.next(lvl):u.d}`:Tx('Fully restored.')}</span>${
    cost&&!busy?visitNoteHTML('build')||` <span class="small">${BUILDERS_RULE}</span>`:''}</div>
  <div class="act">${job?uiBtn({size:'sm',label:Tx('Stop the work'),act:'villageJobStop'})+needText(villageBackText(villageJob()))
   :cost?uiBtn({size:'sm',label:`${Tx('Upgrade')} · ${costStr(cost,upCost(u,false))}`,
    act:'buyUpgrade',a1:u.id,disabled:!!busy||!canAfford(cost)})
   +needText(busy||(miss.length?`<span class="tell" ${tellAttrs(HEIRLOOM_SAY)}>${
    Tx('Need {x}',{x:listAnd(miss)})}</span>`:''))
   :uiBtn({size:'sm',label:Tx('Max level'),disabled:true})}</div></div>`; }
/** Heroes in page order: those the house can help first (most stressed first), then the others. */
const pgOrder=(hs,ok)=>[...hs].sort((a,b)=>(ok(b)?1:0)-(ok(a)?1:0)||b.stress-a.stress);
/** The heroes this house has nothing to do for, as one line that opens on a tap (UI.pgIdle = the house whose line is open). */
function pgIdle(house,text,rows){ if(!rows.length)return ''; const open=UI.pgIdle===house;
 return `<div class="pg-idle"><span class="small">${text}</span>${
  uiBtn({size:'sm',label:open?Tx('Hide'):Tx('Show'),act:'pgIdleToggle',a1:house,tone:'quiet',
   attrs:`aria-expanded="${open}"`})}</div>${open?pgList(rows,''):''}`; }
/** A hero this house already takes care of: a row like the others, first in the list, tinted, with what happens (`tag`) in place of
    the button. Blue = away and cannot march; `had` (amber) = served and still free to go. `sub` = a line under it, `btn` = a button. */
function pgHereRow(h,mid,tag,{sub='',btn='',had=false}={}){
 return `<div class="pg-row pg-here${had?' had':''}">${pgWho(h)}<div class="pg-mid">${mid}</div>
 <div class="pg-acts"><span class="pg-here-tag"><b>${tag}</b>${sub?`<span class="small">${sub}</span>`:''}</span>${btn}</div></div>`; }
/** Who rests in this house until the week turns. */
const pgRestRow=h=>pgHereRow(h,pgStress(h)+pgAffNote(h),`☾ ${Tx('Resting here')}`,{sub:Tx('Back next week')});
/** Who had this week's drink at the Tavern: it keeps nobody, so where they are now is said under it. */
const pgDrankRow=h=>pgHereRow(h,pgStress(h)+pgAffNote(h),`✓ ${Tx('Had a drink')}`,{had:true,
 sub:h.resting?restWord(h):h.work?Tx('At the {workName}',{workName:workName(h.work)}):Tx('Ready to march')});
function pgIdleToggle(house){ SFX.click(); UI.pgIdle=UI.pgIdle===house?null:house; villageRefreshModal(); }
/* ---- Tavern & Abbey: stress relief ---- */
/** Why a hero is not served here ('' = can be): resting, calm, or (Tavern) already drank this week. */
function pgReliefWhy(kind,h){ return h.resting?restWord(h):kind==='abbey'&&h.work?WORK_AWAY:h.stress<15?Tx('Under 15 stress')
  :kind==='tavern'&&h.tavernUsed?Tx('Drank this week')
  :kind==='abbey'&&restLeavesShort(h)?SHORT_WHY:''; }
/** What the Tavern and Abbey cannot mend: the affliction of a hero, and who can ('' = none). */
const pgAffNote=h=>h.affliction?`<span class="pg-prob"><span class="tag aff">${moodName(h.affliction)}</span><span class="small">${
 Tx('This eases stress only; the Sanitarium cures the affliction.')}</span></span>`:'';
/** Tavern or Abbey page: every hero with stress to ease, now → after; those it serves this week come first (pgHereRow),
    those it cannot help are dimmed with the reason, the calm ones are one line at the end. */
function pageRelief(kind,up){ const R=TUNE.relief[kind],s=reliefSlots(kind),tav=kind==='tavern',price=h=>reliefCost(kind,h);
 const need=G.roster.filter(h=>!pgReliefWhy(kind,h)),verb=tav?Tx('Drink'):Tx('Meditate');
 const here=tav?G.roster.filter(h=>h.tavernUsed):restingAt(kind),others=G.roster.filter(h=>!here.includes(h));
 const calm=others.filter(h=>h.stress<15),rest=others.filter(h=>h.stress>=15);
 const why=!need.length?here.length?Tx('Nobody else needs it now.'):Tx('Nobody needs it now.')
  :!s.left?Tx('No slots left this week. They are free again next week.'):'';
 const row=h=>{ const no=pgReliefWhy(kind,h),cost=price(h),label=`${verb} · ${cost}g`,poor=!why&&G.gold<cost;
  return pgRow(h,pgStress(h,no?null:Math.max(0,h.stress-R.heal))+pgAffNote(h),no?pgOffBtn(label,no)
   :uiBtn({size:'sm',label,act:'relief',a1:h.id,a2:kind,disabled:!!why||poor,
    aria:tav?Tx('A drink for {h}, {cost} gold',{...heroTF(h),cost})
    :Tx('Meditation for {h}, {cost} gold',{...heroTF(h),cost})})+pgPoor(!!why,cost),!!no); };
 return pgChips([Tx('{left}/{s} slots left this week',{left:s.left,s:s.n}),Tx('−{heal} stress',{heal:R.heal}),
   tav?Tx('Once a week per hero'):{t:Tx('Hero rests until next week'),warn:1}])
  +up+pgWhy(why)+(here.length||rest.length||!calm.length?pgList(
   [...here.map(tav?pgDrankRow:pgRestRow),...pgOrder(rest,h=>!pgReliefWhy(kind,h)).map(row)],
   Tx('No heroes. The stagecoach brings more.')):'')
  +pgIdle(kind,Txn(calm.length,'{n} hero is calm (under 15 stress)','{n} heroes are calm (under 15 stress)'),calm.map(row)); }
/* ---- Sanitarium: afflictions and flaws ---- */
/** "Need Ng more" under a button that is off only for lack of gold (not for a full house or a resting hero). */
const pgPoor=(off,price)=>!off&&G.gold<price?needText(Tx('Need {x}g more',{x:price-G.gold})):'';
/** One treatable problem: its tag, what it does, and the button. `say`: what the tag tells on a tap, if `what` does not. */
function pgProblem(tag,cls,what,btn,say=''){ return `<div class="pg-prob">${tellTagHTML(cls,tag,say)}
 <span class="small">${what}</span>${btn}</div>`; }
/** Sanitarium page: every hero; each affliction and bad quirk on its own line with its price. Healthy heroes and those resting
    elsewhere are dimmed; its own patients come first. */
function pageSanitarium(up){ const s=reliefSlots('sanitarium'),cap=TUNE.relief.sanitarium.affStressCap;
 const neg=h=>h.quirks.filter(k=>byKey(QUIRKS_NEG,k)),sick=h=>!!(h.affliction||neg(h).length),ok=h=>heroReady(h)&&sick(h);
 const ill=G.roster.filter(ok),cheap=Math.min(...ill.map(h=>h.affliction?sanCost('aff',h):sanCost('quirk',h)));
 const here=restingAt('sanitarium'),others=G.roster.filter(h=>!here.includes(h));
 const why=!ill.length?here.length?Tx('Nobody else needs the doctors now.'):Tx('Nobody needs the doctors now.')
  :!s.left?Tx('No beds left this week. They are free again next week.')
  :G.gold<cheap?Tx('The cheapest treatment costs {cheap}g; you have {gold}g.',{cheap,gold:G.gold}):'';
 const row=h=>{ const a=sanCost('aff',h),q=sanCost('quirk',h),short=restLeavesShort(h),
  off=!s.left||!heroReady(h)||short;
  const probs=(h.affliction?pgProblem(moodName(h.affliction),'aff',`${Tx('affliction')} · ${Tx('stress capped at {cap}',{cap})}`,
   uiBtn({size:'sm',label:`${Tx('Cure')} · ${a}g`,act:'treatAffliction',a1:h.id,disabled:off||G.gold<a})+pgPoor(off,a),
   (byKey(AFFLICTIONS,h.affliction)||{d:''}).d):'')
   +neg(h).map(n=>pgProblem(quirkName(n),'neg',(quirkObj(n)||{d:''}).d,
    uiBtn({size:'sm',label:`${Tx('Remove')} · ${q}g`,act:'treatQuirk',a1:h.id,a2:n,disabled:off||G.gold<q})+pgPoor(off,q))).join('');
  const note=h.work?`<span class="small">${WORK_AWAY}.</span>`
   :h.resting?`<span class="small">${Tx('{x}: back next week.',{x:restWord(h)})}</span>`
   :!sick(h)?`<span class="small">${Tx('No affliction or bad quirk to treat.')}</span>`
   :short?`<span class="small">${Tx('{why}: treatment would leave the party short.',{why:SHORT_WHY})}</span>`
   :!s.left?`<span class="small">${Tx('No beds left this week.')}</span>`:'';
  return `<div class="pg-row pg-row-wide${ok(h)?'':' pg-off'}">${pgWho(h)}<div class="pg-mid">${pgStress(h)}${probs}${note}</div></div>`; };
 const well=others.filter(h=>!sick(h)),rest=others.filter(sick);
 return pgChips([Tx('{left}/{s} beds left this week',{left:s.left,s:s.n}),{t:Tx('Every treatment: rests until next week'),warn:1}])
  +up+pgWhy(why)+(here.length||rest.length||!well.length?pgList([...here.map(pgRestRow),...pgOrder(rest,ok).map(row)],
    Tx('No heroes. The stagecoach brings more.')):'')
  +pgIdle('sanitarium',Txn(well.length,'{n} hero has nothing to treat','{n} heroes have nothing to treat'),well.map(row)); }
/* ---- Blacksmith & Guild Hall: hero upgrades ---- */
/** One upgrade cell: level bars, the button (price), and what the next level gives. */
function pgUpCell(h,key){ const lvl=h[key],max=heroUpMax(key),why=heroUpWhy(h,key),maxed=lvl>=max;
 return `<div class="pg-cell"><span class="pg-cell-k">${heroUpName(key,lvl)}</span>${levelBars(lvl,max,HERO_UP[key].label)}
  ${maxed?`<span class="small">${Tx('Max')}</span>`:uiBtn({size:'sm',
   label:wasNow(heroUpCost(h,key,true)+'g',heroUpCost(h,key)+'g'),act:HERO_UP[key].act,a1:h.id,disabled:!!why,
   aria:Tx('Upgrade {h}\'s {x}, {cost} gold',{...heroTF(h),x:HERO_UP[key].label.toLowerCase(),cost:heroUpCost(h,key)})})+needText(why)}
  ${maxed?'':`<span class="small pg-prev">${heroUpPreview(h,key)}</span>`}</div>`; }
/** Blacksmith (weapon, armour) or Guild Hall (skill) page: every hero with the upgrades this house sells, in the order chosen
 *  in the Roster (a long list offers the choice here too). */
function pageForge(keys,up){ const max=heroUpMax(keys[0]);
 const open=G.roster.flatMap(h=>keys.filter(k=>h[k]<heroUpMax(k)).map(k=>heroUpCost(h,k)));
 const cheap=open.length?Math.min(...open):0;
 const why=G.roster.length&&!open.length?Tx('Everyone is at the limit. Upgrade the house to raise it.')
  :open.length&&G.gold<cheap?Tx('The cheapest upgrade costs {cheap}g; you have {gold}g.',{cheap,gold:G.gold}):'';
 const names=keys.map(k=>HERO_UP[k].label).join(' & ');
 return pgChips([Tx('{names} up to +{max}',{names,max}),Tx('Lower-level heroes pay less')])+up
  +pgWhy(why)+(G.roster.length>4?heroSortHTML():'')+pgList(rosterSorted().map(h=>
   `<div class="pg-row pg-forge">${pgWho(h)}${keys.map(k=>pgUpCell(h,k)).join('')}</div>`),
   Tx('No heroes. The stagecoach brings more.')); }
/* ---- Stagecoach: arrivals ---- */
function pageCoach(up){ const sh=shuffleCost(),full=G.roster.length>=rosterCap(),names=new Set(G.roster.map(h=>h.cls));
 const missing=Object.keys(CLASSES).filter(c=>!names.has(c)),come=missing.filter(classAvailable).map(c=>CLASSES[c].name);
 const bound=missing.length-come.length;
 const card=(h,i)=>`<div class="pg-card"><div class="pg-card-head">${pgWho(h)}<p class="role-line">${roleLine(h.cls)}</p></div>
  <div class="pg-card-tags">${heroTags(h)}</div>${h.stress>0?pgStress(h):''}${specialLine(h.cls)}
  <p class="small pg-desc">${CLASSES[h.cls].desc}</p>
  ${uiBtn({label:Tx('Recruit {h}{cost}',{...heroT(h),cost:recruitCost(h)?` · ${recruitCost(h)}g`:''}),act:'recruit',a1:i,
   disabled:full||G.gold<recruitCost(h),cls:'btn-block',aria:
     Tx('Recruit {h}, {name}, {cost} gold',{...heroTF(h),name:CLASSES[h.cls].name,cost:recruitCost(h)})})}
  ${full?'':pgPoor(false,recruitCost(h))}</div>`;
 return pgChips([Tx('Roster {length}/{rosterCap}',{length:G.roster.length,rosterCap:rosterCap()}),
   {t:Tx('{x} arrivals a week, one always Level 1',{x:3+G.upgrades.coach}),
    tip:Tx('With fewer than four ready heroes, a new volunteer comes as soon as you hire one.')},
   Tx('Level 1 is free, +{recruitPerLevel}g per level above',{recruitPerLevel:TUNE.shop.recruitPerLevel})])+up
  +(full?`<div class="pg-full">${pgWhy(Tx('The roster is full. Dismiss a hero or upgrade the Stagecoach to make room.'))}${
   uiBtn({size:'sm',label:Tx('Open the Roster'),act:'villageRoster'})}</div>`:'')
  +(G.coach.length?`<div class="pg-cards">${G.coach.map(card).join('')}</div>`
   :`<p class="small pg-empty">${Tx('No arrivals this week. The coach comes again next week.')}</p>`)
  +(missing.length?`<p class="small pg-note">${[
   come.length?Tx('The coach can still bring you: {x}.',{x:come.join(', ')}):'',
   bound?Txn(bound,'{n} more class must be freed on a quest.','{n} more classes must be freed on quests.'):'']
   .filter(Boolean).join(' ')}</p>`:'')
  +`<div class="pg-up pg-tool"><div class="pg-up-txt"><b>${Tx('Shuffle the arrivals')}</b>
   <span class="small">${Tx('Send this week’s coach away and meet a fresh set. Each shuffle in a week costs {shuffleStep}g '
     +'more.',{shuffleStep:TUNE.shop.shuffleStep})}</span></div>
   <div class="act">${uiBtn({size:'sm',label:`${Tx('Shuffle')} · ${sh}g`,act:'shuffleCoach',disabled:G.gold<sh})}${
    pgPoor(false,sh)}</div></div>`; }
/* ---- Graveyard: the fallen ---- */
const EPITAPHS=[Tx('The lantern is lit for them still.'),Tx('Snow covers all debts.'),Tx('They held the line. The line remembers.'),
 Tx('Gone to keep the winter company.'),Tx('No bell tolls louder than memory.')];
function pageGraveyard(){ const n=G.graveyard.length;
 const row=(d,i)=>`<div class="pg-row pg-grave">${pgWho(d,true)}<div class="pg-mid"><span class="small">${
   Tx('Fell in week {week}. {x}',{week:d.week,x:esc(d.cause||Tx('Nobody saw how.'))})}</span>
  <span class="small pg-epitaph">“${EPITAPHS[i%EPITAPHS.length]}”</span></div></div>`;
 return pgChips([n?Txn(n,'{n} name in stone','{n} names in stone'):''])
  +(n?pgList(G.graveyard.map(row),'')
   :`<p class="narrator pg-empty">${Tx('“Empty graves, patiently waiting. The sexton has dug ahead.”')}</p>`); }
/* ---- Supplies: the storehouse, curios and the heirloom broker ---- */
/** One storehouse row: icon, name + use, fill bar with stock, unit price, +1 and Fill with what it costs. */
function storeRowHTML(k,p){ const have=G.store[k]||0,cap=storeCap(k),pr=provPrice(k),fill=provBuyable(k,Infinity);
 return `<div class="store-row${k==='flare'?' sr-flare':''}">${provIcon(k)}
  <div class="sr-name"><b>${p.n}</b><span class="small">${p.d}</span></div>
  <div class="sr-stock" title="${Tx('{have} of {cap} on the shelf',{have,cap})}">
   <span class="sr-bar"><i style="width:${Math.round(have/cap*100)}%"></i></span>
   <span class="small"><b>${have}</b>/${cap}</span></div>
  <span class="sr-price gold">${pr}g</span>
  <div class="sr-btns">${uiBtn({size:'sm',label:'+1',act:'buyProv',a1:k,a2:'1',disabled:!fill,
   aria:Tx('Buy 1 × {item}, {pr} gold',{item:p.n,pr})})}
   ${uiBtn({size:'sm',cls:'sr-fill',label:`${Tx('Fill')}${fill>1?` · ${fill*pr}g`:''}`,act:'buyProv',a1:k,a2:'fill',disabled:fill<2,
    title:fill>1?Tx('Buy {fill} for {x}g',{fill,x:fill*pr}):'',aria:
      Tx('Fill the {item} shelf: {fill} for {x} gold',{item:p.n,fill,x:fill*pr})})}</div></div>`; }
/** Storehouse block of the Supplies page: restock, freight, one row per provision and (once) why nothing can be bought. */
function storehouseHTML(){ const mult=provMult(),r=restockPlan(),best=(G.path&&G.path.best)||0,keys=Object.keys(PROVISIONS);
 const open=keys.filter(k=>(G.store[k]||0)<storeCap(k)),cheap=Math.min(...open.map(provPrice));
 const why=!open.length?Tx('Every shelf is full.'):G.gold<cheap?
   Tx('You have {gold}g, not enough for anything on the shelves. The road pays; you can still march without a pack.',{gold:G.gold}):'';
 return `<div class="store-head"><h3 class="cz">${Tx('On the shelves')}</h3>
   ${mult>1?`<span class="small sr-freight" title="${Tx('Prices grow with the furthest camp reached')}">${
     Tx('Road freight from camp {best}: ×{x}',{best,x:+mult.toFixed(2)})}</span>`:''}<span class="spacer"></span>
   ${uiBtn({size:'sm',label:r.full?`${Tx('Usual pack in stock')} ✓`:
     r.cost&&!r.enough?Tx('Buy what you can · {cost}g',{cost:r.cost}):
     Tx('Restock the usual pack{cost}',{cost:r.cost?' · '+r.cost+'g':''}),act:'restockProv',
    tone:r.full?'':'primary',disabled:r.full||!r.cost,title:Tx('Top the shelves up to what an expedition usually takes')})}</div>
  <div class="store-list">${Object.entries(PROVISIONS).map(([k,p])=>storeRowHTML(k,p)).join('')}</div>
  <p class="small store-note">${why||
    Tx('Bought here, packed at the Road Gate. What the party brings home goes back on the shelves; a party that falls loses its '
    +'pack.')}</p>`; }
/** Supplies page: the storehouse (provisions), then this week's trinkets beside the gold → heirloom exchange. */
function pageShop(){ const S=TUNE.shop,offer=shopOffer();
 const curio=id=>{ const t=TRINKETS.find(x=>x.id===id);
  return `<div class="shop-item"><div><b>${t.n}</b><span class="small">${t.d}</span></div>
   ${uiBtn({size:'sm',label:`${S.trinketPrice}g`,act:'buyShopTrinket',a1:id,disabled:G.gold<S.trinketPrice,
    aria:Tx('Buy {target}, {trinketPrice} gold',{target:t.n,trinketPrice:S.trinketPrice})})}</div>`; };
 const ex=(k,n)=>`<div class="shop-item"><div><b>+1 ${n}</b><span class="small">${Tx('for building upgrades')}</span></div>
  ${uiBtn({size:'sm',label:`${S.heirloomPrice}g`,act:'buyHeirloom',a1:k,disabled:G.gold<S.heirloomPrice,
   aria:Tx('Buy one {n}, {heirloomPrice} gold',{n,heirloomPrice:S.heirloomPrice})})}</div>`;
 return `${storehouseHTML()}
  <div class="shop-split"><section><h3 class="cz">${Tx('Trinkets under the counter')}</h3>
   ${offer.length?offer.map(curio).join('')
    :`<p class="small">${commonTrinkets().every(t=>G.trinkets.includes(t.id))?Tx('Nothing new — you own every trinket already.')
    :Tx('Nothing new this week. New stock comes next week.')}</p>`}</section>
   <section><h3 class="cz">${Tx('Crest &amp; bust broker')}</h3>${ex('crests',`◆ ${Tx('crest')}`)}${ex('busts',`♟ ${
     Tx('bust')}`)}</section></div>`; }
/* ---- which house shows which page ---- */
/** The page body of a house: its own content; the upgrade bar goes in under its facts (houses without upgrades have none). */
function villagePage(id){ const b=vBuildOf(id),u=b.up?UPGRADES.find(x=>x.id===b.up):null,up=u?pgUpgrade(u):'';
 const pages={coach:pageCoach,tavern:()=>pageRelief('tavern',up),abbey:()=>pageRelief('abbey',up),sanitarium:pageSanitarium,
  smith:()=>pageForge(['weapon','armor'],up),guild:()=>pageForge(['skill'],up),graveyard:pageGraveyard,shop:pageShop};
 return (b.tab==='smith'||b.tab==='coach'?visitNoteHTML(b.tab):'')+(pages[b.tab]||pageShop)(up); }
registerFns({pgIdleToggle});
