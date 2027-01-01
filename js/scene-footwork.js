/* The Hollow Estate · js/scene-footwork.js
   A hero's feet in a fight: whoever goes somewhere goes there on his legs, never as a standing figure pushed over the floor.
   A new place in the row (rankStep): quick steps ahead, or back with his eyes on the foes. A foe out of a lunge's reach (runUp): he
   winds up on the run, so the blow falls no later. Home again (runHome): a step or two back facing the foe, or, from further, he
   turns and runs, and turns again on the last step, which he sets backwards into the row (as on the road: homeStep).
   The legs are those of the walk and the run (walkPose), by the ground he covers. While he strikes they are laid under the strike
   (u.act.on, pkStrikeAct). Where a hero cannot be posed (reduced motion, no press) he is moved as before.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const FOOT_PACE=1.7; // a change of places is a quick one: x the walking pace
const FOOT_RAMP=160; // ms to that pace, and to rest again
const RUN_FROM=1; // heights: from further than this he runs up; a nearer foe is within his lunge
const RUN_PACE=4; // heights a second to a foe and home again
const RUN_TURN=.24; // heights before his place at which he turns to the foes again
/** His walk and run at the size he has in this fight, or null: he cannot be posed. */
function footAnim(u){ if(u.side!=='hero'||reducedMotion()||!pressOn())return null;
 const A=/** @type {any} */(WALK_ANIM[u.hero.cls]),k=UH(u)/L.sprite; if(!A)return null;
 return {step:A.step*k,run:A.run&&{step:A.run.step*k}}; }
/** His legs d of D px on, and the snow or dust under them. back: he steps backwards (the same steps from the end). */
function footPose(u,d,D,run=false,back=false){ const A=footAnim(u); if(!A)return null; const f=u.foot||(u.foot={});
 const p=walkPose(f,A,{d:back?D-d:d,D,run:run&&!!A.run},0);
 if(f.puff){ f.puff=false; footPuff(scene(),u.x,u.y,back?-1:1); } return p; }
/** Once a frame: a hero whose place in the row is another now steps over to it, plate and size with him. False: he is not on his way. */
function rankStep(u,dt){ let g=u.going; if(u.coming)return true; // on his way home already
 const far=u.homeX-u.x;
 if(g?g.to!==u.homeX:Math.abs(far)>2&&!u.dragged){ const D=Math.abs(far);
  g=u.going=D>2&&footAnim(u)?{from:u.x,to:u.homeX,y:u.y,D,p:0,ms:FOOT_RAMP+D/(gaitSpeed()*FOOT_PACE)*1000,pose:null,
   scale:u.scale,plate:u.plateX??u.homeX}:null; }
 if(!g){ if(Math.abs(far)<=2)u.dragged=false; return false; }
 g.p=Math.min(1,g.p+dt*1000/g.ms); const e=gaitEase(g.p,g.ms,FOOT_RAMP,FOOT_RAMP);
 u.x=g.from+(g.to-g.from)*e; u.y=g.y+(u.homeY-g.y)*e; u.plateX=g.plate+(g.to-g.plate)*e;
 u.scale=g.scale+((u.homeScale??g.scale)-g.scale)*e; g.pose=footPose(u,g.D*e,g.D,false,g.to<g.from);
 if(g.p>=1)u.going=null; return true; }
/** ms a posed hero needs to the point x, y: a lunge, or the run up to it. */
function runMs(u,x,y,lunge){ const far=Math.hypot(x-u.x,y-u.y)/UH(u);
 return far>RUN_FROM&&u.act&&footAnim(u)?Math.max(lunge,Math.min(lunge+TUNE.ms.windup*.9,far/RUN_PACE*1000)):lunge; }
/** Laid under the strike: the legs of a run, d of D px on; w: how much of them (he falls into the run and lands in the lunge). */
function runLegs(u,d,D,out){ const p=footPose(u,d,D,true); if(!u.act)return;
 u.act.on=p?{...p,w:pkSmooth(d/D/.16)*(1-pkSmooth((d/D-(1-out))/out))}:null; }
/** He goes for the foe: to x, y in ms (runMs), the blow landing with the last step (lunge ms). */
async function runUp(u,x,y,ms,lunge,hop){ const x0=u.x,y0=u.y,D=Math.hypot(x-x0,y-y0),run=ms>lunge;
 u.going=null; u.lunging=true;
 const go=tween(ms,(e,p)=>{ const q=run?gaitEase(p,ms,60,60):e; u.x=x0+(x-x0)*q; u.y=y0+(y-y0)*q-(run?0:Math.sin(e*Math.PI)*hop);
  if(run)runLegs(u,D*q,D,.3); });
 if(run)await gsleep(ms-lunge);
 SFX.whoosh(panAt(u.x)); strikeTo(u,2,lunge); await go; if(u.act)u.act.on=null; }
/** The way home of a posed hero, his blow struck. The last step back into the row is rankStep's. */
async function runHome(u){ const x0=u.x,y0=u.y,dir=Math.sign(u.homeX-x0)||-1,H=UH(u);
 const run=Math.hypot(u.homeX-x0,u.homeY-y0)>H*RUN_FROM;
 const x1=u.homeX+(run&&dir<0?H*RUN_TURN:0),D=Math.hypot(x1-x0,u.homeY-y0);
 const ms=Math.max(TUNE.ms.lungeReturn,run?D/H/RUN_PACE*1000:0),A=u.act; u.coming=true;
 strikeTo(u,2.98,ms); if(run&&A)A.flip=dir<0; // he turns with the first step
 await tween(ms,(_e,p)=>{ const q=gaitEase(p,ms,run?70:130,run?70:110); u.x=x0+(x1-x0)*q; u.y=y0+(u.homeY-y0)*q;
  if(run)runLegs(u,D*q,D,.2);
  else if(A){ const back=A.flip?dir>0:dir<0,pose=footPose(u,D*q,D,false,back); A.on=pose?{...pose,w:pkSmooth(q/.2)}:null; } });
 if(u.act===A)u.act=null; u.coming=false; }
