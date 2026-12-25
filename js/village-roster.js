/* The Hollow Estate · js/village-roster.js
   The Roster dialog of the map village: the hero list and the hero page (stats, skills, gear, trinkets, dismissing).
   Uses the shared page pieces of village-pages.js; the rules it calls stay in hub-roster.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---- Roster dialog: the hero list on the left, the selected hero's page on the right (phones: one at a time).
   Opened by Roster in the bottom bar or by tapping a hero on the map; picking a hero never opens a second dialog. ---- */
/** A small HP bar with the numbers. */
function pgHp(h){ const mh=maxHp(h);
 return `<div class="pg-stat"><span class="pg-bar hp"><i style="width:${clamp(h.hp/mh*100,0,100)}%"></i></span>
  <span class="small">${Tx('HP <b>{x}</b>/{mh}',{x:Math.max(0,h.hp),mh})}</span></div>`; }
/** Tiny HP and stress bars of a hero (a picture's caption: the numbers are in the line below or on the hero's page). */
function heroBarsHTML(h){ const s=Math.round(h.stress);
 return `<span class="ros-bars"><span class="pg-bar hp"><i style="width:${clamp(h.hp/maxHp(h)*100,0,100)}%"></i></span>
  <span class="pg-bar stress${s>=100?' hot':''}"><i style="width:${clamp(s/2,0,100)}%"></i></span></span>`; }
/** "Lantern Knight · Level 1". */
const heroClassLine=h=>`${CLASSES[h.cls].name} · ${Tx('Level {level}',{level:shownLevel(h)})}`;
/** The one flag a small row shows: what afflicts a hero, or why they are away. */
const heroStateTag=h=>h.affliction?`<span class="tag aff">${moodName(h.affliction)}</span>`
 :h.resting?`<span class="tag">${Tx('Resting')}</span>`:h.work?workTag(h):'';
/** The roster in the chosen sort order (UI.sort). */
function rosterSorted(){ return [...G.roster].sort((a,b)=>UI.sort==='stress'?b.stress-a.stress
 :UI.sort==='level'?b.level-a.level||b.xp-a.xp:a.name.localeCompare(b.name)); }
/** One hero in the list: portrait, name, class, tiny HP and stress bars, and a flag for afflicted or resting. */
function rosListRow(h){ const sel=h.id===UI.selHero;
 return `<div class="ros-row${sel?' sel':''}" tabindex="0" role="button" data-act="heroDetail" data-a1="${h.id}" data-a2="pick"
  aria-current="${sel}" aria-label="${esc(h.name)}">${portraitHTML(h.cls,'pg-pt')}
  <div class="ros-txt"><b>${esc(h.name)}</b><span class="small">${heroClassLine(h)}</span>${heroBarsHTML(h)}
   ${levelReady(h)?`<span class="tag lvl">↑ ${Tx('Level {x}',{x:h.level+2})}</span>`:''}
   ${heroStateTag(h)}
  </div></div>`; }
/** Draw the roster dialog. The list keeps its scroll; the hero page keeps its scroll only while it shows the same hero. */
/** Upright phones: on a hero's page the arrows step and the button leads back to the list (the window itself closes from the bar). */
function rosterFoot(n){ const st=(d,icon,aria)=>uiBtn({label:barIcon(icon),flat:true,act:'heroStep',a1:d,aria,cls:'ros-nav'});
 return !UI.rosOpen?'':uiFoot([{label:Tx('All heroes'),act:'rosterBack'}],{cls:'foot-up',
  info:n>1?`<span>${st(-1,'back',Tx('Previous hero'))}${st(1,'fwd',Tx('Next hero'))}</span>`:''}); }
function rosterDialog(){ const s=rosterSorted(); if(!heroById(UI.selHero||'')){ UI.selHero=s[0]?s[0].id:null; UI.rosOpen=false; }
 const old=$('#modal-root .ros'),h=heroById(UI.selHero||''),same=!!old&&old.dataset.hero===(h?h.id:'');
 const ls=old?old.querySelector('.ros-list').scrollTop:0,ds=same?old.querySelector('.ros-detail').scrollTop:0;
 const anim=!same||old.classList.contains('open')!==!!UI.rosOpen;
 const rest=G.roster.filter(x=>x.resting).length,aff=G.roster.filter(x=>x.affliction).length;
 const spare=G.trinkets.filter(t=>!G.roster.some(x=>x.trinkets.includes(t))).length;
 const sort=uiPick([['stress',Tx('Stress'),
   Tx('Most stressed first')],
  ['level',Tx('Level'),Tx('Highest level first')],['name',Tx('Name'),Tx('By name')]]
  .map(([k,n,tip])=>({label:n,act:'setSort',a1:k,pressed:UI.sort===k,title:tip})),Tx('Sort heroes'),'ros-sort');
 modal(`<div class="vmodal ros${UI.rosOpen?' open':''}${anim?' ros-anim':''}" data-vh="roster" data-hero="${h?h.id:''}">
  ${uiHead(Tx('Roster'),{more:pgChips([Tx('{length}/{rosterCap} heroes',{length:G.roster.length,rosterCap:rosterCap()}),rest?
    Tx('{rest} resting',{rest}):'',
   aff?{t:Tx('{aff} afflicted',{aff}),warn:1}:'',
   spare?Txn(spare,'{n} trinket in the trinket chest','{n} trinkets in the trinket chest'):''])})}
  ${h?`<div class="ros-split"><aside class="ros-list" aria-label="${Tx('Heroes')}">${sort}${s.map(rosListRow).join('')}</aside>
   <section class="ros-detail" data-is="${h.id}" aria-label="${esc(h.name)}">${heroPageHTML(h,s)}</section></div>`
   :pgWhy(Tx('No heroes remain. The stagecoach, mercifully, still runs.'))
    +uiBtn({label:Tx('Recruit at the Stagecoach'),act:'hubTab',a1:'coach',tone:'primary'})}
  ${rosterFoot(s.length)}</div>`,'villageRoster');
 const n=$('#modal-root .ros'); if(n&&h){ n.querySelector('.ros-list').scrollTop=ls; n.querySelector('.ros-detail').scrollTop=ds;
  const at=s.indexOf(h),L=s.length; heroFigure(h,L>1?[s[(at+1)%L],s[(at+L-1)%L]]:[]); } }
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
 if(!p)return `<div class="hp-lvl max"><div class="hp-lvl-top"><b>★ ${
   Tx('Level {level}',{level:shownLevel(h)})}</b>${levelPips(shownLevel(h),maxHeroLevel()+1)}
  <span class="small">${Tx('Max level')}</span></div></div>`;
 const ready=levelReady(h),why=levelUpWhy(h),next=h.level+2;
 const btn=ready?uiBtn({label:Tx('Level up'),act:'levelUpHero',a1:h.id,size:'sm',tone:'primary',disabled:!!why,
  aria:Tx('Raise {h} to Level {next}',{...heroTF(h),next})}):'';
 const title=ready?Tx('Ready for Level {next}',{next}):Tx('Level {level}',{level:shownLevel(h)});
 const note=`${ready?'':`${Tx('At Level {next}:',{next})} `}${levelUpPreview(h).join(' · ')}`
  +`${learnsFromVets(earnedLevel(h))?` · ${Tx('Learns from the veterans: +{catchUpXp} XP per expedition',
    {catchUpXp:TUNE.quests.catchUpXp})}`:''}`;
 return `<div class="hp-lvl${ready?' ready':''}"><div class="hp-lvl-top"><b>★ ${title}</b>
  <span class="pg-bar xp" role="img" aria-label="${
    Tx('{have} of {need} XP',{have:p.have,need:p.need})}"><i style="width:${Math.round(p.have/p.need*100)}%"></i></span>
  <span class="small">${Tx('{have}/{need} XP',{have:p.have,need:p.need})}</span>${btn}</div>
  <span class="small hp-lvl-next">${note}${ready&&why?` · ${why}`:''}</span></div>`; }
function heroPageHTML(h,s){ const c=CLASSES[h.cls];
 const nav=s.length>1?uiBtn({label:barIcon('back'),flat:true,act:'heroStep',a1:-1,aria:Tx('Previous hero'),cls:'ros-nav'})
  +uiBtn({label:barIcon('fwd'),flat:true,act:'heroStep',a1:1,aria:Tx('Next hero'),cls:'ros-nav'}):'';
 return `<div class="hp-head">${uiBtn({label:`‹ ${Tx('All heroes')}`,act:'rosterBack',flat:true,cls:'ros-back',
   aria:Tx('Back to the list')})}${nav}
   ${heroFigHTML(h)}<div class="hp-name"><h3>${esc(h.name)}</h3>
   <span class="hp-cls">${c.name} · <span class="hp-lv">${
     Tx('Level {level} {levelPips}',{level:shownLevel(h),levelPips:levelPips(shownLevel(h),maxHeroLevel()+1)})}</span></span></div>
   <div class="hp-sum"><p class="small">${c.desc}</p><div class="pg-tags">${heroTags(h)}</div>
    <div class="hp-bars">${pgHp(h)}${pgStress(h)}</div></div></div>
  ${heroLevelHTML(h)}${heroStatsHTML(h)}${heroKitHTML(h)}${heroGearHTML(h)}${heroTrinketsHTML(h)}${heroWorkHTML(h)}${heroDismissHTML(h)}`; }
/** The hero's numbers as tiles: the combat core always, resistances, and the odd modifiers only when a quirk or trinket sets them. */
function heroStatsHTML(h){ const st=heroStats(h),sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
 const tile=(k,v,tip)=>`<div class="hp-tile" title="${tip}"><b>${v}</b><span>${k}</span></div>`;
 const t=[tile(Tx('HP'),st.maxHp,Tx('Maximum HP')),tile(Tx('Damage'),`${st.dmg[0]}–${st.dmg[1]}`,Tx('Damage of a basic hit')),
  tile(Tx('Speed'),st.spd,Tx('Acts earlier in a round')),tile(Tx('Dodge'),st.dodge,Tx('Chance to avoid a hit')),
  tile(Tx('Protection'),`${st.prot}%`,Tx('Damage taken is cut by this much')),tile(Tx('Crit'),`${st.crit}%`,Tx('Chance of a critical hit')),
  tile(Tx('Skill dmg'),`${sg(st.dmgPct)}%`,Tx('Bonus to skill damage, healing, bleed and blight (Guild Hall training, trinkets)')),
  tile(Tx('Bleed res'),`${st.bleedRes}%`,Tx('Chance to shrug off bleeding (max {dotResMax}%)',{dotResMax:TUNE.combat.dotResMax})),
  tile(Tx('Blight res'),`${st.blightRes}%`,Tx('Chance to shrug off blight (max {dotResMax}%)',{dotResMax:TUNE.combat.dotResMax}))];
 if(st.acc)t.push(tile(Tx('Accuracy'),sg(st.acc),Tx('Added to every attack')));
 if(st.stressRes)t.push(tile(Tx('Stress taken'),`${sg(-st.stressRes)}%`,
  Tx('Stress from every source: −{levelRes}% per level above the first; quirks and trinkets add or remove more (never cut by more '
    +'than {maxRes}%)',{levelRes:TUNE.stress.levelRes,maxRes:TUNE.stress.maxRes})));
 if(st.healPct)t.push(tile(Tx('Healing'),`${sg(st.healPct)}%`,Tx('Healing this hero gives (Guild Hall training, trinkets)')));
 return `<div class="hp-tiles">${t.join('')}</div>`; }
/** Gear & training, read-only: level pips and what each level adds. Upgrades are bought at the Blacksmith and the Guild Hall. */
function heroGearHTML(h){ const st=heroStats(h);
 const adds={weapon:z=>Tx('+{x}–{x2} damage',{x:st.dmg[0]-z.dmg[0],x2:st.dmg[1]-z.dmg[1]}),
  armor:z=>`${Tx('+{x} HP',{x:st.maxHp-z.maxHp})} · ${Tx('+{x} dodge',{x:st.dodge-z.dodge})} · ${
    Tx('+{x}% protection',{x:st.prot-z.prot})}`,
  skill:z=>Tx('+{x}% damage, healing, bleed and blight',{x:st.dmgPct-z.dmgPct})};
 const row=k=>{ const lvl=h[k],max=Math.max(lvl,heroUpMax(k));
  return `<div class="hp-gear-t"><span class="pg-cell-k">${HERO_UP[k].label}</span>${levelPips(lvl,max)}
   <span class="small">${lvl?adds[k](heroStats({...h,[k]:0})):Tx('Not upgraded yet')}</span></div>`; };
 const where=b=>{ const v=vBuildOf(b); return villageHouses()[b]?uiBtn({label:`${v.n} ›`,act:'hubTab',a1:b,size:'sm'})
  :`<span class="small">${Tx('{v} not built',{v:v.n})}</span>`; };
 return `<h3 class="cz hp-h">${Tx('Gear & training')}</h3><div class="hp-gear">${Object.keys(HERO_UP).map(row).join('')}</div>
  <div class="hp-where"><span class="small">${Tx('Upgraded at')}</span>${where('smith')}${where('guild')}</div>`; }
/** Where a skill works, drawn like the battle line: the party's ranks 4·3·2·1 (front on the right, gold = can use it from there),
    then whom it reaches: the foes' ranks 1·2·3·4 (red), or a word for self, an ally, the whole party or every foe. */
function skillRanksHTML(s){ const dots=(on,order,cls)=>order.map(r=>`<i class="${on.includes(r)?cls:''}"></i>`).join('');
 const to=Array.isArray(s.to)?`<span class="sr-dots foe" title="${
   Tx('Hits foe rank {x}',{x:s.to.join(', ')})}">${dots(s.to,[1,2,3,4],'on')}</span>`
  :`<span class="sr-word">${{self:Tx('Self'),ally:Tx('Ally'),allA:Tx('Party'),allE:Tx('All foes')}[s.to]||s.to}</span>`;
 return `<span class="sr-line"><span class="sr-dots" title="${
   Tx('Usable from rank {x}',{x:s.from.join(', ')})}">${dots(s.from,[4,3,2,1],'on')}</span>
  <span class="sr-sep">›</span>${to}</span>`; }
/** Skills by the level that opens them: three from the start, then a fourth to choose, from Level 5 also the master (free swap). */
function heroKitHTML(h){ const st=heroStats(h),c=CLASSES[h.cls],sks=c.skills,busy=!!(G.expedition&&G.expedition.party.includes(h.id));
 const card=i=>{ const s=sks[i],open=skillOpen(h,i),on=heroHasSkill(h,i),pick=i>2,tap=pick&&open&&!on&&!busy,d=skillDmg(s,st);
  const tag=!open?`${barIcon('lock')} ${Tx('Level {level}',{level:skillLevel(i)})}`:pick?on?`✓ ${Tx('Chosen')}`:busy?'':Tx('Choose'):'';
  return `<div class="hp-skill${on?' on':''}${i===c.special.i?' special':''}${open?'':' shut'}${tap?'':' lock'}" ${tap
   ?`tabindex="0" role="button" data-act="pickSkill" data-a1="${h.id}" data-a2="${i}"
    aria-label="${Tx('Choose {skill}',{skill:esc(s.n)})}"`:''}>
   <div class="hs-top">${i===c.special.i?emblem(h.cls):''}<b>${s.n}</b><span class="hs-tag">${tag}</span></div>${skillRanksHTML(s)}
   <span class="hs-rules">${[...(d?[Tx('{x} damage',{x:d[0]+'–'+d[1]})]:[]),...skillFacts(s,st)].join(' · ')}</span>
   <span class="small">${s.desc}</span></div>`; };
 const row=(title,note,ids)=>`<div class="hs-row"><h4>${title}${note?` <span class="small">${note}</span>`:''}</h4><div class="hs-grid">${
   ids.map(card).join('')}</div></div>`;
 return `<h3 class="cz hp-h">${Tx('Skills')}</h3>
  <p class="small hp-hint">${Tx('Dots: your ranks 4·3·2·1 › the foes\' ranks 1·2·3·4.')}</p>
  ${row(Tx('The special'),c.special.say,[c.special.i])}
  ${row(Tx('Also from the start'),'',[0,1,2].filter(i=>i!==c.special.i))}
  ${row(Tx('Level {level}: a fourth skill, choose one',{level:skillLevel(3)}),busy?Tx('locked until the party returns')
    :skillOpen(h,3)?Tx('swap for free, any time in the village'):'',[3,4])}
  ${row(Tx('Level {level}: the master skill',{level:skillLevel(5)}),
    Tx('may take the place of the fourth'),[5])}`; }
/** What swapping in trinket t would change against each worn one ('' while a slot is free: nothing would be swapped out). */
function trinketDiff(h,t){ return h.trinkets.length<2?'':h.trinkets.map(eid=>{ const e=TRINKETS.find(x=>x.id===eid); if(!e)return '';
 const d=[...new Set([...Object.keys(t.mod),...Object.keys(e.mod)])].map(k=>{ const v=(t.mod[k]||0)-(e.mod[k]||0);
  return v?`${v>0?'+':''}${v} ${statName(k)}`:''; }).filter(Boolean).join(', ');
 return Tx('vs {e}: {x}',{e:e.n,x:d||Tx('no stat difference')}); }).filter(Boolean).join(' · '); }
/** Trinkets: worn first (Unequip), then the strongbox (Equip, with the difference), then those other heroes wear (dimmed). */
function heroTrinketsHTML(h){ const worn=h.trinkets,owner=tid=>G.roster.find(x=>x!==h&&x.trinkets.includes(tid));
 const ids=[...worn,...G.trinkets.filter(t=>!worn.includes(t)&&!owner(t)),...G.trinkets.filter(t=>!worn.includes(t)&&owner(t))];
 const row=tid=>{ const t=TRINKETS.find(x=>x.id===tid); if(!t)return ''; const on=worn.includes(tid),o=on?null:owner(tid);
  const diff=on||o?'':trinketDiff(h,t);
  const act=on?uiBtn({size:'sm',label:Tx('Unequip'),act:'unequipTrinket',a1:h.id,a2:tid})
   :o?`<span class="small">${Tx('Worn by {h}',{h:esc(o.name.split(' ')[0])})}</span>`
   :uiBtn({size:'sm',label:Tx('Equip'),act:'equipTrinket',a1:h.id,a2:tid,disabled:worn.length>=2});
  return `<div class="pg-row hp-trk${on?' on':''}${o?' pg-off':''}"><div class="pg-mid"><b>${t.n}</b>
   <span class="small">${t.d}${diff?` · <span class="gold">${diff}</span>`:''}</span></div><div class="pg-acts">${act}</div></div>`; };
 const free=ids.some(t=>!worn.includes(t)&&!owner(t));
 return `<h3 class="cz hp-h">${Tx('Trinkets')} <span class="small">${Tx('{length}/2 worn',{length:worn.length})}</span></h3>
  ${pgWhy(worn.length>=2&&free?Tx('Both slots are full: unequip one to equip another.'):'')}
  ${pgList(ids.map(row).filter(Boolean),Tx('None owned. The estate provides, eventually.'))}`; }
/** Dismiss, confirmed in place (no second dialog). */
function heroDismissHTML(h){ const c=dismissCost(h);
 return UI.heroAsk===h.id?`<div class="pg-up hp-dismiss"><span>${
   Tx('Dismiss {h}? They leave the village for good, and you pay them {c}g of severance.{x}',{...heroTF(h),c,x:G.gold<c?` ${
   Tx('You need {x}g more.',{x:c-G.gold})}`:''})}</span><span class="spacer"></span>
  ${uiBtn({label:`${Tx('Yes, dismiss')} · ${c}g`,act:'dismissYes',a1:h.id,size:'sm',tone:'danger',disabled:G.gold<c||!!h.work})}
  ${uiBtn({size:'sm',label:Tx('Keep'),act:'dismissNo',a1:h.id})}</div>`
  :`<div class="hp-foot">${uiBtn({label:Tx('Dismiss hero'),act:'dismissHero',a1:h.id,size:'sm',tone:'danger',disabled:!!h.work})}</div>`; }
registerFns({heroDetail, heroStep, rosterBack});
