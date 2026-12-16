/* The Hollow Estate — Ještěd · js/scene-hud.js
   Expedition shell and HUD DOM around the canvas (party/enemy plates, hints, banners).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- shell + HUD ---------- */
/** Stroke icons for the bar (they take the button's colour). Map = a folded map; back = an arrow that doubles back. */
const ICON_MAP='<svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13"/></svg>';
const ICON_HOME='<svg class="bi bi-home" viewBox="0 0 24 24" aria-hidden="true"><path d="M0.5 20.5h23M1.5 12.5l3.5-3.5 3.5 3.5M2.5 12v8.5M7.5 12v8.5M9.5 10l4-5 4 5M10.5 9.5v11M16.5 9.5v11M16 8V5.5M18 13.5l3-3 3 3M19 13v7.5M23 13v7.5"/></svg>';
/** The top-bar toolbar: every button is the shared uiBtn component. */
function hudButtonsHTML(){ return `
    ${uiBtn({size:'bar',id:'btn-help',cls:'hud-utility',act:'showHelp',title:'How to play',aria:'How to play',label:'?'})}
    ${uiBtn({size:'bar',id:'btn-light',cls:'torch-line',act:'toggleLight',title:'The lantern (L)',pressed:false,
     attrs:'aria-haspopup="dialog"',
     label:'<span class="lb-ghost"></span><span class="lb-fill"></span>'
      +'<span class="lb-ticks" aria-hidden="true"><i></i><i></i><i></i></span>'
      +'<span class="lb-lbl"><span class="tl-i" aria-hidden="true">🔥</span><span class="tl-w" id="hud-torch-label"></span></span>'})}
    ${uiBtn({size:'bar',id:'btn-map',cls:'ic-btn',act:'toggleMap',title:'Map (M)',aria:'Map (M)',pressed:false,
     label:ICON_MAP+'<span>Map</span>'})}
    ${uiBtn({size:'bar',id:'btn-mute',cls:'hud-utility',act:'toggleMuteScene',title:'Sound on/off',pressed:muted,
     aria:muted?'Sound is off. Turn sound on':'Sound is on. Mute sound',label:muted?'♪̸':'♪'})}
    ${fsBtn('btn btn-bar hud-utility',false)}
    ${uiBtn({size:'bar',tone:'danger',id:'btn-retreat',act:'retreatClick',aria:'Retreat to the village',
     label:ICON_HOME+'<span>Retreat</span>'})}`; }
function renderExpedition(){ const s=scene(); s.ended=false;
 $('#app').innerHTML=`<div class="game-shell">
  <canvas id="game" role="img" aria-label="The expedition scene"></canvas>
  <div id="sr-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
  <div id="topbar">
   <div class="hud-obj"><div class="obj-title" id="hud-title"></div></div>
   <div class="hud-track"><div class="obj-sub" id="hud-obj"></div>
    <div class="obj-prog" id="hud-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i id="hud-prog-fill"></i></div></div>
   <div class="turn-chips" id="turn-chips"></div>
   <div id="loot-tray"></div>
   <div class="hud-btns">
    ${hudButtonsHTML()}</div>
   ${uiBtn({size:'bar',id:'btn-menu',cls:'hud-menu',act:'showExpeditionMenu',attrs:'aria-haspopup="dialog"',label:'Menu'})}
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
 cv.addEventListener('pointerdown',()=>{ if($('#guide')&&!$('#guide').hidden)hideGuide(); }); // before the tap handler, so a tip it raises survives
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
  if(leg.eventKind==='ambush'){ s.busy=true; setTimeout(()=>{ s.busy=false; if(EXP&&!EXP.combat&&EXP.roadLeg&&UI.screen==='expedition')enterRoadAmbush(leg); },450); return; }
 }
 if(!EXP.combat)hint((room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared
  ?'Tap the glowing object to investigate':(isExterior()?'Tap a signpost board to march forward'+kbd('↑/↓ choose, Enter marches · M map'):'Tap a glowing door to walk'+kbd('←/→ to move · M map')));
 if(!EXP.combat&&(room.type==='battle'||room.type==='boss')&&!room.cleared&&s.suppressAuto!==EXP.room&&!s.busy){
  s.busy=true; setTimeout(()=>{s.busy=false; if(EXP&&!EXP.combat&&UI.screen==='expedition')enterRoomCombat();},750); }
}
/** Short objective for a phone's status row (the long line stays for wider screens). */
function objectiveShort(){ const m=mission();
 if(EXP.objectiveDone)return 'Objective done';
 if(m.objective==='explore')return `Rooms ${EXP.explored}/${m.need}`;
 if(m.objective==='gather')return `Relics ${EXP.relics}/${m.need}`;
 return 'Find the Steward'; }
function toggleMuteScene(){ applyMute(!muted); }
function toggleMap(){ const s=scene(); s.mapOpen=!s.mapOpen; if(s.mapOpen){ s.lightOpen=false; s.lootOpen=false; } SFX.click(); updateHUD(); }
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
  prog.setAttribute('aria-valuenow',String(Math.round((EXP.depth||0)%TUNE.exterior.campInterval/TUNE.exterior.campInterval*100)));
  if(s.levelPulse&&tr){ s.levelPulse=false; tr.classList.remove('pulse'); void tr.offsetWidth; tr.classList.add('pulse');
   tr.addEventListener('animationend',()=>tr.classList.remove('pulse'),{once:true}); } // the container persists, so re-renders never restart it
  return; }
 const m=mission(),cur=m.objective==='explore'?EXP.explored:m.objective==='gather'?EXP.relics:EXP.objectiveDone?1:0;
 const need=m.objective==='boss'?1:m.need,pct=clamp(cur/need*100,0,100);
 obj.innerHTML=`<span class="os-long">${esc(objectiveText())}</span><span class="os-short">${esc(objectiveShort())}</span>`;
 obj.title=''; prog.className='obj-prog'+(EXP.objectiveDone?' done':''); fill.style.width=pct+'%';
 prog.setAttribute('aria-label','Objective progress'); prog.setAttribute('aria-valuenow',String(Math.round(pct))); }
/** Carried spoils: gold always (it is what a flight or retreat costs), the rarer finds only once there are some. */
/** Spoils button: gold and the count of everything else. The button persists between updates, so the numbers can count up. */
function hudLoot(){ const s=scene(),tray=$('#loot-tray'); if(!tray)return;
 let btn=tray.querySelector('.loot-btn');
 if(!btn){ tray.innerHTML=`<button class="loot-btn" data-act="toggleLoot" aria-haspopup="dialog"
  title="Spoils: gold, crests, busts, relics and named finds (I)">
  <span class="loot-chip gold"><i class="lc-i" aria-hidden="true">●</i><span class="lv-g"></span></span><span class="lb-sep"
   aria-hidden="true"></span>
  <span class="loot-n"><i aria-hidden="true">✦</i> <span class="lv-n"></span></span></button>`;
  btn=/** @type {HTMLElement} */(tray.querySelector('.loot-btn')); }
 const n=lootCount();
 btn.setAttribute('aria-pressed',String(!!s.lootOpen));
 btn.setAttribute('aria-label',`Spoils (I): ${EXP.gold} gold, ${n} items`);
 countTo(/** @type {HTMLElement} */(btn.querySelector('.lv-g')),EXP.gold,fmtGold);
 countTo(/** @type {HTMLElement} */(btn.querySelector('.lv-n')),n,String);
 if(s.lootOpen)s.lootSeen=n;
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
/** Everything carried except gold: crests, busts, relics and named finds. */
function lootCount(){ return (EXP.crests||0)+(EXP.busts||0)+(EXP.relics||0)+EXP.loot.length; }
/** Gold in the bar stays short: 12.3k from 10000. */
function fmtGold(n){ return n>=10000?(n/1000).toFixed(1).replace(/\.0$/,'')+'k':String(n); }
function toggleLoot(){ const s=scene(); s.lootOpen=!s.lootOpen; if(s.lootOpen){ s.mapOpen=false; s.lightOpen=false; s.lootSeen=lootCount(); }
 SFX.click(); updateHUD(); }
/** Spoils panel: the map dialog's frame (title, intro, picture, footer with the cost of leaving and Close). */
function renderLootPanel(mm){ const T=TUNE.exterior,ext=isExterior();
 const med=(ic,n,l)=>`<div class="lt-med${n?'':' none'}"><i class="lt-ring" aria-hidden="true">${ic}</i><b>${n}</b><span>${l}</span></div>`;
 const risk=ext?`Retreat drops <b>${EXP.gold-Math.round(EXP.gold*T.retreatGoldKeep)}g</b> · Flee <b>${Math.round(EXP.gold*T.fleeGoldDrop)}g</b>`
  :'Retreat keeps what you carry';
 const finds=EXP.loot.length?`<div class="lt-head">Named finds</div>`+EXP.loot.map(l=>`<div class="lt-find"><i aria-hidden="true">✦</i>${esc(l)}</div>`).join('')
  :'<p class="small lt-empty">No named finds yet. Curios, strongboxes and the road pay them out.</p>';
 mm.innerHTML=`<h3>Spoils carried</h3>
  <p class="small map-intro">What you would take home. A flight or a retreat leaves part of the gold in the snow.</p>
  <div class="lt-gold"><span aria-hidden="true">●</span>${EXP.gold.toLocaleString('en-US')}<small>gold</small></div>
  <div class="lt-meds">${med('◆',EXP.crests||0,'Crests')}${med('♟',EXP.busts||0,'Busts')}${med('✦',EXP.relics||0,'Relics')}</div>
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
  rb.title=C?'Not during a fight — use Flee':atCamp?'Not at a camp — ride the carriage home (safe, full spoils)':''; }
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
 const foes=C?C.enemies.filter(u=>!u.dead).map((u,i)=>{ const it=u._intent;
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
 const typeName={entrance:'Entrance',battle:'Battle',curio:'Curio',treasure:'Strongroom',rest:'Rest',boss:'The Steward',empty:'Empty room'};
 const btns=rooms.map(r=>{const [x,y]=px(r),here=r.id===EXP.room,reach=adj.includes(r.id);
  const known=r.visited||r.scouted;
  const icon=!known?'?':r.type==='boss'?'♜':r.type==='battle'?'⚔':r.type==='curio'?'✦':r.type==='treasure'?'◆':r.type==='rest'?'☾':r.type==='entrance'?'⌂':'·';
  const state=here?'you are here':r.cleared&&r.visited?'cleared':r.visited?'visited':r.scouted?'scouted':'unexplored';
  const cls=[here?'here':r.visited?'visited':r.scouted?'scouted':'',
   r.cleared&&r.visited&&!here?'cleared':'',reach?'reachable':''].join(' ');
  return `<button class="room-btn ${cls}"
   style="left:${x/W*100}%;top:${y/H*100}%"
   aria-label="${here?'Current room':reach?'Walk to':'Room'}: ${known?typeName[r.type]||'Room':'unexplored'}, ${state}" ${reach?`data-act="mapMove" data-a1="${r.id}"`:'disabled'}>${icon}${r.cleared&&r.visited?'<span class="room-check">✓</span>':''}${here?`<span class="here-tag ${x/W<.2?'tag-l':x/W>.8?'tag-r':''}">YOU ARE HERE</span>`:''}</button>`;}).join('');
 mm.innerHTML=`<h3>The Manor Map</h3><p class="small map-intro">Tap a dashed gold ring to walk there. Doors work too (←/→).</p>
  <div class="map-wrap" style="margin:8px 0 24px"><svg class="map-svg" viewBox="0 0 ${W} ${H}">${lines}</svg>${btns}</div>
  <div class="map-legend">
   <span class="lg"><span class="sw here">⌖</span>You are here</span>
   <span class="lg"><span class="sw reach">⚔</span>Walk there</span>
   <span class="lg"><span class="sw visited">✦</span>Visited</span>
   <span class="lg"><span class="sw cleared">✓</span>Cleared</span>
   <span class="lg"><span class="sw scouted">◆</span>Scouted</span>
   <span class="lg"><span class="sw">?</span>Unexplored</span>
   <span class="lg lg-icons">⚔ battle · ✦ curio · ◆ strongroom · ☾ rest · ♜ Steward · ⌂ entrance</span>
  </div>`; }
