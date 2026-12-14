/* The Hollow Estate — Ještěd · js/scene-hud.js
   Expedition shell and HUD DOM around the canvas (party/enemy plates, hints, banners).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- shell + HUD ---------- */
function renderExpedition(){ const s=scene(); s.ended=false;
 $('#app').innerHTML=`<div class="game-shell">
  <canvas id="game" role="img" aria-label="The expedition scene"></canvas>
  <div id="sr-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
  <div id="topbar">
   <div class="hud-obj"><div class="obj-title" id="hud-title"></div>
    <div class="obj-sub" id="hud-obj"></div>
    <div class="obj-prog" id="hud-prog"><i id="hud-prog-fill"></i></div>
    <div class="torch-line"><span id="hud-torch-label"></span>
     <div class="torch-bar"><i id="hud-torch"></i></div><span id="hud-torch-num"></span></div></div>
   <div class="turn-chips" id="turn-chips"></div>
   <div id="loot-tray"></div>
   <div class="hud-btns">
    <button id="btn-help" data-act="showHelp" title="How to play" aria-label="How to play">?</button>
    <button id="btn-map" data-act="toggleMap" title="Map (M)" aria-label="Map (M)" aria-pressed="false">Map</button>
    <button id="btn-mute" data-act="toggleMuteScene" title="Sound on/off" aria-label="Mute sound" aria-pressed="${muted}">${muted?'♪̸':'♪'}</button>
    ${fsBtn('',false)}
    <button id="btn-retreat" data-act="retreatClick">Retreat</button></div>
  </div>
  <div id="banner"></div>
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
function toggleMuteScene(){ applyMute(!muted); }
function toggleMap(){ const s=scene(); s.mapOpen=!s.mapOpen; SFX.click(); updateHUD(); }
function retreatClick(){ const s=scene(); if(EXP.over)return;
 // mid-fight the way out is Flee (it costs stress and can fail); Retreat is for between rooms
 if(EXP.combat){ SFX.miss(); showBanner('NOT IN A FIGHT','Retreat is for between rooms — use Flee.',false,1600); return; }
 if(s.busy)return;
 s.retreatConfirm=!s.retreatConfirm; SFX.click(); updateHUD(); }
function confirmRetreat(){ scene().retreatConfirm=false; retreat(); }
function cancelRetreat(){ scene().retreatConfirm=false; SFX.click(); updateHUD(); }
function updateHUD(){ if(UI.screen!=='expedition'||!EXP)return;
 const s=scene(),room=EXP.map.rooms[EXP.room],C=EXP.combat;
 const t=$('#hud-title'); if(!t)return;
 const legDest=isExterior()&&!C&&EXP.roadLeg&&EXP.map.rooms[EXP.roadLeg.to];
 const locSub=C?(C.roadAmbush?' — Roadside Ambush · Round '+Math.max(1,C.round):' — Round '+Math.max(1,C.round))
  :(legDest?' — En route · '+(legDest.roadName||roomTitle(legDest)):' — '+roomTitle(room));
 t.textContent=(SHORT&&isExterior()?`${mission().n} · D${EXP.depth||0}`:mission().n)+locSub;
 $('#hud-obj').textContent=isExterior()
  ?campHudText(room)
  :objectiveText();
 const mObj=mission(),prog=$('#hud-prog');
 if(prog){
  if(isExterior()){
   const atMs=room.type==='milestone';
   const pct=atMs?100:clamp(((EXP.depth||0)%TUNE.exterior.campInterval)/TUNE.exterior.campInterval*100,0,100);
   prog.className='obj-prog'+(atMs?' done':'');
   $('#hud-prog-fill').style.width=pct+'%';
  }else{
   const cur=mObj.objective==='explore'?EXP.explored:mObj.objective==='gather'?EXP.relics:EXP.objectiveDone?1:0;
   const need=mObj.objective==='boss'?1:mObj.need;
   prog.className='obj-prog'+(EXP.objectiveDone?' done':'');
   $('#hud-prog-fill').style.width=clamp(cur/need*100,0,100)+'%';
  }
 }
 const mb=$('#btn-map'); if(mb)mb.setAttribute('aria-pressed',String(!!s.mapOpen));
 const sh=$('.game-shell'); if(sh)sh.classList.toggle('in-combat',!!C);
 const rb=$('#btn-retreat'); if(rb){ rb.classList.toggle('locked',!!C); rb.title=C?'Not during a fight — use Flee':''; }
 $('#hud-torch').style.width=EXP.torch+'%';
 $('#hud-torch-num').textContent=Math.round(EXP.torch);
 $('#hud-torch-label').textContent='🔥 '+torchLabel();
 // colour per light band (the label and 25/50/75 ticks carry it too, never hue alone)
 const band=torchBand(); $('#hud-torch').parentNode.dataset.band=band;
 if(s.torchBand!=null&&band<s.torchBand&&!C&&!s.ended){ const bn=$('#banner'); // a band was lost: one short label flash, never over another banner
  const warning=band===0?(isExterior()?'The lantern gutters. Relight at the next camp.':'The lantern gutters. Burn oil.')
   :'The light is falling.';
  if(bn&&!bn.classList.contains('show'))showBanner(torchLabel().toUpperCase(),warning,band<=1,1400); }
 s.torchBand=band;
 // turn chips
 const chips=$('#turn-chips');
 if(C&&C.order){ const nextUid=C.queue&&C.queue.find(id=>id!==C.activeUid&&unitByUid(id)&&!unitByUid(id).dead);
  chips.innerHTML=C.order.map(uid2=>{const u=unitByUid(uid2); if(!u)return '';
   const done=C.queue&&!C.queue.includes(uid2)&&C.activeUid!==uid2;
   const role=C.activeUid===uid2?' — acting now':uid2===nextUid?' — acts next':done?' — already acted':'';
   return `<div class="chip ${u.side} ${C.activeUid===uid2?'active':''} ${uid2===nextUid?'next':''} ${done?'done':''}" title="${esc(u.name)}${role}">
    <img src="${u.img}" alt="">${u.dd?'<div class="chip-dd">☠</div>':''}</div>`;}).join(''); }
 else chips.innerHTML='';
 // loot tray
 const tray=$('#loot-tray');
 tray.innerHTML=`<span class="loot-chip ${s.lootPop?'pop':''}" title="Gold">● ${EXP.gold}</span>
  <span class="loot-chip ${s.lootPop?'pop':''}" title="Crests">◆ ${EXP.crests}</span>
  <span class="loot-chip ${s.lootPop?'pop':''}" title="Busts">♟ ${EXP.busts}</span>
  ${EXP.relics?`<span class="loot-chip" title="Relics">✦ ${EXP.relics}</span>`:''}
  ${EXP.loot.map(l=>`<span class="loot-chip loot-extra">✦ ${esc(l)}</span>`).join('')}`;
 s.lootPop=false;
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
function renderActionBar(){ const bar=$('#action-bar'); if(!bar||!EXP)return;
 const s=scene(),room=EXP.map.rooms[EXP.room],C=EXP.combat;
 if(s.ended){bar.innerHTML='';return;}
 if(C){ const u=activeUnit();
  if(C.phase==='player'&&u&&u.side==='hero'){
   /* two groups with a hairline between: movement/turn, then provisions as the
      embark icon + a count (aria-label carries the name); Flee closes its group */
   const pv=(k,lbl,tip)=>combatProvBtn(C,k,lbl,tip);
   const backBtn=`<button data-act="moveActive" data-a1="1" title="Move one rank back (uses the turn)" ${rankOf(u)>=C.heroes.length-1?'disabled':''}>${PORTRAIT?'Back ▶':'◀ Back'}</button>`;
   const fwdBtn=`<button data-act="moveActive" data-a1="-1" title="Move one rank forward (uses the turn)" ${rankOf(u)===0?'disabled':''}>${PORTRAIT?'◀ Fwd':'Fwd ▶'}</button>`;
   bar.innerHTML=`<div class="ab-group ab-move">
    ${PORTRAIT?fwdBtn+backBtn:backBtn+fwdBtn}
    <button data-act="passTurn" title="Hold position, −3 stress">Pass</button>
    <button class="flee" data-act="fleeCombat" title="${fleeTip()}" aria-label="Flee. ${fleeTip()}">Flee</button></div>
   <span class="ab-div" role="separator"></span>
   <div class="ab-group ab-prov">${pv('bandage','Bandage','Stop bleeding, heal a little')}${pv('antivenom','Antivenom','Cure blight, heal a little')}${pv('food','Eat food','Eat: heal and steady nerves')}${pv('oil','Burn oil','Burn oil: +25 torchlight')}</div>`;
  } else bar.innerHTML='';
  syncMid(); return; }
 if(s.busy){bar.innerHTML='';syncMid();return;} // walking/animating: no stale room actions linger
 // exploration actions
 let h='';
 if(s.curioChoice){ const curio=(isExterior()&&EXP.roadLeg&&EXP.roadLeg.curioName)?findCurio(EXP.roadLeg.curioName):findCurio(room.curio);
  h=`<button class="curio-btn" data-act="resolveCurio" data-a1="false" title="${curioOdds(curio.bare)}">Bare-handed<span class="odds">${curioOdds(curio.bare)}</span></button>
   ${curio.item?`<button class="curio-btn" data-act="resolveCurio" data-a1="true" ${EXP.prov[curio.item]>0?'':'disabled'} title="${curio.withItem?curioOdds(curio.withItem):''}">${curio.itemLabel} (${EXP.prov[curio.item]} left)${curio.withItem?'<span class="odds">'+curioOdds(curio.withItem)+'</span>':''}</button>`:''}
   <button class="ghost curio-btn curio-leave" data-act="leaveCurio">Leave it be</button>`;
 } else {
  const isRoadCurio=!!(isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'&&s.extRoadObj);
  if(isRoadCurio){
   h+=`<button class="primary ext-road-btn" data-act="approachObject">Investigate: ${esc(s.extRoadObj.name)}</button>
    <button class="ghost ext-road-btn" data-act="leaveCurio">Continue Road</button>`;
  }else{
   if(isExterior()&&room.type==='milestone'){
    const bg=exteriorDepthBonus(extStepsWalked()).gold;
    h+=`<button class="prov-btn ext-camp-rest" data-act="restAtCamp" ${room.rested?'disabled':''} title="Heal and calm the party by the fire (once per camp)">${room.rested?'Rested ✓':'Rest by the Fire'}<span class="sub">${room.rested?'done at this camp':'heal · calm · once per camp'}</span></button>`;
   }
   if(room.type==='curio'&&!room.cleared)h+=`<button class="primary" data-act="approachObject">Investigate: ${esc(room.curio)}</button>`;
   if(room.type==='treasure'&&!room.cleared)h+=`<button class="primary" data-act="approachObject">${isExterior()?'Loot Snowbound Strongbox':'Loot the Strongroom'}</button>`;
   if(room.type==='rest'&&!room.cleared)h+=`<button class="primary" data-act="approachObject">${isExterior()?'Rest at Lean-To (once)':'Rest Here (once)'}</button>`;
   if((room.type==='battle'||room.type==='boss')&&!room.cleared)h+=`<button class="primary" data-act="enterRoomCombat">${room.type==='boss'?'Face the Steward':'Face Them'}</button>`;
   if(EXP.objectiveDone)h+=`<button class="primary" data-act="finishExpedition" data-a1="true">Return in Triumph</button>`;
  }
  /* provisions: the gain is what the lantern would really take (never past
     100), the count is a sub-line, and a reason shows in text, not only a tooltip */
  const gain=Math.min(25,Math.max(0,100-Math.round(EXP.torch))),full=gain<=0,noOil=EXP.prov.oil<=0,lock=isExterior()&&room.type!=='milestone';
  const oilTxt=full?'Lantern full':'Burn Oil · +'+gain+' light';
  const rested=partyHeroes().every(x=>x.hp>=maxHp(x)&&x.stress<=0),noFood=EXP.prov.food<4;
  h+=`<button class="prov-btn" data-act="useOil" ${full||noOil||lock?'disabled':''} title="${lock?'Oil can only be burned at a camp':full?'The lantern is already full':noOil?'No oil left':'Burn one oil: +'+gain+' light'}">${oilTxt}<span class="sub">${lock?'camps only':noOil&&!full?'no oil left':EXP.prov.oil+' oil'}</span></button>
      <button class="prov-btn ${rested&&!noFood?'soft':''}" data-act="eatFood" ${noFood||lock?'disabled':''} title="${lock?'Meals can only be eaten at a camp':noFood?'Needs 4 food':rested?'Everyone is at full health and calm — a meal would be wasted':'Heal a little and steady nerves'}">Eat · −4 food<span class="sub">${lock?'camps only':noFood?'need 4 food':rested?'all at full · '+EXP.prov.food+' food':EXP.prov.food+' food'}</span></button>`;
  if(isExterior()){
   const fl=EXP.prov.flare||0,atStart=(EXP.depth||0)<=0,atMs=room.type==='milestone';
   const onRoad=!!EXP.roadLeg,atAmbush=room.type==='battle'&&!room.cleared;
   const canFl=fl>0&&!onRoad&&!atStart&&!atMs&&!atAmbush;
   const bg=exteriorDepthBonus(extStepsWalked()).gold;
   const flSub=fl<=0?'no flare':onRoad?'mid-road':atAmbush?'foes here':atStart?'at village edge':atMs?'camp here':fl+' left · +'+bg+'g';
   const flTip=fl<=0?'No Signal Flares left':onRoad?'Finish the roadside encounter before firing a Signal Flare':atAmbush?'Defeat the foes before firing a Signal Flare':atStart?'Already at Village Edge — march deeper before firing a flare':atMs?'The camp offers free safe extraction here':'Fire a Signal Flare for safe extraction (+'+bg+'g depth bonus)';
   // at a camp the carriage is the way home (a flare would be pointless there), kept apart from the camp-fire actions
   if(atMs)h+=`<button class="prov-btn ext-milestone-btn" data-act="extractAtMilestone" title="Return to the village with all your spoils">Ride Home<span class="sub">return to village · safe · +${bg}g</span></button>`;
   else h+=`<button class="prov-btn ext-flare-btn" data-act="useFlare" ${canFl?'':'disabled'} title="${flTip}">Signal Flare<span class="sub">${flSub}</span></button>`;
  }
 }
 bar.innerHTML=h; syncMid(); }
/** Combat provision button: embark icon + count; a disabled one says why in its title and accessible name. */
function combatProvBtn(C,k,lbl,tip){ const n=EXP.prov[k],camp=isExterior()&&(k==='oil'||k==='food');
 const why=camp?'camps only on the road':n<=0?'none left':C.provUsed?'one provision per turn, already used':'';
 return `<button class="prov-ic" data-act="combatProv" data-a1="${k}" title="${why?why[0].toUpperCase()+why.slice(1):tip+' (free, once per turn)'}" aria-label="${lbl}, ${n} left${why?' — '+why:''}" ${n<=0||C.provUsed||camp?'disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PROVISIONS[k].p}"/></svg><span class="cnt">${n}</span></button>`; }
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
 if(sk.stress)parts.push(`+${sk.stress} stress to target`);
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
   setPreview(`<span class="pv-name">Emergency Retreat?</span>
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
 const s=scene(); mm.hidden=!s.mapOpen; if(!s.mapOpen)return;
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
registerFns({cancelRetreat, cancelTargeting, confirmRetreat, retreatClick, setPreview, toggleMap, toggleMuteScene});
