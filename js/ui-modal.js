/* The Hollow Estate · js/ui-modal.js
   Modals, settings, tutorial guide card, help.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Focus: the opener is remembered and refocused on close; a re-render of an
   open modal (settings toggles) refocuses the matching data-act control;
   Tab/Shift+Tab wrap inside the dialog. Esc and the backdrop still close it. */
let _modalOpener=null;
function modal(html){ const old=$('#modal-root .modal'),keep=old?old.scrollTop:0,had=!!old;
 const fa=/** @type {any} */(document.activeElement),inM=had&&old.contains(fa),fk=inM&&fa.dataset&&fa.dataset.act?[fa.dataset.act,fa.dataset.a1,fa.dataset.a2]:null;
 if(!had)_modalOpener=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
 $('#modal-root').innerHTML=`<div class="modal-wrap" data-act="modalBackdrop"><div class="panel modal" role="dialog" aria-modal="true"
  tabindex="-1"><button class="ghost modal-x" aria-label="${Tx('Close')}" data-act="closeModal">✕</button>${html}</div></div>`;
 const m=$('#modal-root .modal'); if(m){ const hd=m.querySelector('h2'); if(hd){ hd.id='modal-title'; m.setAttribute('aria-labelledby','modal-title'); }
  if(had){ m.scrollTop=keep; let t=null;
   if(fk)t=[...m.querySelectorAll('[data-act]')].find(b=>b.dataset.act===fk[0]&&b.dataset.a1===fk[1]&&b.dataset.a2===fk[2]);
   if(!t&&inM)t=m.querySelector('button:not(.modal-x)');
   if(t)t.focus({preventScroll:true}); }
  else{ const b=m.querySelector('button:not(.modal-x)'); if(b)b.focus({preventScroll:true}); } } }
document.addEventListener('keydown',e=>{ if(e.key!=='Escape'||!$('#modal-root').innerHTML)return;
 e.preventDefault(); e.stopImmediatePropagation(); closeModal(); });
document.addEventListener('keydown',e=>{ if(e.key!=='Tab')return; const m=$('#modal-root .modal'); if(!m)return;
 const f=[...m.querySelectorAll('button,[href],input,select,textarea,[tabindex]')].filter(el=>!el.disabled&&el!==m&&el.tabIndex>=0&&el.getClientRects().length);
 const a=document.activeElement;
 if(!f.length){ e.preventDefault(); m.focus({preventScroll:true}); return; }
 if(!m.contains(a)||a===m){ e.preventDefault(); (e.shiftKey?f[f.length-1]:f[0]).focus({preventScroll:true}); }
 else if(e.shiftKey&&a===f[0]){ e.preventDefault(); f[f.length-1].focus({preventScroll:true}); }
 else if(!e.shiftKey&&a===f[f.length-1]){ e.preventDefault(); f[0].focus({preventScroll:true}); } });
function closeModal(){ const had=!!$('#modal-root').innerHTML; $('#modal-root').innerHTML='';
 const r=_modalOpener; _modalOpener=null;
 if(had&&r&&r.isConnected&&r.focus&&!r.disabled)try{ r.focus({preventScroll:true}); }catch(e){} }
let _confirmCb=null;
function confirmModal(msg,cb){ _confirmCb=cb;
 modal(`<h2>${Tx('Are you certain?')}</h2><p style="margin:10px 0">${msg}</p>
 <div class="row" style="margin-top:16px"><button class="primary" data-act="confirmYes">${Tx('Yes, do it')}</button>
 <button class="ghost" data-act="closeModal">${Tx('No, go back')}</button></div>`); }
let _narratorCb=null;
function narratorModal(line,btn=Tx('Continue'),cb=null){ _narratorCb=cb; modal(`<div style="text-align:center;padding:14px 6px">
 <div class="narrator" style="font-size:22px">“${line}”</div>
 <div style="margin-top:20px"><button class="primary" data-act="narratorModalBtn">${btn}</button></div></div>`); }
function showExpeditionMenu(){ SFX.click();
 // the phone top bar keeps only the place and the camp pips: the rest of the road status lives here
 const status=EXP&&isExterior()?`<p class="small">${esc(mission().n)} · ${esc(campHudText(EXP.map.rooms[EXP.room]))}</p>`:'';
 modal(`<h2>${Tx('Expedition Menu')}</h2>${status}<div class="expedition-menu">
  <button class="primary" data-act="closeModal">${Tx('Back to expedition')}</button>
  <button data-act="showHelp">${Tx('How to play')}</button>
  <button data-act="showSettings">${Tx('Settings')}</button>
  <button data-act="toggleMuteScene" aria-pressed="${muted}">${Tx('Sound: {x}',{x:muted?Tx('off'):Tx('on')})}</button>
  ${fsBtn('',true)}
 </div>`); }
function showSettings(){ SFX.click(); const st=settings();
 modal(`<h2>${Tx('Settings')}</h2>
 <p class="small" style="margin:8px 0">${Tx('Saved with your campaign in this browser.')}</p>
 <div class="grid" style="gap:10px;margin-top:12px">
  ${langRowHTML()}<div class="row"><span style="flex-basis:100%">${Tx('Text size')}</span>
   ${/** @type {[number,string][]} */([[0.92,Tx('Small')],[1,Tx('Normal')],[1.14,Tx('Large')],[1.28,
     Tx('Largest')]]).map(([v,n])=>`<button class="ghost ${Math.abs((st.text||1)-v)<.01?'sel':''}" aria-pressed="${Math.abs((st.text||1)-v)<.01}" style="flex:1;padding:10px 4px" data-act="setSetting" data-a1="text" data-a2="${v}">${n}</button>`).join('')}</div>
  <div class="row"><span style="min-width:170px">${Tx('Reduced motion')}</span>
   <button class="ghost ${st.motion?'sel':''}" aria-pressed="${!!st.motion}" data-act="setSetting" data-a1="motion" data-a2="true">${
     Tx('On')}</button>
   <button class="ghost ${!st.motion?'sel':''}" aria-pressed="${!st.motion}" data-act="setSetting" data-a1="motion" data-a2="false">${
     Tx('Off')}</button>
   <span class="small">${Tx('Calms snow, shake and drifting art.')}</span></div>
  <div class="row"><span style="min-width:170px">${Tx('First-run guidance')}</span>
   <button class="ghost ${!(settings().tutOff||(G&&G.tutDone))?'sel':''}" aria-pressed="${!(settings().tutOff||(G&&G.tutDone))}" data-act="setTutSetting" data-a1="true">${Tx('On')}</button>
   <button class="ghost ${settings().tutOff||(G&&G.tutDone)?'sel':''}" aria-pressed="${!!(settings().tutOff||(G&&G.tutDone))}" data-act="setTutSetting" data-a1="false">${Tx('Off')}</button>
   <span class="small">${Tx('First steps in the village, prompts on the first expedition.')}</span></div>
  <div class="row"><span style="min-width:170px">${Tx('Narration')}</span>
   <button class="ghost ${st.narration!==false?'sel':''}" aria-pressed="${st.narration!==false}"
    data-act="setSetting" data-a1="narration" data-a2="true">${Tx('On')}</button>
   <button class="ghost ${st.narration===false?'sel':''}" aria-pressed="${st.narration===false}"
    data-act="setSetting" data-a1="narration" data-a2="false">${Tx('Off')}</button>
   <span class="small">${Tx('The italic story lines. Screen readers still hear them.')}</span></div>
  <div class="row"><span style="min-width:170px">${Tx('Sound')}</span>
   <button class="ghost ${!muted?'sel':''}" aria-pressed="${!muted}" data-act="setMutedSetting" data-a1="false">${Tx('On')}</button>
   <button class="ghost ${muted?'sel':''}" aria-pressed="${muted}" data-act="setMutedSetting" data-a1="true">${Tx('Off')}</button></div>
  ${fsAvailable()?`<div class="row"><span style="min-width:170px">${Tx('Fullscreen')}</span>
   ${fsBtn('ghost',true)}
   <span class="small">${Tx('{kbd}Hides the browser bars. The layout adapts to the display.',{kbd:kbd(`${
     Tx('Or press F.')} `,'')})}</span></div>`:''}
 </div>
 <div class="row" style="margin-top:18px"><button class="primary" data-act="closeModal">${Tx('Done')}</button></div>`); }
/** The language choice in Settings: only once there is more than English to choose from. */
function langRowHTML(){ const all=Object.entries(LANGS); if(all.length<2)return '';
 return `<div class="row"><span style="flex-basis:100%">${Tx('Language')}</span>${all.map(([k,n])=>`<button class="ghost ${k===LANG?'sel':''}"
  aria-pressed="${k===LANG}" lang="${k}" style="flex:1;padding:10px 4px" data-act="setLang" data-a1="${k}">${n}</button>`).join('')}</div>`; }
function setSetting(k,v){ SFX.click(); settings()[k]=v; if(k==='motion')settings().motionSet=true; applySettings(); save(); try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){}
 showSettings(); }
function setTutSetting(on){ SFX.click(); settings().tutOff=!on;
 try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){}
 if(G){G.tutDone=!on; if(on)G.tut={}; save();} if(!on)guideReset(); if(UI.screen==='hub')render(); showSettings(); }
function setMutedSetting(v){ applyMute(v); showSettings(); }
/* Gentle first-expedition guidance: contextual, once each, never blocking.
   Persisted additively in the save (G.tut / G.tutDone); legacy seen* flags
   count as already taught. Turn it off any time in Settings. */
function tut(key,text,dur=6800){ if(!G||G.tutDone||settings().tutOff)return false;
 G.tut=G.tut||{};
 if(G.tut[key])return false;
 if(key==='combat'&&G.seenCombat)return false;
 if(key==='curio'&&G.seenCurio)return false;
 G.tut[key]=true; save(); guide(text,dur); return true; }
/* First-run tips live in a dismissible card (#guide, above the dock) instead of
   the narrator strip: upright full text, "Got it", never clamped. Tips queue one
   at a time, wait for a live narrator line to finish so they never overprint it,
   and fade on their own — a tap on the stage or Got it also dismisses. */
let _guideQ=[],_guideT=0,_guideW=0;
function guide(text,dur=6800){ if(!$('#guide')){ narrate(text,dur); return; }
 if(_guideQ.length<4)_guideQ.push(text);
 clearTimeout(_guideW); _guideW=setTimeout(()=>guidePump(true),5200); guidePump(); }
function guidePump(force){ const g=$('#guide'); if(!g||!_guideQ.length||!g.hidden)return;
 const nar=$('#narrator'); if(!force&&nar&&nar.classList.contains('show'))return;
 g.innerHTML=`<p>${_guideQ.shift()}</p><button class="ghost guide-ok" data-act="hideGuide">${Tx('Got it')}</button>`;
 g.hidden=false; clearTimeout(_guideT); _guideT=setTimeout(hideGuide,16000); }
function hideGuide(){ const g=$('#guide'); clearTimeout(_guideT);
 if(g){ g.hidden=true; g.innerHTML=''; } if(_guideQ.length)setTimeout(guidePump,350,true); }
function guideReset(){ _guideQ=[]; clearTimeout(_guideT); clearTimeout(_guideW); const g=$('#guide'); if(g){ g.hidden=true; g.innerHTML=''; } }
/** Help, second half: death, controls, the ways home and fleeing. */
function helpMoreHTML(){ return `<p style="margin:8px 0">${
   Tx('<b class="red">Death’s Door:</b> at 0 HP (from a blow or a heart attack) a hero teeters; any further hit may kill them. '
     +'<b>Death is permanent.</b> The graveyard keeps the names.')}</p>
 <p style="margin:8px 0">${
   Tx('<b class="gold">Controls:</b> tap signposts or glowing doors to travel, and objects to investigate. {kbd} In combat, choose a '
     +'skill{kbd2}, then tap a glowing target. {kbd3} The preview shows damage, hit and crit chances before you commit. Tap during an '
     +'animation or a walk to hurry it along. The ⛶ button{kbd4} toggles fullscreen where the browser allows '
     +'it.',{kbd:kbd(Tx('←/→ walk, ↑/↓ choose a door or signpost, Enter travels, M opens the map.'),''),kbd2:kbd('(1–4)',' '),kbd3:kbd(Tx('←/→ change the target, Enter confirms the preview, and Esc cancels.'),''),kbd4:kbd('(F)',' ')})}</p>
 <p style="margin:8px 0">${
   Tx('<b class="gold">Getting home:</b> on the road, <b>Ride Home</b> at a camp keeps all loot and earns the full <b>road bonus</b>: '
     +'gold for every step walked, worth {pct}% more for every camp reached on that run ({pct2}% at most). Fights, finds and the '
     +'bonus all pay less where the road is too easy for the party. A <b>Signal Flare</b> gets you home from a quiet crossroads away '
     +'from the village edge, once any roadside encounter is finished, with {pct3}% of that bonus. <b>Retreat</b> between fights '
     +'drops <b>{pct4}% of carried gold</b>, forfeits the bonus and adds {retreatStress} stress. If the party falls, on the road or '
     +'in any place off it, <b>everything carried is lost</b>. In a place off the road, retreat costs the same stress and keeps loot, '
     +'but forfeits the quest '
     +'reward.',{pct:Math.round(TUNE.exterior.campBonus*100),pct2:Math.round(TUNE.exterior.campBonusCap*100),pct3:Math.round(TUNE.exterior.flareBonusShare*100),pct4:Math.round((1-TUNE.exterior.retreatGoldKeep)*100),retreatStress:TUNE.expedition.retreatStress})}</p>
 <p style="margin:8px 0">${
   Tx('In a fight, use <b>Flee</b>: {pct}% to escape, +{fleeStressOk} stress each on success; a failed attempt costs the turn and '
     +'+{fleeStressFail} stress. The foes keep their wounds but heal {pct2}% of their health before you meet them again. On the road, '
     +'a successful flight falls back to the last signpost (the foes keep their crossroads) and drops {pct3}% of carried gold (at '
     +'least {fleeGoldMin}g) and {fleeTorch} light. There is <b>no fleeing from a boss</b>, or from a prisoner’s keepers. A wiped '
     +'party ends the expedition, not the campaign — the stagecoach always brings more hopeful '
     +'fools.',{pct:Math.round(TUNE.combat.fleeChance*100),fleeStressOk:TUNE.combat.fleeStressOk,fleeStressFail:TUNE.combat.fleeStressFail,pct2:Math.round(TUNE.combat.fledHeal*100),pct3:Math.round(TUNE.exterior.fleeGoldDrop*100),fleeGoldMin:TUNE.exterior.fleeGoldMin,fleeTorch:TUNE.exterior.fleeTorch})}</p>
`; }
function showHelp(){ SFX.click(); modal(`<h2>${Tx('The Reeve’s Ledger — How to Play')}</h2>
 <p style="margin:8px 0">${
   Tx('You are the reeve of a ruined village beneath the mountain, elected because nobody else raised a hand. Start with '
     +'<b>four heroes</b> on <b>The Mountain Road</b>. Follow signposts, bring back gold, crests and busts, and upgrade the '
     +'village. Reach new camps to '
     +'discover places and their quests: the Hollow Estate first, others further up the road. Each has a master, and beating one wins '
     +'a <b>seal</b>.')}</p>
 <p style="margin:8px 0">${
   Tx('<b class="gold">A week</b> passes with every expedition. Heroes learn from the battles they win: raise their level on their '
     +'page in the Roster, their gear at the Blacksmith and their skills at the Guild Hall. A <b>worksite</b> outside the village '
     +'brings gold or supplies, or trains a hero, every week somebody works there. There is room for two of the three, and while one '
     +'stands you may also spend a week at home.')}</p>
 <p style="margin:8px 0">${
   Tx('<b class="gold">Camps are your checkpoints.</b> One waits every {join} crossroads, a little further or nearer each run; you '
     +'only see it on the signpost just before it. Rest by the fire once (it heals, eases stress and relights the lantern), use oil '
     +'and food, then ride home safely or press on. Your furthest camp is saved even if the run ends badly; the next expedition can '
     +'start there, at a lower camp, or from the village edge.',{join:TUNE.exterior.campGap.join('–')})}</p>
 <p style="margin:8px 0">${
   Tx('<b class="gold">Ranks matter.</b> Heroes and horrors stand in ranks 1 (front) to 4 (back). Skills only work from, and against, '
     +'certain ranks. Shuffles and pulls can ruin a formation — or save one. Each hero brings <b>four of their five skills</b>: '
     +'choose them on the hero\'s page in the Roster.')}</p>
 <p style="margin:8px 0">${
   Tx('<b class="gold">Stress</b> is a second health bar (0–{max}). Dread skills, crits, dark fights and grim finds raise it; support '
     +'skills, Pass, victories and the camp fire ease it. At {resolve} a hero reaches their breaking point (once per expedition): '
     +'most gain an <span class="red">affliction</span> (weaker, and may refuse to act), a rare few a <span '
     +'class="tealc">virtue</span>. At {max2} the heart gives out: 0 HP and Death’s Door. Stress stays between expeditions: the '
     +'tavern takes a little off and keeps the hero ready (once a week), the abbey takes a lot but the hero rests until the next '
     +'week. Their prices rise with your furthest camp.',{max:TUNE.stress.max,resolve:TUNE.stress.resolve,max2:TUNE.stress.max})}</p>
 <p style="margin:8px 0">${
   Tx('<b class="gold">Light</b> fades as the lantern burns down on the march, and the dark closes in. The lantern’s glass shows what '
     +'is left (four panes: Radiant, Bright, Dim, Flickering) and the top bar says what the light does right now. The light is what '
     +'you know. Radiant reads even Uncharted boards; Bright reads every signpost in full. Dim: signposts lose their Fit and gold, '
     +'+{x} stress every step and +{roundStressLow} every fight round. Flickering: signposts show only foes, a find or a track, '
     +'foes\' intents only whom they mean, +{x2} a step. Pitch Black: nothing reads, intents are unseen, will-o\'-wisps may lead you '
     +'astray, +{x3} a step. Lantern oil restores {oilGain} and can be poured anywhere. On the Mountain Road, food and rest only work '
     +'at a camp, and resting by its fire relights the lantern to at least '
     +'{restTorchFloor}.',{x:TUNE.torch.walkStress[2],roundStressLow:TUNE.torch.roundStressLow,x2:TUNE.torch.walkStress[1],x3:TUNE.torch.walkStress[0],oilGain:TUNE.torch.oilGain,restTorchFloor:TUNE.exterior.restTorchFloor})}</p>
 ${helpMoreHTML()}
 <div class="row" style="margin-top:14px"><button class="primary" data-act="closeModal">${Tx('Understood')}</button></div>`); }
/* The OS asks for reduced motion: we never switch it on silently (the flag is often set by accident),
   but ask once with a small card at boot. The answer counts as an explicit choice (motionSet). */
function maybeAskMotion(){ const st=settings();
 if(/[?&](fixture|smoke|compare)=/.test(location.search))return; // the dev harness drives its own boot
 if(st.motionSet||st.motionAsked||!window.matchMedia||!matchMedia('(prefers-reduced-motion: reduce)').matches||$('.motion-ask'))return;
 const el=document.createElement('div'); el.className='motion-ask panel'; el.setAttribute('role','dialog'); el.setAttribute('aria-label',
   Tx('Reduced motion'));
 el.innerHTML=`<p>${Tx('Your system asks for less motion. Calm the snow, screen shake and drifting art?')}</p>
  <div class="row"><button class="primary" data-act="answerMotion" data-a1="true">${Tx('Reduce motion')}</button>
  <button class="ghost" data-act="answerMotion" data-a1="false">${Tx('Keep motion')}</button></div>`;
 document.body.appendChild(el); }
function answerMotion(on){ const st=settings(); st.motion=!!on; st.motionSet=true; st.motionAsked=true; applySettings(); save();
 try{localStorage.setItem('hollow-estate-settings',JSON.stringify(st))}catch(e){}
 const el=$('.motion-ask'); if(el)el.remove(); toast(on?Tx('Reduced motion is on — change it any time in Settings.'):
   Tx('Motion kept — Settings can calm it any time.')); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({answerMotion, closeModal, setMutedSetting, setSetting, setTutSetting, showExpeditionMenu, showHelp, showSettings});
