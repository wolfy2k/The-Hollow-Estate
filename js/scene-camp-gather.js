/* The Hollow Estate · js/scene-camp-gather.js
   The party comes to a camp fire and leaves it again. The march breaks up a few steps before the camp: the land eases to rest while
   every hero walks up to his own place round the fire at his own pace (CAMP_WAY), so they arrive one after another and nobody halts
   in rank and file first. The two who go round it walk a step too far, turn and step back up to it; the first of them sets his lantern
   down. Setting out: lantern up, round to the road, and they walk; the land only follows and brings them into line. A turn is always the
   first moment of a step the other way (owner: a painted figure must never be squeezed or spun to turn it).
   Riding home (campBoard) they leave the fire the same way and make for the carriage while the summary comes up.
   Each hero is held by the ground he stands on (u: px he is ahead of his place in the row, v: his own speed over the ground), so
   his legs (walkPose, by the ground he has walked: campGait) never slide, whatever the land does behind him.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** By rank: pace up to the fire as a share of the march, seconds he stands past it before he turns, seconds he lingers when they leave. */
const CAMP_WAY=[{pace:.9,breath:.1,linger:.36},{pace:.8,breath:.06,linger:.54},
 {pace:.83,breath:0,linger:.44},{pace:.74,breath:0,linger:.55}];
const CAMP_NEAR=3.2,CAMP_BLEND=2.4; // steps before the camp at which the march breaks up; steps over which he takes to his place's depth
const CAMP_ROUND=[.8,.5]; // by rank: steps he walks past his place before he turns back to the fire (less at the edge of a phone)
const CAMP_LIFT=.36,CAMP_LAMP=.5; // seconds of taking the lantern up; of setting it down
const CAMP_TALL=.05; // so much taller the outermost stand at the fire, nearest to us (partyAhead prepares them for it)
const CAMP_LAMP_AT=.3; // where he sets it down: before his feet, by this share of his height

/** The camp number of a room, 0 = no camp. */
function campOf(id){ const r=EXP&&EXP.map&&EXP.map.rooms[id]; return r&&r.type==='milestone'?(r.camp||1):0; }
/** Where the camp fire finally stands: a little ahead (right) of the party's resting row, which walks over to it. */
function campFireX(){
 const n=partyHeroes().length||1; let sum=0; for(let i=0;i<n;i++)sum+=partyPos(i).x;
 return sum/n-campOff(scene())+(PORTRAIT?0:VW*.012); // only a little ahead: the outer hero must stay clear of the camp signpost
}
/** Place i of n in the half circle round the fire, against his place in the row: dx, dy px, size k, turned: he looks back at it,
 *  past: px he first walks beyond it.
 *  The two left heroes face right, the two right heroes face left; inner heroes stand further back, outer ones step forward. */
function campPlace(i,n){
 const sp=n>1?Math.abs(partyPos(0).x-partyPos(1).x):L.spacing*.94;
 // keep the road's left-to-right order around the fire (rank 1 on the right in both layouts)
 const j=n-1-i,t=j-(n-1)/2,m=Math.max(1,(n-1)/2),sg=Math.sign(t),inner=1-Math.abs(t)/m;
 const x=campFireX()+(t*(PORTRAIT?1:1.05)+sg*(PORTRAIT?.12:.2))*sp,step=gaitStepPx();
 return {dx:x-(partyPos(i).x-campOff(scene())),
  past:t>0?clamp(VW-L.sprite*.24-x,step*.3,step*(CAMP_ROUND[i]||.5)):0,
  dy:14*(1-inner)-9*inner,k:1+CAMP_TALL*(1-inner)-.04*inner,turned:t>0};
}
/** px the whole row stands ahead of its place on the screen. */
const campOff=s=>s.partyOff*(PORTRAIT?.22:1);
/** The gathering the party is in now, or null: it marches, fights or stands where no fire burns. */
function campGathered(){ const g=scene().gather; return g&&g.exp===EXP&&EXP&&!EXP.combat?g:null; }
/** Hero i of n where he stands now: his place in the row, or on his way to or from the fire. */
function campHeroPos(i,n){
 const p=partyPos(i),out={x:p.x,y:p.y,scale:p.scale,flip:false},g=campGathered(),m=g&&g.men[i]; if(!m)return out;
 const c=campPlace(i,n); out.x+=m.u; out.y+=c.dy*m.near; out.scale*=1+(c.k-1)*m.near;
 out.flip=m.turned; if(g.way==='at'&&m.turned)out.x+=Math.max(0,-campOff(scene())); // campGait
 return out;
}
/** The walk hero i is on by himself, as walkPose wants it ({d, D} px; alone: he sets off without waiting for those before him), or null:
 *  he stands. */
function campGait(g,i,n){ const s=scene(),m=g.men[i];
 if(g.way==='out'){ const d=g.trav+m.u-m.from; return s.gait&&d>.01?{d,D:s.gait.D-m.from,run:s.run,alone:true}:null; }
 if(g.way==='at'){ const w=s.gait; if(!w||!m.turned)return w||null; // they come running back to a fire (flightEnds)
  return s.facing<0&&w.d<w.D-(w.past||0)?{...w,D:w.D-(w.past||0)}:null; } // who looks back at it has no need to turn: he stops there
 if(m.stage===2){ const D=campPlace(i,n).past; return {d:D-m.back,D,alone:true}; }
 if(m.stage)return null; const c=campPlace(i,n); return {d:g.trav+m.u,D:g.dist+c.dx+c.past,run:g.run};
}

/** Once a frame on the road, before the party is drawn: who is on his way to or from a camp fire, and how far. */
function campGather(s,dt){ const tr=s.transit,n=partyHeroes().length,coming=tr&&tr.enterRoom&&campOf(tr.to);
 let g=campGathered();
 if(g&&g.men.length!==n)g=null;
 if(coming){ if(!g||g.way!=='in'||g.id!==tr.to)g=campParty('in',tr.to,n); g.dist=tr.dist; g.run=!!s.run; } // who ran, runs up to the fire
 else if(s.boarding&&!tr){ if(g&&g.way!=='out')campSetOut(g,null); }
 else if(!tr&&campOf(EXP.room)&&!EXP.roadLeg){ if(!g||g.way==='out'||g.id!==EXP.room)g=campParty('at',EXP.room,n); }
 else if(g&&tr&&g.way!=='out')campSetOut(g,tr);
 else if(g&&g.tr!==tr)g=null; // that walk is over: the row marches on
 s.gather=g; if(!g||!(dt>0))return;
 const trav=tr?tr.travelled:s.boarding?campOff(s):g.way==='in'?g.dist:0,by=trav-g.trav; g.trav=trav;
 const T=dt*s.speed*(s.run?1/TUNE.expedition.runHurry:1);
 g.men.forEach((m,i)=>{ if(g.way==='out')campLeave(g,m,by,dt,T); else campCome(s,g,m,campPlace(i,n),CAMP_WAY[i]||CAMP_WAY[3],by,dt,T); });
 const f=g.men[0]; if(!f)return;
 const down=g.way!=='out'&&f.stage===3&&f.rest>.6&&!s.walking;
 g.lamp=clamp(g.lamp+(down?T/CAMP_LAMP:-T/CAMP_LIFT),0,1);
}
/** A new gathering: 'in' = the row still marches towards it, 'at' = all have long been standing there. */
function campParty(way,id,n){ const at=way==='at',men=[];
 for(let i=0;i<n;i++){ const c=campPlace(i,n);
  men.push({u:at?c.dx:0,v:0,stage:at?3:0,back:0,near:at?1:0,turned:at&&c.turned,rest:at?1:0,wait:0,from:0,near0:0}); }
 return {exp:EXP,way,id,tr:null,men,trav:0,dist:0,pace:0,run:false,lamp:at?1:0};
}
/** Riding home: they take up the lantern, leave the fire as on any other morning and make for the carriage. The land lies still, and the
 *  summary comes up while they are on their way. */
function campBoard(){ const s=scene(),exp=EXP; if(reducedMotion())return;
 const D=PORTRAIT?VW*.9:VW*.5,ph0=s.walkPhase,last={v:Math.floor(ph0/Math.PI)}; s.boarding=true; s.walking=1; s.facing=1;
 gaitTween(D,e=>{ if(EXP!==exp)return; s.partyOff=s.partyOffT=D*e/(PORTRAIT?.22:1); s.walkPhase=ph0+gaitPhase(D*e);
  if(!s.ended)stepTick(s,last); },undefined,TUNE.expedition.campSettle).then(()=>{ if(EXP===exp)s.walking=0; }); }
function campSetOut(g,tr){ g.way='out'; g.tr=tr; g.trav=0;
 g.men.forEach((m,i)=>{ m.from=m.u; m.near0=m.near; m.v=m.stage=0;
  m.wait=(CAMP_WAY[i]||CAMP_WAY[3]).linger; }); }
/** One frame of a hero's way to his place c; the land passed `by` px under him, T: seconds as the game runs them. */
function campCome(s,g,m,c,way,by,dt,T){
 if(g.way==='at'&&s.walking){ m.rest=0; return; }
 const left=g.dist-g.trav,step=gaitStepPx(); // left: the land that has still to pass
 if(by>0)g.pace=Math.max(left>step*CAMP_NEAR?0:g.pace,Math.min(by/dt,gaitSpeed()*s.speed*3)); // as fast as they came (or run)
 if(!m.stage&&left>step*CAMP_NEAR){ m.v=g.pace; return; } // still in the row
 if(m.stage===1&&(m.wait-=T)<=0){ m.stage=2; m.turned=true; m.back=c.past; }
 if(!m.stage){ const rem=campStep(s,m,g.pace*way.pace,c.dx+c.past-m.u+left+by,dt); // from where he stood a frame ago
  m.u=c.dx+c.past+left-rem; m.near=1-pkSmooth(rem/(step*CAMP_BLEND));
  if(rem<=.05){ m.stage=c.turned?1:3; m.v=0; m.wait=way.breath; } return; }
 if(m.stage===2){ m.back=campStep(s,m,gaitSpeed()*s.speed*.7,m.back,dt); if(m.back<=.05){ m.stage=3; m.back=0; m.v=0; } }
 m.u=c.dx+left+(m.stage===1?c.past:m.back); m.near=1; // whoever stands, stands on the ground: the last of the land may still pass him
 if(m.stage===3)m.rest=Math.min(1,m.rest+T*3.4);
}
/** He walks on at pace go (px/s), slowing to stand where he is bound for, rem px ahead; returns what is left of the way. */
function campStep(s,m,go,rem,dt){ const brake=go*2*s.speed; rem=Math.max(0,rem);
 m.v+=clamp(Math.max(go*.14,Math.min(go,Math.sqrt(2*brake*rem)))-m.v,-brake*dt*1.2,brake*dt*2);
 return Math.max(0,rem-m.v*dt); }
/** One frame of falling back into line: he lingers, turns to the road and catches up with his place in the row. */
function campLeave(g,m,by,dt,T){ const v0=Math.max(by/dt,0),cruise=gaitSpeed()*T/dt;
 m.rest=Math.max(0,m.rest-T*6); m.wait-=T;
 const near=()=>{ m.near=m.near0*(1-pkSmooth((g.trav+m.u-m.from)/(gaitStepPx()*CAMP_BLEND))); };
 if(m.stage===3){ near(); return; } // in line again
 if(m.wait>0)m.v=0; // his feet stay where they are, the row moves on
 else{ m.turned=false; // he walks off at a stroll at least, whether the row has caught up with him or not
  m.v+=clamp(clamp(v0-m.u*2.2*T/dt,cruise*.6,cruise*1.25)-m.v,-cruise*T*4,cruise*T*4);
  if(Math.abs(m.u)<.5&&Math.abs(m.v-v0)<cruise*.1){ m.u=0; m.stage=3; near(); return; } }
 m.u+=m.v*dt-by; near();
}
