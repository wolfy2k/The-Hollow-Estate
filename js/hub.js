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
/** One line for the board's tiles. `k` groups lines into one tile (a house id, or 'h'+hero id);
    the first line of a group gives its title `t`, art (`img` asset, or `hero` for a portrait), action and `a1`.
    `up` = a house upgrade (houses with nothing else to offer share one "Upgrades" tile); `hot` = urgent. */
const need=(k,t,s,a,a1,o={})=>({k,t,s,a,a1,img:'',hero:null,hot:false,up:false,lvl:false,cost:'',...o});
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
 const up=g.cost?`<span class="need-up small">${Tx('Level {x}',{x:shownHouseLevel(g.k)+1})} · ${g.cost}</span>`:'';
 const aria=esc((g.t+': '+g.lines.join('; ')+(up?'; '+Tx('Upgrade to Level {x}',{x:shownHouseLevel(g.k)+1}):'')).replace(/<[^>]+>/g,''));
 return `<div class="need${g.hot?' hot':g.lvl?' lvl':''}" role="button" tabindex="0" data-act="${g.a}"${g.a1!=null?` data-a1="${g.a1}"`:''}
  aria-label="${aria}"><span class="need-ic">${ic}</span><span class="need-txt"><b>${g.t}</b>
  ${g.lines.map(l=>`<span class="small">${l}</span>`).join('')}</span>${up}<span class="need-go" aria-hidden="true">›</span></div>`; }
/** Houses whose only offer is an upgrade share one tile of chips (one per house). */
function needUpsHTML(ups){ if(!ups.length)return '';
 return `<div class="need need-ups"><span class="need-ic"><img
  decoding="sync" class="need-art" src="assets/${ups[0].img}.webp" alt=""></span>
  <span class="need-txt"><b>${Tx('Upgrades you can afford')}</b><span class="need-chips">${ups.map(u=>`<span class="need-chip" role="button"
   tabindex="0" data-act="hubTab" data-a1="${u.a1}">${u.t} <span class="small">${u.cost}</span></span>`).join('')}</span></span></div>`; }
/** Compute grouped village action tiles, upgrade-only houses, ready count, and urgency. */
function villageNeeds(){ const ready=G.roster.filter(heroReady),hs=villageHouses(),groups=new Map();
 for(const n of [...visitNeed(),...needsUrgent(hs,ready),...needsLevels(),...needsHouses(hs),...worksNeeds(),...needsSpend(hs,ready)]){ const g=groups.get(n.k);
  if(g){ if(n.up)g.cost=n.cost; else g.lines.push(n.s); g.hot=g.hot||n.hot; g.lvl=g.lvl||n.lvl; g.onlyUp=g.onlyUp&&n.up; }
  else groups.set(n.k,{...n,lines:[n.s],onlyUp:n.up}); }
 const all=[...groups.values()],tiles=all.filter(g=>!g.onlyUp),ups=all.filter(g=>g.onlyUp);
 return {ready,tiles,ups,hot:all.some(g=>g.hot)}; }
/** The advice about a worn hero: the house that helps now (stress never falls by itself), else a calmer hero (`calmer`: one is ready) or
 *  a short trip. */
function wornAdvice(h,calmer,tip){ const t=Tx('{h} carries {x} stress',{...heroT(h),x:Math.round(h.stress)});
 const at=cureCan().includes(h)?'sanitarium':['abbey','tavern'].find(k=>reliefCan(k).includes(h));
 if(at)return tip(t,at==='sanitarium'?Tx('It does not pass by itself. The Sanitarium can cure them now.')
  :at==='abbey'?Tx('It does not pass by itself. Send them to the Abbey for a week.')
   :Tx('It does not pass by itself. The Tavern can take some of it off.'),'hubTab',at);
 return tip(t,calmer?Tx('It does not pass by itself. Take somebody calmer this week.')
  :Tx('It does not pass by itself, and nobody calmer is ready. Keep the expedition short.'),'heroDetail',h.id); }
/** The one piece of advice on the Notice Board: the first thing about this village that would make the next expedition safer.
 *  t = what is the matter, s = what to do about it, a + a1 = the action that leads there. */
function boardAdvice(){ const ready=G.roster.filter(heroReady),hs=villageHouses(),best=pathBest(),S=TUNE.stress;
 const tip=(t,s,a,a1=null)=>({t,s,a,a1}),gear=()=>hs.smith?['hubTab','smith']:['villageRoster'];
 if(ready.length<4)return G.coach.length&&G.roster.length<rosterCap()
  ?tip(Tx('An expedition needs four heroes'),Tx('Recruit at the Stagecoach before you open the Road Gate.'),'hubTab','coach')
  :tip(Tx('Four heroes march, no fewer'),...(G.roster.some(h=>h.work)?[Tx('Call somebody home from work.'),'villageRoster']
   :!homeWhy()?[Tx('Spend a week at home: whoever rests is ready again after it.'),'gotoEmbark']
   :[Tx('Whoever rests is ready again when the week turns.'),'villageRoster']));
 const ids=strongestParty(),four=ids.map(heroById).filter(Boolean),worn=four.filter(h=>h.stress>=S.near).sort((a,b)=>b.stress-a.stress)[0];
 if(worn)return wornAdvice(worn,ready.length>4&&ready.some(h=>!four.includes(h)&&h.stress<S.near),tip);
 const hard=four.length===4&&FIT_LABELS.indexOf(roadFitAt(ids,best).label)>1,start=advisedStart(ids,best);
 if(hard&&!best)return tip(Tx('The road is hard for your best four'),Tx('Better gear and higher levels come first.'),...gear());
 if(hard)return tip(Tx('Camp {best} is still a hard start for your best four',{best}),
  start?Tx('Start at Camp {x}, or improve their gear first.',{x:start})
   :Tx('Start at the village edge, or improve their gear first.'),'embarkTo','road');
 const plans=villagePlansReady().length,ups=upgradesReady();
 if(plans||ups.length)return tip(Tx('The builders are idle'),Tx('Give them a job before you march: it is done when the week turns.'),
  ...(plans?['hubBuild']:['hubTab',ups[0].id]));
 const r=restockPlan(); if(hs.shop&&!r.full&&r.cost)
  return tip(Tx('The Supplies house is short of the usual pack'),Tx('Restock there before you march.'),'hubTab','shop');
 if(forgeCan('smith').length)return tip(Tx('There is gold to spare'),
  Tx('Better weapons and armour make the next camps easier.'),'hubTab','smith');
 return best?tip(Tx('Your best four are fit for Camp {best}',{best}),Tx('Every camp beyond it pays more than the last.'),'embarkTo','road')
  :tip(Tx('Reach the first camp and ride home from it'),Tx('Heroes learn from that too.'),'embarkTo','road'); }
/** The advice as the first row of the board: a button that leads where the advice says. */
function adviceHTML(){ const g=boardAdvice();
 return `<div class="need vb-advice" role="button" tabindex="0" data-act="${g.a}"${g.a1!=null?` data-a1="${g.a1}"`:''}>
  <span class="need-txt"><b>${g.t}</b><span class="small">${g.s}</span></span><span class="need-go" aria-hidden="true">›</span></div>`; }
/** What is new on the board, the number beside Notices in the bar: unread quests and a visitor. Its plate on the map says what waits
 *  inside instead (villageSub). */
function boardNews(){ return unseenQuests().length+(visitNow()?1:0); }
/** The tab the board shows: Quests, until a place is found Village (there is only a rumour to read). */
function boardTabNow(){ return UI.vBoardTab||(anyLocationDiscovered()?'quests':'village'); }
function boardTab(t){ SFX.click(); UI.vBoardTab=t; boardRedraw(`[data-act="boardTab"][data-a1="${t}"]`); }
/** Show or fold the harder quests of one place. */
function boardFold(id){ SFX.click(); const l=UI.vBoardAll||[]; UI.vBoardAll=l.includes(id)?l.filter(x=>x!==id):[...l,id];
 boardRedraw(`[data-act="boardFold"][data-a1="${id}"]`); }
/** Redraw the board where it stands, with the focus on the same control. */
function boardRedraw(q){ villageBoardRender();
 const b=/** @type {HTMLElement|null} */($('#vboard-panel '+q)); if(b)b.focus({preventScroll:true}); }
/** Houses and things that serve the heroes (the Heroes tab); every other tile is about the village. */
const HERO_TILES=['tavern','abbey','sanitarium','smith','guild','trinkets'];
/** The body of the Notice Board: the advice and a visitor, then three tabs: the quests, what the heroes need (the urgent first) and what
 *  the village offers (`notes` = its news in lines). Heroes + Village = "to do" on the plate of the house (villageSub). No foot: Embark
 *  is in the bar right below it. */
function villageBoardHTML(fresh,notes){ const {tiles,ups}=villageNeeds(),tab=boardTabNow(),rows=l=>l.map(needTileHTML).join('');
 const of=f=>{ const l=tiles.filter(g=>g.k!=='visit'&&f(g)); return [...l.filter(g=>g.hot),...l.filter(g=>!g.hot)]; };
 const mine=g=>!!g.hero||HERO_TILES.includes(g.k),heroes=of(mine),village=of(g=>!mine(g));
 const btn=(id,t,n,hot=false)=>({label:`${t}${n?` <span class="vb-n${hot?' hot':''}">${n}</span>`:''}`,act:'boardTab',a1:id,pressed:tab===id,
  aria:`${t}${n?' '+n:''}${hot?', '+Tx('urgent'):''}`});
 const list=(h,none)=>h?`<div class="vb-needs vb-list">${h}</div>`:`<p class="small vb-quiet">${none}</p>`;
 const body=tab==='quests'?`${noticeBoardHTML(fresh)}<p class="narrator vb-quote">“${hubNarratorLine()}”</p>`
  :tab==='heroes'?list(rows(heroes),Tx('Your heroes need nothing now.'))
  :notes+list(rows(village)+needUpsHTML(ups),Tx('Nothing waits in the village. The road does.'));
 return `<div class="vb-needs vb-now">${adviceHTML()}${rows(tiles.filter(g=>g.k==='visit'))}</div>${uiPick([
  btn('quests',Tx('Quests'),boardQuests().length),btn('heroes',Tx('Heroes'),heroes.length,heroes.some(g=>g.hot)),
  btn('village',Tx('Village'),village.length+ups.length,village.some(g=>g.hot))],Tx('Notice Board'),'vb-tabs')}${body}`; }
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
/** The quests on the board: posted and still to be won, of one place or of all. Won ones are repeated from the Road Gate only (owner
 *  2026-12-26). */
function boardQuests(l){ return (l?[l]:questLocations()).flatMap(x=>questSchedule(x)).map(e=>MISSIONS.find(m=>m.id===e.id))
 .filter(m=>m&&questRevealed(m.id)&&!questCleared(m.id)); }
/** One pinned quest, the whole row its button (the Road Gate opens with it chosen): name, NEW, goal, how hard it is for the best four
 *  (`f` = partyFit; without four ready heroes the advised level), pay and first clear. Its story is told at the Road Gate. */
function questRowHTML(m,f,fresh){ const c=firstClearOf(m),goal=questGoal(m),gold=gFmt(missionReward(m));
 const pay=c&&firstClearText({...c,hero:'',trinket:''}),more=c&&firstClearText({...c,crests:0,busts:0});
 const hard=f?f.label:missionRecText(m),aria=[Tx('Embark on {x}',{x:m.n}),goal,hard,gold].filter(Boolean).join(', ').replace(/<[^>]+>/g,'');
 return `<div class="nb-card need${fresh?' fresh':''}" role="button" tabindex="0" data-act="embarkQuest" data-a1="${m.id}"
  aria-label="${esc(aria)}">
  <span class="need-txt"><span><b class="nb-n">${m.n}</b>${fresh?` <span class="nb-new">${Tx('NEW')}</span>`:''}</span>
  <span class="small">${goal} · ${f?`<span class="nb-fit fit-${FIT_LABELS.indexOf(hard)}">${hard}</span>`:hard}</span>${
  more?`<span class="small">${more}</span>`:''}</span>
  <span class="nb-pay"><b class="gold">${gold}</b>${pay?`<span class="small">${pay}</span>`:''}</span>
  <span class="need-go" aria-hidden="true">›</span></div>`; }
/** The quests of one place under its picture, the easiest for the best four (`ids`) first. Brutal ones fold away, but never the first
 *  two, a new one, the boss, or a single one. */
function questPlaceHTML(l,ids,fresh){ const fit=m=>ids.length===4?partyFit(m,ids):null;
 const qs=boardQuests(l).map(m=>({m,f:fit(m)})); if(!qs.length)return '';
 if(ids.length===4)qs.sort((a,b)=>(a.f?a.f.ratio:0)-(b.f?b.f.ratio:0));
 const far=qs.filter((q,i)=>i>1&&q.f&&q.f.label===FIT_LABELS[3]&&!fresh.includes(q.m.id)&&q.m.objective!=='boss');
 const hide=far.length>1?far:[],open=(UI.vBoardAll||[]).includes(l.id),row=q=>questRowHTML(q.m,q.f,fresh.includes(q.m.id));
 return `<h4 class="nb-place"><img decoding="async" src="assets/${l.banner||l.art}.webp" alt=""><span>${l.n}</span><small>${
   Txn(qs.length,'{n} quest','{n} quests')}</small></h4>
  <div class="nb-list">${qs.filter(q=>open||!hide.includes(q)).map(row).join('')}</div>${hide.length?
  uiBtn({size:'sm',tone:'quiet',act:'boardFold',a1:l.id,cls:'nb-fold',attrs:`aria-expanded="${open}"`,
   label:`${open?Tx('Hide the harder quests'):Txn(hide.length,'{n} harder quest','{n} harder quests')} ${barIcon('unfold')}`}):''}`; }
/** The Quests tab: the places, the latest found first (`fresh` = ids to mark NEW), or a rumour before the first find. */
function noticeBoardHTML(fresh){
 if(!anyLocationDiscovered()){ const l=nextUndiscovered();
  return l?`<div class="nb-rumour"><b class="nb-n">${Tx('A rumour')}</b><p class="small nb-d">${l.rumour}</p>
   <p class="small">${Tx('Reach further camps on the Mountain Road to learn more.')}</p></div>`:''; }
 const ids=G.roster.filter(heroReady).length<4?[]:strongestParty(),more=questNextLine();
 const lists=[...questLocations()].reverse().map(l=>questPlaceHTML(l,ids,fresh)).join('');
 return `${lists||`<p class="small nb-more">${Tx('Every posted quest is won. You can repeat them from the Road Gate.')}</p>`}
  ${lists&&ids.length===4?`<p class="small nb-more">${Tx('Difficulty is judged for your best four heroes.')}</p>`:''}
  ${more?`<p class="small nb-more">${more}</p>`:''}`; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({boardFold, boardTab, continueGame, exitToTitle, hubBuild, hubTab, newGame});
