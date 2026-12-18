/* The Hollow Estate — Ještěd · js/scene-paint-rig.js
   The walk rig of the runtime-drawn heroes: a pose per walk frame (hips, knees, ankles, foot roll, arm swing, cloth)
   and the parts of a traced figure (scene-paint.js) moved by it. Frames follow WALK_ANIM (walkFrame in
   scene-sprites.js): 4 start frames (frame 0 = standing, also the combat sprite), a 16-frame loop of two steps and
   4 stop frames ending on the standing pose. In the loop a planted foot slides back at exactly the speed the ground
   passes (R.stride px per step = WALK_ANIM step x image height), so feet never skate; the near leg leads at phase 0.
   Part kinds: rigid (moves with the hips and lean), leg (every outline point skinned to thigh, shin and foot, blended
   over the knee and ankle so the leg bends without a seam), cloth (trails back and flutters while walking), hang
   (a hem that follows the knees), arm (swings about a pivot), pend (hangs from a pivot on its parent, e.g. a lantern).
   Rigid parts are drawn once into a cache and only moved; the others are drawn from their vectors every frame.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PK_WALK={start:4,loop:16,stop:4};
const pkClamp=(v,a,b)=>v<a?a:v>b?b:v;
/** Two-bone IK from root r to target t: {j: middle joint, t: reached end}. dir 1 bends the joint forward (+x). */
function pkIK(r,t,l1,l2,dir=1){ const dx=t[0]-r[0],dy=t[1]-r[1]; let d=Math.hypot(dx,dy)||1,e=t;
 const dm=(l1+l2)*.999; if(d>dm){ e=[r[0]+dx/d*dm,r[1]+dy/d*dm]; d=dm; }
 const base=Math.atan2(dy,dx),c=Math.acos(pkClamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
 const j1=[r[0]+Math.cos(base-c)*l1,r[1]+Math.sin(base-c)*l1],j2=[r[0]+Math.cos(base+c)*l1,r[1]+Math.sin(base+c)*l1];
 return {j:(j1[0]>j2[0])===(dir>0)?j1:j2,t:e}; }
/** How far a foot rolled by fa (toe down > 0) must rise so its lowest sole point stays on the ground. */
function pkFootDrop(fa,R){ const c=Math.cos(fa),s=Math.sin(fa);
 return Math.max(0,R.toe*s+R.ank*c-R.ank,-R.heel*s+R.ank*c-R.ank); }
/** Leg state at loop phase q (0: heel strike in front, .5: toe-off behind): ankle x from the hip, lift, foot roll. */
function pkLegLoop(q,R){ q=((q%1)+1)%1; const S=R.stride;
 if(q<.5){ const u=q/.5,fa=u<.12?-.22*(1-u/.12):u>.66?.55*Math.pow((u-.66)/.34,1.5):0;
  return {ax:S/2-S*u,fa,lift:pkFootDrop(fa,R),down:1}; }
 const v=(q-.5)/.5,fa=v<.6?pkLerp(.55,.08,v/.6):pkLerp(.08,-.22,(v-.6)/.4);
 return {ax:-S/2+S*pkSmooth(v),fa,lift:pkFootDrop(fa,R)+R.lift*Math.sin(Math.PI*Math.pow(v,.75)),down:0}; } // lift peaks early
/** Blend two leg states; arc lifts the foot through the middle of the blend (a step taken, not a slide). */
function pkLegBlend(A,B,w,arc,R){ const fa=pkLerp(A.fa,B.fa,w);
 return {ax:pkLerp(A.ax,B.ax,w),fa,lift:pkFootDrop(fa,R)+arc*R.lift*Math.sin(Math.PI*w),down:arc?0:1}; }
/** Gait state of walk frame f: legs (near, far), hip height offset, arm swing, walk amount (0 stand .. 1 stride). */
function pkGait(f,R){ const st={ax:R.standX[0],fa:0,lift:0,down:1},sf={ax:R.standX[1],fa:0,lift:0,down:1};
 const N=PK_WALK,lb=(p)=>R.bob*Math.cos(4*Math.PI*p);
 const up=-(R.standUp||0);
 if(f<=0)return {near:st,far:sf,bob:up,swing:0,walk:0,p:0};
 if(f<N.start){ const w=f/N.start,e=pkSmooth(w);
  return {near:pkLegBlend(st,pkLegLoop(0,R),e,1,R),far:pkLegBlend(sf,pkLegLoop(.5,R),e,0,R),
   bob:pkLerp(up,lb(0),e),swing:-e,walk:e,p:0}; }
 if(f<N.start+N.loop){ const p=(f-N.start)/N.loop;
  return {near:pkLegLoop(p,R),far:pkLegLoop(p+.5,R),bob:lb(p),swing:-Math.cos(2*Math.PI*p),walk:1,p}; }
 const w=Math.min(1,(f-N.start-N.loop+1)/N.stop),e=pkSmooth(w);
 return {near:pkLegBlend(pkLegLoop(0,R),st,e,0,R),far:pkLegBlend(pkLegLoop(.5,R),sf,e,1,R),
  bob:pkLerp(lb(0),up,e),swing:-(1-e),walk:1-e,p:0}; }
/** Fit a rig's hips to its legs (R.hy: the hips' height in the painting): the stance leg is all but straight at
 *  mid-stance and the hips drop only as far as the stride needs at double support, so the walk bobs like a person's
 *  instead of crouching on bent knees. Sets hipH, standUp, bob and (unless given) lift. */
function pkRigFit(R){ if(R.hy==null)return R; const L=R.thigh+R.shin,S=R.stride;
 const Vp=.985*L,Vc=Math.sqrt(Math.max(1,(.995*L)**2-(S/2)**2)),mean=(Vp+Vc)/2;
 R.bob=(Vp-Vc)/2; R.hipH=R.ank+mean; R.standUp=(R.gy-R.ank-R.hy)-mean; if(R.lift==null)R.lift=.13*L;
 return R; }
/** Full pose of walk frame f for rig R: joints in image pixels. R: {x, gy, hipH, hx, thigh, shin, ank, toe, heel,
 *  stride, lift, bob, standX:[near,far], lean}. Returns {hip, lean, walk, swing, p, near:{h,k,a,fa}, far:{...}}. */
function pkPose(f,R){ const G=pkGait(f,R),hy=R.gy-R.hipH+G.bob,hip=[R.x,hy];
 const leg=(s,off)=>{ const h=[R.x+off,hy],want=[h[0]+s.ax,R.gy-R.ank-s.lift],ik=pkIK(h,want,R.thigh,R.shin,1);
  return {h,k:ik.j,a:ik.t,fa:s.fa,down:s.down}; };
 return {hip,lean:(R.lean||.035)*G.walk,walk:G.walk,swing:G.swing,p:G.p,f,
  near:leg(G.near,-R.hx),far:leg(G.far,R.hx)}; }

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
   T=pkThen(pkXf(part.piv,part.piv,-(sw+P.lean)*(part.hang??.9)-(part.lag||.06)*P.swing*P.walk),A); }
  g.save(); pkSetXf(g,T); g.drawImage(pkRaster(F,n),0,0); g.restore(); return; }
 if(part.k==='leg'){ if(part.stand!=null&&(P.walk>0)!==!part.stand)return; // stand-only / walk-only versions
  pkDrawPart(g,F,n,pkLegXf(Z[part.side],P[part.side],part.kb,part.fb)); return; }
 if(part.k==='pelvis'){ pkDrawPart(g,F,n,pkPelvisXf(part,P,Z,B)); return; }
 const fl=Math.sin(P.p*Math.PI*4)*P.walk;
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
 const B=pkXf(Z.hip,P.hip,P.lean),a=S.arm;
 const A=a?pkThen(pkXf(a.piv,a.piv,P.swing*a.amp*P.walk),B):B;
 S.parts.forEach(part=>pkHeroPart(g,F,part,P,Z,B,A)); }
/** Register a rigged hero: the standing sprite (assets/h-<cls>.webp) and every walk frame (assets/h-<cls>-w<f>.webp),
 *  and set the class's WALK_ANIM to the rig's frames and stride. Without its traced figure nothing changes. */
function pkHeroRig(cls,S){ const F=pkFig(S.fig||cls); if(!F)return; pkRigFit(S.R);
 const w=F.w+2*(S.pad||0),h=F.h,n=PK_WALK.start+PK_WALK.loop+PK_WALK.stop,draw=(g,f)=>pkHeroFrame(g,F,S,f);
 pkRegister(`assets/h-${cls}.webp`,w,h,draw,0);
 for(let f=0;f<n;f++)pkRegister(`assets/h-${cls}-w${f}.webp`,w,h,draw,f);
 WALK_ANIM[cls]={start:PK_WALK.start,stop:PK_WALK.stop,step:+(S.R.stride/h).toFixed(4),
  loop:[...Array(PK_WALK.loop)].map((_,i)=>i/PK_WALK.loop)}; }
