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
/* controls reachable via data-act (see core.js registerFns) */
registerFns({toggleFullscreen});
