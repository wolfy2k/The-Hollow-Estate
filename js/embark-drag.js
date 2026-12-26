/* The Hollow Estate · js/embark-drag.js
   Drag and drop on the embark page: party ranks and bench heroes.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
let _embDrag=null,_embSwallow=false,_embScrollRaf=0;
function embDragStop(){ if(_embScrollRaf){ cancelAnimationFrame(_embScrollRaf); _embScrollRaf=0; }
 if(!_embDrag)return null; const d=_embDrag; _embDrag=null;
 if(d.ghost)d.ghost.remove(); if(d.src)d.src.classList.remove('dragging');
 if(d.over)d.over.classList.remove('drop-over');
 const vm=$('#modal-root .vembark');
 if(vm){ vm.classList.remove('emb-dragging','emb-dragging-party');
  vm.querySelectorAll('.slot[data-drop-fit]').forEach(el=>{ delete (/** @type {HTMLElement} */(el)).dataset.dropFit; }); }
 return d; }
function embTargetAt(x,y){
 const hit=/** @type {HTMLElement|null} */(document.elementFromPoint(x,y));
 if(!hit||hit.closest('.vembark .win-head,.vembark .embark-bar'))return null;
 const direct=/** @type {HTMLElement|null} */(hit.closest('.vembark .slot[data-rank]'));
 if(direct)return direct;
 if(hit.closest('.vembark .party-slots')){ let best=null,bd=32;
  $$('#modal-root .vembark .slot[data-rank]').forEach(el=>{
   const r=el.getBoundingClientRect(),d=Math.abs(x-(r.left+r.right)/2);
   if(d<bd){ bd=d; best=/** @type {HTMLElement} */(el); } });
  if(best)return best; }
 return _embDrag&&_embDrag.fromRank>=0?/** @type {HTMLElement|null} */(hit.closest('.vembark .emb-roster')):null; }
function embDropTarget(d,target){
 if(!target){ if(UI.embHero)render(); return; } // the places say again what the waiting hero could do there
 const slots=normParty();
 if(target.dataset.rank!=null){ const to=+target.dataset.rank;
  if(d.fromRank>=0){ if(to===d.fromRank)return; [slots[d.fromRank],slots[to]]=[slots[to],slots[d.fromRank]]; }
  else{ const prev=slots.indexOf(d.id); if(prev===to)return; if(prev>=0)slots[prev]=null; slots[to]=d.id; }
  keepParty(); embDone(); SFX.click(); render(); return; }
 if(d.fromRank>=0&&target.classList.contains('emb-roster')){ slots[d.fromRank]=null; keepParty(); embDone(); SFX.click(); render(); } }
function embUpdateOver(x,y){ const d=_embDrag; if(!d||!d.on)return;
 const t=embTargetAt(x,y);
 const next=t&&(d.fromRank<0||t.dataset.rank==null||+t.dataset.rank!==d.fromRank)?t:null;
 if(d.over!==next){ if(d.over)d.over.classList.remove('drop-over');
  d.over=next; if(next)next.classList.add('drop-over'); } }
function embAutoScroll(){ _embScrollRaf=0; const d=_embDrag; if(!d||!d.on)return;
 const m=$('#modal-root .modal'); if(!m)return;
 const mr=m.getBoundingClientRect(),hd=$('#modal-root .win-head'),ft=$('#modal-root .embark-bar');
 const top=hd?hd.getBoundingClientRect().bottom:mr.top,bot=ft?ft.getBoundingClientRect().top:mr.bottom;
 const dy=d.cy<top+42?-Math.ceil(clamp((top+42-d.cy)/4,3,16)):d.cy>bot-42?Math.ceil(clamp((d.cy-(bot-42))/4,3,16)):0;
 if(dy){ const prev=m.scrollTop; m.scrollTop+=dy;
  if(m.scrollTop!==prev){ embUpdateOver(d.cx,d.cy); _embScrollRaf=requestAnimationFrame(embAutoScroll); } } }
function embDragStart(d,x,y){ const h=heroById(d.id); if(!h)return;
 d.on=true; d.src.classList.add('dragging');
 const vm=$('#modal-root .vembark');
 if(vm){ vm.classList.add('emb-dragging'); if(d.fromRank>=0)vm.classList.add('emb-dragging-party');
  vm.querySelectorAll('.slot[data-rank]').forEach(el=>{ const s=/** @type {HTMLElement} */(el),r=+s.dataset.rank;
   if(r===d.fromRank)return; const fit=rankFit(h,r+1),pv=s.querySelector('.slot-fit-prev');
   s.dataset.dropFit=fit.tone;
   if(pv){ pv.className=`rank-fit slot-fit-prev ${fit.tone}`;
    pv.textContent=Tx('{usable}/{total} skills{x}',{usable:fit.usable,total:fit.total,x:fit.tone==='bad'?' ⚠':''}); } }); }
 const g=document.createElement('div'); g.className='emb-drag-ghost'; g.innerHTML=pgWho(h);
 g.style.left=x+12+'px'; g.style.top=y-24+'px'; document.body.appendChild(g); d.ghost=g; }
function initEmbarkDrag(){
 document.addEventListener('dragstart',e=>{ const t=/** @type {HTMLElement|null} */(e.target);
  if(_embDrag||(t&&t.closest&&t.closest('.vembark')))e.preventDefault(); });
 document.addEventListener('pointerdown',e=>{ const t=/** @type {HTMLElement|null} */(e.target);
  const vm=t&&t.closest&&t.closest('.vembark');
  if(!vm||(e.pointerType==='mouse'&&e.button!==0)||t.closest('button,a,input'))return;
  const src=/** @type {HTMLElement|null} */(t.closest('.slot.filled[data-hero],.emb-roster .emb-row[data-hero]'));
  if(!src||(e.pointerType!=='mouse'&&!src.classList.contains('slot')))return; // a finger scrolls the list
  if(e.pointerType!=='mouse'&&src.setPointerCapture)try{ src.setPointerCapture(e.pointerId); }catch(err){}
  _embDrag={id:src.dataset.hero,fromRank:src.dataset.rank!=null?+src.dataset.rank:-1,
   touch:e.pointerType!=='mouse',sx:e.clientX,sy:e.clientY,cx:e.clientX,cy:e.clientY,on:false,src,ghost:null,over:null}; });
 document.addEventListener('pointermove',e=>{ const d=_embDrag; if(!d)return;
  d.cx=e.clientX; d.cy=e.clientY;
  if(!d.on){ const dx=Math.abs(e.clientX-d.sx),dy=Math.abs(e.clientY-d.sy);
   if(Math.hypot(dx,dy)<=6||(d.touch&&dy>dx))return; embDragStart(d,e.clientX,e.clientY); }
  if(d.ghost){ d.ghost.style.left=e.clientX+12+'px'; d.ghost.style.top=e.clientY-24+'px'; }
  embUpdateOver(e.clientX,e.clientY);
  if(!_embScrollRaf)_embScrollRaf=requestAnimationFrame(embAutoScroll); });
 document.addEventListener('pointerup',e=>{ const d=_embDrag; if(!d)return;
  if(d.on){ _embSwallow=true; requestAnimationFrame(()=>{ _embSwallow=false; });
   const target=embTargetAt(e.clientX,e.clientY); embDragStop(); embDropTarget(d,target); }
  else embDragStop(); });
 document.addEventListener('pointercancel',()=>{ embDragStop(); });
 document.addEventListener('click',e=>{ if(_embSwallow){ _embSwallow=false; e.stopPropagation(); e.preventDefault(); } },true); }
initEmbarkDrag();
