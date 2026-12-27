/* The Hollow Estate · js/scene-paint-rig.js
   The walk rig of the runtime-drawn heroes: a pose per walk frame (hips, knees, ankles, foot roll, arm swing, cloth)
   and the parts of a traced figure (scene-paint.js) moved by it. A walk has three stretches, each posed at any point
   ({go: 0..1, part}, walkPose in scene-sprites.js): 0 steps off from the standing pose, 1 the loop of two steps, 2 comes
   to rest. In the loop a planted foot slides back at exactly the speed the ground passes (R.stride px per step =
   WALK_ANIM step x image height), so feet never skate; the near leg leads at phase 0.
   Part kinds (each a separately painted part of the hero's parts sheet): rigid (moves with the hips, or the chest),
   bone (a thigh, shin or foot on its bone), pelvis (a skirt or tabard stretched between the hips and the thighs),
   cloth (trails back and flutters while walking), arm (swings about the shoulder; far: 1 about S.arm2's), pend (hangs from a pivot on the
   arm, e.g. a lantern).
   A pose is a list of part maps (pkHeroMaps): a rigid turn T, or xf bending the part. The press moves its meshes by them.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PK_WALK={start:4,loop:24,stop:4}; // the frames dev/fig_walk.cjs draws for review; the game poses in between them too
const PK_PACE=.34; // ground per step as a share of the image height (all heroes are drawn ~the same height)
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
/** Gait state of walk frame f (dev review): pkGo at that frame's place in its stretch. */
function pkGait(f,R){ const N=PK_WALK; return f<=0?pkGo(0,0,R):f<N.start?pkGo(0,f/N.start,R)
 :f<N.start+N.loop?pkGo(1,(f-N.start)/N.loop,R):pkGo(2,Math.min(1,(f-N.start-N.loop+1)/N.stop),R); }
/** Gait state at x (0..1) of a walk's stretch: legs (near, far), hip height above the planted ankle, torso pitch, walk amount.
 *  Stretch 0 steps from the painting's stance into the cycle's heel strike, 1 is the cycle, 2 steps back into the stance
 *  (2.25: from a quarter of the cycle on, wherever the walk happens to end). */
function pkGo(part,x,R){ const L=R.thigh+R.shin,K=R.reach||1,V0=R.gy-R.ank-R.hy;
 const st={ax:R.standX[0],ay:V0,fa:0},sf={ax:R.standX[1],ay:V0,fa:0};
 if(part===0&&x<=0)return {near:st,far:sf,hip:V0,torso:0,walk:0,p:0};
 if(part===0){ const e=pkSmooth(x),c=pkCycle(0,L,K);
  return {near:pkLegMix(st,c.near,e,1,L),far:pkLegMix(sf,c.far,e,0,L),hip:pkLerp(V0,c.hip,e),torso:0,walk:e,p:0}; }
 if(part===1){ const p=x,c=pkCycle(p,L,K); return {near:c.near,far:c.far,hip:c.hip,torso:pkG('torso',p),walk:1,p}; }
 const e=pkSmooth(x),p=part-2,c=pkCycle(p,L,K),fw=p<.5?1:0; // the leg in the air is the one that is set down beside the other
 return {near:pkLegMix(c.near,st,e,1-fw,L),far:pkLegMix(c.far,sf,e,fw,L),hip:pkLerp(c.hip,V0,e),
  torso:p?pkG('torso',p)*(1-e):0,walk:1-e,p}; }
/** A flinch at t (0..1): the body's jolt, quick in and slow out. */
const pkJolt=t=>pkSmooth(t/.15)*(1-pkSmooth((t-.15)/.85));
/** Gait state (standing, as pkGait) and pose overrides (x) of {idle: 0..1 through a breath}, {hit: 0..1 through a flinch}, a won
 *  fight (scene-paint-win.js) or a strike (scene-paint-strike.js); S: his spec.
 *  The overrides: lean, head and swing in radians, chest px down, pend / rock / flap x the part's own walking amount,
 *  held: what he raises. */
function pkAct(a,R,S){ if(a.run!=null)return pkRunAct(a,R); // a run (scene-paint-run.js)
 if(a.go!=null)return pkGo(a.part,a.go,R);
 const V0=R.gy-R.ank-R.hy,hit=a.hit!=null?[pkJolt(a.hit),pkJolt(a.hit-.12)]:null, // the jolt, and what trails behind it
  drop=hit?13*hit[0]:0; // knees give under a blow
 const G={near:{ax:R.standX[0],ay:V0-drop,fa:0},far:{ax:R.standX[1],ay:V0-drop,fa:0},hip:V0-drop,torso:0,walk:0,p:0};
 if(hit){ const [j,l]=hit;
  // the arms lag behind the jolt, so a long blade or staff stays in the image
  return {...G,x:{lean:-.11*j,head:.17*l,swing:.15*j,chest:0,pend:1.4*l,rock:.7*j,flap:1.3*l}}; }
 if(a.strike!=null)return pkStrikeAct(a,G,V0,R,S);
 return a.idle==null?pkWinAct(a,G,V0,S.win||{}):{...G,x:pkBreath(a.idle,a.deep)}; }
/** Full pose of walk frame f for rig R (image pixels). R: x hips' centre, gy ground, hy the hips' height in the
 *  painting, hx half the hip spread, thigh, shin, ank (ankle above the sole), standX (ankles from their hips at rest:
 *  near, far), lean. f may be a pkAct pose instead of a frame. Returns {hip, lean, walk, p, near:{h,k,a,fa}, far:{...}}. */
function pkPose(f,R,S){ const act=typeof f==='object'?pkAct(f,R,S):null,G=act||pkGait(f,R);
 const gA=R.gy-R.ank,hy=gA-G.hip,hip=[R.x,hy],L=R.thigh+R.shin;
 const hx=pkLerp(R.hx,R.hxWalk??R.hx,G.walk); // the painting's 3/4 hip spread narrows to a side view when walking
 const x=R.x-(R.back||0)*G.walk; // legs walk this much further back under the body than the painting's hips
 const gl=R.glide??1; // a long robe: feet stay low and flat under the hem
 const leg=(s,off)=>{ const h=[x+off,hy],ay=G.hip-(G.hip-s.ay)*gl,want=[h[0]+s.ax,Math.min(gA,hy+ay)],ik=pkIK(h,want,R.thigh,R.shin,1);
  return {h,k:ik.j,a:ik.t,fa:s.fa*gl}; };
 const lean=(R.lean||.03)*G.walk+G.torso*(R.sway||1)*Math.PI/180; // sway: torso rocking x the capture's
 return {hip,lean,
 // the head keeps level against the torso's lean and rocking (R.stab of it cancelled), nodding a little with each step
 head:-lean*(R.stab??.7)+(R.nod??.025)*Math.sin((G.p-.2)*Math.PI*4)*G.walk,
 walk:G.walk,p:G.p,f,
  swing:-pkG('arm',G.p+.5)*Math.PI/180*G.walk, // the near arm, opposite the near leg (a canvas turn: + takes the hand back)
  chest:(pkG('hj',G.p)-pkG('hj',G.p-.06))*L*G.walk, // the chest follows the hips' rise and fall a moment late
  near:leg(G.near,-hx),far:leg(G.far,hx),pend:0,rock:0,flap:0,...(act?act.x:{})}; }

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
/** Extra turn of a part about its own joint, on top of the map T it rides: the head about its neck (the foot of the
 *  head's box, part.neck [x,y] overrides), a carried arm or prop rocking about the
 *  shoulder (part.rock {amp, delay, piv}), the forearm bending with the arm's swing (part.flex rad about part.elbow
 *  [x,y]). Everything one arm holds, a pend too, needs the same rock / flex, or it comes off the hand.
 *  part.dx: the part sits this much further ahead than it was traced (its elbow is given where it then sits). */
function pkJoint(F,part,P,T){ const n=part.n;
 if(part.dx){ const {dx,...q}=part; return pkThen(pkXf([0,0],[dx,0],0),pkJoint(F,q,P,T)); }
 if(part.head||n==='head'){ const b=pkBox(F,n),v=part.neck||[(b[0]+b[2])/2,b[3]-(b[3]-b[1])*.12];
  return pkThen(pkXf(v,v,P.head),T); }
 if(part.rs&&P.run){ const b=pkBox(F,part.rs.of),v=[(b[0]+b[2])/2,b[1]+(b[3]-b[1])*.12]; // a run: the far arm (and what it holds) swings
  return pkThen(pkXf(v,v,-P.swing*part.rs.amp),T); } // opposite the near arm, about the top of the box of part rs.of
 if(part.rock){ const r=part.rock,t=pkBox(F,'torso'),up=P.held,q=up?(up.share&&up.share[n])??1:0; // a won fight, a strike: he raises it
  const o=q&&up.of?pkBox(F,up.of):null; // default: the shoulder is on the torso, up.of: at the top of that arm
  const v=r.piv||(o?[(o[0]+o[2])/2,o[1]+(o[3]-o[1])*.14]:[(t[0]+t[2])/2,t[1]+(t[3]-t[1])*.2]);
  const turn=(r.amp||.03)*(Math.sin((P.p-(r.delay??.15))*Math.PI*4)*P.walk+P.rock);
  if(up&&up.at)return pkThen(pkXf(up.at,up.to,turn+up.a),T); // held by the hands (S.hold), it turns where they grip it
  return pkThen(q?pkXf(v,[v[0]+(up.dx||0)*q,v[1]-up.up*q],turn+up.a*q):pkXf(v,v,turn),T); }
 if(part.flex){ const v=part.elbow,w=pkClamp(-P.swing/.35,-1,1)*.5+.5; // bends as the arm comes forward, hangs straight behind
  return pkThen(pkXf(v,v,-part.flex*w*P.walk),T); }
 return T; }
/** The map of one part of a hero in pose P: {n, T: a rigid turn} or {n, xf(x,y,out): a bend} (Z: the standing pose, B: the
 *  hips' map, A: the swinging arm's map). */
function pkPartMap(F,part,P,Z,B,A){ const n=part.n;
 if(part.k==='rigid')return {n,T:pkJoint(F,part,P,B)};
 if(part.k==='arm')return {n,T:pkJoint(F,part,P,A)};
 if(part.k==='pend'){ A=pkJoint(F,part,P,A); // a hanging thing follows the hand that holds it
  const sw=Math.atan2(A.s,A.c)-Math.atan2(B.s,B.c);
  const swing=(part.pend||.06)*(Math.sin((P.p-.18)*Math.PI*4)*P.walk+P.pend); // swings a step behind the stride
  return {n,T:pkThen(pkXf(part.piv,part.piv,-(sw+P.lean)*(part.hang??.9)+swing),A)}; }
 if(part.k==='bone'){ const r=Z[part.side],L=P[part.side],b=part.b; // a separately painted thigh, shin or foot
  return {n,T:b==='thigh'?pkBoneXf(r.h,r.k,L.h,L.k):b==='shin'?pkBoneXf(r.k,r.a,L.k,L.a):pkXf(r.a,L.a,L.fa)}; }
 if(part.k==='pelvis')return {n,xf:pkPelvisXf(part,P,Z,B)};
 const fl=Math.sin((P.p-(part.delay??.1))*Math.PI*4)*P.walk+P.flap; // cloth answers each step a moment late
 return {n,xf:(x,y,out)=>{ const s=pkClamp((y-part.top)/part.span,0,1);
  const e=Math.pow(s,1.4)*(part.edge==null?1:pkSmooth((part.edge-x)/(part.soft||70))); // the edge at the body stays put
  x-=(P.walk*part.trail+fl*(part.flap||6))*e; y-=P.walk*(part.lift||0)*e;
  pkApply(B,x,y,out); }}; }
/** Skin of the band between the belt and the legs (a mail skirt, trousers, a coat or robe): at its top a point moves
 *  with the hips (B), lower down more and more with the thigh under it, near or far by its x between the two hips, up
 *  to part.follow at part.top + part.span. So clothing stretches with the stride instead of the legs sliding out.
 *  part.lead (a long robe): its front follows whichever thigh leads and its back the trailing one, not near and far;
 *  part.band [x0, x1] (hips closer together than the robe is wide): the x range over which back turns into front;
 *  walking, both halves are then measured from a thigh hanging straight down, so both steps spread the robe alike. */
function pkPelvisXf(part,P,Z,B){ const w=part.band?P.walk:0,bone=s=>{ const r=Z[s],L=P[s],k=[pkLerp(r.k[0],r.h[0],w),r.k[1]];
  return pkBoneXf(r.h,k,L.h,L.k); },Tn=bone('near'),Tf=bone('far');
 const [xn,xf]=part.band||[Z.near.h[0],Z.far.h[0]],fo=part.follow??1,a=[0,0],b=[0,0],c=[0,0];
 const sw=part.lead?pkSmooth((P.near.k[0]-P.far.k[0])/20+.5):0; // 1: the near thigh leads
 return (x,y,o)=>{ const wy=pkSmooth((y-part.top)/part.span)*fo,w0=pkSmooth((x-xn)/(xf-xn)),wf=w0+(1-2*w0)*sw;
  pkApply(B,x,y,a); pkApply(Tn,x,y,b); pkApply(Tf,x,y,c);
  const mx=pkLerp(b[0],c[0],wf),my=pkLerp(b[1],c[1],wf); o[0]=pkLerp(a[0],mx,wy); o[1]=pkLerp(a[1],my,wy); }; }
/** The arms of a hero who holds one weapon in two hands. S.hold {of: its part, head: px from the front grip to its head,
 *  along: which way it points from the front hand to the back one, hands: [near, far] {sh, el, ha: shoulder, elbow, grip as
 *  painted, stiff: the upper arm is behind the body and only follows halfway, or not at all once the hand slides,
 *  art: shoulder and elbow of that sleeve where its paint lies, if it was copied from the other arm}}.
 *  The weapon goes where the pose puts it, W, and each arm bends after it, its hand always on the shaft: {of: map of the weapon,
 *  arms: per hand the maps of upper arm and forearm {u, f}}. held.slip: px each hand slid along the shaft, held.roll: 0..1 half a
 *  turn of the weapon about its shaft, so the edge leads. */
function pkHoldMaps(F,S,P,C){ const H=S.hold,[ux,uy]=H.along,W=pkJoint(F,S.parts.find(p=>p.n===H.of),P,C),X=P.held||{},slip=X.slip||[0,0];
 const k=Math.cos(Math.PI*(X.roll||0)),[ax,ay]=H.hands[0].ha;
 const roll=(x,y,o)=>{ const head=pkClamp((-H.head-(x-ax)*ux-(y-ay)*uy)/6,0,1); // the shaft is round: only the head shows the turn
  const q=((y-ay)*ux-(x-ax)*uy)*(k-1)*head; pkApply(W,x-uy*q,y+ux*q,o); };
 return {of:X.roll?{n:H.of,xf:roll}:{n:H.of,T:W},arms:H.hands.map((h,i)=>{ const s=[0,0],t=[0,0],e=[0,0];
  pkApply(C,h.sh[0],h.sh[1],s); pkApply(C,h.el[0],h.el[1],e); pkApply(W,h.ha[0]+ux*slip[i],h.ha[1]+uy*slip[i],t);
  if(!h.stiff){ const l1=Math.hypot(h.el[0]-h.sh[0],h.el[1]-h.sh[1]),l2=Math.hypot(h.ha[0]-h.el[0],h.ha[1]-h.el[1]);
   const dx=t[0]-s[0],dy=t[1]-s[1],d=pkClamp(Math.hypot(dx,dy),Math.abs(l1-l2)+1,(l1+l2)*.999);
   const a=Math.atan2(dy,dx)+Math.acos(pkClamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)); // the elbow hangs below
   e[0]=s[0]+Math.cos(a)*l1; e[1]=s[1]+Math.sin(a)*l1; }
  else{ const r=[0,0],q=.5*(1-pkClamp(Math.abs(slip[i])/30,0,1)); pkApply(C,h.ha[0],h.ha[1],r); // the forearm reaches from the hand
   const dx=e[0]+(t[0]-r[0])*q-t[0],dy=e[1]+(t[1]-r[1])*q-t[1],k2=Math.hypot(h.ha[0]-h.el[0],h.ha[1]-h.el[1])/Math.hypot(dx,dy);
   e[0]=t[0]+dx*k2; e[1]=t[1]+dy*k2; }
  return {u:pkBoneXf(...(h.art||[h.sh,h.el]),s,e),
   f:pkXf(h.ha,t,Math.atan2(t[1]-e[1],t[0]-e[0])-Math.atan2(h.ha[1]-h.el[1],h.ha[0]-h.el[0]))}; })}; }
/** Every part's map, bottom part first, of a rigged hero spec S in pose f (a walk frame or a pkAct pose). */
function pkHeroMaps(F,S,f){ const P=pkPose(f,S.R,S),Z=S.rest||(S.rest=pkPose(0,S.R));
 const B=pkXf(Z.hip,P.hip,P.lean),C=pkXf(Z.hip,[P.hip[0],P.hip[1]+P.chest*(S.chest??.5)],P.lean),a=S.arm;
 const A=a?pkThen(pkXf(a.piv,a.piv,P.swing*a.amp),C):C; // the arm hangs from the chest
 const b=S.arm2,A2=b?pkThen(pkXf(b.piv,b.piv,-P.swing*b.amp+(P.farUp||0)),C):A; // the far arm (parts with far: 1) swings opposite
 const H=S.hold?pkHoldMaps(F,S,P,C):null;
 return S.parts.map(part=>part.k==='hold'?{n:part.n,T:H.arms[part.hand][part.b]}:H&&part.n===S.hold.of?H.of
  :pkPartMap(F,part,P,Z,part.chest?C:B,part.far?A2:A)); }
/** Draw a rigged hero in pose f on a 2D canvas (S.pad px of room on both sides for the stride and the cloth). */
function pkHeroFrame(g,F,S,f){ g.translate(S.pad||0,0);
 for(const m of pkHeroMaps(F,S,f)){ g.save(); if(m.T)pkSetXf(g,m.T); pkDrawPart(g,F,m.n,m.xf||null); g.restore(); } }
/** Class key of a rigged hero drawn without his painted lantern (on the road): PK_NL[cls], only for heroes who hold one. */
const PK_NL_SUF='_nl',PK_NL=/** @type {Record<string,string>} */({});
/** Register a rigged hero (assets/h-<cls>.webp) and set the class's WALK_ANIM {step: ground of one step as a share of his
 *  image height, run} from the rig's stride. Without its traced figure nothing changes. */
function pkHeroRig(cls,S){ const F=pkFig(S.fig||cls); if(!F)return;
 const R=S.R,L=R.thigh+R.shin,back=-Math.min(...PK_GAIT.ax)*L+(R.heel||25)+12,fwd=Math.max(...PK_GAIT.ax)*L+(R.toe||50)+12;
 // every hero steps the same ground per step (PK_PACE of the image height), so legs move at one speed; reach caps it
 // (shorter steps: a man in plate, a long robe) and a capped hero takes quicker, smaller steps
 R.stride=Math.min(PK_GAIT.stride*L*(R.reach||1),PK_PACE*F.h);
 // room on both sides for the farthest the feet reach, so no frame ever clips a foot
 S.pad=Math.ceil(Math.max(S.pad||0,back-(R.x-R.hx),R.x+R.hx+fwd-F.w));
 const w=F.w+2*(S.pad||0),h=F.h,anim=/** @type {any} */({step:+(S.R.stride/h).toFixed(4)});
 S.strike=PK_STRIKE[cls]; S.win=PK_WIN[cls]; // his gesture after a won fight (scene-paint-win.js)
 if(S.run)anim.run=pkRunAnim(R,h); // opted in: a run beside the walk (scene-paint-run.js)
 pkHeroSet(cls,F,S,w,h); WALK_ANIM[cls]=anim;
 if(!S.parts.some(p=>p.n==='lantern'))return;
 // The same hero with empty hands, for the road: there the party's one lantern is the game's (exploreLantern), carried by
 // whoever leads, so a painted one would be a second lantern. Fights and the roster keep the painted one.
 const nl=cls+PK_NL_SUF; PK_NL[cls]=nl; PK_RIGGED.add(nl); WALK_ANIM[nl]=anim;
 pkHeroSet(nl,F,{...S,parts:S.parts.filter(p=>p.n!=='lantern')},w,h); }
/** Register one rig under the asset key of class key cls: his standing figure, and everything the press needs to pose him. */
function pkHeroSet(cls,F,S,w,h){ PAINTERS[`assets/h-${cls}.webp`]={F,S,w,h,draw:(g,f)=>pkHeroFrame(g,F,S,f)}; }
