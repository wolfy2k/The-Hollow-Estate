/* The Hollow Estate · js/scene-hud.js
   Expedition shell and HUD DOM around the canvas (party/enemy plates, message panel).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- shell + HUD ---------- */
/** The top-bar toolbar: every button is the shared uiBtn component, flat (the bar is the plate). */
function hudButtonsHTML(){ return `
    ${uiBtn({size:'bar',flat:true,id:'btn-help',cls:'hud-utility',act:'showHelp',title:Tx('How to play'),aria:Tx('How to play'),label:'?'})}
    ${uiBtn({size:'bar',flat:true,gauge:true,id:'btn-light',cls:'torch-line',act:'toggleLight',title:Tx('The lantern (L)'),pressed:false,
     attrs:'aria-haspopup="dialog"',
     label:'<span class="lb-ghost"></span><span class="lb-fill"></span>'
      +'<span class="lb-ticks" aria-hidden="true"><i></i><i></i><i></i></span>'
      +'<span class="lb-lbl"><span class="tl-i">'+barIcon('flame')
      +'</span><span class="tl-w" id="hud-torch-label"></span></span>'})}
    ${uiBtn({size:'bar',flat:true,id:'btn-bag',icon:'bag',act:'toggleLoot',title:Tx('What you carry (I)'),aria:Tx('What you carry (I)'),
     pressed:false,attrs:'aria-haspopup="dialog"',label:Tx('Pack')})}
    ${uiBtn({size:'bar',flat:true,id:'btn-map',icon:'map',act:'toggleMap',title:Tx('Map (M)'),aria:Tx('Map (M)'),pressed:false,
     label:Tx('Map')})}
    ${uiBtn({size:'bar',flat:true,id:'btn-mute',cls:'hud-utility',act:'toggleMuteScene',title:Tx('Sound on/off'),pressed:muted,
     aria:muted?Tx('Sound is off. Turn sound on'):Tx('Sound is on. Mute sound'),label:muted?'♪̸':'♪'})}
    ${fsBtn({size:'bar',flat:true,cls:'hud-utility'},false)}
    ${uiBtn({size:'bar',flat:true,tone:'danger',id:'btn-retreat',icon:'home',act:'retreatClick',aria:Tx('Retreat to the village'),
     label:Tx('Retreat')})}`; }
function renderExpedition(){ const s=scene(); s.ended=false;
 $('#app').innerHTML=`<div class="game-shell">
  <canvas id="game" role="img" aria-label="${Tx('The expedition scene')}"></canvas>
  <div id="sr-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
  <div id="topbar">
   <div class="hud-obj"><div class="obj-title" id="hud-title"></div></div>
   <div class="hud-track"><div class="obj-sub" id="hud-obj"></div>
    <div class="obj-prog" id="hud-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i id="hud-prog-fill"></i></div></div>
   <div class="turn-chips" id="turn-chips"></div>
   <div id="loot-tray" role="group" aria-label="${Tx('Wealth carried')}"></div>
   <div class="hud-btns">
    ${hudButtonsHTML()}</div>
   ${uiBtn({size:'bar',flat:true,id:'btn-menu',cls:'hud-menu',icon:'menu',act:'showExpeditionMenu',aria:Tx('Menu'),
    attrs:'aria-haspopup="dialog"',label:Tx('Menu')})}
  </div>
  <div id="msg" data-act="msgTap"></div>
  <div id="dock">
   <div id="midstrip"><div id="preview"></div><div id="action-bar"></div></div>
   <div id="skill-bar"></div>
  </div>
  <div id="minimap" hidden></div>
  <div id="summary" hidden></div>
 </div>`;
 _layoutKey=''; setLayout(innerWidth,innerHeight); _hudFitKey=''; // new elements: measure and tell them again
 if(window.ResizeObserver)new ResizeObserver(hudFit).observe($('#topbar'));
 const cv=$('#game');
 cv.addEventListener('pointerdown',()=>{ hideGuide(); });
 // before the tap handler, so a tip it raises survives
 cv.addEventListener('pointerdown',onCanvasTap);
 cv.addEventListener('pointerup',onCanvasRelease);
 cv.addEventListener('pointercancel',onCanvasCancel);
 msgReset(); wayListen();
 cv.addEventListener('pointermove',onCanvasMove);
 // no preventDefault on 'contextlost': on a 2D canvas that forbids the restore (the opposite of WebGL)
 cv.addEventListener('contextrestored',()=>{fsRelayout();});
 startLoop(); updateHUD();
 if(replaying())return; // replayFrom sets the fight up
 const room=EXP.map.rooms[EXP.room];
 if(!EXP.combat&&EXP.combatState&&resumeCombat())return; // reload mid-fight: resume the turn
 if(isExterior()&&!EXP.combat&&EXP.roadLeg){
  const leg=EXP.roadLeg;
  if(leg.resolved){ setTimeout(()=>{ if(EXP&&!EXP.combat&&EXP.roadLeg&&UI.screen==='expedition')resumeExteriorLeg(); },250); return; }
  if(leg.eventKind==='curio'){ startRoadCurio(leg); return; }
  if(leg.eventKind==='ambush'){ s.busy=true; setTimeout(()=>{ s.busy=false;
 if(EXP&&!EXP.combat&&EXP.roadLeg&&UI.screen==='expedition')enterRoadAmbush(leg); },450); return; }
 }
 if(!EXP.combat)hint(howTo(roomHasThing(room)&&!room.cleared
  ?Tx('Tap the glowing object to investigate'):(isExterior()?Tx('Tap a signpost to march forward{kbd}',{kbd:kbd(`${
    Tx('↑/↓ choose, Enter marches')} · ${Tx('M map')}`)}):(summitOn()?Tx('Tap a signpost to walk on'):
    Tx('Tap a glowing door to walk'))+kbd(`${Tx('←/→ to move')} · ${Tx('M map')}`))));
 if(!EXP.combat&&(room.type==='battle'||room.type==='boss')&&!room.cleared&&s.suppressAuto!==EXP.room&&!s.busy){
  s.busy=true; setTimeout(()=>{s.busy=false; if(EXP&&!EXP.combat&&UI.screen==='expedition')enterRoomCombat();},750); }
}
/** Short objective for a phone's status row (the long line stays for wider screens). */
function objectiveShort(){ const m=mission();
 if(EXP.objectiveDone)return Tx('Objective done');
 const sp=summitProgress(m); if(sp)return sp.short;
 if(m.objective==='explore')return Tx('Rooms {explored}/{need}',{explored:EXP.explored,need:m.need});
 if(m.objective==='gather')return Tx('Relics {relics}/{need}',{relics:EXP.relics,need:m.need});
 return m.objective==='captive'?Tx('Find {foeShort}',{foeShort:m.foeShort}):Tx('Find {bossFace}',{bossFace:place().bossFace}); }
function toggleMuteScene(){ applyMute(!muted); }
/** Puts away every panel and question of the road (map, lantern, pack, "Retreat?"); true = one was open. */
function roadPanelsOff(){ const s=scene(),on=s.mapOpen||s.lightOpen||s.lootOpen||s.retreatConfirm;
 s.mapOpen=s.lightOpen=s.lootOpen=s.retreatConfirm=false; return !!on; }
/** One of them at a time: opens `k`, or closes it when it is the one open. @param {'mapOpen'|'lightOpen'|'lootOpen'|'retreatConfirm'} k */
function roadPanel(k){ const s=scene(),open=!s[k]; roadPanelsOff(); s[k]=open; SFX[k==='mapOpen'?'page':'click'](); updateHUD(); }
function toggleMap(){ roadPanel('mapOpen'); }
function retreatClick(){ const s=scene(); if(EXP.over)return;
 // the button is disabled mid-fight (the way out is Flee) and at a camp (ride the carriage home); this guards other callers
 if(EXP.combat||extAtCamp()||s.busy)return;
 roadPanel('retreatConfirm'); }
function confirmRetreat(){ scene().retreatConfirm=false; retreat(); }
function cancelRetreat(){ scene().retreatConfirm=false; SFX.click(); updateHUD(); }
/** Title: a small eyebrow (mission, or the fight kind) over the place or the round. textContent reads both. */
function hudTitle(room,C){ const t=$('#hud-title'); if(!t)return;
 const legDest=isExterior()&&!C&&EXP.roadLeg&&EXP.map.rooms[EXP.roadLeg.to];
 const bet=wagerEye(C),week=replaying()?Tx('Week {week}',{week:RP.rec.w}):'';
 const eye=week||bet||(C?(C.roadAmbush?Tx('Roadside ambush'):mission().n):mission().n);
 const x=C?Math.max(1,C.round):0,main=C?week?Tx('Round {x} of {n}',{x,n:RP.rec.end.r}):Tx('Round {x}',{x})
  :legDest?(legDest.roadName?Tx(legDest.roadName):roomTitle(legDest)):roomTitle(room);
 setHTML(t,`<span class="ot-m${bet?' bet':''}${bet&&wagerTight(C)?' tight':''}">${esc(eye)}</span><span class="ot-sep"> — </span>`
  +`<span class="ot-l">${legDest?`<span class="ot-pre">${Tx('En route')} · </span>`:''}${
   esc(main).replace(/\S+-\S+/g,'<span class="nb">$&</span>')}</span>`); titleFit(t); }
let _titleKey='';
/** Phones: a place name too long for its line takes two smaller ones, but only while the bar stays as low as it was (owner's rule);
 *  otherwise it keeps one line and ends in "…". Measured once per name and width. */
function titleFit(t){ const l=/** @type {HTMLElement|null} */(t.querySelector('.ot-l')); if(!l)return;
 const bar=$('#topbar'),tall=()=>bar.getBoundingClientRect().height;
 const key=[l.textContent,innerWidth,innerHeight,document.documentElement.className,settings().text||1,!!EXP.combat].join('|');
 if(key!==_titleKey||l.dataset.fit==null){ _titleKey=key; l.classList.remove('two'); l.dataset.fit='1';
  if(PORTRAIT&&l.scrollWidth>l.clientWidth+1){ const h=tall(); l.classList.add('two');
   if(tall()<=h+.5&&l.scrollWidth<=l.clientWidth+1)l.dataset.fit='2'; } }
 l.classList.toggle('two',l.dataset.fit==='2'); }
/** Centre of the bar: the camp track on the road, the objective line and its bar indoors. */
function hudTrack(room){ const s=scene(),obj=$('#hud-obj'),prog=$('#hud-prog'),fill=$('#hud-prog-fill'); if(!obj||!prog||!fill)return;
 const tr=$('.hud-track'); if(tr)tr.classList.toggle('road',isExterior());
 if(isExterior()){ setHTML(obj,campTrackHTML());
  const lbl=campProgressLabel(room); obj.title=lbl; prog.setAttribute('aria-label',lbl);
  prog.setAttribute('aria-valuenow',String(Math.round(campStretchProgress()*100)));
  if(s.levelPulse&&tr){ s.levelPulse=false; tr.classList.remove('pulse'); void tr.offsetWidth; tr.classList.add('pulse');
   tr.addEventListener('animationend',()=>tr.classList.remove('pulse'),{once:true});
 } // the container persists, so re-renders never restart it
  return; }
 const m=mission(),sp=summitProgress(m),cur=sp?sp.cur:m.objective==='explore'?EXP.explored:m.objective==='gather'?EXP.relics
  :EXP.objectiveDone?1:0;
 const need=sp?sp.need:bossObjective(m)?1:m.need,pct=clamp(cur/need*100,0,100);
 setHTML(obj,`<span class="os-long">${esc(objectiveText())}</span><span class="os-short">${esc(objectiveShort())}</span>`);
 obj.title=''; prog.className='obj-prog'+(EXP.objectiveDone?' done':''); fill.style.width=pct+'%';
 prog.setAttribute('aria-label',Tx('Objective progress')); prog.setAttribute('aria-valuenow',String(Math.round(pct))); }
/** Wealth carried, as plain text with the village's symbols: gold always, crests and busts once there are some. Not a button: the
 *  Bag beside it opens the full list. The chips persist between updates, so the numbers can count up. */
function hudLoot(){ const s=scene(),tray=$('#loot-tray'); if(!tray)return;
 if(!tray.firstChild){ const chip=(k,ic,name)=>`<span class="loot-chip ${k}" title="${name}"><i class="lc-i" aria-hidden="true">${ic}</i>`
   +`<span class="lc-n"></span><span class="sr-only"> ${name}</span></span>`;
  tray.innerHTML=chip('gold',resIcon('gold'),Tx('gold'))
   +`<span class="lc-heir">${chip('crest',resIcon('crest'),Tx('crests'))}${chip('bust',resIcon('bust'),Tx('busts'))}</span>`; }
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
function toggleLoot(){ roadPanel('lootOpen'); }
/** Spoils panel: the map dialog's frame (title, intro, picture, the cost of leaving last). */
function renderLootPanel(mm){ const T=TUNE.exterior,ext=isExterior();
 const med=(ic,n,l)=>`<div class="lt-med${n?'':' none'}"><i class="lt-ring" aria-hidden="true">${ic}</i><b>${n}</b><span>${l}</span></div>`;
 const home=ext?Tx('Retreat drops <b>{retreatGoldKeep}g</b>',{retreatGoldKeep:EXP.gold-Math.round(EXP.gold*T.retreatGoldKeep)})
  :Tx('Retreat keeps what you carry');
 const risk=`${home} · ${Tx('Flee <b>{fleeGoldLoss}g</b>',{fleeGoldLoss:fleeGoldLoss(EXP.gold)})} · ${Tx('a wipe loses all')}`;
 const g=EXP.lastGain,last=g?`<div class="lt-head">${Tx('Last gain')}</div><div class="lt-last"><b>${g.title}</b>${
   g.chips.map(gainChipHTML).join('')}</div>`:'';
 const finds=EXP.loot.length?`<div class="lt-head">${
   Tx('Named finds')}</div>`+EXP.loot.map(l=>`<div class="lt-find"><i aria-hidden="true">✦</i>${esc(lootName(l))}</div>`).join('')
  :`<p class="small lt-empty">${Tx('No named finds yet. Curios, stashes and the road pay them out.')}</p>`;
 mm.innerHTML=`${uiHead(Tx('What you carry'),{x:'toggleLoot',tip:Tx('Close (I)')})}
  <p class="small map-intro">${Tx('Your spoils and what is left of your supplies.')}</p>
  <div class="lt-gold"><span aria-hidden="true">●</span>${EXP.gold.toLocaleString('en-US')}<small>${Tx('gold')}</small></div>
  <div class="lt-meds">${med('◆',EXP.crests||0,Tx('Crests'))}${med('♟',EXP.busts||0,Tx('Busts'))}${med('✦',EXP.relics||0,
    Tx('Relics'))}</div>
  ${last}
  ${wagerPackHTML()}${peoplePackHTML()}${packListHTML()}
  ${finds}
  <p class="small lt-risk">${risk}</p>`; }
function updateHUD(){ if(UI.screen!=='expedition'||!EXP)return; if(replayMini())return miniHUD();
 const s=scene(),room=EXP.map.rooms[EXP.room],C=EXP.combat;
 if(!$('#hud-title'))return;
 roadLook(); if(isExterior()&&!C&&!EXP.roadLeg)roadMapAhead(); // another light, another map
 hudTitle(room,C); hudTrack(room);
 const mb=$('#btn-map'); if(mb)mb.setAttribute('aria-pressed',String(!!s.mapOpen));
 const sh=$('.game-shell'); if(sh){ sh.classList.toggle('in-combat',!!C); sh.classList.toggle('replay',replaying()); }
 const rb=$('#btn-retreat'),atCamp=extAtCamp();
 if(rb){ rb.disabled=!!C||atCamp;
  rb.title=C?(isBossFight()?Tx('Not during a fight — there is no fleeing from this one'):Tx('Not during a fight — use Flee')):atCamp?
    Tx('Not at a camp — ride the carriage home (safe, full spoils)'):''; }
 // the lantern itself shows how much light is left; the top bar says what that light does right now
 hudLight(C);
 // turn chips
 const chips=$('#turn-chips');
 if(C&&C.order){ const nextUid=C.queue&&C.queue.find(id=>id!==C.activeUid&&unitByUid(id)&&!unitByUid(id).dead);
  setHTML(chips,C.order.map(uid2=>{const u=unitByUid(uid2); if(!u)return '';
   const done=C.queue&&!C.queue.includes(uid2)&&C.activeUid!==uid2;
   const role=C.activeUid===uid2?` — ${Tx('acting now')}`:uid2===nextUid?` — ${Tx('acts next')}`:done?` — ${Tx('already acted')}`:'';
   return `<div class="chip ${u.side} ${C.activeUid===uid2?'active':''} ${uid2===nextUid?'next':''} ${done?'done':''}" title="${esc(u.name)}${role}">
    <img src="${u.img}" alt="">${u.dd?'<div class="chip-dd">☠</div>':''}${
     C.extra===uid2?`<div class="chip-again" title="${Tx('acts again at once')}">+1</div>`:''}</div>`;}).join('')); }
 else setHTML(chips,'');
 hudLoot(); hudFit();
 renderActionBar(); renderSkillBar(); renderPreview(); renderMinimap(); syncMid(); sceneLabel(); }
let _hudFitKey='';
/** The top bar slims down in steps (data-tight 1..4, css/expedition.css) until its texts fit: the room they need depends on the
    window, the text size and the language, so it is measured. Again only when one of these changes. Portrait has its own grid. */
function hudFit(){ const bar=$('#topbar'),tr=$('.hud-track'); if(!bar||!tr||!EXP)return;
 if(PORTRAIT){ _hudFitKey=''; if(bar.dataset.tight)delete bar.dataset.tight; return; }
 const key=[innerWidth,innerHeight,settings().text,document.fonts&&document.fonts.status,!!EXP.combat,EXP.gold,EXP.crests,EXP.busts,
  $('#hud-title').textContent,$('#hud-obj').textContent,$('#turn-chips').children.length].join('|');
 if(key===_hudFitKey)return; _hudFitKey=key; delete bar.dataset.tight;
 const w=e=>e?e.getBoundingClientRect().width:0;
 const over=()=>bar.scrollWidth>bar.clientWidth||(tr.clientWidth>0&&w(tr.querySelector('.trk'))>tr.clientWidth-12)
  ||[...bar.querySelectorAll('.btn')].some(b=>b.scrollWidth>b.clientWidth+1);
 for(let i=1;i<=4&&over();i++)bar.dataset.tight=String(i); }
/** Screen-reader text for the canvas: where the party is, the party's state, and in a fight each foe (a boss's room: with its intent). */
function sceneLabel(){ const cv=$('#game'),t=$('#hud-title'); if(!cv||!EXP)return; const C=EXP.combat;
 const hp=u=>Tx('{h} {x} of {maxHp} HP',{h:u.name.split(' ')[0],x:Math.max(0,Math.round(u.hp)),maxHp:u.maxHp});
 const party=C?C.heroes.filter(u=>!u.dead).map((u,i)=>Tx('rank {x} {hp}, stress {x2}',{x:i+1,hp:hp(u),x2:Math.round(u.hero.stress)}))
  :partyHeroes().map(h=>Tx('{h} {hp} of {maxHp} HP, stress {x}',{...heroT(h),hp:h.hp,maxHp:maxHp(h),x:Math.round(h.stress)}));
 const foes=C?C.enemies.filter(u=>!u.dead).map((u,i)=>{ const it=plainIntent(u)?intentVeil(u._intent):null;
  return Tx('rank {x} {who} {x2} of {maxHp} HP{x3}',{x:i+1,...unitT(u),x2:Math.round(u.hp),maxHp:u.maxHp,x3:it?', '+it.label.replace(/^\S+\s/,'')+(it.tgt?` ${Tx('at {x}',{x:(it.tgt==='all'?Tx('all ranks'):Tx('rank {tgt}',{tgt:it.tgt}))})}`:''):''}); }):[];
 cv.setAttribute('aria-label',Tx('{x}. Party: {x2}.{x3}',{x:t?t.textContent:'',x2:party.join('; '),x3:foes.length?` ${
   Tx('Foes: {x}.',{x:foes.join('; ')})}`:''})); }
registerFns({toggleLoot, cancelRetreat, confirmRetreat, retreatClick, toggleMap, toggleMuteScene});
/** The "you are here" tag of the room at (x,y): below or above it, where it covers none of the other rooms (at: their places).
 *  z = screen px to one unit of the map. Where there is no such place it stays away: the bright double disc and the legend say the same. */
function hereTag(x,y,W,H,at,z){ const k=(settings().text||1)/z,w=100*k,h=17*k;
 for(const up of [0,1])for(const [c,s] of /** @type {[string,number][]} */([['',.5],['tag-l',.16],['tag-r',.84]])){
  const l=x-w*s,t=up?y-39-h:y+39; if(l<-6||l+w>W+6||t<-4||t+h>H+20)continue;
  if(!at.some(([a,b])=>a+27>l&&a-27<l+w&&b+27>t&&b-27<t+h))
   return `<span class="here-tag ${c}${up?' up':''}">${Tx('YOU ARE HERE')}</span>`; }
 return ''; }
function renderMinimap(){ const mm=$('#minimap'); if(!mm||!EXP)return;
 const s=scene(); mm.hidden=!(s.mapOpen||s.lightOpen||s.lootOpen); mm.classList.toggle('lantern',!!s.lightOpen); if(mm.hidden)return;
 requestAnimationFrame(()=>document.documentElement.style.setProperty('--mm-w',mm.offsetWidth+'px')); // an event is told beside it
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
 const typeName={entrance:Tx('Entrance'),battle:Tx('Foes'),curio:Tx('Curio'),treasure:place().strong,rest:
   Tx('Rest'),boss:place().bossName,empty:summitOn()?Tx('Empty clearing'):Tx('Empty room')};
 const btns=rooms.map(r=>{const [x,y]=px(r),here=r.id===EXP.room,reach=adj.includes(r.id);
  const sight=doorSight(r),known=sight===2,kind=sight===1?darkKind(r):null; // the map reads what the doors do
  const mark=known?summitMapMark(r):null;
  const icon=mark?mark[0]:kind?kind.ic:!known?'?':r.type==='boss'?'♜':r.type==='battle'?'⚔'
   :r.type==='curio'?'✦':r.type==='treasure'?'◆':r.type==='rest'?'☾':r.type==='entrance'?'⌂':'·';
  const state=here?Tx('you are here'):r.cleared&&r.visited?Tx('cleared'):r.visited?Tx('visited'):r.scouted&&sight?Tx('scouted'):Tx('unexplored');
  const lbl=mark?mark[1]:kind?kind.lbl:known?typeName[r.type]||(summitOn()?Tx('Clearing'):Tx('Room')):'';
  const cls=[here?'here':r.visited?'visited':r.scouted&&sight?'scouted':'',
   r.cleared&&r.visited&&!here?'cleared':'',reach?'reachable':''].join(' ');
  return `<button class="room-btn ${cls}" data-ic="${icon}"
   style="left:${x/W*100}%;top:${y/H*100}%"
   aria-label="${here?(summitOn()?Tx('Current clearing'):Tx('Current room')):reach?Tx('Walk to'):summitOn()?Tx('Clearing'):Tx('Room')}: ${lbl?esc(lbl)+', ':''}${state}" ${reach?`data-act="mapMove" data-a1="${r.id}"`:'disabled'}>${wayMark(icon)}${r.cleared&&r.visited?'<span class="room-check">✓</span>':''}${here?hereTag(x,y,W,H,rooms.filter(o=>o!==r).map(px),mm.clientWidth?(mm.clientWidth-32)/W:1):''}</button>`;}).join('');
 mm.innerHTML=`${uiHead(place().map,{x:'toggleMap',tip:Tx('Close (M)')})}<p class="small map-intro">${
   summitOn()?Tx('Tap a dashed gold ring to walk there. Signposts work too{kbd}.',{kbd:kbd('(←/→)',' ')})
   :Tx('Tap a dashed gold ring to walk there. Doors work too{kbd}.',{kbd:kbd('(←/→)',' ')})}</p>
  <div class="map-wrap" style="margin:8px 0 24px"><svg class="map-svg" viewBox="0 0 ${W} ${H}">${lines}</svg>${btns}</div>
  <div class="map-legend">
   <span class="lg"><span class="sw here"></span>${Tx('You are here')}</span>
   <span class="lg"><span class="sw reach"></span>${Tx('Walk there')}</span>
   <span class="lg"><span class="sw visited"></span>${Tx('Visited')}</span>
   <span class="lg"><span class="sw cleared">✓</span>${Tx('Cleared')}</span>
   <span class="lg"><span class="sw scouted"></span>${Tx('Scouted')}</span>
   <span class="lg"><span class="sw"></span>${Tx('Unexplored')}</span>
   <span class="lg lg-icons">${mapLegend([['⚔',Tx('foes')],['✦',Tx('curio')],['◆',place().strong.toLowerCase()],
     ['☾',Tx('rest')],['♜',place().bossShort],
     ['⌂',Tx('entrance')],...summitLegend(),...(torchBand()===1?[['✧',Tx('something glints')]]:[])])}</span>
  </div>`; }
