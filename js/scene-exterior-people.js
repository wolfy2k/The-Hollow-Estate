/* The Hollow Estate · js/scene-exterior-people.js
   The people of the road as they stand by the signpost: one painted picture each (assets/p-<id>.webp), swaying over planted feet
   as the foes do (idlePose), with the light they carry.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PERSON_PX=2.42; // painted px of the pictures to a unit of the scene: all were drawn to one scale, a man's height is a hero's
/** A person's picture, fetched when somebody can first be met on the stretch. */
function personPic(who){ const src=`assets/p-${who}.webp`; if(IMG[src])return IMG[src];
 const im=IMG[src]=new Image(); im.src=src; if(im.decode)im.decode().catch(()=>{}); return im; }
/** How high a person stands, in the units of the roadside objects. */
function personTop(who){ const im=personPic(who); return (im&&im.naturalHeight||650)/PERSON_PX; }
/** Drawn in the units of the roadside objects (scale k is already set): feet on y. */
function extPropPerson(ctx,t,x,y,k,who){ const im=personPic(who); if(!im||!im.naturalWidth)return;
 const w=im.naturalWidth/PERSON_PX,h=im.naturalHeight/PERSON_PX,
  sway=idlePose(t,who.length*1.7+who.charCodeAt(0),who).sway;
 sceneLight(x-20*k,y-h*.55*k,h*.55*k,h*.72*k,ctx.globalAlpha);
 ctx.save(); ctx.translate(x,y+7); spriteBody(ctx,{c:im},h,-w/2,-h,w,h,sway); ctx.restore();
 if(who==='charcoal') // her lantern, swaying with her
  softGlow(ctx,'0:255,190,96:1 1:255,150,60:0',x+w*.12+h*.25*sway,y-h*.4,46,46,.3+.05*flameFlicker(t,3)); }
