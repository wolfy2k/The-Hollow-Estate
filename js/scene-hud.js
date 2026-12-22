/* The Hollow Estate — Ještěd · js/scene-hud.js
   Expedition shell and HUD DOM around the canvas (party/enemy plates, hints, banners).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- shell + HUD ---------- */
/** The top-bar toolbar: every button is the shared uiBtn component. */
function hudButtonsHTML(){ return `
    ${uiBtn({size:'bar',id:'btn-help',cls:'hud-utility',act:'showHelp',title:'How to play',aria:'How to play',label:'?'})}
    ${uiBtn({size:'bar',id:'btn-light',cls:'torch-line',act:'toggleLight',title:'The lantern (L)',pressed:false,
     attrs:'aria-haspopup="dialog"',
     label:'<span class="lb-ghost"></span><span class="lb-fill"></span>'
      +'<span class="lb-ticks" aria-hidden="true"><i></i><i></i><i></i></span>'
      +'<span class="lb-lbl"><span class="tl-i" aria-hidden="true">🔥</span><span class="tl-w" id="hud-torch-label"></span></span>'})}
    ${uiBtn({size:'bar',id:'btn-bag',icon:'bag',act:'toggleLoot',title:'What you carry (I)',aria:'What you carry (I)',pressed:false,
     attrs:'aria-haspopup="dialog"',label:'Bag'})}
    ${uiBtn({size:'bar',id:'btn-map',icon:'map',act:'toggleMap',title:'Map (M)',aria:'Map (M)',pressed:false,label:'Map'})}
    ${uiBtn({size:'bar',id:'btn-mute',cls:'hud-utility',act:'toggleMuteScene',title:'Sound on/off',pressed:muted,
     aria:muted?'Sound is off. Turn sound on':'Sound is on. Mute sound',label:muted?'♪̸':'♪'})}
    ${fsBtn('btn btn-bar hud-utility',false)}
    ${uiBtn({size:'bar',tone:'danger',id:'btn-retreat',icon:'home',act:'retreatClick',aria:'Retreat to the village',
     label:'Retreat'})}`; }
function renderExpedition(){ const s=scene(); s.ended=false;
 $('#app').innerHTML=`<div class="game-shell">
  <canvas id="game" role="img" aria-label="The expedition scene"></canvas>
  <div id="sr-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
  <div id="topbar">
   <div class="hud-obj"><div class="obj-title" id="hud-title"></div></div>
   <div class="hud-track"><div class="obj-sub" id="hud-obj"></div>
    <div class="obj-prog" id="hud-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i id="hud-prog-fill"></i></div></div>
   <div class="turn-chips" id="turn-chips"></div>
   <div id="loot-tray" role="group" aria-label="Wealth carried"></div>
   <div class="hud-btns">
    ${hudButtonsHTML()}</div>
   ${uiBtn({size:'bar',id:'btn-menu',cls:'hud-menu',icon:'menu',act:'showExpeditionMenu',aria:'Menu',
    attrs:'aria-haspopup="dialog"',label:'Menu'})}
  </div>
  <div id="banner" data-act="dismissBanner"></div>
  <div id="guide" class="guide" role="status" hidden></div>
  <div id="dock">
   <div id="narrator" data-act="narratorHide"></div>
   <div id="midstrip"><div id="preview"></div><div id="action-bar"></div><div id="hintbar"></div></div>
   <div id="skill-bar"></div>
  </div>
  <div id="minimap" hidden></div>
  <div id="summary" hidden></div>
 </div>`;
 setLayout(innerWidth,innerHeight);
 const cv=$('#game');
 cv.addEventListener('pointerdown',()=>{ if($('#guide')&&!$('#guide').hidden)hideGuide(); });
 // before the tap handler, so a tip it raises survives
 cv.addEventListener('pointerdown',onCanvasTap);
 cv.addEventListener('pointerup',onCanvasRelease);
 cv.addEventListener('pointercancel',()=>{ scene().press=null; });
 guideReset();
 cv.addEventListener('pointermove',onCanvasMove);
 cv.addEventListener('contextlost',e=>{e.preventDefault();});
 cv.addEventListener('contextrestored',()=>{fsRelayout();});
 startLoop(); startWind(); startAmbient(); updateHUD();
 const room=EXP.map.rooms[EXP.room];
 if(!EXP.combat&&EXP.combatState&&resumeCombat())return; // reload mid-fight: resume the turn
 if(isExterior()&&!EXP.combat&&EXP.roadLeg){
  const leg=EXP.roadLeg;
  if(leg.resolved){ setTimeout(()=>{ if(EXP&&!EXP.combat&&EXP.roadLeg&&UI.screen==='expedition')resumeExteriorLeg(); },250); return; }
  if(leg.eventKind==='curio'){ startRoadCurio(leg); return; }
  if(leg.eventKind==='ambush'){ s.busy=true; setTimeout(()=>{ s.busy=false;
 if(EXP&&!EXP.combat&&EXP.roadLeg&&UI.screen==='expedition')enterRoadAmbush(leg); },450); return; }
 }
 if(!EXP.combat)hint((room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared
  ?'Tap the glowing object to investigate':(isExterior()?'Tap a signpost board to march forward'+kbd('↑/↓ choose, Enter marches · M map'):(summitOn()?'Tap a signpost board to walk on':'Tap a glowing door to walk')+kbd('←/→ to move · M map')));
 if(!EXP.combat&&(room.type==='battle'||room.type==='boss')&&!room.cleared&&s.suppressAuto!==EXP.room&&!s.busy){
  s.busy=true; setTimeout(()=>{s.busy=false; if(EXP&&!EXP.combat&&UI.screen==='expedition')enterRoomCombat();},750); }
}
/** Short objective for a phone's status row (the long line stays for wider screens). */
function objectiveShort(){ const m=mission();
 if(EXP.objectiveDone)return 'Objective done';
 const sp=summitProgress(m); if(sp)return sp.short;
 if(m.objective==='explore')return `Rooms ${EXP.explored}/${m.need}`;
 if(m.objective==='gather')return `Relics ${EXP.relics}/${m.need}`;
 return m.objective==='captive'?'Find '+m.foeShort:'Find '+place().bossFace; }
function toggleMuteScene(){ applyMute(!muted); }
function toggleMap(){ const s=scene(); s.mapOpen=!s.mapOpen; if(s.mapOpen){ s.lightOpen=false; s.lootOpen=false; } SFX.click();
 updateHUD(); }
function retreatClick(){ const s=scene(); if(EXP.over)return;
 // the button is disabled mid-fight (the way out is Flee) and at a camp (ride the carriage home); this guards other callers
 if(EXP.combat||extAtCamp()||s.busy)return;
 s.retreatConfirm=!s.retreatConfirm; SFX.click(); updateHUD(); }
function confirmRetreat(){ scene().retreatConfirm=false; retreat(); }
function cancelRetreat(){ scene().retreatConfirm=false; SFX.click(); updateHUD(); }
/** Title: a small eyebrow (mission, or the fight kind) over the place or the round. textContent reads both. */
function hudTitle(room,C){ const t=$('#hud-title'); if(!t)return;
 const legDest=isExterior()&&!C&&EXP.roadLeg&&EXP.map.rooms[EXP.roadLeg.to];
 const eye=C?(C.roadAmbush?'Roadside ambush':mission().n):mission().n;
 const main=C?'Round '+Math.max(1,C.round):legDest?(legDest.roadName||roomTitle(legDest)):roomTitle(room);
 t.innerHTML=`<span class="ot-m">${esc(eye)}</span><span class="ot-sep"> — </span>`
  +`<span class="ot-l">${legDest?'<span class="ot-pre">En route · </span>':''}${esc(main)}</span>`; }
/** Centre of the bar: the camp track on the road, the objective line and its bar indoors. */
function hudTrack(room){ const s=scene(),obj=$('#hud-obj'),prog=$('#hud-prog'),fill=$('#hud-prog-fill'); if(!obj||!prog||!fill)return;
 const tr=$('.hud-track'); if(tr)tr.classList.toggle('road',isExterior());
 if(isExterior()){ obj.innerHTML=campTrackHTML();
  const lbl=campProgressLabel(room); obj.title=lbl; prog.setAttribute('aria-label',lbl);
  prog.setAttribute('aria-valuenow',String(Math.round(campStretchProgress()*100)));
  if(s.levelPulse&&tr){ s.levelPulse=false; tr.classList.remove('pulse'); void tr.offsetWidth; tr.classList.add('pulse');
   tr.addEventListener('animationend',()=>tr.classList.remove('pulse'),{once:true});
 } // the container persists, so re-renders never restart it
  return; }
 const m=mission(),sp=summitProgress(m),cur=sp?sp.cur:m.objective==='explore'?EXP.explored:m.objective==='gather'?EXP.relics
  :EXP.objectiveDone?1:0;
 const need=sp?sp.need:bossObjective(m)?1:m.need,pct=clamp(cur/need*100,0,100);
 obj.innerHTML=`<span class="os-long">${esc(objectiveText())}</span><span class="os-short">${esc(objectiveShort())}</span>`;
 obj.title=''; prog.className='obj-prog'+(EXP.objectiveDone?' done':''); fill.style.width=pct+'%';
 prog.setAttribute('aria-label','Objective progress'); prog.setAttribute('aria-valuenow',String(Math.round(pct))); }
/** Wealth carried, as plain text with the village's symbols: gold always, crests and busts once there are some. Not a button: the
 *  Bag beside it opens the full list. The chips persist between updates, so the numbers can count up. */
function hudLoot(){ const s=scene(),tray=$('#loot-tray'); if(!tray)return;
 if(!tray.firstChild){ const chip=(k,ic,name)=>`<span class="loot-chip ${k}" title="${name}"><i class="lc-i" aria-hidden="true">${ic}</i>`
   +`<span class="lc-n"></span><span class="sr-only"> ${name}</span></span>`;
  tray.innerHTML=chip('gold',resIcon('gold'),'gold')
   +`<span class="lc-heir">${chip('crest',resIcon('crest'),'crests')}${chip('bust',resIcon('bust'),'busts')}</span>`; }
 const set=(k,n,fmt)=>{ const c=/** @type {HTMLElement} */(tray.querySelector('.'+k));
  c.hidden=k!=='gold'&&!n; countTo(/** @type {HTMLElement} */(c.querySelector('.lc-n')),n,fmt); };
 set('gold',EXP.gold,fmtGold); set('crest',EXP.crests||0,String); set('bust',EXP.busts||0,String);
 const bag=$('#btn-bag'); if(bag)bag.setAttribute('aria-pressed',String(!!s.lootOpen));
 s.lootPop=false; }
/** @type {Map<Element,number>} */ const COUNTERS=new Map();
/** Show a number rolling up (or down) to its new value, one step at a time: 1 → 2 → 3 → 4 → 5. Slow enough to read, never long;
 *  It is a readout, so it keeps its own pace whatever the game speed; Reduce motion just sets it. */
function countTo(el,to,fmt){ if(!el)return;
 if(el.dataset.t===String(to)&&COUNTERS.has(el))return; // already on its way there
 const from=el.dataset.v===undefined?to:+el.dataset.v;
 cancelAnimationFrame(COUNTERS.get(el)||0); COUNTERS.delete(el); el.dataset.t=String(to);
 const set=v=>{ el.dataset.v=String(v); el.textContent=fmt(v); };
 if(from===to||reducedMotion()||document.hidden){ set(to); return; }
 const dur=Math.min(1400,Math.max(500,Math.abs(to-from)*110)),t0=performance.now();
 const tick=now=>{ const k=Math.min(1,(now-t0)/dur);
  if(k>=1){ set(to); COUNTERS.delete(el); return; }
  set(Math.round(from+(to-from)*k)); COUNTERS.set(el,requestAnimationFrame(tick)); };
 COUNTERS.set(el,requestAnimationFrame(tick)); }
/** Gold in the bar stays short: 12.3k from 10000. */
function fmtGold(n){ return n>=10000?(n/1000).toFixed(1).replace(/\.0$/,'')+'k':String(n); }
function toggleLoot(){ const s=scene(); s.lootOpen=!s.lootOpen; if(s.lootOpen){ s.mapOpen=false; s.lightOpen=false; }
 SFX.click(); updateHUD(); }
/** Spoils panel: the map dialog's frame (title, intro, picture, footer with the cost of leaving and Close). */
function renderLootPanel(mm){ const T=TUNE.exterior,ext=isExterior();
 const med=(ic,n,l)=>`<div class="lt-med${n?'':' none'}"><i class="lt-ring" aria-hidden="true">${ic}</i><b>${n}</b><span>${l}</span></div>`;
 const risk=ext?`Retreat drops <b>${EXP.gold-Math.round(EXP.gold*T.retreatGoldKeep)}g</b> · Flee <b>${fleeGoldLoss(EXP.gold)}g</b> · a wipe loses all`
  :'Retreat keeps what you carry · a wipe loses all';
 const finds=EXP.loot.length?`<div class="lt-head">Named finds</div>`+EXP.loot.map(l=>`<div class="lt-find"><i aria-hidden="true">✦</i>${esc(lootName(l))}</div>`).join('')
  :'<p class="small lt-empty">No named finds yet. Curios, strongboxes and the road pay them out.</p>';
 mm.innerHTML=`<h3>What you carry</h3>
  <p class="small map-intro">Your spoils and what is left of your supplies.</p>
  <div class="lt-gold"><span aria-hidden="true">●</span>${EXP.gold.toLocaleString('en-US')}<small>gold</small></div>
  <div class="lt-meds">${med('◆',EXP.crests||0,'Crests')}${med('♟',EXP.busts||0,'Busts')}${med('✦',EXP.relics||0,'Relics')}</div>
  ${packListHTML()}
  ${finds}
  <div class="row" style="justify-content:space-between;margin-top:8px"><span class="small lt-risk">${risk}</span><button class="ghost"
   data-act="toggleLoot">Close (I)</button></div>`; }
function updateHUD(){ if(UI.screen!=='expedition'||!EXP)return;
 const s=scene(),room=EXP.map.rooms[EXP.room],C=EXP.combat;
 if(!$('#hud-title'))return;
 hudTitle(room,C); hudTrack(room);
 const mb=$('#btn-map'); if(mb)mb.setAttribute('aria-pressed',String(!!s.mapOpen));
 const sh=$('.game-shell'); if(sh)sh.classList.toggle('in-combat',!!C);
 const rb=$('#btn-retreat'),atCamp=extAtCamp();
 if(rb){ rb.disabled=!!C||atCamp;
  rb.title=C?(isBossFight()?'Not during a fight — there is no fleeing from this one':'Not during a fight — use Flee'):atCamp?'Not at a camp — ride the carriage home (safe, full spoils)':''; }
 // the lantern itself shows how much light is left; the top bar says what that light does right now
 hudLight(C);
 // turn chips
 const chips=$('#turn-chips');
 if(C&&C.order){ const nextUid=C.queue&&C.queue.find(id=>id!==C.activeUid&&unitByUid(id)&&!unitByUid(id).dead);
  chips.innerHTML=C.order.map(uid2=>{const u=unitByUid(uid2); if(!u)return '';
   const done=C.queue&&!C.queue.includes(uid2)&&C.activeUid!==uid2;
   const role=C.activeUid===uid2?' — acting now':uid2===nextUid?' — acts next':done?' — already acted':'';
   return `<div class="chip ${u.side} ${C.activeUid===uid2?'active':''} ${uid2===nextUid?'next':''} ${done?'done':''}" title="${esc(u.name)}${role}">
    <img src="${u.img}" alt="">${u.dd?'<div class="chip-dd">☠</div>':''}</div>`;}).join(''); }
 else chips.innerHTML='';
 hudLoot();
 renderActionBar(); renderSkillBar(); renderPreview(); renderMinimap(); syncMid(); sceneLabel(); }
/** Screen-reader text for the canvas: where the party is, the party's state, and in a fight each foe with its intent. */
function sceneLabel(){ const cv=$('#game'),t=$('#hud-title'); if(!cv||!EXP)return; const C=EXP.combat;
 const hp=u=>`${u.name.split(' ')[0]} ${Math.max(0,Math.round(u.hp))} of ${u.maxHp} HP`;
 const party=C?C.heroes.filter(u=>!u.dead).map((u,i)=>`rank ${i+1} ${hp(u)}, stress ${Math.round(u.hero.stress)}`)
  :partyHeroes().map(h=>`${h.name.split(' ')[0]} ${h.hp} of ${maxHp(h)} HP, stress ${Math.round(h.stress)}`);
 const foes=C?C.enemies.filter(u=>!u.dead).map((u,i)=>{ const it=intentVeil(u._intent);
  return `rank ${i+1} ${u.name} ${Math.round(u.hp)} of ${u.maxHp} HP${it?', '+it.label.replace(/^\S+\s/,'')+(it.tgt?' at '+(it.tgt==='all'?'all ranks':'rank '+it.tgt):''):''}`; }):[];
 cv.setAttribute('aria-label',`${t?t.textContent:''}. Party: ${party.join('; ')}.${foes.length?' Foes: '+foes.join('; ')+'.':''}`); }
registerFns({toggleLoot, cancelRetreat, confirmRetreat, retreatClick, toggleMap, toggleMuteScene});
function renderMinimap(){ const mm=$('#minimap'); if(!mm||!EXP)return;
 const s=scene(); mm.hidden=!(s.mapOpen||s.lightOpen||s.lootOpen); mm.classList.toggle('lantern',!!s.lightOpen); if(mm.hidden)return;
 if(s.lootOpen){ renderLootPanel(mm); return; }
 if(s.lightOpen){ renderLanternPanel(mm); return; } // the lantern shares the map's panel
 if(isExterior()){ renderExteriorMinimap(mm,s); return; }
 const rooms=EXP.map.rooms;
 const minX=Math.min(...rooms.map(r=>r.x)),maxX=Math.max(...rooms.map(r=>r.x));
 const minY=Math.min(...rooms.map(r=>r.y)),maxY=Math.max(...rooms.map(r=>r.y));
 const W=340,H=Math.max(180,(maxY-minY+1)/(maxX-minX+1)*W);
 // inset by a room disc's radius so edge rooms are never clipped by the panel
 const px=r=>[36+(maxX>minX?(r.x-minX)/(maxX-minX):.5)*(W-72),
             36+(maxY>minY?(r.y-minY)/(maxY-minY):.5)*(H-72)];
 const adj=EXP.map.adj[EXP.room];
 // paths: unknown = thin dashed, known = solid, exits from the current
 // room = thick and bright with a dark casing, so the way onward reads
 // by weight and brightness alone
 let lines='';
 const edge=(a,b,attrs)=>{const [x1,y1]=px(rooms[a]),[x2,y2]=px(rooms[b]);
  lines+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-linecap="round" ${attrs}/>`;};
 EXP.map.edges.forEach(([a,b])=>{ if(a===EXP.room||b===EXP.room)return;
  const known=rooms[a].visited||rooms[b].visited;
  edge(a,b,known?'stroke="#a8915d" stroke-width="5"'
   :'stroke="#5b4d33" stroke-width="4" stroke-dasharray="2 7"');});
 EXP.map.edges.forEach(([a,b])=>{ if(a!==EXP.room&&b!==EXP.room)return;
  edge(a,b,'stroke="#080706" stroke-width="11"');
  edge(a,b,'stroke="#e8c36a" stroke-width="6"');});
 const typeName={entrance:'Entrance',battle:'Battle',curio:'Curio',treasure:place().strong,rest:'Rest',boss:place().bossName,empty:'Empty room'};
 const btns=rooms.map(r=>{const [x,y]=px(r),here=r.id===EXP.room,reach=adj.includes(r.id);
  const known=doorSight(r)===2,mark=known?summitMapMark(r):null; // the light decides what the map reads
  const icon=mark?mark[0]:!known?'?':r.type==='boss'?'♜':r.type==='battle'?'⚔':r.type==='curio'?'✦':r.type==='treasure'?'◆':r.type==='rest'?'☾':r.type==='entrance'?'⌂':'·';
  const state=here?'you are here':r.cleared&&r.visited?'cleared':r.visited?'visited':r.scouted?'scouted':'unexplored';
  const cls=[here?'here':r.visited?'visited':r.scouted?'scouted':'',
   r.cleared&&r.visited&&!here?'cleared':'',reach?'reachable':''].join(' ');
  return `<button class="room-btn ${cls}"
   style="left:${x/W*100}%;top:${y/H*100}%"
   aria-label="${here?'Current room':reach?'Walk to':'Room'}: ${mark?mark[1]:known?typeName[r.type]||'Room':'unexplored'}, ${state}" ${reach?`data-act="mapMove" data-a1="${r.id}"`:'disabled'}>${icon}${r.cleared&&r.visited?'<span class="room-check">✓</span>':''}${here?`<span class="here-tag ${x/W<.2?'tag-l':x/W>.8?'tag-r':''}">YOU ARE HERE</span>`:''}</button>`;}).join('');
 mm.innerHTML=`<h3>${place().map}</h3><p class="small map-intro">Tap a dashed gold ring to walk there. Doors work too${kbd('(←/→)',' ')}.</p>
  <div class="map-wrap" style="margin:8px 0 24px"><svg class="map-svg" viewBox="0 0 ${W} ${H}">${lines}</svg>${btns}</div>
  <div class="map-legend">
   <span class="lg"><span class="sw here">⌖</span>You are here</span>
   <span class="lg"><span class="sw reach">⚔</span>Walk there</span>
   <span class="lg"><span class="sw visited">✦</span>Visited</span>
   <span class="lg"><span class="sw cleared">✓</span>Cleared</span>
   <span class="lg"><span class="sw scouted">◆</span>Scouted</span>
   <span class="lg"><span class="sw">?</span>Unexplored</span>
   <span class="lg lg-icons">⚔ battle · ✦ curio · ◆ ${place().strong.toLowerCase()} · ☾ rest · ♜ ${place().bossShort} · ⌂ entrance
    ${summitLegend()}</span>
  </div>`; }
