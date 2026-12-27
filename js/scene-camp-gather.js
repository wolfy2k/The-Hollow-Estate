/* The Hollow Estate · js/scene-camp-gather.js
   The party comes to a camp fire and leaves it again. The march breaks up a few steps before the camp: the land eases to rest while
   every hero walks up to his own place round the fire at his own pace (CAMP_WAY), so they arrive one after another and nobody halts
   in rank and file first. The two who go round it stop, take a breath and turn back to it with a step; the first of them sets his lantern
   down. Setting out is the same the other way round: lantern up, a turn, and they fall into line while the land begins to pass.
   Each hero is held by the ground he stands on (u: px he is ahead of his place in the row, v: his own speed over the ground), so
   his legs (walkPose, by the ground he has walked: campGait) never slide, whatever the land does behind him.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** By rank: pace up to the fire as a share of the march, seconds he stands before he turns to it, seconds he lingers when they leave. */
const CAMP_WAY=[{pace:.82,breath:.08,linger:0},{pace:.73,breath:.1,linger:.05},
 {pace:.83,breath:0,linger:.07},{pace:.74,breath:0,linger:.16}];
const CAMP_NEAR=3.2,CAMP_BLEND=2.4; // steps before the camp at which the march breaks up; steps over which he takes to his place's depth
const CAMP_TURN=.3,CAMP_LAMP=.5; // seconds of a turn on the spot; of setting the lantern down
const CAMP_LAMP_AT=.3; // where he sets it down: before his feet, by this share of his height

/** The camp number of a room, 0 = no camp. */
function campOf(id){ const r=EXP&&EXP.map&&EXP.map.rooms[id]; return r&&r.type==='milestone'?(r.camp||1):0; }
/** Where the camp fire finally stands: a little ahead (right) of the party's resting row, which walks over to it. */
function campFireX(){
 const n=partyHeroes().length||1; let sum=0; for(let i=0;i<n;i++)sum+=partyPos(i).x;
 return sum/n+(PORTRAIT?0:VW*.012); // only a little ahead: the outer hero must stay clear of the camp signpost
}
/** Place i of n in the half circle round the fire, against his place in the row: dx, dy px, size k, turned: he looks back at it.
 *  The two left heroes face right, the two right heroes face left; inner heroes stand further back, outer ones step forward. */
function campPlace(i,n){
 const sp=n>1?Math.abs(partyPos(0).x-partyPos(1).x):L.spacing*.94;
 // keep the road's left-to-right order around the fire (rank 1 on the right in both layouts)
 const j=n-1-i,t=j-(n-1)/2,m=Math.max(1,(n-1)/2),sg=Math.sign(t),inner=1-Math.abs(t)/m;
 return {dx:campFireX()+(t*(PORTRAIT?1:1.05)+sg*(PORTRAIT?.12:.2))*sp-partyPos(i).x,
  dy:14*(1-inner)-9*inner,k:1+.05*(1-inner)-.04*inner,turned:t>0};
}
/** The gathering the party is in now, or null: it marches, fights or stands where no fire burns. */
function campGathered(){ const g=scene().gather; return g&&g.exp===EXP&&EXP&&!EXP.combat?g:null; }
/** Hero i of n where he stands now: his place in the row, or on his way to or from the fire. turn: 1, narrower while he turns round. */
function campHeroPos(i,n){
 const p=partyPos(i),out={x:p.x,y:p.y,scale:p.scale,flip:false,turn:1},g=campGathered(),m=g&&g.men[i]; if(!m)return out;
 const c=campPlace(i,n); out.x+=m.u; out.y+=c.dy*m.near; out.scale*=1+(c.k-1)*m.near;
 out.flip=m.turn>.5; if(m.turn>0&&m.turn<1)out.turn=1-.46*Math.sin(Math.PI*m.turn);
 return out;
}
/** The walk hero i is on by himself, as walkPose wants it ({d, D} px), or null: he stands. */
function campGait(g,i,n){ const s=scene(),m=g.men[i];
 if(g.way==='out'){ const d=g.trav+m.u-m.from; return s.gait&&d>.01?{d,D:s.gait.D-m.from,run:s.run}:null; }
 if(g.way==='at')return s.gait||null; // they come running back to a fire (flightEnds)
 return m.there?null:{d:g.trav+m.u,D:g.dist+campPlace(i,n).dx,run:g.run};
}
/** The step a hero turns round with, or null. */
const campTurnPose=m=>m.turn>0&&m.turn<1?{go:.5*Math.sin(Math.PI*m.turn),part:0}:null;

/** Once a frame on the road, before the party is drawn: who is on his way to or from a camp fire, and how far. */
function campGather(s,dt){ const tr=s.transit,n=partyHeroes().length,coming=tr&&tr.enterRoom&&campOf(tr.to);
 let g=campGathered();
 if(g&&g.men.length!==n)g=null;
 if(coming){ if(!g||g.way!=='in'||g.id!==tr.to)g=campParty('in',tr.to,n); g.dist=tr.dist; g.run=!!s.run; } // who ran, runs up to the fire
 else if(!tr&&campOf(EXP.room)&&!EXP.roadLeg){ if(!g||g.way==='out'||g.id!==EXP.room)g=campParty('at',EXP.room,n); }
 else if(g&&tr&&g.way!=='out')campSetOut(g,tr);
 else if(g&&g.tr!==tr)g=null; // that walk is over: the row marches on
 s.gather=g; if(!g||!(dt>0))return;
 const trav=tr?tr.travelled:g.way==='in'?g.dist:0,by=trav-g.trav; g.trav=trav;
 const T=dt*s.speed*(s.run?1/TUNE.expedition.runHurry:1);
 g.men.forEach((m,i)=>{ if(g.way==='out')campLeave(g,m,by,dt,T); else campCome(s,g,m,campPlace(i,n),CAMP_WAY[i]||CAMP_WAY[3],by,dt,T); });
 const f=g.men[0]; if(!f)return;
 const down=g.way!=='out'&&f.there&&f.rest>.6&&(f.turn>=1||!campPlace(0,n).turned)&&!s.walking;
 g.lamp=clamp(g.lamp+(down?T/CAMP_LAMP:-T/CAMP_TURN),0,1);
}
/** A new gathering: 'in' = the row still marches towards it, 'at' = all have long been standing there. */
function campParty(way,id,n){ const at=way==='at',men=[];
 for(let i=0;i<n;i++){ const c=campPlace(i,n);
  men.push({u:at?c.dx:0,v:0,there:at,near:at?1:0,turn:at&&c.turned?1:0,rest:at?1:0,wait:0,from:0,near0:0}); }
 return {exp:EXP,way,id,tr:null,men,trav:0,dist:0,pace:0,run:false,lamp:at?1:0};
}
function campSetOut(g,tr){ g.way='out'; g.tr=tr; g.trav=0;
 g.men.forEach((m,i)=>{ m.from=m.u; m.near0=m.near; m.there=false; m.wait=(CAMP_WAY[i]||CAMP_WAY[3]).linger; }); }
/** One frame of a hero's way to his place c; the land passed `by` px under him, T: seconds as the game runs them. */
function campCome(s,g,m,c,way,by,dt,T){
 if(g.way==='at'&&s.walking){ m.turn=0; m.rest=0; m.wait=way.breath; return; }
 const left=g.dist-g.trav,step=gaitStepPx();
 if(m.there){ m.u=c.dx+left; m.near=1; // he stands; the last of the land may still pass him
  m.rest=Math.min(1,m.rest+T*3.4); m.wait-=T;
  if(c.turned&&m.wait<=0)m.turn=reducedMotion()?1:Math.min(1,m.turn+T/CAMP_TURN); return; }
 if(by>0)g.pace=Math.max(left>step*CAMP_NEAR?0:g.pace,Math.min(by/dt,gaitSpeed()*s.speed*3)); // as fast as they came (or run)
 if(left>step*CAMP_NEAR){ m.v=g.pace; return; } // still in the row
 const go=g.pace*way.pace,brake=go*2*s.speed; let rem=c.dx-m.u+left+by; // from where he stood a frame ago
 m.v+=clamp(Math.max(go*.14,Math.min(go,Math.sqrt(2*brake*Math.max(0,rem))))-m.v,-brake*dt*1.2,brake*dt);
 const d=Math.min(m.v*dt,Math.max(0,rem)); m.u+=d-by; rem-=d;
 m.near=1-pkSmooth(rem/(step*CAMP_BLEND));
 if(rem<=.05){ m.there=true; m.v=0; m.wait=way.breath; }
}
/** One frame of falling back into line: he turns to the road on the spot, then catches up with his place in the row. */
function campLeave(g,m,by,dt,T){ const v0=Math.max(by/dt,0);
 m.rest=Math.max(0,m.rest-T*6); m.wait-=T; m.turn=reducedMotion()?0:Math.max(0,m.turn-T/CAMP_TURN);
 const cruise=gaitSpeed()*T/dt;
 if(m.wait>0||m.turn>.2)m.v=0; // his feet stay where they are, the row moves on
 else if(Math.abs(m.u)<.4&&Math.abs(m.v-v0)<cruise*.1){ m.u=0; m.v=v0; m.near=0; return; }
 else m.v+=clamp(clamp(v0-m.u*2.6*T/dt,0,cruise*1.35)-m.v,-cruise*dt*4,cruise*T*4);
 m.u+=m.v*dt-by; m.near=m.near0*(1-pkSmooth((g.trav+m.u-m.from)/(gaitStepPx()*CAMP_BLEND)));
}
