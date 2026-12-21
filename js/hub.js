/* The Hollow Estate — Ještěd · js/hub.js
   Title screen, campaign start/continue, and the village's shared pieces (narrator line, checklist, notice board).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== TITLE & HUB ============================== */
function render(){ // a re-render rebuilds the DOM: put keyboard focus back on the same control
 const f=/** @type {any} */(document.activeElement),fa=f&&f.dataset&&f.dataset.act?[f.dataset.act,f.dataset.a1,f.dataset.a2]:null,scr=UI.screen;
 // painted backdrop layer (body::before) + snow between painting and cards
 document.body.classList.toggle('bg-village',scr==='hub');
 if(scr!=='hub'&&$('#modal-root .vmodal'))closeModal(); // a village page never follows the player out of the village
 if(UI.screen==='title')renderTitle();
 else if(UI.screen==='hub')renderVillage();
 else if(UI.screen==='expedition')renderExpedition();
 if(fa&&scr!=='expedition'&&scr!=='title'){ const n=$$('#app [data-act]').find(e=>e.dataset.act===fa[0]&&e.dataset.a1===fa[1]&&e.dataset.a2===fa[2]);
  if(n&&n.focus)n.focus({preventScroll:true}); } }
function renderTitle(){ const saved=load(); if(saved&&saved.settings){G=saved;applySettings();G=null;}
 $('#app').innerHTML=`<div class="title-screen"><div class="title-vignette"></div>${fsBtn('ghost title-fs',false)}
  <div class="title-glow"></div><div class="title-fog"></div><div class="title-box">
  <div class="game-sub">BENEATH JEŠTĚD · EST. NEVER</div>
  <h1 class="game-title">THE HOLLOW<br>ESTATE</h1>
  <p class="title-quote">“The estate has kept its table set for thirty winters. Tonight, you are expected.”</p>
  <div class="title-btns">
   ${saved?`<button class="primary" data-act="continueGame">Continue — Week ${saved.week}</button>`:''}
   <button class="${saved?'':'primary'}" data-act="newGame">${saved?'New Campaign':'Begin the Inheritance'}</button>
   <button data-act="showHelp">How to Play</button>
   <button data-act="showSettings">Settings</button>
  </div>
  ${saveCorrupt&&!saved?'<p class="red" style="margin-top:14px;text-shadow:0 2px 8px #000">The old ledger was damaged beyond reading. A fresh inheritance awaits.</p>':''}
  <p class="small" style="margin-top:16px;text-shadow:0 2px 8px #000">A gothic party RPG of lantern-light, stress and permadeath · progress is saved in this browser</p>
 </div></div>`; }
function titleParallax(e,el){ if(reducedMotion())return;
 const r=el.getBoundingClientRect();
 const dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
 el.style.setProperty('--px',(dx*-16).toFixed(1)+'px');
 el.style.setProperty('--py',(dy*-10).toFixed(1)+'px'); }
function newGame(){ audio(); startDrone(); SFX.bell();
 if(load()){ confirmModal('Start a new campaign? The old estate, its heroes and its graves will be forgotten.',()=>{ localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY+'-backup'); newGame(); }); return; }
 G=freshGame(); G.stageSeen=0; applySettings(); refreshCoach(); EXP=null; save(); UI.screen='hub'; render();
 if(!G.seenIntro){ G.seenIntro=true; save();
   narratorModal('You have inherited a house, a village, and a problem with excellent posture. '
    +'The village lies in ruins: open Build and raise the Stagecoach and the Supplies shed (both free), then tap any building to use it. '
    +'Stock the storehouse at Supplies, pack at the Road Gate and walk the Ještěd Road to reach a camp and return safely. '
    +'Later, a Notice Board can be raised for advice and quest notices.','To the Village'); } }
function continueGame(){ G=load(); if(!G){newGame();return;}
 muted=!!G.muted; applySettings(); audio(); if(!muted)startDrone();
 if(G.expedition&&!G.expedition.over){ EXP=deserializeExp(G.expedition); UI.screen='expedition'; }
 else { if(G.expedition&&G.expedition.over){G.expedition=null;save();} UI.screen='hub'; }
 render(); }
/** Village action used by buttons outside the map (Journal checklist, Recruit): opens the house that owns that page. */
function hubTab(t,place){ villageTab(t,place); }
/** The narrator's line in the village Journal. */
function hubNarratorLine(){ const ls=questLocations(),boss=openBoss(); // the place that still has something to tell
 if(!ls.length)return 'The Ještěd Road is the only way out of the village. See how far it carries you.';
 if(boss)return place(boss).hubOpen;
 const won=l=>bossWon(MISSIONS.find(m=>l.missions.includes(m.id)&&m.objective==='boss')),l=ls.find(x=>!won(x));
 return l?PLACES[l.id].hubRead:PLACES[ls[ls.length-1].id].hubWon; }
function exitToTitle(){ SFX.click(); save(); EXP=null; UI.vBoardOpen=false; UI.screen='title'; render(); }
/** Build mode with the plan tray open (Journal checklist rows for buildings not raised yet). */
function hubBuild(){ closeModal(); SFX.click(); UI.vBuild=true; UI.vSel=null; UI.vPlace=null; UI.vTray=true; render(); }
/** One line for the board's "What you can do" tiles. `k` groups lines into one tile (a house id, or 'h'+hero id);
    the first line of a group gives its title `t`, art (`img` asset, or `hero` for a portrait), action and `a1`.
    `up` = a house upgrade (houses with nothing else to offer share one "Upgrades" tile); `hot` = urgent. */
const need=(k,t,s,a,a1,o={})=>({k,t,s,a,a1,img:'',hero:null,hot:false,up:false,lvl:false,...o});
const nHeroes=n=>`<b>${n}</b> hero${n===1?'':'es'}`;
const houseNeed=(id,s,o={})=>need(id,vBuildOf(id).n,s,'hubTab',id,{img:vBuildOf(id).img,...o});
const resStr=c=>Object.entries(c).map(([k,v])=>`${v} ${k==='crests'?'◆':'♟'}`).join(' + ');
/** Urgent, and only what can be acted on now: raising a free house, restocking low provisions, easing a hero
    near breaking, curing an affliction. (The house labels still warn about what cannot be fixed yet.) */
function needsUrgent(hs,ready){ const r=[],first=h=>esc(h.name.split(' ')[0]);
 if(!hs.coach)r.push(need('coach','Stagecoach','Not raised — build it (free) so recruits can arrive','hubBuild',null,{img:'v-coach',hot:1}));
 if(!hs.shop)r.push(need('shop','Supplies','Not raised — build it (free) to buy provisions','hubBuild',null,{img:'v-shop',hot:1}));

 if(anyLocationDiscovered()&&!hs.board)r.push(need('board','Notice Board','Not raised — advice, quest notices and what the village still needs','hubBuild',null,{img:'v-board',hot:1}));
 const low=storeRestockable().map(k=>PROVISIONS[k].n.toLowerCase());
 if(low.length)r.push(houseNeed('shop',`The storehouse is nearly out of ${low.join(' and ')}`,{hot:1}));
 for(const h of ready.filter(x=>x.stress>=70)){ const at=['abbey','tavern'].find(k=>reliefCan(k).includes(h));
  if(at)r.push(need('h'+h.id,first(h),`${Math.round(h.stress)} stress — near breaking · ease it at the ${vBuildOf(at).n}`,
   'hubTab',at,{hero:h,hot:1})); }
 for(const h of cureCan())r.push(need('h'+h.id,first(h),`${esc(h.affliction)} · cure at the Sanitarium (${sanCost('aff',h)}g)`,
  'hubTab','sanitarium',{hero:h,hot:1}));
 return r; }
/** Heroes with enough XP for the next level: the tile opens their page, where the Level up button waits. */
function needsLevels(){ return G.roster.filter(h=>levelReady(h)&&!levelUpWhy(h)).map(h=>need('h'+h.id,esc(h.name.split(' ')[0]),
 `Ready for <b>Level ${h.level+2}</b> · level up on their page`,'heroDetail',h.id,{hero:h,lvl:1})); }
/** What the houses can do for you now: recruits, relief, treatment, gear and training, house upgrades. */
function needsHouses(hs){ const r=[];
 if(hs.coach&&G.coach.length&&G.roster.length<rosterCap()){ const n=G.coach.length;
  r.push(houseNeed('coach',`<b>${n}</b> recruit${n===1?'':'s'} waiting · Level 1 recruits are free`)); }
 for(const k of ['tavern','abbey']){ const who=reliefCan(k),n=who.length;
  if(n)r.push(houseNeed(k,`${nHeroes(n)} can ${k==='tavern'?'drink':'pray'} off stress · from ${Math.min(...who.map(h=>reliefCost(k,h)))}g`)); }
 const q=quirkCan().length; if(q)r.push(houseNeed('sanitarium',`${nHeroes(q)} can shed a bad quirk`));
 for(const [b,what] of [['smith','upgrade weapon or armour'],['guild','train a skill']]){ const can=forgeCan(b);
  if(!can.length)continue; const open=can.flatMap(h=>FORGE_KEYS[b].filter(k=>!heroUpWhy(h,k)).map(k=>heroUpCost(h,k)));
  r.push(houseNeed(b,`${nHeroes(can.length)} can ${what} · from ${Math.min(...open)}g`)); }
 for(const u of upgradesReady())r.push(houseNeed(u.id,`Upgrade to level ${G.upgrades[u.id]+1} · ${resStr(u.cost(G.upgrades[u.id]))}`,
  {up:1,cost:resStr(u.cost(G.upgrades[u.id]))}));
 return r; }
/** Gold to spend elsewhere: buildings you can afford, spare trinkets someone can wear, curios you can pay for. */
function needsSpend(hs,ready){ const r=[];
 const plans=villagePlans().filter(b=>villageCost(b.id)>0&&villageCost(b.id)<=G.gold);
 if(plans.length)r.push(need('build','Build',plans.map(b=>`${b.n} <span class="gold">${villageCost(b.id)}g</span>`).join(' · '),
  'hubBuild',null,{img:plans[0].img}));
 const spare=G.trinkets.filter(tid=>!G.roster.some(x=>x.trinkets.includes(tid)));
 const wearer=ready.find(h=>h.trinkets.length<2)||G.roster.find(h=>h.trinkets.length<2);
 if(spare.length&&wearer)r.push(need('trinkets','Strongbox',`<b>${spare.length}</b> trinket${spare.length===1?'':'s'} nobody wears`,
  'heroDetail',wearer.id,{hero:wearer}));
 const price=TUNE.shop.trinketPrice,sale=hs.shop&&G.gold>=price?shopOffer().length:0;
 if(sale)r.push(houseNeed('shop',`<b>${sale}</b> trinket${sale===1?'':'s'} for sale this week · ${price}g each`));
 return r; }
/** One tile: art, title, its lines, a chevron; the whole tile is the button. */
function needTileHTML(g){ const ic=g.hero?portraitHTML(g.hero.cls):`<img class="need-art" src="assets/${g.img}.webp" alt="">`;
 const aria=esc((g.t+': '+g.lines.join('; ')).replace(/<[^>]+>/g,''));
 return `<div class="need${g.hot?' hot':g.lvl?' lvl':''}" role="button" tabindex="0" data-act="${g.a}"${g.a1!=null?` data-a1="${g.a1}"`:''}
  aria-label="${aria}"><span class="need-ic">${ic}</span><span class="need-txt"><b>${g.t}</b>
  ${g.lines.map(l=>`<span class="small">${l}</span>`).join('')}</span><span class="need-go" aria-hidden="true">›</span></div>`; }
/** Houses whose only offer is an upgrade share one tile of chips (one per house). */
function needUpsHTML(ups){ if(!ups.length)return '';
 return `<div class="need need-ups"><span class="need-ic"><img class="need-art" src="assets/${ups[0].img}.webp" alt=""></span>
  <span class="need-txt"><b>Upgrades you can afford</b><span class="need-chips">${ups.map(u=>`<span class="need-chip" role="button"
   tabindex="0" data-act="hubTab" data-a1="${u.a1}">${u.t} <span class="small">${u.cost}</span></span>`).join('')}</span></span></div>`; }
/** Compute grouped village action tiles, upgrade-only houses, ready count, and urgency. */
function villageNeeds(){ const ready=G.roster.filter(heroReady),hs=villageHouses(),groups=new Map();
 for(const n of [...needsUrgent(hs,ready),...needsLevels(),...needsHouses(hs),...worksNeeds(),...needsSpend(hs,ready)]){ const g=groups.get(n.k);
  if(g){ g.lines.push(n.s); g.hot=g.hot||n.hot; g.lvl=g.lvl||n.lvl; g.onlyUp=g.onlyUp&&n.up; } else groups.set(n.k,{...n,lines:[n.s],onlyUp:n.up}); }
 const all=[...groups.values()],tiles=all.filter(g=>!g.onlyUp),ups=all.filter(g=>g.onlyUp);
 return {ready,tiles,ups,hot:all.some(g=>g.hot)}; }
/** "What you can do" under the notices: urgent tiles first, then each house's offer, gold to spend; the march stays at the foot. */
function villageNeedsHTML(){ const {ready,tiles,ups}=villageNeeds(),go=ready.length>=4;
 return `<h4 class="vb-sec">What you can do</h4><div class="vb-needs">${tiles.map(needTileHTML).join('')}${needUpsHTML(ups)}
  ${tiles.length||ups.length?'':'<p class="small vb-quiet">Nothing waits in the village. The road does.</p>'}</div>
  <div class="vb-march"><span>Ready: ${nHeroes(ready.length)}${go?'':' <span class="small">— four are needed to march</span>'}</span>
  ${uiBtn({label:'Embark',act:'gotoEmbark',tone:go?'primary':''})}</div>`; }
/** A quest's goal in a few words (the line under its card). */
function questGoal(m){ return SUMMIT_GOALS[m.objective]?SUMMIT_GOALS[m.objective](m):m.objective==='gather'?`Recover ${m.need} relics`:m.objective==='captive'?place(m).captiveGoal:m.objective==='boss'?place(m).bossGoal
 :`Explore ${m.need} of ${m.rooms} rooms`; }
/** When the next notice is pinned, spoiler-free ('' when every notice is up). */
function questNextLine(){ const q=G.quests,s=n=>n===1?'':'s',next=nextTimedQuest();
 if(next){ const n=Math.max(1,questTune(next.l).perReveal-q.sinceReveal);
  return `Next notice after ${n} more expedition${s(n)}.`; }
 const l=questLocations().find(x=>questSchedule(x).some(e=>e.how==='boss'&&!q.revealed.includes(e.id))); if(!l)return '';
 const n=Math.max(0,questTune(l).bossEstateDone-questDoneAt(l));
 return n?`One last notice waits: ${n} more ${PLACES[l.id].mission}${s(n)}.`:'One last notice will be pinned soon.'; }
/** One pinned quest: name, NEW, danger pips, text, goal and reward, Embark (opens the Road Gate with it chosen). */
function questCardHTML(m,fresh){
 return `<div class="nb-card${fresh?' fresh':''}"><div class="nb-top"><b class="nb-n">${m.n}</b>
   ${fresh?'<span class="nb-new">NEW</span>':''}<span class="spacer"></span>${levelPips(m.tier,3,'Danger')}</div>
  <p class="small nb-d">${m.d}</p>
  <div class="nb-foot"><span class="small">${questGoal(m)} · <span class="gold">${missionReward(m)}g</span></span>
   ${uiBtn({label:'Embark',act:'embarkQuest',a1:m.id,aria:`Embark on ${esc(m.n)}`})}</div></div>`; }
/** The notices: posted quests by location, the latest found first (`fresh` = ids to mark NEW), or a rumour before the first find. */
function noticeBoardHTML(fresh){
 if(!anyLocationDiscovered()){ const l=nextUndiscovered();
  return l?`<div class="nb-card nb-rumour"><b class="nb-n">A rumour</b><p class="small nb-d">${l.rumour}</p>
   <p class="small">Reach further camps on the Ještěd Road to learn more.</p></div>`:''; }
 const more=questNextLine(),ls=[...questLocations()].reverse();
 const cards=l=>questSchedule(l).map(e=>MISSIONS.find(m=>m.id===e.id)).filter(m=>m&&questRevealed(m.id))
  .map(m=>questCardHTML(m,fresh.includes(m.id))).join('');
 return `${ls.map(l=>`${ls.length>1?`<h4 class="vb-sec">${l.n}</h4>`:''}<div class="nb-list">${cards(l)}</div>`).join('')}
  ${more?`<p class="small nb-more">${more}</p>`:''}`; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({continueGame, exitToTitle, hubBuild, hubTab, newGame});
