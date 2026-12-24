/* The Hollow Estate · js/scene-poses.js
   Which pose a rigged hero stands in: breathing part by part (idle) and flinching from a blow (hit), drawn live by the press
   (scene-press.js; the motion itself is pkAct, scene-paint-rig.js). With reduced motion, or where the press cannot run, the hero
   keeps his still figure.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Pose of a standing hero, or null for his still figure. an keeps his breath (poseQ, poseT); t: scene seconds;
 *  st.hurt 1..0: a blow just taken, wearing off. */
function heroPose(an,cls,t,st){ if(!PK_RIGGED.has(cls)||reducedMotion())return null;
 const dt=clamp(t-(an.poseT??t),0,.1),rate=(IDLE_POSE[cls.replace(PK_NL_SUF,'')]||{rate:1.95}).rate; an.poseT=t;
 an.poseQ=((an.poseQ??(an.phase||0)/6.283)+dt*rate*(st.stun?0:st.dd?1.55:st.afflicted?1.25:1)/6.283)%1;
 return st.hurt>0?{hit:1-st.hurt}:{idle:an.poseQ}; }
/** Pose of an exploring hero who stands (g: the walk he is on, or null), null when he has none to show. */
function standPose(an,h,t,s,g,cls=h.cls){ if(g){ an.poseQ=0; return null; } // he comes to rest at the start of a breath
 const hurt=s.recoilHero===h.id?clamp(s.recoilT/.7,0,1):0; // a trap or a curio's sting
 return heroPose(an,cls,t,{hurt,dd:h.hp<=maxHp(h)*.18,afflicted:!!h.affliction}); }
