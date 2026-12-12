/* The Hollow Estate — Ještěd · js/ui.js
   Snow overlay, shared DOM UI: topbar, hero cards, modals, settings, help, fullscreen.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== SNOW ============================== */
(function(){ const cv=$('#snow'),ctx=cv.getContext('2d'); let W=0,H=0,flakes=[];
 function size(){W=cv.width=innerWidth;H=cv.height=innerHeight;
  // phones: half the flakes
  flakes=Array.from({length:Math.min(130,W/9)*(W<560?.5:1)},()=>({x:Math.random()*W,y:Math.random()*H,r:R(.8,2.6),s:R(.25,.95),ph:R(0,6.28)}));}
 size(); addEventListener('resize',size);
 (function tick(t){ // the game shell covers this canvas in the manor: don't
  // burn GPU on an invisible full-screen layer while the dungeon renders
  if(UI.screen==='expedition'){ if(cv._dirty){ctx.clearRect(0,0,W,H);cv._dirty=false;}
   requestAnimationFrame(tick);return; }
  cv._dirty=true; ctx.clearRect(0,0,W,H); if(document.body.classList.contains('reduce-motion')){requestAnimationFrame(tick);return;} ctx.fillStyle='rgba(230,240,255,.75)';
  for(const f of flakes){ f.y+=f.s; f.x+=Math.sin(t/1400+f.ph)*.35; if(f.y>H+4){f.y=-4;f.x=Math.random()*W}
   ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.28);ctx.fill(); }
  requestAnimationFrame(tick); })(0); })();

/* ============================== SHARED UI ============================== */
/* Fullscreen is a view setting only — never written to the save.
   Real fullscreen is requested on the whole page (documentElement),
   never on the game shell alone: a shell-only top layer also hides the
   modal root and toast that live outside it.
   In the Muse app on Android, element fullscreen engages in the DOM
   yet presents as a solid black rectangle — host chrome stays visible,
   the game viewport goes black, and no JS-visible size looks wrong, so
   health cannot be verified from inside. The previous gate trusted
   "top-level" (window.self===window.top) as proof of a regular
   browser; the app webview presents top-level too, so the gate let
   real fullscreen through on the phone and black-screened it. Twice.
   So the default is now the SAFE path: the button maximizes within
   the view (body.maximized compacts the chrome, the stage gains the
   height) unless the context is CLEARLY a desktop browser — top-level,
   fine pointer with hover, no touch at all, desktop user agent. Any
   doubt (touch, Android/iOS UA, embed, standalone webview) means
   maximize and the Fullscreen API is never called. A black screen is
   worse than no fullscreen. */
let fsMaximized=false,fsPending=false,fsRealFailed=false,_fsToastT=0,_fsHealthT=[];
function fsElement(){ return document.fullscreenElement||document.webkitFullscreenElement||null; }
function fsSupported(){ const el=document.documentElement;
 return !!((document.fullscreenEnabled||document.webkitFullscreenEnabled)&&(el.requestFullscreen||el.webkitRequestFullscreen)); }
function fsEmbedded(){ try{ return window.self!==window.top; }catch(e){ return true; } }
/* Real fullscreen is opt-in for clearly-desktop contexts only. Every
   signal that smells of a phone, tablet, touch laptop or in-app
   webview routes to maximize, where the Fullscreen API is never
   touched and therefore cannot black-screen anything. */
function fsClearlyDesktop(){
 try{
  if(fsEmbedded())return false;                       // any embed: host may not present it
  const ua=navigator.userAgent||'';
  if(/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua))return false;
  if(matchMedia('(pointer:coarse)').matches)return false;
  if(!matchMedia('(pointer:fine)').matches)return false;
  if(!matchMedia('(hover:hover)').matches)return false;
  if('ontouchstart' in window)return false;
  if((navigator.maxTouchPoints||0)>0)return false;
  if(matchMedia('(display-mode: standalone)').matches||
     matchMedia('(display-mode: fullscreen)').matches)return false; // installed/webview shell
  return true;
 }catch(e){ return false; } }
function fsUseMaximize(){
 if(fsRealFailed||!fsSupported())return true;
 return !fsClearlyDesktop(); }
function fsOn(){ return !!fsElement()||fsMaximized; }
function fsBtn(cls,text){ const on=fsOn(),max=fsUseMaximize()&&!fsElement();
 const label=max?(on?'Exit maximize':'Maximize'):(on?'Exit fullscreen':'Enter fullscreen');
 const title=max?(on?'Exit maximize (F)':'Maximize within this view (F) — true fullscreen needs a regular browser')
  :(on?'Exit fullscreen (F)':'Fullscreen (F)');
 return `<button class="${cls} fs-btn" data-fs-text="${text?1:0}" data-act="toggleFullscreen" aria-pressed="${on}" aria-label="${label}" title="${title}">${text?(max?(on?'Exit Maximize':'Maximize'):(on?'Exit Fullscreen':'Fullscreen')):'⛶'}</button>`; }
function syncFsButtons(){ const on=fsOn(),max=fsUseMaximize()&&!fsElement();
 $$('.fs-btn').forEach(b=>{ b.setAttribute('aria-pressed',String(on));
  b.setAttribute('aria-label',max?(on?'Exit maximize':'Maximize'):(on?'Exit fullscreen':'Enter fullscreen'));
  b.title=max?(on?'Exit maximize (F)':'Maximize within this view (F) — true fullscreen needs a regular browser')
   :(on?'Exit fullscreen (F)':'Fullscreen (F)');
  b.disabled=false;
  b.textContent=b.dataset.fsText==='1'?(max?(on?'Exit Maximize':'Maximize'):(on?'Exit Fullscreen':'Fullscreen')):'⛶'; }); }
function fsToast(msg){ let el=$('#fs-toast');
 if(!el){ el=document.createElement('div'); el.id='fs-toast'; document.body.appendChild(el); }
 el.textContent=msg; el.classList.add('show');
 clearTimeout(_fsToastT); _fsToastT=setTimeout(()=>el.classList.remove('show'),3200); }
function fsRelayout(){ try{ _layoutKey=''; }catch(e){}
 try{ if(UI.screen==='expedition'&&EXP)startLoop(); }catch(e){} }
/* No orientation locking anywhere: the game plays in both orientations
   and forcing landscape from inside a webview is another way to end up
   staring at a black rectangle. */
let _maxWatchT=[];
function setMaximized(on,quiet){ fsMaximized=on;
 document.body.classList.toggle('maximized',on);
 syncFsButtons(); fsRelayout();
 if(on&&!quiet)fsToast('Maximized within this view — true fullscreen needs a regular browser.');
 // watchdog: maximize is pure CSS + re-layout, but if the stage or the
 // canvas backing size is somehow invalid after the toggle, revert
 // rather than sit on a collapsed/black stage
 _maxWatchT.forEach(clearTimeout); _maxWatchT=[];
 if(on)[160,520].forEach((ms,i)=>_maxWatchT.push(setTimeout(()=>{
  if(!fsMaximized)return;
  const cv=$('#game');
  const backingBad=cv&&(cv.width<120||cv.height<120);
  if(fsViewportSane()&&!backingBad){ fsRelayout(); return; }
  if(i===0)return; // give a slow webview one more beat to settle
  fsMaximized=false; document.body.classList.remove('maximized');
  syncFsButtons(); fsRelayout();
  fsToast('Maximize did not take here, so the game stayed as it was.');
 },ms))); }
function exitFs(){ try{ const p=document.exitFullscreen?document.exitFullscreen()
   :(document.webkitExitFullscreen&&document.webkitExitFullscreen());
  if(p&&p.catch)p.catch(()=>{}); }catch(e){} }
function fsViewportSane(){ const w=innerWidth,h=innerHeight;
 if(!(w>=200&&h>=200&&w<=12000&&h<=12000))return false;
 const shell=document.querySelector('.game-shell');
 if(shell){ const r=shell.getBoundingClientRect();
  if(!(r.width>=200&&r.height>=200))return false; }
 const cv=document.querySelector('#game');
 if(cv&&!(cv.clientWidth>=200&&cv.clientHeight>=200))return false;
 return true; }
function fsBailToMaximize(msg){ fsRealFailed=true; exitFs(); setMaximized(true,true); fsToast(msg); }
function fsHealthCheck(){ _fsHealthT.forEach(clearTimeout); _fsHealthT=[];
 [350,900].forEach(ms=>_fsHealthT.push(setTimeout(()=>{
  if(!fsElement())return;
  if(fsViewportSane()){ fsRelayout(); return; }
  // fullscreen engaged but the stage collapsed: recover, never black
  fsBailToMaximize('Fullscreen collapsed the stage here, so the game maximized within this view instead.');
 },ms))); }
function toggleFullscreen(){
 if(fsPending)return; // rapid double-tap mid-transition: ignore
 if(fsMaximized){ SFX.click(); setMaximized(false);
  if(fsElement())exitFs(); return; }
 if(fsElement()){ SFX.click(); exitFs(); return; }
 if(fsUseMaximize()){ SFX.click(); setMaximized(true); return; }
 // Real fullscreen, requested synchronously inside the tap handler so
 // the user-gesture requirement is met; the click sound follows.
 fsPending=true;
 const target=document.documentElement;
 let settled=false;
 const ok=()=>{ if(settled)return; settled=true; fsPending=false;
  SFX.click(); syncFsButtons(); fsHealthCheck(); };
 const fail=()=>{ if(settled)return; settled=true; fsPending=false;
  fsBailToMaximize('Fullscreen was declined here, so the game maximized within this view instead.'); };
 // a webview that never settles the request must not wedge the button
 setTimeout(()=>{ if(fsPending&&!settled){ if(fsElement())ok(); else fail(); } },1600);
 try{
  let req;
  if(target.requestFullscreen){
   try{ req=target.requestFullscreen({navigationUI:'hide'}); }
   catch(e){ req=target.requestFullscreen(); }
  }else if(target.webkitRequestFullscreen){ target.webkitRequestFullscreen(); }
  else{ fail(); return; }
  if(req&&req.then)req.then(ok,()=>{
   // some webviews reject the options bag but accept a plain request,
   // still inside the transient-activation window
   let r2; try{ r2=target.requestFullscreen(); }catch(e){ fail(); return; }
   if(r2&&r2.then)r2.then(ok,fail); else ok(); });
  else ok();
 }catch(e){ fail(); } }
function onFsChange(){ syncFsButtons(); fsRelayout();
 if(fsElement())fsHealthCheck(); }
document.addEventListener('fullscreenchange',onFsChange);
document.addEventListener('webkitfullscreenchange',onFsChange);
document.addEventListener('keydown',e=>{
 if((e.key==='f'||e.key==='F')&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
  const t=e.target; if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
  toggleFullscreen(); } });
/* Spend feedback. popRes() flags resources that just changed so the next
   topbar() paints a one-shot pop on them; toast() is a short polite
   status line (aria-live) that never takes focus. */
function popRes(...keys){ UI.pop=UI.pop||{}; keys.forEach(k=>UI.pop[k]=1); }
let _toastT=0;
function toast(msg){ let el=$('#toast');
 if(!el){ el=document.createElement('div'); el.id='toast'; el.className='toast';
  el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); document.body.appendChild(el); }
 el.classList.remove('show'); el.textContent=msg;
 void el.offsetWidth; el.classList.add('show');
 clearTimeout(_toastT); _toastT=setTimeout(()=>el.classList.remove('show'),2200); }
/* Visible reason under a disabled spend button (touch has no tooltips). */
function needText(msg,cls=''){ return msg?`<span class="need ${cls}">${msg}</span>`:''; }
/* Framed bust: the sprite cropped to head and shoulders on a dimmed hall painting. */
function portraitHTML(cls,extra='',style=''){ const c=CLASSES[cls];
 return `<span class="portrait ${extra}"${style?` style="${style}"`:''}><img src="${c.img}" alt="${c.name}"></span>`; }
/* One-line role from the ranks each skill can be used from. */
function roleLine(cls){ const sk=CLASSES[cls].skills,cnt=[0,0,0,0];
 sk.forEach(s=>s.from.forEach(r=>cnt[r-1]++));
 const mx=Math.max(...cnt),best=cnt.map((n,i)=>n>=mx*.8?i+1:0).filter(Boolean);
 const lo=best[0],hi=best[best.length-1];
 const where=hi<=2?'Front line':lo>=3?'Back line':'Middle ranks';
 return `${where} · skills work best from rank${lo===hi?' '+lo:'s '+lo+'–'+hi}`; }
function topbar(){ const pp=UI.pop||{}; UI.pop={};
 return `<div class="topbar"><span class="brand">THE HOLLOW ESTATE</span>
 <div class="tb-info"><span class="small">Week ${G.week}</span>
 <div class="res"><span class="coin${pp.gold?' pop':''}">● <b>${G.gold}</b><span class="rl"> gold</span></span>
 <span class="crest${pp.crests?' pop':''}">◆ <b>${G.crests}</b><span class="rl"> crests</span></span><span class="bust${pp.busts?' pop':''}">♟ <b>${G.busts}</b><span class="rl"> busts</span></span>
 <span class="small">Roster ${G.roster.length}/${rosterCap()}</span></div></div>
 <div class="tb-btns"><button class="ghost tb-mute" data-act="toggleMute" aria-pressed="${muted}" aria-label="Mute sound">${muted?'Sound: off':'Sound: on'}</button>
 <button class="ghost tb-ic" data-act="showHelp" aria-label="How to play" title="How to play"><span class="tb-t">How to play</span><span class="tb-i" aria-hidden="true">?</span></button>
 <button class="ghost tb-ic" data-act="showSettings" aria-label="Settings" title="Settings"><span class="tb-t">Settings</span><span class="tb-i" aria-hidden="true">⚙︎</span></button>
 ${fsBtn('ghost',false)}</div></div>`; }
function applyMute(v){ muted=v; if(G){G.muted=muted;save();}
 if(muted){stopDrone();stopWind();} else {audio();startDrone(); if(UI.screen==='expedition')startWind();}
 const b=$('#btn-mute'); if(b)b.textContent=muted?'♪̸':'♪';
 $$('[data-act="toggleMute"],[data-act="toggleMuteScene"]').forEach(x=>x.setAttribute('aria-pressed',String(muted))); }
function toggleMute(){ applyMute(!muted); render(); }
function bars(h){ const mh=maxHp(h);
 return `<div class="bar-label"><span>♥ HP</span><span>${Math.max(0,h.hp)}/${mh}</span></div>
 <div class="bar hpbar"><i style="width:${clamp(h.hp/mh*100,0,100)}%"></i></div>
 <div class="bar-label"><span>↯ Stress</span><span>${Math.round(h.stress)}/200</span></div>
 <div class="bar stressbar ${h.stress>=100?'hot':''}"><i style="width:${clamp(h.stress/2,0,100)}%"></i></div>`; }
function heroTags(h){ let s='';
 if(h.affliction)s+=`<span class="tag aff">${h.affliction}</span>`;
 if(h.virtue)s+=`<span class="tag vir">${h.virtue}</span>`;
 if(h.resting)s+=`<span class="tag">Resting</span>`;
 h.quirks.forEach(n=>{const q=quirkObj(n);const pos=QUIRKS_POS.some(x=>x.n===n);
  s+=`<span class="tag ${pos?'pos':'neg'}" title="${q?q.d:''}">${n}</span>`;});
 return s; }
/* Level / danger pips. Glyph hygiene: ◆ means crests only, so levels use ●○. */
function levelPips(lvl,max,label='Level'){ return `<span class="lvl-pips" role="img" aria-label="${label} ${lvl} of ${max}">${'●'.repeat(lvl)}<span class="off">${'○'.repeat(Math.max(0,max-lvl))}</span></span>`; }
const CLASS_ICON={knight:'♜',warden:'⚔',witch:'❄',alchemist:'⚗',hunter:'➶',cantor:'♪'};
function conditionOf(h){
 if(h.affliction)return['bad','✶ '+h.affliction];
 if(h.resting)return['rest','☾ Resting'];
 if(h.stress>=85)return['bad','↯ Near breaking'];
 if(h.stress>=60)return['warn','↯ Strained'];
 if(h.hp<maxHp(h)*.5)return['warn','♥ Wounded'];
 if(h.virtue)return['ready','✦ '+h.virtue];
 return['ready','● Ready']; }
function heroCard(h,opts={}){ const c=CLASSES[h.cls],cond=opts.cond||conditionOf(h);
 return `<div class="panel hero-card ${opts.picked?'picked':''} ${opts.cls||''}" ${opts.act?`tabindex="0" role="button" data-act="${opts.act}" data-a1="${opts.arg}"${opts.label?` aria-label="${esc(opts.label)}"`:''}`:''}>
  ${portraitHTML(h.cls)}
  <div style="flex:1;min-width:0"><div class="hname">${esc(h.name)}<span class="cond ${cond[0]}">${cond[1]}</span></div>
  <div class="hcls"><span class="class-ico">${CLASS_ICON[h.cls]||''}</span>${c.name} · Resolve ${h.level} ${'★'.repeat(h.level)}</div>
  ${bars(h)}<div>${heroTags(h)}</div>
  ${opts.extra||''}</div></div>`; }
/* Focus: the opener is remembered and refocused on close; a re-render of an
   open modal (settings toggles) refocuses the matching data-act control;
   Tab/Shift+Tab wrap inside the dialog. Esc and the backdrop still close it. */
let _modalOpener=null;
function modal(html){ const old=$('#modal-root .modal'),keep=old?old.scrollTop:0,had=!!old;
 const fa=/** @type {any} */(document.activeElement),inM=had&&old.contains(fa),fk=inM&&fa.dataset&&fa.dataset.act?[fa.dataset.act,fa.dataset.a1,fa.dataset.a2]:null;
 if(!had)_modalOpener=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;
 $('#modal-root').innerHTML=`<div class="modal-wrap" data-act="modalBackdrop"><div class="panel modal" role="dialog" aria-modal="true" tabindex="-1"><button class="ghost modal-x" aria-label="Close" data-act="closeModal">✕</button>${html}</div></div>`;
 const m=$('#modal-root .modal'); if(m){ const hd=m.querySelector('h2'); if(hd){ hd.id='modal-title'; m.setAttribute('aria-labelledby','modal-title'); }
  if(had){ m.scrollTop=keep; let t=null;
   if(fk)t=[...m.querySelectorAll('[data-act]')].find(b=>b.dataset.act===fk[0]&&b.dataset.a1===fk[1]&&b.dataset.a2===fk[2]);
   if(!t&&inM)t=m.querySelector('button:not(.modal-x)');
   if(t)t.focus({preventScroll:true}); }
  else{ const b=m.querySelector('button:not(.modal-x)'); if(b)b.focus({preventScroll:true}); } } }
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('#modal-root').innerHTML)closeModal(); });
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
 modal(`<h2>Are you certain?</h2><p style="margin:10px 0">${msg}</p>
 <div class="row" style="margin-top:16px"><button class="primary" data-act="confirmYes">Yes, do it</button>
 <button class="ghost" data-act="closeModal">No, go back</button></div>`); }
let _narratorCb=null;
function narratorModal(line,btn='Continue',cb=null){ _narratorCb=cb; modal(`<div style="text-align:center;padding:14px 6px">
 <div class="narrator" style="font-size:22px">“${line}”</div>
 <div style="margin-top:20px"><button class="primary" data-act="narratorModalBtn">${btn}</button></div></div>`); }
function showSettings(){ SFX.click(); const st=settings();
 modal(`<h2>Settings</h2>
 <p class="small" style="margin:8px 0">Saved with your campaign in this browser.</p>
 <div class="grid" style="gap:10px;margin-top:12px">
  <div class="row"><span style="flex-basis:100%">Text size</span>
   ${/** @type {[number,string][]} */([[0.92,'Small'],[1,'Normal'],[1.14,'Large'],[1.28,'Largest']]).map(([v,n])=>`<button class="ghost ${Math.abs((st.text||1)-v)<.01?'sel':''}" aria-pressed="${Math.abs((st.text||1)-v)<.01}" style="flex:1;padding:10px 4px" data-act="setSetting" data-a1="text" data-a2="${v}">${n}</button>`).join('')}</div>
  <div class="row"><span style="min-width:170px">Reduced motion</span>
   <button class="ghost ${st.motion?'sel':''}" aria-pressed="${!!st.motion}" data-act="setSetting" data-a1="motion" data-a2="true">On</button>
   <button class="ghost ${!st.motion?'sel':''}" aria-pressed="${!st.motion}" data-act="setSetting" data-a1="motion" data-a2="false">Off</button>
   <span class="small">Calms snow, shake and drifting art.</span></div>
  <div class="row"><span style="min-width:170px">First-run guidance</span>
   <button class="ghost ${!(settings().tutOff||(G&&G.tutDone))?'sel':''}" aria-pressed="${!(settings().tutOff||(G&&G.tutDone))}" data-act="setTutSetting" data-a1="true">On</button>
   <button class="ghost ${settings().tutOff||(G&&G.tutDone)?'sel':''}" aria-pressed="${!!(settings().tutOff||(G&&G.tutDone))}" data-act="setTutSetting" data-a1="false">Off</button>
   <span class="small">Contextual prompts on your first expedition. Never blocks play.</span></div>
  <div class="row"><span style="min-width:170px">Sound</span>
   <button class="ghost ${!muted?'sel':''}" aria-pressed="${!muted}" data-act="setMutedSetting" data-a1="false">On</button>
   <button class="ghost ${muted?'sel':''}" aria-pressed="${muted}" data-act="setMutedSetting" data-a1="true">Off</button></div>
  <div class="row"><span style="min-width:170px">${fsUseMaximize()?'Maximize':'Fullscreen'}</span>
   ${fsBtn('ghost',true)}
   <span class="small">${fsUseMaximize()?'True fullscreen is not available inside this app view, so this maximizes the game within it. Or press F.':'Or press F. The layout adapts to the display.'}</span></div>
 </div>
 <div class="row" style="margin-top:18px"><button class="primary" data-act="closeModal">Done</button>
 <button class="ghost" data-act="showHelp">How to play</button></div>`); }
function setSetting(k,v){ SFX.click(); settings()[k]=v; if(k==='motion')settings().motionSet=true; applySettings(); save(); try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){} showSettings(); }
function setTutSetting(on){ SFX.click(); settings().tutOff=!on;
 try{localStorage.setItem('hollow-estate-settings',JSON.stringify(settings()))}catch(e){}
 if(G){G.tutDone=!on; if(on)G.tut={}; save();} if(!on)guideReset(); showSettings(); }
function setMutedSetting(v){ applyMute(v);
 const tb=$('.topbar button[data-act="toggleMute"]'); if(tb)tb.textContent=muted?'Sound: off':'Sound: on'; showSettings(); }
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
 g.innerHTML=`<p>${_guideQ.shift()}</p><button class="ghost guide-ok" data-act="hideGuide">Got it</button>`;
 g.hidden=false; clearTimeout(_guideT); _guideT=setTimeout(hideGuide,16000); }
function hideGuide(){ const g=$('#guide'); clearTimeout(_guideT);
 if(g){ g.hidden=true; g.innerHTML=''; } if(_guideQ.length)setTimeout(guidePump,350,true); }
function guideReset(){ _guideQ=[]; clearTimeout(_guideT); clearTimeout(_guideW); const g=$('#guide'); if(g){ g.hidden=true; g.innerHTML=''; } }
function showHelp(){ SFX.click(); modal(`<h2>The Estate Ledger — How to Play</h2>
 <p style="margin:8px 0">You inherit a manor beneath Ještěd and a village that would rather you didn’t. Send parties of <b>four heroes</b> into the Frozen Manor, bring back gold and heirlooms, upgrade the village, and — when ready — dismiss the Hollow Steward.</p>
 <p style="margin:8px 0"><b class="gold">Ranks matter.</b> Heroes and horrors stand in ranks 1 (front) to 4 (back). Skills only work from, and against, certain ranks. Shuffles and pulls can ruin a formation — or save one.</p>
 <p style="margin:8px 0"><b class="gold">Stress</b> is a second health bar. At 100 a hero’s resolve is tested: most gain an <span class="red">affliction</span>, a rare few a <span class="tealc">virtue</span>. At 200, the heart gives out. Rest heroes at the tavern or abbey between expeditions.</p>
 <p style="margin:8px 0"><b class="gold">Torchlight</b> decays as you move. Darkness makes horrors stronger and crueller — but the loot is richer. Lantern oil restores it.</p>
 <p style="margin:8px 0"><b class="red">Death’s Door:</b> at 0 HP a hero teeters; any further hit may kill them. <b>Death is permanent.</b> The graveyard keeps the names.</p>
 <p style="margin:8px 0"><b class="gold">Controls:</b> in the manor, tap glowing doors and objects to walk and investigate (←/→ walk, M opens the map). In combat, tap a skill (or press 1–5), then tap a glowing target; the preview shows damage, hit and crit chances before you commit. Tap during an animation or a walk to hurry it along. The ⛶ button (or F) toggles fullscreen where the browser allows it, and maximizes within the app view where it doesn’t.</p>
 <p style="margin:8px 0"><b class="gold">Retreat</b> is allowed whenever you are between fights (in a fight, use <b>Flee</b>): you keep the loot, lose the objective, and everyone’s nerves pay for it. A wiped party ends the expedition, not the campaign — the stagecoach always brings more hopeful fools.</p>
 <div class="row" style="margin-top:14px"><button class="primary" data-act="closeModal">Understood</button></div>`); }
