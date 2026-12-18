/* The Hollow Estate — Ještěd · js/scene-paint-rig.js
   The walk rig of the runtime-drawn heroes: a pose per walk frame (hips, knees, ankles, foot roll, arm swing, cloth)
   and the parts of a traced figure (scene-paint.js) moved by it. Frames follow WALK_ANIM (walkFrame in
   scene-sprites.js): 4 start frames (frame 0 = standing, also the combat sprite), a 16-frame loop of two steps and
   4 stop frames ending on the standing pose. In the loop a planted foot slides back at exactly the speed the ground
   passes (R.stride px per step = WALK_ANIM step x image height), so feet never skate; the near leg leads at phase 0.
   Part kinds: rigid (moves with the hips and lean), bone (a separately painted thigh, shin or foot on its
   bone), leg (every outline point skinned to thigh, shin and foot, blended
   over the knee and ankle so the leg bends without a seam), cloth (trails back and flutters while walking), hang
   (a hem that follows the knees), arm (swings about a pivot), pend (hangs from a pivot on its parent, e.g. a lantern).
   Rigid parts are drawn once into a cache and only moved; the others are drawn from their vectors every frame.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PK_WALK={start:4,loop:24,stop:4}; // 12 frames a step: smooth at walking pace
const pkClamp=(v,a,b)=>v<a?a:v>b?b:v;
/** Two-bone IK from root r to target t: {j: middle joint, t: reached end}. dir 1 bends the joint forward (+x). */
function pkIK(r,t,l1,l2,dir=1){ const dx=t[0]-r[0],dy=t[1]-r[1]; let d=Math.hypot(dx,dy)||1,e=t;
 const dm=(l1+l2)*.999; if(d>dm){ e=[r[0]+dx/d*dm,r[1]+dy/d*dm]; d=dm; }
 const base=Math.atan2(dy,dx),c=Math.acos(pkClamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
 const j1=[r[0]+Math.cos(base-c)*l1,r[1]+Math.sin(base-c)*l1],j2=[r[0]+Math.cos(base+c)*l1,r[1]+Math.sin(base+c)*l1];
 return {j:(j1[0]>j2[0])===(dir>0)?j1:j2,t:e}; }
/* One real human walk cycle, the template every hero walks by: CMU Graphics Lab Motion Capture Database
   (mocap.cs.cmu.edu, free for any use), subject 07 trial 01 "walk", both legs averaged, 32 samples from the near
   leg's heel strike (baked once from the capture; the capture itself is not shipped). Lengths are in leg lengths
   (hip joint to ankle): ax ankle ahead of its hip, ay ankle below its hip, hj hip joint above the planted ankle (the
   bob, with the knee giving a little as weight lands); pitch foot roll in degrees (toe down +: heel strike, roll, toe
   off); torso pitch in degrees (forward +); arm: the far arm's swing in degrees (forward +), the near arm
   swings it half a cycle later. stride: ground covered per step, measured on the planted ankle, so with
   WALK_ANIM.step = stride x leg length / image height the planted foot never skates. */
const PK_GAIT={
 ax:[0.281,0.225,0.168,0.113,0.063,0.016,-0.032,-0.073,-0.117,-0.159,-0.203,-0.248,-0.297,-0.346,-0.398,-0.446,-0.49,-0.515,-0.521,
  -0.495,-0.446,-0.384,-0.315,-0.236,-0.147,-0.048,0.057,0.174,0.276,0.355,0.386,0.374],
 ay:[0.92,0.929,0.944,0.961,0.971,0.978,0.981,0.978,0.973,0.968,0.964,0.958,0.948,0.932,0.912,0.89,0.867,0.84,0.807,0.772,0.752,0.75,
  0.766,0.794,0.827,0.863,0.897,0.918,0.921,0.91,0.901,0.902],
 hj:[0.927,0.933,0.942,0.954,0.966,0.975,0.979,0.977,0.973,0.969,0.966,0.961,0.958,0.953,0.947,0.944,0.943,0.946,0.952,0.964,0.975,
  0.986,0.994,0.997,0.994,0.99,0.987,0.984,0.98,0.974,0.969,0.963],
 pitch:[-3.556,-1.098,-0.877,-0.848,-0.537,-0.44,-0.109,0.278,1.291,2.27,3.611,5.194,7.439,10.756,15.452,21.96,31.478,44.911,59.801,
  69.991,70.696,66.289,56.806,44.546,33.503,21.025,7.44,-6.627,-19.105,-27.967,-29.837,-25.798],
 torso:[-0.161,-0.201,-0.012,0.166,0.21,0.148,-0.152,-0.034,0.191,0.521,0.697,0.785,0.512,0.319,0.082,0.146,0.019,-0.092,-0.161,-0.052,
  0.088,-0.15,-0.28,-0.43,-0.417,-0.17,-0.101,0.23,-0.088,-0.209,-0.34,-0.587],
 arm:[19.64,16.9,14.04,11.43,9.25,6.62,3.7,0.35,-3.49,-7.47,-11.17,-14.8,-17.5,-19.7,-21.1,-21.56,
  -20.78,-19.09,-17.05,-14.33,-11.26,-7.71,-4.22,0.15,4.4,8.38,12.51,16.29,19.5,21.82,23.19,23.08],
 stride:0.728};
/** Gait curve k at loop phase p (wraps), linearly interpolated. */
function pkG(k,p){ const a=PK_GAIT[k],n=a.length,x=(((p%1)+1)%1)*n,i=Math.floor(x),t=x-i; return a[i]+(a[(i+1)%n]-a[i])*t; }
/** Leg state at loop phase q for legs L px long: ankle ahead of / below its hip, foot roll (radians). */
function pkLegAt(q,L,k=1){ return {ax:pkG('ax',q)*L*k,ay:pkG('ay',q)*L,fa:pkG('pitch',q)*Math.PI/180}; }
/** Blend two leg states; arc lifts the foot through the middle of the blend (a step taken, not a slide). */
function pkLegMix(A,B,w,arc,L){
 return {ax:pkLerp(A.ax,B.ax,w),ay:pkLerp(A.ay,B.ay,w)-arc*.09*L*Math.sin(Math.PI*w),fa:pkLerp(A.fa,B.fa,w)}; }
/** Both legs and the hip height at loop phase p, steps shortened to K of the capture's: the planted leg keeps the
 *  capture's extension (the hips rise as the feet come in, so short steps never crouch) and the swinging foot keeps
 *  its height above the ground. */
function pkCycle(p,L,K){ const a=pkLegAt(p,L),b=pkLegAt(p+.5,L),h=pkG('hj',p)*L; if(K===1)return {near:a,far:b,hip:h};
 const sn=a.ay>=b.ay,S=sn?a:b,W=sn?b:a,ext=(x,y)=>Math.sqrt(Math.max(0,x*x+y*y-(K*x)**2));
 const d=ext(S.ax,S.ay)-S.ay,S2={ax:S.ax*K,ay:S.ay+d,fa:S.fa},W2={ax:W.ax*K,ay:W.ay+d,fa:W.fa};
 return {near:sn?S2:W2,far:sn?W2:S2,hip:h+d}; }
/** Gait state of walk frame f: legs (near, far), hip height above the planted ankle, torso pitch, walk amount. Start
 *  frames step from the painting's stance into the cycle's heel strike, stop frames step back into it. */
function pkGait(f,R){ const L=R.thigh+R.shin,K=R.reach||1,V0=R.gy-R.ank-R.hy,N=PK_WALK;
 const st={ax:R.standX[0],ay:V0,fa:0},sf={ax:R.standX[1],ay:V0,fa:0};
 if(f<=0)return {near:st,far:sf,hip:V0,torso:0,walk:0,p:0};
 if(f<N.start){ const e=pkSmooth(f/N.start);
  const c=pkCycle(0,L,K);
  return {near:pkLegMix(st,c.near,e,1,L),far:pkLegMix(sf,c.far,e,0,L),hip:pkLerp(V0,c.hip,e),torso:0,walk:e,p:0}; }
 if(f<N.start+N.loop){ const p=(f-N.start)/N.loop;
  const c=pkCycle(p,L,K); return {near:c.near,far:c.far,hip:c.hip,torso:pkG('torso',p),walk:1,p}; }
 const e=pkSmooth(Math.min(1,(f-N.start-N.loop+1)/N.stop));
 const c=pkCycle(0,L,K);
 return {near:pkLegMix(c.near,st,e,0,L),far:pkLegMix(c.far,sf,e,1,L),hip:pkLerp(c.hip,V0,e),torso:0,walk:1-e,p:0}; }
/** Full pose of walk frame f for rig R (image pixels). R: x hips' centre, gy ground, hy the hips' height in the
 *  painting, hx half the hip spread, thigh, shin, ank (ankle above the sole), standX (ankles from their hips at rest:
 *  near, far), lean. Returns {hip, lean, walk, p, near:{h,k,a,fa}, far:{...}}. */
function pkPose(f,R){ const G=pkGait(f,R),gA=R.gy-R.ank,hy=gA-G.hip,hip=[R.x,hy],L=R.thigh+R.shin;
 const hx=pkLerp(R.hx,R.hxWalk??R.hx,G.walk); // the painting's 3/4 hip spread narrows to a side view when walking
 const leg=(s,off)=>{ const h=[R.x+off,hy],want=[h[0]+s.ax,Math.min(gA,hy+s.ay)],ik=pkIK(h,want,R.thigh,R.shin,1);
  return {h,k:ik.j,a:ik.t,fa:s.fa}; };
 return {hip,lean:(R.lean||.03)*G.walk+G.torso*(R.sway||1)*Math.PI/180, // sway: torso rocking x the capture's
 walk:G.walk,p:G.p,f,
  swing:pkG('arm',G.p+.5)*Math.PI/180*G.walk, // the near arm, opposite the near leg
  chest:(pkG('hj',G.p)-pkG('hj',G.p-.06))*L*G.walk, // the chest follows the hips' rise and fall a moment late
  near:leg(G.near,-hx),far:leg(G.far,hx)}; }

/** Rigid map: rotate by r about o0, then move o0 onto o1. */
function pkXf(o0,o1,r){ return {c:Math.cos(r),s:Math.sin(r),ox:o0[0],oy:o0[1],tx:o1[0],ty:o1[1]}; }
/** The map that carries a rest bone (a0 -> b0) onto its posed bone (a1 -> b1). */
function pkBoneXf(a0,b0,a1,b1){
 return pkXf(a0,a1,Math.atan2(b1[1]-a1[1],b1[0]-a1[0])-Math.atan2(b0[1]-a0[1],b0[0]-a0[0])); }
/** Chain: apply A, then B. */
function pkThen(A,B){ const r=Math.atan2(A.s,A.c)+Math.atan2(B.s,B.c),o=[0,0]; pkApply(B,A.tx,A.ty,o);
 return pkXf([A.ox,A.oy],o,r); }
function pkApply(T,x,y,out){ const dx=x-T.ox,dy=y-T.oy; out[0]=T.tx+dx*T.c-dy*T.s; out[1]=T.ty+dx*T.s+dy*T.c; }
/** Set a canvas transform to a rigid map. */
function pkSetXf(g,T){ g.translate(T.tx,T.ty); g.rotate(Math.atan2(T.s,T.c)); g.translate(-T.ox,-T.oy); }
/** Skinning of one leg: rest leg r ({h,k,a}) onto posed leg L; blends over kb px about the knee, fb px about the ankle. */
function pkLegXf(r,L,kb=26,fb=8){ const T1=pkBoneXf(r.h,r.k,L.h,L.k),T2=pkBoneXf(r.k,r.a,L.k,L.a),T3=pkXf(r.a,L.a,L.fa);
 const a=[0,0],b=[0,0],c=[0,0];
 return (x,y,o)=>{ const wk=pkSmooth((y-r.k[1]+kb)/(2*kb)),wf=pkSmooth((y-r.a[1]+fb)/(2*fb));
  pkApply(T1,x,y,a); pkApply(T2,x,y,b); pkApply(T3,x,y,c);
  const mx=pkLerp(a[0],b[0],wk),my=pkLerp(a[1],b[1],wk); o[0]=pkLerp(mx,c[0],wf); o[1]=pkLerp(my,c[1],wf); }; }
/** A rigid part's raster, drawn once from its vectors (figure pixels, F.w x F.h). */
function pkRaster(F,name){ const C=F._ras||(F._ras={}); if(C[name])return C[name];
 const c=document.createElement('canvas'); c.width=F.w; c.height=F.h; pkDrawPart(c.getContext('2d'),F,name,null);
 return (C[name]=c); }
/** One part of a hero in pose P (Z: the standing pose, B: the hips' map, A: the swinging arm's map). */
function pkHeroPart(g,F,part,P,Z,B,A){ const n=part.n,o=[0,0];
 if(part.k==='rigid'||part.k==='arm'||part.k==='pend'){ let T=part.k==='rigid'?B:A;
  if(part.k==='pend'){ const sw=Math.atan2(A.s,A.c)-Math.atan2(B.s,B.c);
   const swing=(part.pend||.06)*Math.sin((P.p-.18)*Math.PI*4)*P.walk; // swings a step behind the stride
   T=pkThen(pkXf(part.piv,part.piv,-(sw+P.lean)*(part.hang??.9)+swing),A); }
  g.save(); pkSetXf(g,T); g.drawImage(pkRaster(F,n),0,0,F.w,F.h); g.restore(); return; }
 if(part.k==='bone'){ const r=Z[part.side],L=P[part.side],b=part.b; // a separately painted thigh, shin or foot
  const T=b==='thigh'?pkBoneXf(r.h,r.k,L.h,L.k):b==='shin'?pkBoneXf(r.k,r.a,L.k,L.a):pkXf(r.a,L.a,L.fa);
  g.save(); pkSetXf(g,T); g.drawImage(pkRaster(F,n),0,0,F.w,F.h); g.restore(); return; }
 if(part.k==='leg'){ if(part.stand!=null&&(P.walk>0)!==!part.stand)return; // stand-only / walk-only versions
  const L=P[part.side]; g.save();
  if(part.below!=null){ const d=Math.hypot(L.k[0]-L.h[0],L.k[1]-L.h[1])||1,ux=(L.k[0]-L.h[0])/d,uy=(L.k[1]-L.h[1])/d;
   const cx=L.k[0]-ux*part.below,cy=L.k[1]-uy*part.below,B=1e4; // knee and shin only: cut across the thigh
   g.beginPath(); g.moveTo(cx-uy*B,cy+ux*B); g.lineTo(cx+uy*B,cy-ux*B); g.lineTo(cx+uy*B+ux*B,cy-ux*B+uy*B);
   g.lineTo(cx-uy*B+ux*B,cy+ux*B+uy*B); g.clip(); }
  pkDrawPart(g,F,n,pkLegXf(Z[part.side],L,part.kb,part.fb)); g.restore(); return; }
 if(part.k==='pelvis'){ pkDrawPart(g,F,n,pkPelvisXf(part,P,Z,B)); return; }
 const fl=Math.sin((P.p-(part.delay??.1))*Math.PI*4)*P.walk; // cloth answers each step a moment late
 const dk=((P.near.k[0]+P.far.k[0])-(Z.near.k[0]+Z.far.k[0]))/2-(P.hip[0]-Z.hip[0]);
 pkDrawPart(g,F,n,(x,y,out)=>{ const s=pkClamp((y-part.top)/part.span,0,1);
  if(part.k==='cloth'){ const e=Math.pow(s,1.4)*(part.edge==null?1:pkSmooth((part.edge-x)/(part.soft||70)));
   x-=(P.walk*part.trail+fl*(part.flap||6))*e; y-=P.walk*(part.lift||0)*e; } // the edge against the body stays put
  else x+=(dk*(part.follow??.4)+fl*(part.flap||3))*s;
  pkApply(B,x,y,out); }); }
/** Skin of the band between the belt and the legs (a mail skirt, trousers, a coat or robe): at its top a point moves
 *  with the hips (B), lower down more and more with the thigh under it, near or far by its x between the two hips, up
 *  to part.follow at part.top + part.span. So clothing stretches with the stride instead of the legs sliding out. */
function pkPelvisXf(part,P,Z,B){ const Tn=pkBoneXf(Z.near.h,Z.near.k,P.near.h,P.near.k),Tf=pkBoneXf(Z.far.h,Z.far.k,P.far.h,P.far.k);
 const xn=Z.near.h[0],xf=Z.far.h[0],fo=part.follow??1,a=[0,0],b=[0,0],c=[0,0];
 return (x,y,o)=>{ const wy=pkSmooth((y-part.top)/part.span)*fo,wf=pkSmooth((x-xn)/(xf-xn));
  pkApply(B,x,y,a); pkApply(Tn,x,y,b); pkApply(Tf,x,y,c);
  const mx=pkLerp(b[0],c[0],wf),my=pkLerp(b[1],c[1],wf); o[0]=pkLerp(a[0],mx,wy); o[1]=pkLerp(a[1],my,wy); }; }
/** Walk frame f of a rigged hero spec S on a canvas (S.pad px of room on both sides for the stride and the cloth). */
function pkHeroFrame(g,F,S,f){ const P=pkPose(f,S.R),Z=S.rest||(S.rest=pkPose(0,S.R));
 g.translate(S.pad||0,0);
 const B=pkXf(Z.hip,P.hip,P.lean),C=pkXf(Z.hip,[P.hip[0],P.hip[1]+P.chest*(S.chest??.5)],P.lean),a=S.arm;
 const A=a?pkThen(pkXf(a.piv,a.piv,P.swing*a.amp),C):C; // the arm hangs from the chest
 S.parts.forEach(part=>pkHeroPart(g,F,part,P,Z,part.chest?C:B,A)); }
/** Register a rigged hero: the standing sprite (assets/h-<cls>.webp) and every walk frame (assets/h-<cls>-w<f>.webp),
 *  and set the class's WALK_ANIM to the rig's frames and stride. Without its traced figure nothing changes. */
function pkHeroRig(cls,S){ const F=pkFig(S.fig||cls); if(!F)return;
 const R=S.R,L=R.thigh+R.shin,back=-Math.min(...PK_GAIT.ax)*L+(R.heel||25)+12,fwd=Math.max(...PK_GAIT.ax)*L+(R.toe||50)+12;
 R.stride=PK_GAIT.stride*L*(R.reach||1); // reach (shorter steps, a man in plate) scales the stride too
 // room on both sides for the farthest the feet reach, so no frame ever clips a foot
 S.pad=Math.ceil(Math.max(S.pad||0,back-(R.x-R.hx),R.x+R.hx+fwd-F.w));
 const w=F.w+2*(S.pad||0),h=F.h,n=PK_WALK.start+PK_WALK.loop+PK_WALK.stop,draw=(g,f)=>pkHeroFrame(g,F,S,f);
 pkRegister(`assets/h-${cls}.webp`,w,h,draw,0);
 for(let f=0;f<n;f++)pkRegister(`assets/h-${cls}-w${f}.webp`,w,h,draw,f);
 WALK_ANIM[cls]={start:PK_WALK.start,stop:PK_WALK.stop,step:+(S.R.stride/h).toFixed(4),
  loop:[...Array(PK_WALK.loop)].map((_,i)=>i/PK_WALK.loop)}; }
