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
 document.body.classList.toggle('bg-embark',scr==='embark');
 if(scr!=='hub'&&$('#modal-root .vmodal'))closeModal(); // a village page never follows the player into embark
 if(UI.screen==='title')renderTitle();
 else if(UI.screen==='hub')renderVillage();
 else if(UI.screen==='embark')renderEmbark();
 else if(UI.screen==='expedition')renderExpedition();
 if(fa&&scr!=='expedition'&&scr!=='title'){ const n=$$('#app [data-act]').find(e=>e.dataset.act===fa[0]&&e.dataset.a1===fa[1]&&e.dataset.a2===fa[2]);
  if(n&&n.focus)n.focus({preventScroll:true}); } }
function renderTitle(){ const saved=load(); if(saved&&saved.settings){G=saved;applySettings();G=null;}
 $('#app').innerHTML=`<div class="title-screen"><div class="title-vignette"></div>${fsBtn('ghost title-fs',false)}
  <div class="title-glow"></div><div class="title-fog"></div><div class="title-box">
  <div class="game-sub">BENEATH JEŠTĚD · EST. NEVER</div>
  <h1 class="game-title">THE HOLLOW<br>ESTATE</h1>
  <p class="title-quote">“The manor has kept its table set for thirty winters. Tonight, you are expected.”</p>
  <div class="title-btns">
   ${saved?`<button class="primary" data-act="continueGame">Continue — Week ${saved.week}</button>`:''}
   <button class="${saved?'':'primary'}" data-act="newGame">${saved?'New Campaign':'Begin the Inheritance'}</button>
   <button data-act="showHelp">How to Play</button>
   <button data-act="showSettings">Settings</button>
  </div>
  ${saveCorrupt&&!saved?'<p class="red" style="margin-top:14px;text-shadow:0 2px 8px #000">The old ledger was damaged beyond reading. A fresh inheritance awaits.</p>':''}
  <p class="small" style="margin-top:16px;text-shadow:0 2px 8px #000">A gothic party RPG of lantern-light, stress and permadeath · progress saves in this browser</p>
 </div></div>`; }
function titleParallax(e,el){ if(reducedMotion())return;
 const r=el.getBoundingClientRect();
 const dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
 el.style.setProperty('--px',(dx*-16).toFixed(1)+'px');
 el.style.setProperty('--py',(dy*-10).toFixed(1)+'px'); }
function newGame(){ audio(); startDrone(); SFX.bell();
 if(load()){ confirmModal('Start a new campaign? The old estate, its heroes and its graves will be forgotten.',()=>{ localStorage.removeItem(SAVE_KEY); newGame(); }); return; }
 G=freshGame(); applySettings(); refreshCoach(); EXP=null; save(); UI.screen='hub'; render();
 if(!G.seenIntro){ G.seenIntro=true; save();
   narratorModal('You have inherited a house, a village, and a problem with excellent posture. '
    +'The village lies in ruins: open Build and raise the Stagecoach and the Supplies shed (both free), then tap any building to use it. '
    +'Stock the storehouse at Supplies, pack at the Road Gate and walk the Ještěd Road to reach a camp and return safely. '
    +'Later, a Notice Board can be raised for advice and manor notices.','To the Village'); } }
function continueGame(){ G=load(); if(!G){newGame();return;}
 muted=!!G.muted; applySettings(); audio(); if(!muted)startDrone();
 if(G.expedition&&!G.expedition.over){ EXP=deserializeExp(G.expedition); UI.screen='expedition'; }
 else UI.screen='hub';
 render(); }
/** Village action used by buttons outside the map (Journal checklist, Recruit): opens the house that owns that page. */
function hubTab(t,place){ villageTab(t,place); }
/** The narrator's line in the village Journal. */
function hubNarratorLine(){ return G.campaignWon?'The Steward is dismissed. The house sleeps — one eye open.'
 :!locationDiscovered('manor')?'The Ještěd road is the only way out of the village. See how far it carries you.'
 :G.bossUnlocked?'The way to the Steward’s hall stands open. He has set a place for you.'
 :'Read the notice board, finish what is posted, and the manor’s ways will open up to you.'; }
function exitToTitle(){ SFX.click(); save(); EXP=null; UI.vBoardOpen=false; UI.screen='title'; render(); }
/** Build mode with the plan tray open (Journal checklist rows for buildings not raised yet). */
function hubBuild(){ closeModal(); SFX.click(); UI.vBuild=true; UI.vSel=null; UI.vPlace=null; UI.vTray=true; render(); }
/* "Before you march": jump buttons built from data the hub already keeps. */
function marchChecklist(){ const rows=[],ready=G.roster.filter(h=>!h.resting),hs=villageHouses();
 if(!hs.coach)rows.push({t:'The <b>Stagecoach</b> lies in ruins — raise it (free) so recruits can arrive.',b:'Build',a:'hubBuild'});
 if(!hs.shop)rows.push({t:'The <b>Supplies</b> shed is not raised — build it (free) to buy provisions.',b:'Build',a:'hubBuild'});
 else if(['food','oil'].some(k=>(G.store[k]||0)<TUNE.shop.restock[k]))rows.push({t:'The storehouse is low on rations or oil.',
  b:'Supplies',a:'hubTab',a1:'shop'});
 const st=[...ready].sort((a,b)=>b.stress-a.stress)[0],to=st&&st.stress>=60&&hs.abbey?'abbey':hs.tavern?'tavern':hs.abbey?'abbey':'';
 const near=st&&st.stress>=70?' <span class="red">— near breaking</span>':'';
 if(st&&st.stress>=15&&to)rows.push({t:`<b>${esc(st.name.split(' ')[0])}</b> carries ${Math.round(st.stress)} stress${near}.`,
  b:to==='abbey'?'Abbey':'Tavern',a:'hubTab',a1:to});
 if(G.coach.length)rows.push({t:`<b>${G.coach.length}</b> new arrival${G.coach.length===1?'':'s'} at the stagecoach${G.roster.length>=rosterCap()?' (roster full)':''}.`,b:'Meet them',a:'hubTab',a1:'coach'});
 const up=upgradesReady()[0];
 if(up)rows.push({t:`You can afford a <b>${up.n}</b> upgrade.`,b:'Upgrades',a:'hubTab',a1:'upgrades',a2:up.n});
 const spare=G.trinkets.filter(tid=>!G.roster.some(x=>x.trinkets.includes(tid)));
 const wearer=ready.find(h=>h.trinkets.length<2)||G.roster.find(h=>h.trinkets.length<2);
 if(spare.length&&wearer)rows.push({t:`<b>${spare.length}</b> trinket${spare.length===1?' is':'s are'} sitting in the strongbox.`,b:'Equip',a:'heroDetail',a1:wearer.id});
 if(unseenQuests().length)rows.push({t:`<b>${unseenQuests().length}</b> new notice${unseenQuests().length===1?'':'s'} pinned to the board.`,b:'See Quests',a:'gotoEmbark'});
 rows.push({t:`Ready: <b>${ready.length}</b> hero${ready.length===1?'':'es'}${ready.length<4?' — four are needed to march':''}.`,b:'Embark',a:'gotoEmbark',primary:ready.length>=4});
 return `<div class="panel checklist"><h3>Before you march</h3>
  ${rows.map(r=>`<div class="chk-row"><span>${r.t}</span><button class="${r.primary?'primary':''}" data-act="${r.a}"${r.a1!=null?` data-a1="${r.a1}"`:''}${r.a2?` data-a2="${r.a2}"`:''}>${r.b}</button></div>`).join('')}</div>`; }
/** Journal panel: manor quests posted so far (new ones marked), plus a spoiler-free line about the notices to come. */
function noticeBoardHTML(){
 if(!locationDiscovered('manor'))return '';
 const fresh=unseenQuests(),posted=QUEST_SCHEDULE.map(e=>MISSIONS.find(m=>m.id===e.id)).filter(m=>m&&questRevealed(m.id));
 const more=posted.length<QUEST_SCHEDULE.length;
 return `<div class="panel notice-board"><h3 class="cz" style="color:var(--gold2);text-align:center">📜 Notice Board</h3>
  ${posted.map(m=>`<div class="nb-row"><b>${m.n}</b>${fresh.includes(m.id)?' <span class="nb-new">NEW</span>':''}
   <span class="small">${m.d} · <span class="gold">${m.reward}g</span></span></div>`).join('')}
  ${more?'<p class="small nb-more" style="margin-top:8px;text-align:center">More notices will be pinned as the winter drags on.</p>':''}</div>`; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({continueGame, exitToTitle, hubBuild, hubTab, newGame});
