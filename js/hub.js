/* The Hollow Estate — Ještěd · js/hub.js
   Title screen and village hub (roster, buildings, relief, upgrades, ending).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== TITLE & HUB ============================== */
function render(){ // a re-render rebuilds the DOM: put keyboard focus back on the same control
 const f=/** @type {any} */(document.activeElement),fa=f&&f.dataset&&f.dataset.act?[f.dataset.act,f.dataset.a1,f.dataset.a2]:null,scr=UI.screen;
 // painted backdrop layer (body::before) + snow between painting and cards
 document.body.classList.toggle('bg-hub',scr==='hub'); document.body.classList.toggle('bg-embark',scr==='embark');
 if(UI.screen==='title')renderTitle();
 else if(UI.screen==='hub')renderHub();
 else if(UI.screen==='embark')renderEmbark();
 else if(UI.screen==='expedition')renderExpedition();
 if(fa&&scr!=='expedition'&&scr!=='title'){ const n=$$('#app [data-act]').find(e=>e.dataset.act===fa[0]&&e.dataset.a1===fa[1]&&e.dataset.a2===fa[2]);
  if(n&&n.focus)n.focus({preventScroll:true}); } }
function renderTitle(){ const saved=load(); if(saved&&saved.settings){G=saved;applySettings();G=null;}
 $('#app').innerHTML=`<div class="title-screen">${fsBtn('ghost title-fs',false)}<div class="title-glow"></div><div class="title-fog"></div><div class="title-box">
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
 G=freshGame(); applySettings(); refreshCoach(); EXP=null; save(); UI.screen='hub'; UI.hubTab='estate'; render();
 if(!G.seenIntro){ G.seenIntro=true; save();
  narratorModal('You have inherited a house, a village, and a problem with excellent posture. Raise a party, provision them well, and send them into the Frozen Manor. The Steward is waiting to be dismissed.','To the Village'); } }
function continueGame(){ G=load(); if(!G){newGame();return;}
 muted=!!G.muted; applySettings(); audio(); if(!muted)startDrone();
 if(G.expedition&&!G.expedition.over){ EXP=deserializeExp(G.expedition); UI.screen='expedition'; }
 else UI.screen='hub';
 render(); }
/* Only "The Village" carries the full painted scene; every other tab gets a
   ~140px strip, so its content starts near the top without any scrolling. */
function hubTab(t,place){ UI.hubTab=t; UI.place=place||null; SFX.click(); render(); }
function renderHub(){ if(G.roster.length+G.coach.length<4){refreshCoach();save();} startAmbient(); const tabs=[['estate','The Village'],['roster','Roster'],['coach','Stagecoach'],['upgrades','Upgrades'],['relief','Rest & Treatment'],['graveyard','Graveyard']];
 let body='';
 if(UI.hubTab==='estate')body=hubEstate();
 else if(UI.hubTab==='roster')body=hubRoster();
 else if(UI.hubTab==='coach')body=hubCoach();
 else if(UI.hubTab==='upgrades')body=hubUpgrades();
 else if(UI.hubTab==='relief')body=hubRelief();
 else if(UI.hubTab==='graveyard')body=hubGraveyard();
 const stressed=G.roster.filter(h=>!h.resting&&(h.stress>=70||h.affliction)).length;
 const upAvail=UPGRADES.filter(u=>G.upgrades[u.id]<3&&canAfford(u.cost(G.upgrades[u.id]))).length;
 const tabBadge={coach:G.coach.length?{n:G.coach.length}:null,
  upgrades:upAvail?{n:upAvail}:null,
  relief:stressed?{n:stressed,warn:true}:null,
  graveyard:G.graveyard.length?{n:G.graveyard.length,muted:true}:null};
 const places=[
  {img:'place-coach',n:'Stagecoach',x:10,y:66,act:'hubTab',a1:'coach',tab:'coach',sub:G.coach.length?G.coach.length+' arrivals':''},
  {img:'place-tavern',n:'Tavern',x:20,y:44,act:'hubTab',a1:'relief',a2:'Tavern',tab:'relief',sub:stressed?stressed+' strained':''},
  {img:'place-abbey',n:'Abbey',x:30,y:34,act:'hubTab',a1:'relief',a2:'Abbey',tab:'relief'},
  {img:'place-sanitarium',n:'Sanitarium',x:40,y:50,act:'hubTab',a1:'relief',a2:'Sanitarium',tab:'relief',sub:G.roster.some(h=>h.affliction)?'affliction!':''},
  {img:'place-smith',n:'Blacksmith',x:49,y:72,act:'hubTab',a1:'upgrades',a2:'Blacksmith',tab:'upgrades'},
  {img:'place-guild',n:'Guild Hall',x:58,y:42,act:'hubTab',a1:'upgrades',a2:'Guild Hall',tab:'upgrades',sub:upAvail?upAvail+' ready':''},
  {img:'place-shop',n:'Provisions',x:68,y:60,act:'gotoEmbark'},
  {img:'place-graveyard',n:'Graveyard',x:79,y:72,act:'hubTab',a1:'graveyard',tab:'graveyard',sub:G.graveyard.length?G.graveyard.length+' fallen':''},
  {img:'place-gate',n:locationDiscovered('manor')?'Manor Gate':'Road Gate',x:90,y:48,act:'gotoEmbark',sub:'Embark'}];
 const full=UI.hubTab==='estate';
 // compact strip: the active place's label only, scene panned to it
 const act=places.find(p=>p.n===UI.place)||places.find(p=>p.tab===UI.hubTab)||places.find(p=>p.n==='Guild Hall');
 const sceneHTML=full?`<div class="hub-scene"><div class="shade"></div><span class="smoke" style="left:16%;top:26%"></span><span class="smoke s2" style="left:47%;top:20%"></span><span class="smoke s3" style="left:74%;top:28%"></span><div class="place-layer">
   ${places.map(p=>`<button class="place-spot ${p.tab&&UI.hubTab===p.tab?'active':''} ${p.sub?'has-sub':''}" style="left:${p.x}%;top:${p.y}%"
     data-act="${p.act}"${p.a1?` data-a1="${p.a1}"`:''}${p.a2?` data-a2="${p.a2}"`:''} aria-label="${p.n}${p.sub?', '+p.sub:''}"><span class="pl-pin"><img src="assets/${p.img}.webp" alt=""></span>
     <span class="pl-label">${p.n}</span>${p.sub?`<span class="pl-sub">${p.sub}</span>`:''}</button>`).join('')}
  </div></div>`
  :`<div class="hub-strip" aria-hidden="true" style="background-position:${act.x}% 50%"><div class="shade"></div><span class="pl-label">${act.n}</span></div>`;
 $('#app').innerHTML=`<div class="screen">${topbar()}<div class="content ${full?'':'hub-compact'}">
  <div class="hub-head"><div style="flex:1;min-width:260px">
   <h2>The Village Beneath Ještěd</h2>
   <p class="narrator">“${G.campaignWon?'The Steward is dismissed. The house sleeps — one eye open.':!locationDiscovered('manor')?'The Ještěd road is the only way out of the village. See how far it carries you.':G.bossUnlocked?'The way to the Steward’s hall stands open. He has set a place for you.':'Read the notice board, finish what is posted, and the manor’s ways will open up to you.'}”</p></div>
   <div class="row">
    <button class="primary big" data-act="gotoEmbark">Embark</button>
    ${lastPartyValid()?`<button data-act="embarkAgain" title="Same four heroes, same provisions, same objective as last time">Embark Again — Same Party</button>`:''}
    <span class="small">Expeditions completed: <b style="color:#fff">${G.missionsDone}</b></span>
   </div></div>
  ${sceneHTML}
  <div class="tabs" role="navigation" aria-label="Village">${tabs.map(([id,n])=>{const b=tabBadge[id];
   return `<button class="${UI.hubTab===id?'sel':''}" ${UI.hubTab===id?'aria-current="page"':''} data-act="hubTab" data-a1="${id}">${n}${b?` <span class="tab-badge${b.warn?' warn':b.muted?' muted':''}">${b.n}</span>`:''}</button>`;}).join('')}</div>
  ${body}
  <div class="row" style="margin-top:26px"><span class="spacer"></span>
   <button class="quiet" data-act="resetCampaign">Abandon Campaign</button></div>
 </div></div>`;
 // phones: the tab strip scrolls sideways, so keep the active tab in view
 const tb=$('.tabs'),on=tb&&tb.querySelector('.sel');
 if(on)tb.scrollLeft=Math.max(0,on.offsetLeft-(tb.clientWidth-on.offsetWidth)/2); }
function resetCampaign(){ confirmModal('Abandon this campaign entirely? Heroes, graves and gold will be forgotten.',()=>{
  localStorage.removeItem(SAVE_KEY); G=null; EXP=null; UI.screen='title'; render(); }); }
/* "Before you march": jump buttons built from data the hub already keeps. */
function marchChecklist(){ const rows=[],ready=G.roster.filter(h=>!h.resting);
 const st=[...ready].sort((a,b)=>b.stress-a.stress)[0];
 if(st&&st.stress>=15)rows.push({t:`<b>${esc(st.name.split(' ')[0])}</b> carries ${Math.round(st.stress)} stress${st.stress>=70?' <span class="red">— near breaking</span>':''}.`,b:'Relief',a:'hubTab',a1:'relief',a2:st.stress>=60?'Abbey':'Tavern'});
 if(G.coach.length)rows.push({t:`<b>${G.coach.length}</b> new arrival${G.coach.length===1?'':'s'} at the stagecoach${G.roster.length>=rosterCap()?' (roster full)':''}.`,b:'Meet them',a:'hubTab',a1:'coach'});
 const up=UPGRADES.find(u=>G.upgrades[u.id]<3&&canAfford(u.cost(G.upgrades[u.id])));
 if(up)rows.push({t:`You can afford a <b>${up.n}</b> upgrade.`,b:'Upgrades',a:'hubTab',a1:'upgrades',a2:up.n});
 const spare=G.trinkets.filter(tid=>!G.roster.some(x=>x.trinkets.includes(tid)));
 const wearer=ready.find(h=>h.trinkets.length<2)||G.roster.find(h=>h.trinkets.length<2);
 if(spare.length&&wearer)rows.push({t:`<b>${spare.length}</b> trinket${spare.length===1?' is':'s are'} sitting in the strongbox.`,b:'Equip',a:'heroDetail',a1:wearer.id});
 if(unseenQuests().length)rows.push({t:`<b>${unseenQuests().length}</b> new notice${unseenQuests().length===1?'':'s'} pinned to the board.`,b:'See Quests',a:'gotoEmbark'});
 rows.push({t:`Ready: <b>${ready.length}</b> hero${ready.length===1?'':'es'}${ready.length<4?' — four are needed to march':''}.`,b:'Choose an Expedition',a:'gotoEmbark',primary:ready.length>=4});
 return `<div class="panel checklist"><h3>Before you march</h3>
  ${rows.map(r=>`<div class="chk-row"><span>${r.t}</span><button class="${r.primary?'primary':''}" data-act="${r.a}"${r.a1!=null?` data-a1="${r.a1}"`:''}${r.a2?` data-a2="${r.a2}"`:''}>${r.b}</button></div>`).join('')}</div>`; }
function hubEstate(){
 return `${G.campaignWon?`<div class="panel" style="margin-bottom:14px;text-align:center">
   <img class="ending-art" src="assets/title.webp" alt="The manor beneath Ještěd, quiet at last">
   <h3 style="color:var(--gold2)">The Steward Is Dismissed</h3>
   <p class="narrator" style="margin:8px 0">“The house sleeps — one eye open. The village, for the first time in thirty winters, sleeps with both shut.”</p>
   ${campaignRecapHTML()}
   <div class="row" style="justify-content:center;margin-top:14px">
    <button data-act="gotoEmbark">Expeditions, For Old Times’ Sake</button>
    <button class="primary" data-act="confirmNewCampaign">Begin a New Campaign</button>
   </div></div>`:''}
  <div class="panel path-panel" style="margin-bottom:14px;text-align:center"><h3 class="cz" style="color:var(--gold2)">⛺ The Ještěd Road</h3>
   <p style="margin-top:6px">Furthest camp reached: <b class="gold">${G.path&&G.path.best||0}</b></p>
   <p class="small">${G.path&&G.path.best?'Every camp you reach is remembered.':'No camp reached yet — the first lies '+TUNE.exterior.campInterval+' crossroads up the road.'}</p></div>
  ${locationsPanelHTML()}
  ${noticeBoardHTML()}
  ${marchChecklist()}`; }
/** Village estate panel: discovered locations, and a spoiler-free rumour for the next undiscovered one. */
function locationsPanelHTML(){
 const found=LOCATIONS.filter(l=>locationDiscovered(l.id)),next=nextUndiscovered();
 return `<div class="panel loc-panel" style="margin-bottom:14px;text-align:center"><h3 class="cz" style="color:var(--gold2)">❄ Places Beyond the Village</h3>
  ${found.map(l=>`<p style="margin-top:6px"><b class="gold">${l.n}</b> <span class="small">· discovered — ${l.d}</span></p>`).join('')}
  ${next?`<p class="small loc-rumour" style="margin-top:6px">${next.rumour} <span class="small">Reach further camps to learn more.</span></p>`:''}</div>`; }
/** Village estate panel: manor quests posted so far (new ones marked), plus a spoiler-free line about the notices to come. */
function noticeBoardHTML(){
 if(!locationDiscovered('manor'))return '';
 const fresh=unseenQuests(),posted=QUEST_SCHEDULE.map(e=>MISSIONS.find(m=>m.id===e.id)).filter(m=>m&&questRevealed(m.id));
 const more=posted.length<QUEST_SCHEDULE.length;
 return `<div class="panel notice-board"><h3 class="cz" style="color:var(--gold2);text-align:center">📜 Notice Board</h3>
  ${posted.map(m=>`<div class="nb-row"><b>${m.n}</b>${fresh.includes(m.id)?' <span class="nb-new">NEW</span>':''}
   <span class="small">${m.d} · <span class="gold">${m.reward}g</span></span></div>`).join('')}
  ${more?'<p class="small nb-more" style="margin-top:8px;text-align:center">More notices will be pinned as the winter drags on.</p>':''}</div>`; }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({continueGame, hubTab, newGame, resetCampaign});
