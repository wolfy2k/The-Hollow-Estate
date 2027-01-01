/* The Hollow Estate · js/village-coach.js
   The page of the Stagecoach. Like every house page: its facts, its upgrade, then what it is for: this week's arrivals on the left and
   the whole page of the chosen one beside them (figure, numbers, skills with their Preview), before anybody is hired. The hero's page
   is made of the pieces of the Roster (village-roster.js, village-skills.js); the rules (recruit, shuffleCoach) stay in hub-roster.js.
   The window scrolls as a whole and Recruit stands at its foot. Phones: the list and the hero one at a time, as in the Roster;
   upright ones have the arrows and the way back at the foot too.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The arrival whose page is open: the one chosen, else the first off the coach. */
const coachSel=()=>G.coach.find(h=>h.id===UI.coachHero)||G.coach[0];
/** Phones: the list and the hero take turns (css/village.css, .coach). */
const coachTurns=()=>innerWidth<=760;
let _coachPage='',_coachTop=0; // phones: whose page is shown ('' = the list) and how far the list was scrolled
/** Classes of the window, asked for before it is drawn: opened anew it starts with the list. */
function coachClass(){ if(!$('#modal-root .coach')){ UI.coachOpen=false; UI.skillAt=undefined; _coachPage=''; _coachTop=0; }
 return ` coach${UI.coachOpen&&G.coach.length?' open':''}`; }
/** What a new face would mean for the roster: nobody of this class yet, or how many. */
function coachHaveHTML(h){ const n=G.roster.filter(x=>x.cls===h.cls).length;
 return n?`<span class="small">${Tx('{n} in your roster',{n})}</span>`:`<span class="small gold">${Tx('New to your roster')}</span>`; }
/** One arrival in the list: who, what sets them apart from another of the class, and the price. */
function coachRow(h){ const sel=h===coachSel(),cost=recruitCost(h);
 const marks=h.quirks.map(k=>`<span class="tag ${byKey(QUIRKS_POS,k)?'pos':'neg'}">${quirkName(k)}</span>`).join('');
 return `<div class="ros-row${sel?' sel':''}" tabindex="0" role="button" data-act="coachPick" data-a1="${h.id}"
  aria-current="${sel}" aria-label="${esc(h.name)}, ${heroClassLine(h)}">${portraitHTML(h.cls,'pg-pt')}
  <div class="ros-txt"><b>${esc(h.name)}</b><span class="small">${heroClassLine(h)}</span>${coachHaveHTML(h)}
   ${marks?`<span>${marks}</span>`:''}</div><span class="arch-g gold">${cost?gFmt(cost):Tx('Free')}</span></div>`; }
/** Which classes may still come (not those standing here already), and which wait for a quest. */
function coachMissingHTML(){ const names=new Set(G.roster.concat(G.coach).map(h=>h.cls));
 const missing=Object.keys(CLASSES).filter(c=>!names.has(c));
 const come=missing.filter(classAvailable).map(c=>CLASSES[c].name),bound=missing.length-come.length;
 return !missing.length?'':`<p class="small pg-note">${[
  come.length?Tx('The coach can still bring you: {x}.',{x:come.join(', ')}):'',
  bound?Txn(bound,'{n} more class must be freed on a quest.','{n} more classes must be freed on quests.'):'']
  .filter(Boolean).join(' ')}</p>`; }
/** Send this week's arrivals away for a new set. */
function coachShuffleHTML(){ const sh=shuffleCost();
 return `<div class="pg-up pg-tool"><div class="pg-up-txt"><b>${Tx('Shuffle the recruits')}</b>
   <span class="small">${Tx('Send this week’s coach away and meet a fresh set. Each shuffle in a week costs {shuffleStep}g '
     +'more.',{shuffleStep:TUNE.shop.shuffleStep})}</span></div>
   ${pgBuy({label:`${Tx('Shuffle')} · ${gFmt(sh)}`,act:'shuffleCoach'},sh)}</div>`; }
/** The page of an arrival: the hero page without what only your own heroes have (XP, gear, trinkets, Dismiss). */
function coachHeroHTML(h){ return `<section class="ros-detail" data-is="${h.id}" aria-label="${esc(h.name)}">${
 heroHeadHTML(h,G.coach.length,{step:'coachStep',back:'coachBack',all:Tx('All recruits'),
  more:`<p class="role-line">${roleLine(h.cls)}</p>${coachHaveHTML(h)}`})}${heroStatsHTML(h)}${heroKitHTML(h)}</section>`; }
/** The foot: who it is about, or why it cannot be, and the button that hires. Upright phones (.ph; the rest is .pc): the arrows and the
    way back to the list stand there as in the Roster (rosFoot), and Recruit says the price or the reason itself. */
function coachFoot(h){ const cost=recruitCost(h),full=G.roster.length>=rosterCap(),many=G.coach.length>1;
 const why=full?Tx('The roster is full'):goldShort(cost);
 const say=Tx('Recruit {h}{cost}',{...heroT(h),cost:cost?` · ${gFmt(cost)}`:''});
 return uiFoot([{label:Tx('All recruits'),act:'coachBack',cls:'ph'},
  {label:`<span class="pc">${say}</span><span class="ph">${Tx('Recruit')}<small>${why||(cost?gFmt(cost):Tx('Free'))}</small></span>`,
   act:'recruit',a1:G.coach.indexOf(h),tone:'primary',disabled:!!why,
   aria:Tx('Recruit {h}, {name}, {cost} gold',{...heroTF(h),name:CLASSES[h.cls].name,cost})}],
  {cls:many?'':'solo',info:`<span class="pc">${esc(h.name)}</span><span class="pc${why?' warn':''}">${why||heroClassLine(h)}</span>${
   many?`<span class="ph">${rosArrows('coachStep',heroSays())}</span>`:''}`}); }
function pageCoach(up){ const h=coachSel(),full=G.roster.length>=rosterCap();
 return pgChips([Tx('Roster {length}/{rosterCap}',{length:G.roster.length,rosterCap:rosterCap()}),
   {t:Tx('{x} recruits a week, one always Level 1',{x:3+G.upgrades.coach}),
    tip:Tx('With fewer than four ready heroes, a new recruit comes as soon as you take one on.')},
   Tx('Level 1 is free, +{recruitPerLevel}g per level above',{recruitPerLevel:TUNE.shop.recruitPerLevel})])+up
  +(full?`<div class="pg-full">${pgWhy(houseAtTop('coach')?Tx('The roster is full. Dismiss a hero to make room.')
   :Tx('The roster is full. Dismiss a hero or upgrade the Stagecoach to make room.'))}${
   uiBtn({size:'sm',label:Tx('Open the Roster'),act:'villageRoster'})}</div>`:'')
  +(h?`<div class="coach-split"><aside class="ros-list" aria-label="${Tx('Recruits')}">${G.coach.map(coachRow).join('')}${
    coachMissingHTML()}${coachShuffleHTML()}</aside>${coachHeroHTML(h)}</div>${coachFoot(h)}`
   :`<p class="small pg-empty">${Tx('No recruits this week. The coach comes again next week.')}</p>${
    coachMissingHTML()}${coachShuffleHTML()}`); }
/** The window was drawn: see to the figure, and on a phone to where the page begins. */
function coachShown(){ const h=coachSel(),l=G.coach,m=$('#modal-root .modal'); if(!m||!h)return;
 const now=UI.coachOpen&&coachTurns()?h.id:''; if(now!==_coachPage){ m.scrollTop=now?0:_coachTop; _coachPage=now; }
 const at=l.indexOf(h),n=l.length; heroFigure(h,n>1?[l[(at+1)%n],l[(at+n-1)%n]]:[]); }
/** Look at an arrival (on a phone this opens their page). */
function coachPick(id){ const m=$('#modal-root .modal'); SFX.click(); if(m&&!UI.coachOpen)_coachTop=m.scrollTop;
 UI.coachHero=id; UI.coachOpen=true; UI.skillAt=undefined; villageModal('coach'); }
/** Phones: back from the hero to the list. */
function coachBack(){ SFX.click(); UI.coachOpen=false; villageModal('coach'); }
/** The previous (-1) or next (+1) arrival, wrapping around. */
function coachStep(d){ const l=G.coach,h=coachSel(); if(l.length>1)coachPick(l[(l.indexOf(h)+(+d||1)+l.length)%l.length].id); }
/** Draw the page a hero is on again: the expedition view, the Roster for your own, or the Stagecoach for an arrival. */
function heroAgain(id){ if($('#modal-root .exp-hero'))expHeroOpen(id,'again');
 else if(heroById(id))heroDetail(id,'again'); else villageModal('coach'); }
registerFns({coachPick,coachBack,coachStep});
