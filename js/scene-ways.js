/* The Hollow Estate · js/scene-ways.js
   The ways on in the expedition dock: every signpost board, door and trail of the scene as one wooden plank of buttons.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Where the party can go from here, in the order the scene shows it (boards top to bottom, doors left to right, the way back
    first). Empty while the way is not free: a find being weighed, a fight about to start. The closed board of a run's last camp
    is not here: it only repeats Ride Home. @returns {any[]} */
function waysOn(room){ const s=scene(),rooms=EXP.map.rooms;
 if(s.busy||s.curioChoice||s.ended||EXP.combat||EXP.roadLeg||EXP.over)return [];
 if((room.type==='battle'||room.type==='boss')&&!room.cleared&&s.suppressAuto!==room.id)return [];
 if(isExterior()){ const loc=locationBoardOf(room);
  const on=EXP.map.adj[room.id].map(id=>rooms[id]).filter(Boolean).sort((a,b)=>(a.branchIdx??1)-(b.branchIdx??1));
  return loc?[loc,...on]:on; }
 const back=intBackId(room.id);
 if(!summitOn())return intDoors(room.id,back).filter(d=>d.id!=null).map(d=>rooms[d.id]);
 const ids=EXP.map.adj[room.id]; return [...ids.filter(id=>id===back),...ids.filter(id=>id!==back)].map(id=>rooms[id]); }
/** What a way says: exactly the words of its board or plaque (the light veils them there, so it veils them here too). */
function wayWords(r,tight){
 if(isExterior()||summitOn()){ const i=extSignInfo(r),[name,...more]=i.lbl.split(' · ');
  return {ic:i.ic,col:i.col,name:r.type==='location'?r.roadName:name,sub:more.join(' · ')}; }
 const sight=doorSight(r),w=doorWords(r,sight);
 return {ic:w.icon,col:sight===2?(EXT_SIGN_META[r.type]||{col:'#ff8a78'}).col:sight?darkKind(r).col:'#b6d2ec',
  name:tight?w.short:w.label,sub:r.cleared&&r.visited&&r.type!=='entrance'?Tx('cleared'):''}; }
/** The plank: one button per way, joined, because they are one choice. '' when there is nowhere to go. */
function wayPlank(room){ const list=waysOn(room),back=isExterior()?null:intBackId(room.id); if(!list.length)return '';
 const one=r=>{ const aria=esc(doorName(r.id));
  if(r.id===back)return uiBtn({act:'goWay',a1:r.id,aria,cls:'way back',
   label:`<span class="way-ic">◀</span><span class="ac-sub">${Tx('Back')}</span>`});
  const w=wayWords(r,list.length>3);
  const icon=w.ic==='·'?'':`<span class="way-ic" style="color:${w.col}">${w.ic}</span>`; // a quiet way has no mark
  return uiBtn({act:'goWay',a1:r.id,aria,cls:'way',label:`${icon}<span class="ac-txt"><span class="ac-name">${esc(w.name)}</span>${
   w.sub?`<span class="ac-sub">${esc(w.sub)}</span>`:''}</span>`}); };
 const n=list.length,fit=n>4?' many':n>2?(n===4&&back==null?' three four':' three'):''; // how tight the parts are set on a phone
 return `<div class="ways${fit}" role="group" aria-label="${Tx('Ways on')}">${list.map(one).join('')}</div>`; }
let _wayAt='';
/** Walking on never asks, so a plank that has just risen takes no taps for a moment (a late tap was meant for something else). */
function wayGuard(room,on){ const at=on?`${EXP.turns}|${room.id}`:''; if(at&&at!==_wayAt)dockHold(); _wayAt=at; }
/** The board or door of the way under the finger (or mouse, or keyboard focus) lights up; sliding off puts it out. */
function wayLight(e){ const s=scene();
 const off=/^(pointerleave|pointercancel|focusout)$/.test(e.type)||(e.type==='pointerup'&&e.pointerType!=='mouse');
 const at=off?null:e.type==='focusin'?e.target:document.elementFromPoint(e.clientX,e.clientY),b=at&&at.closest&&at.closest('.way');
 const id=b?actArg(b.dataset.a1):null; if(id==null&&!s.wayLit)return;
 s.wayLit=id!=null; s.hoverDoor=id; s.kbDoor=false; }
function wayListen(){ const bar=$('#action-bar');
 for(const t of ['pointerdown','pointermove','pointerup','pointercancel','pointerleave','focusin','focusout'])
  bar.addEventListener(t,wayLight); }
function goWay(id){ const s=scene(); if(!EXP||s.busy)return; s.wayLit=false; s.hoverDoor=null;
 if(G.tut&&G.tut.doors)tut('retreat',RETREAT_TIP);
 moveToRoom(id); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({goWay});
