/* The Hollow Estate — Ještěd · js/scene-paint-run.js
   The run of the runtime-drawn heroes (all 12 heroes; a spec opts in with `run:1`, scene-paint-heroes.js).
   Shown while the party hurries a walk (a tap): `partyRuns`, `heroWalk` -> `runFrame` (scene-sprites.js).
   There is no capture of a run here: the gait is built from key poses (ankle path, foot roll, hip height), drawn by the
   same rig as the walk (pkPose, scene-paint-rig.js). One loop = two steps (PK_RUNF frames, `assets/h-<cls>-r<i>.webp`),
   locked to the ground like the walk: in the stance a foot slides back at exactly the speed the ground passes
   (PK_RUN.stride legs per step), so feet never skate. Near leg touches down at phase 0, the far leg at .5.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PK_RUNF=16; // frames of a run loop
const PK_RUN=(()=>{ const duty=.3,A=.36,B=.35,HJ=.89,HA=.045; // stance share; ankle ahead / behind its hip at touch / toe off; hip
 const hj=p=>HJ+HA*Math.cos(4*Math.PI*(p-.4)),dhj=p=>-HA*4*Math.PI*Math.sin(4*Math.PI*(p-.4));
 const sx=-(A+B)/duty; // the ankle's slide back relative to the hip while planted (legs per cycle)
 // swing keys [phase, value] of the ankle's x and y (leg lengths, y below the hip) and the foot's roll (deg, toe down +)
 const kx=[[duty,-B],[.38,-.46],[.5,-.34],[.64,.04],[.78,.32],[.9,.4],[1,A]];
 const ky=[[duty,hj(duty)],[.38,.8],[.5,.7],[.64,.72],[.78,.8],[.9,.88],[1,hj(1)]]; // the foot's height: lower = lower knees
 const kp=[[0,-10],[.1,-3],[.2,7],[duty,30],[.38,62],[.5,55],[.64,30],[.78,5],[.9,-14],[1,-10]];
 return {stride:(A+B)/(2*duty),hj,
  ax:p=>p<=duty?A+sx*p:pkHerm(kx,p,sx,sx), ay:p=>p<=duty?hj(p):pkHerm(ky,p,dhj(duty),dhj(1)),
  pitch:p=>pkHerm(kp,p,55,55)}; })();
/** Cubic Hermite through keys [[x, v], ...] (sorted by x), end slopes m0 / m1, inner slopes by finite differences. */
function pkHerm(keys,x,m0,m1){ let i=0; while(i<keys.length-2&&x>keys[i+1][0])i++;
 const [x0,v0]=keys[i],[x1,v1]=keys[i+1],h=x1-x0,t=(x-x0)/h,t2=t*t,t3=t2*t;
 const sl=j=>j===0?m0:j===keys.length-1?m1:(keys[j+1][1]-keys[j-1][1])/(keys[j+1][0]-keys[j-1][0]);
 return (2*t3-3*t2+1)*v0+(t3-2*t2+t)*h*sl(i)+(3*t2-2*t3)*v1+(t3-t2)*h*sl(i+1); }
/** One leg at loop phase q for legs L px long: ankle ahead of / below its hip (px), foot roll (rad). */
function pkRunLeg(q,L){ const p=((q%1)+1)%1; return {ax:PK_RUN.ax(p)*L,ay:PK_RUN.ay(p)*L,fa:PK_RUN.pitch(p)*Math.PI/180}; }
/** Standing-pose state of run frame {run: 0..1 through the loop} (see pkAct): both legs, hip height, and the overrides
 *  of a run: the whole body leans forward, the head stays level, the arms pump, the cape streams. */
function pkRunAct(a,R){ const p=a.run,L=R.thigh+R.shin,lean=.17+.02*Math.sin(4*Math.PI*(p+.1)),tau=2*Math.PI;
 return {near:pkRunLeg(p,L),far:pkRunLeg(p+.5,L),hip:PK_RUN.hj(p)*L,torso:0,walk:1,p,
  x:{run:1,lean,head:-lean*.75+.03*Math.sin(4*Math.PI*(p-.15)),swing:46*Math.cos(tau*p)*Math.PI/180,
   chest:(PK_RUN.hj(p)-PK_RUN.hj(p-.05))*L*1.2,pend:0,rock:0,flap:3}}; }
/** The run's entry of a hero's WALK_ANIM (R: his rig, h: his image height): frames in a loop, one step's ground. */
function pkRunAnim(R,h){ return {n:PK_RUNF,step:+(PK_RUN.stride*(R.thigh+R.shin)/h).toFixed(4)}; }
/** Register the run frames (assets/h-<cls>-r<i>.webp) of a rigged hero; draw is his frame painter (pkHeroFrame). */
function pkRunFrames(cls,w,h,draw){
 for(let i=0;i<PK_RUNF;i++)pkRegister(`assets/h-${cls}-r${i}.webp`,w,h,draw,{run:i/PK_RUNF}); }
