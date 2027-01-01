/* The Hollow Estate · js/ui-toast.js
   The message strip: toast(), where it stands, and the tap that takes it away.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* toast() is a short polite status line (aria-live) that never takes focus. */
let _toastT=0;
/** What the message strip says ends like a sentence, whoever wrote it: a full stop where there is no mark yet. */
const endStop=s=>/[\p{L}\p{N}%)]$/u.test(String(s).replace(/(<[^>]+>|\s)+$/,''))?s+'.':s;
function toast(msg){ let el=$('#toast'); msg=endStop(msg);
 // an expedition has its own panel for this
 if(UI.screen==='expedition'&&$('#msg')&&!scene().ended&&!$('#modal-root .modal')){ msgNote(gems(esc(msg))); return; }
 if(!el){ el=document.createElement('div'); el.id='toast'; el.className='toast'; el.dataset.act='toastTap';
  el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); document.body.appendChild(el); }
 el.classList.remove('show'); el.innerHTML=gems(esc(msg));
 // where the strip belongs: under the top bar; in a window between the village's bars at its lower edge (on its foot, if it has
 // one), where it does not hide the facts it has just changed (a visitor's low sheet: under its header); while building on a
 // phone, on the dock
 const win=$('#modal-root .modal'),head=$('#modal-root .over-bar .win-head')||(!boardBeside()&&$('.vboard-panel:not([hidden]) .win-head'));
 const low=head&&!$('#modal-root .person-win')&&
  ([...head.parentElement.querySelectorAll('.foot')].find(f=>f.getClientRects().length)||$('#vdock'));
 const bar=win?$('#modal-root .over-bar')&&head:head||$('.topbar'),dock=low||!win&&PORTRAIT&&$('.vport.vbuild')&&$('#vdock');
 el.classList.toggle('on-dock',!!dock); if(dock)el.style.setProperty('--toast-bottom',innerHeight-dock.getBoundingClientRect().top+'px');
 // and no wider than what it stands on: over a window or the board it keeps to its width
 // (the board pinned beside the map keeps its header)
 const on=head&&(!win||bar)?head.getBoundingClientRect():null,page=document.documentElement.clientWidth;
 const side=!win&&boardBeside()&&/** @type {HTMLElement|null} */($('#vboard-panel:not([hidden])'));
 el.style.setProperty('--toast-l',(on?on.left:0)+'px'); el.style.setProperty('--toast-r',(on?page-on.right:side?side.offsetWidth:0)+'px');
 el.style.setProperty('--toast-top',(bar?Math.round(bar.getBoundingClientRect().bottom):0)+'px');
 if(win&&!bar)toastOnWin(el,win);
 void el.offsetWidth; el.classList.add('show');
 clearTimeout(_toastT); _toastT=setTimeout(()=>el.classList.remove('show'),clamp(1200+String(msg).length*50,2200,9500)); }
/** A window outside the village's frame (on an expedition): the strip stands on its foot, or at its lower edge, never over the
 *  title and the cross. Only a small window (a question), which it would cover, leaves it at the top of the screen. */
function toastOnWin(el,win){ el.classList.remove('on-dock'); const r=win.getBoundingClientRect();
 if($('#modal-root .person-win')||r.top>=Math.max(el.offsetHeight,innerHeight/4))return;
 const foot=[...win.querySelectorAll('.foot')].find(f=>f.getClientRects().length);
 el.classList.add('on-dock'); el.style.setProperty('--toast-bottom',innerHeight-(foot?foot.getBoundingClientRect().top:r.bottom)+'px');
 el.style.setProperty('--toast-l',r.left+'px'); el.style.setProperty('--toast-r',document.documentElement.clientWidth-r.right+'px'); }
/* The last button pressed: a strip that comes up over it must not stop somebody who taps it fast (+1 in Supplies). */
let _toastBtn={t:-1e4,x:0,y:0,is:''};
const btnIs=b=>[b.dataset.act,b.dataset.a1,b.dataset.a2].join();
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('button[data-act]');
 if(b&&e.detail>0)_toastBtn={t:e.timeStamp,x:e.clientX,y:e.clientY,is:btnIs(b)}; },true);
/** A tap on the strip takes it away and never presses what lies under it; only fast taps on one button go on through it. */
function toastTap(_,__,el,e){ const p=_toastBtn;
 if(e.detail>0&&e.timeStamp-p.t<500&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<30){
  const b=/** @type {HTMLElement|undefined} */(document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest('button[data-act]'))
   .find(x=>x&&btnIs(x)===p.is)); if(b){ p.t=e.timeStamp; b.click(); return; } }
 toastHide(); }
/** Take the message away at once (its page was closed or another opened). */
function toastHide(){ const el=$('#toast'); clearTimeout(_toastT); if(el)el.classList.remove('show'); }
registerFns({toastTap});
