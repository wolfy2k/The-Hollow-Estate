/* The Hollow Estate · js/scene-poses.js
   Which pose a standing hero is in: breathing part by part (idle) or flinching from a blow (hit). With reduced motion he keeps
   still. The poses themselves: scene-paint-rig.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const BREATH=72; // moments of a breath told apart: about 25 a second, each less than half a pixel from the next
/** The pose of a standing hero, or 0 for his still figure. an keeps his breath (poseQ, poseT); t: scene seconds;
 *  st.hurt 1..0: a blow just taken, wearing off. */
function heroPose(an,cls,t,st){ if(reducedMotion())return 0;
 const dt=clamp(t-(an.poseT??t),0,.1),rate=(IDLE_POSE[cls]||{rate:1.95}).rate; an.poseT=t;
 an.poseQ=((an.poseQ??(an.phase||0)/6.283)+dt*rate*(st.stun?0:st.dd?1.55:st.afflicted?1.25:1)/6.283)%1;
 return st.hurt>0?{hit:1-st.hurt}:{idle:Math.round(an.poseQ*BREATH)%BREATH/BREATH}; }
/** The pose of an exploring hero who stands. */
function standPose(an,h,t,s){ const hurt=s.recoilHero===h.id?clamp(s.recoilT/.7,0,1):0; // a trap or a curio's sting
 return heroPose(an,h.cls,t,{hurt,dd:h.hp<=maxHp(h)*.18,afflicted:!!h.affliction}); }
