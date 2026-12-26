/* The Hollow Estate · js/scene-paint-win.js
   A fight is won: how each hero takes it, posed live by the rig (scene-paint-rig.js; the pose {win: 0..1, part: his breath as it
   began}, chosen by heroPose). Nobody jumps: the feet stay planted. The strain goes out of him (knees and shoulders give, a
   long breath), then he draws himself up and salutes with what he holds, or sets his staff down on the ground (PK_WIN).
   Who is hurt, afraid or has just lost a companion only gets his breath back, head bowed ({spent: 0..1}).
   What the stage does meanwhile: winPose, winBreath (scene-poses.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Each hero's gesture: a = turn of what he holds about the shoulder (rad, - lifts what points ahead), up = px it is lifted, swing =
 *  turn of a hanging arm (- brings the hand forward), far = turn of the far arm (the cantor's bell), plant = he sets it down hard
 *  instead of holding it up. */
const PK_WIN=/** @type {Record<string,{a?:number,up?:number,swing?:number,far?:number,plant?:number}>} */({
 knight:{swing:-1.5}, alchemist:{a:-.18,up:14}, hunter:{a:-.27,up:6}, cantor:{far:-.2}, harpooner:{a:-.17,up:3},
 reaver:{a:-.26,up:18}, hussite:{a:-.17,up:8}, warden:{a:-.07,up:8},
 pilgrim:{up:28,plant:1}, nun:{up:28,plant:1}, witch:{up:30,plant:1}, zealot:{up:30,plant:1}});
const PK_PLANT=.5; // when a staff meets the ground
/** From 0 at a to 1 at b, eased. */
const pkRamp=(t,a,b)=>pkSmooth((t-a)/(b-a));
/** One breath at q (0..1) as pose overrides: the chest leads, then head and arms, then what hangs from them. It sinks from the
 *  painted height, never above it. */
function pkBreath(q,d=1){ const w=lag=>d*Math.sin(q*Math.PI*2-lag);
 return {lean:-.008*w(0),head:.014*w(.7),swing:.05*w(.7),chest:5*(d-w(0)),pend:.35*w(1.5),rock:.25*w(.7),flap:.6*w(1.8)}; }
/** What he holds, 0 at rest .. 1 raised: it dips first, rises past its height and settles; a staff comes down hard instead. */
function pkWinHold(t,plant){ const dip=-.22*pkRamp(t,.02,.16)*(1-pkRamp(t,.18,.27));
 if(plant)return pkRamp(t,.2,.4)*(1-Math.pow(pkClamp((t-.44)/(PK_PLANT-.44),0,1),2));
 return dip+pkRamp(t,.2,.4)*(1-pkRamp(t,.72,.96))+.09*Math.sin(Math.PI*pkClamp((t-.33)/.16,0,1)); }
/** Standing-pose state of a won fight (see pkAct): G is the standing state, V0 the hips' height in it. */
function pkWinAct(a,G,V0,W){ const spent=a.spent!=null,t=spent?a.spent:a.win,k0=1-pkRamp(t,0,.14),k1=pkRamp(t,.86,1);
 const b0=pkBreath(a.part||0),b1=pkBreath(0),x={}; for(const k in b0)x[k]=b0[k]*k0+b1[k]*k1; // out of one breath, into the next
 const add=o=>{ for(const k in o)x[k]=(x[k]||0)+o[k]; }; let drop=0;
 if(spent){ const s=pkRamp(t,0,.2)*(1-pkRamp(t,.74,1)),h=Math.sin(Math.PI*2*(t*2.6-.2))*s; // bowed, two heavy breaths
  drop=9*s; add({lean:.05*s-.012*h,head:.17*s-.02*h,chest:9*s+5*h,swing:-.1*s,rock:1.6*s-.5*h,pend:.4*h,flap:.8*h}); }
 else{ const sag=pkRamp(t,0,.15)*(1-pkRamp(t,.18,.34)),up=pkRamp(t,.2,.42)*(1-pkRamp(t,.74,.98)),hold=pkWinHold(t,W.plant);
  const hit=W.plant?pkJolt(pkClamp((t-PK_PLANT+.02)/.24,0,1)):0; // the staff meets the ground: it goes through him
  drop=11*sag+5*hit; add({lean:.04*sag-.03*up,head:.1*sag-.1*up+.04*hit,chest:10*sag+3*hit,swing:(W.swing||0)*hold,
   pend:.8*sag-.9*(pkRamp(t,.24,.36)-pkRamp(t,.36,.6))+.7*hit,rock:0,flap:1.1*sag-1.3*up*(1-pkRamp(t,.4,.7))+.9*hit});
  x.farUp=(W.far||0)*hold;
  x.held={a:(W.a||0)*hold,up:W.plant?W.up*Math.max(0,hold)+12*sag:(W.up||0)*Math.max(0,hold)}; } // sagging, he leans on his staff
 const leg=s=>({...s,ay:V0-drop}); return {...G,near:leg(G.near),far:leg(G.far),hip:V0-drop,x}; }
