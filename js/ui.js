/* The Hollow Estate · js/ui.js
   Snow overlay, shared DOM UI: topbar, hero cards, modals, settings, help, fullscreen.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== SNOW ============================== */
(function(){ const cv=$('#snow'),ctx=cv.getContext('2d'); let W=0,H=0,flakes=[];
 function size(){W=cv.width=innerWidth;H=cv.height=innerHeight;
  // phones: half the flakes
  flakes=Array.from({length:Math.min(130,W/9)*(W<560?.5:1)},()=>({x:fxRandom()*W,y:fxRandom()*H,r:FR(.8,2.6),s:FR(.25,.95),ph:FR(0,6.28)}));}
 size(); addEventListener('resize',size);
 cv.addEventListener('contextrestored',canvasesLost);
 (function tick(t){ // the game shell covers this canvas in the estate: don't
  // burn GPU on an invisible full-screen layer while the dungeon renders
  if(UI.screen==='expedition'){ if(cv._dirty){ctx.clearRect(0,0,W,H);cv._dirty=false;}
   requestAnimationFrame(tick);return; }
  cv._dirty=true; ctx.clearRect(0,0,W,H); if(document.body.classList.contains('reduce-motion')){requestAnimationFrame(tick);return;} ctx.fillStyle='rgba(230,240,255,.75)';
  for(const f of flakes){ f.y+=f.s; f.x+=Math.sin(t/1400+f.ph)*.35; if(f.y>H+4){f.y=-4;f.x=fxRandom()*W}
   ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.28);ctx.fill(); }
  requestAnimationFrame(tick); })(0); })();
/* ============================== SHARED UI ============================== */
/* Fullscreen is a view setting only — never written to the save.
   Real fullscreen is requested on the whole page (documentElement),
   never on the game shell alone: a shell-only top layer also hides the
   modal root and toast that live outside it.
   The button appears wherever the browser offers the Fullscreen API
   (desktop browsers, Chrome/Firefox on Android, iPad Safari) and is
   hidden where it does not (iPhone Safari, iframes without permission).
   Android in-app WebViews (UA "; wv)") are excluded too: one of them
   (the Muse app) engaged fullscreen yet presented a solid black
   rectangle that no JS-visible size revealed. If fullscreen is refused
   or collapses the stage anyway, the game leaves it, says so once, and
   hides the button for the rest of the session. A black screen is worse
   than no fullscreen. */
let fsPending=false,fsRealFailed=false,_fsToastT=0,_fsHealthT=[];
function fsElement(){ return document.fullscreenElement||document.webkitFullscreenElement||null; }
function fsSupported(){ const el=document.documentElement;
 return !!((document.fullscreenEnabled||document.webkitFullscreenEnabled)&&(el.requestFullscreen||el.webkitRequestFullscreen)); }
function fsWebview(){ return /; wv\)/.test(navigator.userAgent||''); }
function fsAvailable(){ return !!fsElement()||(!fsRealFailed&&fsSupported()&&!fsWebview()); }
function fsOn(){ return !!fsElement(); }
function fsLabel(on){ return on?Tx('Exit fullscreen'):Tx('Fullscreen'); }
/** The Fullscreen button ('' where the browser has none); o = more uiBtn props. */
function fsBtn(o,text){ if(!fsAvailable())return '';
 const on=fsOn();
 return uiBtn({...o,cls:`fs-btn${o.cls?' '+o.cls:''}`,act:'toggleFullscreen',pressed:on,aria:fsLabel(on),title:`${fsLabel(on)} (F)`,
  attrs:`data-fs-text="${text?1:0}"`,label:text?fsLabel(on):barIcon('fullscreen')}); }
function syncFsButtons(){ const on=fsOn(),avail=fsAvailable();
 $$('.fs-btn').forEach(b=>{ b.hidden=!avail; b.setAttribute('aria-pressed',String(on));
  b.setAttribute('aria-label',fsLabel(on)); b.title=fsLabel(on)+' (F)';
  if(b.dataset.fsText==='1')b.textContent=fsLabel(on); }); }
function fsToast(msg){ let el=$('#fs-toast');
 if(!el){ el=document.createElement('div'); el.id='fs-toast'; document.body.appendChild(el); }
 el.textContent=msg; el.classList.add('show');
 clearTimeout(_fsToastT); _fsToastT=setTimeout(()=>el.classList.remove('show'),3200); }
function fsRelayout(){ try{ _layoutKey=''; }catch(e){}
 try{ if(UI.screen==='expedition'&&EXP)startLoop(); }catch(e){} }
/* No orientation locking anywhere: the game plays in both orientations
   and forcing landscape from inside a webview is another way to end up
   staring at a black rectangle. */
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
/* fullscreen misbehaved here: leave it, say why, stop offering it */
function fsBail(msg){ fsRealFailed=true; exitFs(); syncFsButtons(); fsRelayout(); fsToast(msg); }
function fsHealthCheck(){ _fsHealthT.forEach(clearTimeout); _fsHealthT=[];
 [350,900].forEach(ms=>_fsHealthT.push(setTimeout(()=>{
  if(!fsElement())return;
  if(fsViewportSane()){ fsRelayout(); return; }
  fsBail(Tx('Fullscreen collapsed the stage here, so the game left it.'));
 },ms))); }
function toggleFullscreen(){
 if(fsPending)return; // rapid double-tap mid-transition: ignore
 if(fsElement()){ SFX.click(); exitFs(); return; }
 if(!fsAvailable())return;
 // requested synchronously inside the tap handler so the user-gesture
 // requirement is met; the click sound follows
 fsPending=true;
 const target=document.documentElement;
 let settled=false;
 const ok=()=>{ if(settled)return; settled=true; fsPending=false;
  SFX.click(); syncFsButtons(); fsHealthCheck(); };
 const fail=()=>{ if(settled)return; settled=true; fsPending=false;
  fsBail(Tx('This browser did not allow fullscreen here.')); };
 // a browser that never settles the request must not wedge the button
 setTimeout(()=>{ if(fsPending&&!settled){ if(fsElement())ok(); else fail(); } },1600);
 try{
  let req;
  if(target.requestFullscreen){
   try{ req=target.requestFullscreen({navigationUI:'hide'}); }
   catch(e){ req=target.requestFullscreen(); }
  }else if(target.webkitRequestFullscreen){ target.webkitRequestFullscreen(); }
  else{ fail(); return; }
  if(req&&req.then)req.then(ok,()=>{
   // some browsers reject the options bag but accept a plain request,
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
  if(fsAvailable())toggleFullscreen(); } });
/* controls reachable via data-act (see core.js registerFns) */
registerFns({toggleFullscreen});
