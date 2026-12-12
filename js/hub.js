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
 const stressed=G.roster.filter(h=>h.stress>=70).length;
 const places=[
  {img:'place-coach',n:'Stagecoach',x:11,y:64,act:'hubTab',a1:'coach',tab:'coach',sub:G.coach.length?G.coach.length+' arrivals':''},
  {img:'place-tavern',n:'Tavern',x:20.5,y:50,act:'hubTab',a1:'relief',a2:'Tavern',tab:'relief',sub:stressed?stressed+' near breaking':''},
  {img:'place-abbey',n:'Abbey',x:29,y:46,act:'hubTab',a1:'relief',a2:'Abbey',tab:'relief'},
  {img:'place-sanitarium',n:'Sanitarium',x:41,y:54,act:'hubTab',a1:'relief',a2:'Sanitarium',tab:'relief',sub:G.roster.some(h=>h.affliction)?'affliction!':''},
  {img:'place-smith',n:'Blacksmith',x:49.5,y:68,act:'hubTab',a1:'upgrades',a2:'Blacksmith',tab:'upgrades'},
  {img:'place-guild',n:'Guild Hall',x:58,y:52,act:'hubTab',a1:'upgrades',a2:'Guild Hall',tab:'upgrades'},
  {img:'place-shop',n:'Provisions',x:67,y:62,act:'gotoEmbark'},
  {img:'place-graveyard',n:'Graveyard',x:79,y:70,act:'hubTab',a1:'graveyard',tab:'graveyard',sub:G.graveyard.length?G.graveyard.length+' fallen':''},
  {img:'place-gate',n:'Manor Gate',x:91,y:54,act:'gotoEmbark',sub:'Embark'}];
 const full=UI.hubTab==='estate';
 // compact strip: the active place's label only, scene panned to it
 const act=places.find(p=>p.n===UI.place)||places.find(p=>p.tab===UI.hubTab)||places.find(p=>p.n==='Guild Hall');
 const sceneHTML=full?`<div class="hub-scene"><div class="shade"></div><span class="smoke" style="left:16%;top:26%"></span><span class="smoke s2" style="left:47%;top:20%"></span><span class="smoke s3" style="left:74%;top:28%"></span><div class="place-layer">
   ${places.map(p=>`<button class="place-spot ${p.tab&&UI.hubTab===p.tab?'active':''}" style="left:${p.x}%;top:${p.y}%"
     data-act="${p.act}"${p.a1?` data-a1="${p.a1}"`:''}${p.a2?` data-a2="${p.a2}"`:''} aria-label="${p.n}"><img src="assets/${p.img}.webp" alt="">
     <span class="pl-label">${p.n}</span>${p.sub?`<span class="pl-sub">${p.sub}</span>`:''}</button>`).join('')}
  </div></div>`
  :`<div class="hub-strip" aria-hidden="true" style="background-position:${act.x}% 50%"><div class="shade"></div><span class="pl-label">${act.n}</span></div>`;
 $('#app').innerHTML=`<div class="screen">${topbar()}<div class="content ${full?'':'hub-compact'}">
  <div class="hub-head"><div style="flex:1;min-width:260px">
   <h2>The Village Beneath Ještěd</h2>
   <p class="narrator">“${G.campaignWon?'The Steward is dismissed. The house sleeps — one eye open.':G.bossUnlocked?'The way to the Steward’s hall stands open. He has set a place for you.':'Complete expeditions to learn the manor’s ways. Three successes will open the Steward’s hall.'}”</p></div>
   <div class="row">
    <button class="primary big" data-act="gotoEmbark">Embark — The Frozen Manor</button>
    ${lastPartyValid()?`<button data-act="embarkAgain" title="Same four heroes, same provisions, same objective as last time">Embark Again — Same Party</button>`:''}
    <span class="small">Expeditions completed: <b style="color:#fff">${G.missionsDone}</b>${G.bossUnlocked?'':' · Steward unlocks at 3'}</span>
   </div></div>
  ${sceneHTML}
  <div class="tabs" role="navigation" aria-label="Village">${tabs.map(([id,n])=>`<button class="${UI.hubTab===id?'sel':''}" ${UI.hubTab===id?'aria-current="page"':''} data-act="hubTab" data-a1="${id}">${n}</button>`).join('')}</div>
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
  ${marchChecklist()}`; }
function hubRoster(){ if(!G.roster.length)return `<div class="panel"><p>No heroes remain. The stagecoach, mercifully, still runs.</p>
  <button style="margin-top:10px" data-act="hubTab" data-a1="coach">Recruit</button></div>`;
 const sorted=[...G.roster].sort((a,b)=>UI.sort==='stress'?b.stress-a.stress
  :UI.sort==='level'?b.level-a.level||b.xp-a.xp:a.name.localeCompare(b.name));
 return `<div class="row" style="margin-bottom:10px"><span class="small">Sort:</span>
  ${[['stress','Most stressed'],['level','Resolve'],['name','Name']].map(([k,n])=>
   `<button class="ghost ${UI.sort===k?'sel':''}" data-act="setSort" data-a1="${k}">${n}</button>`).join('')}</div>
  <div class="grid roster-grid">${sorted.map(h=>heroCard(h,{act:'heroDetail',arg:h.id})).join('')}</div>
  <p class="small" style="margin-top:10px">Tap a hero to upgrade equipment, equip trinkets, or dismiss them.</p>`; }
function heroDetail(id){ const h=heroById(id); if(!h)return; SFX.click(); UI.selHero=id;
 const c=CLASSES[h.cls],st=heroStats(h);
 const upCost=l=>150+l*150, maxUp=2+G.upgrades.smith, maxSkill=2+G.upgrades.guild;
 // next-level preview: the same heroStats the game uses, on a copy one level higher
 const nx=(k)=>heroStats({...h,[k]:h[k]+1});
 const prev={weapon:()=>{const n=nx('weapon');return `DMG ${st.dmg[0]}–${st.dmg[1]} → ${n.dmg[0]}–${n.dmg[1]}`;},
  armor:()=>{const n=nx('armor');return `HP ${st.maxHp} → ${n.maxHp} · Dodge ${st.dodge} → ${n.dodge} · PROT ${st.prot}% → ${n.prot}%`;},
  skill:()=>{const n=nx('skill');return `Skill damage ${st.dmgPct>=0?'+':''}${st.dmgPct}% → ${n.dmgPct>=0?'+':''}${n.dmgPct}%`;}};
 const upRow=(label,lvl,max,fn,key)=>{ const cost=upCost(lvl),poor=G.gold<cost;
  return `<div class="up-row"><div class="row"><span style="min-width:150px">${label} <b style="color:#fff">${levelPips(lvl,max)}</b></span>
  ${lvl<max?`<div class="act"><button data-act="${fn}" data-a1="${h.id}" ${poor?'disabled':''}>Upgrade · ${cost} gold</button>${needText(poor?`Need ${cost}g`:'')}</div>`:`<div class="act"><button disabled>Maxed</button>${needText('Max level — upgrade the village to go further')}</div>`}</div>
  ${lvl<max?`<div class="small up-prev">Next: ${prev[key]()}</div>`:''}</div>`; };
 const trinketOpts=G.trinkets.map(tid=>{const t=TRINKETS.find(x=>x.id===tid);
  const worn=G.roster.some(x=>x.trinkets.includes(tid));
  let cmp='';
  if(!h.trinkets.includes(tid)&&h.trinkets.length){
   cmp=h.trinkets.map(eid=>{const e=TRINKETS.find(x=>x.id===eid);
    const keys=new Set([...Object.keys(t.mod),...Object.keys(e.mod)]);
    const diffs=[...keys].map(k=>{const d=(t.mod[k]||0)-(e.mod[k]||0);
     return d?`${d>0?'+':''}${d} ${k}`:null;}).filter(Boolean).join(', ');
    return `<div class="small" style="flex-basis:100%">vs ${e.n}: ${diffs||'no stat difference'}</div>`;}).join(''); }
  return `<div class="row"><span style="flex:1"><b style="color:#fff">${t.n}</b> <span class="small">${t.d}</span></span>${cmp}
   ${h.trinkets.includes(tid)?`<button data-act="unequipTrinket" data-a1="${h.id}" data-a2="${tid}">Unequip</button>`
    :worn?'<span class="small">worn by another</span>'
    :`<div class="act"><button data-act="equipTrinket" data-a1="${h.id}" data-a2="${tid}" ${h.trinkets.length>=2?'disabled':''}>Equip</button>${needText(h.trinkets.length>=2?'Both slots full — unequip one first':'')}</div>`}</div>`;}).join('');
 modal(`<div class="row" style="align-items:flex-start">${portraitHTML(h.cls,'big')}
  <div style="flex:1;min-width:220px"><h2>${esc(h.name)}</h2><div class="hcls">${c.name} · Resolve ${h.level} (XP ${h.xp})</div>
  <p class="small" style="margin:6px 0">${c.desc}</p>${bars(h)}<div>${heroTags(h)}</div>
  <p class="small" style="margin-top:8px">DMG ${st.dmg[0]}–${st.dmg[1]} · SPD ${st.spd} · Dodge ${st.dodge} · PROT ${st.prot}% · Crit ${st.crit}%</p></div></div>
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">Skills</h3>
  ${c.skills.map(s=>`<div class="small" style="margin:3px 0"><b style="color:#fff">${s.n}</b> <span class="gold">[from ${s.from.join('/')} → ${Array.isArray(s.to)?s.to.join('/'):s.to}]</span> ${s.desc}</div>`).join('')}
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">Equipment & Training</h3>
  <div class="grid" style="gap:8px">
   ${upRow('Weapon',h.weapon,maxUp,'upWeapon','weapon')}
   ${upRow('Armour',h.armor,maxUp,'upArmor','armor')}
   ${upRow('Skill training',h.skill,maxSkill,'upSkill','skill')}</div>
  <h3 class="cz" style="color:var(--gold2);margin:16px 0 8px">Trinkets (${h.trinkets.length}/2)</h3>
  ${G.trinkets.length?trinketOpts:'<p class="small">None owned. The manor provides, eventually.</p>'}
  <div class="row" style="margin-top:18px"><button data-act="closeModalRender">Close</button><span class="spacer"></span>
  <button class="ghost" data-act="dismissHero" data-a1="${h.id}">Dismiss Hero</button></div>`); }
/* The topbar sits behind the modal: re-render it too so the gold is current. */
function spentGold(){ popRes('gold'); render(); }
function upWeapon(id){const h=heroById(id),cost=150+h.weapon*150;if(G.gold<cost)return;G.gold-=cost;h.weapon++;SFX.coin();save();spentGold();heroDetail(id);toast(`−${cost}g · ${h.name.split(' ')[0]}’s weapon reaches level ${h.weapon}`);}
function upArmor(id){const h=heroById(id),cost=150+h.armor*150;if(G.gold<cost)return;G.gold-=cost;h.armor++;h.hp=Math.min(maxHp(h),h.hp+3);SFX.coin();save();spentGold();heroDetail(id);toast(`−${cost}g · ${h.name.split(' ')[0]}’s armour reaches level ${h.armor}`);}
function upSkill(id){const h=heroById(id),cost=150+h.skill*150;if(G.gold<cost)return;G.gold-=cost;h.skill++;SFX.coin();save();spentGold();heroDetail(id);toast(`−${cost}g · ${h.name.split(' ')[0]} trains to level ${h.skill}`);}
function equipTrinket(id,tid){const h=heroById(id);if(h.trinkets.length>=2)return;SFX.sparkle();h.trinkets.push(tid);h.hp=Math.min(h.hp,maxHp(h));save();heroDetail(id);const t=TRINKETS.find(x=>x.id===tid);toast(`${h.name.split(' ')[0]} equips ${t?t.n:'a trinket'}`);}
function unequipTrinket(id,tid){const h=heroById(id);SFX.click();h.trinkets=h.trinkets.filter(x=>x!==tid);h.hp=Math.min(h.hp,maxHp(h));save();heroDetail(id);}
function dismissHero(id){const h=heroById(id);
 confirmModal('Dismiss '+esc(h.name)+'? They will leave the village for good.',()=>{
 G.roster=G.roster.filter(x=>x.id!==id);SFX.creak();save();render();});}
function rosterLine(){ const names={};
 G.roster.forEach(h=>{ const n=CLASSES[h.cls].name; names[n]=(names[n]||0)+1; });
 const have=Object.entries(names).map(([n,c])=>n+(c>1?' ×'+c:'')).join(', ');
 const missing=Object.values(CLASSES).map(c=>c.name).filter(n=>!names[n]);
 return `Roster ${G.roster.length}/${rosterCap()}${have?': '+have:''}.${missing.length?' No '+missing.join(' or ')+' yet.':' Every class is represented.'}`; }
function hubCoach(){ const full=G.roster.length>=rosterCap();
 return `<div class="panel place-head" style="margin-bottom:14px"><img src="assets/place-coach.webp" alt="The stagecoach"><div><h3>Stagecoach Arrivals</h3>
  <p class="small">Recruiting is free. Keeping them alive is the expensive part.</p>
  <p class="small" style="margin-top:4px">${rosterLine()}</p></div></div>
  <div class="grid roster-grid">${G.coach.map((h,i)=>heroCard(h,{cond:['arrival','Arrival'],extra:`<p class="role-line">${roleLine(h.cls)}</p>
   <p class="small" style="margin-top:4px">${CLASSES[h.cls].desc}</p>
   <div class="act block" style="margin-top:10px"><button class="btn-block" data-act="recruit" data-a1="${i}" aria-label="Recruit ${esc(h.name)}, ${CLASSES[h.cls].name}" ${full?'disabled':''}>Recruit ${esc(h.name.split(' ')[0])}</button>
   ${needText(full?`Roster full (${G.roster.length}/${rosterCap()})`:'')}</div>`})).join('')||'<p class="panel">No arrivals this week.</p>'}</div>`; }
function recruit(i){ if(G.roster.length>=rosterCap())return; const h=G.coach.splice(i,1)[0];
 G.roster.push(h); SFX.bell(); save(); render(); toast(`${h.name.split(' ')[0]} joins the roster (${G.roster.length}/${rosterCap()})`); }
const UPGRADES=[
 {id:'smith',img:'place-smith',n:'Blacksmith',d:'Raises weapon & armour upgrade limit (+1 per level).',cost:l=>({crests:3+l*3})},
 {id:'guild',img:'place-guild',n:'Guild Hall',d:'Raises skill training limit (+1 per level).',cost:l=>({busts:3+l*3})},
 {id:'tavern',img:'place-tavern',n:'Tavern',d:'+1 stress-relief slot per week, cheaper drinks.',cost:l=>({crests:2+l*2})},
 {id:'abbey',img:'place-abbey',n:'Abbey',d:'+1 meditation slot per week, deeper calm.',cost:l=>({busts:2+l*2})},
 {id:'coach',img:'place-coach',n:'Stagecoach Network',d:'+2 roster capacity, +1 recruit per week.',cost:l=>({crests:2+l*2,busts:1+l})}];
function costStr(c){ return Object.entries(c).map(([k,v])=>v+' '+(k==='crests'?'◆ crests':'♟ busts')).join(' + '); }
function canAfford(c){ return Object.entries(c).every(([k,v])=>G[k]>=v); }
function hubUpgrades(){ return `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">
 ${UPGRADES.map(u=>{const lvl=G.upgrades[u.id],cost=lvl>=3?null:u.cost(lvl);
  const miss=cost?Object.entries(cost).filter(([k,v])=>G[k]<v).map(([k,v])=>{const n=v-G[k];return `${n} more ${k==='crests'?'crest':'bust'}${n===1?'':'s'}`;}):[];
  return `<div class="panel" ${UI.place===u.n?'style="outline:2px solid var(--amber)"':''}><img class="place-banner" src="assets/${u.img}.webp" alt="${u.n}"><h3>${u.n} <span class="gold">${levelPips(lvl,3)}</span></h3>
  <p class="small">${u.d}</p><div class="act block" style="margin-top:10px">
  ${cost?`<button data-act="buyUpgrade" data-a1="${u.id}" ${canAfford(cost)?'':'disabled'}>Upgrade · ${costStr(cost)}</button>${needText(miss.length?'Need '+miss.join(' and '):'')}`
   :`<button disabled>Fully restored</button>${needText('Max level')}`}
  </div></div>`;}).join('')}</div>
 <p class="small" style="margin-top:12px">Crests and busts are heirlooms recovered from the manor’s curios and strongboxes.</p>`; }
function buyUpgrade(id){ const u=UPGRADES.find(x=>x.id===id),lvl=G.upgrades[id]; if(lvl>=3)return;
 const cost=u.cost(lvl); if(!canAfford(cost))return;
 Object.entries(cost).forEach(([k,v])=>G[k]-=v); G.upgrades[id]++; SFX.coin(); save();
 popRes(...Object.keys(cost)); render(); toast(`−${costStr(cost)} · ${u.n} reaches level ${G.upgrades[id]}`); }
function hubRelief(){ const tavSlots=2+G.upgrades.tavern, abbSlots=2+G.upgrades.abbey;
 const tavCost=50-G.upgrades.tavern*8, abbCost=70-G.upgrades.abbey*10;
 const SITS='sits out next expedition';
 // one button + its visible reason (or the rest note when it is available)
 const btn=(label,act,h,a2,why)=>`<div class="act"><button class="${a2==='quirk'?'ghost':''}" data-act="${act}" data-a1="${h.id}"${a2&&a2!=='quirk'?` data-a2="${a2}"`:''} ${why?'disabled':''}>${label}</button>${needText(why||SITS,why?'':'note')}</div>`;
 const spend=(used,slots,cost,h)=>h.stress<15?'Stress too low (<15)':used>=slots?'No slots this week':G.gold<cost?`Need ${cost}g`:'';
 const row=h=>`<div class="panel hero-card">${portraitHTML(h.cls)}
  <div style="flex:1"><div class="hname">${esc(h.name)}</div><div class="hcls">${CLASSES[h.cls].name}</div>${bars(h)}
  <div>${heroTags(h)}</div><div class="row relief-btns" style="margin-top:8px;align-items:flex-start">
   ${h.resting?'<span class="small">Resting — sits out the next expedition.</span>':`
   ${btn(`Tavern −40 stress · ${tavCost}g`,'relief',h,'tavern',spend(G.reliefUsed.tavern,tavSlots,tavCost,h))}
   ${btn(`Abbey −60 stress · ${abbCost}g`,'relief',h,'abbey',spend(G.reliefUsed.abbey,abbSlots,abbCost,h))}
   ${h.affliction?btn(`Sanitarium: cure ${h.affliction} · 200g`,'treatAffliction',h,null,G.gold<200?'Need 200g':''):''}
   ${h.quirks.some(n=>QUIRKS_NEG.some(q=>q.n===n))?btn('Remove a flaw · 150g','treatQuirk',h,'quirk',G.gold<150?'Need 150g':''):''}`}
  </div></div></div>`;
 const sorted=[...G.roster].sort((a,b)=>(a.resting?1:0)-(b.resting?1:0)||b.stress-a.stress);
 return `<div class="panel" style="margin-bottom:14px"><div class="row" style="align-items:flex-start">
   <img src="assets/place-tavern.webp" alt="The tavern" style="width:92px;height:92px;object-fit:cover;border-radius:8px;border:1px solid var(--gold)">
   <img src="assets/place-abbey.webp" alt="The abbey" style="width:92px;height:92px;object-fit:cover;border-radius:8px;border:1px solid var(--gold)">
   <img src="assets/place-sanitarium.webp" alt="The sanitarium" style="width:92px;height:92px;object-fit:cover;border-radius:8px;border:1px solid var(--gold)">
   <div style="flex:1;min-width:220px"><h3>${UI.place?UI.place+' — ':''}Rest & Treatment</h3>
  <p class="small">Tavern slots this week: ${tavSlots-G.reliefUsed.tavern}/${tavSlots} · Abbey slots: ${abbSlots-G.reliefUsed.abbey}/${abbSlots}.
  Resting heroes sit out the next expedition. Wounds heal fully between expeditions; stress does not. Most stressed first.</p></div></div></div>
  <div class="grid roster-grid">${sorted.map(row).join('')||'<p class="panel">No heroes.</p>'}</div>`; }
function relief(id,kind){ const h=heroById(id);
 const cost=kind==='tavern'?50-G.upgrades.tavern*8:70-G.upgrades.abbey*10;
 if(G.gold<cost)return; const was=Math.round(h.stress); G.gold-=cost; G.reliefUsed[kind]++;
 h.stress=Math.max(0,h.stress-(kind==='tavern'?40:60)); h.resting=true; SFX.heal(); save(); popRes('gold'); render();
 toast(`−${cost}g · ${h.name.split(' ')[0]} eases at the ${kind==='tavern'?'Tavern':'Abbey'} (stress ${was} → ${Math.round(h.stress)})`); }
function treatAffliction(id){ const h=heroById(id); if(G.gold<200)return; G.gold-=200; const aff=h.affliction;
 h.affliction=null; h.stress=Math.min(h.stress,40); h.resting=true; SFX.bell(); save(); popRes('gold'); render();
 toast(`−200g · ${h.name.split(' ')[0]} is cured of ${aff}`); }
function treatQuirk(id){ const h=heroById(id); if(G.gold<150)return;
 const neg=h.quirks.find(n=>QUIRKS_NEG.some(q=>q.n===n)); if(!neg)return;
 G.gold-=150; h.quirks=h.quirks.filter(n=>n!==neg); h.resting=true; SFX.heal(); save(); popRes('gold'); render();
 toast(`−150g · ${h.name.split(' ')[0]} is rid of ${neg}`); }
function hubGraveyard(){ if(!G.graveyard.length)return `<div class="panel" style="text-align:center;padding:26px">
  <img class="place-banner" style="height:210px" src="assets/place-graveyard.webp" alt="The churchyard">
  <h3>The Churchyard</h3><p class="narrator">“Empty graves, patiently waiting. The sexton has dug ahead.”</p></div>`;
 const epitaphs=['The lantern is lit for them still.','Snow covers all debts.','They held the line. The line remembers.','Gone to keep the house company.','No bell tolls louder than memory.'];
 return `<div class="panel grave-head"><img class="place-banner" style="height:170px" src="assets/place-graveyard.webp" alt="The churchyard">
  <h3>The Churchyard</h3><p class="narrator">“${G.graveyard.length} name${G.graveyard.length===1?'':'s'} in cold stone. Read them slowly; the manor does.”</p></div>
  <div class="grid roster-grid">${G.graveyard.map((d,i)=>`<div class="panel grave-card">
  <div class="cross">†</div>
  ${portraitHTML(d.cls,'grave','filter:grayscale(1) brightness(.72);margin:6px auto 0')}
  <div class="hname" style="margin-top:8px">${esc(d.name)}</div>
  <div class="hcls"><span class="class-ico">${CLASS_ICON[d.cls]||''}</span>${CLASSES[d.cls].name} · Resolve ${d.level}</div>
  <p class="small">Fell in week ${d.week}. ${esc(d.cause||'The manor keeps its own counsel.')}</p>
  <p class="epitaph">“${epitaphs[i%epitaphs.length]}”</p></div>`).join('')}</div>`; }
