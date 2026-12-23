/* The Hollow Estate · js/scene-ways.js
   The ways on in the walking belt: every signpost board, door and trail of the scene as a pouch, an icon over one word.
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
/** The line icon for the mark a board or plaque shows ('·' = nothing special: a track or a room). */
const WAY_ICONS={'⚔':'swords','✦':'spark','✧':'spark','◆':'chest','☾':'moon','⛺':'tent','♜':'skull','☠':'skull','✝':'cross','⚑':'flag',
 '✺':'fire','?':'ask','⌂':'door'};
/** What a way says: the first words of its board or plaque, so the light that veils them there veils them here too. The rest
    (gold, hints) stays on the board: this is the control, the scene is the information. */
function wayWords(r){ const out=isExterior()||summitOn();
 if(out){ const i=extSignInfo(r);
  return {icon:r.type==='location'?'gate':WAY_ICONS[i.ic[0]]||'trail',col:i.col,name:i.short||i.lbl.split(' · ')[0]}; }
 const sight=doorSight(r),w=doorWords(r,sight);
 return {icon:WAY_ICONS[w.icon]||'door',name:w.short,
  col:sight===2?(EXT_SIGN_META[r.type]||{col:'#ff8a78'}).col:sight?darkKind(r).col:'#b6d2ec'}; }
/** The pouches of the ways on ('' = nowhere to go now). A cleared room wears the tick its door wears. */
function wayPouches(room){ const back=isExterior()?null:intBackId(room.id);
 return waysOn(room).map(r=>{ const home=r.id===back,w=home?{icon:'back',name:Tx('Back'),col:''}:wayWords(r);
  const done=!home&&!isExterior()&&!summitOn()&&r.cleared&&r.visited;
  return uiBtn({act:'goWay',flat:true,a1:r.id,aria:esc(doorName(r.id)),
   cls:`pouch way${home?' home':w.icon==='ask'?' ask':''}`,attrs:w.col?`style="--way:${w.col}"`:'',
   label:`${barIcon(w.icon)}${done?'<b class="dock-n">✓</b>':''}<span class="pouch-l">${esc(w.name)}</span>`}); }).join(''); }
let _wayAt='';
/** Walking on never asks, so a belt that has just risen takes no taps for a moment (a late tap was meant for something else). */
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
