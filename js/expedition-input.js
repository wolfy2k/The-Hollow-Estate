/* The Hollow Estate · js/expedition-input.js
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
  if(Math.abs(dx)>Math.max(30,L.spacing*.5))continue; // a unit owns exactly its own spacing
  if(p.y<u.y-h-34||p.y>u.y+34)continue;
  const d=(dx/(L.spacing*.6))**2+(dy/(h*.55))**2;
  if(d<bd){bd=d;best=u;} }
 return best; }
const RETREAT_TIP=Tx('Retreat (top right) works between fights. On the road, it drops {pct}% of carried gold — camps and Signal '
  +'Flares are safer. In a fight, use Flee (but not from a boss or a prisoner’s keepers).',
  {pct:Math.round((1-TUNE.exterior.retreatGoldKeep)*100)});
function onCanvasMove(e){ const s=scene(),cv=$('#game'); if(!cv||!EXP||lookDrag(e))return;
 const p=toVirtual(cv,e.clientX,e.clientY),armed=s.hoverObj;
 s.hoverDoor=null; s.kbDoor=false; s.hoverUid=null; s.hoverPlate=null; s.hoverObj=false; s.hoverOnward=hitOnward(p);
 if(!EXP.combat){ const onObj=s.objectRect&&p.x>=s.objectRect.x&&p.x<=s.objectRect.x+s.objectRect.w&&p.y>=s.objectRect.y&&p.y<=s.objectRect.y+s.objectRect.h;
  // a finger arms the object by its first tap, never by sliding
  s.hoverObj=s.curioChoice&&e.pointerType==='touch'?armed:!!onObj&&!s.hoverOnward;
  const pl=!onObj&&!s.hoverOnward&&!s.busy?hitHeroPlate(p):null;
  if(pl)s.hoverPlate=pl;
  const d=onObj||pl?null:s.doors.find(d=>p.x>=d.x&&p.x<=d.x+d.w&&p.y>=d.y&&p.y<=d.y+d.h);
  if(d){ s.hoverDoor=d.id; if(G.tut&&G.tut.doors)tut('retreat',RETREAT_TIP); }
  cv.style.cursor=d||onObj||pl||s.hoverOnward?'pointer':'default'; }
 else { const C=EXP.combat,targeting=C.phase==='player'&&C.selSkill!=null;
  const pl=!targeting&&C.phase!=='anim'?hitHeroPlate(p):null;
  if(pl)s.hoverPlate=pl;
  const u=pl?null:pickUnit(p,targeting?validTargets(activeUnit(),curSkill()):allUnits());
  if(u)s.hoverUid=u.uid;
  cv.style.cursor=pl||(u&&(targeting||C.phase==='player'))?'pointer':'default';
  if(targeting)renderPreview(); } }
/** A lifted finger points at nothing: whatever it lit goes out (a mouse still rests there; an object the first tap armed stays so). */
function canvasLetGo(e){ const s=scene(); if(e.pointerType!=='touch')return;
 s.hoverDoor=null; s.hoverUid=null; s.hoverPlate=null; s.hoverOnward=false; if(!s.curioChoice)s.hoverObj=false; }
/* A window the stage opens (a place's sign, the carriage) stands there before the browser sends the click of that same tap, and a touch
   click goes to whatever lies under the finger by then: the new window, which it would close or press. So a click whose press began
   on the stage reaches nothing else (a mouse click stays on the stage by itself; keyboard and scripted clicks have detail 0). */
let _stagePress=false;
document.addEventListener('pointerdown',e=>{ _stagePress=e.target===$('#game'); },true);
document.addEventListener('click',e=>{ const own=_stagePress&&e.detail>0&&e.target!==$('#game'); _stagePress=false;
 if(own){ e.preventDefault(); e.stopPropagation(); } },true);
/** Start hurrying (skip current anim / run during a walk) and reset the debounce timer so rapid taps extend it cleanly. */
let _skipT=0;
function hurryTap(s){ s.skip=true; startRun(s); clearTimeout(_skipT);
 _skipT=setTimeout(()=>{ s.skip=false; },420); } // check-ok: real-time input debounce
/** Press: skipping animations acts at once; every other tap only records what was pressed (and previews it).
    Release commits it, so sliding a finger off a target cancels. */
function onCanvasTap(e){ const s=scene(),cv=$('#game'); if(!cv||!EXP||s.ended||zoomHeld())return; lookPress(e);
 if(replaying())return replayTap(e);
 audio(); s.press=null;
 const p=toVirtual(cv,e.clientX,e.clientY);
 if(s.busy||(EXP.combat&&EXP.combat.phase==='anim')){
  if(freedNow()){ s.skip=true; return; } // a rescue runs to its end (freePrisoner lets go of it)
  if(msgHolding()&&msgSkip())return; // paused in msgHold(): this tap ends the event without skipping what follows
  hurryTap(s); return; }
 try{ cv.setPointerCapture(e.pointerId); }catch(err){} // a release outside the canvas still arrives here
 let unit=null,plate=null;
 if(EXP.combat){ const C=EXP.combat,targeting=C.phase==='player'&&C.selSkill!=null;
  plate=!targeting?hitHeroPlate(p):null;
  unit=plate?null:pickUnit(p,targeting?validTargets(activeUnit(),curSkill()):allUnits());
  if(targeting&&unit){ s.hoverUid=unit.uid; s.selTargetUid=unit.uid; renderPreview(); } } // show the hit/crit preview while held
 else plate=hitHeroPlate(p);
 if(s.curioChoice&&!hitObject(p))s.hoverObj=false; // tapping elsewhere disarms the object
 s.press={x:p.x,y:p.y,uid:unit?unit.uid:null,plate,door:hitDoor(p),obj:hitObject(p),onward:hitOnward(p)}; }
/** The "Continue road" marker beside a roadside find (drawn whenever the find stands on the road and the party is idle). */
function hitOnward(p){ const s=scene(),o=s.busy?null:s.onwardRect; return !!o&&p.x>=o.x&&p.x<=o.x+o.w&&p.y>=o.y&&p.y<=o.y+o.h; }
function hitObject(p){ const o=scene().objectRect; return !!o&&p.x>=o.x&&p.x<=o.x+o.w&&p.y>=o.y&&p.y<=o.y+o.h; }
function hitDoor(p){ const d=scene().doors.find(d=>p.x>=d.x&&p.x<=d.x+d.w&&p.y>=d.y&&p.y<=d.y+d.h); return d?d.id:null; }
/** A hero's nameplate above their head (exploration or combat): returns the hero id, or null. */
function hitHeroPlate(p){ const s=scene(); if(s.busy)return null;
 if(EXP.combat){ for(const u of EXP.combat.heroes){ if(u.dead||!u.hero||!u._plate||!(u.plateA>.02))continue;
  const r=u._plate; if(p.x>=r.x-r.w/2&&p.x<=r.x+r.w/2&&p.y>=r.top&&p.y<=r.bot)return u.hero.id; } return null; }
 for(const r of s.heroPlates||[]){ if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h)return r.id; } return null; }
/** The browser took the touch over (a long slide): as if the finger had slid off, so the target it had marked is let go too. */
function onCanvasCancel(e){ const s=scene(),pr=s.press; s.press=null; canvasLetGo(e); if(!EXP||!EXP.combat)return;
 if(pr&&pr.uid&&s.selTargetUid===pr.uid)s.selTargetUid=null; renderPreview(); }
function onCanvasRelease(e){ const s=scene(),cv=$('#game'),pr=s.press; s.press=null; LOOK.press=null; canvasLetGo(e);
 if(!pr||!cv||!EXP||s.ended||s.busy)return;
 const p=toVirtual(cv,e.clientX,e.clientY);
 if(EXP.combat){ const C=EXP.combat; if(C.phase==='anim')return;
  if(C.phase==='player'&&C.selSkill!=null){
   const u=pickUnit(p,validTargets(activeUnit(),curSkill()));
   if(u){ useSkillOn(u); return; }
   if(pr.uid){ s.hoverUid=null; s.selTargetUid=null; renderPreview(); return; } // slid off the target: cancel, keep the skill
   C.selSkill=null; s.selTargetUid=null; hint(''); updateHUD(); return; }
  if(pr.plate&&hitHeroPlate(p)===pr.plate){ expHeroOpen(pr.plate); return; }
  const u=pickUnit(p,allUnits());
  if(u&&u.uid===pr.uid)unitInfo(u);
  return; }
 if(pr.onward&&hitOnward(p)){ SFX.click(); leaveCurio(); return; }
 // exploration: the curio object stands in front of the door row, so the object wins; press and release must agree
 if(pr.obj&&hitObject(p)){ // the first touch tap only arms the object (label shows the action), the second confirms
  if(s.curioChoice){
   if(s.hoverObj){ const c=activeCurio(); resolveCurio(!!(c&&c.item&&(EXP.prov[c.item]||0)>0)); return; } // mouse: label said "Click · Use"
   s.hoverObj=true; msgNote(Tx('Tap the object again to confirm, or choose below')); SFX.click(); return; } // touch: first tap arms it
  approachObject(); return; }
 if(pr.plate&&hitHeroPlate(p)===pr.plate){ expHeroOpen(pr.plate); return; }
 const id=hitDoor(p);
 if(id!=null&&!pr.obj&&id===pr.door){ if(G.tut&&G.tut.doors)tut('retreat',RETREAT_TIP); moveToRoom(id); } }
function expeditionKey(e){ if(UI.screen!=='expedition'||!EXP)return;
 const s=scene(),C=EXP.combat;
 // a modal owns the keyboard; a focused button keeps its own Enter/Space
 if($('#modal-root').innerHTML&&e.key!=='Escape')return;
 const tag=e.target&&e.target.tagName;
 if((e.key===' '||e.key==='Enter')&&e.target&&e.target.closest&&e.target.closest('button,input,select,[role="button"]'))return;
 if(/INPUT|TEXTAREA|SELECT/.test(tag||''))return;
 if(EXP.over)return;
 if(replaying())return replayKey(e);
 if(e.key==='m'||e.key==='M'){toggleMap();return;}
 if(e.key==='l'||e.key==='L'){toggleLight();return;}
 if(e.key==='i'||e.key==='I'){toggleLoot();return;}
 // what is open or asks goes first, as with the phone's Back (onBackButton)
 if(e.key==='Escape'){ if(s.mapOpen){toggleMap();return;} if(s.lightOpen){toggleLight();return;} if(s.lootOpen){toggleLoot();return;}
  if(s.retreatConfirm){cancelRetreat();return;} }
 // an event is read; on the player's turn Space and Enter belong to the chosen skill
 if(e.key==='Escape'&&msgSkip()){ e.preventDefault(); return; }
 if((e.key===' '||e.key==='Enter')&&!(C&&C.phase==='player')){
  if(s.busy||(C&&C.phase==='anim')){
   e.preventDefault(); if(freedNow()){ s.skip=true; return; }
   if(msgHolding()&&msgSkip())return;
   if(!e.repeat)hurryTap(s); return; }
  if(msgSkip()){ e.preventDefault(); return; } }
 if(e.key==='Escape'){
  if(C&&C.selSkill!=null){C.selSkill=null;hint('');updateHUD();return;}
  if(!msgTap())hideGuide(); return; } // then the panel: a gain or a tip
 if(C&&C.phase==='player'){
  if(['1','2','3','4','5'].includes(e.key)){selectSkill(+e.key-1);return;}
  if(e.key===' '||e.key==='Enter'){e.preventDefault();confirmSkill();return;}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cycleTarget(e.key==='ArrowRight'?1:-1);return;}
  return; }
 if(!C&&!s.busy){
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();cycleDoor(e.key==='ArrowDown'?1:-1);return;}
  if((e.key===' '||e.key==='Enter')&&s.kbDoor&&s.doors.some(d=>d.id===s.hoverDoor)){e.preventDefault();
   const id=s.hoverDoor; s.kbDoor=false; s.hoverDoor=null; tipDone(); moveToRoom(id); return;}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();walkDirection(e.key==='ArrowRight'?1:-1);}
  if(e.key===' '||e.key==='Enter'){e.preventDefault();
   const room=EXP.map.rooms[EXP.room];
   const hasRoadObj=isExterior()&&EXP.roadLeg&&EXP.roadLeg.eventKind==='curio'&&s.extRoadObj;
   // at a camp Enter never rides home (that ends the run): it highlights a board, a second Enter marches there
   if(extAtCamp()&&!s.curioChoice&&!hasRoadObj){ cycleDoor(1); return; }
   if(s.curioChoice||hasRoadObj||blockHere()||(roomHasThing(room)&&!room.cleared))approachObject();} }
}
document.addEventListener('keydown',expeditionKey);
/** ↑/↓ outside combat: highlight the next signpost board / door (every board is reachable, not only the outer two);
    Enter then marches there. The choice is announced for screen readers. */
function cycleDoor(dir){ const s=scene(),ids=(s.doors||[]).map(d=>d.id); if(!ids.length)return;
 let i=ids.indexOf(s.hoverDoor); i=i<0?(dir>0?0:ids.length-1):(i+dir+ids.length)%ids.length;
 s.hoverDoor=ids[i]; s.kbDoor=true; SFX.click();
 const txt=Tx('{doorName} ({x} of {length})',{doorName:doorName(ids[i]),x:i+1,length:ids.length});
 msgNote(`${txt} · ${Tx('Enter to go')}`); }
/** Spoken/hint name of a signpost board or door. */
function doorName(id){ if(typeof id==='string'&&id.startsWith('loc:')){ const l=locationById(id.slice(4)); return Tx('Enter {place}',{place:l?l.n.replace(/^The /,'the '):Tx('unknown')}); }
 if(String(id)==='end')return Tx('The way home');
 const r=EXP.map.rooms[id]; if(!r)return Tx('Door');
 if(isExterior()){ const i=extSignInfo(r);
  const was=[i.was,i.wasPay].filter(Boolean).join(', '),bet=i.bet?`, ${Tx('if you win the wager')}`:'';
  return `${signTitle(r)} — ${i.lbl}${bet}${was?`, ${Tx('it was {x}',{x:was})}`:''}`; }
 if(intOn()&&id===intBackId(EXP.room))return Tx('Back to {roomTitle}',{roomTitle:roomTitle(r)});
 if(summitOn())return `${summitTrail(r)} — ${summitSignInfo(r).lbl}`;
 const sight=doorSight(r); // says what the plaque over the door shows
 return sight===2?Tx('Door to {roomTitle}',{roomTitle:roomTitle(r)}):sight?Tx('Unexplored door: {kind}',{kind:darkKind(r).lbl})
  :Tx('Unexplored door'); }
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
 const t=previewTarget(validTargets(u,sk)); if(t)useSkillOn(t); }
/** The chosen skill goes off at the unit aimed at (a tap, Use or Enter); one that hits many takes everyone it reaches. */
function useSkillOn(t){ const u=activeUnit(),sk=curSkill();
 executeSkill(u,sk,hitsMany(sk)?validTargets(u,sk):[t]); }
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
 if(!cand.length){
  msgNote(dir>0?Tx('A dead end: the only way is back.'):Tx('No way on there.'));return;}
 const unexplored=cand.find(d=>!EXP.map.rooms[d.id].visited);
 moveToRoom((unexplored||cand[0]).id); }
/* controls reachable via data-act (see core.js registerFns) */
registerFns({confirmSkill});
