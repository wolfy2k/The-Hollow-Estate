/* The Hollow Estate · js/village-roster.js
   The Roster dialog of the map village: the hero list and the hero page (stats, skills, gear, dismissing;
   its skills: village-skills.js, its trinkets: village-trinkets.js).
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
/** The flags a small row shows: what afflicts a hero, and where they are while away. */
const heroStateTag=h=>(h.affliction?`<span class="tag aff">${moodName(h.affliction)}</span>`:'')
 +(h.resting?restTag(h):h.work?workTag(h):'');
/** The roster in the chosen sort order (UI.sort). */
function rosterSorted(){ return [...G.roster].sort((a,b)=>UI.sort==='stress'?b.stress-a.stress
 :UI.sort==='level'?b.level-a.level||b.xp-a.xp:a.name.localeCompare(b.name)); }
/** The choice of that order, the same for every list of heroes (Roster, Blacksmith, Guild Hall). */
function heroSortHTML(){ return uiPick([['stress',Tx('Stress'),Tx('Most stressed first')],['level',Tx('Level'),Tx('Highest level first')],
  ['name',Tx('Name'),Tx('By name')]].map(([k,n,tip])=>({label:n,act:'setSort',a1:k,pressed:UI.sort===k,title:tip})),
  Tx('Sort heroes'),'ros-sort'); }
/** One hero in the list: portrait, name, class, tiny HP and stress bars, and a flag for afflicted or resting. */
function rosListRow(h){ const sel=h.id===UI.selHero;
 return `<div class="ros-row${sel?' sel':''}" tabindex="0" role="button" data-act="heroDetail" data-a1="${h.id}" data-a2="pick"
  aria-current="${sel}" aria-label="${esc(h.name)}">${portraitHTML(h.cls,'pg-pt')}
  <div class="ros-txt"><b>${esc(h.name)}</b><span class="small">${heroClassLine(h)}</span>${heroBarsHTML(h)}
   ${levelReady(h)?`<span class="tag lvl">↑ ${Tx('Level {x}',{x:h.level+2})}</span>`:''}
   ${heroStateTag(h)}
  </div></div>`; }
/** The two arrows to the page before and after (Roster, Archive); `says`: what each is called. */
function rosArrows(act,says){ const st=(d,icon,aria)=>uiBtn({label:barIcon(icon),flat:true,act,a1:d,aria,cls:'ros-nav'});
 return st(-1,'back',says[0])+st(1,'fwd',says[1]); }
/** Upright phones, the foot of an open page (Roster, Archive): the arrows step through `n` pages, the button `back` leads to the list
    (the window itself closes from the bar). */
function rosFoot(back,n,act,says){ return uiFoot([back],{cls:'foot-up',info:n>1?`<span>${rosArrows(act,says)}</span>`:''}); }
const heroSays=()=>[Tx('Previous hero'),Tx('Next hero')];
function rosterFoot(n){ return !UI.rosOpen?''
 :rosFoot({label:Tx('All heroes'),act:'rosterBack'},n,'heroStep',heroSays()); }
/** Draw the roster dialog. The list keeps its scroll; the hero page keeps its scroll only while it shows the same hero. */
function rosterDialog(){ const s=rosterSorted(); if(!heroById(UI.selHero||'')){ UI.selHero=s[0]?s[0].id:null; UI.rosOpen=false; }
 const old=$('#modal-root .ros'),h=heroById(UI.selHero||''),same=!!old&&old.dataset.hero===(h?h.id:'');
 const at=q=>{ const e=old&&old.querySelector(q); return e?e.scrollTop:0; }; // with nobody left there is neither list nor page
 const ls=at('.ros-list'),ds=same?at('.ros-detail'):0;
 if(!same){ UI.trkPick=null; UI.skillAt=undefined; } // a trinket half swapped does not wait for another hero or another visit
 const anim=!same||old.classList.contains('open')!==!!UI.rosOpen;
 const rest=G.roster.filter(x=>x.resting).length,aff=G.roster.filter(x=>x.affliction).length;
 const spare=G.trinkets.filter(t=>!G.roster.some(x=>x.trinkets.includes(t))).length;
 modal(`<div class="vmodal ros${UI.rosOpen?' open':''}${anim?' ros-anim':''}" data-vh="roster" data-hero="${h?h.id:''}">
  ${uiHead(Tx('Roster'))}
  <div class="ros-facts">${pgChips([Tx('{length}/{rosterCap} heroes',{length:G.roster.length,rosterCap:rosterCap()}),rest?
    Tx('{rest} resting',{rest}):'',
   aff?{t:Tx('{aff} afflicted',{aff}),warn:1}:'',
   spare?Txn(spare,'{n} spare trinket','{n} spare trinkets'):''])}</div>
  ${h?`<div class="ros-split"><aside class="ros-list" aria-label="${Tx('Heroes')}">${heroSortHTML()}${s.map(rosListRow).join('')}</aside>
   <section class="ros-detail" data-is="${h.id}" aria-label="${esc(h.name)}">${heroPageHTML(h,s)}</section></div>`
   :`<div class="ros-none">${pgWhy(Tx('No heroes remain. The stagecoach, mercifully, still runs.'))}
    ${uiBtn({label:Tx('Recruit at the Stagecoach'),act:'hubTab',a1:'coach',tone:'primary'})}</div>`}
  ${rosterFoot(s.length)}</div>`,'villageRoster');
 const n=$('#modal-root .ros'); if(n&&h){ n.querySelector('.ros-list').scrollTop=ls; n.querySelector('.ros-detail').scrollTop=ds;
  const i=s.indexOf(h),L=s.length; heroFigure(h,L>1?[s[(i+1)%L],s[(i+L-1)%L]]:[]); } }
/** Show a hero (from the list: 'pick', from the map: none, a redraw: 'again'); on a phone this opens the hero page. */
function heroDetail(id,from){ const h=heroById(id); if(!h)return;
 if(from!=='again'){ SFX.click(); UI.heroAsk=UI.trkPick=null; UI.skillAt=undefined; UI.rosOpen=true; }
 UI.selHero=id; rosterDialog(); }
/** Phones: back from the hero page to the list. */
function rosterBack(){ SFX.click(); UI.rosOpen=false; UI.heroAsk=UI.trkPick=null; rosterDialog(); }
/** The previous (-1) or next (+1) hero in the list's order, wrapping around. */
function heroStep(d){ const s=rosterSorted(),i=s.findIndex(h=>h.id===UI.selHero); if(s.length<2)return;
 heroDetail(s[(i+(+d||1)+s.length)%s.length].id,'step'); }
/* Left / right arrow keys step through the heroes while the Roster, expedition hero view, Archive or Stagecoach is open. */
document.addEventListener('keydown',e=>{ if((e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||!$('#modal-root .ros-detail'))return;
 const t=/** @type {any} */(e.target); if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
 e.preventDefault(); const d=e.key==='ArrowLeft'?-1:1;
 ($('#modal-root .exp-hero')?expHeroStep:$('#modal-root .arch')?archiveStep:$('#modal-root .coach')?coachStep:heroStep)(d); });
/** The level block: XP towards the next level and what it gives; once enough XP is in, the Level up button. ro: read-only view. */
function heroLevelHTML(h,ro=false){ const p=xpProgress(h);
 if(!p)return `<div class="hp-lvl max"><div class="hp-lvl-top"><b>★ ${
   Tx('Level {level}',{level:shownLevel(h)})}</b>${levelBars(shownLevel(h),maxHeroLevel()+1)}
  <span class="small">${Tx('Max level')}</span></div></div>`;
 const ready=levelReady(h),why=levelUpWhy(h),next=h.level+2;
 const btn=!ro&&ready?uiBtn({label:Tx('Level up'),act:'levelUpHero',a1:h.id,size:'sm',tone:'primary',disabled:!!why,
  aria:Tx('Raise {h} to Level {next}',{...heroTF(h),next})}):'';
 const title=ready?Tx('Ready for Level {next}',{next}):Tx('Level {level}',{level:shownLevel(h)});
 const note=`${ready?'':`${Tx('At Level {next}:',{next})} `}${levelUpPreview(h).join(' · ')}`
  +`${learnsFromVets(earnedLevel(h))?` · ${Tx('Learns from the veterans: +{catchUpXp} XP per expedition',
    {catchUpXp:TUNE.quests.catchUpXp})}`:''}`;
 return `<div class="hp-lvl${ready?' ready':''}"><div class="hp-lvl-top"><b>★ ${title}</b>
  <span class="pg-bar xp" role="img" aria-label="${
    Tx('{have} of {need} XP',{have:p.have,need:p.need})}"><i style="width:${Math.round(p.have/p.need*100)}%"></i></span>
  <span class="small">${Tx('{have}/{need} XP',{have:p.have,need:p.need})}</span>${btn}</div>
  <span class="small hp-lvl-next">${note}${!ro&&ready&&why?` · ${why}`:''}</span></div>`; }
/** The head of a hero's page: the figure, the name and the state. n: how many there are to step through (`step`); `back`, `all`: the way
 *  back to their list on a phone (omit when there is no list); `more`: lines under the class. */
function heroHeadHTML(h,n,{step='heroStep',back='rosterBack',all=Tx('All heroes'),more=''}={}){ const c=CLASSES[h.cls];
 const nav=n>1?rosArrows(step,heroSays()):'';
 const backBtn=back?uiBtn({label:`‹ ${all}`,act:back,flat:true,cls:'ros-back',aria:Tx('Back to the list')}):'';
 return `<div class="hp-head">${backBtn}${nav}
   ${heroFigHTML(h)}<div class="hp-name"><h3>${esc(h.name)}</h3>
   <span class="hp-cls">${c.name}<span class="hp-dot"> · </span><span class="hp-lv">${
     Tx('Level {level} {levelBars}',{level:shownLevel(h),levelBars:levelBars(shownLevel(h),maxHeroLevel()+1)})}</span></span></div>
   <div class="hp-sum">${more}<p class="small">${c.desc}</p><div class="pg-tags">${heroTags(h)}</div>
    <div class="hp-bars">${pgHp(h)}${pgStress(h,null,false,stressSay())}</div></div></div>`; }
function heroPageHTML(h,s){ return `${heroHeadHTML(h,s.length)}
  ${heroLevelHTML(h)}${heroStatsHTML(h)}${heroKitHTML(h)}${heroGearHTML(h)}${heroTrinketsHTML(h)}${heroWorkHTML(h)}${heroDismissHTML(h)}`; }
/** What stress does to a hero, for the word on the hero page. */
const stressSay=()=>Tx('At {resolve} a hero breaks: most gain an affliction, a few a virtue. At {max} the heart gives out: Death’s Door',
 {resolve:TUNE.stress.resolve,max:TUNE.stress.max});
/** The hero's numbers as tiles: the combat core always, resistances, and the odd modifiers only when a quirk or trinket sets them.
 *  Each says how the rule works, with this hero's own numbers (skillTarget, skillStatus, nextRound in combat-flow.js), on hover
 *  and on a tap, underlined like a quirk (tellAttrs). */
function heroStatsHTML(h){ const st=heroStats(h),sg=v=>(v>0?'+':v<0?'−':'')+Math.abs(v),C=TUNE.combat,S=TUNE.stress;
 const tile=(k,v,tip)=>`<div class="hp-tile" ${tellAttrs(tip,k)}><b>${v}</b><span class="tell">${k}</span></div>`;
 const foe=90,res=v=>({from:100,to:clamp(100-v,0,100)}); // the examples: most foes hit 85-90% of the time (data-enemies.js)
 const t=[tile(Tx('HP'),st.maxHp,Tx('At 0 HP the hero is at Death’s Door: each further hit has a {hit}% chance to kill, '
   +'bleeding and blight {dot}%. Any healing saves them',{hit:S.ddDeathHit,dot:S.ddDeathDot})),
  tile(Tx('Damage'),hitRange(st).join('–'),Tx('The base of every attack. Strong skills do more, weak ones less: the skill cards show '
   +'the real damage. The foe’s protection then lowers it')),
  tile(Tx('Speed'),st.spd,Tx('Decides who acts first. Every round each fighter gets speed + a random 0 to {n}, '
   +'and the highest goes first',
   {n:C.initRollMax})),
  tile(Tx('Dodge'),numT(st.dodge),Tx('Each point is 1% less chance to be hit: a foe’s {from}% attack hits this hero {to}% of the time',
   {from:foe,to:clamp(foe-st.dodge,C.hitMin,C.hitMax)})),
  tile(Tx('Protection'),`${numT(st.prot)}%`,Tx('Hits do {n}% less damage to this hero. Bleeding and blight ignore it',{n:st.prot})),
  tile(Tx('Crit'),`${sg(st.crit)}%`,Tx('Every attack skill has its own crit chance, and this is added to it. '
   +'A crit does {pct}% more damage and takes {calm} stress off every hero',
   {pct:Math.round((C.critMult-1)*100),calm:C.critKillStressHeal})),
  tile(Tx('Bleed resist'),`${numT(st.bleedRes)}%`,Tx('Lowers the chance to start bleeding: {from}% becomes {to}%. '
   +'Bleeding costs HP every turn',
   res(st.bleedRes))),
  tile(Tx('Blight resist'),`${numT(st.blightRes)}%`,Tx('Lowers the chance to be blighted: {from}% becomes {to}%. '
   +'Blight costs HP every turn',
   res(st.blightRes)))];
 if(st.acc)t.push(tile(Tx('Accuracy'),sg(st.acc),Tx('Changes the chance to hit of every attack by {x}%. '
  +'The foe’s dodge lowers it further',
  {x:sg(st.acc)})));
 if(st.stressRes)t.push(tile(Tx('Stress taken'),`${sg(-st.stressRes)}%`,
  Tx('Changes all stress this hero gains: {from} stress becomes {to}. Each level above the first gives −{lvl}%, the rest is quirks, '
   +'moods and trinkets',{from:20,to:Math.round(20*(1-st.stressRes/100)),lvl:S.levelRes})));
 if(st.healPct)t.push(tile(Tx('Healing'),`${sg(st.healPct)}%`,Tx('Healing skills of this hero restore this much more')));
 return `<div class="hp-tiles">${t.join('')}</div>`; }
/** Gear & training, read-only: level bars and what each level adds. Upgrades are bought at the Blacksmith and the Guild Hall. */
function heroGearHTML(h,ro=false){ const st=heroStats(h);
 const adds={weapon:z=>{ const d=hitRange(st),d0=hitRange(z); return Tx('+{x}–{x2} damage',{x:d[0]-d0[0],x2:d[1]-d0[1]}); },
  armor:z=>`${Tx('+{x} HP',{x:st.maxHp-z.maxHp})} · ${Tx('+{x} dodge',{x:st.dodge-z.dodge})} · ${
    Tx('+{x}% protection',{x:st.prot-z.prot})}`,
  skill:()=>`${Tx('+{x}% damage, bleed and blight',{x:h.skill*TUNE.combat.skillPct})} · ${
   Tx('+{x}% healing',{x:h.skill*TUNE.combat.skillHealPct})}`};
 const row=k=>{ const lvl=h[k],max=Math.max(lvl,heroUpMax(k));
  return `<div class="hp-gear-t"><span class="pg-cell-k">${heroUpName(k,lvl)}</span>${levelBars(lvl,max,HERO_UP[k].label)}
   <span class="small">${lvl?adds[k](heroStats({...h,[k]:0})):Tx('Not upgraded yet')}</span></div>`; };
 const where=b=>{ const v=vBuildOf(b); return villageHouses()[b]?uiBtn({label:`${v.n} ›`,act:'hubTab',a1:b,size:'sm'})
  :`<span class="small">${Tx('{v} not built',{v:v.n})}</span>`; };
 return `<h3 class="cz hp-h">${Tx('Gear & training')}</h3><div class="hp-gear">${Object.keys(HERO_UP).map(row).join('')}</div>${
  ro?'':`<div class="hp-where"><span class="small">${Tx('Upgraded at')}</span>${where('smith')}${where('guild')}</div>`}`; }
/** Dismiss, confirmed in place (no second dialog). */
function heroDismissHTML(h){ const c=dismissCost(h);
 return UI.heroAsk===h.id?`<div class="pg-up hp-dismiss"><span>${
   Tx('Dismiss {h}? They leave the village for good, and you pay them {c}g of severance.{x}',{...heroTF(h),c,x:G.gold<c?` ${
   Tx('You need {x}g more.',{x:c-G.gold})}`:''})}</span><span class="spacer"></span>
  ${uiBtn({size:'sm',label:Tx('Keep'),act:'dismissNo',a1:h.id})}
  ${uiBtn({label:`${Tx('Dismiss')} · ${gFmt(c)}`,act:'dismissYes',a1:h.id,size:'sm',tone:'danger',disabled:G.gold<c||!!h.work})}</div>`
  :`<div class="hp-foot">${uiBtn({label:Tx('Dismiss hero'),act:'dismissHero',a1:h.id,size:'sm',tone:'danger',disabled:!!h.work})}</div>`; }
/** Living party heroes in expedition order, for stepping through them in the read-only hero view. */
function expHeroParty(){ if(!EXP)return [];
 return EXP.combat?EXP.combat.heroes.filter(u=>!u.dead&&u.hero).map(u=>u.hero):partyHeroes(); }
/** Read-only hero view opened from a nameplate during an expedition (exploration or combat). */
function expHeroOpen(id,from=''){ const party=expHeroParty(),h=party.find(x=>x.id===id)||party[0]; if(!h)return;
 const old=$('#modal-root .exp-hero'),same=!!old&&old.dataset.hero===h.id;
 if(from!=='again'){ SFX.click(); UI.skillAt=undefined; }
 UI.expHero=h.id;
 const u=EXP&&EXP.combat&&EXP.combat.heroes.find(x=>x.hero&&x.hero.id===h.id);
 const view=u?{...h,hp:Math.max(0,Math.round(u.hp))}:h;
 const detail=`${heroHeadHTML(view,party.length,{step:'expHeroStep',back:''})}${heroLevelHTML(view,true)}${
  heroStatsHTML(view)}${heroKitHTML(view,true)}${heroGearHTML(view,true)}${heroTrinketsHTML(view,true)}`;
 modal(`<div class="exp-hero${same?'':' ros-anim'}" data-hero="${h.id}">
  ${uiHead(Tx('Hero'))}
  <section class="ros-detail" data-is="${h.id}" aria-label="${esc(h.name)}">${detail}</section>
  ${uiFoot([{label:Tx('Close'),act:'closeModal',tone:'primary'}],
    {cls:'foot-up',info:party.length>1?`<span>${rosArrows('expHeroStep',heroSays())}</span>`:''})}</div>`);
 const m=$('#modal-root .modal'); if(m&&!same)m.scrollTop=0;
 const i=party.indexOf(h),n=party.length;
 heroFigure(h,n>1?[party[(i+1)%n],party[(i+n-1)%n]]:[]); }
/** Step to the previous (-1) or next (+1) party hero in the expedition read-only view. */
function expHeroStep(d){ const party=expHeroParty(),i=party.findIndex(h=>h.id===UI.expHero); if(party.length<2)return;
 expHeroOpen(party[(i+(+d||1)+party.length)%party.length].id,'step'); }
registerFns({heroDetail, heroStep, rosterBack, expHeroStep});
