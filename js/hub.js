/* The Hollow Estate · js/hub.js
   Title screen, campaign start/continue, and the village's shared pieces (narrator line, checklist, notice board).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== TITLE & HUB ============================== */
function render(){ // a re-render rebuilds the DOM: put keyboard focus back on the same control
 const f=/** @type {any} */(document.activeElement),fa=f&&f.dataset&&f.dataset.act?[f.dataset.act,f.dataset.a1,f.dataset.a2]:null,scr=UI.screen;
 // painted backdrop layer (body::before) + snow between painting and cards
 document.body.classList.toggle('bg-village',scr==='hub'); if(scr!=='hub')document.body.classList.remove('board-beside');
 if(scr!=='hub'&&$('#modal-root .vmodal'))closeModal(); // a village page never follows the player out of the village
 snowWake(); if(scr!=='hub')villageWalksEnd();
 if(UI.screen==='title')renderTitle();
 else if(UI.screen==='hub')villageArrive();
 else if(UI.screen==='expedition'){ void imgAll(); renderExpedition(); }
 if(fa&&scr!=='expedition'&&scr!=='title'){ const n=$$('#app [data-act]').find(e=>e.dataset.act===fa[0]&&e.dataset.a1===fa[1]&&e.dataset.a2===fa[2]);
  if(n&&n.focus)n.focus({preventScroll:true}); } }
function renderTitle(){ const saved=load(); if(saved&&saved.settings){G=saved;applySettings();G=null;}
 $('#app').innerHTML=`<div class="title-screen"><div class="title-art"><i></i></div>
  <div class="title-vignette"></div>${fsBtn({flat:true,cls:'title-fs'},false)}
  <span class="title-ver small">${Tx('Version {version}',{version:esc(gameVersion())})}${
   gameBuilt()?`<br>${gameBuilt()}`:''}</span>
  <div class="title-glow"></div><div class="title-fog"></div><div class="title-box">
  <div class="game-sub">${Tx('BENEATH THE MOUNTAIN')} · ${Tx('EST. NEVER')}</div>
  <h1 class="game-title">${Tx('THE HOLLOW<br>ESTATE')}</h1>
  <p class="title-quote">${Tx('“The estate has kept its table set for thirty winters. Tonight, you are expected.”')}</p>
  ${saveCorrupt&&!saved?`<p class="red" style="margin-top:14px;text-shadow:0 2px 8px #000">${
    Tx('The old ledger was damaged beyond reading. A clean one has been opened.')}</p>`:''}
  <p class="small" style="margin-top:16px;text-shadow:0 2px 8px #000">${
    Tx('A gothic party RPG of lantern-light, stress and permadeath.')} ${Tx('Progress is saved in this browser.')}</p></div>
 ${uiFoot([saved&&{label:Tx('Continue — Week {week}',{week:saved.week}),act:'continueGame',tone:'primary'},
   {label:Tx('New campaign'),act:'newGame',tone:saved?'':'primary'},{label:Tx('How to play'),act:'showHelp'},
   {label:Tx('Settings'),act:'showSettings'}],{lead:true,cls:'title-bar'})}</div>`; }
function titleParallax(e,el){ if(reducedMotion())return;
 const r=el.getBoundingClientRect();
 const dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
 el.style.setProperty('--px',(dx*-16).toFixed(1)+'px');
 el.style.setProperty('--py',(dy*-10).toFixed(1)+'px'); }
function newGame(){ audio(); SFX.bell();
 if(load()){ confirmModal(
   Tx('Begin a new campaign? The old village, its heroes and its graves will be forgotten.'),()=>{
    localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup'); G=null; EXP=null; closeModal(); newGame(); },
   Tx('Begin a new campaign')); return; }
 G=freshGame(); recClear(); G.stageSeen=0; G.salt=villageHash(G.roster.map(h=>h.name).join());
 applySettings(); refreshCoach(); EXP=null; save(); UI.screen='hub'; render();
 if(!G.seenIntro){ G.seenIntro=true; save();
   whenVillage(()=>narratorModal(
     Tx('You have been elected reeve of a ruined village, chiefly because nobody else raised a hand. It has stood empty '
     +'for thirty winters. Four heroes are stamping their feet at the gate, only one road leads out, and somewhere along it waits a '
     +'problem with excellent posture.'),Tx('To the village'))); } }
function continueGame(){ G=load(); if(!G){newGame();return;}
 muted=!!G.muted; applySettings(); audio(); if(roadWait(continueGame)){ G=null; return; }
 if(G.expedition&&!G.expedition.over){ EXP=deserializeExp(G.expedition); UI.screen='expedition'; }
 else { if(G.expedition&&G.expedition.over){G.expedition=null;save();} UI.screen='hub'; }
 render(); }
/** Village action used by buttons outside the map (Notice Board, Recruit): opens the house that owns that page. */
function hubTab(t,place){ villageTab(t,place); }
/** The narrator's line on the Notice Board. */
/** The village narrator speaks of the place that still has something to tell. */
function hubNarratorLine(){ const ls=questLocations().filter(l=>!l.prison||!prisonEmpty(l)),boss=openBoss();
 if(!ls.length)return Tx('The Mountain Road is the only way out of the village. See how far it carries you.');
 if(boss)return place(boss).hubOpen;
 const won=l=>{ const b=MISSIONS.find(m=>l.missions.includes(m.id)&&m.objective==='boss'); return !!b&&bossWon(b); };
 const l=ls.find(x=>!x.prison&&!won(x))||ls.find(x=>x.prison),words=x=>PLACES[x.prison?'prison':x.id];
 return l?words(l).hubRead:words(ls[ls.length-1]).hubWon; }
function exitToTitle(){ SFX.click(); closeModal(); saveAside(); EXP=null; stageCut();
 resetSceneAfterRun(); // left in the middle of a walk: Continue finds a stage at rest
 UI.vBoardOpen=false; UI.screen='title'; render(); }
/** Build mode with the plan tray open (Notice Board rows for buildings not raised yet). */
function hubBuild(){ SFX.click(); villageBuildOn(true); }
/** One line for the board's "What you can do" tiles. `k` groups lines into one tile (a house id, or 'h'+hero id);
    the first line of a group gives its title `t`, art (`img` asset, or `hero` for a portrait), action and `a1`.
    `up` = a house upgrade (houses with nothing else to offer share one "Upgrades" tile); `hot` = urgent. */
const need=(k,t,s,a,a1,o={})=>({k,t,s,a,a1,img:'',hero:null,hot:false,up:false,lvl:false,...o});
const nHeroes=n=>Txn(n,'<b>{n}</b> hero','<b>{n}</b> heroes');
const houseNeed=(id,s,o={})=>need(id,vBuildOf(id).n,s,'hubTab',id,{img:vBuildOf(id).img,...o});
const resStr=c=>Object.entries(c).map(([k,v])=>`${v} ${k==='crests'?'◆':'♟'}`).join(' + ');
/** Urgent, and only what can be acted on now: raising a free house, restocking low provisions, easing a hero
    near breaking, curing an affliction. (The house labels still warn about what cannot be fixed yet.) */
function needsUrgent(hs,ready){ const r=[],first=h=>esc(h.name.split(' ')[0]);
 if(!hs.coach)r.push(need('coach',Tx('Stagecoach'),Tx('Not raised — build it (free) so recruits can arrive'),'hubBuild',null
   ,{img:'v-coach',hot:1}));
 if(!hs.shop)r.push(need('shop',Tx('Supplies'),Tx('Not raised — build it (free) to buy supplies'),'hubBuild',null,{img:'v-shop',hot:1}));

 if(anyLocationDiscovered()&&!hs.board&&!villageBusyWhy())r.push(need('board',Tx('Notice Board'),
   Tx('Not raised — advice, quest notices and what the village still needs'),'hubBuild',null,{img:'v-board',hot:1}));
 const low=storeRestockable().map(k=>PROVISIONS[k].n.toLowerCase());
 if(low.length)r.push(houseNeed('shop',Tx('The Supplies house is nearly out of {x}',{x:listAnd(low)}),{hot:1}));
 // an affliction that can be cured now goes to the Sanitarium only: a rest in the Abbey would put the cure off by a week
 const cure=cureCan();
 for(const h of ready.filter(x=>x.stress>=TUNE.stress.near&&!cure.includes(x))){
  const at=['abbey','tavern'].find(k=>reliefCan(k).includes(h)),x=Math.round(h.stress);
  if(at)r.push(need('h'+h.id,first(h),`${h.affliction?`${esc(moodName(h.affliction))} · ${Tx('{x} stress',{x})}`
   :h.stress>=TUNE.stress.resolve?Tx('{x} stress — at breaking point',{x}):Tx('{x} stress — near breaking',{x})} · ${
    Tx('ease it at the {n}',{n:vBuildOf(at).n})}`,
   'hubTab',at,{hero:h,hot:1})); }
 for(const h of cure)r.push(need('h'+h.id,first(h),`${esc(moodName(h.affliction))} · ${
   Tx('cure at the Sanitarium ({cost}g)',{cost:sanCost('aff',h)})}`,
  'hubTab','sanitarium',{hero:h,hot:1}));
 return r; }
/** Heroes with enough XP for the next level: the tile opens their page, where the Level up button waits. */
function needsLevels(){ return G.roster.filter(h=>levelReady(h)&&!levelUpWhy(h)).map(h=>need('h'+h.id,esc(h.name.split(' ')[0]),
 `${Tx('Ready for <b>Level {x}</b>',{x:h.level+2})} · ${Tx('level up on their page')}`,'heroDetail',h.id,{hero:h,lvl:1})); }
/** What the houses can do for you now: recruits, relief, treatment, gear and training, house upgrades. */
function needsHouses(hs){ const r=[];
 if(hs.coach&&G.coach.length&&G.roster.length<rosterCap()){ const n=G.coach.length;
  r.push(houseNeed('coach',`${Txn(n,'<b>{n}</b> recruit waiting','<b>{n}</b> recruits waiting')} · ${Tx('Level 1 recruits are free')}`)); }
 for(const k of ['tavern','abbey']){ const who=reliefCan(k),n=who.length;
  if(n)r.push(houseNeed(k,`${k==='tavern'?Tx('{who} can drink off stress',{who:nHeroes(n)}):Tx('{who} can pray off stress',{who:nHeroes(n)})} · ${
    Tx('from {cost}g',{cost:Math.min(...who.map(h=>reliefCost(k,h)))})}`)); }
 const q=quirkCan().length; if(q)r.push(houseNeed('sanitarium',Tx('{nHeroes} can shed a bad quirk',{nHeroes:nHeroes(q)})));
 for(const [b,what] of /** @type {[string,(who:string)=>string][]} */([
  ['smith',who=>Tx('{who} can upgrade weapon or armour',{who})],['guild',who=>Tx('{who} can train a skill',{who})]])){ const can=forgeCan(b);
  if(!can.length)continue; const open=can.flatMap(h=>FORGE_KEYS[b].filter(k=>!heroUpWhy(h,k)).map(k=>heroUpCost(h,k)));
  r.push(houseNeed(b,`${what(nHeroes(can.length))} · ${Tx('from {x}g',{x:Math.min(...open)})}`)); }
 for(const u of upgradesReady())r.push(houseNeed(u.id,`${
   Tx('Upgrade to Level {x}',{x:shownHouseLevel(u.id)+1})} · ${gems(resStr(upCost(u)))}`,
  {up:1,cost:gems(resStr(upCost(u)))}));
 return r; }
/** Gold to spend elsewhere: buildings you can afford, spare trinkets someone can wear, curios you can pay for. */
function needsSpend(hs,ready){ const r=[];
 const plans=villagePlansReady();
 if(plans.length)r.push(need('build',Tx('Build'),plans.map(b=>`${b.n} <span class="gold">${gFmt(villageCost(b.id))}</span>`).join(' · '),
  'hubBuild',null,{img:plans[0].img}));
 const spare=G.trinkets.filter(tid=>!G.roster.some(x=>x.trinkets.includes(tid)));
 const wearer=ready.find(h=>h.trinkets.length<2)||G.roster.find(h=>h.trinkets.length<2);
 if(spare.length&&wearer)r.push(need('trinkets',
   Tx('Spare trinkets'),Txn(spare.length,'<b>{n}</b> trinket nobody wears','<b>{n}</b> trinkets nobody wears'),
  'heroDetail',wearer.id,{hero:wearer}));
 const price=TUNE.shop.trinketPrice,sale=hs.shop&&G.gold>=price?shopOffer().length:0;
 if(sale)r.push(houseNeed('shop',`${Txn(sale,'<b>{n}</b> trinket for sale this week','<b>{n}</b> trinkets for sale this week')} · ${
   Tx('{price}g each',{price})}`));
 return r; }
/** One tile: art, title, its lines, a chevron; the whole tile is the button. */
function needTileHTML(g){ const ic=g.fig||(g.hero?portraitHTML(g.hero.cls):`<img
  decoding="sync" class="need-art" src="assets/${g.img}.webp" alt="">`);
 const aria=esc((g.t+': '+g.lines.join('; ')).replace(/<[^>]+>/g,''));
 return `<div class="need${g.hot?' hot':g.lvl?' lvl':''}" role="button" tabindex="0" data-act="${g.a}"${g.a1!=null?` data-a1="${g.a1}"`:''}
  aria-label="${aria}"><span class="need-ic">${ic}</span><span class="need-txt"><b>${g.t}</b>
  ${g.lines.map(l=>`<span class="small">${l}</span>`).join('')}</span><span class="need-go" aria-hidden="true">›</span></div>`; }
/** Houses whose only offer is an upgrade share one tile of chips (one per house). */
function needUpsHTML(ups){ if(!ups.length)return '';
 return `<div class="need need-ups"><span class="need-ic"><img
  decoding="sync" class="need-art" src="assets/${ups[0].img}.webp" alt=""></span>
  <span class="need-txt"><b>${Tx('Upgrades you can afford')}</b><span class="need-chips">${ups.map(u=>`<span class="need-chip" role="button"
   tabindex="0" data-act="hubTab" data-a1="${u.a1}">${u.t} <span class="small">${u.cost}</span></span>`).join('')}</span></span></div>`; }
/** Compute grouped village action tiles, upgrade-only houses, ready count, and urgency. */
function villageNeeds(){ const ready=G.roster.filter(heroReady),hs=villageHouses(),groups=new Map();
 for(const n of [...visitNeed(),...needsUrgent(hs,ready),...needsLevels(),...needsHouses(hs),...worksNeeds(),...needsSpend(hs,ready)]){ const g=groups.get(n.k);
  if(g){ g.lines.push(n.s); g.hot=g.hot||n.hot; g.lvl=g.lvl||n.lvl; g.onlyUp=g.onlyUp&&n.up; } else groups.set(n.k,{...n,lines:[n.s],onlyUp:n.up}); }
 const all=[...groups.values()],tiles=all.filter(g=>!g.onlyUp),ups=all.filter(g=>g.onlyUp);
 return {ready,tiles,ups,hot:all.some(g=>g.hot)}; }
/** The one piece of advice on the Notice Board: the first thing about this village that would make the next expedition safer. */
function boardAdvice(){ const ready=G.roster.filter(heroReady),hs=villageHouses(),best=pathBest(),S=TUNE.stress;
 if(ready.length<4)return G.coach.length&&G.roster.length<rosterCap()
  ?Tx('An expedition needs four heroes. Recruit at the Stagecoach before you open the Road Gate.')
  :Tx('Four heroes march, no fewer. Let the others finish their rest first.');
 const four=strongestParty().map(heroById).filter(Boolean),worn=four.filter(h=>h.stress>=S.near).sort((a,b)=>b.stress-a.stress)[0];
 if(worn)return ready.length>4&&ready.some(h=>!four.includes(h)&&h.stress<S.near)
  ?Tx('{h} carries {x} stress. Leave them at home this week and take somebody calmer.',{...heroT(worn),x:Math.round(worn.stress)})
  :Tx('{h} carries {x} stress, and nobody calmer is ready. A short expedition is wiser than a long one.',
    {...heroT(worn),x:Math.round(worn.stress)});
 const ids=four.map(h=>h.id),hard=four.length===4&&FIT_LABELS.indexOf(roadFitAt(ids,best).label)>1,start=advisedStart(ids,best);
 if(hard)return !best?Tx('The road is hard for your best four. Better gear and higher levels come first.')
  :start?Tx('Camp {best} is still a hard start for your best four. Start at Camp {x}, or improve their gear first.',{best,x:start})
  :Tx('Camp {best} is still a hard start for your best four. Start at the village edge, or improve their gear first.',{best});
 if(villagePlansReady().length||upgradesReady().length)
  return Tx('The builders are idle. Give them a job before you march: it is done when the week turns.');
 const own=!!ownStock(),r=restockPlan(own); if(hs.shop&&!r.full&&r.cost)
  return own?Tx('The Supplies house is short of what you pack yourself. Restock there before you march.')
   :Tx('The Supplies house is short of the usual pack. Restock there before you march.');
 if(forgeCan('smith').length)return Tx('There is gold to spare. Better weapons and armour make the next camps easier.');
 return best?Tx('Your best four are fit for Camp {best}. Every camp beyond it pays more than the last.',{best})
  :Tx('Reach the first camp and ride home from it: heroes learn from that too.'); }
/** The body of the Notice Board: advice, what cannot wait (a visitor, urgent tiles), the notices, then "What you can do": each house's
 *  offer and gold to spend. No foot: Embark is in the bar right below it. */
function villageBoardHTML(notices){ const {tiles,ups}=villageNeeds(),now=tiles.filter(g=>g.hot||g.k==='visit');
 const sec=(t,h)=>`<h4 class="vb-sec">${t}</h4><div class="vb-needs">${h}</div>`,rest=tiles.filter(g=>!now.includes(g));
 const more=rest.map(needTileHTML).join('')+needUpsHTML(ups);
 return `<p class="small vb-advice"><b>${Tx('Advice')}</b> ${boardAdvice()}</p>${
  now.length?sec(Tx('Needs you now'),now.map(needTileHTML).join('')):''}${notices}${
  more||!now.length?sec(Tx('What you can do'),more
   ||`<p class="small vb-quiet">${Tx('Nothing waits in the village. The road does.')}</p>`):''}`; }
/** A quest's goal in a few words (the line under its card). */
function questGoal(m){ return SUMMIT_GOALS[m.objective]?SUMMIT_GOALS[m.objective](m):m.objective==='gather'?
  Tx('Recover {need} relics',{need:m.need})
 :m.objective==='captive'?Tx('Defeat {foeShort}, free the prisoner',{foeShort:m.foeShort}):m.objective==='boss'?place(m).bossGoal
 :Tx('Explore {need} of {rooms} rooms',{need:m.need,rooms:m.rooms}); }
/** When the next notice is pinned, spoiler-free ('' when every notice is up). */
function questNextLine(){ const q=G.quests,next=nextTimedQuest();
 if(next){ const n=Math.max(1,questTune(next.l).perReveal-q.sinceReveal);
  return Txn(n,'Next notice after {n} more completed expedition.','Next notice after {n} more completed expeditions.'); }
 const l=questLocations().find(x=>questSchedule(x).some(e=>e.how==='boss'&&!q.revealed.includes(e.id))); if(!l)return '';
 const n=Math.max(0,questTune(l).bossEstateDone-questDoneAt(l));
 return n?Txn(n,'One last notice waits: {n} more quest at {place}.','One last notice waits: {n} more quests at {place}.',{place:l.n.replace(/^The /,'the ')}):
   Tx('One last notice will be pinned soon.'); }
/** One pinned quest: name, NEW, text, goal, advised level (the same words as on its card at the Road Gate) and reward, Embark (opens
 *  the Road Gate with it chosen). */
function questCardHTML(m,fresh){
 return `<div class="nb-card${fresh?' fresh':''}"><div class="nb-top"><b class="nb-n">${m.n}</b>
   ${fresh?`<span class="nb-new">${Tx('NEW')}</span>`:''}</div>
  <p class="small nb-d">${m.d}</p>
  <div class="nb-foot"><span class="small">${[questGoal(m),missionRecText(m)].filter(Boolean).join(' · ')} · <span class="gold">${gFmt(missionReward(m))}</span></span>
   ${uiBtn({size:'sm',label:Tx('Embark'),act:'embarkQuest',a1:m.id,aria:Tx('Embark on {x}',{x:esc(m.n)})})}</div></div>`; }
/** The notices: posted quests still to be won, by location, the latest found first (`fresh` = ids to mark NEW), or a rumour before the
 *  first find. Won quests are repeated from the Road Gate only (owner 2026-12-26). */
function noticeBoardHTML(fresh){
 if(!anyLocationDiscovered()){ const l=nextUndiscovered();
  return l?`<div class="nb-card nb-rumour"><b class="nb-n">${Tx('A rumour')}</b><p class="small nb-d">${l.rumour}</p>
   <p class="small">${Tx('Reach further camps on the Mountain Road to learn more.')}</p></div>`:''; }
 const more=questNextLine(),ls=[...questLocations()].reverse();
 const cards=l=>questSchedule(l).map(e=>MISSIONS.find(m=>m.id===e.id)).filter(m=>m&&questRevealed(m.id)&&!questCleared(m.id))
  .map(m=>questCardHTML(m,fresh.includes(m.id))).join('');
 const lists=ls.map(l=>[l,cards(l)]).filter(([,h])=>h)
  .map(([l,h])=>`${ls.length>1?`<h4 class="vb-sec">${l.n}</h4>`:''}<div class="nb-list">${h}</div>`).join('');
 return `${lists||`<p class="small nb-more">${Tx('Every posted quest is won. You can repeat them from the Road Gate.')}</p>`}
  ${more?`<p class="small nb-more">${more}</p>`:''}`; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({continueGame, exitToTitle, hubBuild, hubTab, newGame});
