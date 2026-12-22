/* The Hollow Estate — Ještěd · js/village-pages.js
   The house pages opened from the map village: shared pieces (fact chips, hero rows, the upgrade bar) and one page per house.
   The rules they call (relief, treatments, hero upgrades, recruiting, the storehouse) stay in hub-town.js / hub-roster.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- shared pieces ---- */
/** A row of fact chips under the page header; a chip is a string or {t, warn}. */
function pgChips(list){ return `<div class="pg-chips">${list.filter(Boolean).map(c=>typeof c==='string'
 ?`<span class="pg-chip">${c}</span>`
 :`<span class="pg-chip${c.warn?' warn':''}"${c.tip?` title="${c.tip}"`:''}>${c.t}</span>`).join('')}</div>`; }
/** One line that says, once for the whole page, why its buttons are off ('' = nothing). */
function pgWhy(text){ return text?`<p class="small pg-why">${text}</p>`:''; }
/** The page's list of rows, or a quiet line when it is empty. */
function pgList(rows,empty){ return rows.length?`<div class="pg-list">${rows.join('')}</div>`:`<p class="small pg-empty">${empty}</p>`; }
/** Who a row is about: small portrait, name, class and level. */
function pgWho(h,grey){ return `<div class="pg-who">${portraitHTML(h.cls,'pg-pt',grey?'filter:grayscale(1) brightness(.72)':'')}
 <div><b>${esc(h.name)}</b><span class="small">${CLASSES[h.cls].name} · Level ${shownLevel(h)}</span></div></div>`; }
/** One hero row: who | what matters here | the action(s). `off` dims a hero this house cannot help now. */
function pgRow(h,mid,acts,off){ return `<div class="pg-row${off?' pg-off':''}">${pgWho(h)}<div class="pg-mid">${mid}</div>
 <div class="pg-acts">${acts}</div></div>`; }
/** A disabled action with its one-word reason under it (a hero the house cannot help now). */
function pgOffBtn(label,why){ return `<div class="act">${uiBtn({label,disabled:true})}${needText(why)}</div>`; }
/** A small stress bar with the number, and where an action would take it. */
function pgStress(h,after){ const s=Math.round(h.stress);
 return `<div class="pg-stat"><span class="pg-bar stress${s>=100?' hot':''}"><i style="width:${clamp(s/2,0,100)}%"></i></span>
  <span class="small">Stress <b>${s}</b>${after!=null?` → ${Math.round(after)}`:''}</span></div>`; }
/** The house's own upgrade on one bar at the bottom of its page. */
function pgUpgrade(u){ const lvl=G.upgrades[u.id],cost=lvl>=upMax(u)?null:u.cost(lvl);
 const miss=cost?Object.entries(cost).filter(([k,v])=>G[k]<v).map(([k,v])=>{ const n=v-G[k];
  return `${n} more ${k==='crests'?'crest':'bust'}${n===1?'':'s'}`; }):[];
 return `<div class="pg-up"><div class="pg-up-txt"><b>${u.n} ${levelPips(lvl,Math.max(3,lvl))}</b>
   <span class="small">${cost?'Next level: ':'Fully restored. '}${u.d}</span></div>
  <div class="act">${cost?uiBtn({label:`Upgrade · ${costStr(cost)}`,act:'buyUpgrade',a1:u.id,disabled:!canAfford(cost)})
   +needText(miss.length?'Need '+miss.join(' and '):''):uiBtn({label:'Max level',disabled:true})}</div></div>`; }
/** Heroes in page order: those the house can help first (most stressed first), then the others. */
const pgOrder=(hs,ok)=>[...hs].sort((a,b)=>(ok(b)?1:0)-(ok(a)?1:0)||b.stress-a.stress);
/* ---- Tavern & Abbey: stress relief ---- */
/** Why a hero is not served here ('' = can be): resting, calm, or (Tavern) already drank this week. */
function pgReliefWhy(kind,h){ return h.resting?'Resting':kind==='abbey'&&h.work?WORK_AWAY:h.stress<15?'Under 15 stress'
  :kind==='tavern'&&h.tavernUsed?'Drank this week'
  :kind==='abbey'&&restLeavesShort(h)?SHORT_WHY:''; }
/** Tavern or Abbey page: every hero, stress now → after; those it cannot help are dimmed with the reason. */
function pageRelief(kind){ const R=TUNE.relief[kind],s=reliefSlots(kind),tav=kind==='tavern',price=h=>reliefCost(kind,h);
 const need=G.roster.filter(h=>!pgReliefWhy(kind,h)),verb=tav?'Drink':'Meditate',prices=G.roster.map(price);
 const why=!need.length?'Nobody needs it now.':!s.left?'No slots left this week. They come back after the next expedition.':'';
 const row=h=>{ const no=pgReliefWhy(kind,h),cost=price(h),label=`${verb} · ${cost}g`,poor=!why&&G.gold<cost;
  return pgRow(h,pgStress(h,no?null:Math.max(0,h.stress-R.heal)),no?pgOffBtn(label,no)
   :uiBtn({label,act:'relief',a1:h.id,a2:kind,disabled:!!why||poor,
    aria:`${tav?'A drink':'Meditation'} for ${esc(h.name)}, ${cost} gold`})+pgPoor(!!why,cost),!!no); };
 const lo=Math.min(...prices),hi=Math.max(...prices),range=!prices.length?'':lo===hi?`${lo}g each`:`${lo}–${hi}g, by level`;
 return pgChips([`${s.left}/${s.n} slots this week`,range,`−${R.heal} stress`,
   tav?'Hero stays ready to march':{t:'Hero sits out the next expedition',warn:1},tav?'Once a week per hero':''])
  +pgWhy(why)+pgList(pgOrder(G.roster,h=>!pgReliefWhy(kind,h)).map(row),'No heroes. The stagecoach brings more.'); }
/* ---- Sanitarium: afflictions and flaws ---- */
/** "Need Ng more" under a button that is off only for lack of gold (not for a full house or a resting hero). */
const pgPoor=(off,price)=>!off&&G.gold<price?needText(`Need ${price-G.gold}g more`):'';
/** One treatable problem: its tag, what it does, and the button. */
function pgProblem(tag,cls,what,btn){ return `<div class="pg-prob"><span class="tag ${cls}">${tag}</span>
 <span class="small">${what}</span>${btn}</div>`; }
/** Sanitarium page: every hero; each affliction and bad quirk on its own line with its price. Healthy or resting heroes are dimmed. */
function pageSanitarium(){ const s=reliefSlots('sanitarium'),cap=TUNE.relief.sanitarium.affStressCap;
 const neg=h=>h.quirks.filter(n=>QUIRKS_NEG.some(q=>q.n===n)),sick=h=>!!(h.affliction||neg(h).length),ok=h=>heroReady(h)&&sick(h);
 const ill=G.roster.filter(ok),cheap=Math.min(...ill.map(h=>h.affliction?sanCost('aff',h):sanCost('quirk',h)));
 const why=!ill.length?'Nobody needs the doctors now.':!s.left?'No beds left this week. They come back after the next expedition.'
  :G.gold<cheap?`The cheapest treatment costs ${cheap}g; you have ${G.gold}g.`:'';
 const row=h=>{ const a=sanCost('aff',h),q=sanCost('quirk',h),short=restLeavesShort(h),
  off=!s.left||!heroReady(h)||short;
  const probs=(h.affliction?pgProblem(h.affliction,'aff',`affliction · stress capped at ${cap}`,
   uiBtn({label:`Cure · ${a}g`,act:'treatAffliction',a1:h.id,disabled:off||G.gold<a})+pgPoor(off,a)):'')
   +neg(h).map(n=>pgProblem(n,'neg',(quirkObj(n)||{d:''}).d,
    uiBtn({label:`Remove · ${q}g`,act:'treatQuirk',a1:h.id,a2:n,disabled:off||G.gold<q})+pgPoor(off,q))).join('');
  const note=h.work?`<span class="small">${WORK_AWAY}.</span>`
   :h.resting?'<span class="small">Resting: back after the next expedition.</span>'
   :!sick(h)?'<span class="small">No affliction or bad quirk to treat.</span>'
   :short?`<span class="small">${SHORT_WHY}: treatment would leave the party short.</span>`
   :!s.left?'<span class="small">No beds left this week.</span>':'';
  return `<div class="pg-row pg-row-wide${ok(h)?'':' pg-off'}">${pgWho(h)}<div class="pg-mid">${pgStress(h)}${probs}${note}</div></div>`; };
 return pgChips([`${s.left}/${s.n} beds this week`,`Cures leave stress at ${cap} at most`,'Higher-level heroes cost more to treat',
   {t:'Every treatment: sits out the next expedition',warn:1}])
  +pgWhy(why)+pgList(pgOrder(G.roster,ok).map(row),'No heroes. The stagecoach brings more.'); }
/* ---- Blacksmith & Guild Hall: hero upgrades ---- */
/** One upgrade cell: level pips, the button (price), and what the next level gives. */
function pgUpCell(h,key){ const lvl=h[key],max=heroUpMax(key),why=heroUpWhy(h,key),maxed=lvl>=max;
 return `<div class="pg-cell"><span class="pg-cell-k">${HERO_UP[key].label}</span>${levelPips(lvl,max)}
  ${maxed?'<span class="small">Max</span>':uiBtn({label:`${heroUpCost(h,key)}g`,act:HERO_UP[key].act,a1:h.id,disabled:!!why,
   aria:`Upgrade ${esc(h.name)}'s ${HERO_UP[key].label.toLowerCase()}, ${heroUpCost(h,key)} gold`})+needText(why)}
  ${maxed?'':`<span class="small pg-prev">${heroUpPreview(h,key)}</span>`}</div>`; }
/** Blacksmith (weapon, armour) or Guild Hall (skill) page: every hero with the upgrades this house sells. */
function pageForge(keys){ const max=heroUpMax(keys[0]),open=G.roster.flatMap(h=>keys.filter(k=>h[k]<heroUpMax(k)).map(k=>heroUpCost(h,k)));
 const cheap=open.length?Math.min(...open):0;
 const why=G.roster.length&&!open.length?'Everyone is at the limit. Upgrade the house to raise it.'
  :open.length&&G.gold<cheap?`The cheapest upgrade costs ${cheap}g; you have ${G.gold}g.`:'';
 const names=keys.map(k=>HERO_UP[k].label).join(' & '),step=heroUpBase(1)-heroUpBase(0);
 return pgChips([`${names} up to level ${max}`,`${heroUpBase(0)}g, then +${step}g a level`,'Cheaper for lower-level heroes'])
  +pgWhy(why)+pgList(G.roster.map(h=>`<div class="pg-row pg-forge">${pgWho(h)}${keys.map(k=>pgUpCell(h,k)).join('')}</div>`),
   'No heroes. The stagecoach brings more.'); }
/* ---- Stagecoach: arrivals ---- */
function pageCoach(){ const sh=shuffleCost(),full=G.roster.length>=rosterCap(),names=new Set(G.roster.map(h=>h.cls));
 const missing=Object.keys(CLASSES).filter(c=>!names.has(c)).map(c=>CLASSES[c].name);
 const card=(h,i)=>`<div class="pg-card"><div class="pg-card-head">${pgWho(h)}<p class="role-line">${roleLine(h.cls)}</p></div>
  <div class="pg-card-tags">${heroTags(h)}</div>${h.stress>0?pgStress(h):''}<p class="small pg-desc">${CLASSES[h.cls].desc}</p>
  ${uiBtn({label:`Recruit ${esc(h.name.split(' ')[0])}${recruitCost(h)?` · ${recruitCost(h)}g`:''}`,act:'recruit',a1:i,
   disabled:full||G.gold<recruitCost(h),cls:'btn-block',aria:`Recruit ${esc(h.name)}, ${CLASSES[h.cls].name}, ${recruitCost(h)} gold`})}
  ${full?'':pgPoor(false,recruitCost(h))}</div>`;
 return pgChips([`Roster ${G.roster.length}/${rosterCap()}`,`${3+G.upgrades.coach} arrivals a week`,
   `Level 1 is free, +${TUNE.shop.recruitPerLevel}g per level above`,
   missing.length?{t:`${missing.length} class${missing.length===1?'':'es'} not on the roster yet`,
    tip:missing.join(', ')}:'Every class on the roster'])
  +pgWhy(full?'The roster is full. Dismiss a hero (Roster) or upgrade the Stagecoach to make room.':'')
  +`<div class="pg-up pg-tool"><div class="pg-up-txt"><b>Shuffle the arrivals</b>
   <span class="small">Send this week's coach away and meet a fresh set.
   Each shuffle in a week costs ${TUNE.shop.shuffleStep}g more.</span></div>
   <div class="act">${uiBtn({label:`Shuffle · ${sh}g`,act:'shuffleCoach',disabled:G.gold<sh})}${pgPoor(false,sh)}</div></div>`
  +(G.coach.length?`<div class="pg-cards">${G.coach.map(card).join('')}</div>`
   :'<p class="small pg-empty">No arrivals this week. The coach comes again after the next expedition.</p>'); }
/* ---- Graveyard: the fallen ---- */
const EPITAPHS=['The lantern is lit for them still.','Snow covers all debts.','They held the line. The line remembers.',
 'Gone to keep the house company.','No bell tolls louder than memory.'];
function pageGraveyard(){ const n=G.graveyard.length;
 const row=(d,i)=>`<div class="pg-row pg-grave">${pgWho(d,true)}<div class="pg-mid"><span class="small">Fell in week ${d.week}.
  ${esc(d.cause||'The estate keeps its own counsel.')}</span>
  <span class="small pg-epitaph">“${EPITAPHS[i%EPITAPHS.length]}”</span></div></div>`;
 return pgChips(['Recruits arrive calm: no stress, no bad quirk',n?`${n} name${n===1?'':'s'} in stone`:''])
  +(n?pgList(G.graveyard.map(row),'')
   :'<p class="narrator pg-empty">“Empty graves, patiently waiting. The sexton has dug ahead.”</p>'); }
/* ---- Supplies: the storehouse, curios and the heirloom broker ---- */
/** One storehouse row: icon, name + use, fill bar with stock, unit price, +1 and Fill. */
function storeRowHTML(k,p){ const have=G.store[k]||0,cap=storeCap(k),pr=provPrice(k),fill=provBuyable(k,Infinity);
 return `<div class="store-row${k==='flare'?' sr-flare':''}">${provIcon(k)}
  <div class="sr-name"><b>${p.n}</b><span class="small">${p.d}</span></div>
  <div class="sr-stock" title="${have} of ${cap} on the shelf">
   <span class="sr-bar"><i style="width:${Math.round(have/cap*100)}%"></i></span>
   <span class="small"><b>${have}</b>/${cap}</span></div>
  <span class="sr-price gold">${pr}g</span>
  <div class="sr-btns">${uiBtn({label:'+1',act:'buyProv',a1:k,a2:'1',disabled:!fill,aria:`Buy 1 × ${p.n}, ${pr} gold`})}
   ${uiBtn({label:'Fill',act:'buyProv',a1:k,a2:'fill',disabled:fill<2,
    title:fill>1?`Buy ${fill} for ${fill*pr}g`:'',aria:`Fill the ${p.n} shelf: ${fill} for ${fill*pr} gold`})}</div></div>`; }
/** Storehouse block of the Supplies page: restock, freight, one row per provision and (once) why nothing can be bought. */
function storehouseHTML(){ const mult=provMult(),r=restockPlan(),best=(G.path&&G.path.best)||0,keys=Object.keys(PROVISIONS);
 const open=keys.filter(k=>(G.store[k]||0)<storeCap(k)),cheap=Math.min(...open.map(provPrice));
 const why=!open.length?'Every shelf is full.':G.gold<cheap?`You have ${G.gold}g, not enough for anything on the shelves. `
  +'The road pays; you can still march without a pack.':'';
 return `<div class="store-head"><h3 class="cz">Storehouse</h3>
   ${mult>1?`<span class="small sr-freight" title="Prices grow with the furthest camp reached">Road freight from camp ${best}:
    ×${+mult.toFixed(2)}</span>`:''}<span class="spacer"></span>
   ${uiBtn({label:r.full?'Road pack in stock ✓':`Restock for the road${r.cost?' · '+r.cost+'g':''}`,act:'restockProv',
    tone:r.full?'':'primary',disabled:r.full||!r.cost,title:'Top the shelves up to the usual road pack'})}</div>
  <div class="store-list">${Object.entries(PROVISIONS).map(([k,p])=>storeRowHTML(k,p)).join('')}</div>
  <p class="small store-note">${why||'Bought here, packed at the Road Gate. What the party brings home goes back on the shelves; '
   +'a party that falls loses its pack.'}</p>`; }
/** Supplies page: the storehouse (provisions), then this week's trinkets beside the gold → heirloom exchange. */
function pageShop(){ const S=TUNE.shop,offer=shopOffer();
 const curio=id=>{ const t=TRINKETS.find(x=>x.id===id);
  return `<div class="shop-item"><div><b>${t.n}</b><span class="small">${t.d}</span></div>
   ${uiBtn({label:`${S.trinketPrice}g`,act:'buyShopTrinket',a1:id,disabled:G.gold<S.trinketPrice,
    aria:`Buy ${t.n}, ${S.trinketPrice} gold`})}</div>`; };
 const ex=(k,n)=>`<div class="shop-item"><div><b>+1 ${n}</b><span class="small">for building upgrades</span></div>
  ${uiBtn({label:`${S.heirloomPrice}g`,act:'buyHeirloom',a1:k,disabled:G.gold<S.heirloomPrice,
   aria:`Buy one ${n}, ${S.heirloomPrice} gold`})}</div>`;
 return `${storehouseHTML()}
  <div class="shop-split"><section><h3 class="cz">Trinkets under the counter</h3>
   ${offer.length?offer.map(curio).join('')
    :`<p class="small">${commonTrinkets().every(t=>G.trinkets.includes(t.id))?'Nothing new — you own every trinket already.'
    :'Nothing new this week. New stock comes after the next expedition.'}</p>`}</section>
   <section><h3 class="cz">Crest &amp; bust broker</h3>${ex('crests','◆ crest')}${ex('busts','♟ bust')}</section></div>`; }
/* ---- Roster dialog: the hero list on the left, the selected hero's page on the right (phones: one at a time).
   Opened by the Roster corner button or by tapping a hero on the map; picking a hero never opens a second dialog. ---- */
/** A small HP bar with the numbers. */
function pgHp(h){ const mh=maxHp(h);
 return `<div class="pg-stat"><span class="pg-bar hp"><i style="width:${clamp(h.hp/mh*100,0,100)}%"></i></span>
  <span class="small">HP <b>${Math.max(0,h.hp)}</b>/${mh}</span></div>`; }
/** The roster in the chosen sort order (UI.sort). */
function rosterSorted(){ return [...G.roster].sort((a,b)=>UI.sort==='stress'?b.stress-a.stress
 :UI.sort==='level'?b.level-a.level||b.xp-a.xp:a.name.localeCompare(b.name)); }
/** One hero in the list: portrait, name, class, tiny HP and stress bars, and a flag for afflicted or resting. */
function rosListRow(h){ const sel=h.id===UI.selHero,mh=maxHp(h),s=Math.round(h.stress);
 return `<div class="ros-row${sel?' sel':''}" tabindex="0" role="button" data-act="heroDetail" data-a1="${h.id}" data-a2="pick"
  aria-current="${sel}" aria-label="${esc(h.name)}">${portraitHTML(h.cls,'pg-pt')}
  <div class="ros-txt"><b>${esc(h.name)}</b><span class="small">${CLASSES[h.cls].name} · Level ${shownLevel(h)}</span>
   <span class="ros-bars"><span class="pg-bar hp"><i style="width:${clamp(h.hp/mh*100,0,100)}%"></i></span>
   <span class="pg-bar stress${s>=100?' hot':''}"><i style="width:${clamp(s/2,0,100)}%"></i></span></span>
   ${levelReady(h)?`<span class="tag lvl">↑ Level ${h.level+2}</span>`:''}
   ${h.affliction?`<span class="tag aff">${h.affliction}</span>`:h.resting?'<span class="tag">Resting</span>':h.work?workTag(h):''}
  </div></div>`; }
/** Draw the roster dialog. The list keeps its scroll; the hero page keeps its scroll only while it shows the same hero. */
function rosterDialog(){ const s=rosterSorted(); if(!heroById(UI.selHero||'')){ UI.selHero=s[0]?s[0].id:null; UI.rosOpen=false; }
 const old=$('#modal-root .ros'),h=heroById(UI.selHero||''),same=!!old&&old.dataset.hero===(h?h.id:'');
 const ls=old?old.querySelector('.ros-list').scrollTop:0,ds=same?old.querySelector('.ros-detail').scrollTop:0;
 const anim=!same||old.classList.contains('open')!==!!UI.rosOpen;
 const rest=G.roster.filter(x=>x.resting).length,aff=G.roster.filter(x=>x.affliction).length;
 const spare=G.trinkets.filter(t=>!G.roster.some(x=>x.trinkets.includes(t))).length;
 const sort=`<div class="btn-group ros-sort" role="group" aria-label="Sort heroes">${[['stress','Stress','Most stressed first'],
  ['level','Level','Highest level first'],['name','Name','By name']]
  .map(([k,n,tip])=>uiBtn({label:n,act:'setSort',a1:k,pressed:UI.sort===k,title:tip})).join('')}</div>`;
 modal(`<div class="vmodal ros${UI.rosOpen?' open':''}${anim?' ros-anim':''}" data-vh="roster" data-hero="${h?h.id:''}">
  <div class="ros-head"><h2>Roster</h2>${pgChips([`${G.roster.length}/${rosterCap()} heroes`,rest?`${rest} resting`:'',
   aff?{t:`${aff} afflicted`,warn:1}:'',spare?`${spare} trinket${spare===1?'':'s'} in the strongbox`:''])}</div>
  ${h?`<div class="ros-split"><aside class="ros-list" aria-label="Heroes">${sort}${s.map(rosListRow).join('')}</aside>
   <section class="ros-detail" aria-label="${esc(h.name)}">${heroPageHTML(h,s)}</section></div>`
   :pgWhy('No heroes remain. The stagecoach, mercifully, still runs.')
    +uiBtn({label:'Recruit at the Stagecoach',act:'hubTab',a1:'coach',tone:'primary'})}</div>`);
 const n=$('#modal-root .ros'); if(n&&h){ n.querySelector('.ros-list').scrollTop=ls; n.querySelector('.ros-detail').scrollTop=ds; } }
/** Show a hero (from the list: 'pick', from the map: none, a redraw: 'again'); on a phone this opens the hero page. */
function heroDetail(id,from){ const h=heroById(id); if(!h)return;
 if(from!=='again'){ SFX.click(); UI.heroAsk=null; UI.rosOpen=true; }
 UI.selHero=id; rosterDialog(); }
/** Phones: back from the hero page to the list. */
function rosterBack(){ SFX.click(); UI.rosOpen=false; UI.heroAsk=null; rosterDialog(); }
/** The previous (-1) or next (+1) hero in the list's order, wrapping around. */
function heroStep(d){ const s=rosterSorted(),i=s.findIndex(h=>h.id===UI.selHero); if(s.length<2)return;
 heroDetail(s[(i+(+d||1)+s.length)%s.length].id,'step'); }
/* Left / right arrow keys step through the heroes while the roster dialog is open. */
document.addEventListener('keydown',e=>{ if((e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||!$('#modal-root .ros .ros-detail'))return;
 const t=/** @type {any} */(e.target); if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
 e.preventDefault(); heroStep(e.key==='ArrowLeft'?-1:1); });
/** The level block: XP towards the next level and what it gives; once enough XP is in, the Level up button. */
function heroLevelHTML(h){ const p=xpProgress(h);
 if(!p)return `<div class="hp-lvl max"><div class="hp-lvl-top"><b>★ Level ${shownLevel(h)}</b>${levelPips(shownLevel(h),maxHeroLevel()+1)}
  <span class="small">Max level</span></div></div>`;
 const ready=levelReady(h),why=levelUpWhy(h),next=h.level+2;
 const btn=ready?uiBtn({label:`Level up`,act:'levelUpHero',a1:h.id,tone:'primary',disabled:!!why,
  aria:`Raise ${esc(h.name)} to Level ${next}`}):'';
 const title=ready?`Ready for Level ${next}`:`Level ${shownLevel(h)}`;
 const note=`${ready?'':`At Level ${next}: `}${levelUpPreview(h).join(' · ')}`
  +`${learnsFromVets(h.level)?` · Learns from the veterans: +${TUNE.quests.catchUpXp} XP a trip`:''}`;
 return `<div class="hp-lvl${ready?' ready':''}"><div class="hp-lvl-top"><b>★ ${title}</b>
  <span class="pg-bar xp" role="img" aria-label="${p.have} of ${p.need} XP"><i style="width:${Math.round(p.have/p.need*100)}%"></i></span>
  <span class="small">${p.have}/${p.need} XP</span>${btn}</div>
  <span class="small hp-lvl-next">${note}${ready&&why?` · ${why}`:''}</span></div>`; }
function heroPageHTML(h,s){ const c=CLASSES[h.cls];
 const nav=s.length>1?uiBtn({label:'‹',act:'heroStep',a1:-1,aria:'Previous hero',cls:'ros-nav'})
  +uiBtn({label:'›',act:'heroStep',a1:1,aria:'Next hero',cls:'ros-nav'}):'';
 return `<div class="hp-head">${uiBtn({label:'‹ Roster',act:'rosterBack',tone:'quiet',cls:'ros-back',aria:'Back to the list'})}
   ${portraitHTML(h.cls,'hp-pt')}<div class="hp-name"><h3>${esc(h.name)}</h3>
   <span class="hp-cls">${c.name} · Level ${shownLevel(h)} ${levelPips(shownLevel(h),maxHeroLevel()+1)}</span></div>
   <span class="spacer"></span>${nav}</div>
  <div class="hp-top"><div class="hp-sum"><p class="small">${c.desc}</p><div>${heroTags(h)}</div></div>
   <div class="hp-bars">${pgHp(h)}${pgStress(h)}</div></div>
  ${heroLevelHTML(h)}${heroStatsHTML(h)}${heroKitHTML(h)}${heroGearHTML(h)}${heroTrinketsHTML(h)}${heroWorkHTML(h)}${heroDismissHTML(h)}`; }
/** The hero's numbers as tiles: the combat core always, resistances, and the odd modifiers only when a quirk or trinket sets them. */
function heroStatsHTML(h){ const st=heroStats(h),sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
 const tile=(k,v,tip)=>`<div class="hp-tile" title="${tip}"><b>${v}</b><span>${k}</span></div>`;
 const t=[tile('HP',st.maxHp,'Maximum health'),tile('Damage',`${st.dmg[0]}–${st.dmg[1]}`,'Damage of a basic hit'),
  tile('Speed',st.spd,'Acts earlier in a round'),tile('Dodge',st.dodge,'Chance to avoid a hit'),
  tile('Protection',`${st.prot}%`,'Damage taken is cut by this much'),tile('Crit',`${st.crit}%`,'Chance of a critical hit'),
  tile('Skill dmg',`${sg(st.dmgPct)}%`,'Bonus to skill damage, healing, bleed and blight (Guild Hall training, trinkets)'),
  tile('Bleed res',`${st.bleedRes}%`,`Chance to shrug off bleeding (max ${TUNE.combat.dotResMax}%)`),
  tile('Blight res',`${st.blightRes}%`,`Chance to shrug off blight (max ${TUNE.combat.dotResMax}%)`)];
 if(st.acc)t.push(tile('Accuracy',sg(st.acc),'Added to every attack'));
 if(st.stressRes)t.push(tile('Stress taken',`${sg(-st.stressRes)}%`,
  `Stress from every source: −${TUNE.stress.levelRes}% per level above the first; quirks and trinkets add or remove more `
  +`(never cut by more than ${TUNE.stress.maxRes}%)`));
 if(st.healPct)t.push(tile('Healing',`${sg(st.healPct)}%`,'Healing this hero gives (Guild Hall training, trinkets)'));
 return `<div class="hp-tiles">${t.join('')}</div>`; }
/** Gear & training, read-only: level pips and what each level adds. Upgrades are bought at the Blacksmith and the Guild Hall. */
function heroGearHTML(h){ const st=heroStats(h);
 const adds={weapon:z=>`+${st.dmg[0]-z.dmg[0]}–${st.dmg[1]-z.dmg[1]} damage`,
  armor:z=>`+${st.maxHp-z.maxHp} HP · +${st.dodge-z.dodge} dodge · +${st.prot-z.prot}% protection`,
  skill:z=>`+${st.dmgPct-z.dmgPct}% damage, healing, bleed and blight`};
 const row=k=>{ const lvl=h[k],max=Math.max(lvl,heroUpMax(k));
  return `<div class="hp-gear-t"><span class="pg-cell-k">${HERO_UP[k].label}</span>${levelPips(lvl,max)}
   <span class="small">${lvl?adds[k](heroStats({...h,[k]:0})):'Not upgraded yet'}</span></div>`; };
 const where=b=>{ const v=vBuildOf(b); return villageHouses()[b]?uiBtn({label:`${v.n} ›`,act:'hubTab',a1:b,tone:'quiet'})
  :`<span class="small">${v.n} not built</span>`; };
 return `<h3 class="cz hp-h">Gear & training</h3><div class="hp-gear">${Object.keys(HERO_UP).map(row).join('')}</div>
  <div class="hp-where"><span class="small">Upgraded at</span>${where('smith')}${where('guild')}</div>`; }
/** Where a skill works, drawn like the battle line: the party's ranks 4·3·2·1 (front on the right, gold = can use it from there),
    then whom it reaches: the foes' ranks 1·2·3·4 (red), or a word for self, an ally, the whole party or every foe. */
function skillRanksHTML(s){ const dots=(on,order,cls)=>order.map(r=>`<i class="${on.includes(r)?cls:''}"></i>`).join('');
 const to=Array.isArray(s.to)?`<span class="sr-dots foe" title="Hits enemy rank ${s.to.join(', ')}">${dots(s.to,[1,2,3,4],'on')}</span>`
  :`<span class="sr-word">${{self:'Self',ally:'Ally',allA:'Party',allE:'All foes'}[s.to]||s.to}</span>`;
 return `<span class="sr-line"><span class="sr-dots" title="Usable from rank ${s.from.join(', ')}">${dots(s.from,[4,3,2,1],'on')}</span>
  <span class="sr-sep">›</span>${to}</span>`; }
/** Skills: the class's skills as cards; tap one to bring it or leave it home (TUNE.combat.kitSize go into combat). */
function heroKitHTML(h){ const c=CLASSES[h.cls],kit=heroKit(h),n=TUNE.combat.kitSize,full=kit.length>=n;
 const busy=!!(G.expedition&&G.expedition.party.includes(h.id));
 const card=(s,i)=>{ const on=kit.includes(i),lock=busy||(on?kit.length<=1:full);
  const tag=on?'✓ In kit':busy?'':full?'Kit full':'+ Bring';
  return `<div class="hp-skill${on?' on':''}${lock?' lock':''}" ${lock?'aria-disabled="true"'
   :`tabindex="0" role="button" data-act="toggleKit" data-a1="${h.id}" data-a2="${i}"`} aria-pressed="${on}"
   aria-label="${on?'Take out':'Bring'} ${esc(s.n)}"><div class="hs-top"><b>${s.n}</b><span class="hs-tag">${tag}</span></div>
   ${skillRanksHTML(s)}<span class="small">${s.desc}</span></div>`; };
 const slots=Array.from({length:n},(_,i)=>`<i class="${i<kit.length?'on':''}"></i>`).join('');
 return `<h3 class="cz hp-h">Skills <span class="hs-slots" title="${kit.length} of ${n} skills in the kit">${slots}</span>
   <span class="small">${kit.length}/${n} in the kit</span></h3>
  ${busy?pgWhy('On an expedition: the kit is locked until the party returns.')
   :`<p class="small hs-hint">Tap a skill to bring it or leave it home.
    Dots: your ranks 4·3·2·1 › the foes' ranks 1·2·3·4.</p>`}
  <div class="hs-grid">${c.skills.map(card).join('')}</div>`; }
/** What swapping in trinket t would change against each worn one ('' when nothing is worn). */
function trinketDiff(h,t){ return h.trinkets.map(eid=>{ const e=TRINKETS.find(x=>x.id===eid); if(!e)return '';
 const d=[...new Set([...Object.keys(t.mod),...Object.keys(e.mod)])].map(k=>{ const v=(t.mod[k]||0)-(e.mod[k]||0);
  return v?`${v>0?'+':''}${v} ${k}`:''; }).filter(Boolean).join(', ');
 return `vs ${e.n}: ${d||'no stat difference'}`; }).filter(Boolean).join(' · '); }
/** Trinkets: worn first (Unequip), then the strongbox (Equip, with the difference), then those other heroes wear (dimmed). */
function heroTrinketsHTML(h){ const worn=h.trinkets,owner=tid=>G.roster.find(x=>x!==h&&x.trinkets.includes(tid));
 const ids=[...worn,...G.trinkets.filter(t=>!worn.includes(t)&&!owner(t)),...G.trinkets.filter(t=>!worn.includes(t)&&owner(t))];
 const row=tid=>{ const t=TRINKETS.find(x=>x.id===tid); if(!t)return ''; const on=worn.includes(tid),o=on?null:owner(tid);
  const diff=on||o?'':trinketDiff(h,t);
  const act=on?uiBtn({label:'Unequip',act:'unequipTrinket',a1:h.id,a2:tid})
   :o?`<span class="small">Worn by ${esc(o.name.split(' ')[0])}</span>`
   :uiBtn({label:'Equip',act:'equipTrinket',a1:h.id,a2:tid,disabled:worn.length>=2});
  return `<div class="pg-row hp-trk${on?' on':''}${o?' pg-off':''}"><div class="pg-mid"><b>${t.n}</b>
   <span class="small">${t.d}${diff?` · <span class="gold">${diff}</span>`:''}</span></div><div class="pg-acts">${act}</div></div>`; };
 const free=ids.some(t=>!worn.includes(t)&&!owner(t));
 return `<h3 class="cz hp-h">Trinkets <span class="small">${worn.length}/2 worn</span></h3>
  ${pgWhy(worn.length>=2&&free?'Both slots are full: unequip one to equip another.':'')}
  ${pgList(ids.map(row).filter(Boolean),'None owned. The estate provides, eventually.')}`; }
/** Dismiss, confirmed in place (no second dialog). */
function heroDismissHTML(h){ const c=dismissCost(h);
 return UI.heroAsk===h.id?`<div class="pg-up hp-dismiss"><span>Dismiss ${esc(h.name)}? They leave the
  village for good, with ${c}g of severance.${G.gold<c?` You need ${c-G.gold}g more.`:''}</span><span class="spacer"></span>
  ${uiBtn({label:`Yes, dismiss · ${c}g`,act:'dismissYes',a1:h.id,tone:'danger',disabled:G.gold<c||!!h.work})}
  ${uiBtn({label:'Keep',act:'dismissNo',a1:h.id})}</div>`
  :`<div class="hp-foot">${uiBtn({label:'Dismiss hero',act:'dismissHero',a1:h.id,tone:'quiet',disabled:!!h.work})}</div>`; }
/* ---- which house shows which page ---- */
/** The page body of a house: its own content, then its upgrade bar (houses without upgrades have none). */
function villagePage(id){ const b=vBuildOf(id),u=b.up?UPGRADES.find(x=>x.id===b.up):null;
 const pages={coach:pageCoach,tavern:()=>pageRelief('tavern'),abbey:()=>pageRelief('abbey'),sanitarium:pageSanitarium,
  smith:()=>pageForge(['weapon','armor']),guild:()=>pageForge(['skill']),graveyard:pageGraveyard,shop:pageShop};
 return (pages[b.tab]||pageShop)()+(u?pgUpgrade(u):''); }
registerFns({heroDetail, heroStep, rosterBack});
