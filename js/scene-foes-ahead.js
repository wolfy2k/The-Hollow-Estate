/* The Hollow Estate · js/scene-foes-ahead.js
   Foes who hold a crossroads of the road or a clearing of the Summit, seen from afar: they stand by the signpost, come into view with
   the land as the party walks up, and the fight begins where they stand. Behind them the signpost waits, dimmed, until they are beaten.
   Who they are: foesAwait (js/combat.js).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Put them where the fight will have them, at the size it will draw them: so nothing moves when it begins. The fight's own layout
 *  does it (layoutCombat), which an upright phone draws smaller than the walk. */
function foesAheadPlace(A){ const was=L.sprite,lead=partyHeroes()[0];
 A.heroes=lead?[{side:'hero',img:CLASSES[lead.cls].img,scale:1,homeScale:1,homeY:FLOOR}]:[];
 EXP.combat=/** @type {any} */(A); L.sprite=L.fight;
 try{ layoutCombat(); A.enemies.forEach(u=>{ u.scale=u.homeScale; u.x=u.homeX; u.y=u.homeY; u.h=UH(u); }); }
 finally{ EXP.combat=null; L.sprite=was; } }
/** The foes by the signpost of room `id`, drawn `off` px from where the party will meet them. They come out of the dark as they near. */
function drawFoesAhead(ctx,t,id,off){ const s=scene(),A=s.foesAhead;
 if(!A||A.exp!==EXP||A.id!==id||EXP.combat||Math.abs(off)>VW)return; foesAheadPlace(A);
 const near=clamp(1.25-Math.abs(off)/(VW*.6),0,1),rm=reducedMotion();
 [...A.enemies].reverse().forEach(u=>{ const h=u.h,ph=u.phase||0; u.x+=off;
  sceneLight(u.x,u.y-h*.5,h*.8,h*.95,ctx.globalAlpha*near);
  unitDrawFigure(ctx,s,A,u,h,t,0,rm,ph,1,0,unitPoseSway(u,t,0,false,false,ph),u.y,false,null,false,false,false,false); u.x-=off; }); }
/** In the fight: the signpost the foes hold stays where it stands, stepped back into the dark; its boards are read once they are beaten. */
function drawHeldPost(ctx,t,dt){ const C=EXP.combat,s=scene();
 if(C.roadAmbush||replaying()||!(isExterior()||summitOn()))return; const r=EXP.map.rooms[C.roomId]; if(!r||r.type!=='battle')return;
 const to=s.celebrate?0:1; s.doorRec=reducedMotion()?to:(s.doorRec||0)+(to-(s.doorRec||0))*Math.min(1,dt*(to?8:3));
 drawSignpost(ctx,t,r.id,0,false,1,s.doorRec); }
