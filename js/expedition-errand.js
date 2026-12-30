/* The Hollow Estate · js/expedition-errand.js
   The errand walk: one random hero walks up to a curio or stash while the party takes a short step, does the job there
   (he takes whatever the outcome is), and walks back. This file owns the state `scene().errand` = {id, u, dir}:
   u 0..1 is his progress along the route (0 = his slot, 1 = beside the object), dir 1 out / -1 back / 0 standing.
   Where he is DRAWN is never stored: scene-errand.js works it out from the live layout each frame.
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
/** Speed up, walk steadily, settle: time share p (0..1) -> share of the route covered. No stop at either end of a leg. */
function errandProfile(p){ const T=TUNE.errand,a=T.rampIn,b=T.rampOut,v=1/(1-(a+b)/2);
 if(p<a)return v*p*p/(2*a);
 if(p<1-b)return v*(a/2+(p-a));
 return 1-v*(1-p)*(1-p)/(2*b); }
/** The errand hero and his slot (null when nobody is out). */
function errandHero(){ const i=errandIndex(); return i<0?null:{h:partyHeroes()[i],i}; }
/** Walk the hero along his route to the object (dir 1) or home (dir -1). Resolves when he arrives; home also ends the errand: he walks
 *  a little past his place, turns with the first step the other way and steps up into the row (errandStepUp). */
async function errandMove(dir){ const s=scene(),e=s.errand; if(!e)return;
 const i=errandIndex(); if(i<0){ s.errand=null; return; }
 const T=TUNE.errand,len=errandLength(i),u0=e.u,past=dir<0&&!reducedMotion()?gaitStepPx()*TURN_PAST/len:0,target=dir>0?1:-past;
 // his cruise is the party's walking pace (errandProfile's middle runs 1/(1-(rampIn+rampOut)/2) above the average)
 const vMax=1/(1-(T.rampIn+T.rampOut)/2);
 const dur=clamp(len*Math.abs(target-u0)*vMax/gaitSpeed()*1000,T.minDur,T.maxDur)*(reducedMotion()?.55:1);
 const last={v:Math.floor(s.walkPhase/Math.PI)}; let pu=u0; e.dir=dir;
 // the ground under him: his own route plus the floor the camera pans over meanwhile (the party's step out pans it
 // by approachCam one way, the step back the other way; both add to the ground his feet cover)
 const cam0=s.camX,pan=Math.abs(s.approachCam||0);
 await tween(dur,(_e,p)=>{ if(s.errand!==e)return;
  e.u=u0+(target-u0)*errandProfile(p);
  e.gait={d:Math.abs(e.u-u0)*len+Math.min(pan,Math.abs(s.camX-cam0)),D:Math.abs(target-u0)*len+pan,run:s.run}; // walk frames
  // the party's gait clock while it walks, else his own
  if(s.walking===0){ s.walkPhase+=gaitPhase(Math.abs(e.u-pu)*len); stepTick(s,last); }
  pu=e.u; },T.runHurry);
 if(s.errand!==e)return;
 if(past)await errandStepUp(s,e,past,len); if(s.errand!==e)return;
 e.u=dir>0?1:0; e.dir=0; e.gait=null; if(dir<0)s.errand=null; }
/** The last step up into his place in the row, facing the way on again. past: share of his route of len px he is behind it. */
function errandStepUp(s,e,past,len){ const D=past*len,ms=gaitDur(D,140,140),last={v:Math.floor(s.walkPhase/Math.PI)}; let was=0; e.dir=1;
 return tween(ms,(_e,p)=>{ if(s.errand!==e)return; const d=D*gaitEase(p,ms,140,140); e.u=-past+d/len; e.gait={d,D,run:false};
  if(s.walking===0){ s.walkPhase+=gaitPhase(d-was); stepTick(s,last); } was=d; },TUNE.errand.runHurry); }
/** Pick a random hero and start him walking to the object NOW (call it together with the party's step, so he never halts
 *  and restarts). Resolves when he stands beside the object. */
function errandOut(){ const hs=partyHeroes(); if(!hs.length)return Promise.resolve();
 const dv=/** @type {any} */(window).DEV,forced=dv&&dv.errandHero!=null?dv.errandHero:-1; // dev fixtures can choose who goes
 const h=hs[forced>=0&&forced<hs.length?forced:RI(0,hs.length-1)]; scene().errand={id:h.id,u:0,dir:1}; return errandMove(1); }
/** Walk him back into his slot (run it together with returnWalk). No-op when nobody is out. */
function errandReturn(){ return errandMove(-1); }
/** Screen spot above which his floaters rise (his main drawn part), or his slot if nobody is out. */
function errandSpot(i){ const s=scene(),e=s.errand;
 if(e&&errandIndex()===i){ const m=errandMainPart(errandPose(i,e.u,e.dir)); return{x:m.x,y:m.y,sc:m.sc}; }
 const p=partyPos(i); return{x:p.x,y:p.y,sc:p.scale}; }
