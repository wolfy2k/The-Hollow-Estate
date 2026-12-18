/* The Hollow Estate — Ještěd · js/scene-poses.js
   Which pose frame of a rigged hero shows while he stands: breathing part by part (idle) and flinching from a blow (hit).
   The frames are drawn by the rig (pkAct, scene-paint-rig.js) at idle moments and baked here a few at a time; until a
   set is baked, with reduced motion, or for a class without a rig, the hero keeps his still figure.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
let poseBakeT=0; // when the last pose was baked (ms): they are spread out so a fight never stutters
const poseFrame=(cls,kind,i)=>`assets/h-${cls}-${kind}${i}.webp`;
/** True when all frames of a pose are baked for drawSprite options o; else draws or bakes the next missing one. */
function poseReady(cls,kind,o){
 for(let i=0;i<PK_POSE[kind];i++){ const src=poseFrame(cls,kind,i);
  if(FIGCACHE[figKey({src:'paint:'+src},o)])continue;
  if(!PAINTERS[src])return false;
  if(!PAINTERS[src].done)pkDrawSoon(IMG,src);
  else if(performance.now()-poseBakeT>60){ figureSprite(IMG[src],o); poseBakeT=performance.now(); }
  return false; }
 return true; }
/** drawSprite layers of a standing hero's pose, or null for his still figure. A breath is slow, so its few frames are
 *  blended into each other (in eighths: ~30 steps a second) and never tick; a flinch is quick and plays frame by frame.
 *  an keeps his breath (poseQ, poseT); t: scene seconds; o: the drawSprite options the frames are baked with (heroBake);
 *  st.hurt 1..0: a blow just taken, wearing off. */
function heroPose(an,cls,t,o,st){ if(!PK_RIGGED.has(cls)||reducedMotion())return null;
 const dt=clamp(t-(an.poseT??t),0,.1),rate=(IDLE_POSE[cls]||{rate:1.95}).rate; an.poseT=t;
 an.poseQ=((an.poseQ??(an.phase||0)/6.283)+dt*rate*(st.stun?0:st.dd?1.55:st.afflicted?1.25:1)/6.283)%1;
 const idle=poseReady(cls,'idle',o),hit=!o.glow&&idle&&poseReady(cls,'hit',o); // glow (acting): only breathing is baked
 const layer=(kind,i,w)=>({src:poseFrame(cls,kind,i),w,fh:o.fh,fr:o.fr});
 if(hit&&st.hurt>0)return [layer('hit',Math.min(PK_POSE.hit-1,Math.floor((1-st.hurt)*PK_POSE.hit)),1)];
 if(!idle)return null;
 const q=Math.round(an.poseQ*PK_POSE.idle*8)/8,i=Math.floor(q),w=q-i,n=PK_POSE.idle;
 return w?[layer('idle',i%n,1-w),layer('idle',(i+1)%n,w)]:[layer('idle',i%n,1)]; }
/** drawSprite layers of an exploring hero who stands (g: the walk he is on, or null), null when he has no pose to show. */
function standPose(an,h,t,s,g,rim){ if(g){ an.poseQ=0; return null; } // he comes to rest at the start of a breath
 const hurt=s.recoilHero===h.id?clamp(s.recoilT/.7,0,1):0; // a trap or a curio's sting
 return heroPose(an,h.cls,t,{...rim,...heroBake()},{hurt,dd:h.hp<=maxHp(h)*.18,afflicted:!!h.affliction}); }
