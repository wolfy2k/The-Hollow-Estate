/* The Hollow Estate · js/ui.js
   Falling snow, shared DOM UI: topbar, hero cards, modals, settings, help, fullscreen, the update button.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== SNOW ============================== */
/* #snow is a canvas nobody sees: the one canvas that is always on the page, so it hears when the browser drops every canvas's pixels. */
(function(){ const cv=/** @type {HTMLCanvasElement} */($('#snow')); cv.width=cv.height=256; cv.getContext('2d').fillRect(0,0,1,1);
 cv.addEventListener('contextrestored',canvasesLost); })();
/** Falling snow over a screen: `n` flakes that the browser's compositor moves by itself (css .snowfall), so it costs the page nothing
 *  per frame. `r`: random 0..1 · size, secs (one fall), drift (px sideways per fall), alpha: ranges [from, to]; sway: px to each side. */
function snowfallHTML(n,r,{size,secs,drift,sway,alpha}){ const at=([a,b])=>a+r()*(b-a),out=[];
 for(let i=0;i<n;i++){ const x=(r()*100).toFixed(1),d=at(size).toFixed(1),T=at(secs),dx=at(drift).toFixed(0);
  out.push(`<i style="left:${x}%;width:${d}px;height:${d}px;--sx:${dx}px;--sw:${sway}px;--so:${at(alpha).toFixed(2)};`
   +`animation-duration:${T.toFixed(1)}s,4.4s;animation-delay:-${(r()*T).toFixed(1)}s,-${(r()*9).toFixed(1)}s"></i>`); }
 return `<div class="snowfall" aria-hidden="true">${out.join('')}</div>`; }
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
let fsPending=false,fsRealFailed=false,_fsHealthT=[];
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
function fsBail(msg){ fsRealFailed=true; exitFs(); syncFsButtons(); fsRelayout(); toast(msg); }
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
/* ============================== UPDATE ============================== */
/* The host lets a browser keep every file for a while (GitHub Pages: 10 minutes), and a plain reload asks only for the page itself:
   old scripts then run under a new page. Settings → Update asks the server about every file first ('no-cache': an unchanged file
   costs a short answer, a changed one replaces the browser's copy), then starts the page anew. */
const UPDATED_KEY='hollow-estate-updated';
let updating=false;
/** Only a page from a server has a browser cache to renew (file:// always reads the disk). */
function updateAvailable(){ return /^http/.test(location.protocol); }
/** Every file of the game this browser may hold; the page itself comes first. */
function gameFiles(){ const page=location.origin+location.pathname; let k=null; try{ k=sessionStorage.getItem('he-k'); }catch(e){}
 const own=/** @type {any[]} */([...document.querySelectorAll('script[src],link[href]')]).map(e=>e.src||e.href);
 const app=k?[`${page}?k=${encodeURIComponent(k)}`]:[]; // the address the Android app opens (docs/GATE.md)
 return [...new Set([page+location.search,...app,
  ...own,...Object.values(IMG).map(i=>i.src),
  ...[...Object.keys(PK_HEROES),...[...PK_TRACED].map(k=>'e-'+k)].map(n=>new URL(`assets/fig/${n}.js`,page).href), // drawn figures
  ...performance.getEntriesByType('resource').map(e=>e.name)])]
  .filter(u=>u&&u.startsWith(location.origin+'/')); }
/** Settings → Update. Without a connection nothing is reloaded and the game goes on. */
async function updateGame(){ if(updating)return; updating=true; showSettings();
 try{ const [page,...rest]=gameFiles(),ask=async(u,gone)=>{ const r=await fetch(u,{cache:'no-cache'}); await r.arrayBuffer();
   if(!r.ok&&!(gone&&r.status===404))throw new Error(u+' '+r.status); };
  await ask(page,false); await Promise.all(rest.map(u=>ask(u,true))); // a file the new version no longer has answers 404: fine
 }catch(e){ updating=false; if($('.set-list'))showSettings();
  toast(Tx('The server does not answer. Try again when you are online.')); return; }
 save(); try{ sessionStorage.setItem(UPDATED_KEY,'1'); }catch(e){}
 location.reload(); }
/** Boot, after an update: say which version runs now (when it was put on the server). Only here is the page's date true for every file:
    after a plain reload the scripts can be older than the page, so Settings shows no date. */
function updateNote(){ try{ if(!sessionStorage.getItem(UPDATED_KEY))return; sessionStorage.removeItem(UPDATED_KEY); }catch(e){ return; }
 const when=new Date(document.lastModified).toLocaleString(LANG==='xx'?'en':LANG,{dateStyle:'medium',timeStyle:'short'});
 toast(Tx('You have the newest version: {when}.',{when})); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({toggleFullscreen, updateGame});
