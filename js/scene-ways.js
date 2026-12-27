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
/* ---- One icon for one thing ----
   The rules name what waits somewhere by a mark (extSignInfo, darkKind, doorWords: '⚔', '◆' ...). Nobody ever sees that mark: signposts,
   plaques, both maps, their legends and the bottom bar all draw the same line icon for it (BAR_ICONS). */
const WAY_ICONS={'⚔':'swords','✦':'spark','✧':'glint','◆':'chest','☾':'moon','♙':'traveller','⛺':'tent','♜':'skull','☠':'skull',
 '✝':'cross','⚑':'flag','✺':'fire','?':'ask','⌂':'door'};
/** The icon of a mark; '·' (nothing special) is a track out of doors, a door inside. */
function wayIcon(ic){ return WAY_ICONS[ic[0]]||(isExterior()||summitOn()?'trail':'door'); }
/** A mark as HTML: its icon, once for every sword. */
function wayMark(ic){ return `<span class="wm" data-n="${ic.length}">${barIcon(wayIcon(ic)).repeat(ic.length)}</span>`; }
const _wayPics=new Map();
/** An icon as a small picture for the canvas, painted once per colour. */
function wayPic(name,col){ const key=name+col; let c=_wayPics.get(key); if(c)return c;
 c=document.createElement('canvas'); c.width=c.height=72; const g=c.getContext('2d'); g.scale(3,3);
 g.lineCap='round'; g.lineJoin='round'; const lines=[...BAR_ICONS[name].matchAll(/ d="([^"]+)"/g)].map(m=>new Path2D(m[1]));
 for(const m of BAR_ICONS[name].matchAll(/cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)){
  const p=new Path2D(); p.arc(+m[1],+m[2],+m[3],0,6.283); lines.push(p); }
 // a dark edge first, like the lettering has
 for(const [ink,w] of [['rgba(6,4,2,.9)',4.6],[col,2.2]]){ g.strokeStyle=ink; g.lineWidth=w; lines.forEach(p=>g.stroke(p)); }
 _wayPics.set(key,c); return c; }
onCanvasesLost(()=>_wayPics.clear());
/** Width of a mark drawn `size` high, and the mark itself with its left edge at x, its middle at y. */
function wayMarkWidth(ic,size){ return size*(1+.8*(ic.length-1)); }
function drawWayMark(ctx,ic,x,y,size,col){ const pic=wayPic(wayIcon(ic),col);
 for(let i=0;i<ic.length;i++)ctx.drawImage(pic,x+i*size*.8,y-size/2,size,size); }
/** What a way says: the first words of its board or plaque, so the light that veils them there veils them here too. The rest
    (gold, hints) stays on the board: this is the control, the scene is the information. */
function wayWords(r){ const out=isExterior()||summitOn();
 if(out){ const i=extSignInfo(r);
  return {icon:r.type==='location'?'gate':wayIcon(i.ic),col:i.col,name:i.short||i.lbl.split(' · ')[0]}; }
 const sight=doorSight(r),w=doorWords(r,sight);
 return {icon:wayIcon(w.icon),name:w.short,
  col:sight===2?(EXT_SIGN_META[r.type]||{col:'#ff8a78'}).col:sight?darkKind(r).col:'#b6d2ec'}; }
/** The pouches of the ways on ('' = nowhere to go now). A cleared room wears the tick its door wears. */
function wayPouches(room){ const back=isExterior()?null:intBackId(room.id);
 return waysOn(room).map(r=>{ const home=r.id===back,w=home?{icon:'back',name:Tx('Back'),col:''}:wayWords(r);
  const done=!home&&!isExterior()&&!summitOn()&&r.cleared&&r.visited;
  return pouchBtn({act:'goWay',a1:r.id,aria:esc(doorName(r.id)),art:barIcon(w.icon),n:done?'✓':null,name:esc(w.name),
   cls:`way${home?' home':w.icon==='ask'?' ask':''}`,attrs:w.col?`style="--way:${w.col}"`:''}); }).join(''); }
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
function goWay(id){ const s=scene(); if(!EXP||s.busy)return; s.wayLit=false; s.hoverDoor=null; tipDone();
 if(G.tut&&G.tut.doors)tut('retreat',RETREAT_TIP);
 moveToRoom(id); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({goWay});
