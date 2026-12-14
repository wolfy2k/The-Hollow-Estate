/* The Hollow Estate — Ještěd · js/expedition-input.js
   Pointer/keyboard input inside expeditions and combat target cycling.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ---------- input ---------- */
/* Generous, nearest-wins target picking: full sprite height plus padding,
   and among overlapping neighbours the closest combatant is chosen. */
function pickUnit(p,cands){ let best=null,bd=1e9;
 for(const u of cands){ if(u.dead)continue;
  const h=UH(u),dx=p.x-u.x,dy=p.y-(u.y-h*.5);
  if(Math.abs(dx)>Math.max(46,L.spacing*.62))continue;
  if(p.y<u.y-h-34||p.y>u.y+34)continue;
  const d=(dx/(L.spacing*.6))**2+(dy/(h*.55))**2;
  if(d<bd){bd=d;best=u;} }
 return best; }
const RETREAT_TIP='Retreat (top right) works between fights. On the road, it drops '
 +Math.round((1-TUNE.exterior.retreatGoldKeep)*100)+'% of carried gold — camps and Signal Flares are safer. In a fight, use Flee.';
function onCanvasMove(e){ const s=scene(),cv=$('#game'); if(!cv||!EXP)return;
 const p=toVirtual(cv,e.clientX,e.clientY);
 s.hoverDoor=null; s.kbDoor=false; s.hoverUid=null; s.hoverObj=false;
 if(!EXP.combat){ const onObj=s.objectRect&&p.x>=s.objectRect.x&&p.x<=s.objectRect.x+s.objectRect.w&&p.y>=s.objectRect.y&&p.y<=s.objectRect.y+s.objectRect.h;
  s.hoverObj=!!onObj;
  const d=onObj?null:s.doors.find(d=>p.x>=d.x&&p.x<=d.x+d.w&&p.y>=d.y&&p.y<=d.y+d.h);
  if(d){ s.hoverDoor=d.id; if(G.tut&&G.tut.doors)tut('retreat',RETREAT_TIP); } cv.style.cursor=d||onObj?'pointer':'default'; }
 else { const C=EXP.combat,targeting=C.phase==='player'&&C.selSkill!=null;
  const u=pickUnit(p,targeting?validTargets(activeUnit(),curSkill()):allUnits());
  if(u)s.hoverUid=u.uid;
  cv.style.cursor=u&&(targeting||C.phase==='player')?'pointer':'default';
  if(targeting)renderPreview(); } }
function onCanvasTap(e){ const s=scene(),cv=$('#game'); if(!cv||!EXP||s.ended)return;
 audio();
 const p=toVirtual(cv,e.clientX,e.clientY);
 if(s.busy||(EXP.combat&&EXP.combat.phase==='anim')){ s.skip=true;
  setTimeout(()=>s.skip=false,420); return; }
 if(EXP.combat){ const C=EXP.combat;
  if(C.phase==='player'&&C.selSkill!=null){
   const u=pickUnit(p,validTargets(activeUnit(),curSkill()));
   if(u){ executeSkill(activeUnit(),curSkill(),[u]); return; }
   C.selSkill=null; s.selTargetUid=null; hint(''); updateHUD(); return; }
  const u=pickUnit(p,allUnits());
  if(u)unitInfo(u);
  return; }
 // exploration taps: the curio object stands in front of the door row,
 // so a tap on the object itself wins over the door behind it; the
 // door's plaque and visible leaves remain tappable around it
 if(s.objectRect&&p.x>=s.objectRect.x&&p.x<=s.objectRect.x+s.objectRect.w&&p.y>=s.objectRect.y&&p.y<=s.objectRect.y+s.objectRect.h){
  approachObject(); return; }
 const d=s.doors.find(d=>p.x>=d.x&&p.x<=d.x+d.w&&p.y>=d.y&&p.y<=d.y+d.h);
 if(d){ if(G.tut&&G.tut.doors)tut('retreat',RETREAT_TIP); moveToRoom(d.id); return; }
}
document.addEventListener('keydown',e=>{ if(UI.screen!=='expedition'||!EXP)return;
 const s=scene(),C=EXP.combat;
 // a modal owns the keyboard; a focused button keeps its own Enter/Space
 if($('#modal-root').innerHTML&&e.key!=='Escape')return;
 const tag=e.target&&e.target.tagName;
 if((e.key===' '||e.key==='Enter')&&e.target&&e.target.closest&&e.target.closest('button,input,select,[role="button"]'))return;
 if(/INPUT|TEXTAREA|SELECT/.test(tag||''))return;
 if(EXP.over)return;
 if(e.key==='m'||e.key==='M'){toggleMap();return;}
 if(e.key==='l'||e.key==='L'){toggleLight();return;}
 if(e.key==='Escape'){ if(s.mapOpen){toggleMap();return;} if(s.lightOpen){toggleLight();return;}
  if(C&&C.selSkill!=null){C.selSkill=null;hint('');updateHUD();} return; }
 if(C&&C.phase==='player'){
  if(['1','2','3','4','5'].includes(e.key)){selectSkill(+e.key-1);return;}
  if(e.key===' '||e.key==='Enter'){e.preventDefault();confirmSkill();return;}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cycleTarget(e.key==='ArrowRight'?1:-1);return;}
  return; }
 if(!C&&!s.busy){
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();cycleDoor(e.key==='ArrowDown'?1:-1);return;}
  if((e.key===' '||e.key==='Enter')&&s.kbDoor&&s.doors.some(d=>d.id===s.hoverDoor)){e.preventDefault();
   const id=s.hoverDoor; s.kbDoor=false; s.hoverDoor=null; moveToRoom(id); return;}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();walkDirection(e.key==='ArrowRight'?1:-1);}
  if(e.key===' '||e.key==='Enter'){e.preventDefault();
   const room=EXP.map.rooms[EXP.room];
   const hasRoadObj=isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'&&s.extRoadObj;
   // at a camp Enter never rides home (that ends the run): it highlights a board, a second Enter marches there
   if(extAtCamp()&&!s.curioChoice&&!hasRoadObj){ cycleDoor(1); return; }
   if(s.curioChoice||hasRoadObj||((room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared))approachObject();} }
});
/** ↑/↓ outside combat: highlight the next signpost board / door (every board is reachable, not only the outer two);
    Enter then marches there. The choice is announced for screen readers. */
function cycleDoor(dir){ const s=scene(),ids=(s.doors||[]).map(d=>d.id); if(!ids.length)return;
 let i=ids.indexOf(s.hoverDoor); i=i<0?(dir>0?0:ids.length-1):(i+dir+ids.length)%ids.length;
 s.hoverDoor=ids[i]; s.kbDoor=true; SFX.click();
 const txt=`${doorName(ids[i])} (${i+1} of ${ids.length})`; hint(txt+' · Enter to go'); srSay(txt+'. Press Enter to go.'); }
/** Spoken/hint name of a signpost board or door. */
function doorName(id){ if(typeof id==='string'&&id.startsWith('loc:')){ const l=locationById(id.slice(4)); return 'New discovery: '+(l?l.n:'unknown'); }
 const r=EXP.map.rooms[id]; if(!r)return 'Door';
 if(isExterior())return `${r.roadName||'Forest Track'} — ${extSignInfo(r).lbl}`;
 return r.visited?`Door to ${roomTitle(r)}`:'Unexplored door'; }
function cycleTarget(dir){ const C=EXP.combat,s=scene();
 if(!C||C.selSkill==null)return;
 const targets=validTargets(activeUnit(),curSkill()); if(!targets.length)return;
 let i=targets.indexOf(previewTarget(targets));
 i=(i+dir+targets.length)%targets.length;
 s.selTargetUid=targets[i].uid; s.hoverUid=targets[i].uid; renderPreview(); SFX.click(); }
function confirmSkill(){ const C=EXP.combat;
 if(!C||C.phase!=='player'||C.selSkill==null)return;
 const u=activeUnit(),sk=curSkill();
 if(!u||!sk||skillDisabledReason(u,sk))return;
 const targets=validTargets(u,sk);
 if(sk.to==='self'||sk.to==='allE'||sk.to==='allA'){executeSkill(u,sk,targets);return;}
 const t=previewTarget(targets);
 if(t)executeSkill(u,sk,[t]); }
function walkDirection(dir){
 if(isExterior()){
  const adj=(EXP.map.adj[EXP.room]||[]).map(id=>EXP.map.rooms[id]).filter(Boolean)
   .sort((a,b)=>(a.branchIdx??1)-(b.branchIdx??1));
  if(!adj.length)return;
  const pickR=dir<0?adj[0]:adj[adj.length-1];
  moveToRoom(pickR.id); return;
 }
 const spots=doorSpots();
 const cand=spots.filter(d=>dir>0?!d.left:d.left);
 if(!cand.length){hint(dir>0?'No door that way — try the map (M).':'No door that way.');return;}
 const unexplored=cand.find(d=>!EXP.map.rooms[d.id].visited);
 moveToRoom((unexplored||cand[0]).id); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({confirmSkill});
