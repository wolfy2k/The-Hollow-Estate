/* The Hollow Estate · js/ui-modal.js
   Modals, settings, tutorial guide card, help.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Focus: the opener is remembered and refocused on close; a re-render of an
   open modal (settings toggles) refocuses the matching data-act control;
   a village page and Settings take the focus themselves, never their first button (Enter would spend gold or change a setting);
   `data-focus` marks the button a dialog starts on instead of its first (the safe answer of a question).
   Tab/Shift+Tab wrap inside the dialog. Esc and the backdrop still close it. */
let _modalOpener=null;
/** Upright phones (the look is in css/base.css): a window that nearly reaches the top bar goes all the way, so no thin strip of the
 *  map is left above it. `was` = it was full before this redraw and stays so. A longer window is full by itself. */
function winFill(el,was=false){ el.classList.remove('win-full');
 if(el.scrollHeight<=el.clientHeight+1&&(was||el.offsetHeight>.75*el.parentElement.clientHeight))el.classList.add('win-full'); }
/** Make the inside of `el` the same as that of `to`, touching only what is another: a window that is drawn again after a tap keeps
 *  its pictures, its scroll and its focus, and the phone paints the few boxes that changed. A box about somebody else (`data-is`) is a
 *  new box, and comes in as one. */
function domPatch(el,to){ const was=[...el.childNodes],now=[...to.childNodes];
 now.forEach((n,i)=>{ const o=was[i]; if(!o){ el.appendChild(n); return; } if(o.isEqualNode(n))return;
  if(o.nodeName!==n.nodeName||/^(INPUT|SELECT|TEXTAREA)$/.test(n.nodeName)){ o.replaceWith(n); return; }
  if(n.nodeType!==1){ o.nodeValue=n.nodeValue; return; }
  if(o.getAttribute('data-is')!==n.getAttribute('data-is')){ o.replaceWith(n); return; }
  for(const a of [...o.attributes])if(!n.hasAttribute(a.name))o.removeAttribute(a.name);
  for(const a of n.attributes)if(o.getAttribute(a.name)!==a.value)o.setAttribute(a.name,a.value);
  domPatch(o,n); });
 was.slice(now.length).forEach(n=>n.remove()); }
/** Is this the village page `html` draws, open already? Then it is only brought up to date. */
function modalPatch(old,html,bar){ const v=old&&old.closest('.over-bar')&&old.firstElementChild; if(!v||!v.dataset.vh)return false;
 const t=document.createElement('template'); t.innerHTML=html; const n=/** @type {any} */(t.content.firstElementChild);
 if(!n||!n.dataset||n.dataset.vh!==v.dataset.vh)return false;
 domPatch(old,t.content); old.parentElement.dataset.bar=bar; return true; }
/** THE way to open a window: whatever else is open is put away first (villageAlone, roadPanelsOff), so no opener has to
 *  remember it. Only on a computer the Notice Board stays, beside the window (boardBeside).
 *  In the village the two bars are a fixed frame: every window opens between them (.over-bar), both stay in use, and the bottom bar
 *  offers Close (villageBarHTML). `bar` = the action of the bar button this window belongs to: it is lit and closes the window again.
 *  `ask` = a question or a story moment that wants an answer first: it dims everything, and Build mode stays on under it. */
function modal(html,bar='',ask=false){ const hub=UI.screen==='hub',frame=hub&&!ask&&!!$('#vdock'); if(hub)villageAlone(ask);
 else if(UI.screen==='expedition'&&EXP&&roadPanelsOff())updateHUD();
 const old=$('#modal-root .modal'),keep=old?old.scrollTop:0,had=!!old;
 const full=had&&old.classList.contains('win-full');
 const fa=/** @type {any} */(document.activeElement),inM=had&&old.contains(fa),fk=inM&&fa.dataset&&fa.dataset.act?[fa.dataset.act,fa.dataset.a1,fa.dataset.a2]:null;
 if(!had)_modalOpener=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
 if(!frame||!modalPatch(old,html,bar||'page'))
  $('#modal-root').innerHTML=`<div class="modal-wrap${frame?' over-bar':''}" data-act="modalBackdrop"${
  frame?` data-bar="${bar||'page'}"`:''}><div class="modal" role="dialog" aria-modal="${!frame}"
  tabindex="-1">${html}</div></div>`; barMark();
 const m=$('#modal-root .modal'); if(m){ if(frame)m.classList.add('win-full'); else winFill(m,full); const hd=m.querySelector('h2'); if(hd){ hd.id='modal-title'; m.setAttribute('aria-labelledby','modal-title'); }
  const first=()=>frame||m.querySelector('.vmodal,.set-list')?m:m.querySelector('[data-focus]')||m.querySelector('button:not(.modal-x)');
  if(!had&&UI.screen==='hub')toastHide(); // a message about the last page does not follow onto this one
  if(had){ m.scrollTop=keep; let t=null;
   if(fk)t=[...m.querySelectorAll('[data-act]')].find(b=>b.dataset.act===fk[0]&&b.dataset.a1===fk[1]&&b.dataset.a2===fk[2]);
   if(!t&&inM)t=first();
   if(t)t.focus({preventScroll:true});
   const at=/** @type {any} */(document.activeElement); // that button is off or out of sight now: the browser would drop the focus
   if(inM&&(at.disabled||!m.contains(at)||!at.getClientRects().length))m.focus({preventScroll:true}); }
  else{ const b=first(); if(b)b.focus({preventScroll:true}); } } }
document.addEventListener('keydown',e=>{ if(e.key!=='Escape'||!$('#modal-root').innerHTML)return;
 e.preventDefault(); e.stopImmediatePropagation(); closeWindow(); });
document.addEventListener('keydown',e=>{ if(e.key!=='Tab')return; const m=$('#modal-root .modal'); if(!m)return;
 const f=[...m.querySelectorAll('button,[href],input,select,textarea,[tabindex]')].filter(el=>!el.disabled&&el!==m&&el.tabIndex>=0&&el.getClientRects().length);
 const a=document.activeElement;
 if(!f.length){ e.preventDefault(); m.focus({preventScroll:true}); return; }
 if(!m.contains(a)||a===m){ e.preventDefault(); (e.shiftKey?f[f.length-1]:f[0]).focus({preventScroll:true}); }
 else if(e.shiftKey&&a===f[0]){ e.preventDefault(); f[f.length-1].focus({preventScroll:true}); }
 else if(!e.shiftKey&&a===f[f.length-1]){ e.preventDefault(); f[0].focus({preventScroll:true}); } });
/** The bar button whose window stands between the bars now ('page' = a window no button opens, '' = none). */
function barWin(){ const w=/** @type {HTMLElement} */($('#modal-root [data-bar]')); return w?w.dataset.bar:''; }
/** After every change of a window or a bar: light the window's button, offer Close in the bottom bar, fit the window to the bars.
 *  On a computer the Notice Board is a pinned side panel (its cross and Notices close it), so Close means the window and names it. */
function barMark(){ const w=barWin(),dock=$('#vdock'),tb=$('.topbar')||$('#topbar'),wrap=/** @type {HTMLElement} */($('#modal-root .modal-wrap'));
 $$(':is(#vdock,.topbar) [data-win]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.act===w)));
 if(dock){ const side=boardBeside(),t=w&&side&&wrap.querySelector('.win-head h2'),l=dock.querySelector('.vclose .pouch-l');
  dock.classList.toggle('has-win',!!w||!!UI.vBoardOpen&&!side); // !!: toggle() reads undefined as "flip it"
  if(l)l.textContent=t?Tx('Close {x}',{x:t.textContent}):Tx('Close'); villageGuideMark(); }
 if(!wrap)return;
 if(tb)wrap.style.setProperty('--bar-t',tb.offsetHeight+'px'); if(dock&&w)wrap.style.setProperty('--bar-h',dock.offsetHeight+'px'); }
/** The player closes a window (its cross, Close, Esc, the phone's Back): on a phone back to the Notice Board, if it was opened there. */
function closeWindow(){ const back=UI.vBoardBack; closeModal(); if(back)villageBoardBack(back); }
function closeModal(){ if(replayMini())replayDrop(); // it plays in the window that goes (the phone's back button comes this way)
 const had=!!$('#modal-root').innerHTML; $('#modal-root').innerHTML=''; UI.vBoardBack=null;
 barMark(); if(had&&UI.screen==='hub')toastHide();
 const r=_modalOpener; _modalOpener=null;
 if(had&&r&&r.isConnected&&r.focus&&!r.disabled)try{ r.focus({preventScroll:true}); }catch(e){} }
let _confirmCb=null;
/** Ask before something that cannot be undone. `yes` names what the button does ("Flee", never "Yes");
    the way back holds the focus, so Enter is safe. @param {string} msg @param {() => void} cb @param {string} yes */
function confirmModal(msg,cb,yes){ _confirmCb=cb;
 modal(`${uiHead(Tx('Are you certain?'))}<p>${msg}</p>
 ${uiFoot([{label:Tx('No, go back'),act:'closeModal',attrs:'data-focus'},{label:yes,act:'confirmYes',tone:'primary'}])}`,'',true); }
let _narratorCb=null;
function narratorModal(line,btn=Tx('Continue'),cb=null){ _narratorCb=cb; modal(`<p class="narrator tale">“${line}”</p>
 ${uiFoot([{label:btn,act:'narratorModalBtn',tone:'primary'}])}`,'',true); }
function showExpeditionMenu(){ SFX.click();
 // the phone top bar keeps only the place and the camp pips: the rest of the road status lives here
 const status=EXP&&isExterior()?`<p class="small">${esc(mission().n)} · ${esc(campHudText(EXP.map.rooms[EXP.room]))}</p>`:'';
 modal(`${uiHead(Tx('Expedition menu'))}${status}<div class="btn-list expedition-menu">${uiBtn({label:Tx('How to play'),act:'showHelp',flat:true})}
  ${uiBtn({label:Tx('Settings'),act:'showSettings',flat:true})}
  ${uiBtn({label:Tx('Sound: {x}',{x:muted?Tx('off'):Tx('on')}),act:'toggleMuteScene',flat:true})}${fsBtn({flat:true},true)}</div>
 ${uiFoot([{label:Tx('Back to expedition'),act:'closeModal',tone:'primary',attrs:'data-focus'}])}`); }
/** One Off/On setting (from less to more, like every other choice here); `props(on)` = the uiBtn action of each side. */
function setRowHTML(label,isOn,props,note=''){ const b=(on,t)=>({label:t,pressed:isOn===on,...props(on)});
 return `<div class="set-row"><span class="set-lab">${label}</span>${uiPick([b(false,Tx('Off')),b(true,Tx('On'))],label)}${
  note?`<span class="small set-note">${note}</span>`:''}</div>`; }
/** The right end of the version row: the Update button only when there is something newer (or nothing to compare: 'dev'). */
function updateHTML(){ if(!updateAvailable())return '';
 const btn=label=>uiBtn({label,act:'updateGame',disabled:updating}),own=gameVersion(),v=newestVersion;
 if(updating)return btn(Tx('Updating…'));
 if(own==='dev')return btn(Tx('Update'));
 if(v===null)return `<span class="small">${Tx('Looking for a newer version…')}</span>`;
 if(!v)return '';
 return versionAfter(v,own)?btn(Tx('Update to {version}',{version:esc(v)})):`<span class="small">${Tx('Up to date')}</span>`; }
function showSettings(){ SFX.click(); const st=settings(); if(!$('.set-list'))checkVersion(); // not again after each changed setting
 modal(`${uiHead(Tx('Settings'))}
 <p class="small">${Tx('Saved with your campaign in this browser.')}</p>
 <div class="set-list">
  ${langRowHTML()}<div class="set-row"><span class="set-lab">${Tx('Text size')}</span>${uiPick(/** @type {[number,string][]} */([[.92,Tx('Small')],
   [1,Tx('Normal')],[1.14,Tx('Large')],[1.28,Tx('Largest')]]).map(([v,n])=>({label:n,act:'setSetting',a1:'text',a2:v,
    pressed:Math.abs((st.text||1)-v)<.01})),Tx('Text size'),'set-wide')}</div>
  ${setRowHTML(Tx('Reduced motion'),!!st.motion,on=>({act:'setSetting',a1:'motion',a2:on}),
    Tx('Calms snow, shake and drifting art.'))}
  ${setRowHTML(Tx('Always run'),!!st.run,on=>({act:'setSetting',a1:'run',a2:on}),
    Tx('The party runs every way without a tap.'))}
  ${setRowHTML(Tx('Quick fights'),!!st.quick,on=>({act:'setSetting',a1:'quick',a2:on}),
    Tx('Fights and their messages go twice as fast.'))}
  ${setRowHTML(Tx('First-time guidance'),!(st.tutOff||(G&&G.tutDone)),on=>({act:'setTutSetting',a1:on}),
    Tx('First steps in the village, prompts on the first expedition.'))}
  ${setRowHTML(Tx('Narration'),st.narration!==false,on=>({act:'setSetting',a1:'narration',a2:on}),
    Tx('The italic story lines. Screen readers still hear them.'))}
  ${setRowHTML(Tx('Sound'),!muted,on=>({act:'setMutedSetting',a1:!on}))}
  ${muted?'':levelRowHTML('music',Tx('Music'))+levelRowHTML('sfx',Tx('Effects'))}
  ${fsAvailable()?`<div class="set-row"><span class="set-lab">${Tx('Fullscreen')}</span>
   ${fsBtn({},true)}
   <span class="small set-note">${Tx('{kbd}Hides the browser bars. The layout adapts to the display.',{kbd:kbd(`${
     Tx('Or press F.')} `,'')})}</span></div>`:''}
  <div class="set-row"><span class="set-lab">${Tx('Game version')} <b class="set-ver">${esc(gameVersion())}</b>${
    gameBuilt()?`<br><span class="small">${Tx('Released {when}',{when:gameBuilt()})}</span>`:''}</span>
   <span class="set-upd" aria-live="polite">${updateHTML()}</span></div>
 </div>
 ${uiPageFoot(Tx('Done'))}`,'showSettings'); }
/** How loud the music or the effects are (js/audio.js, soundLevel). */
function levelRowHTML(k,label){ const now=soundLevel(k);
 return `<div class="set-row"><span class="set-lab">${label}</span>${uiPick(
  /** @type {[number,string][]} */([[0,Tx('Off')],[.5,Tx('Quiet')],[1,Tx('Full')]]).map(([v,n])=>({
   label:n,act:'setSoundLevel',a1:k,a2:v,pressed:now===v})),label,'set-three')}</div>`; }
function setSoundLevel(k,v){ if(k!=='music'&&k!=='sfx')return; settings()[k]=+v; mixLevels(); setSetting(k,+v); }
/** The language choice in Settings: only once there is more than English to choose from. */
function langRowHTML(){ const all=Object.entries(LANGS); if(all.length<2)return '';
 return `<div class="set-row"><span class="set-lab">${Tx('Language')}</span>${
  uiPick(all.map(([k,n])=>({label:n,act:'setLang',a1:k,pressed:k===LANG,attrs:`lang="${k}"`})),Tx('Language'),'set-wide')}</div>`; }
function setSetting(k,v){ SFX.click(); settings()[k]=v; if(k==='motion')settings().motionSet=true; applySettings(); saveAside(); try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){}
 if(k==='text'){ if(UI.screen==='hub')render(); else if(EXP)hudFit(); } // the top bar picks its rows and its title's size by it
 showSettings(); }
function setTutSetting(on){ SFX.click(); settings().tutOff=!on;
 try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){}
 if(G){G.tutDone=!on; if(on)G.tut={}; saveAside();} if(!on)guideReset(); if(UI.screen==='hub')render(); showSettings(); }
function setMutedSetting(v){ applyMute(v); showSettings(); }
/* Gentle first-expedition guidance: contextual, once each, never blocking.
   Persisted additively in the save (G.tut / G.tutDone); legacy seen* flags
   count as already taught. Turn it off any time in Settings. */
/** `here` = about the place where the party stands: it goes when they walk on; 'pick' = about the skill in hand (guide).
 *  @param {string} key @param {string} text @param {boolean|'pick'} here */
function tut(key,text,here=false){ if(!G||G.tutDone||replaying()||settings().tutOff)return false;
 G.tut=G.tut||{};
 if(G.tut[key])return false;
 if(key==='combat'&&G.seenCombat)return false;
 if(key==='curio'&&G.seenCurio)return false;
 G.tut[key]=true; saveAside(); guide(text,here); return true; }
/** Help: where it all begins, the week, the controls. */
function helpStart(){ return [
   Tx('You are the reeve of a ruined village beneath the mountain, elected because nobody else raised a hand. Start with '
     +'<b>four heroes</b> on <b>The Mountain Road</b>. Follow signposts, bring back gold, crests and busts, and upgrade the '
     +'village. Reach new camps to '
     +'discover places and their quests: the Hollow Estate first, others further up the road. Each has a master, and beating one wins '
     +'a <b>seal</b>.'),
   Tx('<b class="gold">A week</b> passes with every expedition, and the builders finish one job in it: a new house, an upgrade, or a '
     +'worksite. Give them work before you march. '
     +'<b>A lit house</b> has something for you; in a dark one nothing waits now. Heroes earn XP from the fights they win, and more for '
     +'riding home from a camp or completing a quest (not after a Signal Flare or a retreat): raise their level on their '
     +'page in the Roster, their gear at the Blacksmith and their skills at the Guild Hall. A <b>worksite</b> outside the village '
     +'brings gold or supplies, or trains a hero, every week somebody works there. There is room for two of the three, and while one '
     +'stands you may also spend a week at home. Now and then <b>somebody waits</b> at the Notice Board, or by the gate fire, with a choice '
     +'for you: they are gone the next week.'),
   Tx('<b class="gold">Controls:</b> tap signposts or glowing doors to travel, and objects to investigate. {kbd} In a fight, choose a '
     +'skill{kbd2}, then tap a glowing target. {kbd3} With no skill chosen, tap any figure '
     +'to read about it. The preview shows damage, hit and crit chances before you commit. Tap during an '
     +'animation or a walk to hurry it along; Settings has Always run and Quick fights. The ⛶ button{kbd4} toggles '
     +'fullscreen where the browser allows it.',{kbd:kbd(Tx('←/→ walk, ↑/↓ choose a door or signpost, Enter travels, M opens the map.'),''),
       kbd2:kbd('(1–4)',' '),kbd3:kbd(Tx('←/→ change the target, Enter confirms the preview, and Esc cancels.'),''),kbd4:kbd('(F)',' ')})]; }
/** Help: camps, their pay, the ways home. */
function helpRoad(){ return [
   Tx('<b class="gold">Camps are your checkpoints.</b> From camp to camp lead <b>two ways</b> that cross: a '
     +'long calm one, which burns the lantern down, and a short one with foes, who hold the better spoils. A dotted turning costs '
     +'one crossroads more and ends at a stash or a lean-to. The map (M) shows as much of it as the lantern lights, and keeps what '
     +'you have seen. Rest by the fire once (it closes most wounds, eases stress and gives back a little light), use oil '
     +'and food, then ride home safely or press on. Now and then <b>somebody</b> stands by the road with an offer: light, a map, a path, a wager. '
     +'Take it or walk on. On the road you can eat only at a camp; in a place off it, hunger may take a ration between two rooms, '
     +'or HP and nerve if there is none. Now and then the way is <b>blocked</b>: one hero clears it with a shovel; by hand the whole party digs, which costs every hero '
     +'HP and nerve, and the lantern light. The pack holds {space} things in all, so choose what this expedition needs. '
     +'Your furthest camp is saved even if the expedition ends badly; the next expedition can '
     +'start there, at a lower camp, or from the village edge. The Road Gate recommends the furthest start that suits your party.',
     {space:TUNE.shop.packSpace}),
   Tx('<b class="gold">The road pays by the camp:</b> every camp you reach puts gold in the pack, and each one pays more than the '
     +'last, as do the fights and finds beyond it. The foes grow with it. One expedition climbs {runCamps} camps from where it starts; a camp '
     +'you have reached is a place to start from next time.',{runCamps:TUNE.exterior.runCamps}),
   Tx('<b class="gold">Getting home:</b> <b>Ride home</b> at any camp keeps everything you carry. A <b>Signal Flare</b> does the same '
     +'from a quiet crossroads away from the village edge, once any roadside encounter is finished. <b>Retreat</b> between fights '
     +'drops <b>{pct}% of carried gold</b> and adds {retreatStress} stress. If the party falls, on the road or '
     +'in any place off it, <b>everything carried is lost</b>. In a place off the road, retreat costs the same stress and '
     +'keeps your spoils, but forfeits the quest '
     +'reward.',{pct:Math.round((1-TUNE.exterior.retreatGoldKeep)*100),retreatStress:stressRoad(TUNE.expedition.retreatStress)})]; }
/** Help: ranks, shadows, fleeing, death. */
function helpFight(){ return [
   Tx('<b class="gold">Ranks matter.</b> Heroes and horrors stand in ranks 1 (front) to 4 (back). Skills only work from, and against, '
     +'certain ranks. Shuffles and pulls can ruin a formation — or save one; after the fight '
     +'the party goes back to the order you set out in. A hero starts with <b>three '
     +'skills</b>. From <b>Level {l4}</b> it carries four and you choose two of them on the hero’s page; at Level {l5} a <b>master '
     +'skill</b> joins the choice (once per fight). '
     +'A gold <b>2×</b> on a skill means two uses left in this fight; a number alone means rounds of rest. Skills that hit marked, '
     +'stunned, bleeding, blighted or badly hurt foes harder <b>glow</b> when such a foe is in reach.',{l4:skillLevel(3),l5:skillLevel(5)}),
   Tx('<b class="gold">Superiors</b> are foes a little stronger than their kind: bigger, often darker, name in amber. From Camp {from} on '
     +'one may stand among the others, more often the further you go. It casts its shadow more often; beat it and every hero gets back '
     +'{heal}% HP and loses {calm} stress.',{from:TUNE.superior.from,heal:Math.round(TUNE.superior.heal*100),calm:TUNE.superior.calm}),
   Tx('<b class="gold">Shadows</b> are warnings. Now and then a foe gives up its turn, the light sinks and its shadow falls: next round it '
     +'strikes with all it has. A red sign marks whom it means: a hammer for a heavy blow, claws for the hunt, an eye for dread, a hook '
     +'for being dragged. Stun or kill the foe to break the shadow. A guard or a taunt catches any of these blows but the heavy one: step '
     +'out of its way or block it. A foe that was stunned in time, whose blow was caught, or that you dragged or shoved, stands '
     +'<b class="gold">open</b> (a gold sign): the next hit on it is a sure critical. '
     +'Ordinary attacks come without a word, except in a boss’s room, where a small sign under every name says what comes next.'),
   Tx('In a fight, use <b>Flee</b>: {pct}% to escape, +{fleeStressOk} stress each on success; a failed attempt costs the turn and '
     +'+{fleeStressFail} stress. A successful flight '
     +'falls back to the last crossroads, or off the road to the room or clearing you came from, and drops {pct3}% of carried gold (at '
     +'least {fleeGoldMin}g) and {fleeTorch} light. The foes hold their ground: the way past them leads through a fight. They keep their '
     +'wounds but heal {pct2}% of their HP before you meet them again. A place held by foes counts as explored once they are beaten. '
     +'There is <b>no fleeing from a boss</b>, or from a prisoner’s keepers. A wiped '
     +'party ends the expedition, not the campaign — the stagecoach always brings more hopeful '
     +'fools.',{pct:Math.round(TUNE.combat.fleeChance*100),fleeStressOk:stressRoad(TUNE.combat.fleeStressOk),fleeStressFail:stressRoad(TUNE.combat.fleeStressFail),pct2:Math.round(TUNE.combat.fledHeal*100),pct3:Math.round(TUNE.exterior.fleeGoldDrop*100),fleeGoldMin:TUNE.exterior.fleeGoldMin,fleeTorch:TUNE.exterior.fleeTorch}),
   Tx('<b class="red">Death’s Door:</b> at 0 HP (from a blow or a heart attack) a hero teeters; any further hit may kill them. '
     +'<b>Death is permanent.</b> The graveyard keeps the names.')]; }
/** Help: stress. */
function helpNerve(){ return [
   Tx('<b class="gold">Stress</b> is a second HP bar (0–{max}). Dread skills, crits, dark fights and grim finds raise it; support '
     +'skills, Pass, victories and the camp fire ease it. At {resolve} a hero reaches their breaking point (once per expedition): '
     +'most gain an <span class="red">affliction</span> (weaker, and may refuse to act), a rare few a <span '
     +'class="tealc">virtue</span>. At {max2} the heart gives out: 0 HP and Death’s Door. Stress never falls by itself, not even in '
     +'a week at home: the Tavern takes '
     +'a little off and keeps the hero ready (once a week), the Abbey takes a lot but the hero rests until the next '
     +'week. Their prices rise with your furthest camp.',{max:TUNE.stress.max,resolve:TUNE.stress.resolve,max2:TUNE.stress.max})]; }
/** Help: the lantern. */
function helpLight(){ return [
   Tx('<b class="gold">Light</b> fades as the lantern burns down on the march, and the dark closes in. The lantern’s glass shows what '
     +'is left (four panes: Radiant, Bright, Dim, Flickering) and the top bar says what the light does right now. The light is what '
     +'you know. On the Mountain Road Radiant shows {far} crossroads ahead, Bright {near}. '
     +'Dim: only the next signpost, without your chances against the foes or what it pays, '
     +'+{x} stress per crossroads or room and +{roundStressLow} per fight round. Flickering: signposts show only foes, a find or a track, '
     +'a foe’s shadow not whom it means, +{x2} per crossroads or room. Pitch Black: nothing reads, no shadow warns you, will-o’-the-wisps '
     +'may lead you astray, +{x3} per crossroads or room. The darker it is, the more often something waits on the way: a '
     +'trap that hurts every hero, a blocked way, on the road an ambush or a find too; tap the lantern to see how often. '
     +'Below Bright nobody sees an ambush coming, and it finds your ranks mixed up. '
     +'Lantern oil restores {oilGain} and can be burned anywhere. '
     +'Resting by a camp fire adds {restTorchGain}, or brings the lantern up to {restTorchFloor} (still Dim); a lean-to gives no light.',
     {x:stressRoad(TUNE.torch.walkStress[2]),roundStressLow:stressRoad(TUNE.torch.roundStressLow),x2:stressRoad(TUNE.torch.walkStress[1]),x3:stressRoad(TUNE.torch.walkStress[0]),oilGain:TUNE.torch.oilGain,restTorchFloor:TUNE.exterior.restTorchFloor,restTorchGain:TUNE.exterior.restTorchGain,
      far:TUNE.exterior.paths.sight[4],near:TUNE.exterior.paths.sight[3]})]; }
/** How to Play, a chapter at a time: [the name on its button, its paragraphs]. @type {Record<string,[string,()=>string[]]>} */
const HELP={start:[Tx('Start'),helpStart],road:[Tx('Road'),helpRoad],fight:[Tx('Fights'),helpFight],
 nerve:[Tx('Stress'),helpNerve],light:[Tx('Light'),helpLight]};
function showHelp(ch='start'){ const at=HELP[ch]?ch:'start',was=$('#modal-root .help-ch'); SFX.click();
 modal(`<div class="help-ch" data-ch="${at}">${uiHead(Tx('How to play'))}
 ${uiPick(Object.keys(HELP).map(k=>({label:HELP[k][0],act:'showHelp',a1:k,pressed:k===at})),Tx('Chapters'),'help-pick')}
 ${HELP[at][1]().map(p=>`<p style="margin:12px 0">${p}</p>`).join('')}
 ${uiPageFoot(Tx('Understood'))}</div>`,'showHelp');
 if(was&&(/** @type {HTMLElement} */(was)).dataset.ch!==at)$('#modal-root .modal').scrollTop=0; }
/* The OS asks for reduced motion: we never switch it on silently (the flag is often set by accident),
   but ask once with a small card at boot. The answer counts as an explicit choice (motionSet). */
function maybeAskMotion(){ const st=settings();
 if(/[?&](fixture|smoke|compare)=/.test(location.search))return; // the dev harness drives its own boot
 if(st.motionSet||st.motionAsked||!window.matchMedia||!matchMedia('(prefers-reduced-motion: reduce)').matches||$('.motion-ask'))return;
 const el=document.createElement('div'); el.className='motion-ask'; el.setAttribute('role','dialog'); el.setAttribute('aria-label',
   Tx('Reduced motion'));
 el.innerHTML=`<p>${Tx('Your system asks for less motion. Calm the snow, screen shake and drifting art?')}</p>
  ${uiFoot([{label:Tx('Keep motion'),act:'answerMotion',a1:false},{label:Tx('Reduce motion'),act:'answerMotion',a1:true,tone:'primary'}])}`;
 document.body.appendChild(el); }
function answerMotion(on){ const st=settings(); st.motion=!!on; st.motionSet=true; st.motionAsked=true; applySettings(); saveAside();
 try{localStorage.setItem('hollow-estate-settings',JSON.stringify(st))}catch(e){}
 const el=$('.motion-ask'); if(el)el.remove(); toast(on?Tx('Reduced motion is on — change it any time in Settings.'):
   Tx('Motion kept — Settings can calm it any time.')); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({answerMotion, setMutedSetting, setSetting, setSoundLevel, setTutSetting, showExpeditionMenu, showHelp,
 showSettings});
