/* The Hollow Estate · js/village-keys.js
   Build mode from the keyboard: Enter takes the house in focus in hand, the arrows move it (or the plan being placed) cell by cell,
   Enter sets it down, Esc puts it back. Buttons and lit plots are real buttons and need nothing here.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const V_ARROWS={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
/** The house in hand (placed or moved); worksites stand on plots, not on the grid. */
const vInHand=()=>{ const id=UI.vPlace||UI.vSel; return id&&!worksIsSite(id)?id:''; };
/** After a step made with the keyboard: the focus goes where the next one is, because a redraw throws the pressed button away. */
function vKeyFocus(sel){ if(_vBy!=='key')return; const el=/** @type {HTMLElement|null} */($(sel)); if(!el)return;
 if(el.id==='vmap')el.tabIndex=-1; el.focus({preventScroll:true}); }
/** One step of the house in hand; the keys stay with it, so Enter presses no button by accident. */
function vKeyMove(id,[dx,dy]){ const at=_vAt||villageSites()[id]||vFirstSpot(id),[w,h]=vSize(id); if(!at)return;
 const x=clamp(at[0]+dx,0,VGRID-w),y=clamp(at[1]+dy,0,VGRID-h);
 vGhost(x,y,vFits(villageSites(),x,y,id),vHouseImg(id),[w,h]); villageBarRefresh(); villageShow($('#vghost'));
 vKeyFocus(UI.vPlace?'#vmap':`.vh[data-house="${id}"]`); }
/** Set it down where it is shown; a chosen house that was not moved is let go. */
function vKeyPut(id){ const at=_vAt;
 if(UI.vPlace){ if(at)villageBuildAt(id,at[0],at[1]); if(!UI.vPlace)vKeyFocus('#vdock [data-act="villagePlanList"]'); return; }
 if(!at){ UI.vSel=null; villageBarRefresh(); return; }
 if(!villagePlace(id,at[0],at[1])){ SFX.deny(); toast(Tx('No room there.')); return; }
 SFX.click(); vHideGhost(); renderVillage(); vKeyFocus(`.vh[data-house="${id}"]`); }
document.addEventListener('keydown',e=>{
 if(!UI.vBuild||UI.vTray||UI.screen!=='hub'||$('#modal-root').innerHTML||e.ctrlKey||e.metaKey||e.altKey)return;
 const id=vInHand(),dir=V_ARROWS[e.key],on=/** @type {HTMLElement} */(e.target);
 if(dir){ if(id){ e.preventDefault(); vKeyMove(id,dir); } return; }
 if(e.key!=='Enter'&&e.key!==' ')return; const h=/** @type {HTMLElement|null} */(on.closest('.vh'));
 if(!h&&on.closest('button,[data-act]'))return; // a button of the bar, a plot or a worksite: pressed as usual
 if(!h&&!id)return; e.preventDefault(); if(e.repeat)return;
 if(h&&!UI.vPlace&&h.dataset.house!==UI.vSel){ vHideGhost(); SFX.click(); UI.vSel=h.dataset.house; villageBarRefresh(); return; }
 if(id)vKeyPut(id); });
