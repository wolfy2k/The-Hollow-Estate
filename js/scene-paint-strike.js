/* The Hollow Estate · js/scene-paint-strike.js
   A hero strikes: he gathers himself, lets fly with what he holds, and comes back to rest. Posed live by the rig
   (scene-paint-rig.js; the pose {strike: 0..1, part: style + his breath as it began}). strike runs through three stretches: up to
   a third he winds up, at two thirds the blow lands (or the shot leaves), at 1 he stands again. What moves it: strikeTo
   (scene-poses.js), told by the fight (combat-flow.js), so the blow always lands with the damage.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The ways to strike; the number is part of the pose. blow: at close quarters, shot: from afar, call: for his own side. */
const PK_STYLES=['blow','shot','call'];
/* What the body does, wound up (w) and as it strikes (h): lean and head (rad, + forward), drop (px the hips sink), step (how far
   he steps into it: 1 = a full lunge), flap and pend (how far cloth and what hangs is thrown). */
const PK_BODY=/** @type {Record<string,{w:any,h:any}>} */({
 swing:{w:{lean:-.1,head:.05,drop:12,step:-.12,flap:1.2,pend:1},h:{lean:.17,head:-.1,drop:16,step:1,flap:-2.2,pend:-1.6}},
 thrust:{w:{lean:-.07,head:.04,drop:14,step:-.1,flap:.9,pend:.8},h:{lean:.15,head:-.1,drop:14,step:1,flap:-2,pend:-1.4}},
 aim:{w:{lean:.03,head:.04,drop:5,step:.2,flap:.2,pend:.2},h:{lean:-.055,head:.03,drop:2,step:.2,flap:-.9,pend:-.8}},
 toss:{w:{lean:-.1,head:-.02,drop:8,step:-.1,flap:.9,pend:.8},h:{lean:.13,head:-.06,drop:9,step:.5,flap:-1.6,pend:-1.4}},
 cast:{w:{lean:-.06,head:-.07,drop:0,step:0,flap:.8,pend:.7},h:{lean:.09,head:-.03,drop:8,step:.1,flap:-1.5,pend:-1.4}},
 call:{w:{lean:-.03,head:-.1,drop:0,step:0,flap:.5,pend:.5},h:{lean:-.02,head:-.08,drop:0,step:0,flap:-.6,pend:-.6}}});
/** Each hero's blow, shot and call: a body of PK_BODY and what his hands do, wound up and striking: a = turn of what he holds about
 *  the shoulder (rad, - up), up / dx = px it is lifted / pushed ahead, swing / far = turn of a hanging arm / of the far arm. Where
 *  the hands differ, share says how much of it a part takes (default 1), and of names the arm whose own shoulder it turns about.
 *  grip = a weapon in two hands (S.hold) turns about the front hand and dx / up move that hand; near / far = px each hand slides
 *  along the shaft (- toward the blade), arc / out = px the front hand rises / goes ahead on the way,
 *  roll = half turns of the shaft in his hands, so the edge comes first.
 *  tip = where the shot leaves him, ahead and up, as a share of his height.
 *  Keep it small enough that no sleeve leaves its shoulder, and a raised blade within ~90 figure px above the head. */
const PK_STRIKE=/** @type {Record<string,Record<string,any>>} */({
 knight:{blow:{b:'swing',w:{swing:-3.7},h:{swing:-1.25}},call:{b:'call',w:{swing:-2},h:{swing:-1.8}}},
 warden:{blow:{b:'swing',grip:1,arc:16,out:44,w:{a:-.3,dx:-16,up:20},
   h:{a:3.13,dx:66,up:-66,near:-30,far:-67,roll:1}},shot:{tip:[.36,.48],b:'cast',w:{a:-.02,up:12,dx:-10},h:{a:-.2,dx:10}},
  call:{b:'call',w:{up:12},h:{up:10}}},
 reaver:{blow:{b:'swing',w:{a:-.85,up:24},h:{a:.32,dx:20}}},
 hussite:{blow:{b:'swing',of:'arm_u',share:{arm_b:0},w:{a:-1.25},h:{a:-.6}},call:{b:'call',w:{a:-.2,up:10},h:{a:-.18,up:8}}},
 pilgrim:{blow:{b:'swing',w:{a:-.2,up:12},h:{a:.42,dx:14}},shot:{tip:[.12,.3],b:'cast',w:{swing:.5},h:{swing:-1.7}},
  call:{b:'call',w:{a:-.05,up:20},h:{a:-.04,up:18}}},
 harpooner:{blow:{b:'thrust',w:{a:.04,dx:-22},h:{a:.1,dx:12}},shot:{tip:[.58,.67],b:'thrust',w:{a:-.12,dx:-24,up:4},h:{a:.06,dx:12}}},
 hunter:{shot:{tip:[.46,.57],b:'aim',share:{farm:.42},w:{a:-.66,up:16,dx:6},h:{a:-.78,up:16,dx:-12}}},
 alchemist:{shot:{tip:[.3,.7],b:'toss',w:{a:-.5,up:10,dx:-20},h:{a:.35,dx:20}},call:{b:'call',w:{a:-.2,up:16},h:{a:-.16,up:12}}},
 cantor:{shot:{tip:[.3,.77],b:'cast',w:{far:-.4},h:{far:.35}},call:{b:'call',w:{far:-.26},h:{far:-.2}}},
 nun:{shot:{tip:[.32,.77],b:'cast',w:{a:-.12,up:22},h:{a:.26,dx:16}},call:{b:'call',w:{up:24},h:{up:20}}},
 witch:{shot:{tip:[.43,.8],b:'cast',w:{a:-.14,up:30},h:{a:.28,dx:20}},call:{b:'call',w:{up:32},h:{up:28}}},
 zealot:{shot:{tip:[.32,.71],b:'cast',w:{a:-.14,up:30},h:{a:.3,dx:20}},call:{b:'call',w:{up:32},h:{up:28}}}});
/** One number of a strike at t (0..3) from its wound-up and striking values: gathered softly, let go ever faster, brought back. */
function pkStrikeMix(t,w,h){ if(t<1)return w*pkSmooth(t); if(t<2)return w+(h-w)*Math.pow(t-1,1.9);
 return h*(1-pkSmooth(t-2)); }
/** Standing-pose state of a strike (see pkAct): G the standing state, V0 the hips' height in it, S the hero's spec. */
function pkStrikeAct(a,G,V0,R,S){ const t=a.strike*3,n=Math.floor(a.part||0),M=S.strike||{};
 const K=M[PK_STYLES[n]]||(n<2&&(M.blow||M.shot))||{b:'call',w:{},h:{}};
 const B=PK_BODY[K.b],m=k=>pkStrikeMix(t,B.w[k]||0,B.h[k]||0),c=k=>pkStrikeMix(t,K.w[k]||0,K.h[k]||0);
 const k0=1-pkRamp(t,0,.6),k1=pkRamp(t,2.6,3),b0=pkBreath((a.part||0)-n),b1=pkBreath(0),x={};
 for(const k in b0)x[k]=b0[k]*k0+b1[k]*k1;
 const L=R.thigh+R.shin,step=m('step')*(S.R.glide||S.parts.some(p=>p.lead)?.55:1),nearLeads=R.standX[0]-R.hx>R.standX[1]+R.hx;
 const lift=t>1&&t<2?Math.sin(Math.PI*(t-1)):t>2?Math.sin(Math.PI*(t-2))*.5:0; // the leading foot leaves the ground as he steps
 const lead=g=>({ax:g.ax+step*62,ay:0,fa:-.25*lift*Math.abs(step),up:26*lift*Math.abs(step)});
 const trail=g=>({ax:g.ax-step*58,ay:0,fa:Math.max(0,step)*.42,up:Math.max(0,step)*10});
 const near=nearLeads?lead(G.near):trail(G.near),far=nearLeads?trail(G.far):lead(G.far),on=a.on&&a.on.w>0?a.on:null;
 const reach=Math.max(Math.abs(near.ax),Math.abs(far.ax)),hip=Math.min(V0-m('drop'),Math.sqrt(Math.max(1,(L*.985)**2-reach*reach)));
 near.ay=hip-near.up; far.ay=hip-far.up; let legs=/** @type {any} */({near,far,hip,walk:0,p:0});
 if(on){ const r=on.run!=null?pkRunAct(on,R):pkGo(on.part,on.go,R),w=on.w; // he strikes on the run (scene-footwork.js)
  legs={near:pkLegMix(near,r.near,w,0,L),far:pkLegMix(far,r.far,w,0,L),hip:pkLerp(hip,r.hip,w),walk:w*r.walk,p:r.p};
  x.lean+=(on.run!=null?.1:.02)*w; x.head-=(on.run!=null?.07:0)*w; x.flap+=(on.run!=null?2:.5)*w; }
 x.lean+=m('lean'); x.head+=m('head'); x.flap+=m('flap'); x.pend+=m('pend'); x.swing+=c('swing'); x.farUp=c('far');
 x.held={a:c('a'),up:c('up'),dx:c('dx'),share:K.share,of:K.of};
 if(K.grip){ const h=S.hold.hands[0].ha,[u,v]=S.hold.along,up=c('up')+K.arc*lift; // the weapon goes where the front hand goes
  const g=t>1&&t<2?Math.sqrt(t-1):t>2?1-pkSmooth(t-2):0,s=[K.h.near*g,K.h.far*g]; // the hands close up early in the swing
  Object.assign(x.held,{roll:c('roll'),slip:s,at:[h[0]+u*s[0],h[1]+v*s[0]],to:[h[0]+c('dx')+K.out*lift,h[1]-up]}); }
 return {...G,...legs,x}; }
