/* The Hollow Estate — Ještěd · js/scene-hud.js
   Expedition shell and HUD DOM around the canvas (party/enemy plates, hints, banners).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- shell + HUD ---------- */
/** Stroke icons for the bar (they take the button's colour). Map = a folded map; back = an arrow that doubles back. */
const ICON_MAP='<svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13"/></svg>';
const ICON_HOME='<svg class="bi bi-home" viewBox="0 0 24 24" aria-hidden="true"><path d="M0.5 20.5h23M1.5 12.5l3.5-3.5 3.5 3.5M2.5 12v8.5M7.5 12v8.5M9.5 10l4-5 4 5M10.5 9.5v11M16.5 9.5v11M16 8V5.5M18 13.5l3-3 3 3M19 13v7.5M23 13v7.5"/></svg>';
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
    <button id="btn-help" class="hud-utility" data-act="showHelp" title="How to play" aria-label="How to play">?</button>
    <button id="btn-light" class="torch-line" data-act="toggleLight" title="The lantern (L)" aria-haspopup="dialog" aria-pressed="false">
     <span class="lb-ghost"></span><span class="lb-fill"></span><span class="lb-ticks" aria-hidden="true"><i></i><i></i><i></i></span>
     <span class="lb-lbl"><span class="tl-i" aria-hidden="true">🔥</span><span class="tl-w" id="hud-torch-label"></span></span></button>
    <button id="btn-map" class="ic-btn" data-act="toggleMap" title="Map (M)" aria-label="Map (M)" aria-pressed="false">${ICON_MAP}<span>Map</span></button>
    <button id="btn-mute" class="hud-utility" data-act="toggleMuteScene" title="Sound on/off"
     aria-label="${muted?'Sound is off. Turn sound on':'Sound is on. Mute sound'}" aria-pressed="${muted}">${muted?'♪̸':'♪'}</button>
    ${fsBtn('hud-utility',false)}
    <button id="btn-retreat" data-act="retreatClick" aria-label="Retreat to the village">${ICON_HOME}<span>Retreat</span></button></div>
   <button id="btn-menu" class="hud-menu" data-act="showExpeditionMenu" aria-haspopup="dialog">Menu</button>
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
 // mid-fight the way out is Flee (it costs stress and can fail); Retreat is for between rooms
 if(EXP.combat){ SFX.miss(); showBanner('NOT IN A FIGHT','Retreat is for between rooms — use Flee.',false,1600); return; }
 if(s.busy)return;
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
 if(!btn){ tray.innerHTML=`<button class="loot-btn" data-act="toggleLoot" aria-haspopup="dialog" title="Spoils: gold, crests, busts, relics and named finds (I)">
  <span class="loot-chip gold"><i class="lc-i" aria-hidden="true">●</i><span class="lv-g"></span></span><span class="lb-sep" aria-hidden="true"></span>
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
  <div class="row" style="justify-content:space-between;margin-top:8px"><span class="small lt-risk">${risk}</span><button class="ghost" data-act="toggleLoot">Close (I)</button></div>`; }
function updateHUD(){ if(UI.screen!=='expedition'||!EXP)return;
 const s=scene(),room=EXP.map.rooms[EXP.room],C=EXP.combat;
 if(!$('#hud-title'))return;
 hudTitle(room,C); hudTrack(room);
 const mb=$('#btn-map'); if(mb)mb.setAttribute('aria-pressed',String(!!s.mapOpen));
 const sh=$('.game-shell'); if(sh)sh.classList.toggle('in-combat',!!C);
 const rb=$('#btn-retreat'); if(rb){ rb.classList.toggle('locked',!!C); rb.title=C?'Not during a fight — use Flee':''; }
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
function curioOdds(table){ const good=['loot','lootSmall','heirloom','trinket','heal','stressHeal'];
 const gp=table.filter(o=>good.includes(o[0])).reduce((a,o)=>a+o[1],0);
 const bp=table.filter(o=>['trap','hurt','stress','disease'].includes(o[0])).reduce((a,o)=>a+o[1],0);
 const word=p=>p>=.95?'certain':p>=.7?'likely':p>=.45?'even odds':p>=.2?'possible':'unlikely';
 return `reward ${word(gp)} · harm ${word(bp)}`; }
const _abLast=new WeakMap();
/** Replace the action bar only when its buttons really change: their rise-in then plays once per new set, never on a HUD tick. */
function setActionBar(bar,html){ if(_abLast.get(bar)===html)return; _abLast.set(bar,html); bar.innerHTML=html; }
function renderActionBar(){ const bar=$('#action-bar'); if(!bar||!EXP)return;
 const s=scene(),room=EXP.map.rooms[EXP.room],C=EXP.combat;
 if(s.ended){setActionBar(bar,'');return;}
 if(C){ const u=activeUnit();
  if(C.phase==='player'&&u&&u.side==='hero'){
   const backBtn=`<button data-act="moveActive" data-a1="1" title="Move one rank back (uses the turn)" ${rankOf(u)>=C.heroes.length-1?'disabled':''}>${PORTRAIT?'Back ▶':'◀ Back'}</button>`;
   const fwdBtn=`<button data-act="moveActive" data-a1="-1" title="Move one rank forward (uses the turn)" ${rankOf(u)===0?'disabled':''}>${PORTRAIT?'◀ Fwd':'Fwd ▶'}</button>`;
   setActionBar(bar,`<div class="ab-group ab-move">
    ${PORTRAIT?fwdBtn+backBtn:backBtn+fwdBtn}
    <button data-act="passTurn" title="Hold position, −3 stress">Pass</button>
    <button class="flee" data-act="askFlee" title="${fleeTip()}" aria-label="Flee. ${fleeTip()}">Flee</button>
    <button data-act="showCombatItems" aria-haspopup="dialog" title="Supplies — free, once per turn">Supplies</button></div>`);
  } else setActionBar(bar,'');
  syncMid(); return; }
 if(s.busy){setActionBar(bar,'');syncMid();return;} // walking/animating: no stale room actions linger
 // exploration actions
 let h='';
 if(s.curioChoice){ const curio=(isExterior()&&EXP.roadLeg&&EXP.roadLeg.curioName)?findCurio(EXP.roadLeg.curioName):findCurio(room.curio);
  // label (at most two lines) + odds line; the item count rides on the odds line so both choices keep the same shape
  const n=curio.item?EXP.prov[curio.item]:0;
  h=`<button class="curio-btn${curio.item?'':' curio-wide'}" data-act="resolveCurio" data-a1="false" title="${curioOdds(curio.bare)}"><span class="cl">Bare-handed</span><span class="odds">${curioOdds(curio.bare)}</span></button>
   ${curio.item?`<button class="curio-btn" data-act="resolveCurio" data-a1="true" ${n>0?'':'disabled'} title="${curio.withItem?curioOdds(curio.withItem):''}"><span class="cl">${curio.itemLabel}</span><span class="odds">${n} left${curio.withItem?' · '+curioOdds(curio.withItem):''}</span></button>`:''}
   <button class="ghost curio-btn curio-leave" data-act="leaveCurio">Leave it be</button>`;
 } else {
  const isRoadCurio=!!(isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'&&s.extRoadObj);
  if(isRoadCurio){
   h+=`<button class="primary ext-road-btn" data-act="approachObject">Investigate: ${esc(s.extRoadObj.name)}</button>
    <button class="ghost ext-road-btn" data-act="leaveCurio">Continue Road</button>`;
  }else{
   if(extAtCamp()){
    const bg=exteriorDepthBonus(extStepsWalked()).gold;
    h+=`<button class="prov-btn ext-camp-rest" data-act="restAtCamp" ${room.rested?'disabled':''} title="Heal and calm the party by the fire (once per camp)">${room.rested?'Rested ✓':'Rest by the Fire'}<span class="sub">${room.rested?'done at this camp':'heal · calm · once per camp'}</span></button>`;
   }
   if(room.type==='curio'&&!room.cleared)h+=`<button class="primary" data-act="approachObject">Investigate: ${esc(room.curio)}</button>`;
   if(room.type==='treasure'&&!room.cleared)h+=`<button class="primary" data-act="approachObject">${isExterior()?'Loot Snowbound Strongbox':'Loot the Strongroom'}</button>`;
   if(room.type==='rest'&&!room.cleared)h+=`<button class="primary" data-act="approachObject">${isExterior()?'Rest at Lean-To (once)':'Rest Here (once)'}</button>`;
   if((room.type==='battle'||room.type==='boss')&&!room.cleared)h+=`<button class="primary" data-act="enterRoomCombat">${room.type==='boss'?'Face the Steward':'Face Them'}</button>`;
   if(EXP.objectiveDone)h+=`<button class="primary" data-act="finishExpedition" data-a1="true">Return in Triumph</button>`;
  }
  /* provisions: one state for the dock buttons (wide screens) and the Items dialog (phones), see scene-supplies.js */
  const solo=!h; // nothing else to do here: Items gets the whole row on a phone
  h+=provisionButtons(room);
  h+=`<button class="items-btn${solo?' items-solo':''}" data-act="showSupplies" aria-haspopup="dialog" title="Oil, food and flares">Supplies</button>`;
 }
 setActionBar(bar,h); syncMid(); }
/** Combat items show their name, count and effect, or the reason they cannot be used. */
function combatProvBtn(C,k,lbl,tip){ const n=EXP.prov[k],camp=isExterior()&&(k==='oil'||k==='food');
 const why=camp?'camps only on the road':n<=0?'none left':C.provUsed?'one provision per turn, already used':'';
 return `<button data-act="useCombatItem" data-a1="${k}" ${why?'disabled':''}>
  <span>${lbl} · ${n} left</span><span class="small">${why||tip}</span></button>`; }
function pips(ranks,total=4,reverse=false,activeRank=0){ let s='';
 for(let step=0;step<total;step++){ const i=reverse?total-step:step+1;
  const on=ranks.includes(i),cur=i===activeRank;
  if(on)s+=cur?'<span class="pip-cur">●</span>':'●';
  else s+=`<span class="off${cur?' pip-cur':''}">○</span>`; }
 return s; }
/* Derive compact stat/effect tags and role accent from a skill definition. */
function skillCardMeta(u,sk){ const fx=sk.fx||{},ast=unitStats(u),tags=[];
 const isSup=sk.to==='ally'||sk.to==='self'||sk.to==='allA';
 if(sk.mult>0){ const m=sk.mult*(1+ast.dmgPct/100);
  const lo=Math.max(1,Math.round(ast.dmg[0]*m)),hi=Math.max(lo,Math.round(ast.dmg[1]*m));
  tags.push((sk.to==='allE'?'All ':'')+`${lo}–${hi}`); }
 if(fx.heal)tags.push(`Heal ${fx.heal[0]}–${fx.heal[1]}`);
 if(fx.stressHeal)tags.push(`${sk.to==='allA'?'Party ':''}−${fx.stressHeal} Str`);
 if(fx.stun)tags.push(`Stun ${fx.stun}%`);
 if(fx.mark)tags.push('Mark');
 if(fx.pull)tags.push(`Pull ${fx.pull}`);
 if(fx.push)tags.push(`Push ${fx.push}`);
 if(fx.bleed)tags.push('Bleed');
 if(fx.blight)tags.push('Blight');
 if(fx.buff){ const ks=Object.keys(fx.buff).map(k=>k.toUpperCase()).slice(0,2).join('/');
  tags.push(`+${ks}`); }
 if(fx.debuff){ const ks=Object.keys(fx.debuff).map(k=>k.toUpperCase()).slice(0,2).join('/');
  tags.push(`−${ks}`); }
 if(fx.moveSelf)tags.push(fx.moveSelf<0?`Fwd ${-fx.moveSelf}`:`Back ${fx.moveSelf}`);
 const isCtl=!isSup&&!!(fx.stun||fx.mark||fx.pull||fx.push||fx.debuff||!(sk.mult>0));
 const role=isSup?'sup':isCtl?'ctl':'atk';
 return {role,tags:tags.slice(0,2).join(' · ')}; }
function skillDisabledReason(u,skill){ const rank=rankOf(u)+1;
 if(!skill.from.includes(rank))return `${u.name} is in rank ${rank}; ${skill.n} needs rank ${skill.from.join(' or ')}. Move or pick another skill.`;
 if(!validTargets(u,skill).length)return `No valid target in rank ${Array.isArray(skill.to)?skill.to.join('/'):skill.to} right now.`;
 return ''; }
function renderSkillBar(){ const bar=$('#skill-bar'); if(!bar||!EXP)return;
 const C=EXP.combat,u=C?activeUnit():null;
 if(!C){bar.innerHTML='';bar.onpointerover=bar.onpointerleave=null;return;}
 C.hoverSkill=null; // the bar is rebuilt below; hover is re-read from the pointer
 if(C.phase!=='player'||!u||u.side!=='hero'){
  bar.onpointerover=bar.onpointerleave=null;
  const it=u&&u.side==='enemy'&&!u.stun?u._intent:null;
  const head=u?esc(u.name)+(it?' — '+esc(it.label)+(it.tgt?(it.tgt==='all'?' · all ranks':' → rank '+it.tgt):''):' acts…'):'The manor stirs…';
  const hc=it?it.col:u&&u.side==='enemy'?'#ffab9e':'#ffe9b8';
  bar.innerHTML=`<div class="turn-status" title="Tap to hurry"><span class="ts-head" style="color:${hc}">${head}</span><span class="ts-log">${scene().lastAction||''}</span></div>`;
  return; }
 const sl=bar.dataset.u===u.uid?bar.scrollLeft:0; bar.dataset.u=u.uid;
 const myRank=rankOf(u)+1,revFrom=!PORTRAIT,sks=skillsOf(u);
 bar.style.setProperty('--n',String(sks.length));
 bar.innerHTML=sks.map((sk,i)=>{ const reason=skillDisabledReason(u,sk);
  const meta=skillCardMeta(u,sk);
  const toPips=Array.isArray(sk.to)?pips(sk.to):(sk.to==='self'?'SELF':sk.to==='ally'?'ALLY':sk.to==='allE'?'ALL':'PARTY');
  return `<button class="skill-card role-${meta.role} ${C.selSkill===i?'sel':''} ${reason?'dis':''}" data-act="selectSkill" data-a1="${i}"
    title="${esc(sk.desc||sk.n)}${reason?' — '+esc(reason):''}">
   <span class="sk-key">${i+1}</span>
   <span class="sk-name">${sk.n}</span>
   <span class="sk-tags">${meta.tags}</span>
   <span class="sk-pips">${pips(sk.from,4,revFrom,myRank)} › ${toPips}${reason?' ⚠':''}</span>
  </button>`;}).join('');
 bar.scrollLeft=sl;
 const sel=bar.querySelector('.sel');
 if(sel&&bar.scrollWidth>bar.clientWidth+2){ const l=sel.offsetLeft-bar.offsetLeft,r=l+sel.offsetWidth;
  if(l<bar.scrollLeft+4||r>bar.scrollLeft+bar.clientWidth-4)
   bar.scrollTo({left:clamp(l-(bar.clientWidth-sel.offsetWidth)/2,0,bar.scrollWidth),behavior:reducedMotion()?'auto':'smooth'}); }
 /* hover preview (mouse only): highlight valid targets and show a lightweight summary in #preview */
 bar.onpointerover=e=>{ const C2=EXP&&EXP.combat; if(!C2||e.pointerType!=='mouse')return;
  const b=e.target.closest&&e.target.closest('.skill-card:not(.dis)');
  const next=b?+b.dataset.a1:null;
  if(C2.hoverSkill!==next){ C2.hoverSkill=next; if(C2.selSkill==null)renderPreview(); } };
 bar.onpointerleave=()=>{ const C2=EXP&&EXP.combat; if(!C2||C2.hoverSkill==null)return;
  C2.hoverSkill=null; if(C2.selSkill==null)renderPreview(); }; }
function fxText(sk,t){ const fx=sk.fx||{},parts=[];
 const tst=t?unitStats(t):null;
 if(fx.bleed)parts.push(`${clamp(fx.bleed[2]-(tst?tst.bleedRes:30)+30,0,100)}% bleed ${fx.bleed[0]}×${fx.bleed[1]}`);
 if(fx.blight)parts.push(`${clamp(fx.blight[2]-(tst?tst.blightRes:30)+30,0,100)}% blight ${fx.blight[0]}×${fx.blight[1]}`);
 if(fx.stun)parts.push(t&&t.stunGuard?'stun blocked (guard)':`${fx.stun}% stun`);
 if(fx.mark)parts.push('marks target (+25% dmg taken)');
 if(fx.pull)parts.push(`pulls ${fx.pull} ranks forward`);
 if(fx.push)parts.push(`pushes ${fx.push} ranks back`);
 if(fx.heal)parts.push(`heals ${fx.heal[0]}–${fx.heal[1]}`);
 if(fx.stressHeal)parts.push(`−${fx.stressHeal} stress`);
 if(fx.buff)parts.push('buffs '+Object.entries(fx.buff).map(([k,v])=>`+${v} ${k}`).join(', '));
 if(fx.debuff)parts.push('debuffs '+Object.entries(fx.debuff).map(([k,v])=>`${v} ${k}`).join(', '));
 if(sk.stress)parts.push(`+${skillStress(sk)} stress to target`);
 return parts.join(' · '); }
/* The preview strip docks above the skill bar and never covers combatants;
   while it is up, the action bar, hint and narrator step aside. */
function setPreview(html){ const pv=$('#preview'); if(!pv)return;
 pv.innerHTML=html; syncMid(); }
function targetPreview(actor,skill,t){ const fx=skill.fx||{},ast=unitStats(actor);
 if(skill.mult>0&&t.side!==actor.side){ const tst=unitStats(t);
  const lo=Math.max(1,Math.round(ast.dmg[0]*skill.mult*(1+ast.dmgPct/100)*(t.mark>0?TUNE.combat.markMult:1)*(1-tst.prot/100)));
  const hi=Math.max(lo,Math.round(ast.dmg[1]*skill.mult*(1+ast.dmgPct/100)*(t.mark>0?TUNE.combat.markMult:1)*(1-tst.prot/100)));
  return {dmg:[lo,hi],acc:clamp(skill.acc+ast.acc-tst.dodge,TUNE.combat.hitMin,TUNE.combat.hitMax),crit:skill.crit+ast.crit,
   text:`${lo}–${hi} dmg (avg ${Math.round((lo+hi)/2)}) · ${clamp(skill.acc+ast.acc-tst.dodge,TUNE.combat.hitMin,TUNE.combat.hitMax)}% hit`}; }
 if(fx.heal)return {text:`heals ${fx.heal[0]}–${fx.heal[1]} HP`};
 if(fx.stressHeal)return {text:`−${fx.stressHeal} stress`};
 return {text:fxText(skill)||'support'}; }
/** Mouse hover, keyboard selection and confirmation share the same visible target. */
function previewTarget(targets){ const s=scene();
 return targets.find(t=>t.uid===s.hoverUid)||targets.find(t=>t.uid===s.selTargetUid)||targets[0]; }
function renderPreview(){ const pv=$('#preview'); if(!pv||!EXP)return;
 const C=EXP.combat,u=C?activeUnit():null,s=scene();
 pv.classList.toggle('retreat',!!s.retreatConfirm);
 if(s.retreatConfirm){
  if(isExterior()){
   const keepG=Math.round(EXP.gold*TUNE.exterior.retreatGoldKeep),dropG=EXP.gold-keepG;
   setPreview(`<span class="pv-name">Retreat?</span>
    <span class="pv-line">Keep <b>${keepG}g</b> (drop <b>${dropG}g · 40%</b> in the snow) · keep ◆${EXP.crests} · ♟${EXP.busts}${EXP.loot.length?' · '+EXP.loot.join(', '):''} · party <b>+${TUNE.expedition.retreatStress} stress</b></span>
    <span class="pv-btns"><button class="primary" data-act="confirmRetreat">Retreat</button>
    <button class="ghost" data-act="cancelRetreat">Stay</button></span>`); return;
  }
  const loot=`${EXP.gold} gold · ◆${EXP.crests} · ♟${EXP.busts}${EXP.loot.length?' · '+EXP.loot.join(', '):''}`;
  setPreview(`<span class="pv-name">Retreat?</span>
   <span class="pv-line">Keep <b>${loot}</b> · objective ${EXP.objectiveDone?'<b>complete, but the reward is forfeited — use Return in Triumph</b>':'<b>lost</b>'} · party <b>+${TUNE.expedition.retreatStress} stress</b></span>
   <span class="pv-btns"><button class="primary" data-act="confirmRetreat">Retreat</button>
   <button class="ghost" data-act="cancelRetreat">Stay</button></span>`); return; }
 if(!C||C.phase!=='player'||!u){pv.classList.remove('hover-pv');setPreview('');return;}
 if(C.selSkill==null){
  const hsk=C.hoverSkill!=null?skillsOf(u)[C.hoverSkill]:null;
  if(!hsk){pv.classList.remove('hover-pv');setPreview('');return;}
  pv.classList.add('hover-pv');
  const meta=skillCardMeta(u,hsk),fx=fxText(hsk);
  const stat=meta.tags?`<b>${esc(meta.tags)}</b>${hsk.mult>0?` · ${hsk.acc+unitStats(u).acc} ACC · ${hsk.crit+unitStats(u).crit}% crit`:''}`:'';
  const desc=esc(hsk.desc||'')+(fx?' · '+fx:'');
  setPreview(`<span class="pv-name">${hsk.n}</span><span class="pv-line">${stat}${stat&&desc?' · ':''}<span class="pv-desc">${desc}</span></span>`);
  return; }
 pv.classList.remove('hover-pv');
 const sk=skillsOf(u)[C.selSkill],targets=validTargets(u,sk);
 const hover=previewTarget(targets);
 const instant=sk.to==='self'||sk.to==='allE'||sk.to==='allA';
 let line='';
 if(hover){ const tp=targetPreview(u,sk,hover);
  let kill='';
  if(tp.dmg&&hover.side!==u.side&&!hover.dd){
   if(tp.dmg[0]>=hover.hp)kill=' · <span class="pv-kill">kills if it hits</span>';
   else if(tp.dmg[1]>=hover.hp)kill=' · <span class="pv-kill">may kill</span>'; }
  const short=PORTRAIT;
  const nm=short?(hover.side==='hero'?hover.name.split(' ')[0]:hover.name.replace('Hollow ','').replace('Frost ','').replace('Manor ','').replace('Porcelain ','')):hover.name;
  const tpText=short?tp.text.replace(/ \(avg \d+\)/,'').replace(' dmg',''):tp.text;
  line=`<span class="pv-line">→ <b>${esc(nm)}</b> · HP <b>${Math.max(0,Math.round(hover.hp))}${short?'':'/'+hover.maxHp}</b> · <b>${tpText}</b>${tp.crit!=null?' · crit <b>'+tp.crit+'%</b>':''}${kill}</span>`; }
 const fx=fxText(sk,hover);
 line+=`<span class="pv-line" style="color:#b9c4d6">${esc(sk.desc||'')}${fx?' · '+fx:''}</span>`;
 setPreview(`<span class="pv-name">${sk.n}</span>${line}
  ${instant?`<button class="primary" data-act="confirmSkill">Use</button>`
   :`<button class="ghost" data-act="cancelTargeting">Cancel</button>`}`); }
function cancelTargeting(){ const C=EXP.combat; if(!C)return;
 C.selSkill=null; scene().selTargetUid=null; SFX.click(); hint('Choose a skill'+kbd('(1–4)',' ')); updateHUD(); }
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
/* controls reachable via data-act (see core.js registerFns) */
registerFns({toggleLoot, cancelRetreat, cancelTargeting, confirmRetreat, retreatClick, setPreview, toggleMap, toggleMuteScene});
