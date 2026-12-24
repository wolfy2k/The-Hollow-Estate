/* The Hollow Estate · js/scene-bg.js
   Canvas background entry point (road or estate room) and the light on the floor under the party.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
function drawBG(ctx,t,dt){ if(isExterior())drawExteriorBG(ctx,t,dt); else drawInteriorBG(ctx,t,dt); }
/* Floor shading, light pool and stage spotlight for each formation floor. */
function bgFloorLight(ctx){
 // floor sheen + scrolling stone seams (both formation floors in portrait)
 const floors=PORTRAIT?[EFLOOR+34,FLOOR]:[FLOOR];
 for(const fl of floors){
  // feathered at both ends: a soft floor shadow, never a dark band with a cut edge.
  // The party floor's shading runs on to the bottom of the screen: when the
  // dock compacts (enemy turn, walking) that foreground is painted stage,
  // not an empty black box.
  const fgBot=fl===FLOOR?Math.max(fl+110,VH+40):fl+110;
  const h=fgBot-fl+80,party=fl===FLOOR;
  layWash(ctx,'floorshade'+(party?1:0),`${h}`,-VW,fl-80,VW*3,h,1,f=>layStops(f,`6,10,16,0@0 4,7,12,.4@${clamp(80/h,0,1)
   } 4,7,12,.3@${clamp(150/h,0,1)} ${party?'5,6,9,.1':'4,7,12,0'}@1`)); // lighter again below: it shows through the dock
  // warm light pool on the ground where the line stands
  ctx.save(); ctx.globalCompositeOperation='screen';
  layGlow(ctx,'255,196,110,.17@0 255,180,90,.08@.55 255,170,80,0@1',VW/2,fl+6,VW*.54,VW*.0864);
  // stage spotlight behind the line itself: a warm lift against the cool,
  // darkened backdrop so figures stand out as one readable group
  layGlow(ctx,'255,190,100,.14@0 255,172,82,.05@.55 255,170,80,0@1',VW/2,fl-L.sprite*.4,VW*.56,VW*.347); ctx.restore();
 }
}
