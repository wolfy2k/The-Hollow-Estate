/* The Hollow Estate — Ještěd · js/expedition-exterior.js
   Endless exterior expedition ("The Ještěd Road"): lazy forward-only
   crossroads generator, depth scaling, two-phase road legs, and extraction.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_ROAD_NAMES=[
 'Old Timber Track','Ridge Switchback','Frozen Millway','Birch Hollow',
 'Hunter’s Trace','Cairn Ridge','Sunken Cartway','Spruce Narrows',
 'Chapel Lane','Windbreak Pass','Charcoal Path','Frosty Ford',
 'Ravine Cut','Snowdrift Bend','Wolf Run','Quarry Road'
];
function isExterior(){ return !!(EXP&&EXP.mode==='exterior'); }
function exteriorDepthBonus(depth){ // heirlooms trickle: 1◆ from 5 steps, 1♟ from 8, +1/6 steps, cap 2+2
 const d=Math.max(0,depth||0),T=TUNE.exterior;
 return {
  gold:d*T.depthBonusGold,
  crests:d>=T.depthBonusHeirloomAt?Math.min(2,1+Math.floor((d-T.depthBonusHeirloomAt)/6)):0,
  busts:d>=T.depthBonusHeirloomAt+3?Math.min(2,1+Math.floor((d-T.depthBonusHeirloomAt-3)/6)):0
 };
}
function expandCrossroadsOn(map,roomId){
 const cur=map.rooms[roomId];
 if(!cur||cur.expanded)return;
 cur.expanded=true;
 const nextDepth=(cur.depth||0)+1,T=TUNE.exterior;
 const camp=campAtDepth(nextDepth,map);
 // the junction right before a camp has one road only: every branch would end at the same camp
 // a walled fight (fightWalledChance): two foes boards, no way round, only the fight's size to choose
 const fight=isFightDepth(map,nextDepth),walled=fight&&nextDepth>1&&Math.random()<T.fightWalledChance;
 const count=camp?1:nextDepth===1?3:walled?2:(Math.random()<.55?3:2);
 const branches=count===1?[1]:count===2?[0,2]:[0,1,2];
 const usedNames=new Set([cur.roadName||'']);
 const usedTypes=new Set(); // labels already on this signpost (foes boards differ by threat, see assignThreats)
 let unchartedUsed=0;
 const unchartedMax=Math.min(count-1,1); // one Uncharted board at most, and at least one board stays labelled
 const foeCount=fight?(walled?2:count===2?1:2):0; // else 1 foes board of 2, 2 of 3: the rest skirt the fight
 const foeSlots=new Set([...Array(count).keys()].sort(()=>Math.random()-.5).slice(0,foeCount));
 for(let i=0;i<count;i++){
  const id=map.rooms.length;
  let type=pickExteriorType(nextDepth,usedTypes,foeSlots.has(i),map);
  const uncharted=!camp&&type!=='battle'&&unchartedUsed<unchartedMax&&Math.random()<T.unchartedChance;
  if(uncharted){ unchartedUsed++; type=pickUnchartedType(cur.type==='empty'); }
  else usedTypes.add(type); // an Uncharted board's hidden find does not block a labelled one
  let roadName=camp?'Old Village Post-Road':pick(EXT_ROAD_NAMES);
  for(let tries=0;tries<10&&usedNames.has(roadName);tries++)roadName=pick(EXT_ROAD_NAMES);
  usedNames.add(roadName);
  const bIdx=branches[i];
  const room={
   id,x:nextDepth,y:(cur.y||0)+(bIdx-1)*.95,type,
   depth:nextDepth,roadName,uncharted,expanded:false,branchIdx:bIdx,parent:roomId,
   visited:false,scouted:true,cleared:type==='milestone',
   curio:type==='curio'?pick(EXT_CURIOS).n:null
  };
  if(camp)room.camp=camp;
  map.rooms.push(room);
  map.adj.push([]);
  map.adj[roomId].push(id);
  map.edges.push([roomId,id]);
  map.depth.push(nextDepth);
 }
 assignThreats(map.rooms.slice(-count));
}
function expandCrossroads(roomId){
 if(!EXP||!EXP.map)return;
 expandCrossroadsOn(EXP.map,roomId);
}
/** Map of a run starting at the village edge (startCamp 0) or at camp N (a camp room with its number). Each run rolls its
    own camp layout (campSeed: camps lie campGap apart), so camp N sits at a different depth every run. */
/** Map for a run from camp N (0 = village edge). The first one rolled is kept in the save (G.path.depart[N]) until a party
    marches out of that place, so turning back and setting out again shows the same signpost: no free reroll. */
function departureMap(startCamp=0){
 const dep=G.path.depart=G.path.depart||{},kept=dep[startCamp],copy=m=>JSON.parse(JSON.stringify(m));
 if(kept&&Array.isArray(kept.rooms))return copy(kept);
 const map=genExteriorMap(startCamp); dep[startCamp]=copy(map); return map;
}
/** The party marches out of its starting place: the trip counts from now, and that place's kept signpost is spent. */
function leaveDeparture(){ if(EXP.departed)return; EXP.departed=true;
 const dep=G.path.depart,sc=EXP.startCamp||0; if(dep){ EXP.keptMap=dep[sc]; delete dep[sc]; } } // an idle trip hands it back
function genExteriorMap(startCamp=0){
 const map={rooms:[],edges:[],adj:[[]],depth:[],campSeed:RI(1,2e9)};
 const d0=campDepthOf(startCamp,map);
 const start={
  id:0,x:d0,y:0,type:startCamp>0?'milestone':'entrance',depth:d0,roadName:startCamp>0?'Old Village Post-Road':'Village Edge',
  uncharted:false,expanded:false,branchIdx:1,parent:-1,
  visited:true,scouted:true,cleared:true,curio:null
 };
 if(startCamp>0){ start.camp=startCamp; start.rested=true; } // the party set out rested: no second rest at the departure camp
 map.rooms.push(start); map.depth.push(d0);
 expandCrossroadsOn(map,0);
 return map;
}
function exteriorRoomTitle(r){
 if(!r)return 'Winter Road';
 if(r.type==='entrance')return 'Village Edge';
 if(r.type==='milestone')return 'Camp '+(r.camp||'');
 if(r.roadName)return r.roadName;
 return {battle:'Contested Crossroads',curio:'Wayside Find',treasure:'Roadside Stash',
  rest:'Hunter’s Lean-To',empty:'Quiet Track'}[r.type]||'Forest Crossroads';
}
function exteriorRoomFlavor(r){
 if(!r)return pickNarr('extRoad');
 if(r.cleared&&r.type==='battle')return 'Tracks churned into red slush. The pines keep their silence.';
 if(r.type==='empty')return 'Nothing here but snow and the next signpost. A quiet stretch, for once.';
 if(r.type==='entrance')return 'The village gate lies behind you. Three tracks lead up toward Ještěd.';
 if(r.type==='milestone')return pickNarr('extCamp');
 if(r.type==='battle')return pickNarr('extAmbush');
 if(r.type==='curio')return 'Half-buried beside the road, waiting for whoever passes with a lantern.';
 if(r.type==='treasure')return 'An estate strongbox wedged under the snowdrift — left by a coach that never arrived.';
 if(r.type==='rest')return 'A timber lean-to out of the ridge wind, with dry pine needles and an old fire-ring.';
 return pickNarr('extRoad');
}
/* Torch drain & winter cold tick once per exterior road segment. */
function extStepTorch(to){
 const T=TUNE.exterior,mul=isQuietTrack(to)?T.quiet.torchMul:1;
 EXP.torch=clamp(EXP.torch-Math.round(RI(...T.torchStep)*mul),0,100);
 if(EXP.torch<TUNE.torch.bright)tut('torch','The lantern is fading: its glass shows the light left. In Dim light the signposts lose their detail and every step frays nerves; in the Flickering dark you barely know what lies ahead or what foes intend, and in Pitch Black the will-o’-wisps lead you astray. Oil burns anywhere.');
 const st=TUNE.torch.walkStress[torchBand()]; if(st>0)partyHeroes().forEach(h=>addStress(h,st,'the dark')); // by light band
 updateHUD();
}
/* Pre-expand destination crossroads once committed to arriving so its signpost scrolls in cleanly. */
function extPrepareDest(nextId){
 const to=EXP&&EXP.map&&EXP.map.rooms&&EXP.map.rooms[nextId];
 if(!to||to.expanded)return;
 expandCrossroadsOn(EXP.map,nextId);
}
/* Horizontal Kingdom-style road walk: stride locked 1:1 to camX with seamless world-space landmark scrolling. */
async function walkExteriorLeg(fromP,toP,curveDir,fromId,toId,opts={}){
 const s=scene(),z0=s.extZ||0,ph0=s.walkPhase,cam0=s.camX,door0=s.doorOff,pOff0=s.partyOff||0;
 // a leg is walkSteps of the heroes' own steps (a longer road, lenMul, proportionally more), but never so short that
 // the crossroads left behind is still on screen when the next one arrives (half a screen plus a signpost)
 const len=extLegLen(EXP.map.rooms[toId])*(opts.plain?TUNE.exterior.plainLenMul:1),span=Math.max(.1,toP-fromP),zSpan=6.2*span*len;
 const groundDist=Math.round(Math.max(TUNE.exterior.walkSteps*gaitStepPx(),VW*.5+180)*span*len);
 const last={v:Math.floor(ph0/Math.PI)};
 if(opts.enterRoom)extPrepareDest(toId);
 s.walking=1; s.facing=1;
 s.noSkip=isLabelledQuiet(EXP.map.rooms[toId]); s.skip=false; // the long calm road cannot be fast-forwarded
 s.transit={from:fromId,to:toId,dir:1,dist:groundDist,p:fromP,travelled:0,cam0,door0,
  leaveRoadObj:opts.leaveRoadObj||null,enterRoadObj:opts.enterRoadObj||null,enterRoom:!!opts.enterRoom};
 await gaitTween(groundDist,e=>{
  const gP=fromP+span*e;
  const travelled=groundDist*e;
  const settle=1-Math.min(1,e*3);
  s.partyOff=pOff0*settle; s.partyOffT=s.partyOff; s.doorOff=door0*settle;
  s.extZ=z0+zSpan*e;
  s.walkPhase=ph0+gaitPhase(travelled);
  s.camX=cam0+travelled;
  s.extCurve=curveDir*Math.sin(Math.PI*clamp(gP,0,1));
  if(s.transit){ s.transit.p=gP; s.transit.travelled=travelled; }
  stepTick(s,last);
 });
 s.noSkip=false; s.walking=0; s.partyOff=0; s.partyOffT=0; s.doorOff=0; s.approachCam=0;
 if(opts.enterRoom)s.extCurve=0;
}
/* Start a roadside curio encounter mid-leg. */
function startRoadCurio(leg){
 const s=scene(),curio=findCurio(leg.curioName);
 s.extRoadObj={kind:'curio',name:curio.n,p:leg.splitP};
 s.curioChoice=false; s.busy=false; s.transit=null;
 s.partyOff=0; s.partyOffT=0; s.doorOff=0; s.approachCam=0;
 showBanner('ROADSIDE FIND',curio.n,false,1800);
 narrate(curio.d,5200);
 hint(`Tap ${curio.n} to investigate, or continue down the road`);
 save(); updateHUD();
}
/* Start a roadside ambush mid-leg at depth-appropriate tier. */
function enterRoadAmbush(leg){
 const s=scene();
 s.extRoadObj=null; s.curioChoice=false; s.transit=null;
 EXP.foeDepth=EXP.depth||0; // the stretch this leg walks (a leg into a camp still belongs to the stretch before it)
 enterRoomCombat({roadAmbush:true});
}
/** A Quiet Track the board announced (not an Uncharted board that happened to hide nothing): that walk cannot be hurried. */
function isLabelledQuiet(r){ return isQuietTrack(r)&&!r.uncharted; }
/* Forward-only exterior travel with at most 1 roadside event per leg (a curio, or the stretch's one ambush). */
async function moveExteriorTo(nextId){
 const s=scene();
 if(s.busy||EXP.combat||EXP.over||s.ended||EXP.roadLeg)return;
 if(!EXP.map.adj[EXP.room]||!EXP.map.adj[EXP.room].includes(nextId))return; nextId=strayTarget(nextId); // Pitch Black: a wisp
 s.busy=true; s.curioChoice=false; s.retreatConfirm=false; s.mapOpen=false; s.lightOpen=false; s.lootOpen=false; s.hoverDoor=null;
 leaveDeparture();
 hint(isLabelledQuiet(EXP.map.rooms[nextId])?'A long, quiet road… there is no hurrying it':'Marching up the Ještěd road… tap to hurry');
 narrRelease(); // the previous place's line is done
 if(s.partyOff!==0||s.doorOff!==0)await returnWalk();
 const to=EXP.map.rooms[nextId],T=TUNE.exterior;
 const dir=(to.branchIdx!=null?to.branchIdx:1)-1;
 s.zoomT=1; s.focusXT=VW/2; SFX.creak(); updateHUD();
 // optional hidden roadside find (fights come from the per-stretch fight budget, not from the road)
 /** @type {'curio'|'ambush'|null} */ let eventKind=null;
 let curioName='';
 if(isAmbushLeg(EXP.map,to.depth||0))eventKind='ambush';   // the stretch's one planned ambush (isAmbushLeg, expedition-camp.js)
 else if(Math.random()<T.roadCurioChance){ eventKind='curio'; curioName=pick(EXT_CURIOS).n; }
 extStepTorch(to);
 if(!eventKind){
  await walkExteriorLeg(0,1,dir,EXP.room,nextId,{enterRoom:true,plain:!isQuietTrack(to)});
  await arriveExterior(nextId);
  return;
 }
 const splitP=R(T.legSplit[0],T.legSplit[1]);
 EXP.roadLeg={from:EXP.room,to:nextId,branchIdx:to.branchIdx!=null?to.branchIdx:1,
  splitP,eventKind,curioName:curioName||undefined,resolved:false};
 save();
 await walkExteriorLeg(0,splitP,dir,EXP.room,nextId,
  eventKind==='curio'?{enterRoadObj:curioName}:{});
 s.transit=null; s.doorOff=0; s.partyOff=0; s.partyOffT=0; s.busy=false;
 if(eventKind==='curio')startRoadCurio(EXP.roadLeg);
 else enterRoadAmbush(EXP.roadLeg);
}
/* Complete the second half of a road leg after resolving a roadside find or ambush. */
async function resumeExteriorLeg(){
 const s=scene(),leg=EXP.roadLeg;
 if(!leg||!EXP||EXP.over||s.ended)return;
 const leaving=leg.eventKind==='curio'?(leg.curioName||null):null;
 leg.resolved=true; s.extRoadObj=null; s.curioChoice=false; s.busy=true;
 const dir=(leg.branchIdx!=null?leg.branchIdx:1)-1;
 const fromP=clamp(leg.splitP||.5,.2,.8),rem=Math.max(.25,1-fromP);
 hint('Continuing toward the crossroads… tap to hurry'); save(); updateHUD();
 await walkExteriorLeg(fromP,1,dir,leg.from,leg.to,
  {leaveRoadObj:leaving,enterRoom:true});
 const dest=leg.to; EXP.roadLeg=null;
 await arriveExterior(dest);
}
/* Finalize arrival at a new exterior crossroads, update depth/tier, and lazily expand ahead. */
async function arriveExterior(nextId){
 const s=scene(),to=EXP.map.rooms[nextId];
 EXP.prevRoom=EXP.room; EXP.room=nextId; EXP.turns++;
 to.visited=true; to.uncharted=false; EXP.explored++;
 EXP.depth=to.depth!=null?to.depth:(EXP.depth||0)+1;
 EXP.maxDepth=Math.max(EXP.maxDepth||0,EXP.depth);
 EXP.foeDepth=EXP.depth;
 if(!to.expanded){
  expandCrossroads(nextId);
 }
 s.transit=null; s.doorOff=0; s.partyOff=0; s.partyOffT=0;
 s.approachCam=0; s.extCurve=0; s.extRoadObj=null; s.dark=0; s.enterT=1;
 s.zoomT=1; s.focusXT=VW/2; s.busy=false;
 save(); updateHUD();
 if(to.type==='battle'&&!to.cleared){ await gsleep(420); enterRoomCombat(); return; }
 if(to.type==='milestone'){ campArrivalFx(to,campRecordArrival(to)); return; }
 if(isQuietTrack(to)&&!to.cleared)quietTrackCalm(to);
 else narrate(roomFlavor(to),3800);
 if((to.type==='curio'||to.type==='treasure'||to.type==='rest')&&!to.cleared)
  hint('Tap the glowing roadside object to investigate, or follow the signpost');
 else hint('Tap a signpost board to march forward'+kbd('↑/↓ choose, Enter marches · M map'));
}
/** After a flight from a Foes crossroads: back to the signpost before it (the foes keep the road ahead). */
function fallBackToSignpost(parentId){
 const s=scene(),to=EXP.map.rooms[parentId];
 if(!to)return;
 EXP.prevRoom=EXP.room; EXP.room=parentId;
 EXP.depth=to.depth!=null?to.depth:Math.max(0,(EXP.depth||0)-1); EXP.foeDepth=EXP.depth;
 s.extRoadObj=null; s.extCurve=0; s.curioChoice=false; s.approachCam=0;
}
/* Safe extraction from a camp (100% loot + the full road bonus). Internal names keep 'milestone' for save compatibility. */
/** Ride Home ends the expedition, so the button and a tap on the carriage ask first (like Retreat). */
function askRideHome(){ showRideHome(); }
async function extractAtMilestone(){
 const s=scene();
 if(!isExterior()||s.busy||EXP.combat||EXP.roadLeg||EXP.over||s.ended)return;
 const room=EXP.map.rooms[EXP.room];
 if(!room||room.type!=='milestone')return;
 s.busy=true; EXP.extractedBy='milestone'; updateHUD();
 SFX.bell();
 showBanner('BACK TO THE VILLAGE','Safe return with full spoils.',false,1600);
 narrate(pickNarr('extCampHome'),3400);
 await gsleep(750);
 finishExpedition(true);
}
/* Safe extraction from any quiet crossroads at depth >= 1 using a Signal Flare provision. */
async function useFlare(){
 const s=scene();
 if(!isExterior()||s.busy||EXP.combat||EXP.roadLeg||EXP.over||s.ended||s.curioChoice)return;
 const room=EXP.map.rooms[EXP.room];
 if(!room||(room.type==='battle'&&!room.cleared)||room.type==='milestone'||(EXP.depth||0)<=0)return;
 if(!(EXP.prov.flare>0))return;
 EXP.prov.flare--; EXP.extractedBy='flare'; s.busy=true; s.flareT=1.35;
 SFX.sparkle(); SFX.bell(); updateHUD();
 showBanner('SIGNAL FLARE FIRED','A crimson star climbs above the pines.',false,1800);
 narrate(pickNarr('extFlare'),3600);
 await gsleep(1300);
 finishExpedition(true);
}
/* 1-step forward-only tree minimap: visited trail + immediate children, overlap-free at any depth. */
function renderExteriorMinimap(mm,s){
 const rooms=EXP.map.rooms,adj=EXP.map.adj[EXP.room]||[];
 const trail=rooms.filter(r=>r.visited).sort((a,b)=>(a.depth||0)-(b.depth||0));
 // keep last 5 visited nodes so the trail stays spacious even at depth 20+
 const shownTrail=trail.slice(-5);
 const kids=adj.map(id=>rooms[id]).filter(Boolean).sort((a,b)=>(a.branchIdx??1)-(b.branchIdx??1));
 const W=340,H=226,cols=shownTrail.length+1;
 /** @type {Record<number, [number, number]>} */ const pos={};
 shownTrail.forEach((r,i)=>{
  const x=34+(cols>1?(i/(cols-1))*(W-72):0);
  const y=H*.52+Math.sin(i*1.1)*18;
  pos[r.id]=[x,y];
 });
 const curPos=pos[EXP.room]||[W*.65,H*.5];
 const kidX=W-38,kidSpan=kids.length===3?62:52;
 kids.forEach((r,i)=>{
  const off=(i-(kids.length-1)/2)*kidSpan;
  pos[r.id]=[kidX,clamp(H*.5+off,32,H-32)];
 });
 let lines='';
 const edge=(p1,p2,attrs)=>{
  lines+=`<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke-linecap="round" ${attrs}/>`;
 };
 const leg=EXP.roadLeg,onRoad=!!(leg&&!leg.resolved);
 for(let i=1;i<shownTrail.length;i++)edge(pos[shownTrail[i-1].id],pos[shownTrail[i].id],'stroke="#8a7a56" stroke-width="4.5"');
 kids.forEach(r=>{
  const activeLeg=onRoad&&leg.to===r.id;
  edge(curPos,pos[r.id],'stroke="#080706" stroke-width="11"');
  edge(curPos,pos[r.id],activeLeg?'stroke="#ffae5c" stroke-width="6" stroke-dasharray="8 6"'
   :(onRoad?'stroke="#6f5e3e" stroke-width="4.5"':'stroke="#e8c36a" stroke-width="6"'));
 });
 const btns=extMinimapButtons(shownTrail,kids,pos,adj,leg,onRoad,W,H);
 const intro=onRoad
  ?'Stopped mid-road — finish this encounter to reach the next crossroads.'
  :'Forward only — 1 step ahead visible. Tap a dashed gold ring or signpost to march on.';
 mm.innerHTML=`<h3>The Ještěd Road · Crossroads ${EXP.depth||0}</h3><p class="small map-intro">${intro}</p>
  <div class="map-wrap" style="position:relative;width:100%;aspect-ratio:${W}/${H};margin:8px 0 22px">
   <svg viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0;width:100%;height:100%">${lines}</svg>${btns}</div>
  <div class="map-legend">
   <span class="lg"><i class="sw here"></i>You</span>
   <span class="lg"><i class="sw reach"></i>Next step</span>
   <span class="lg"><i class="sw">⌂</i>Camp</span>
   <span class="lg"><i class="sw">?</i>Uncharted</span>
  </div>
  <div class="row" style="justify-content:space-between;margin-top:8px"><span class="small">${extDangerText(EXP.depth)} · ${EXP.explored} crossroads</span><button class="ghost" data-act="toggleMap">Close (M)</button></div>`;
}
/* Build minimap node buttons for the visited trail and immediate branches. */
function extMinimapButtons(shownTrail,kids,pos,adj,leg,onRoad,W,H){
 const typeName={entrance:'Village Edge',battle:'Foes',curio:'Discovery',treasure:'Stash',rest:'Shelter',milestone:'Camp',empty:'Road'};
 const allShown=shownTrail.concat(kids);
 const btns=allShown.map(r=>{
  const [x,y]=pos[r.id],here=r.id===EXP.room,reach=!onRoad&&adj.includes(r.id);
  const activeDest=onRoad&&leg.to===r.id;
  const unk=signHidden(r);
  const icon=unk?'?':r.type==='milestone'||r.type==='entrance'?'⌂':r.type==='battle'?'⚔':r.type==='curio'?'✦':r.type==='treasure'?'◆':r.type==='rest'?'☾':'·';
  const cls=[here?'here':r.visited?'visited':'scouted',r.cleared&&r.visited&&!here?'cleared':'',
   reach?'reachable':'',r.type==='milestone'?'ms-node':'',unk?'uncharted-node':''].join(' ');
  const lbl=unk?'Uncharted track':r.type==='milestone'?'Camp '+(r.camp||''):(r.roadName||typeName[r.type]||'Crossroads');
  const tag=here?`<span class="here-tag ${x/W<.2?'tag-l':x/W>.8?'tag-r':''}">${onRoad?'EN ROUTE':'DEPTH '+(EXP.depth||0)}</span>`:'';
  return `<button class="room-btn ${cls}" style="left:${x/W*100}%;top:${y/H*100}%"
   aria-label="${here?'Current crossroads':activeDest?'Destination en route':reach?'March to':'Visited'}: ${esc(lbl)}"
   ${reach?`data-act="mapMove" data-a1="${r.id}"`:'disabled'}>${icon}${r.cleared&&r.visited&&!here?'<span class="room-check">✓</span>':''}${tag}</button>`;
 }).join('');
 return btns;
}
registerFns({askRideHome, extractAtMilestone, useFlare});
