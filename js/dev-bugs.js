/* The Hollow Estate · js/dev-bugs.js
   Dev menu, bug reports: with the menu on, the bug button (or B) opens a small window, the game waits, and the remark is kept together
   with the exact state of the game (localStorage DEVB_KEY, never the save). "All bugs" lists them; Hand over saves a JSON file with
   the states and copies a text for a chat that names it; `npm run shot -- --bug=<file>#<n>` opens a state again (docs/DEV-HARNESS.md).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html (after js/dev-menu.js, before js/dev-stage.js, which builds the menu). */
'use strict';
const DEVB_KEY='hollow-dev-bugs';
/** The open window: the report captured when it opened, its element, where the focus was; list = "All bugs" is shown, draft = the words
    typed so far, ask = the Delete that waits for its second tap (a bug's id or 'all'), copy = text the browser would not copy. */
let DEVB=/** @type {{bug:DevBug,el:HTMLElement,focus:any,list:boolean,draft:string,ask:string,copy:string}|null} */(null);
/** @returns {DevBug[]} */
function devBugs(){ try{ const l=JSON.parse(localStorage.getItem(DEVB_KEY)||'[]'); return Array.isArray(l)?l:[]; }catch(e){ return []; } }
/** False = the browser has no room. */
function devBugsPut(l){ try{ localStorage.setItem(DEVB_KEY,JSON.stringify(l)); return true; }catch(e){ return false; } }
const devBugStamp=(d=new Date())=>{ const p=n=>String(n).padStart(2,'0');
 return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
/* ---------- what is kept ---------- */
/** The campaign as Continue would find it. In the middle of a turn, a walk or a deed that is the last safe point (as saveAside knows it):
 *  the stored save, not the half-done state in memory. A replay plays on copies: the stored save there too. */
function devBugCampaign(){ if(!G)return {save:null,safe:false};
 const mid=!!(replaying()||EXP&&!EXP.over&&(EXP.combat||scene().busy));
 if(mid)try{ const g=JSON.parse(localStorage.getItem(SAVE_KEY)||'null'); if(g&&(g.expedition||replaying()))return {save:g,safe:true}; }
  catch(e){}
 const g=JSON.parse(JSON.stringify(G)); g.expedition=EXP&&!EXP.over?serializeExp():null; return {save:g,safe:mid}; }
/** The page state of the windows (which hero, which tab, how far the map is scrolled), without what only lasts a moment. */
function devBugUI(){ const {vGrow,vJobT,vBox,vReturn,vWork,visitGo,pop,...ui}=UI; return JSON.parse(JSON.stringify(ui)); }
/** The window that is open, or null: kind = what opens it again ('' = none can), title and words as shown. */
function devBugWin(scr){ if(scr==='summary')return {kind:'',title:'Summary',text:devBugWords($('#summary')),scroll:0};
 const m=/** @type {HTMLElement|null} */($('#modal-root .modal')); if(!m)return null;
 const q=sel=>/** @type {HTMLElement} */(m.querySelector(sel)),v=q('.vmodal'),help=q('.help-ch'),h=q('h2');
 const kind=v?v.dataset.vh:help?'showHelp':m.querySelector('.set-list')?'showSettings'
  :m.querySelector('.expedition-menu')?'showExpeditionMenu':'';
 return {kind,...(help?{ch:help.dataset.ch}:{}),title:h?h.textContent.trim():'',text:devBugWords(m),scroll:Math.round(m.scrollTop)}; }
const devBugWords=el=>el?el.innerText.replace(/\s*\n\s*/g,' / ').trim().slice(0,600):'';
/** The road panel that is open ('mapOpen' ...), or null. */
function devBugPanel(){ if(UI.screen!=='expedition')return null; const s=scene();
 return ['mapOpen','lightOpen','lootOpen','retreatConfirm'].find(k=>s[k])||null; }
const DEVB_PANELS={mapOpen:'Map open',lightOpen:'Lantern open',lootOpen:'Bag open',retreatConfirm:'Retreat question'};
/** One line: where the player is and what is open there. */
function devBugWhere(scr,win,panel){ const road=(scr==='road'||scr==='estate')&&EXP;
 return [replaying()?'Replay of a fight':DEV_TITLES[scr]||devShort(missionLocation(mission())),
  road&&roomTitle(EXP.map.rooms[EXP.room]),scr==='combat'&&isExterior()&&'on the road',win&&win.title&&win.title+' window',
  win&&!win.title&&'a window',UI.screen==='hub'&&UI.vBoardOpen&&'Notice Board',UI.screen==='hub'&&UI.vBuild&&'Build mode',
  panel&&DEVB_PANELS[panel]].filter(Boolean).join(' · '); }
const devBugName=h=>`${h.name} (${CLASSES[h.cls].name} L${shownLevel(h)})`;
const devBugHero=(h,i)=>`${i+1}. ${devBugName(h)} ${Math.round(h.hp)}/${maxHp(h)} HP, stress ${Math.round(h.stress)}${
 h.affliction?', '+moodName(h.affliction):''}${h.virtue?', '+moodName(h.virtue):''}`;
/** A fighter as he stands now, not as the turn began. */
function devBugUnit(u,i){ const h=u.hero,some=o=>o&&Object.keys(o).length;
 const who=h?devBugName(h):ENEMIES[u.key].n+(u.sup?' (superior)':''),hp=u.dead?'DEAD':`${Math.round(u.hp)}/${u.maxHp} HP`;
 return [`${h?'H':'F'}${i+1}. ${who} ${hp}`,h&&`stress ${Math.round(h.stress)}`,h&&h.affliction&&moodName(h.affliction),
  u.dd&&"Death's Door",u.stun&&'stunned',u.mark&&'marked '+u.mark,some(u.dots)&&'dots '+JSON.stringify(u.dots),
  u.buffs.length&&'buffs '+JSON.stringify(u.buffs)].filter(Boolean).join(', '); }
function devBugFight(){ const C=EXP&&EXP.combat; if(!C)return [];
 const now=unitByUid(C.activeUid),sk=now&&now.hero&&C.selSkill!=null&&skillsOf(now)[C.selSkill];
 return [`Fight: round ${C.round}, ${C.phase==='player'?'waiting for the player':'animating'}${now?`, turn of ${now.name}`:''}${
   sk?`, skill chosen: ${sk.n}`:''}${C.roadAmbush?', road ambush':''}`,...C.heroes.map(devBugUnit),...C.enemies.map(devBugUnit),
  ...(C.omen?['Shadow of a big attack: '+JSON.stringify(omenSave(C))]:[])]; }
/** The campaign and the run, in words. */
function devBugFacts(){ if(!G)return [];
 const out=[`Campaign: week ${G.week}, ${G.gold} gold, ${G.crests} crests, ${G.busts} busts, ${G.roster.length} heroes, furthest camp ${
  G.path.best||0}, ${G.stats.expeditions} expeditions`];
 if(UI.screen==='expedition'&&EXP){ const pack=Object.entries(EXP.prov).filter(x=>x[1]).map(([k,n])=>`${k} ${n}`).join(', ');
  out.push(`Run: ${mission().n} (${EXP.missionId}), light ${Math.round(EXP.torch)}, room ${EXP.room} (${EXP.map.rooms[EXP.room].type})${
   isExterior()?`, depth ${EXP.depth||0}, camp ${EXP.camp||0}`:''}${EXP.roadLeg?`, on a leg (${EXP.roadLeg.eventKind})`:''}, carries ${
   EXP.gold} gold`,'Pack: '+(pack||'empty'));
  out.push(...(EXP.combat?devBugFight():partyHeroes().map(devBugHero))); }
 else if($('#modal-root .vembark'))
  out.push(`Road Gate: quest ${UI.mission}, party:`,...UI.party.map(heroById).filter(Boolean).map(devBugHero));
 return out; }
/** Everything about this moment but the words. @returns {DevBug} */
function devBugTake(){ const scr=replaying()?'replay':devScreen(),win=devBugWin(scr),panel=devBugPanel(),c=devBugCampaign();
 const C=EXP&&EXP.combat,when=gameBuilt();
 return {id:'b'+Date.now().toString(36)+FRI(0,46655).toString(36),at:devBugStamp(),text:'',screen:scr,where:devBugWhere(scr,win,panel),
  version:gameVersion()+(when?` (${when})`:''),safe:c.safe,lang:LANG,
  view:{w:innerWidth,h:innerHeight,dpr:devicePixelRatio,touch:matchMedia('(pointer:coarse)').matches},facts:devBugFacts(),
  state:{save:c.save,ui:devBugUI(),settings:{...settings(),muted},win,panel,skill:C&&C.selSkill!=null?C.selSkill:null}}; }
/* ---------- the window ---------- */
function devBugOpen(){ if(DEVB||!DEVM.on)return;
 const bug=devBugTake(),el=document.createElement('div'),focus=document.activeElement; el.id='dev-bug';
 if(replayMini())replayDrop(); // the small replay takes every press outside it: it would eat the spaces typed here
 DEVB={bug,el,focus,list:false,draft:'',ask:'',copy:''}; document.body.appendChild(el); stageHeld=true; devBugDraw(); }
const devBugBox=(title,body,foot)=>`<div class="modal" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1">${
 uiHead(title,{x:'devBugClose'})}${body}${foot?uiFoot(foot):''}</div>`;
function devBugForm(l){ return devBugBox('Report bug',`<p class="dev-info">${esc(DEVB.bug.where)}</p>
  <textarea class="dev-report" rows="4" aria-label="What is wrong?" placeholder="What is wrong?"></textarea>`,
 [{label:`All bugs · ${l.length}`,act:'devBugShowList',disabled:!l.length},{label:'Save',act:'devBugKeep',tone:'primary'}]); }
function devBugList(l){ const sure=(id,label)=>DEVB.ask===String(id)?'Sure?':label;
 const rows=l.map((b,i)=>`<div class="dev-bug-row"><span><b>${i+1}. ${esc(b.where)}</b>${esc(b.text)}</span>${
  uiBtn({label:sure(b.id,'Delete'),act:'devBugDel',a1:b.id,size:'chip',tone:'danger'})}</div>`).join('');
 return devBugBox(`All bugs · ${l.length}`,(rows||'<p class="dev-info">None left.</p>')
   +(DEVB.copy&&`<textarea class="dev-report" readonly rows="8">${esc(DEVB.copy)}</textarea>`),
  l.length&&[{label:sure('all','Delete all'),act:'devBugDel',a1:'all',tone:'danger'},
   {label:'Hand over',act:'devBugHand',tone:'primary'}]); }
function devBugDraw(){ const B=DEVB,l=devBugs(); B.el.innerHTML=B.list?devBugList(l):devBugForm(l);
 const box=B.el.querySelector('textarea'); if(!B.list){ box.value=B.draft; box.focus(); }
 else /** @type {HTMLElement} */(B.el.querySelector('.modal')).focus(); }
/** The cross and Esc. From the list back to a report already begun; else the window goes and the game runs on (force: always). */
function devBugClose(force){ if(!DEVB)return;
 if(!force&&DEVB.list&&DEVB.draft.trim()){ DEVB.list=false; DEVB.ask=''; devBugDraw(); return; }
 const f=DEVB.focus; DEVB.el.remove(); DEVB=null; stageHeld=false;
 // never back onto the dev buttons: Space in a fight would press the bug again
 if(f&&f.isConnected&&f!==document.body&&!f.closest('#dev-root'))f.focus({preventScroll:true}); }
function devBugKeep(){ if(!DEVB||DEVB.list)return; const box=DEVB.el.querySelector('textarea'),text=box.value.trim();
 if(!text){ box.focus(); return; }
 const l=[...devBugs(),{...DEVB.bug,text}];
 if(!devBugsPut(l)){ toast('DEV · no room: hand the bugs over, then delete them'); return; }
 devBugClose(true); devMenuMount(); toast(`DEV · bug ${l.length} kept`); }
/* ---------- all bugs ---------- */
function devBugShowList(){ if(!DEVB)return; DEVB.draft=DEVB.el.querySelector('textarea').value; DEVB.list=true; devBugDraw(); }
/** The first tap asks (the button says "Sure?"), the second deletes. No window of the game is touched. */
function devBugDel(id){ if(!DEVB)return; const key=String(id);
 if(DEVB.ask!==key){ DEVB.ask=key; devBugDraw(); return; }
 devBugsPut(key==='all'?[]:devBugs().filter(b=>b.id!==key)); DEVB.ask=''; devBugDraw(); devMenuMount(); }
/** One block per bug, for a chat. file: where their states are. */
function devBugText(file,l=devBugs()){ const block=(b,i)=>{ const v=b.view,st=b.state.settings;
  return [`Bug ${i+1} · ${b.at} · version ${b.version}`,`"${b.text}"`,`Screen: ${b.where}`,
   `View: ${v.w}×${v.h} ${v.w<v.h?'portrait':'landscape'}${v.touch?', touch':''}, text ×${st.text||1}, motion ${
    st.motion?'reduced':'on'}, narration ${st.narration===false?'off':'on'}, language ${b.lang}`,
   ...(b.safe?['Saved state: the last safe point (in a fight, the start of that turn); the lines below are the moment itself.']:[]),
   ...b.facts,...(b.state.win?['Window says: '+b.state.win.text]:[])].join('\n'); };
 return [`The Hollow Estate: ${l.length} bugs. States: ${file} (in Downloads). Open bug n: npm run shot -- --bug=<path>#<n>`,
  ...l.map(block)].join('\n\n'); }
/** Hand over: the file with the states is saved and the text that names it is copied (shown, where the browser forbids that). */
function devBugHand(){ const l=devBugs(),a=document.createElement('a'),d=new Date();
 const file=`hollow-bugs-${devBugStamp(d).replace(/[: ]/g,'-')}-${String(d.getSeconds()).padStart(2,'0')}.json`,text=devBugText(file,l);
 const byHand=()=>{ if(DEVB){ DEVB.copy=text; devBugDraw(); } toast(`DEV · ${file} is in your downloads; copy the text yourself`); };
 const done=()=>toast(`DEV · ${file} is in your downloads, the text is copied: paste it into the chat`);
 if(navigator.clipboard)navigator.clipboard.writeText(text).then(done,byHand); else byHand();
 a.href=URL.createObjectURL(new Blob([JSON.stringify({kind:'hollow-bugs',v:1,bugs:l},null,1)],{type:'application/json'}));
 a.download=file; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }
const devBugButton=()=>{ const n=devBugs().length;
 return uiBtn({label:barIcon('bug')+(n?`<b>${n}</b>`:''),act:'devBugOpen',size:'bar',round:true,id:'dev-bug-btn',
  aria:'Report a bug',title:'Report a bug (B)'}); };
/* ---------- a bug opened again ---------- */
/** The window of a bug, opened again where the game can do it (a question or a story card cannot: its words are in the report). */
function devBugReopen(w){ if(!w||!w.kind||$('#modal-root [data-vh="victory"],#modal-root [data-vh="seal"]'))return;
 const k=w.kind,hub=UI.screen==='hub',open={showSettings,showExpeditionMenu,showHelp:()=>showHelp(w.ch),
  roster:()=>villageRoster(true),embark:embarkModal,visit:()=>visitNow()&&visitModal(),archive:archiveDialog,
  site:()=>villageSiteId()&&villageJobPage(villageSiteId())};
 if(open[k])open[k](); else if(k.startsWith('ws:'))worksModal(k.slice(3)); else if(hub&&vBuildOf(k))villageModal(k);
 const m=$('#modal-root .modal'); if(m)m.scrollTop=w.scroll||0; }
/** Stand where a bug was reported: its campaign becomes this browser's save, the game does what Continue does, then what was open comes
 *  back. It overwrites the campaign of this browser, so only the dev harness (a throwaway profile) and the tests call it.
 *  @param {DevBug} n */
async function devBugShow(n){ const S=JSON.parse(JSON.stringify(n.state));
 const until=async ok=>{ for(let i=0;i<300&&!ok();i++)await new Promise(r=>setTimeout(r,50)); };
 devBugClose(true); closeModal(); stageCut(); resetSceneAfterRun(); G=null; EXP=null; UI.screen='title';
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
 devBugReopen(S.win); }
/* While the window is open every key is its own (the game below must not hear them); otherwise B opens it. */
window.addEventListener('keydown',e=>{ const t=/** @type {HTMLElement} */(e.target);
 if(DEVB){ e.stopImmediatePropagation();
  if(e.key==='Escape'){ e.preventDefault(); devBugClose(); }
  else if(e.key==='Enter'&&!e.shiftKey&&t.tagName==='TEXTAREA'&&!DEVB.list){ e.preventDefault(); devBugKeep(); }
  return; }
 if(!DEVM.on||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.key.toLowerCase()!=='b')return;
 if(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||''))return;
 e.preventDefault(); devBugOpen(); },true);
registerFns({devBugOpen,devBugClose,devBugKeep,devBugShowList,devBugDel,devBugHand});
