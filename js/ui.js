/* The Hollow Estate · js/ui.js
   Snow overlay, shared DOM UI: topbar, hero cards, modals, settings, help, fullscreen, the update button.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The size of the page. Asking `innerWidth` itself lays the whole page out when anything on it was just written. */
const PAGE={w:innerWidth,h:innerHeight};
window.addEventListener('resize',()=>{ PAGE.w=innerWidth; PAGE.h=innerHeight; });
/* ============================== SNOW ============================== */
let snowWake=()=>{}; // called when a screen or a setting has changed: starts the title's snow if it is to fall
(function(){ const cv=$('#snow'),ctx=cv.getContext('2d'); let W=0,H=0,flakes=[];
 function size(){W=cv.width=innerWidth;H=cv.height=innerHeight;
  // phones: half the flakes
  flakes=Array.from({length:Math.min(130,W/9)*(W<560?.5:1)},()=>({x:fxRandom()*W,y:fxRandom()*H,r:FR(.8,2.6),s:FR(.25,.95),ph:FR(0,6.28)}));}
 size(); addEventListener('resize',size);
 cv.addEventListener('contextrestored',canvasesLost);
 // It falls on the title only: the village and the road cover this canvas and have snow of their own, so there the loop ends
 // (a running loop keeps the whole page drawing, seen or not).
 let run=0; const falls=()=>UI.screen==='title'&&!document.body.classList.contains('reduce-motion');
 snowWake=()=>{ cv.hidden=!falls(); if(!run&&falls())run=requestAnimationFrame(tick); };
 function tick(t){ run=0; if(!falls()){ cv.hidden=true; return; }
  ctx.clearRect(0,0,W,H); ctx.fillStyle='rgba(230,240,255,.75)';
  for(const f of flakes){ f.y+=f.s; f.x+=Math.sin(t/1400+f.ph)*.35; if(f.y>H+4){f.y=-4;f.x=fxRandom()*W}
   ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.28);ctx.fill(); }
  run=requestAnimationFrame(tick); }
 snowWake(); })();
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
/** The installed app (manifest.webmanifest) already fills the screen: no button there. Asked once: later our own fullscreen matches too. */
const fsApp=matchMedia('(display-mode: fullscreen)').matches;
if(fsApp)document.documentElement.classList.add('app-full'); // :fullscreen does not match there; the bars look the same in both
function fsAvailable(){ return !fsApp&&(!!fsElement()||(!fsRealFailed&&fsSupported()&&!fsWebview())); }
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
  if(fsViewportSane()){ if(!fsBand())fsBandTries=0; fsRelayout(); return; }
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
/* The installed app fills the screen, but now and then Android keeps it out of the strip beside the camera: an empty band lies over the
   top bar (seen on a Pixel 9; in landscape it would lie at the side). The band is outside the page, so no style reaches it. Our own
   fullscreen takes the strip back; a browser grants it only in answer to a tap, so the next tap anywhere asks for it. */
/** Is such a band there? Only a camera's height counts: more is a keyboard or a split screen. */
function fsBand(sw=screen.width,sh=screen.height,w=innerWidth,h=innerHeight){ const gap=h>w?sh-h:sw-w; return gap>=16&&gap<=110; }
let fsBandTries=0; // three in vain and the band stays; one that worked starts the count again (fsHealthCheck)
function fsCloseBand(){ if(fsElement()||fsRealFailed||fsBandTries>=3||!fsSupported()||!fsBand())return;
 fsBandTries++;
 try{ const r=document.documentElement.requestFullscreen({navigationUI:'hide'}); if(r&&r.catch)r.catch(()=>{}); }catch(e){} }
if(fsApp&&matchMedia('(pointer:coarse)').matches)document.addEventListener('click',fsCloseBand,true);
document.addEventListener('keydown',e=>{
 if((e.key==='f'||e.key==='F')&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
  const t=e.target; if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
  if(fsAvailable())toggleFullscreen(); } });
/* ============================== UPDATE ============================== */
/* The deploy gives the page its version number and every script and style sheet the print of its content (?v=.., docs/DEPLOY.md), so
   page and scripts always belong together. The host still lets a browser keep the page and the pictures for a while (GitHub Pages:
   10 minutes). Settings → Update asks the server about every file first ('no-cache': an unchanged file costs a short answer, a changed
   one replaces the browser's copy), then starts the page anew. */
const UPDATED_KEY='hollow-estate-updated';
let updating=false;
/** Only a page from a server has a browser cache to renew (file:// always reads the disk). */
function updateAvailable(){ return /^http/.test(location.protocol); }
/** What the deploy wrote into a <meta> of the page, '' when it never was deployed (file://, a local server). */
const pageMeta=(name,doc=document)=>{ const m=/** @type {HTMLMetaElement|null} */(doc.querySelector(`meta[name="${name}"]`));
 return m?m.content:''; };
/** The version this page was deployed as ('1.122'), else 'dev'. */
function gameVersion(){ return pageMeta('game-version')||'dev'; }
/** When it was deployed, in the player's own time and language; '' for 'dev'. */
let _built=/** @type {string[]|null} */(null); // [language, text]: making the words takes a phone 30 ms
function gameBuilt(){ if(!_built||_built[0]!==LANG)_built=[LANG,gameBuiltText()]; return _built[1]; }
function gameBuiltText(){ const t=new Date(pageMeta('game-built'));
 return isNaN(+t)?'':t.toLocaleString(LANG==='xx'?'en':LANG,{dateStyle:'medium',timeStyle:'short'}); }
/** Every file of the game this browser may hold; the page itself comes first. `doc`: the page whose scripts count (the one just fetched:
    a changed script has a new address there, and its old one is of no use any more). */
function gameFiles(doc=document){ const page=location.origin+location.pathname; let k=null; try{ k=localStorage.getItem('he-k'); }catch(e){}
 const own=/** @type {any[]} */([...doc.querySelectorAll('script[src],link[href]')]).map(e=>e.src||e.href);
 const app=k?[`${page}?k=${encodeURIComponent(k)}`]:[]; // the address the Android app opens (docs/DEPLOY.md)
 return [...new Set([page+location.search,...app,
  ...own,...Object.keys(IMG).filter(k=>!PAINTERS[k]).map(k=>new URL(k,page).href), // drawn figures are no files
  ...performance.getEntriesByType('resource').map(e=>e.name).filter(u=>!/[?&]v=/.test(u))])]
  .filter(u=>u&&u.startsWith(location.origin+'/')); }
/** Ask the server about one file, past the browser's copy; `gone`: the file may no longer exist there. */
async function askFile(u,gone=false){ const r=await fetch(u,{cache:'no-cache'});
 if(!r.ok&&!(gone&&r.status===404))throw new Error(u+' '+r.status); return r; }
/** The page as the server has it now. */
async function newestPage(){ return new DOMParser().parseFromString(await (await askFile(gameFiles()[0])).text(),'text/html'); }
/** The version on the server as far as we know: null = being asked, '' = no answer. */
let newestVersion=/** @type {string|null} */('');
/** Settings was opened: is there a newer version? One small request; the answer goes into its row. 'dev' is not compared. */
async function checkVersion(){ if(!updateAvailable()||gameVersion()==='dev'||updating||newestVersion===null)return;
 newestVersion=null; let v=''; try{ v=pageMeta('game-version',await newestPage()); }catch(e){}
 newestVersion=v; const box=$('.set-upd'); if(box)box.innerHTML=updateHTML(); }
/** Is version a ('1.130') newer than b ('1.99')? */
function versionAfter(a,b){ const [m,n]=a.split('.').map(Number),[p,q]=b.split('.').map(Number); return m>p||m===p&&n>q; }
/** Settings → Update. Without a connection nothing is reloaded and the game goes on. */
async function updateGame(){ if(updating)return; updating=true; showSettings();
 try{ const page=await newestPage();
  // a file the new version no longer has answers 404: fine
  await Promise.all(gameFiles(page).slice(1).map(async u=>(await askFile(u,true)).arrayBuffer()));
 }catch(e){ updating=false; if($('.set-list'))showSettings();
  toast(Tx('The server does not answer. Try again when you are online.')); return; }
 saveAside(); try{ sessionStorage.setItem(UPDATED_KEY,'1'); }catch(e){}
 location.reload(); }
/** Boot, after an update: say which version runs now and when it was released. */
function updateNote(){ try{ if(!sessionStorage.getItem(UPDATED_KEY))return; sessionStorage.removeItem(UPDATED_KEY); }catch(e){ return; }
 const version=esc(gameVersion()),when=gameBuilt();
 toast(when?Tx('You have the newest version: {version} ({when}).',{version,when}):Tx('You have the newest version.')); }
/* ============================== OFFLINE ============================== */
/** Boot of a deployed game: let sw.js keep a whole copy on the device, once the game has its own pictures (they want the connection first).
    A failure only means no offline play. */
function offlineCopy(){ if(!('serviceWorker' in navigator)||!updateAvailable()||gameVersion()==='dev')return;
 const keep=async()=>{ try{ await (await navigator.serviceWorker.register('sw.js')).update(); } // update: a new version is kept at once
  catch(e){ if(navigator.onLine)console.warn('Hollow Estate: no offline copy',e); } };
 const go=()=>void imgQuiet.then(()=>setTimeout(keep,4000)); // check-ok
 if(document.readyState==='complete')go(); else window.addEventListener('load',go,{once:true}); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({toggleFullscreen, updateGame});
