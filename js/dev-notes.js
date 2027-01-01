/* The Hollow Estate · js/dev-notes.js
   Dev menu, notes: with the menu on, the Note button (or N) opens a small window, the game waits, and the remark is kept together with
   the exact state of the game (localStorage DEVN_KEY, never the save). The list is in the Tools tab: Copy all = text for a chat,
   Save as file = JSON with the states, which `npm run shot -- --note=<file>#<n>` opens again (docs/DEV-HARNESS.md).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html (after js/dev-menu.js, before js/dev-stage.js, which builds the menu). */
'use strict';
const DEVN_KEY='hollow-dev-notes';
/** The window being written in: what was captured when it opened, its element, where the focus was. */
let DEVN=/** @type {{note:DevNote,el:HTMLElement,focus:any}|null} */(null);
/** @returns {DevNote[]} */
function devNotes(){ try{ const l=JSON.parse(localStorage.getItem(DEVN_KEY)||'[]'); return Array.isArray(l)?l:[]; }catch(e){ return []; } }
/** False = the browser has no room. */
function devNotesPut(l){ try{ localStorage.setItem(DEVN_KEY,JSON.stringify(l)); return true; }catch(e){ return false; } }
const devNoteStamp=(d=new Date())=>{ const p=n=>String(n).padStart(2,'0');
 return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
/* ---------- what is kept ---------- */
/** The campaign as Continue would find it. In the middle of a turn, a walk or a deed that is the last safe point (as saveAside knows it):
 *  the stored save, not the half-done state in memory. A replay plays on copies: the stored save there too. */
function devNoteCampaign(){ if(!G)return {save:null,safe:false};
 const mid=!!(replaying()||EXP&&!EXP.over&&(EXP.combat||scene().busy));
 if(mid)try{ const g=JSON.parse(localStorage.getItem(SAVE_KEY)||'null'); if(g&&(g.expedition||replaying()))return {save:g,safe:true}; }
  catch(e){}
 const g=JSON.parse(JSON.stringify(G)); g.expedition=EXP&&!EXP.over?serializeExp():null; return {save:g,safe:mid}; }
/** The page state of the windows (which hero, which tab, how far the map is scrolled), without what only lasts a moment. */
function devNoteUI(){ const {vGrow,vJobT,vBox,vReturn,vWork,visitGo,pop,...ui}=UI; return JSON.parse(JSON.stringify(ui)); }
/** The window that is open, or null: kind = what opens it again ('' = none can), title and words as shown. */
function devNoteWin(scr){ if(scr==='summary')return {kind:'',title:'Summary',text:devNoteWords($('#summary')),scroll:0};
 const m=/** @type {HTMLElement|null} */($('#modal-root .modal')); if(!m)return null;
 const q=sel=>/** @type {HTMLElement} */(m.querySelector(sel)),v=q('.vmodal'),help=q('.help-ch'),h=q('h2');
 const kind=v?v.dataset.vh:help?'showHelp':m.querySelector('.set-list')?'showSettings'
  :m.querySelector('.expedition-menu')?'showExpeditionMenu':'';
 return {kind,...(help?{ch:help.dataset.ch}:{}),title:h?h.textContent.trim():'',text:devNoteWords(m),scroll:Math.round(m.scrollTop)}; }
const devNoteWords=el=>el?el.innerText.replace(/\s*\n\s*/g,' / ').trim().slice(0,600):'';
/** The road panel that is open ('mapOpen' ...), or null. */
function devNotePanel(){ if(UI.screen!=='expedition')return null; const s=scene();
 return ['mapOpen','lightOpen','lootOpen','retreatConfirm'].find(k=>s[k])||null; }
const DEVN_PANELS={mapOpen:'Map open',lightOpen:'Lantern open',lootOpen:'Bag open',retreatConfirm:'Retreat question'};
/** One line: where the player is and what is open there. */
function devNoteWhere(scr,win,panel){ const road=(scr==='road'||scr==='estate')&&EXP;
 return [replaying()?'Replay of a fight':DEV_TITLES[scr]||devShort(missionLocation(mission())),
  road&&roomTitle(EXP.map.rooms[EXP.room]),scr==='combat'&&isExterior()&&'on the road',win&&win.title&&win.title+' window',
  win&&!win.title&&'a window',UI.screen==='hub'&&UI.vBoardOpen&&'Notice Board',UI.screen==='hub'&&UI.vBuild&&'Build mode',
  panel&&DEVN_PANELS[panel]].filter(Boolean).join(' · '); }
const devNoteName=h=>`${h.name} (${CLASSES[h.cls].name} L${shownLevel(h)})`;
const devNoteHero=(h,i)=>`${i+1}. ${devNoteName(h)} ${Math.round(h.hp)}/${maxHp(h)} HP, stress ${Math.round(h.stress)}${
 h.affliction?', '+moodName(h.affliction):''}${h.virtue?', '+moodName(h.virtue):''}`;
/** A fighter as he stands now, not as the turn began. */
function devNoteUnit(u,i){ const h=u.hero,some=o=>o&&Object.keys(o).length;
 const who=h?devNoteName(h):ENEMIES[u.key].n+(u.sup?' (superior)':''),hp=u.dead?'DEAD':`${Math.round(u.hp)}/${u.maxHp} HP`;
 return [`${h?'H':'F'}${i+1}. ${who} ${hp}`,h&&`stress ${Math.round(h.stress)}`,h&&h.affliction&&moodName(h.affliction),
  u.dd&&"Death's Door",u.stun&&'stunned',u.mark&&'marked '+u.mark,some(u.dots)&&'dots '+JSON.stringify(u.dots),
  u.buffs.length&&'buffs '+JSON.stringify(u.buffs)].filter(Boolean).join(', '); }
function devNoteFight(){ const C=EXP&&EXP.combat; if(!C)return [];
 const now=unitByUid(C.activeUid),sk=now&&now.hero&&C.selSkill!=null&&skillsOf(now)[C.selSkill];
 return [`Fight: round ${C.round}, ${C.phase==='player'?'waiting for the player':'animating'}${now?`, turn of ${now.name}`:''}${
   sk?`, skill chosen: ${sk.n}`:''}${C.roadAmbush?', road ambush':''}`,...C.heroes.map(devNoteUnit),...C.enemies.map(devNoteUnit),
  ...(C.omen?['Shadow of a big attack: '+JSON.stringify(omenSave(C))]:[])]; }
/** The campaign and the run, in words. */
function devNoteFacts(){ if(!G)return [];
 const out=[`Campaign: week ${G.week}, ${G.gold} gold, ${G.crests} crests, ${G.busts} busts, ${G.roster.length} heroes, furthest camp ${
  G.path.best||0}, ${G.stats.expeditions} expeditions`];
 if(UI.screen==='expedition'&&EXP){ const pack=Object.entries(EXP.prov).filter(x=>x[1]).map(([k,n])=>`${k} ${n}`).join(', ');
  out.push(`Run: ${mission().n} (${EXP.missionId}), light ${Math.round(EXP.torch)}, room ${EXP.room} (${EXP.map.rooms[EXP.room].type})${
   isExterior()?`, depth ${EXP.depth||0}, camp ${EXP.camp||0}`:''}${EXP.roadLeg?`, on a leg (${EXP.roadLeg.eventKind})`:''}, carries ${
   EXP.gold} gold`,'Pack: '+(pack||'empty'));
  out.push(...(EXP.combat?devNoteFight():partyHeroes().map(devNoteHero))); }
 else if($('#modal-root .vembark'))
  out.push(`Road Gate: quest ${UI.mission}, party:`,...UI.party.map(heroById).filter(Boolean).map(devNoteHero));
 return out; }
/** Everything about this moment but the words. @returns {DevNote} */
function devNoteTake(){ const scr=replaying()?'replay':devScreen(),win=devNoteWin(scr),panel=devNotePanel(),c=devNoteCampaign();
 const C=EXP&&EXP.combat,when=gameBuilt();
 return {id:'n'+Date.now().toString(36),at:devNoteStamp(),text:'',screen:scr,where:devNoteWhere(scr,win,panel),
  version:gameVersion()+(when?` (${when})`:''),safe:c.safe,lang:LANG,
  view:{w:innerWidth,h:innerHeight,dpr:devicePixelRatio,touch:matchMedia('(pointer:coarse)').matches},facts:devNoteFacts(),
  state:{save:c.save,ui:devNoteUI(),settings:{...settings(),muted},win,panel,skill:C&&C.selSkill!=null?C.selSkill:null}}; }
/* ---------- the window ---------- */
function devNoteOpen(){ if(DEVN||!DEVM.on)return;
 const note=devNoteTake(),el=document.createElement('div'),focus=document.activeElement; el.id='dev-note';
 if(replayMini())replayDrop(); // the small replay takes every press outside it: it would eat the spaces typed here
 el.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-label="Note">${uiHead('Note',{x:'devNoteClose'})}
  <p class="dev-info">${esc(note.where)}</p>
  <textarea class="dev-report" rows="4" aria-label="What did you notice?" placeholder="What did you notice?"></textarea>
  ${uiFoot([{label:'Cancel',act:'devNoteClose'},{label:'Save',act:'devNoteKeep',tone:'primary'}])}</div>`;
 DEVN={note,el,focus}; document.body.appendChild(el); stageHeld=true; el.querySelector('textarea').focus(); }
/** The window goes and the game runs on. */
function devNoteClose(){ if(!DEVN)return; const f=DEVN.focus; DEVN.el.remove(); DEVN=null; stageHeld=false;
 // never back onto the dev buttons: Space in a fight would press Note again
 if(f&&f.isConnected&&f!==document.body&&!f.closest('#dev-root'))f.focus({preventScroll:true}); }
function devNoteKeep(){ if(!DEVN)return; const box=DEVN.el.querySelector('textarea'),text=box.value.trim();
 if(!text){ box.focus(); return; }
 const l=[...devNotes(),{...DEVN.note,text}];
 if(!devNotesPut(l)){ toast('DEV · no room: save the notes as a file, then delete them'); return; }
 devNoteClose(); devMenuMount(); toast(`DEV · note ${l.length} kept`); }
/* ---------- the list ---------- */
const devNoteButton=()=>{ const n=devNotes().length;
 return uiBtn({label:n?`Note · ${n}`:'Note',act:'devNoteOpen',size:'bar',round:true,id:'dev-note-btn',title:'Write a note (N)'}); };
function devNotesHTML(){ const l=devNotes();
 const rows=l.map((n,i)=>`<div class="dev-note-row"><span><b>${i+1}. ${esc(n.where)}</b>${esc(n.text)}</span>${
  uiBtn({label:'Delete',act:'devNoteDel',a1:n.id,size:'chip',tone:'danger'})}</div>`).join('');
 return devPart(`Notes · ${l.length}`,l.length?`${rows}<div class="dev-row">${devChip('Copy all','notesCopy')}${
   devChip('Save as file','notesFile')}${devChip('Delete all','notesClear')}</div>`
  :'<p class="dev-info">None yet. The Note button (N) keeps a remark with the state of the game.</p>'); }
function devNoteDel(id){ const l=devNotes(),i=l.findIndex(n=>n.id===id); if(i<0)return;
 confirmModal(`DEV: delete note ${i+1}?`,()=>{ devNotesPut(l.filter(n=>n.id!==id)); closeModal(); devMenuMount(); },'Delete it'); }
function devNotesClear(){ confirmModal(`DEV: delete all ${devNotes().length} notes?`,()=>{
 localStorage.removeItem(DEVN_KEY); closeModal(); devMenuMount(); },'Delete them'); }
/** One block per note, for a chat. */
function devNotesText(l=devNotes()){ const block=(n,i)=>{ const v=n.view,st=n.state.settings;
  return [`Note ${i+1} · ${n.at} · version ${n.version}`,`"${n.text}"`,`Screen: ${n.where}`,
   `View: ${v.w}×${v.h} ${v.w<v.h?'portrait':'landscape'}${v.touch?', touch':''}, text ×${st.text||1}, motion ${
    st.motion?'reduced':'on'}, narration ${st.narration===false?'off':'on'}, language ${n.lang}`,
   ...(n.safe?['Saved state: the last safe point (in a fight, the start of that turn); the lines below are the moment itself.']:[]),
   ...n.facts,...(n.state.win?['Window says: '+n.state.win.text]:[])].join('\n'); };
 return [`The Hollow Estate: ${l.length} notes. With the saved file, note n opens again: npm run shot -- --note=<file>#<n>`,
  ...l.map(block)].join('\n\n'); }
function devNotesFile(){ const a=document.createElement('a'),file=`hollow-notes-${devNoteStamp().replace(/[: ]/g,'-')}.json`;
 a.href=URL.createObjectURL(new Blob([JSON.stringify({kind:'hollow-notes',v:1,notes:devNotes()},null,1)],{type:'application/json'}));
 a.download=file; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); toast('DEV · saved to your downloads: '+file); }
/* ---------- a note opened again ---------- */
/** The window of a note, opened again where the game can do it (a question or a story card cannot: its words are in the note). */
function devNoteReopen(w){ if(!w||!w.kind||$('#modal-root [data-vh="victory"],#modal-root [data-vh="seal"]'))return;
 const k=w.kind,hub=UI.screen==='hub',open={showSettings,showExpeditionMenu,showHelp:()=>showHelp(w.ch),
  roster:()=>villageRoster(true),embark:embarkModal,visit:()=>visitNow()&&visitModal(),archive:archiveDialog,
  site:()=>villageSiteId()&&villageJobPage(villageSiteId())};
 if(open[k])open[k](); else if(k.startsWith('ws:'))worksModal(k.slice(3)); else if(hub&&vBuildOf(k))villageModal(k);
 const m=$('#modal-root .modal'); if(m)m.scrollTop=w.scroll||0; }
/** Stand where a note was taken: its campaign becomes this browser's save, the game does what Continue does, then what was open comes
 *  back. It overwrites the campaign of this browser, so only the dev harness (a throwaway profile) and the tests call it.
 *  @param {DevNote} n */
async function devNoteShow(n){ const S=JSON.parse(JSON.stringify(n.state));
 const until=async ok=>{ for(let i=0;i<300&&!ok();i++)await new Promise(r=>setTimeout(r,50)); };
 devNoteClose(); closeModal(); stageCut(); resetSceneAfterRun(); G=null; EXP=null; UI.screen='title';
 window._set=S.settings; muted=!!S.settings.muted; localStorage.setItem('hollow-estate-settings',JSON.stringify(S.settings));
 applySettings();
 if(!S.save){ render(); return; }
 localStorage.removeItem(SAVE_KEY+'-backup'); localStorage.setItem(SAVE_KEY,JSON.stringify(S.save));
 if(n.screen==='title'){ render(); return; }
 Object.assign(UI,S.ui,{screen:'title'}); continueGame();
 await until(()=>G&&(EXP?!scene().busy&&(!EXP.combat||EXP.combat.phase==='player'):!!$('#vworld')));
 if(EXP){ msgReset(); const C=EXP.combat; if(!C)scene().enterT=1; else if(S.skill!=null&&C.selSkill!==S.skill)selectSkill(S.skill);
  if(S.panel)scene()[S.panel]=true; updateHUD(); }
 else if(n.screen==='embark')embarkModal();
 devNoteReopen(S.win); }
Object.assign(DEV_ACTS,{notesCopy:()=>devCopy('Notes',devNotesText(),'DEV · notes copied, paste them into the chat'),
 notesFile:devNotesFile,notesClear:devNotesClear});
/* While the window is open every key is its own (the game below must not hear them); otherwise N opens it. */
window.addEventListener('keydown',e=>{ const t=/** @type {HTMLElement} */(e.target);
 if(DEVN){ e.stopImmediatePropagation();
  if(e.key==='Escape'){ e.preventDefault(); devNoteClose(); }
  else if(e.key==='Enter'&&!e.shiftKey&&t.tagName==='TEXTAREA'){ e.preventDefault(); devNoteKeep(); }
  return; }
 if(!DEVM.on||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.key.toLowerCase()!=='n')return;
 if(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||''))return;
 e.preventDefault(); devNoteOpen(); },true);
registerFns({devNoteOpen,devNoteClose,devNoteKeep,devNoteDel});
